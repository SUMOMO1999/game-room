// source/party/bull-engine.mjs
/*!
MIT License

Copyright (c) 2026 NFraw

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var TOTAL_CARDS = 104;
var HAND_SIZE = 10;
function cattleHeads(value) {
  let heads = 0;
  if (value % 11 === 0) heads += 5;
  if (value % 10 === 0) heads += 3;
  else if (value % 5 === 0) heads += 2;
  return heads === 0 ? 1 : heads;
}
function buildDeck() {
  const deck = [];
  for (let i = 1; i <= TOTAL_CARDS; i++) {
    deck.push({ id: `nimmt-${i}`, suit: "none", rank: String(i), value: i, deckIndex: i - 1 });
  }
  return deck;
}
function createNimmtGame(playerIds, randomInt) {
  const deck = buildDeck();
  for (let i = deck.length - 1; i > 0; --i) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const players = playerIds.map((id) => ({ id, hand: [], score: 0, scorePile: [] }));
  for (let i = 0; i < HAND_SIZE; i++) {
    for (const p of players) p.hand.push(deck.pop());
  }
  const board = [[], [], [], []];
  for (let r = 0; r < 4; r++) board[r].push(deck.pop());
  return {
    players,
    board,
    phase: "selecting",
    round: 1,
    committed: playerIds.map(() => null),
    revealQueue: [],
    resolveStep: 0,
    pendingPickup: null,
    pendingCard: null,
    resolveSteps: [],
    lastResolve: null,
    winner: null,
    winnerIndex: null
  };
}
function findTargetRow(board, value) {
  let bestRow = null;
  let bestEnd = -1;
  for (let r = 0; r < board.length; r++) {
    const rowEnd = board[r][board[r].length - 1]?.value;
    if (rowEnd !== void 0 && rowEnd < value && rowEnd > bestEnd) {
      bestEnd = rowEnd;
      bestRow = r;
    }
  }
  return bestRow;
}
function selectCard(state, playerIdx, cardId) {
  if (state.phase !== "selecting") return false;
  const player = state.players[playerIdx];
  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return false;
  const card = player.hand.splice(idx, 1)[0];
  const prev = state.committed[playerIdx];
  if (prev) player.hand.push(prev);
  state.committed[playerIdx] = card;
  if (state.committed.every((c) => c !== null)) {
    state.phase = "resolving";
    state.revealQueue = state.committed.map((c, i) => ({ playerIndex: i, card: c })).sort((a, b) => a.card.value - b.card.value);
    state.resolveStep = 0;
    state.resolveSteps = [];
    resolveNext(state);
  }
  return true;
}
function chooseRow(state, playerIdx, rowIndex) {
  if (state.phase !== "resolving") return false;
  if (state.pendingPickup !== playerIdx) return false;
  if (rowIndex < 0 || rowIndex >= state.board.length) return false;
  const card = state.pendingCard;
  const row = state.board[rowIndex];
  const heads = row.reduce((sum, c) => sum + cattleHeads(c.value), 0);
  state.players[playerIdx].score += heads;
  state.players[playerIdx].scorePile.push(...row);
  state.board[rowIndex] = [card];
  state.resolveSteps.push({ playerIndex: playerIdx, card, placedRow: rowIndex, pickedUpRow: rowIndex, gainedHeads: heads });
  state.pendingPickup = null;
  state.pendingCard = null;
  state.resolveStep++;
  resolveNext(state);
  return true;
}
function resolveNext(state) {
  while (state.resolveStep < state.revealQueue.length) {
    const { playerIndex, card } = state.revealQueue[state.resolveStep];
    const rowIndex = findTargetRow(state.board, card.value);
    if (rowIndex === null) {
      state.pendingPickup = playerIndex;
      state.pendingCard = card;
      return;
    }
    resolveIntoRow(state, playerIndex, card, rowIndex);
    state.resolveStep++;
  }
  finishRound(state);
}
function resolveIntoRow(state, playerIndex, card, rowIndex) {
  const row = state.board[rowIndex];
  let gainedHeads = 0;
  let pickedUpRow = null;
  if (row.length >= 5) {
    const taken = row.splice(0, row.length);
    gainedHeads = taken.reduce((sum, c) => sum + cattleHeads(c.value), 0);
    state.players[playerIndex].score += gainedHeads;
    state.players[playerIndex].scorePile.push(...taken);
    pickedUpRow = rowIndex;
    row.length = 0;
  }
  row.push(card);
  state.resolveSteps.push({ playerIndex, card, placedRow: rowIndex, pickedUpRow, gainedHeads });
}
function finishRound(state) {
  state.lastResolve = state.resolveSteps;
  state.resolveSteps = [];
  state.committed = state.players.map(() => null);
  state.revealQueue = [];
  state.resolveStep = 0;
  state.pendingPickup = null;
  state.pendingCard = null;
  if (state.round >= 10) {
    const wi = computeWinner(state);
    state.phase = "ended";
    state.winnerIndex = wi;
    state.winner = wi === null ? null : state.players[wi].id;
  } else {
    state.round++;
    state.phase = "selecting";
  }
}
function computeWinner(state) {
  if (state.players.length === 0) return null;
  let best = 0;
  for (let i = 1; i < state.players.length; i++) {
    const cur = state.players[best];
    const cand = state.players[i];
    if (cand.score < cur.score) best = i;
    else if (cand.score === cur.score && cand.scorePile.length < cur.scorePile.length) best = i;
  }
  return best;
}

// source/party/bull.mjs
var sumRow = (row) => row.reduce((n, v) => n + cattleHeads(v), 0);
var target = (board, n) => findTargetRow(board.map((row) => row.map((value) => ({ value }))), n);
var numbers = (cards) => cards.map((card) => card.value);
var steps = (list) => list.map(({ playerIndex, card, placedRow, gainedHeads }) => ({ seat: playerIndex, n: card.value, row: placedRow, points: gainedHeads }));
var stages = { selecting: "choose", resolving: "collect", ended: "result" };
var bull = {
  title: "牛头王",
  min: 2,
  max: 10,
  seconds: 75,
  actions: { "commit-number": ["number"], "take-row": ["row"] },
  init(ids, randomInt) {
    return createNimmtGame(ids, randomInt);
  },
  phase(s) {
    return stages[s.phase];
  },
  active(s) {
    return s.pendingPickup ?? 0;
  },
  result(s) {
    if (s.phase !== "ended") return null;
    const best = s.players[computeWinner(s)];
    const winners2 = s.players.filter((p) => p.score === best.score && p.scorePile.length === best.scorePile.length);
    return {
      reason: "十轮结束，牛头最少获胜",
      winnerIds: winners2.map((p) => p.id),
      tie: winners2.length > 1,
      scores: s.players.map((p) => ({ id: p.id, score: p.score, taken: p.scorePile.length }))
    };
  },
  move(s, seat, a) {
    if (a.type === "commit-number") {
      const card = s.players[seat].hand.find((c) => c.value === a.number);
      if (s.committed[seat] || !card || !selectCard(s, seat, card.id)) return "请选择自己手中还没打出的牌。";
    } else if (a.type !== "take-row" || !Number.isInteger(a.row) || !chooseRow(s, seat, a.row)) {
      return "现在不能收走这排。";
    }
  },
  timeout(s) {
    if (s.phase === "resolving") {
      const costs = s.board.map((cards) => sumRow(numbers(cards)));
      chooseRow(s, s.pendingPickup, costs.indexOf(Math.min(...costs)));
    } else {
      for (const [i, p] of s.players.entries()) {
        if (s.committed[i]) continue;
        selectCard(s, i, p.hand.reduce((a, b) => a.value < b.value ? a : b).id);
        if (!s.committed[i]) break;
      }
    }
  },
  view(s, seat) {
    const p = s.players[seat];
    return {
      deal: s.round,
      board: s.board.map(numbers),
      scores: s.players.map((p2) => p2.score),
      locked: s.committed.map(Boolean),
      collecting: s.pendingPickup,
      low: s.pendingCard?.value ?? null,
      placed: steps(s.pendingCard ? s.resolveSteps : s.lastResolve ?? []),
      queue: s.revealQueue.slice(s.resolveStep).map(({ playerIndex, card }) => ({ seat: playerIndex, n: card.value })),
      hand: p ? numbers(p.hand).sort((a, b) => a - b) : [],
      chosen: s.committed[seat]?.value ?? null
    };
  },
  valid(s, ids) {
    const n = ids.length, selecting = s.phase === "selecting", ended = s.phase === "ended";
    if (!Object.hasOwn(stages, s.phase) || !Number.isInteger(s.round) || s.round < 1 || s.round > 10 || ended && s.round !== 10 || s.players.length !== n || s.board.length !== 4 || s.committed.length !== n || !s.board.every((r) => r.length >= 1 && r.length <= 5 && r.every((c, i) => !i || r[i - 1].value < c.value))) return false;
    const all = s.board.flat();
    for (const [i, p] of s.players.entries()) {
      if (p.id !== ids[i] || p.score !== sumRow(numbers(p.scorePile)) || p.hand.length !== (ended ? 0 : 11 - s.round - Number(!!s.committed[i]))) return false;
      all.push(...p.hand, ...p.scorePile);
    }
    if (selecting || ended) {
      if (s.pendingPickup !== null || s.pendingCard !== null || s.revealQueue.length || s.resolveSteps.length || s.resolveStep !== 0 || s.committed.every(Boolean) || ended && s.committed.some(Boolean)) return false;
      all.push(...s.committed.filter(Boolean));
    } else {
      const next = s.revealQueue[s.resolveStep];
      if (!next || s.revealQueue.length !== n || s.resolveSteps.length !== s.resolveStep || !s.committed.every(Boolean) || next.playerIndex !== s.pendingPickup || next.card.id !== s.pendingCard.id || findTargetRow(s.board, next.card.value) !== null || s.revealQueue.some(({ playerIndex, card }, i) => s.committed[playerIndex]?.id !== card.id || i && s.revealQueue[i - 1].card.value >= card.value)) return false;
      all.push(...s.revealQueue.slice(s.resolveStep).map((r) => r.card));
    }
    if (ended && (s.winnerIndex !== computeWinner(s) || s.winner !== ids[s.winnerIndex])) return false;
    if ([...s.lastResolve ?? [], ...s.resolveSteps].some((x) => !ids[x.playerIndex] || !s.board[x.placedRow] || !Number.isInteger(x.gainedHeads) || x.gainedHeads < 0 || x.gainedHeads > 35 || x.card.id !== "nimmt-" + x.card.value)) return false;
    return all.length === n * 10 + 4 && new Set(numbers(all)).size === all.length && all.every((c) => Number.isInteger(c.value) && c.value > 0 && c.value <= 104 && c.id === "nimmt-" + c.value);
  }
};

// source/party/draw-engine.mjs
/*!
The MIT License (MIT)

Copyright (c) 2016 Tanner Krewson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var arrayFromOneToN = (length, offset = 0) => Array.from({ length }, (_, i) => i + offset);
var rotateArray = (arr, count2 = 1) => [...arr.slice(count2, arr.length), ...arr.slice(0, count2)];
var oddApproxRCLS = (numPlayers, numTurns) => {
  const m = (numPlayers - 1) / 2;
  let result = [arrayFromOneToN(numPlayers)];
  const last = () => result[result.length - 1];
  for (let i = 1; i <= m; i++) {
    const direction = i % 2 === 0 ? -1 : 1;
    result.push(rotateArray(last(), i * direction));
  }
  const mDirection = m % 2 === 0 ? -1 : 1;
  result.push(rotateArray(last(), mDirection));
  for (let i = m - 1; i >= Math.max(1, m - numTurns); i--) {
    const direction = i % 2 === 0 ? 1 : -1;
    result.push(rotateArray(last(), i * direction));
  }
  return result;
};
function evenExactRCLS(numPlayers, numTurns) {
  let result = [arrayFromOneToN(numPlayers)];
  const last = () => result[result.length - 1];
  for (let i = 1; i < numTurns; i++) {
    const direction = i % 2 === 0 ? -1 : 1;
    result.push(rotateArray(last(), i * direction));
  }
  return result;
}
var rowCompleteLatinSquare = (numPlayers, numTurns) => numPlayers % 2 === 0 ? evenExactRCLS(numPlayers, numTurns) : oddApproxRCLS(numPlayers, numTurns);
function getRoundLength(players, turnLimit, isWordFirst) {
  let links = (players === 1 ? 6 : turnLimit) + (isWordFirst ? 0 : 1);
  if (links % 2 === 0) links--;
  return links;
}
function isDrawingTurn({ turn, offset }) {
  return (turn + offset) % 2 === 1;
}
function chainFor(round, seat) {
  return round.chains[(round.order[round.turn] + seat) % round.seats.length];
}
function waitingFor(round, seat) {
  return chainFor(round, seat).length === round.turn + round.offset;
}

// source/party/relay.mjs
import { readInk } from "./ink.mjs";

// source/party/reactions.mjs
var ints = (n, value = 0) => Array(n).fill(value);
var markOk = (k) => Number.isInteger(k) && k >= 1 && k <= 4;
var width = (s) => s.order.length + 1;
var indexOf = (s, seat, t) => (s.order[t] + seat) % s.seats.length * width(s) + t;
var leaf = (s, at) => s.chains[Math.floor(at / width(s))]?.[at % width(s)];
var hasPage = (s, at) => Number.isInteger(at) && at > 0 && at % width(s) !== 0 && !!leaf(s, at)?.[1];
var canVote = (s, i, at) => at === null || hasPage(s, at) && leaf(s, at)[0] !== i;
var count = (list) => [1, 2, 3, 4].map((code) => list.filter((v) => v === code).length);
function newSocial(n, length) {
  return {
    replies: Array.from({ length: n }, () => ints(length)),
    reactions: Array.from({ length: n }, () => ints(n * (length + 1))),
    ballots: null
  };
}
function submitted(s, i, t) {
  return t >= 0 && t < s.order.length && !!leaf(s, indexOf(s, i, t) + 1)?.[1];
}
function replyTarget(s, i) {
  if (i < 0 || s.done || s.social.ballots) return null;
  const turn = submitted(s, i, s.turn) ? s.turn : s.turn - 1;
  if (!submitted(s, i, turn) || !leaf(s, indexOf(s, i, turn))?.[1]) return null;
  return { turn, mark: s.social.replies[i][turn] };
}
function reply(s, i, a) {
  const target2 = replyTarget(s, i);
  if (!target2 || a.turn !== target2.turn || target2.mark || !markOk(a.mark)) return "这次已经传过了。";
  s.social.replies[i][a.turn] = a.mark;
}
function react(s, i, a) {
  if (!markOk(a.mark) || !hasPage(s, a.at) || s.social.reactions[i][a.at] === a.mark) return "选一幅画或一句话，再送个表情。";
  s.social.reactions[i][a.at] = a.mark;
}
function startVote(s) {
  if (!s.chains.some((c) => c.slice(1).some((p) => p[1]))) {
    s.done = true;
    return;
  }
  s.social.ballots = ints(s.seats.length, null);
}
function vote(s, i, a) {
  const ballots = s.social.ballots;
  if (ballots[i]) return "已经投过票了。";
  if (!canVote(s, i, a.best) || !canVote(s, i, a.fun)) return "请选其他人的画或猜的句子。";
  ballots[i] = [a.best, a.fun];
  if (ballots.every(Boolean)) s.done = true;
}
function winners(ballots, slot) {
  const tally = /* @__PURE__ */ new Map();
  for (const pair of ballots) if (pair && pair[slot] !== null) tally.set(pair[slot], 1 + (tally.get(pair[slot]) || 0));
  const votes = Math.max(0, ...tally.values());
  return { votes, pages: [...tally.keys()].filter((at) => tally.get(at) === votes).sort((a, b) => a - b) };
}
function socialView(s, i) {
  const { replies, reactions, ballots } = s.social;
  const all = s.turn === s.order.length;
  const result = { reply: replyTarget(s, i) };
  if (!all && i < 0) return {};
  if (!all || !ballots && !s.done) {
    result.cheers = count(replies.map((r) => r[0]));
    if (i >= 0) {
      result.received = ints(s.order.length);
      for (let t = 1; t < s.order.length; t++) {
        const writer = (s.order[t - 1] + i - s.order[t] + s.seats.length) % s.seats.length;
        result.received[t] = replies[writer][t];
      }
    }
  }
  if (!all) return result;
  const rows = reactions.map((values, seat) => {
    const row = [...values];
    for (let t = 1; t < s.order.length; t++) if (replies[seat][t]) row[indexOf(s, seat, t)] ||= replies[seat][t];
    return row;
  });
  result.totals = rows[0].map((_, at) => count(rows.map((r) => r[at])));
  if (i >= 0) result.mine = rows[i];
  if (ballots && s.done) result.awards = [winners(ballots, 0), winners(ballots, 1)];
  return result;
}
function socialValid(s) {
  if (s.social === void 0) return true;
  const { replies, reactions, ballots } = s.social;
  const n = s.seats.length, L = s.order.length, all = s.turn === L;
  const list = (v, len, test) => Array.isArray(v) && v.length === len && v.every(test);
  return list(replies, n, (r, i) => list(r, L, (v, t) => v === 0 || markOk(v) && submitted(s, i, t) && !!leaf(s, indexOf(s, i, t))?.[1])) && list(reactions, n, (r) => list(r, n * (L + 1), (v, at) => v === 0 || all && markOk(v) && hasPage(s, at))) && (ballots === null || all && list(ballots, n, (b, i) => b === null || list(b, 2, (at) => canVote(s, i, at))) && (s.done || ballots.some((b) => b === null)));
}

