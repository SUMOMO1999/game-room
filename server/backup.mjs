import {saveScope, validEditionSave, outpostScope, validOutpostSave} from './type-help-save.mjs';
import { DatabaseSync, backup } from 'node:sqlite';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, linkSync, rmSync, chmodSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { decryptStoredRecord, encryptionKeyId, recordKey } from './storage.mjs';
import { createRoomStore } from '../app/rooms.mjs';
import { validateChatSnapshot } from './chat.mjs';
import { validateMatchSummary, validateHistoryRecord, validateHistoryIndex } from './match-history.mjs';
import { relayScopes, relayPackId } from './content/relay-wordbank.mjs';
import { validateDrawAndGuessWordbankSnapshot, validateDrawAndGuessWordbankState } from './content/draw-and-guess-wordbank.mjs';
import { validateCanvasRecord, validateCanvasCollection } from './games/draw-and-guess/canvas-service.mjs';
import { SCORE_SCOPES, SCORE_FOREVER, scoreRecordId, validateScoreState } from './game-scores.mjs';
import { HYAKKI_EVENT_SCOPES, HYAKKI_EVENT_FOREVER, hyakkiEventRecordId, validateHyakkiEventState } from './games/hyakki-trading/event-store.mjs';

import { NONAME_RECOVERY_SCOPES, validateRoomBackup } from './noname/retained-rooms.mjs';

// Explicit recovery boundary. Session/token/PKCE/presence records never enter the delivered artifact.
export const LEGACY_RECOVERY_SCOPES = Object.freeze(['game-profiles', 'room-invites', 'rooms', 'room-memberships', 'room-registry', 'room-requests']);
export const CHAT_RECOVERY_SCOPES = Object.freeze([...LEGACY_RECOVERY_SCOPES, 'room-chat']);
export const HISTORY_RECOVERY_SCOPES = Object.freeze([...CHAT_RECOVERY_SCOPES, 'game-history', 'history-index']);
export const DRAWING_RECOVERY_SCOPES = Object.freeze([...HISTORY_RECOVERY_SCOPES, 'wordbank-packs', 'wordbank-releases', 'wordbank-index', 'draw-canvases']);
export const SCORE_RECOVERY_SCOPES = Object.freeze([...DRAWING_RECOVERY_SCOPES, 'game-score-ledger', 'game-score-balances', 'game-score-meta']);
export const HYAKKI_RECOVERY_SCOPES = Object.freeze([...SCORE_RECOVERY_SCOPES, HYAKKI_EVENT_SCOPES.events, HYAKKI_EVENT_SCOPES.meta]);
export const NONAME_BACKUP_SCOPES = Object.freeze([...HYAKKI_RECOVERY_SCOPES, ...NONAME_RECOVERY_SCOPES]);
export const INVESTIGATION_BACKUP_SCOPES = Object.freeze([...NONAME_BACKUP_SCOPES,saveScope]);
export const OUTPOST_BACKUP_SCOPES = Object.freeze([...INVESTIGATION_BACKUP_SCOPES,outpostScope]);
export const RECOVERY_SCOPES = Object.freeze([...OUTPOST_BACKUP_SCOPES,...Object.values(relayScopes)]);
const relayKinds=new Map(Object.entries(relayScopes).map(([kind,scope])=>[scope,kind]));
const EPHEMERAL_SCOPES = new Set(['sessions', 'transactions', 'room-presence']);
const SELECT = 'SELECT key,revision,expires_ms AS expiresAt,version AS v,payload FROM game_records ORDER BY key';
const SCHEMA = 'CREATE TABLE game_records (key TEXT PRIMARY KEY,revision TEXT NOT NULL,expires_ms REAL NOT NULL,version INTEGER NOT NULL,payload TEXT NOT NULL); CREATE TABLE game_metadata (name TEXT PRIMARY KEY,value TEXT NOT NULL);';
const scopeOf = (row) => row.key.split(':')[0];
const digestRows = (rows) => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const sign = (key, value) => createHmac('sha256', key).update('game-room-backup:v1\0').update(JSON.stringify(value)).digest('hex');

