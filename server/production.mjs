import { startNonameRuntime } from './noname-runtime.mjs';
import {readVoiceConfiguration,startProductionVoice} from './room-voice-process.mjs';
import { DatabaseSync } from 'node:sqlite';
import { lstatSync, statfsSync } from 'node:fs';
import { dirname } from 'node:path';
import { readSettings } from './config.mjs';
import { createRuntime } from './runtime.mjs';
import { createUnifiedServer } from './unified-http.mjs';
import { verifyLiveStore } from './backup.mjs';

export function runtimeVersions() {
  const parts = process.versions.node.split('.').map(Number);
  if (parts[0] < 22 || (parts[0] === 22 && (parts[1] < 23 || (parts[1] === 23 && parts[2] < 2)))) throw new Error('Unsupported Node runtime');
  const db = new DatabaseSync(':memory:');
  let sqlite;
  try { sqlite = db.prepare('SELECT sqlite_version() AS version').get().version; } finally { db.close(); }
  const version = sqlite.split('.').map(Number);
  // The tested branch includes the upstream WAL-reset fix. Older backports require separate review.
  if (version[0] < 3 || (version[0] === 3 && (version[1] < 51 || (version[1] === 51 && version[2] < 3)))) throw new Error('SQLite WAL fix is required');
  return { node: process.versions.node, sqlite };
}
export async function closeRuntime(runtime) {
  let voiceError;try{try{await runtime.nonameRuntime?.stop();}finally{await runtime.voiceHub?.close();}}catch(error){voiceError=error;}runtime.preview?.close();
  try { try { await runtime.canvases?.close(); } finally { await runtime.chat?.close(); } }
  finally { try { await runtime.rooms.close(); } finally {
    try { await runtime.identityRuntime?.close(); } finally { runtime.storage.close(); }
  } }
  if(voiceError)throw voiceError;
}
export async function prepareProduction(env = process.env) {
  const versions = runtimeVersions();
  const settings = readSettings(env);
  if (!settings.production) throw new Error('Production entry requires NODE_ENV=production');
  const voiceConfiguration=await readVoiceConfiguration(env);
  let liveStoreValidation;
  // Validate the original bytes before any domain initializer creates a seed
  // or repairs an index. Only an absent database is eligible for first boot.
  try {
    lstatSync(settings.storePath);
    liveStoreValidation = verifyLiveStore({ sourcePath: settings.storePath, key: settings.storeKey });
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const runtime = createRuntime(settings, { identityEnv: env });
  try {
    const disk = statfsSync(dirname(settings.storePath));
    if (disk.bavail * disk.bsize < 256 * 1024 * 1024) throw new Error('Insufficient persistent disk space');
    await runtime.storage.adapter.get('health-check');
    // Startup recovery can settle interrupted games. Do not report readiness
    // or validate the initialized store until those atomic commits finish.
    await runtime.rooms.ready;
    await runtime.wordbankReady;
    await runtime.relayReady;
    await runtime.canvases?.ready;
    // Recheck the compatible initialized state without replacing the original
    // read-only report for an existing database.
    const initialized = verifyLiveStore({ sourcePath: settings.storePath, key: settings.storeKey });
    liveStoreValidation ??= initialized;
  } catch (error) { try { await closeRuntime(runtime); } finally { throw error; } }
  const prepared={...runtime,versions,liveStoreValidation};Object.defineProperty(prepared,'voiceConfiguration',{value:voiceConfiguration});return prepared;
}
export async function startProduction(env = process.env) {
  const runtime = await prepareProduction(env);
  let server;
  try {
    runtime.voiceHub=await startProductionVoice(runtime.voiceConfiguration);
    runtime.nonameRuntime=await startNonameRuntime(env,runtime.settings,runtime.storage);
    server = createUnifiedServer({ ...runtime, entries: runtime.settings.entries });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(runtime.settings.port, runtime.settings.host, resolve); });
  } catch (error) {
    try { if (server) await server.shutdown(); else await closeRuntime(runtime); }
    finally { throw error; }
  }
  return { server, ...runtime };
}