// source/party/deal.mjs
function remember(previous, keys, capacity) {
  const used = new Set(keys);
  return [...previous.filter((key) => !used.has(key)), ...used].slice(-capacity);
}
function drawPacks(packs, count2, history, randomInt) {
  const recent = new Set(history);
  const all = /* @__PURE__ */ new Map();
  const bags = packs.map((items) => items.filter((item) => {
    if (!all.has(item.key)) all.set(item.key, item);
    return !recent.has(item.key);
  }));
  if (!Number.isInteger(count2) || count2 < 1 || count2 > all.size) throw new RangeError("可用题目不够每人一道。");
  function pull(list) {
    const i = randomInt(list.length);
    if (!Number.isInteger(i) || i < 0 || i >= list.length) throw new RangeError("抽题失败。");
    const item = list[i];
    list[i] = list[list.length - 1];
    list.pop();
    return item;
  }
  const picked = /* @__PURE__ */ new Map();
  while (picked.size < count2) {
    const pass = bags.filter((bag) => bag.length);
    if (!pass.length) break;
    while (pass.length && picked.size < count2) {
      const bag = pull(pass);
      while (bag.length) {
        const item = pull(bag);
        if (!picked.has(item.key)) {
          picked.set(item.key, item);
          break;
        }
      }
    }
  }
  if (picked.size < count2) for (const key of history) {
    if (all.has(key)) picked.set(key, all.get(key));
    if (picked.size === count2) break;
  }
  const shuffled = [...picked.values()];
  return Array.from({ length: count2 }, () => pull(shuffled));
}