function checkSource(source) {
  if (typeof source !== 'string' || !isAbsolute(source)) throw new Error('Use an absolute source path');
  const stat = lstatSync(source);
  if (!stat.isFile() || stat.isSymbolicLink() || (process.getuid && stat.uid !== process.getuid())) throw new Error('Source must be an owned regular database file');
}
function exists(path) { try { lstatSync(path); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; } }
function paths(source, destination) {
  if (typeof source !== 'string' || typeof destination !== 'string' || !isAbsolute(source) || !isAbsolute(destination) || resolve(source) === resolve(destination)) throw new Error('Use different absolute source and destination paths');
  checkSource(source);
  if (exists(destination) || exists(`${destination}-wal`) || exists(`${destination}-shm`)) throw new Error('Destination already exists; refusing to overwrite');
  mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
}
function checkedRows(db, key, { artifact = false, checkedAt = Date.now(), gameRegistry } = {}) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Recovery requires the existing 32-byte encryption key');
  const integrity = db.prepare('PRAGMA integrity_check').all();
  if (integrity.length !== 1 || Object.values(integrity[0])[0] !== 'ok') throw new Error('Database integrity check failed');
  const saved = db.prepare('SELECT value FROM game_metadata WHERE name=?').get('key-id');
  if (saved?.value !== encryptionKeyId(key)) throw new Error('Backup encryption key mismatch');
  if(artifact) {
    // Restore checks use the captured backup time, never today's clock: an
    // expired pending create marker cannot revive a waiting-room dependency.
    const encoded=db.prepare('SELECT value FROM game_metadata WHERE name=?').get('backup-manifest')?.value;
    const manifest=JSON.parse(encoded??'null');
    if(!manifest||!Number.isFinite(manifest.createdAt))throw new Error('Backup time missing');
    checkedAt=manifest.createdAt;
  }
  const rows = db.prepare(SELECT).all();
  const relayState = { packs: [], releases: [], index: [] };
  const wordbankState = { packs: [], releases: [], index: [] }, canvases = [];
  const drawingRooms=[], drawingSummaries=[], scoreRows=[], scoreRooms=[], scoreSummaries=[];
  const nonameRows = [];
  const hyakkiRows = [], hyakkiRooms = [], hyakkiSummaries = [];
  for (const row of rows) {
    if (!/^[A-Za-z0-9-]+:[a-f0-9]{64}$/.test(row.key) || typeof row.revision !== 'string') throw new Error('Invalid backup record');
    const scope = scopeOf(row);
    if (!RECOVERY_SCOPES.includes(scope) && (!EPHEMERAL_SCOPES.has(scope) || artifact)) throw new Error('Unrecognized recovery scope');
    const value = decryptStoredRecord(key, row.key, row);
    if (NONAME_RECOVERY_SCOPES.includes(scope)) {
      if (row.expiresAt !== Number.MAX_SAFE_INTEGER) throw Error('Invalid retained room lifetime');
      nonameRows.push({key:row.key,scope,value});
    }
    if (Object.values(HYAKKI_EVENT_SCOPES).includes(scope)) {
      const id = hyakkiEventRecordId(scope, value);
      if (recordKey(scope, id) !== row.key || row.expiresAt !== HYAKKI_EVENT_FOREVER) throw new Error('Hyakki event identity or retention mismatch');
      hyakkiRows.push({ scope, value, payloadBytes: Buffer.byteLength(row.payload, 'utf8'), expiresAt: row.expiresAt });
    }
    if (Object.values(SCORE_SCOPES).includes(scope)) {
      const id = scoreRecordId(scope, value);
      if (recordKey(scope, id) !== row.key || row.expiresAt !== SCORE_FOREVER) throw new Error('Score identity or retention mismatch');
      scoreRows.push({ scope, value, payloadBytes: Buffer.byteLength(row.payload, 'utf8'), expiresAt: row.expiresAt });
    }
    const kind = relayKinds.get(scope) ?? scope;
    if (Object.hasOwn(relayScopes, kind)) {
      validateDrawAndGuessWordbankSnapshot(kind, value);
      const id = kind === 'wordbank-packs' ? value.id : kind === 'wordbank-releases' ? `${value.packId}:${value.version}` : value.userKey ? `owner-${value.userKey}` : 'quota';
      if (recordKey(scope, id) !== row.key || row.expiresAt !== Number.MAX_SAFE_INTEGER) throw new Error('Wordbank identity or retention mismatch');
      const state = kind === scope ? wordbankState : relayState;
      state[kind === 'wordbank-packs' ? 'packs' : kind === 'wordbank-releases' ? 'releases' : 'index'].push(value);
    }
    if (scope === 'draw-canvases') {
      validateCanvasRecord(value);
      if (recordKey(scope, value.kind === 'quota' ? 'quota' : value.canvasId) !== row.key || row.expiresAt !== Number.MAX_SAFE_INTEGER) throw new Error('Canvas identity or retention mismatch');
      canvases.push(value);
    }
    if ((scope === saveScope || scope === outpostScope) && (!(scope===saveScope ? validEditionSave : validOutpostSave)(value.save) || !Number.isSafeInteger(value.version) || value.version < 1 ||
          !/^[a-f0-9]{64}$/.test(value.userKey) || recordKey(scope,value.userKey) !== row.key ||
          row.expiresAt !== Number.MAX_SAFE_INTEGER)) throw new Error('Invalid game save');
    if (scope === 'game-profiles' && (!/^[a-f0-9]{64}$/.test(value.userKey ?? '') || recordKey(scope, value.userKey) !== row.key)) throw new Error('Profile identity mismatch');
    if (scope === 'rooms' && value.snapshot) {
      if (!/^[a-f0-9]{32}$/.test(value.snapshot.roomId ?? '') || recordKey(scope, value.snapshot.roomId) !== row.key) throw new Error('Room identity mismatch');
      createRoomStore({ gameRegistry }).importSnapshot(value.snapshot);
      if (value.snapshot.gameType === 'draw-and-guess') drawingRooms.push(value.snapshot);
      if (value.snapshot.gameType === 'poker414-2') scoreRooms.push(value.snapshot);
      if (value.snapshot.gameType === 'hyakki-trading') hyakkiRooms.push(value.snapshot);
    }
    if (scope === 'room-requests' && value.snapshot) {
      if (value.kind !== 'create' || value.status !== 'pending' || value.snapshot.phase !== 'waiting'
          || value.snapshot.code !== value.code || value.snapshot.roomId !== value.roomId) throw new Error('Pending room identity mismatch');
      createRoomStore({ gameRegistry }).importSnapshot(value.snapshot);
      if (value.snapshot.gameType === 'draw-and-guess' && row.expiresAt>checkedAt) drawingRooms.push(value.snapshot);
    }
    if (scope === 'rooms') {
      for (const summary of [...(value.snapshot?.pendingRecords ?? []), ...(value.pendingRecords ?? [])]) {
        validateMatchSummary(summary, { gameRegistry });
        if(summary.game==='draw-and-guess') drawingSummaries.push(summary);
        if(summary.game==='poker414-2') scoreSummaries.push(summary);
        if(summary.game==='hyakki-trading') hyakkiSummaries.push(summary);
        if (recordKey(scope, summary.roomId) !== row.key) throw new Error('Pending match room identity mismatch');
      }
    }
    if (scope === 'room-chat') {
      validateChatSnapshot(value);
      if (recordKey(scope, value.roomId) !== row.key) throw new Error('Chat room identity mismatch');
    }
    if (scope === 'game-history') {
      validateHistoryRecord(value, { gameRegistry });
      if(value.summary.game==='draw-and-guess') drawingSummaries.push(value.summary);
      if(value.summary.game==='poker414-2') scoreSummaries.push(value.summary);
      if(value.summary.game==='hyakki-trading') hyakkiSummaries.push(value.summary);
      if (recordKey(scope, value.summary.matchId) !== row.key || row.expiresAt !== value.summary.endedAt + 180 * 86400000) throw new Error('History identity or retention mismatch');
    }
    if (scope === 'history-index') {
      validateHistoryIndex(value);
      if (recordKey(scope, value.userKey) !== row.key || !value.entries.length
          || row.expiresAt !== Math.max(...value.entries.map((entry) => entry.endedAt + 180 * 86400000))) throw new Error('History index identity or retention mismatch');
    }
  }
  validateRoomBackup(nonameRows,recordKey);
  validateDrawAndGuessWordbankState(wordbankState);
  validateDrawAndGuessWordbankState(relayState);
  if (relayState.packs.some(p=>!relayPackId(p.id)||p.draft.words.length>2000) ||
    relayState.releases.some(v=>!relayPackId(v.packId)||v.words.length>2000) ||
    relayState.packs.length && !relayState.packs.some(p=>p.id==='relay-base' && p.visibility==='shared' && !p.retired && p.publishedHead)) {
    throw new Error('Invalid relay wordbank');
  }
  if (canvases.length) validateCanvasCollection(canvases);
  validateDrawingRecoveryReferences({rooms:drawingRooms,canvases,wordbankState,summaries:drawingSummaries});
  validateScoreRecoveryReferences({ rooms: scoreRooms, summaries: scoreSummaries, state: validateScoreState(scoreRows) });
  validateHyakkiEventState(hyakkiRows, { rooms: hyakkiRooms, summaries: hyakkiSummaries, now: checkedAt });
  return rows;
}

