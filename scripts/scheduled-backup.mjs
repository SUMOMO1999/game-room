import { randomBytes, createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { lstatSync, realpathSync, mkdirSync, readFileSync, readdirSync, statfsSync, unlinkSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { backupStore, verifyBackupForRetention } from '../server/backup.mjs';
import { readStoreKey } from '../server/config.mjs';
import { encryptionKeyId } from '../server/storage.mjs';

const execute = promisify(execFile);
const REGION = 'ap-northeast-1';
const PREFIX = 'game-room/v1/';
const filenamePattern = /^backup-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z-[a-f0-9]{16}\.sqlite$/;
const dayMs = 86400000;
const MiB = 1024 * 1024;
const dataReserve = 512 * MiB;
const diskWarning = 4 * 1024 * MiB;
const recentCount = 48;
const retentionBatch = 16;
const emptyPrune = () => ({ removed: 0, ignored: 0, pending: 0 });
const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
function timestamp(name) {
  const match = filenamePattern.exec(name);
  if (!match) return null;
  const iso = `${match[1]}T${match[2]}:${match[3]}:${match[4]}.${match[5]}Z`;
  const time = Date.parse(iso);
  return Number.isFinite(time) && new Date(time).toISOString() === iso ? { time, day: match[1] } : null;
}
function regularOwned(path) {
  const info = lstatSync(path);
  return info.isFile() && !info.isSymbolicLink() && !(info.mode & 0o077) && (!process.getuid || info.uid === process.getuid());
}
function backupDirectory(path) {
  if (typeof path !== 'string' || !isAbsolute(path) || path === '/') throw new Error('Backup directory requires a dedicated absolute path');
  let parent = path;
  for (;;) {
    try { lstatSync(parent); break; }
    catch (error) { if (error.code !== 'ENOENT') throw error; parent = dirname(parent); }
  }
  if (realpathSync(parent) !== resolve(parent)) throw new Error('Backup directory ancestors cannot contain symbolic links');
  mkdirSync(path, { recursive: true, mode: 0o700 });
  const info = lstatSync(path);
  if (!info.isDirectory() || info.isSymbolicLink() || (info.mode & 0o777) !== 0o700
    || (process.getuid && info.uid !== process.getuid()) || realpathSync(path) !== resolve(path)) throw new Error('Backup directory must be an owned 0700 directory without symbolic links');
  return path;
}
export function isolatedAwsEnvironment(env) {
  const isolated = Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith('AWS_') && !['GAME_ROOM_STORE_KEY', 'GAME_ROOM_STORE_KEY_FILE'].includes(name)));
  return { ...isolated, AWS_REGION: REGION, AWS_DEFAULT_REGION: REGION, AWS_CONFIG_FILE: '/dev/null',
    AWS_SHARED_CREDENTIALS_FILE: '/dev/null', AWS_EC2_METADATA_SERVICE_ENDPOINT: 'http://169.254.169.254',
    AWS_METADATA_SERVICE_TIMEOUT: '2', AWS_METADATA_SERVICE_NUM_ATTEMPTS: '2', AWS_MAX_ATTEMPTS: '1',
    AWS_PAGER: '', AWS_CLI_AUTO_PROMPT: 'off' };
}
function awsRunner(env) {
  const binary = env.GAME_ROOM_AWS_CLI || '/usr/local/bin/aws';
  if (!isAbsolute(binary)) throw new Error('AWS CLI requires an absolute executable path');
  return async (args) => {
    const upload = args[1] === 'put-object';
    const { stdout } = await execute(binary, [...args, '--region', REGION, '--output', 'json', '--no-cli-pager',
      '--cli-connect-timeout', '5', '--cli-read-timeout', upload ? '45' : '12'],
    { env: isolatedAwsEnvironment(env), timeout: upload ? 75000 : 18000, maxBuffer: 4 * 1024 * 1024 });
    return stdout.trim() ? JSON.parse(stdout) : {};
  };
}
const absent = (error) => /\((?:404|NoSuchKey|NotFound)\)/.test(error.stderr ?? '') || error.name === 'NotFound';
function ownerMetadata(head, keyId, objectKey) {
  const data = head?.Metadata;
  if (data?.project !== 'game-room' || data.format !== '1' || data['key-id'] !== keyId
    || !/^[a-f0-9]{64}$/.test(data.sha256 ?? '') || !timestamp(data.origin)
    || String(timestamp(data.origin).time) !== data['created-at']) return false;
  if (objectKey.startsWith(`${PREFIX}hourly/`)) return objectKey === `${PREFIX}hourly/${data.origin}`;
  return objectKey === `${PREFIX}daily/backup-${timestamp(data.origin).day}.sqlite`;
}
async function headObject(runAws, bucket, objectKey, checksum = false) {
  try { return await runAws(['s3api', 'head-object', '--bucket', bucket, '--key', objectKey, ...(checksum ? ['--checksum-mode', 'ENABLED'] : [])]); }
  catch (error) { if (absent(error)) return null; throw error; }
}
async function upload(runAws, bucket, objectKey, path, metadata) {
  const checksum = Buffer.from(metadata.sha256, 'hex').toString('base64');
  await runAws(['s3api', 'put-object', '--bucket', bucket, '--key', objectKey, '--body', path,
    '--metadata', JSON.stringify(metadata), '--if-none-match', '*', '--content-type', 'application/vnd.sqlite3',
    '--checksum-sha256', checksum]);
  const saved = await headObject(runAws, bucket, objectKey, true);
  if (!ownerMetadata(saved, metadata['key-id'], objectKey) || saved.Metadata.sha256 !== metadata.sha256
      || saved.ChecksumSHA256 !== checksum || saved.ContentLength !== lstatSync(path).size) {
    throw new Error('Remote backup verification failed');
  }
}
function fileIdentity(stat) {
  return [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs, stat.blocks].join(':');
}
function backupIdentity(path) {
  const stat = lstatSync(path, { bigint: true });
  if (!stat.isFile() || stat.nlink !== 1n || (stat.mode & 0o077n) || stat.uid !== BigInt(process.getuid())) {
    throw new Error('Not an owned backup file');
  }
  return stat;
}
function readStatus(path) {
  try {
    if (!regularOwned(path)) throw new Error('Unowned backup status file');
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (data.project !== 'game-room') throw new Error('Unowned backup status file');
    return data;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}
function pruneLocal(directory, key, current, sourcePath, { deadline, limit, preserveAllDays = false }) {
  const result = { ...emptyPrune(), releasedBytes: 0 };
  const cachePath = join(directory, '.retention-verification.json');
  const saved = readStatus(cachePath);
  const keyId = encryptionKeyId(key);
  const cached = saved?.format === 1 && saved.keyId === keyId && saved.files ? saved.files : {};
  const verified = {};
  const live = lstatSync(sourcePath, { bigint: true });
  const entries = [];
  for (const name of readdirSync(directory).sort().reverse()) {
    const parsed = timestamp(name);
    if (!parsed || parsed.time > current) continue;
    const path = join(directory, name);
    try {
      const stat = backupIdentity(path);
      if (stat.dev === live.dev && stat.ino === live.ino) continue;
      const identity = fileIdentity(stat);
      const previous = cached[name];
      if (previous?.identity === identity && (previous.valid === true
          || (previous.valid === false && current >= previous.checkedAt && current - previous.checkedAt < dayMs))) {
        verified[name] = previous;
      }
      entries.push({ name, path, identity, bytes: Number(stat.blocks) * 512, ...parsed });
    } catch { result.ignored++; }
  }
  function check(entry) {
    if (verified[entry.name]) return verified[entry.name].valid;
    let valid;
    try {
      const artifact = verifyBackupForRetention({ sourcePath: entry.path, key });
      valid = artifact.createdAt === entry.time && fileIdentity(backupIdentity(entry.path)) === entry.identity;
    } catch { valid = false; }
    verified[entry.name] = { identity: entry.identity, valid, checkedAt: current };
    return valid;
  }
  const cutoff = Math.floor(current / dayMs) * dayMs - 29 * dayMs;
  const protectDay = (entry) => preserveAllDays || entry.time >= cutoff;
  const keep = new Set(), days = new Set();
  let recent = 0, fullyPlanned = true;
  for (const entry of entries) {
    if (recent >= recentCount && (!protectDay(entry) || days.has(entry.day))) continue;
    if (performance.now() >= deadline) { fullyPlanned = false; break; }
    if (!check(entry)) continue;
    keep.add(entry.name);
    days.add(entry.day);
    recent++;
  }
  // Build the entire protected set before removing any history. A cold pass can
  // resume its verification on the next invocation without risking older points.
  if (fullyPlanned) {
    for (const entry of entries.reverse()) {
      if (keep.has(entry.name) || (protectDay(entry) && !days.has(entry.day)) || verified[entry.name]?.valid === false) continue;
      if (result.removed >= limit || performance.now() >= deadline) { result.pending++; continue; }
      if (!check(entry)) continue;
      let unchanged = false;
      try { unchanged = fileIdentity(backupIdentity(entry.path)) === entry.identity; } catch {}
      if (!unchanged) { result.pending++; delete verified[entry.name]; continue; }
      unlinkSync(entry.path);
      delete verified[entry.name];
      result.removed++;
      result.releasedBytes += entry.bytes;
    }
  } else result.pending = entries.length;
  result.ignored += Object.values(verified).filter((entry) => !entry.valid).length;
  writeStatus(cachePath, { project: 'game-room', format: 1, keyId, files: verified });
  return result;
}
async function pruneRemote(runAws, bucket, keyId, current, deadline) {
  const result = emptyPrune();
  for (const period of ['hourly', 'daily']) {
    const prefix = `${PREFIX}${period}/`;
    const listing = await runAws(['s3api', 'list-objects-v2', '--bucket', bucket, '--prefix', prefix, '--max-keys', '1000', '--no-paginate']);
    if (listing.IsTruncated) throw new Error('Backup listing exceeded its safe retention limit');
    const candidates = [];
    for (const entry of listing.Contents ?? []) {
      if (typeof entry.Key !== 'string' || !entry.Key.startsWith(prefix)) continue;
      const name = entry.Key.slice(prefix.length);
      let parsed = period === 'hourly' ? timestamp(name) : null;
      if (period === 'daily' && /^backup-\d{4}-\d{2}-\d{2}\.sqlite$/.test(name)) {
        const day = name.slice(7, 17), time = Date.parse(`${day}T00:00:00.000Z`);
        if (Number.isFinite(time) && new Date(time).toISOString().startsWith(day)) parsed = { day, time };
      }
      if (parsed) candidates.push({ key: entry.Key, ...parsed });
    }
    candidates.sort((a, b) => b.time - a.time || b.key.localeCompare(a.key));
    const cutoff = Math.floor(current / dayMs) * dayMs - 29 * dayMs;
    const outdated = period === 'hourly' ? candidates.filter((entry) => entry.time <= current).slice(recentCount) : candidates.filter((entry) => entry.time < cutoff);
    for (const entry of outdated) {
      if (result.removed >= retentionBatch || performance.now() >= deadline) { result.pending++; continue; }
      const head = await headObject(runAws, bucket, entry.key);
      if (!ownerMetadata(head, keyId, entry.key) || typeof head.ETag !== 'string' || head.ETag.length < 3 || head.ETag.length > 128
        || /[\x00-\x20*]/.test(head.ETag)) { result.ignored++; continue; }
      // A replacement after HEAD fails its ETag condition instead of deleting a different object.
      await runAws(['s3api', 'delete-object', '--bucket', bucket, '--key', entry.key, '--if-match', head.ETag]);
      result.removed++;
    }
  }
  return result;
}
function writeStatus(target, status) {
  readStatus(target);
  const temporary = join(dirname(target), `.status-${randomBytes(8).toString('hex')}.json`);
  try { writeFileSync(temporary, JSON.stringify(status), { flag: 'wx', mode: 0o600 }); renameSync(temporary, target); }
  finally { try { unlinkSync(temporary); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
}

function sufficientSpace(directory, sourcePath, statfs, { startingService = false } = {}) {
  const filesystem = (path) => {
    const { bavail, bsize } = statfs(path);
    return bavail * bsize;
  };
  const store = lstatSync(sourcePath);
  let walBytes = 0;
  try { walBytes = lstatSync(sourcePath + '-wal').size; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const sameDisk = store.dev === lstatSync(directory).dev;
  const available = filesystem(directory);
  const persistentAvailable = sameDisk ? available : filesystem(dirname(sourcePath));
  // The source capture and the completed artifact can coexist with SQLite's
  // temporary pages. Budget for both, leaving the game an independent reserve.
  const required = 4 * store.size + 2 * walBytes + 64 * MiB + (sameDisk ? dataReserve : 0);
  const capacity = { available, required, persistentAvailable, warning: persistentAvailable < diskWarning };
  if (available < required || ((sameDisk || startingService) && persistentAvailable < dataReserve)) {
    const error = new Error('Insufficient space for a backup with the game disk reserve');
    error.code = 'BACKUP_DISK_RESERVE';
    error.capacity = capacity;
    throw error;
  }
  return capacity;
}
export function checkScheduledBackupSpace(env = process.env) {
  return sufficientSpace(backupDirectory(env.GAME_ROOM_BACKUP_DIR), env.GAME_ROOM_STORE_PATH, statfsSync, { startingService: true });
}
function validateBucket(bucket) {
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)) throw new Error('Use the dedicated game-room backup bucket name');
}
function failureCode(error) {
  const remote = /\((AccessDenied|Forbidden|PreconditionFailed|ConditionalRequestConflict|NoSuchBucket|InvalidRequest|RequestTimeout)\)/.exec(error.stderr ?? '');
  return remote?.[1] ?? (/^[A-Z0-9_]{1,40}$/.test(error.code ?? '') ? error.code : error.name === 'SyntaxError' ? 'INVALID_DATA' : 'CHECK_FAILED');
}
async function tryPrune(task) {
  try { return { ...await task(), healthy: true }; }
  catch (error) { return { healthy: false, error: failureCode(error) }; }
}

export async function runScheduledBackup({ env = process.env, now = Date.now, runAws, key = readStoreKey(env), statfs = statfsSync } = {}) {
  if (!key) throw new Error('Scheduled backups require the existing stable key');
  const retentionDeadline = performance.now() + 230000;
  const directory = backupDirectory(env.GAME_ROOM_BACKUP_DIR);
  const current = now();
  if (!Number.isSafeInteger(current) || current < 0) throw new Error('Invalid backup time');
  const sourcePath = env.GAME_ROOM_STORE_PATH;
  const capacity = sufficientSpace(directory, sourcePath, statfs);
  const bucket = env.GAME_ROOM_BACKUP_BUCKET;
  if (bucket) validateBucket(bucket);
  const name = `backup-${new Date(current).toISOString().replaceAll(':', '-').replace('.', '-')}-${randomBytes(8).toString('hex')}.sqlite`;
  const path = join(directory, name);
  const result = await backupStore({ sourcePath, destinationPath: path, key, now: () => current });
  const checksum = sha(path);
  const invoke = bucket && (runAws || awsRunner(env));
  if (bucket) {
    const metadata = { project: 'game-room', format: '1', sha256: checksum, 'key-id': result.keyId, origin: name, 'created-at': String(current) };
    const hourly = `${PREFIX}hourly/${name}`;
    await upload(invoke, bucket, hourly, path, metadata);
    const daily = `${PREFIX}daily/backup-${new Date(current).toISOString().slice(0, 10)}.sqlite`;
    const existing = await headObject(invoke, bucket, daily);
    if (existing) {
      if (!ownerMetadata(existing, result.keyId, daily)) throw new Error('Existing daily backup ownership mismatch');
    } else await upload(invoke, bucket, daily, path, metadata);
  }
  const pruning = env.GAME_ROOM_BACKUP_PRUNE === '1';
  const status = { project: 'game-room', format: 1, createdAt: current, filename: name, sha256: checksum,
    recordCount: result.recordCount, offsiteVerified: Boolean(bucket), capacity,
    localPrune: emptyPrune(), remotePrune: emptyPrune(), retentionStatus: pruning ? 'pending' : 'disabled' };
  const statusPath = join(directory, 'status.json');
  // Save the verified backup before any retention work. Cleanup has its own
  // receipt so that it cannot hide a successful upload or a maintenance failure.
  writeStatus(statusPath, status);
  if (!pruning) return status;
  status.localPrune = await tryPrune(() => pruneLocal(directory, key, current, sourcePath,
    { limit: retentionBatch, deadline: Math.min(retentionDeadline, performance.now() + 80000) }));
  status.remotePrune = bucket && performance.now() < retentionDeadline
    ? await tryPrune(() => pruneRemote(invoke, bucket, result.keyId, current, retentionDeadline)) : { ...emptyPrune(), skipped: Boolean(bucket) };
  status.retentionStatus = status.localPrune.healthy === false || status.remotePrune.healthy === false ? 'degraded'
    : status.localPrune.pending || status.remotePrune.pending || status.remotePrune.skipped ? 'pending' : 'complete';
  writeStatus(statusPath, status);
  return status;
}

/** Recover disk space without creating a snapshot first or discarding any day's last local recovery point. */
export async function pruneScheduledBacklog({ env = process.env, now = Date.now, runAws, key = readStoreKey(env),
  checkpoint, checksum, limit, workMs } = {}) {
  if (env.GAME_ROOM_BACKUP_PRUNE !== '1' || !key) throw new Error('Backup retention is not enabled');
  const current = now(), capture = timestamp(checkpoint);
  if (!capture || current < capture.time || current - capture.time > dayMs || !/^[a-f0-9]{64}$/.test(checksum)
      || !Number.isSafeInteger(limit) || limit < 1 || limit > 1000
      || !Number.isSafeInteger(workMs) || workMs < 1 || workMs > 600000) throw new Error('Invalid backlog maintenance request');
  const bucket = env.GAME_ROOM_BACKUP_BUCKET;
  validateBucket(bucket);
  const directory = backupDirectory(env.GAME_ROOM_BACKUP_DIR);
  const objectKey = PREFIX + 'hourly/' + checkpoint;
  const head = await headObject(runAws || awsRunner(env), bucket, objectKey, true);
  if (!ownerMetadata(head, encryptionKeyId(key), objectKey) || head.Metadata.sha256 !== checksum
      || head.ChecksumSHA256 !== Buffer.from(checksum, 'hex').toString('base64')
      || !Number.isSafeInteger(head.ContentLength) || head.ContentLength <= 0) throw new Error('Backlog cleanup requires a verified recent offsite backup');
  return pruneLocal(directory, key, current, env.GAME_ROOM_STORE_PATH,
    { deadline: performance.now() + workMs, limit, preserveAllDays: true });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, checkpoint, checksum, limit, workMs] = process.argv.slice(2);
  const task = command === '--prune-local-backlog'
    ? pruneScheduledBacklog({ checkpoint, checksum, limit: Number(limit), workMs: Number(workMs) })
    : command === undefined ? runScheduledBackup() : Promise.reject(new Error('Unknown backup command'));
  task.then((status) => {
    if (status.capacity?.warning) console.error(JSON.stringify({event:'BACKUP_DISK_WARNING', ...status.capacity}));
    if (status.retentionStatus === 'degraded') console.error(JSON.stringify({ event:'BACKUP_RETENTION_DEGRADED',
      local:status.localPrune, remote:status.remotePrune }));
    console.log(JSON.stringify(status));
  }).catch((error) => {
    console.error(JSON.stringify({ event: 'SCHEDULED_BACKUP_FAILED', code: failureCode(error), capacity: error.capacity }));
    process.exitCode = 1;
  });
}