// source/party/questions.mjs
var classicPrompts = Object.freeze(`
海底捞月 猫咪钓鱼 企鹅烤火 会飞的猪 青蛙打伞 鲸鱼喷水 树懒上班 长颈鹿刷牙 老虎拔牙 大象滑冰 猴子捞月 仓鼠跑轮
打喷嚏 过山车 烤红薯 打水漂 旋转木马 放风筝 滑滑梯 吃西瓜 堆雪人 挤地铁 气球狗 打瞌睡
小鸡过马路 恐龙洗澡 蚂蚁搬家 水母跳舞 飞天扫帚 章鱼弹琴 会飞的鱼 熊猫举重 蜗牛比赛 螃蟹剪发 兔子拔萝卜 烤棉花糖
自行车 隐形斗篷 马桶塞 跳绳 热气球 七彩泡泡 蹦床 拔河 水上乐园 毛线球 跷跷板 海盗船 太空人
追公交车 咬到舌头 空中飞人 倒立洗头 被窝看书 电梯超载 长尾风筝 走钢丝 帐篷露营 路边烧烤 婴儿学走路 狗追尾巴
雨后彩虹 星空露营 火山喷发 沙滩城堡 海边日出 水上滑梯 鸭子游泳 抓娃娃机 三明治 溜冰鞋 珍珠奶茶 夜市套圈
机器人做饭 魔术帽里的兔子 猫头鹰看书 背书包的鱼 吹生日蜡烛 狗狗冲浪 奶牛挤奶 巨人吃面 长鼻子说谎 河马打哈欠 斑马线上的斑马 熊猫吃火锅
滑雪摔跤 超人遛狗 帽子被吹走 一口吃柠檬 鸟窝里的蛋 半夜偷冰箱 猫抓蝴蝶 流星许愿 戴眼镜的太阳 胡萝卜火箭 月亮钓星星 甜甜圈游泳圈
龙卷风 仙人掌开花 摘苹果 校车 竹蜻蜓 球门 生日蛋糕 煎鸡蛋 花式跳水 换灯泡 拍大头贴 足球赛
`.trim().split(/\s+/));
var group = (id, name, text) => Object.freeze({ id, name, items: Object.freeze(text.trim().split(/\s+/)) });
var promptGroups = Object.freeze([
  Object.freeze({ id: "classic", name: "经典热身", items: classicPrompts }),
  group("animals", "动物开会", `
企鹅抢末班车 熊猫画黑眼圈 猫把鱼缸当枕头 狗在镜子前吵架 狮子烫卷发
穿雨靴的鸭子 长颈鹿系领带 刺猬背气球 乌龟滑滑板 兔子举着怀表赶路
小猪存钱罐吞硬币 松鼠藏起遥控器 考拉抱电线杆 海豹顶西瓜 仓鼠撑破口袋
袋鼠口袋装快递 河狸啃断路牌 小鹿挂满彩灯 孔雀比美 大象用鼻子浇花
鳄鱼剔牙 犀牛戳破游泳圈 猴子模仿游客 熊在冰窟钓鱼 猫头鹰戴墨镜
龙虾剪刘海 青蛙捉蚊子 小鸡躲在蛋壳里 狐狸偷葡萄 海龟驮小岛
蜗牛搬新家 鹦鹉接电话 小羊织围巾 蛇给自己打结 马拉南瓜车
狗叼着拖鞋逃跑 啄木鸟敲门 蝙蝠倒挂看报 章鱼打八把伞 水獭抱石头睡觉
仙鹤单脚穿鞋 河马张嘴接雨 熊猫滑竹竿 两只猫抢纸箱 小鸡骑在乌龟背上
水牛背上停小鸟 变色龙躲进花丛 鲨鱼参加游泳比赛 老鼠推奶酪车 穿潜水服的鸭嘴兽
`),
  group("food", "厨房大冒险", `
炒锅里蹦出爆米花 煎蛋粘在天花板上 橙子榨汁 烤面包弹进盘子 长面条绕住筷子
两人吸同一根面条 饺子露馅 砸开椰子 甜筒慢慢融化 西瓜籽吐成一排
蛋糕切歪了 饼干蘸牛奶 辣椒辣到喷火 夹豆子比赛 蛋糕上写错名字
烤串被狗叼走 用擀面杖擀面 橡皮糖拉长 奶油挤到鼻子上 偷偷舔锅铲
冰箱里只剩灯泡 拿锅盖当盾牌 奶茶吸管插歪了 瓶盖打不开 摇可乐喷到脸上
蛋黄掉进面粉里 面包夹着整条鱼 生煎包漏汤 火锅里捞眼镜 烧焦的吐司
拳击手套剥香蕉 蛋挞缺了一口 切洋葱流眼泪 胡萝卜刻小花 汉堡叠得比脸高
寿司坐小火车 咖啡拉花画猫 双黄蛋 厨师甩飞饼 筷子捞冰块
汤圆漂起来了 包子蒸得比锅大 棉花糖粘在头上 糖葫芦粘住牙 煎饼卷大葱
用叉子吃汤 烤鸭戴厨师帽 柠檬泡澡 两块披萨拉长丝 雪糕掉进鞋子里
`),
  group("home", "生活翻车", `
关闹钟睡过头 被子卷成毛毛虫 枕头大战 把洗面奶挤到牙刷上 拖鞋穿反了
头发卡在拉链里 洗衣机吐泡泡 一只袜子失踪 晾衣架被风吹跑 穿毛衣卡住头
吹风机吹乱发型 扫地机追着猫跑 对着风扇唱歌 坐塌小板凳 地毯下面藏灰尘
浴缸里的橡皮鸭 马桶上看报纸 窗帘后露出两只脚 肥皂滑出手 牙膏挤得比牙刷长
躲在被窝里玩手机 手机砸到鼻子上 睡觉踢被子 头顶眼镜找眼镜 一脚踩到积木
蹦床上撞到灯 打翻一桶油漆 拿着衣架挠背 头上裹着浴巾 被蚊子咬了一脸包
沙发缝里找硬币 对镜子剪刘海 浴室镜子上画猫 洗澡停水 用脚趾关灯
打哈欠传染全家 牙齿上粘菜叶 拼图缺最后一块 门缝塞进信封 毛线缠住椅子腿
穿西装配拖鞋 站在体重秤上脱外套 顶着书练走路 吹破口香糖 气球粘住头发
一边熨衣服一边打电话 落地灯戴帽子 装修锤到手指 纸箱堆挡住门 睡在摇晃的吊床上
电梯里抱着一棵圣诞树
`),
  group("city", "街头奇遇", `
井盖冒烟 狗狗等公交 红绿灯在打架 挤不上电梯 十字路口指挥交通
商场门口发传单 踩着高跷送外卖 排队买烤串 自动售货机卡住了 购物车撞进苹果堆
修路绕大圈 骑车掉链子 扶老人过马路 公交车急刹车 公园里喂鸽子
喷泉打湿路人 提着一串气球飞起来 摆摊卖扇子 夜市捞金鱼 图书馆里打呼噜
理发椅转圈 鞋带卡进扶梯 街头画肖像 钟楼上的大钟 小丑踩香蕉皮
橱窗里的模特招手 路灯下踩影子 两辆车抢车位 出租车顶着大行李 停车场找不到车
地铁门夹住背包 摊煎饼翻了个面 戴头盔送披萨 一群人躲在同一把伞下 快递塞满信箱
骑车溅起大水花 自动门不肯开 路口堵成一团 路牌指向天空 巨幅海报被吹走
牵着五条狗散步 消防员救树上的猫 搬家抬大沙发 雨中送玫瑰 街边画糖人
天桥上挂满小锁 路边擦鞋 车窗里伸出狗头 小推车卖冰棍 旋转门里出不来
`),
  group("school", "同桌和同事", `
黑板擦掉在头上 粉笔画了个大笑脸 上课偷偷传纸条 课本里夹漫画 考试橡皮掉地上
举手举到站起来 趴在课桌上睡着 书包比人还大 红领巾被风吹起 纸飞机飞到讲台
作业本被狗咬了 课桌上刻小花 用铅笔转风车 黑板画圆没合上 用课本挡雨
背着书包翻墙 课间跳皮筋 教室窗外放烟花 铅笔盒里养蚕 两人抬一桶水
毕业帽飞上天 拍合照有人眨眼 讲台上的地球仪 用放大镜看蚂蚁 试管里冒泡
投影上出现手影 乒乓球掉进抽屉 同桌借尺子 坐在后排扔纸团 操场上排队做操
复印机印出手掌 老板开会睡着了 领带掉进咖啡里 文件堆成小山 老板坐旋转椅
打印机吐出长纸条 键盘上趴着猫 骑滑板送文件 上班打卡迟到 两个人抢充电线
椅子滑到隔壁桌 用便签贴满电脑屏幕 计算器冒烟 办公桌上种小树 抱着纸箱下班
一手接两部电话 对着空椅子演讲 笔帽咬烂了 同事偷吃零食 鼠标线缠成一团
`),
  group("games", "运动与派对", `
踢球踢飞一只鞋 篮球卡在篮筐里 倒挂金钩 两个人三条腿跑步 终点线绊倒第一名
羽毛球挂在树上 接力棒交错人 网球拍破了个洞 守门员扑空 跑步机上遛狗
跳绳绊到脚 领奖台上咬金牌 在水里倒立 溜冰转圈圈 射门打中门柱
乒乓球打到窗外 拳击沙袋飞出去 举重压弯了杠铃 单杠倒挂 瑜伽垫上睡着了
棒球飞出场外 呼啦圈滑到脚边 泳镜进水 划船原地转圈 保龄球全倒了
沙滩排球扣球 骑独轮车上坡 跳高撞掉杆子 登山杖插进雪里 自行车冲过终点
扔飞盘被狗接住 生日蛋糕上插满蜡烛 藏在礼物盒里 变魔术变出鸽子 抢椅子没抢到
蒙眼贴鼻子 套着床单装幽灵 舞台上鞠躬 彩带缠在话筒上 扭蛋机掉出鸡蛋
三个人叠罗汉 跟着影子跳舞 一边弹吉他一边唱歌 钢琴键上跳舞 戴面具吹喇叭
魔方少了一块 麻将堆成金字塔 魔术师逃出大箱子 用屁股坐爆气球 举牌给朋友打分
`),
  group("weather", "四季和自然", `
春笋顶起石头 荷叶接住雨滴 田埂上抓蝌蚪 螳螂挥舞大刀 蝴蝶停在鼻尖
蜜蜂追着花帽子 萤火虫装进玻璃瓶 瓢泼大雨里的小蜗牛 向日葵跟着太阳转 蒲公英吹进嘴里
四叶草里藏金币 麦田里的稻草人 苹果砸在头上 南瓜长得比人高 奶牛吃草
风车转得飞快 牵牛花爬满窗 沙漠里的绿洲 蘑菇撑起大伞 竹筒接山泉
乌云追着一个人跑 雷劈歪了大树 彩虹搭成桥 雨伞被风吹翻 雨点打在铁桶上
暴雨淹没长椅 闪电照亮房间 踩水坑溅湿裤子 打着伞给花浇水 太阳晒化蜡烛
枫叶盖住了小路 画在雾玻璃上的爱心 扫落叶扫成一座山 秋千上飘满落叶 大风吹走假发
蜻蜓点水 蝉趴在树干上 藤蔓爬上自行车 瓢虫藏进花心 燕子往屋檐下衔泥
屋檐下挂满冰柱 雪地上两排脚印 雪人烤炉子 围巾缠了十圈 雪崩追着滑雪板
冰屋里煮汤 滚雪球压扁栅栏 玻璃上结满冰花 踩着浮冰过河 北极熊抱冰块
`),
  group("fantasy", "童话大乱斗", `
公主救出王子 巨龙打喷嚏喷火 小矮人爬高脚凳 仙女弄丢魔杖 巫婆的扫帚堵车
怪兽洗头泡泡满城 狼穿着外婆睡衣 魔镜照出小猪 城堡长了鸡脚 骑士骑着木马
魔豆长到了云上 人鱼坐在礁石上梳头 小精灵修皮鞋 独角兽角上挂甜甜圈 王冠滑到脖子上
石像伸懒腰 巨人把树当牙签 玻璃鞋太大了 小木偶剪断提线 大灰狼吹不动砖房
南瓜变成灯笼 魔法毯子卷住人 狼给小红帽剪指甲 魔法书飞走了 勇士拔不出石中剑
藤蔓缠住高塔 蘑菇屋冒炊烟 青蛙戴着王冠 小天使翅膀打结 睡美人戴着耳塞
幽灵怕黑 木乃伊拆绷带 骷髅敲木琴 吸血鬼喝番茄汁 雪怪躲进冰柜
狼人对着月亮唱歌 隐形人戴眼镜 怪兽给小孩读故事 石头人跳芭蕾 三头龙抢一块肉
海盗的鹦鹉戴眼罩 宝箱里跳出弹簧 海底城堡 水晶球里下大雨 女巫煮出一锅彩虹
长靴里的小猫 飞龙降落在屋顶 长发公主编麻花辫 国王的胡子拖到地上 精灵从茶壶里钻出来
`),
  group("space", "太空脑洞", `
宇航员在月球打高尔夫 外星人学骑车 飞碟吸走奶牛 太阳躲进云被窝 星星掉进水杯里
火箭尾巴烤香肠 用电脑给花浇水 月球上种西瓜 宇宙飞船抛锚 彗星拖着彩色尾巴
土星环变成滑梯 外星人送快递 银河里的大鲸鱼 小行星撞裂西瓜 宇航员吃漂浮的面条
宇宙飞船停在阳台 戴头盔的小狗看地球 望远镜里有只眼睛 黑洞吞下闹钟 月牙当成摇篮
外星人伸出三只手 陨石砸出一个坑 星星排成箭头 机器人牵着机械狗 火星人种土豆
飞碟停在加油站 卫星绕着篮球转 宇航服漏气 行星串成项链 空间站里踢足球
机器人电池掉了 用机械手臂喂饭 机器人流出机油 无人机挂着袜子 飞行背包喷出泡泡
穿越时光门 火星车陷进沙坑 键盘按键全跳出来 激光笔逗猫 外星人孵恐龙蛋
立体打印机打印蛋糕 电话长出八条腿 用磁铁吸起钥匙 发光的鞋印 楼顶的信号塔
闪电给电池充电 机器人拆开自己修理 小火箭装进书包 传送门卡住半个身子 玻璃罩里的小城市
`),
  group("strange", "万物活了", `
牙刷坐上牙膏滑梯 鞋子追着脚跑 手表长腿逃跑 铅笔给自己画像 烤箱里的面包在流汗
两只袜子握手 电风扇给自己扇风 热水壶吹口哨 马克杯长了胡子 香蕉穿着拉链外套
螃蟹钳子夹剪刀 西瓜打着遮阳伞 鸡蛋坐在鸟窝边钓鱼 雨靴自己踩水坑 衣柜打了个哈欠
电灯泡照镜子 书本排队跳水 柠檬吃糖皱眉头 纸巾盒流眼泪 筷子用勺子划船
面条织成毛衣 冰棍坐在冰箱门口乘凉 仙人掌互相拥抱 茶壶给花盆倒茶 拖把梳头
梨子举哑铃 一颗牙齿看牙医 豌豆从豆荚里跳伞 汉堡张嘴吃薯条 羽毛扛大石头
垃圾桶爱吃香蕉皮 圆规在跳舞 尺子量自己的身高 气球举图钉 牛奶盒在挤牛奶
胡萝卜骑着兔子跑 鱼竿钓起渔夫 老鼠追着猫跑 手机拿人当自拍杆 帽子里藏了一栋房
椅子坐在人身上 雪花戴围巾 蘑菇唱歌 风筝牵着小孩飞 一座山打呼噜
小船穿上救生衣 口红画大嘴 鱼给猫喂食 乌龟壳上盖楼 钥匙钻进迷宫
`),
  group("travel", "出门去玩", `
帐篷被风刮跑 钓起一只破靴子 坐缆车看雪山 爬到山顶插旗子 滚下大沙丘
骆驼穿过沙漠 溪边搭石头桥 悬崖上走吊桥 篝火旁讲鬼故事 爬山累到趴在路边
堆沙堡被浪冲走 贝壳里藏珍珠 躺椅上晒出条纹 帆船撞上浮标 赶海挖蛤蜊
潜水拍海星 海鸥抢走薯条 沙子里露出两只脚 踩到小螃蟹 海浪把冲浪板卷走
竹筏漂进荷花池 瀑布后面藏山洞 吊床挂在椰子树间 划皮艇遇到漩涡 野餐被蚂蚁包围
地图拿倒了 照相机没装镜头 车站挥手告别 安检门响个不停 护照上盖章
坐在行李箱上拉拉链 导游举着超大旗子 长途车上晕车 枕着行李睡在候车室 火车钻山洞
自行车穿过花田 雪橇撞进雪堆 飞机穿过彩虹 列车员剪票 骑马过小溪
摩天轮停在最高点 旋转木马上掉了帽子 鬼屋里互相吓唬 熊玩偶给游客指路 游客给雕像戴围巾
城墙上打大鼓 动物园里喂长颈鹿 水族馆里和鱼比大小 温泉里顶着毛巾 在塔顶用望远镜看家
`)
]);
var prompts = Object.freeze(promptGroups.flatMap((group2) => group2.items));