/** Room/history TTLs may expire independently of permanent scores. Only live
 * reservations and existing terminal references require the corresponding row. */
export function validateScoreRecoveryReferences({ rooms, summaries, state }) {
  const same = isDeepStrictEqual;
  const originals = new Map(state.ledgers.filter(ledger => ledger.settlementVersion === 0).map(ledger => [ledger.matchId, ledger]));
  const ledgerFor = matchId => originals.get(matchId);
  const roomByMatch = new Map(rooms.filter(room => room.matchId).map(room => [`${room.roomId}:${room.matchId}`, room]));
  const reservedMatches = new Set(state.reservations.map(reservation => `${reservation.roomId}:${reservation.matchId}`));
  const participants = room => room.matchParticipants.map(player => ({ userKey: player.userKey, seatId: player.playerId }));
  const fail = () => { throw new Error('Score recovery reference mismatch'); };
  for (const reservation of state.reservations) {
    const room = roomByMatch.get(`${reservation.roomId}:${reservation.matchId}`);
    if (!room || room.phase !== 'playing' || room.matchStartedAt !== reservation.startedAt
        || room.game.ruleVersion !== reservation.ruleVersion || room.game.scoringVersion !== reservation.scoringVersion
        || !same(participants(room), reservation.participants)) fail();
  }
  function checkResult(roomId, matchId, result) {
    const ledger = ledgerFor(matchId);
    // The game's shuffled seating order differs from the frozen ledger order.
    // Compare exact seat ownership and values, never their incidental array positions.
    const pointsBySeat = new Map(result.deltas.map(entry => [entry.playerId, entry.points]));
    if (!ledger || ledger.roomId !== roomId || ledger.reason !== result.reason || ledger.endedAt !== result.settledAt
        || ledger.ruleVersion !== result.ruleVersion || ledger.scoringVersion !== result.scoringVersion
        || result.deltas.length !== ledger.participants.length || pointsBySeat.size !== result.deltas.length
        || ledger.participants.some((entry, index) => !pointsBySeat.has(entry.seatId)
          || pointsBySeat.get(entry.seatId) !== ledger.resultingDeltas[index].delta)) fail();
    return ledger;
  }
  for (const room of rooms) {
    if (room.phase === 'playing') {
      if (!reservedMatches.has(`${room.roomId}:${room.matchId}`)) fail();
    } else if (room.game?.result) {
      const ledger = checkResult(room.roomId, room.matchId, room.game.result);
      if (!same(participants(room), ledger.participants) || ledger.status !== (room.phase === 'finished' ? 'completed' : 'aborted')) fail();
    }
    if (room.lastMatchResult) checkResult(room.roomId, room.lastMatchResult.matchId, room.lastMatchResult.result);
  }
  for (const summary of summaries) {
    const ledger = ledgerFor(summary.matchId);
    if (!ledger || ledger.roomId !== summary.roomId || ledger.endedAt !== summary.endedAt || ledger.reason !== summary.reason
        || ledger.status !== summary.status || ledger.ruleVersion !== summary.ruleVersion || ledger.scoringVersion !== summary.scoringVersion
        || ledger.accountGroup !== summary.accountGroup || ledger.settlementVersion !== summary.settlementVersion
        || !same(ledger.participants, summary.players.map(player => ({ userKey: player.userKey, seatId: player.seatId })))
        || !same(ledger.resultingDeltas, summary.deltas)
        || !same(ledger.balancesAfter, summary.players.map(player => ({ userKey: player.userKey, total: player.balanceAfter })))) fail();
  }
  return true;
}

