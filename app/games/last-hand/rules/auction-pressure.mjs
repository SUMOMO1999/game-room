// A sealed action can announce a condition for the NEXT display. Everyone sees that
// condition before committing, including players who reconnect or act on a timeout.
const definitions = [
  ['toll', '设关', 'pass', 'high', 1, '跳过后，下批大牌设门槛',
    '这批跳过。下批最高明牌上，其他人至少出 3 银或 1 金才能竞拍。',
    '你跳过后，下批最大牌是 K。你可以出 1 银抢 K，朋友要出 3 银、用金或改抢别张。',
    '3银起', '别人至少出 3 银或 1 金。也可以选另一张明牌。'],
  ['wax', '封蜡', 'blind', 'high', 2, '抽牌后，下批大牌封蜡',
    '这批花 2 银抽牌。下批最高明牌若被对手拿到，这战的组牌技能不能点它。照牌面亮出、留作备牌和被动凑牌都有效。',
    '封蜡的 8♥ 仍能和两张 8 凑三条。对手想造 A，就要改另一张牌。',
    '封蜡', '对手拿到后，这战只能按牌面使用。想改牌可以选另一张。'],
  ['challenge', '叫阵', 'bid', 'low', 2, '出价后，下批小牌可争骰',
    '这批出价。下批争最小的明牌时，全场最高报价是纯银，你只差 1 银也能和最高价一起掷骰。各付原价。',
    '你报 3 银，朋友报 4 银，一起掷骰。朋友报 5 银或用了金，照常按价高者得。',
    '争骰', '布置者报纯银只差 1 银，也能同掷。多出 2 银或用金可以避开。'],
];
export const pressureRows = definitions.map(([key,name,marketAction,edge,tier,hint,short,example,badge,counter]) => ({
  key, name, marketAction, edge, tier, hint, short, example, badge, counter,
  icon:{toll:'reserve', wax:'guardPin', challenge:'fist'}[key], family: 'bids', kind: 'relic', aim: 'auction', pressure: true,
}));
const byKey = new Map(pressureRows.map(row => [row.key, row]));
export const pressureRule = key => byKey.get(key);
export function nextPressure(market, entries) {
  if (!market.length || !entries?.length) return [];
  const marks = [];
  for (const rule of pressureRows) {
    const owners = entries.filter(entry => entry.item === 'guild-' + rule.key).map(entry => entry.id);
    if (!owners.length) continue;
    const chosen = market.reduce((best, c) => (rule.edge === 'high' ? c.rank > best.rank : c.rank <= best.rank) ? c : best);
    marks.push({ key: rule.key, card: chosen.id, owners });
  }
  return marks;
}
export function rivalMark(marks, key, card, seat) {
  return marks?.find(mark => mark.key === key && mark.card === card && !mark.owners.includes(seat));
}
export function meetsToll(marks, card, seat, silver, gold) {
  return !rivalMark(marks, 'toll', card, seat) || silver >= 3 || gold > 0;
}
export function challenges(marks, card, bidder, highest) {
  return !highest.gold && bidder.pending.gold === 0 && bidder.pending.silver === highest.silver - 1 &&
    marks?.some(mark => mark.key === 'challenge' && mark.card === card && mark.owners.includes(bidder.id));
}
export function pressureProblem(game, enabled) {
  if (game.pressure !== undefined) {
    const marks = game.pressure;
    if (!enabled || !Array.isArray(marks) || marks.length > pressureRows.length ||
        new Set(marks.map(mark => mark?.key)).size !== marks.length ||
        marks.some(mark => !byKey.has(mark?.key) || !game.market?.some(card => card.id === mark.card) ||
          !Array.isArray(mark.owners) || !mark.owners.length || new Set(mark.owners).size !== mark.owners.length ||
          mark.owners.some(id => !game.players.some(player => player.id === id && player.relics?.includes('guild-' + mark.key))))) return true;
  }
  return game.players.some(player => player.waxed !== undefined && (!enabled || !Array.isArray(player.waxed) ||
    player.waxed.length > 3 || new Set(player.waxed).size !== player.waxed.length ||
    player.waxed.some(id => !player.hand?.some(card => card.id === id))));
}