// source/party/relay.mjs
var graceMs = 2e3;
var defaultTimes = Object.freeze([120, 120]);
var legalTimes = (v) => Array.isArray(v) && v.length === 2 && v.every((t) => Number.isInteger(t) && t >= 0 && t <= 3600);
var segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh") : null;
function countHint(text) {
  const clue = text?.replace(/\s+/gu, "");
  return clue ? [...segmenter?.segment(clue) ?? clue].length : null;
}
var orderFor = (n) => {
  const turns = getRoundLength(n, n, false) - 1;
  return rowCompleteLatinSquare(n, turns).slice(0, turns).map((row) => row[0]);
};
var waiting = (s, seat) => seat >= 0 && s.turn < s.order.length && waitingFor(s, seat);
var legalGuess = (t) => typeof t === "string" && t === t.trim() && [...t].length >= 1 && [...t].length <= 24 && !/[\p{Cc}\p{Cf}\p{Cs}\u2028\u2029]/u.test(t);
function push(s, seat, value) {
  if (s.drafts) s.drafts[seat] = null;
  chainFor(s, seat).push([seat, value]);
  if (s.chains.every((c) => c.length === s.turn + 2)) s.turn++;
}
var relay = {
  title: "画画传话",
  min: 4,
  max: 10,
  seconds: 120,
  actions: {
    "send-page": ["page"],
    "stash-ink": ["forSeat", "serial", "ink"],
    "flip-book": ["at"],
    "end-books": [],
    "reply-page": ["turn", "mark"],
    "react-book": ["at", "mark"],
    "open-vote": [],
    "vote-awards": ["best", "fun"]
  },
  init(ids, randomInt, { relayDeal, practiceSeen = [] } = {}) {
    const words = relayDeal?.words ?? drawPacks([prompts.map((key) => ({ key }))], ids.length, practiceSeen, randomInt).map((x) => x.key);
    if (words.length !== ids.length || new Set(words).size !== ids.length) throw Error("抽题数量不符。");
    const order = orderFor(ids.length);
    return {
      seats: ids,
      offset: 1,
      turn: 0,
      order,
      at: 0,
      done: false,
      social: newSocial(ids.length, order.length),
      drafts: ids.map(() => null),
      ...relayDeal ? { issued: relayDeal.issued } : {},
      chains: ids.map((_, i) => [[i, words[i]]])
    };
  },
  phase(s) {
    return s.done ? "result" : s.turn === s.order.length ? s.social?.ballots ? "vote" : "show" : isDrawingTurn(s) ? "paint" : "guess";
  },
  active() {
    return 0;
  },
  result(s) {
    return s.done ? { reason: "所有画册已传完", winnerIds: [], tie: true, scores: [] } : null;
  },
  move(s, seat, a, host) {
    if (s.social && a.type === "reply-page") return reply(s, seat, a);
    if (s.turn === s.order.length) {
      if (s.social?.ballots && a.type === "vote-awards") return vote(s, seat, a);
      if (s.social && !s.social.ballots && a.type === "react-book") return react(s, seat, a);
      if (s.seats[seat] !== host) return "房主控制大家一起翻页。";
      if (a.type === "end-books") {
        s.done = true;
        return;
      }
      if (s.social?.ballots) return "大家正在投票。";
      if (s.social && a.type === "open-vote") return startVote(s);
      if (a.type === "flip-book" && Number.isInteger(a.at) && a.at >= 0 && a.at < s.seats.length * (s.turn + 1) && s.at !== a.at) {
        s.at = a.at;
        return;
      }
      return "请选择画册里的页码。";
    }
    if (!waiting(s, seat)) return "这页已经交出。";
    if (s.drafts && isDrawingTurn(s) && a.type === "stash-ink") {
      if (a.forSeat !== s.seats[seat] || !Number.isSafeInteger(a.serial) || a.serial < 1 || a.serial > 2147483647 || a.serial <= (s.drafts[seat]?.serial ?? 0) || a.ink !== "" && !readInk(a.ink)) return "画稿已更新。";
      s.drafts[seat] = { serial: a.serial, ink: a.ink };
      return;
    }
    if (a.type !== "send-page") return "请先完成这一页。";
    if (isDrawingTurn(s) ? !readInk(a.page) : !legalGuess(a.page)) return isDrawingTurn(s) ? "请画好再交。" : "写下你猜的内容，最多 24 个字。";
    push(s, seat, a.page);
  },
  timeout(s) {
    if (s.turn === s.order.length) {
      if (s.social && !s.social.ballots) startVote(s);
      else s.done = true;
      return;
    }
    const current = s.turn;
    for (let i = 0; i < s.seats.length && current === s.turn; i++) if (waiting(s, i)) push(s, i, s.drafts?.[i]?.ink || null);
  },
  view(s, seat) {
    const all = s.turn === s.order.length;
    const chain = !all && seat >= 0 ? chainFor(s, seat) : null;
    const leaf2 = (entry, index) => ({ seat: entry[0], content: entry[1], kind: index % 2 ? "drawing" : "word" });
    return {
      page: s.turn + 1,
      length: s.order.length,
      at: s.at,
      ...s.social ? { social: socialView(s, seat) } : {},
      ...s.drafts && chain && waiting(s, seat) && isDrawingTurn(s) ? { draft: s.drafts[seat] } : {},
      ...s.social && chain && waiting(s, seat) && !isDrawingTurn(s) && chain[s.turn][1] ? { clueLength: countHint(chain[s.turn - 1][1]) } : {},
      locked: s.social?.ballots ? s.social.ballots.map(Boolean) : s.seats.map((_, i) => !waiting(s, i)),
      previous: chain ? leaf2(chain[s.turn], s.turn) : null,
      submitted: chain && !waiting(s, seat) ? leaf2(chain[s.turn + 1], s.turn + 1) : null,
      // Sending a page never reveals any other chain, the title or an earlier word.
      books: all ? s.chains.map((c) => c.map(leaf2)) : null
    };
  },
  valid(s, ids) {
    const n = ids.length, last = s.order.length;
    if (s.offset !== 1 || JSON.stringify(s.seats) !== JSON.stringify(ids) || JSON.stringify(s.order) !== JSON.stringify(orderFor(n)) || !Number.isInteger(s.turn) || s.turn < 0 || s.turn > last || s.chains.length !== n || !Number.isInteger(s.at) || s.at < 0 || s.at >= (last + 1) * n || typeof s.done !== "boolean" || s.turn < last && (s.done || s.at !== 0) || !s.chains.some((c) => c.length === s.turn + 1) || new Set(s.chains.map((c) => c[0][1])).size !== n) return false;
    if (s.issued !== void 0 && (!Array.isArray(s.issued?.sources) || s.issued.sources.length !== n || !/^[a-f0-9]{64}$/.test(s.issued.digest))) return false;
    if (s.social !== void 0 && (!Array.isArray(s.drafts) || s.drafts.length !== n || !s.drafts.every((d, i) => d === null || waiting(s, i) && isDrawingTurn(s) && Number.isSafeInteger(d.serial) && d.serial >= 1 && d.serial <= 2147483647 && (d.ink === "" || readInk(d.ink)) && Object.keys(d).length === 2))) return false;
    if (s.social === void 0 !== (s.drafts === void 0) || !socialValid(s)) return false;
    return s.chains.every((c, b) => c.length >= s.turn + 1 && c.length <= Math.min(s.turn + 2, last + 1) && c.every(([i, v], j) => j === 0 ? i === b && (s.issued ? typeof v === "string" && v.trim() === v && [...v].length >= 1 && [...v].length <= 32 && !/[<>\p{Cc}\p{Cf}\p{Cs}\u2028\u2029]/u.test(v) : prompts.includes(v)) : i === (b + n - s.order[j - 1]) % n && (v === null || (j % 2 ? readInk(v) : legalGuess(v)))));
  }
};