/** Current empty paper needs no stored row. Retired questions stay recoverable
 * until sweep, and must still belong to a known live or archived match. */
export function validateDrawingRecoveryReferences({rooms,canvases,wordbankState,summaries}) {
  const live=new Map(rooms.map(room=>[room.roomId,room]));
  const archived=new Set(summaries.map(summary=>`${summary.roomId}:${summary.matchId}`));
  for(const canvas of canvases.filter(value=>value.kind==='canvas')) {
    const room=live.get(canvas.roomId),number=/^dg-turn-([1-9]\d{0,2})$/.exec(canvas.turnId);
    if(!number || Number(number[1])>40) throw new Error('Invalid canvas question reference');
    if(room?.matchId===canvas.matchId) {
      if(Number(number[1])>room.game.turnNumber) throw new Error('Future canvas question reference');
    } else if(!archived.has(`${canvas.roomId}:${canvas.matchId}`)) throw new Error('Orphan canvas match reference');
  }
  for(const room of rooms.filter(room=>room.phase==='waiting')) {
    const selection=room.drawConfig.contentSelection;
    if(selection===null) continue; // Pure-engine fixtures have no adopted pack.
    const pack=wordbankState.packs.find(value=>value.id===selection.packId);
    const release=wordbankState.releases.find(value=>value.packId===selection.packId&&value.version===selection.version);
    if(!pack || !release || !pack.references.some(ref=>ref.referenceId===`room-${room.roomId}`&&ref.version===selection.version)
      || selection.categoryIds.some(id=>!release.categories.some(category=>category.id===id&&category.status==='active')))
      throw new Error('Waiting room release reference mismatch');
  }
  return true;
}
function writeDatabase(path, rows, metadata) {
  const db = new DatabaseSync(path);
  try {
    db.exec(SCHEMA); db.exec('BEGIN');
    const insert = db.prepare('INSERT INTO game_records(key,revision,expires_ms,version,payload) VALUES (?,?,?,?,?)');
    for (const row of rows) insert.run(row.key, row.revision, row.expiresAt, row.v, row.payload);
    const meta = db.prepare('INSERT INTO game_metadata(name,value) VALUES (?,?)');
    for (const [name, value] of Object.entries(metadata)) meta.run(name, value);
    db.exec('COMMIT');
  } finally { db.close(); }
  chmodSync(path, 0o600);
}
function publish(path, destination) {
  // Hard-link publication is atomic and cannot replace an existing file.
  linkSync(path, destination); chmodSync(destination, 0o600);
}
function openRead(path) {
  const db = new DatabaseSync(path, { readOnly: true });
  try { db.exec('PRAGMA busy_timeout=5000; PRAGMA trusted_schema=OFF'); return db; }
  catch (error) { db.close(); throw error; }
}

