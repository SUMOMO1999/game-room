import {validCheckpoint} from '../app/games/outpost/checkpoint.mjs';
import {RoomError} from '../app/rooms.mjs';

export const saveScope = 'type-help-saves';
export const maxSaveBytes = 2 * 1024 * 1024;
export function validEditionSave(save) {
  return !!save && typeof save === 'object' && Object.keys(save).length === 2 &&
    typeof save.key === 'string' && /^[a-zA-Z0-9_-]{1,96}\.saves$/.test(save.key) &&
    typeof save.data === 'string' && save.data.length > 0 && Buffer.byteLength(save.data) <= maxSaveBytes;
}

export const outpostScope = 'outpost-saves';
export function validOutpostSave(save) {
  if (!validEditionSave(save) || save.key !== 'outpost-1.saves' || Buffer.byteLength(save.data) > 512 * 1024) return false;
  try { return validCheckpoint(JSON.parse(save.data)); } catch { return false; }
}
export async function accountSave({req,res,webRequest,sessions,storage,reply,readJson,fence}, outpost=false) {
  const scope = outpost ? outpostScope : saveScope;
  const valid = outpost ? validOutpostSave : validEditionSave;
  if (!['PUT','GET'].includes(req.method)) return reply(res,405,null,{Allow:'GET, PUT'});
  const session = await sessions.authorize(webRequest,{fresh:true,touch:false});
  if (req.headers['x-game-save-owner'] !== session.userKey) throw new RoomError(403,'ACCOUNT_CHANGED','账号已切换。');
  if (req.method === 'PUT') sessions.checkWrite(webRequest,session);
  const body = req.method === 'PUT' ? await readJson(req,maxSaveBytes * 2 + 1024) : null;
  const current = await storage.read(scope,session.userKey);
  const version = current?.value.version ?? 0;
  const headers = {'Cache-Control':'private, no-store','Vary':'Cookie'};
  if (req.method === 'GET') {
    await fence(session);
    return reply(res,200,{version,save:current?.value.save ?? null},headers);
  }
  if (!body || Object.keys(body).length !== 2 || !Number.isSafeInteger(body.version) ||
      body.version < 0 || !valid(body.save)) throw new RoomError(400,'INVALID_SAVE','存档格式无效。');
  await fence(session);
  // Lost response after a successful upload may safely be retried.
  if (current?.value.save.key === body.save.key && current.value.save.data === body.save.data)
    return reply(res,200,{version},headers);
  if (version !== body.version) return reply(res,409,{error:'save_conflict'},headers);
  const value = {userKey:session.userKey,version:version+1,save:body.save};
  const committed = await storage.guardedCAS(scope,session.userKey,current?.version ?? null,value,
    Number.MAX_SAFE_INTEGER,{scope:'sessions',id:session.id,version:session.authorizationVersion,
      validUntil:Math.min(session.idleUntil,session.expiresAt)});
  if (!committed) return reply(res,409,{error:'save_conflict'},headers);
  return reply(res,200,{version:value.version},headers);
}