// source/party/avalon-engine.mjs
/*!
MIT License

Copyright (c) 2026 Avalon contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function getProposalRejectionThreshold(playerCount) {
  return Math.floor(playerCount / 2) + 1;
}
function isForcedLaunch(rejectCount, playerCount) {
  return rejectCount >= playerCount - 1;
}
var TEAM_SIZES = {
  5: [2, 2, 3, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5]
};
var ALIGNMENT_COUNTS = {
  5: { good: 3, evil: 2 },
  6: { good: 4, evil: 2 },
  7: { good: 4, evil: 3 },
  8: { good: 5, evil: 3 },
  9: { good: 5, evil: 4 },
  10: { good: 6, evil: 4 }
};
var ROLE_DEFS = {
  merlin: {
    name: "梅林",
    side: "good",
    symbol: "M",
    text: "知道除莫德雷德外的反方玩家。正方三任务成功后若被刺客命中，反方翻盘。"
  },
  percival: {
    name: "派西维尔",
    side: "good",
    symbol: "P",
    text: "知道谁可能是梅林，但莫甘娜会伪装成梅林。"
  },
  servant: {
    name: "亚瑟忠臣",
    side: "good",
    symbol: "A",
    text: "没有额外初始信息，依靠发言、投票和任务结果推理。"
  },
  assassin: {
    name: "刺客",
    side: "evil",
    symbol: "X",
    text: "反方。若正方完成三个任务，你负责刺杀梅林。"
  },
  morgana: {
    name: "莫甘娜",
    side: "evil",
    symbol: "G",
    text: "反方。在派西维尔眼中会显示为梅林候选。"
  },
  mordred: {
    name: "莫德雷德",
    side: "evil",
    symbol: "D",
    text: "反方，并且不会被梅林识别。"
  },
  oberon: {
    name: "奥伯伦",
    side: "evil",
    symbol: "O",
    text: "反方，但不认识其他反方玩家，他们也不知道你。"
  },
  minion: {
    name: "莫德雷德的爪牙",
    side: "evil",
    symbol: "N",
    text: "反方。你知道除奥伯伦外的其他反方同伴。"
  }
};
function assertPlayerCount(count2) {
  if (!TEAM_SIZES[count2]) {
    throw new Error("阿瓦隆需要 5 到 10 名玩家。");
  }
}
function buildRoles(count2, random = Math.random) {
  return shuffle(getRoleDeck(count2), random);
}
function getRoleCounts(count2) {
  const counts = /* @__PURE__ */ new Map();
  for (const role of getRoleDeck(count2)) counts.set(role, (counts.get(role) ?? 0) + 1);
  return [...counts].map(([role, count3]) => ({ role, count: count3 }));
}
function getRoleDeck(count2) {
  assertPlayerCount(count2);
  const { good } = ALIGNMENT_COUNTS[count2];
  const roles = ["merlin", "percival", "assassin", "morgana"];
  if (count2 >= 7) roles.push("mordred");
  if (count2 >= 9) roles.push("oberon");
  while (roles.filter((role) => ROLE_DEFS[role].side === "good").length < good) {
    roles.push("servant");
  }
  return roles;
}
function getTeamSize(playerCount, questIndex) {
  assertPlayerCount(playerCount);
  const size = TEAM_SIZES[playerCount][questIndex];
  if (!size) throw new Error("任务序号无效。");
  return size;
}
function getRequiredFails(playerCount, questIndex) {
  assertPlayerCount(playerCount);
  return playerCount >= 7 && questIndex === 3 ? 2 : 1;
}
function getRoleKnowledgeInfo(current, players) {
  const evilPlayers = players.filter((player) => ROLE_DEFS[player.role].side === "evil");
  if (current.role === "merlin") {
    return { kind: "evilPlayers", playerIds: evilPlayers.filter((player) => player.role !== "mordred").map((player) => player.id) };
  }
  if (current.role === "percival") {
    return { kind: "merlinCandidates", playerIds: players.filter((player) => player.role === "merlin" || player.role === "morgana").map((player) => player.id) };
  }
  if (ROLE_DEFS[current.role].side === "evil" && current.role !== "oberon") {
    return { kind: "evilCompanions", playerIds: evilPlayers.filter((player) => player.id !== current.id && player.role !== "oberon").map((player) => player.id) };
  }
  if (current.role === "oberon") return { kind: "oberon", playerIds: [] };
  return { kind: "none", playerIds: [] };
}
function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function evaluateProposalVote(input) {
  if (input.votes.size !== input.playerCount) return null;
  const voteDetails = [...input.votes.entries()].map(([playerId, approved]) => ({ playerId, approved }));
  const approvals = voteDetails.filter((vote2) => vote2.approved).length;
  const rejections = voteDetails.length - approvals;
  const accepted = rejections < getProposalRejectionThreshold(input.playerCount);
  return {
    accepted,
    approvals,
    rejections,
    voteDetails,
    history: {
      type: "vote",
      quest: input.questIndex + 1,
      leader: input.leaderId,
      team: [...input.team],
      approvals,
      rejections,
      voteDetails,
      result: accepted ? "success" : "fail"
    }
  };
}
function forcedProposalHistory(input) {
  return {
    type: "vote",
    quest: input.questIndex + 1,
    leader: input.leaderId,
    team: [...input.team],
    approvals: 0,
    rejections: 0,
    voteDetails: [],
    result: "success",
    forced: true
  };
}
function evaluateMission(input) {
  if (input.missionVotes.size !== input.team.length) return null;
  const fails = [...input.missionVotes.values()].filter(Boolean).length;
  const requiredFails = getRequiredFails(input.playerCount, input.questIndex);
  const questFailed = fails >= requiredFails;
  return {
    questFailed,
    fails,
    requiredFails,
    history: {
      type: "mission",
      quest: input.questIndex + 1,
      leader: input.leaderId,
      team: [...input.team],
      fails,
      result: questFailed ? "fail" : "success"
    }
  };
}