/** Read-only consistent validation before a candidate may serve the existing business database. */
export function verifyLiveStore({ sourcePath, key, now = Date.now, gameRegistry } = {}) {
  checkSource(sourcePath);
  const db = openRead(sourcePath);
  try {
    db.exec('BEGIN');
    const rows = checkedRows(db, key, { artifact: false,checkedAt:now(), gameRegistry });
    const counts = {};
    for (const row of rows) counts[scopeOf(row)] = (counts[scopeOf(row)] ?? 0) + 1;
    return { recordCount: rows.length, scopes: Object.keys(counts).sort(), counts };
  } finally {
    try { db.exec('ROLLBACK'); } finally { db.close(); }
  }
}

/** SQLite online backup API captures committed WAL data without copying a changing main file. */
export async function backupStore({ sourcePath, destinationPath, key, now = Date.now, gameRegistry } = {}) {
  paths(sourcePath, destinationPath);
  const temporary = mkdtempSync(join(dirname(destinationPath), '.game-backup-'));
  let source, snapshot;
  try {
    source = openRead(sourcePath);
    const snapshotPath = join(temporary, 'snapshot.sqlite');
    await backup(source, snapshotPath);
    source.close(); source = null;
    chmodSync(snapshotPath, 0o600);
    snapshot = openRead(snapshotPath);
    const checkedAt=now();
    const allRows = checkedRows(snapshot, key,{checkedAt, gameRegistry});
    const rows = allRows.filter((row) => RECOVERY_SCOPES.includes(scopeOf(row)));
    const manifest = { format: 1, keyId: encryptionKeyId(key), createdAt: checkedAt, recordCount: rows.length,
      scopes: RECOVERY_SCOPES, digest: digestRows(rows), authSessionsIncluded: false };
    const signed = { ...manifest, signature: sign(key, manifest) };
    snapshot.close(); snapshot = null;
    const path = join(temporary, 'business.sqlite');
    writeDatabase(path, rows, { 'key-id': manifest.keyId, 'backup-manifest': JSON.stringify(signed) });
    const output = openRead(path);
    try { checkedRows(output, key, { artifact: true, gameRegistry }); } finally { output.close(); }
    publish(path, destinationPath);
    return { ...manifest, path: destinationPath, excludedRecords: allRows.length - rows.length };
  } finally {
    source?.close(); snapshot?.close();
    rmSync(temporary, { recursive: true, force: true }); // Only this call's private, newly-created workspace.
  }
}

