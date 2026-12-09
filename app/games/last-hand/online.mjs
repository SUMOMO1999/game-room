import { requiresScoringAcknowledgement } from './rules/catalog.mjs';
import { handcraftPoolVersion } from './rules/handcraft.mjs';
import {expandedPoolVersion} from './rules/expanded-pool.mjs';
import { routePoolVersion } from './rules/route-items.mjs';
import { unique, getObj, saveObj } from './widgets.mjs';
import { request, watchSeat } from './room-bridge.mjs';
export { request };

function moveSignature(move) {
  if (!move) return '';
  const usesMarketCard = move.type !== 'seal' || move.kind === 'bid' || move.item === 'reserve';
  const fields = Object.keys(move).sort().filter(key => usesMarketCard || key !== 'card');
  return JSON.stringify(fields.map(key => [key, move[key]]));
}

function expectOriginalMove(original, requested) {
  if (moveSignature(original) === moveSignature(requested)) return;
  const labels = { bid: '出价', pass: '跳过', blind: '抽牌' };
  const label = original?.type === 'seal' ? labels[original.kind] : null;
  throw new Error(label ? `「${label}」结果尚未确认，请按原选择重试。` : '上一手结果尚未确认，请按原选择重试。');
}

export function connectRoom(first, onView, onConnection, onChat) {
  let room = first,
    closed = false,
    source = null,
    moveFlight = null,
    syncFlight = null;
  const path = '/' + first.roomCode,
    slot = 'olh:pending:' + first.roomCode + ':' + first.selfId;
  const accept = (v) => {
    if (!closed && v?.roomCode === first.roomCode && v.revision >= room.revision) {
      room = v;
      onView(v);
    }
  };
  async function readView() {
    try {
      accept(await request(path));
      reconcilePending();
      if (!closed) onConnection(true);
    } catch {
      if (!closed) onConnection(false);
    }
  }
  async function sync() {
    if (closed) return;
    if (!syncFlight) syncFlight = readView().finally(() => { syncFlight = null; });
    return syncFlight;
  }
  async function post(a) {
    const result = await request(path + '/act', a);
    if (result.view) accept(result.view);
    return result;
  }
  function clearPending(id) {
    if (getObj(slot)?.requestId === id) saveObj(slot, null);
  }
  function reconcilePending(queued = getObj(slot)) {
    if (!queued || closed) return null;
    if (
      queued.matchId !== room.matchId ||
      room.actionReceipts?.some((x) => x.requestId === queued.requestId) ||
      queued.seatRevision !== room.game?.own?.revision
    ) {
      clearPending(queued.requestId);
      return null;
    }
    return queued;
  }
  async function submit(a) {
    try {
      const result = await post(a);
      if (a.type === 'tableMove') clearPending(a.requestId);
      return result;
    } catch (e) {
      if (a.type === 'tableMove' && e.status && e.status < 500) clearPending(a.requestId);
      await sync();
      throw e;
    }
  }
  function submitMove(a) {
    const promise = submit(a).finally(() => {
      moveFlight = null;
    });
    moveFlight = { move: a.move, promise };
    return promise;
  }
  async function setReady(ready) {
    // Other seats may ready up together. Retry only a rejected revision and
    // only while this seat is still deciding under the same table options.
    const options = JSON.stringify(room.tableOptions);
    const match = room.matchId;
    const seats = room.tableOptions.seats;
    for (let attempt = 0; ; attempt++) {
      const expectedRevision = room.revision;
      try {
        return await post({ type: 'ready', ready, expectedRevision, requestId: unique() });
      } catch (e) {
        await sync();
        const self = room.players.find((p) => p.id === first.selfId);
        if (e.code !== 'REVISION_CONFLICT' || closed || !self || room.phase !== 'waiting' ||
            room.matchId !== match || JSON.stringify(room.tableOptions) !== options) throw e;
        if (self.ready === ready) return;
        if (room.revision <= expectedRevision || attempt >= seats) throw e;
      }
    }
  }
  async function action(type, values = {}) {
    if (type === 'ready') return setReady(values.ready);
    const isMove = type === 'tableMove';
    if (isMove && moveFlight) {
      expectOriginalMove(moveFlight.move, values.move);
      return moveFlight.promise;
    }
    const previous = isMove ? getObj(slot) : null;
    if (previous) {
      const queued = reconcilePending(previous);
      if (!queued) return;
      expectOriginalMove(queued.move, values.move);
      return submitMove(queued);
    }
    const a = { type, expectedRevision: room.revision, requestId: unique(), ...values };
    if (!isMove) return submit(a);
    a.matchId = room.matchId;
    a.seatRevision = room.game.own.revision;
    a.scoringVersion = room.game.scoringVersion || 1;
    if (requiresScoringAcknowledgement(a.scoringVersion)) a.clientScoringVersion = a.scoringVersion;
    if ([routePoolVersion,expandedPoolVersion,handcraftPoolVersion].includes(room.game.itemPoolVersion)) a.itemPoolVersion = room.game.itemPoolVersion;
    saveObj(slot, a);
    return submitMove(a);
  }
  // The first current view can settle a pending move. Only a player action
  // may resubmit an operation whose result is still unknown.
  source = watchSeat(first, accept, onConnection, reconcilePending, onChat);
  return {
    action,
    sync,
    async chatHistory(query) {
      if (!source) throw Error('正在恢复房间连接');
      return source.client.chatHistory(query);
    },
    async sendChat(message) {
      if (!source) throw Error('正在恢复房间连接');
      return source.client.sendChat(message);
    },
    close() {
      closed = true;
      source?.close();
    },
  };
}