// source/party/council.mjs
var party = (s, id) => ROLE_DEFS[s.roles.find((p) => p.id === id).role].side;
var roleId = (s, role) => s.roles.find((p) => p.role === role).id;
var living = (s) => s.roles.map((r) => r.id);
var getFacts = (s) => ({ questIndex: s.quest, playerCount: s.roles.length, leaderId: s.roles[s.leader].id, team: s.team });
var missions = (s) => s.history.filter((entry) => entry.type === "mission");
var verdict = (s) => {
  const trials = missions(s), losses = trials.filter((t) => t.result === "fail").length;
  if (losses >= 3) return ["evil", "反方破坏了三次任务"];
  if (trials.length - losses < 3 || s.target === null) return null;
  return s.target === roleId(s, "merlin") ? ["evil", "刺客认出了梅林，反方翻盘"] : ["good", s.target === "timeout" ? "指认超时，正方守住了三次任务" : "梅林没有被认出，正方获胜"];
};
var nextLeader = (s) => {
  s.leader = (s.leader + 1) % s.roles.length;
};
function beginMission(s) {
  s.stage = "mission";
  s.ballots = [];
  s.rejected = 0;
}
function propose(s, team) {
  s.team = [...team];
  if (isForcedLaunch(s.rejected, s.roles.length)) {
    s.history.push(forcedProposalHistory(getFacts(s)));
    beginMission(s);
  } else {
    s.stage = "vote";
    s.ballots = [[s.roles[s.leader].id, true]];
  }
}
function ballot(s, id, value) {
  s.ballots.push([id, value]);
  if (s.stage === "vote") {
    const ruling = evaluateProposalVote({ ...getFacts(s), votes: new Map(s.ballots) });
    if (!ruling) return;
    const order = living(s);
    ruling.history.voteDetails.sort((a, b) => order.indexOf(a.playerId) - order.indexOf(b.playerId));
    s.history.push(ruling.history);
    if (ruling.accepted) beginMission(s);
    else {
      s.stage = "team";
      s.team = [];
      s.ballots = [];
      s.rejected++;
      nextLeader(s);
    }
  } else {
    const result = evaluateMission({ ...getFacts(s), missionVotes: new Map(s.ballots) });
    if (!result) return;
    s.history.push(result.history);
    s.team = [];
    s.ballots = [];
    const wins = missions(s).filter((m) => m.result === "success").length;
    if (verdict(s)) s.stage = "result";
    else if (wins === 3) s.stage = "identify";
    else {
      s.stage = "team";
      s.quest++;
      nextLeader(s);
    }
  }
}
function required(s) {
  if (s.stage === "team") return [s.roles[s.leader].id];
  if (s.stage === "identify") return [roleId(s, "assassin")];
  if (s.stage === "result") return [];
  const pool = s.stage === "vote" ? living(s) : s.team;
  return pool.filter((id) => !s.ballots.some(([v]) => v === id));
}
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
var council = {
  title: "阿瓦隆",
  min: 5,
  max: 10,
  seconds: 180,
  actions: { nominate: ["team"], "team-vote": ["approve"], "quest-vote": ["fail"], identify: ["target"] },
  init(ids, randomInt) {
    const deck = buildRoles(ids.length, () => randomInt(16777216) / 16777216);
    const first = randomInt(ids.length);
    return {
      roles: ids.map((id, i) => ({ id, role: deck[i] })),
      team: [],
      leader: first,
      first,
      stage: "team",
      quest: 0,
      history: [],
      rejected: 0,
      ballots: [],
      target: null
    };
  },
  phase(s) {
    return s.stage;
  },
  // A public clock always points to the leader. It must never disclose the assassin.
  active(s) {
    return s.leader;
  },
  result(s) {
    const decision = verdict(s);
    if (!decision) return null;
    const [side, reason] = decision;
    return { side, reason, winnerIds: living(s).filter((id) => party(s, id) === side), tie: false, scores: [] };
  },
  move(s, seat, a) {
    const id = s.roles[seat].id;
    if (!required(s).includes(id)) return "这一步不用你操作。";
    if (s.stage === "team" && a.type === "nominate") {
      const k = getTeamSize(s.roles.length, s.quest);
      if (!Array.isArray(a.team) || a.team.length !== k || new Set(a.team).size !== k || a.team.some((v) => !living(s).includes(v))) return "请选择 " + k + " 位不同的队员。";
      propose(s, a.team);
    } else if (s.stage === "vote" && a.type === "team-vote" && typeof a.approve === "boolean") {
      ballot(s, id, a.approve);
    } else if (s.stage === "mission" && a.type === "quest-vote" && typeof a.fail === "boolean") {
      if (a.fail && party(s, id) !== "evil") return "正方只能让任务成功。";
      ballot(s, id, a.fail);
    } else if (s.stage === "identify" && a.type === "identify" && a.target !== id && living(s).includes(a.target)) {
      s.target = a.target;
      s.stage = "result";
    } else return "现在不能这么操作。";
  },
  timeout(s) {
    if (s.stage === "team") {
      const ids = living(s);
      propose(s, [...ids, ...ids].slice(s.leader, s.leader + getTeamSize(ids.length, s.quest)));
    } else if (s.stage === "identify") {
      s.target = "timeout";
      s.stage = "result";
    } else for (const id of required(s)) ballot(s, id, false);
  },
  view(s, seat) {
    const pending = required(s), myself = s.roles[seat], end = s.stage === "result", n = s.roles.length;
    return {
      leader: s.leader,
      team: [...s.team],
      quest: s.quest,
      history: s.history,
      needs: Array.from({ length: 5 }, (_, q) => ({ size: getTeamSize(n, q), fails: getRequiredFails(n, q) })),
      rejected: s.rejected,
      forced: isForcedLaunch(s.rejected, n),
      left: pending.length,
      canSubmit: !!myself && pending.includes(myself.id),
      // A player sees their own role plus only permitted clues. No per-seat task progress.
      private: myself ? { role: myself.role, clue: getRoleKnowledgeInfo(myself, s.roles) } : null,
      identities: end ? s.roles : null,
      target: end ? s.target : null
    };
  },
  valid(s, ids) {
    const n = ids.length;
    if (!same(living(s), ids) || !ids[s.first] || !Number.isInteger(s.first) || s.history.length > 5 * (n + 1) || s.roles.some((p) => !Object.hasOwn(ROLE_DEFS, p.role)) || getRoleCounts(n).some(({ role, count: count2 }) => s.roles.filter((p) => p.role === role).length !== count2)) return false;
    const probe = { roles: s.roles, team: [], leader: s.first, first: s.first, stage: "team", quest: 0, history: [], rejected: 0, ballots: [], target: null };
    const legalTeam = (t) => Array.isArray(t) && t.length === getTeamSize(n, probe.quest) && new Set(t).size === t.length && t.every((id) => ids.includes(id));
    for (const h of s.history) {
      if (probe.stage === "team") {
        if (h.type !== "vote" || !legalTeam(h.team)) return false;
        propose(probe, h.team);
        if (probe.stage === "vote") {
          if (h.voteDetails.length !== n) return false;
          for (const { playerId, approved } of h.voteDetails) if (required(probe).includes(playerId) && typeof approved === "boolean") ballot(probe, playerId, approved);
        }
      } else if (probe.stage === "mission") {
        if (h.type !== "mission" || !Number.isInteger(h.fails) || h.fails < 0 || h.fails > probe.team.filter((id) => party(probe, id) === "evil").length) return false;
        let remaining = h.fails;
        for (const id of [...probe.team]) ballot(probe, id, party(probe, id) === "evil" && remaining-- > 0);
      } else return false;
      if (!same(probe.history.at(-1), h)) return false;
    }
    if (s.stage === "vote" && probe.stage === "team" && legalTeam(s.team)) propose(probe, s.team);
    if (s.target !== null) {
      if (probe.stage !== "identify" || s.target !== "timeout" && (!ids.includes(s.target) || s.target === roleId(s, "assassin"))) return false;
      probe.target = s.target;
      probe.stage = "result";
    }
    if (!["vote", "mission"].includes(probe.stage) && s.ballots.length) return false;
    for (const [id, value] of s.ballots.slice(probe.ballots.length)) {
      if (!required(probe).includes(id) || typeof value !== "boolean" || probe.stage === "mission" && value && party(s, id) !== "evil") return false;
      probe.ballots.push([id, value]);
    }
    return same(probe.ballots, s.ballots) && same(probe.team, s.team) && probe.stage === s.stage && probe.quest === s.quest && probe.leader === s.leader && probe.rejected === s.rejected && (probe.stage === "result" || required(probe).length > 0);
  }
};