function signedBackupManifest(db, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Recovery requires the existing 32-byte encryption key');
  const encoded = db.prepare('SELECT value FROM game_metadata WHERE name=?').get('backup-manifest')?.value;
  const parsed = JSON.parse(encoded ?? 'null');
  if (!parsed || typeof parsed !== 'object') throw new Error('Backup manifest missing');
  const { signature, ...manifest } = parsed;
  const expected = sign(key, manifest);
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)
      || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
      || manifest.format !== 1 || manifest.keyId !== encryptionKeyId(key)
      || !Number.isSafeInteger(manifest.createdAt) || manifest.createdAt < 0
      || !Number.isSafeInteger(manifest.recordCount) || manifest.recordCount < 0
      || !/^[a-f0-9]{64}$/.test(manifest.digest ?? '') || manifest.authSessionsIncluded !== false
      || ![RECOVERY_SCOPES, OUTPOST_BACKUP_SCOPES, INVESTIGATION_BACKUP_SCOPES, NONAME_BACKUP_SCOPES, HYAKKI_RECOVERY_SCOPES, SCORE_RECOVERY_SCOPES, DRAWING_RECOVERY_SCOPES, HISTORY_RECOVERY_SCOPES, CHAT_RECOVERY_SCOPES, LEGACY_RECOVERY_SCOPES].some((scopes) => JSON.stringify(manifest.scopes) === JSON.stringify(scopes))) throw new Error('Backup manifest verification failed');
  return manifest;
}

/** Verify the signed artifact and every encrypted row without re-running game restore logic. */
export function verifyBackupForRetention({ sourcePath, key }) {
  checkSource(sourcePath);
  const db = openRead(sourcePath);
  try {
    db.exec('BEGIN');
    const manifest = signedBackupManifest(db, key);
    const scopes = new Set(manifest.scopes);
    const digest = createHash('sha256').update('[');
    let count = 0;
    for (const row of db.prepare(SELECT).iterate()) {
      if (!scopes.has(scopeOf(row))) throw new Error('Backup manifest verification failed');
      if (count++) digest.update(',');
      digest.update(JSON.stringify(row));
    }
    if (count !== manifest.recordCount || digest.update(']').digest('hex') !== manifest.digest) {
      throw new Error('Backup manifest verification failed');
    }
    return manifest;
  } finally { db.close(); }
}

export function verifyBackup({ sourcePath, key, gameRegistry } = {}) {
  checkSource(sourcePath);
  const db = openRead(sourcePath);
  try {
    const rows = checkedRows(db, key, { artifact: true, gameRegistry });
    const manifest = signedBackupManifest(db, key);
    if (manifest.recordCount !== rows.length || manifest.digest !== digestRows(rows)
        || rows.some((row) => !manifest.scopes.includes(scopeOf(row)))) throw new Error('Backup manifest verification failed');
    return { manifest, rows, chatIncluded: manifest.scopes.includes('room-chat'),
      historyIncluded: manifest.scopes.includes('game-history') && manifest.scopes.includes('history-index'),
      scoresIncluded: ['game-score-ledger', 'game-score-balances', 'game-score-meta'].every(scope => manifest.scopes.includes(scope)),
      hyakkiEventsIncluded: Object.values(HYAKKI_EVENT_SCOPES).every(scope => manifest.scopes.includes(scope)) };
  } finally { db.close(); }
}

/** Creates a fresh database only. The operator stops the BFF and switches its configured path afterwards. */
export function restoreStore({ sourcePath, destinationPath, key, offline = false, gameRegistry } = {}) {
  if (offline !== true) throw new Error('Restore requires explicit offline confirmation');
  paths(sourcePath, destinationPath);
  const { manifest, rows, chatIncluded, historyIncluded, scoresIncluded, hyakkiEventsIncluded } = verifyBackup({ sourcePath, key, gameRegistry });
  const temporary = mkdtempSync(join(dirname(destinationPath), '.game-restore-'));
  try {
    const path = join(temporary, 'restored.sqlite');
    // Do not retain a backup manifest that normal runtime writes would invalidate.
    writeDatabase(path, rows, { 'key-id': manifest.keyId });
    publish(path, destinationPath);
    return { path: destinationPath, recordCount: rows.length, keyId: manifest.keyId,
      backupCreatedAt: manifest.createdAt, authSessionsRestored: false, chatIncluded, historyIncluded, scoresIncluded, hyakkiEventsIncluded };
  } finally { rmSync(temporary, { recursive: true, force: true }); }
}
