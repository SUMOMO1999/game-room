import { choicePoolVersion } from '../../../app/games/last-hand/rules/expansion-items.mjs';
import { choiceEnabled, expansionProblem } from '../../../app/games/last-hand/rules/expansion.mjs';
import { newMatch, defaults, settings, applyMove, viewFor, step, dueAt, seatDeadline } from '../../../app/games/last-hand/rules/match.mjs';
import { version, phaseMs } from '../../../app/games/last-hand/rules/table.mjs';
import { opponent } from '../../../app/games/last-hand/rules/opponent.mjs';
import {
  items, battleToolFor, hasWeightedRanks, usesBuildRules, usesRouteRules, usesLongStreetTiers,
  requiresScoringAcknowledgement, legacySurvivalScoringVersion, weightedScoringVersion,
  previousPointsVersion, previousSurvivalVersion, routePointsVersion, survivalScoringVersion,
  doubleCoinPointsVersion, longStreetPointsVersion, longStreetSurvivalVersion,
} from '../../../app/games/last-hand/rules/catalog.mjs';
import { trickProblem } from '../../../app/games/last-hand/rules/auction-tricks.mjs';
import { pressureProblem } from '../../../app/games/last-hand/rules/auction-pressure.mjs';
import { handcraftPoolVersion, bestPointsVersion, handcraftSurvivalVersion, usesHandcraft, openPoolVersion, openPointsVersion, openSurvivalVersion, usesOpenRoutes } from '../../../app/games/last-hand/rules/handcraft.mjs';
import {expandedPoolVersion,expandedPointsVersion,expandedSurvivalVersion,usesExpandedPool} from '../../../app/games/last-hand/rules/expanded-pool.mjs';
import { routePoolVersion } from '../../../app/games/last-hand/rules/route-items.mjs';
import { buildPoolVersion } from '../../../app/games/last-hand/rules/build-items.mjs';
import { coinAward } from '../../../app/games/last-hand/rules/build-rewards.mjs';
import { interactionProblem } from '../../../app/games/last-hand/rules/interactions.mjs';
export const gameType = 'last-hand';
const invalid = (message) => ({ status: 400, code: 'INVALID_ACTION', message });
const integer = (n) => Number.isSafeInteger(n) && n >= 0;
const previousHealthChoices = [3, 5, 8, 10, 12, 16, 20];
function needsNewSnapshot(room) {
  const health = room.tableOptions?.health ?? room.game?.settings?.health;
  return room.game?.scoreOnly === true || room.game?.interactionVersion === 1 ||
    (health != null && !previousHealthChoices.includes(health));
}
const fields = {
  avatar: ['ego'],
  eventPick:['slot'], eventTarget:['target'], eventPlay:['choice'],
  pick: ['item'],
  light: [],
  ledger: [],
  choiceSkill: ['key', 'card', 'second', 'target', 'rank', 'silver'],
  seal: ['skill', 'kind', 'silver', 'gold', 'card', 'item','fallback','target','offer','back'],
  peek: ['card'],
  submit: ['ids'],
  attack: ['target'],
  effect: ['item', 'card', 'second', 'rank', 'suit', 'other'],
};
function validate(a) {
  if (a.type !== 'tableMove') return null;
  const m = a.move;
  if (
    !/^[a-f0-9]{32}$/.test(a.matchId) ||
    !integer(a.seatRevision) ||
    (a.scoringVersion !== undefined && !integer(a.scoringVersion)) ||
    (a.clientScoringVersion !== undefined && !integer(a.clientScoringVersion)) ||
    (a.itemPoolVersion !== undefined && !integer(a.itemPoolVersion)) ||
    !m ||
    typeof m.type !== 'string' ||
    !Object.hasOwn(fields, m.type) ||
    Object.keys(m).some((k) => k !== 'type' && !fields[m.type].includes(k))
  )
    return invalid('无效的牌桌操作');
  if (m.type === 'seal' && (m.target != null && (typeof m.target !== 'string' || m.target.length>128) ||
      m.offer != null && (typeof m.offer !== 'string' || m.offer.length>32) ||
      m.back != null && (!integer(m.back) || m.back>=5))) return invalid('干扰目标无效');
  const shortId = (value, limit) => typeof value === 'string' && value.length > 0 && value.length <= limit;
  if (m.type === 'choiceSkill' && (!shortId(m.key, 32) ||
      ['card','second','target'].some(key=>m[key] != null && !shortId(m[key], key==='target' ? 128 : 32)) ||
      ['rank','silver'].some(key=>m[key] != null && !integer(m[key]))) ||
      m.skill != null && !shortId(m.skill, 80)) return invalid('技能选择无效');
  if (m.fallback != null && (typeof m.fallback !== 'string' || m.fallback.length>16)) return invalid('备选牌无效');
  if (m.type === 'eventPick' && (!integer(m.slot) || m.slot > 2) ||
      m.type === 'eventTarget' && (typeof m.target !== 'string' || m.target.length > 128) ||
      m.type === 'eventPlay' && (typeof m.choice !== 'string' || m.choice.length > 128))
    return invalid('互动选择无效');
  if (
    m.ids !== undefined &&
    (!Array.isArray(m.ids) ||
      m.ids.length > 5 ||
      !m.ids.every((x) => typeof x === 'string' && x.length <= 32))
  )
    return invalid('主手选择无效');
  return null;
}
function tableState(saved) {
  if (!saved.seats) return saved;
  const { seats, ...rest } = saved;
  return { ...rest, players: seats };
}
function roomState(table) {
  const { players: seats, ...rest } = table;
  return { ...rest, seats, players: seats.filter((p) => !p.bot).map(({ id, name }) => ({ id, name })) };
}
function wrapResult(result) {
  return result.state ? { ...result, state: roomState(result.state) } : result;
}
export function stateProblem(saved) {
  const g = saved && tableState(saved);
  const savedScoring = g?.scoringVersion ?? 1;
  const unsupportedItem = item => item?.pool === choicePoolVersion ? !choiceEnabled(g) || (g.scoreOnly ? item.survival : item.scoreOnly) : item?.pool === openPoolVersion ? !usesOpenRoutes(savedScoring) || (g.scoreOnly ? item.survival : item.scoreOnly) : item?.pool === handcraftPoolVersion ? !usesHandcraft(savedScoring) || item.scoreOnly && !g.scoreOnly : item?.pool===expandedPoolVersion ? !usesExpandedPool(savedScoring) || g.scoreOnly && item.survival : item?.pool === routePoolVersion ? !usesRouteRules(savedScoring) :
    !!item?.build && !usesBuildRules(savedScoring);
  if (
    !g ||
    g.ruleVersion !== version ||
    ![1, legacySurvivalScoringVersion, weightedScoringVersion, previousPointsVersion, previousSurvivalVersion, routePointsVersion, survivalScoringVersion, doubleCoinPointsVersion, longStreetPointsVersion, longStreetSurvivalVersion, expandedPointsVersion, expandedSurvivalVersion, bestPointsVersion, handcraftSurvivalVersion, openPointsVersion, openSurvivalVersion].includes(savedScoring) ||
    (hasWeightedRanks(savedScoring) && (g.scoreOnly !== true || g.interactionPointsVersion !== 2)) ||
    ([previousSurvivalVersion, survivalScoringVersion, longStreetSurvivalVersion, expandedSurvivalVersion, handcraftSurvivalVersion, openSurvivalVersion].includes(savedScoring) && (g.settings?.mode!=='survival' || g.scoreOnly!==undefined)) ||
    (usesOpenRoutes(savedScoring) ? g.itemPoolVersion !== openPoolVersion : usesHandcraft(savedScoring) ? ![handcraftPoolVersion,choicePoolVersion].includes(g.itemPoolVersion) : usesExpandedPool(savedScoring) ? g.itemPoolVersion !== expandedPoolVersion : usesRouteRules(savedScoring) ? g.itemPoolVersion !== routePoolVersion :
      usesBuildRules(savedScoring) ? g.itemPoolVersion !== buildPoolVersion : (g.itemPoolVersion || 1) >= buildPoolVersion) ||
    (g.scoreOnly !== undefined && (g.scoreOnly !== true || g.settings?.mode !== 'score' ||
      ['attack','hit'].includes(g.phase) || g.attacker != null || g.hit != null || g.protected != null)) ||
    !integer(g.epoch) ||
    !integer(g.seq) ||
    !integer(g.rng) ||
    !Object.hasOwn(phaseMs, g.phase) ||
    !Array.isArray(g.players) ||
    g.players.length < 2 ||
    g.players.length > 6 ||
    g.settings?.seats !== g.players.length ||
    new Set(g.players.map((p) => p.id)).size !== g.players.length
  )
    return '存档中的牌桌结构无效';
  try {
    settings(g.settings, g.settings.health);
  } catch {
    return '存档中的设置无效';
  }
  if (g.settings.matchMinutes ? !integer(g.matchDeadline) : g.matchDeadline != null)
    return '整桌结束时间无效';
  if (g.pausedAt != null && !integer(g.pausedAt)) return '暂停时间无效';
  if (g.battleEndHp !== undefined && (g.phase !== 'growth' || !Array.isArray(g.battleEndHp) ||
      g.battleEndHp.length !== g.players.length || !g.battleEndHp.every(integer)))
    return '战末生命记录无效';
  if (
    g.players.some(
      (p) =>
        ![p.revision, p.gold, p.silver, p.bank, p.score, p.hp, p.maxHp].every(integer) ||
        p.hp > p.maxHp ||
        (p.carryChapter!=null && (!usesExpandedPool(savedScoring) || !integer(p.carryChapter))) ||
        ([p.carryMark,p.carryNext].some(value=>value!=null && (!usesExpandedPool(savedScoring) || !/^[shcd](?:[2-9]|10)$/.test(value)))) ||
        ![p.eventAttack ?? 0,p.eventShield ?? 0].every(n => integer(n) && n <= 2) ||
        !Array.isArray(p.hand) ||
        p.hand.length > 12 ||
        !Array.isArray(p.relics) ||
        !Array.isArray(p.tools) ||
        (p.offeredSkills != null && (!usesOpenRoutes(savedScoring) && !choiceEnabled(g) || typeof p.offeredSkills!=='object' || Array.isArray(p.offeredSkills) ||
          Object.entries(p.offeredSkills).some(([id,count])=>items[id]?.kind!=='relic' || unsupportedItem(items[id]) || !integer(count) || count<1))) ||
        p.relics.some((id) => items[id]?.kind !== 'relic' || unsupportedItem(items[id])) ||
        p.tools.some((id) => items[id]?.kind !== 'tool' || unsupportedItem(items[id])) ||
        (usesBuildRules(savedScoring) && (!Array.isArray(p.draftTrace) || p.draftTrace.length>4 || !p.draftPosition ||
          p.draftTrace.some(row=>!row || !['pass','bid','blind'].includes(row.kind) || typeof row.won!=='boolean' ||
            ![row.contenders,row.silver,row.gold].every(integer)))) ||
        (p.boosts !== undefined &&
          (!Array.isArray(p.boosts) ||
            p.boosts.some(id=>battleToolFor(id)?.duration!=='battle' || unsupportedItem(battleToolFor(id))) ||
            new Set(p.boosts).size !== p.boosts.length)),
    )
  )
    return '席位资源无效';
  if (expansionProblem(g)) return '扩充技能记录无效';
  const allowInterference = usesHandcraft(savedScoring) && g.settings.expansion;
  if (pressureProblem(g,allowInterference) || trickProblem(g,allowInterference)) return '竞拍干扰记录无效';
  if (
    g.status === 'finished'
      ? g.phase !== 'finish' || !g.result?.winnerIds?.length || g.deadline !== null
      : g.status !== 'playing' || !integer(g.deadline)
  )
    return '对局阶段无效';
  if (usesBuildRules(savedScoring) && g.scoreOnly && g.status==='finished') {
    if (!g.coinAwards || !Array.isArray(g.result.standings) || g.result.standings.length!==g.players.length ||
        g.players.some(p=>{
          const award=g.coinAwards[p.id], row=g.result.standings.find(item=>item.id===p.id);
          if (!integer(g.handPointsTotal) || !award || !row || !row.coinAward || row.score!==p.score) return true;
          const expected=coinAward(p.silver, p.gold, g.handPointsTotal, g.players.length, savedScoring);
          return Object.keys(expected).some(key=>award[key]!==expected[key] || row.coinAward[key]!==expected[key]);
        }))
      return '终场余筹记录无效';
  } else if (g.coinAwards!==undefined) return '此牌局没有终场余筹记录';
  return interactionProblem(g);
}
export const adapter = {
  gameType,
  allowsSolo: true,
  minPlayers: 1,
  maxPlayers: 6,
  ruleVersions: [version],
  usesActionIntents: true,
  actionTypes: ['tableMove'],
  concurrentActionTypes: ['tableMove'],
  configurationFields: ['tableOptions'],
  roomDefaults: () => ({ tableOptions: { ...defaults } }),
  configurationSupportProblem: () => null,
  configure(room, a) {
    try {
      const s = settings(a.tableOptions, room.tableOptions?.health);
      if ((room.players?.length || 0) > s.seats) return { problem: invalid('已有玩家多于席数') };
      return { updates: { tableOptions: s }, text: '更新了竞拍牌桌设置' };
    } catch (e) {
      return { problem: invalid(e.message) };
    }
  },
  roomView: (r, { now } = {}) => ({ tableOptions: r.tableOptions, pausedAt: r.game?.pausedAt ?? null, serverTime: now }),
  participantLimits: (r) => ({
    waiting: { min: 1, max: r.tableOptions?.seats ?? 6 },
    playing: { min: 1, max: r.tableOptions?.seats ?? 6 },
  }),
  gameOptions: (r, c) => ({
    settings: r.tableOptions,
    previousHealth: r.tableOptions.health,
    seed: c.serverRandomInt(0x100000000),
    now: c.now,
    matchId: c.matchId,
  }),
  createGame: (p, c) => roomState(newMatch(p, c)),
  privateView: (g, id) => viewFor(tableState(g), id),
  spectatorView: (g) => viewFor(tableState(g), null),
  stateProblem,
  validateAction: validate,
  actionFields: (t) => (t === 'tableMove' ? ['matchId', 'seatRevision', 'scoringVersion', 'clientScoringVersion', 'itemPoolVersion', 'move'] : null),
  applyGameAction(g, id, a, ctx) {
    if (usesRouteRules(g.scoringVersion) && a.itemPoolVersion !== g.itemPoolVersion)
      return {ok:false, code:'ITEM_POOL_CHANGED', error:'本桌使用新版技能，请刷新棋牌室后回到原座。'};
    if ((g.scoringVersion >= weightedScoringVersion && a.scoringVersion !== g.scoringVersion) ||
        (requiresScoringAcknowledgement(g.scoringVersion) && a.clientScoringVersion !== g.scoringVersion))
      return { ok: false, code: 'SCORING_VERSION_CHANGED', error: '牌桌计分已更新，请从棋牌室重新进入本桌。' };
    return wrapResult(applyMove(tableState(g), id, a, ctx.now));
  },
  actionConcurrencyProblem: (r, id, a) =>
    r.matchId === a.matchId ? null : { status: 409, code: 'SEAT_CHANGED', message: '上一场已结束' },
  actionDeadline: (r, a, id) => (a.type === 'tableMove' && r.game ? seatDeadline(tableState(r.game), id) : null),
  nextSystemStep: (g) =>
    g.status === 'playing'
      ? { matchId: g.matchId, seq: g.seq, epoch: g.epoch, deadline: dueAt(tableState(g)) }
      : null,
  applySystemStep: (g, s, c) => wrapResult(step(tableState(g), c.now, opponent)),
  describeSystemStep: () => null,
  onPhaseChanged(game, phase, now) {
    if (phase === 'paused' && game.pausedAt == null) return { ok: true, state: { ...game, pausedAt: now } };
    if (phase !== 'playing' || game.pausedAt == null) return { ok: true, state: game };
    const { pausedAt, ...state } = game;
    const elapsed = Math.max(0, now - pausedAt);
    for (const key of ['deadline', 'botAt', 'matchDeadline']) {
      if (state[key] != null) state[key] += elapsed;
    }
    return { ok: true, state };
  },
  playersChanged(r) {
    if (r.phase === 'waiting') for (const p of r.players) p.ready = false;
  },
  playerSummary: () => ({}),
  playerResult: (r, id) => ({
    outcome: !r ? 'unscored' : !r.winnerIds.includes(id) ? 'loss' : r.tie ? 'draw' : 'win',
    remainingPoints: null,
  }),
  historyPlayerProblem: (status, p) =>
    p.remainingPoints !== null ||
    !(status === 'completed' ? ['win', 'draw', 'loss'] : ['unscored']).includes(p.outcome),
  historyOutcomeProblem: (wins, draws, n) => n < 1 || n > 6 || wins > 1 || (wins && draws) || draws > n,
  describeAction: () => null,
  supportsTimeout: () => false,
  applyTimeout: () => ({ ok: false, error: '使用公共计时' }),
  describeTimeout: () => '',
  turnTimeoutMs: () => 0,
  snapshotSchema: room => {
    if (room.game && choiceEnabled(room.game)) return 35;
    if (usesOpenRoutes(room.game?.scoringVersion)) return 34;
    if (usesHandcraft(room.game?.scoringVersion)) return 33;
    if (usesExpandedPool(room.game?.scoringVersion)) return 32;
    if (usesLongStreetTiers(room.game?.scoringVersion)) return 31;
    if (room.game?.scoringVersion === doubleCoinPointsVersion) return 30;
    if (usesRouteRules(room.game?.scoringVersion)) return 29;
    if (usesBuildRules(room.game?.scoringVersion)) return 28;
    if (room.game?.scoringVersion === weightedScoringVersion) return 27;
    if (room.game?.interactionPointsVersion === 2) return 26;
    if (needsNewSnapshot(room)) return 25;
    return room.tableOptions.sections > 4 || room.tableOptions.health > 10 || room.phase === 'paused' ? 24 : 23;
  },
  snapshotProblem: (s) => {
    if (s.gameType !== gameType) return true;
    if (s.game && choiceEnabled(s.game)) return s.schemaVersion !== 35;
    if (usesOpenRoutes(s.game?.scoringVersion)) return s.schemaVersion !== 34;
    if (usesHandcraft(s.game?.scoringVersion)) return s.schemaVersion !== 33;
    if (usesExpandedPool(s.game?.scoringVersion)) return s.schemaVersion !== 32;
    if (usesLongStreetTiers(s.game?.scoringVersion)) return s.schemaVersion !== 31;
    if (s.game?.scoringVersion === doubleCoinPointsVersion) return s.schemaVersion !== 30;
    if (usesRouteRules(s.game?.scoringVersion)) return s.schemaVersion !== 29;
    if (usesBuildRules(s.game?.scoringVersion)) return s.schemaVersion !== 28;
    if (s.game?.scoringVersion === weightedScoringVersion) return s.schemaVersion !== 27;
    if (s.game?.interactionPointsVersion === 2) return s.schemaVersion !== 26;
    return ![23, 24, 25].includes(s.schemaVersion) || (s.schemaVersion === 25) !== needsNewSnapshot(s);
  },
  roomStateProblem: (s, roles) =>
    !roles || !s.tableOptions || (s.game && s.game.matchId !== s.matchId) ? '房间与牌局不匹配' : null,
};