// source/party/match.mjs
var rules = Object.freeze({ bull, "sketch-relay": relay, avalon: council });
var version = (type) => type + "-v1";
var okId = (id) => typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
var reject = (error) => ({ ok: false, error });
function refresh(game) {
  const policy = rules[game.type], s = game.data;
  game.turnIndex = policy.active(s);
  game.turnPlayerId = game.players[game.turnIndex].id;
  game.stage = policy.phase(s);
  game.result = policy.result(s);
  game.status = game.result ? "finished" : "playing";
}
function createMatch(type, players, { matchId, randomInt, relayDeal, practiceSeen }) {
  const logic = rules[type];
  const ids = players.map((p) => p.id);
  if (!logic || players.length < logic.min || players.length > logic.max || ids.some((v) => !okId(v)) || new Set(ids).size !== ids.length || !okId(matchId)) throw Error("请检查席位和人数。");
  const game = {
    type,
    matchId,
    players: players.map(({ id, name }) => ({ id, name })),
    ruleVersion: version(type),
    round: 1,
    data: logic.init(ids, (max) => {
      const i = randomInt(max);
      if (!Number.isInteger(i) || i < 0 || i >= max) throw Error("发牌失败，请再试一次。");
      return i;
    }, type === "sketch-relay" ? { relayDeal, practiceSeen } : void 0)
  };
  refresh(game);
  return game;
}
function gameProblem(type, g) {
  try {
    const rule = rules[type], ids = g.players.map((p) => p.id);
    if (g.type !== type || !okId(g.matchId) || g.ruleVersion !== version(type) || ids.length < rule.min || ids.length > rule.max || ids.some((id) => !okId(id)) || new Set(ids).size !== ids.length || g.players.some((p) => typeof p.name !== "string" || !p.name.trim() || [...p.name].length > 32) || !Number.isSafeInteger(g.round) || g.round < 1 || !rule.valid(g.data, ids)) return "对局记录不完整。";
    const next = { ...g };
    refresh(next);
    if (["turnIndex", "turnPlayerId", "status", "stage", "result"].some((k) => JSON.stringify(next[k]) !== JSON.stringify(g[k]))) return "对局状态不符。";
    return null;
  } catch {
    return "无法识别对局记录。";
  }
}
function project(g, playerId) {
  const { type, matchId, ruleVersion, stage, status, players, round, result } = g;
  const seat = players.findIndex((p) => p.id === playerId);
  return structuredClone({
    type,
    matchId,
    ruleVersion,
    stage,
    status,
    players: players.map(({ id, name }) => ({ id, name })),
    seat,
    step: round,
    result,
    ...rules[type].view(g.data, seat)
  });
}
function complete(before, g) {
  refresh(g);
  if (g.stage !== before.stage || g.type === "bull" && (g.data.round !== before.data.round || g.stage === "collect" && before.stage === "collect") || g.type === "sketch-relay" && g.data.at !== before.data.at) g.round++;
  return { ok: true, state: g };
}
function perform(game, playerId, action, { hostId } = {}) {
  if (game.status !== "playing" || action.matchId !== game.matchId || action.step !== game.round) return reject("已进入下一步，请重新选择。");
  const seat = game.players.findIndex((p) => p.id === playerId);
  if (seat < 0) return reject("观战时不能操作。");
  const logic = rules[game.type];
  if (!Object.hasOwn(logic.actions, action.type)) return reject("无法识别该操作。");
  const g = structuredClone(game);
  const error = logic.move(g.data, seat, action, hostId);
  return error ? reject(error) : complete(game, g);
}
function advanceClock(game) {
  if (game.status !== "playing") return reject("对局已经结束。");
  const g = structuredClone(game);
  rules[g.type].timeout(g.data);
  return complete(game, g);
}
export {
  ALIGNMENT_COUNTS,
  ROLE_DEFS,
  advanceClock,
  cattleHeads,
  classicPrompts,
  createMatch,
  defaultTimes,
  drawPacks,
  gameProblem,
  getRoleCounts,
  graceMs,
  legalGuess,
  legalTimes,
  perform,
  project,
  promptGroups,
  prompts,
  remember,
  rules,
  sumRow,
  target,
  version
};
