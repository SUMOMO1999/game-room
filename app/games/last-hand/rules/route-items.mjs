// New tables use this selection. Archived items stay registered for their original tables.
export const routePoolVersion = 5;
const families = {
  run: ['顺子', 'gap', '↗'],
  flush: ['同花', 'chameleon', '♣'],
  sets: ['同点组合', 'mirror', '▦'],
  cards: ['摸牌取舍', 'peek', '◉'],
  bids: ['竞拍取牌', 'reserve', '⚐'],
};

const entries = [
  ['run-window', '四张搭桥', 'run', 2, '四张可缺两档', '选四个不同点数，能摆进同一段六连号，就算普通顺子。A 可作 1 或 14。',
    '例如 4、5、7、9，空着 6 和 8 也成顺。'],
  ['run-split', '双段接龙', 'run', 1, '三连加两连成顺', '选五个不同点数，分成一组三连和一组两连，就算普通顺子。A 可作 1 或 14。',
    '例如 3、4、5，加上 J、Q，两段接成普通顺子。'],
  ['flush-weave', '双色合织', 'flush', 1, '三张一花，两张另一花', '选三张同花色，再添两张另一种花色，五张一起算普通同花。',
    '例如 2♥、8♥、Q♥ 加 4♣、9♣，这五张组成同花。'],
  ['flush-four', '同色裁衣', 'flush', 2, '四张同色、各不同点', '选四张全红或全黑、点数各异的牌，四张就算普通同花。',
    '例如 3♥、6♦、9♥、K♦，四张都是红色，点数也各不相同。'],
  ['house-table', '对子摆席', 'sets', 2, '一对带三张散牌', '用一对 2 到 K 打底，改过点数也行，复制牌不能做这对。另选三张，点数各异且与对子不同，三张里有至少两种花色，五张算葫芦。',
    '例如 8♠、8♦ 打底，带 3♥、7♣、J♦。后三张不同点、有多种花色，组成葫芦。'],
  ['house-bridge', '两对夹心', 'sets', 1, '两对夹一张成葫芦', '选两对 2 到 K，再添一张夹在中间的牌，就算葫芦。对子可以改点凑，复制牌不能做对子。',
    '例如 4、4、7、J、J。7 夹在 4 和 J 之间，组成葫芦。'],
  ['sets-match', '邻牌成双', 'sets', 2, '把相邻两张凑成对', '每战一次。先点要改的牌，再点与它相差 1 的手牌。第一张跟成第二张的点数。两张都须是 2 到 K，花色照旧。',
    '例如先点 7♥，再点 8♠，7♥ 就变成 8♥。手里原来还有一张 8，就凑出了三条。'],
  ['flush-crown', '杂点花冠', 'flush', 3, '无 A 同花，异点越多越强', '普通同花里没有 A。四个不同点数按同花顺档计分，五个按皇家同花顺档计分。伤害按同花算。',
    '例如用「双色合织」亮 2♥、8♥、Q♥、4♣、9♣。五个点数都不同，也没有 A，按皇家同花顺档算分。'],
  ['house-fair', '三色满堂', 'sets', 3, '三花葫芦 ×40，四色 ×50', '葫芦的五张牌都不是 A 或复制牌。三种花色，牌型倍率从 20 升到 40。四种花色，升到 50。',
    '例如 8♠、8♥、8♣、4♥、4♦ 凑齐四种花色，没有复制牌。积分赛原来 2,400 分，现在是 6,000 分。'],
  ['cards-peek', '挑牌眼', 'cards', 2, '开战补一张摸二留一', '每战开头，手里没有「摸二留一」就补一张。竞拍时用它花 2 银看两张、选一张。',
    '例如你想找红桃，这次看见 5♣ 和 9♥，选 9♥。用掉后，下战开头再补。'],
  ['bids-reserve', '留牌位', 'bids', 1, '开战补一张留座牌', '每战开头，手里没有「留座牌」就补一张。跳过时用它预约明牌，没人拍走就优先拿。',
    '例如桌上有你缺的 6♠。预约它再跳过，没人竞得这张牌，就优先分给你。'],
];

const tools = {
  'run-window': '搭桥签', 'run-split': '接龙签', 'flush-weave': '双色缎',
  'flush-four': '裁衣剪', 'house-table': '开席帖', 'house-bridge': '夹心扣',
};
export const routeItems = {};
for (const [key, name, family, tier, short, desc, example] of entries) {
  const id = 'route-' + key;
  const [category, defaultIcon, glyph] = families[family];
  const icon = ({'run-split':'loop','flush-four':'redFusion','house-bridge':'needle',
    'flush-crown':'prism','house-fair':'royal'})[key] || defaultIcon;
  const item = {id, name, family, category, icon, glyph, tier, short, desc, example,
    pool: routePoolVersion, aim: ['cards','bids'].includes(family) ? 'income' : 'score', kind: 'relic',
    extra: ['cards','bids'].includes(family)};
  if (key === 'sets-match') item.aim = 'pair';
  if (key === 'cards-peek') item.supplies = 'peek';
  if (key === 'bids-reserve') item.supplies = 'reserve';
  routeItems[id] = item;
  if (tools[key]) {
    const toolId = 'once-' + id;
    routeItems[toolId] = {...item, id: toolId, name: tools[key], kind: 'tool', aim: 'self',
      duration: 'battle', effect: id, desc: '仅本战。' + desc};
  }
}

// Keep a small number of distinct decisions from the old conditional-reward catalogue.
const retainedBuilds = new Set([
  'build-run-r1', 'build-run-r11', 'build-run-t16', 'build-flush-r1', 'build-flush-r2',
  'build-sets-r1', 'build-sets-r7', 'build-sets-t9', 'build-rally-r2', 'build-rally-t7',
  'build-guard-r1', 'build-recover-r2', 'build-counter-r3', 'build-guard-t4', 'build-recover-t2',
]);
const retiredBasics = new Set(['pouch2', 'pouch3', 'pouch8', 'pouch10', 'recycle1', 'recycle3', 'echo']);
export const inRoutePool = item => item.build ? retainedBuilds.has(item.id) : !retiredBasics.has(item.id);

const routesForCore = {
  run: ['gap','loop','trinity','straightBoost','tweak'],
  flush: ['redFusion','darkFusion','chameleon','black','red','shifter'],
  sets: ['mirror','duplicate','hunter','morph','walker','needle'],
  aces: ['ace','makeAce'], cards: ['recycle2','peek','escrow'], bids: ['dealer','reserve','ledger','rebate'],
};
const coreFamily = new Map(Object.entries(routesForCore).flatMap(([family, ids]) => ids.map(id => [id, family])));
export const familyOf = item => item.family || item.build?.family || coreFamily.get(item.effect || item.id);
const makers = new Set(['gap','loop','trinity','tweak','redFusion','darkFusion','chameleon','black','red',
  'duplicate','hunter','morph','walker','makeAce','recycle2','route-cards-peek','route-bids-reserve','route-sets-match',
  ...Object.keys(tools).map(key => 'route-' + key)]);
export const helpsFormHand = item => Boolean(item.recipe || item.workshop || item.carry || item.marketAction && item.family !== 'bids') || makers.has(item.effect || item.id) || item.build?.reward === 'shape';

const partners = {
  'route-run-window':'straightBoost','route-run-split':'straightBoost',
  'route-flush-weave':'route-flush-crown','route-flush-four':'route-flush-crown',
  'route-house-table':'route-house-fair','route-house-bridge':'route-house-fair',
  'route-sets-match':'route-house-table',
};

// The input is already shuffled in the requested tier order. Reserve a hand-making choice,
// a different direction and a flex slot. Existing holdings can find a complement without
// forcing a seat to take the same family at every subsequent choice.
export function routeOffers(candidates, held) {
  const heldFamilies = new Set(held.map(familyOf).filter(Boolean));
  const core = ['run', 'flush', 'sets'];
  const maker = candidates.find(item => core.includes(familyOf(item)) && helpsFormHand(item))
    || candidates.find(helpsFormHand);
  const wanted = new Set(held.map(item => partners[item.id]).filter(Boolean));
  const partner = candidates.find(item => wanted.has(item.id) && familyOf(item) !== familyOf(maker || {}));
  const complement = partner || candidates.find(item => item !== maker && familyOf(item) !== familyOf(maker || {}) &&
    heldFamilies.has(familyOf(item)));
  const alternate = complement || candidates.find(item => item !== maker && familyOf(item) !== familyOf(maker || {}));
  const chosen = [maker, alternate].filter(Boolean);
  const lanes = new Set(chosen.map(familyOf));
  const flex = candidates.find(item => !chosen.includes(item) && !lanes.has(familyOf(item)));
  return [...new Set([...chosen, ...(flex ? [flex] : []), ...candidates])].slice(0, 3).map(item => item.id);
}

export function canMatchNeighbor(first, second) {
  return !!first && !!second && first.id !== second.id &&
    [first, second].every(card => Number.isInteger(card.rank) && card.rank >= 2 && card.rank <= 13) &&
    Math.abs(first.rank - second.rank) === 1;
}

function consecutive(parts) {
  return parts.every((rank, i) => i === 0 || rank === parts[i - 1] + 1);
}
export function routeStraight(cards, owned) {
  const ranks = [...new Set(cards.map(card => card.rank))];
  const window = cards.length === 4 && owned.has('route-run-window');
  const split = cards.length === 5 && owned.has('route-run-split');
  if ((!window && !split) || ranks.length !== cards.length) return null;
  for (const lowAce of ranks.includes(14) ? [false, true] : [false]) {
    const sorted = ranks.map(rank => lowAce && rank === 14 ? 1 : rank).sort((a,b) => a-b);
    const high = sorted.at(-1);
    if (window && high - sorted[0] <= 5 ||
        split && [2,3].some(cut => consecutive(sorted.slice(0,cut)) && consecutive(sorted.slice(cut))))
      return {high, lowAce};
  }
  return null;
}
export function wovenFlush(cards, owned) {
  if (cards.length === 4 && owned.has('route-flush-four')) {
    const red = card => card.suit === 'h' || card.suit === 'd';
    return cards.every(card => red(card) === red(cards[0])) && new Set(cards.map(card => card.rank)).size === 4;
  }
  if (cards.length !== 5 || !owned.has('route-flush-weave')) return false;
  const suits = new Set(cards.map(card => card.suit));
  return suits.size === 2 && [2,3].includes(cards.filter(card => card.suit === cards[0].suit).length);
}

export function routeHouse(groups, owned) {
  if (owned.has('route-house-table') && groups.length === 4 && groups[0].length === 2 &&
      groups[0].every(card => !card.copy && card.rank < 14)) {
    const others = groups.slice(1).map(group => group[0]);
    if (new Set(others.map(card => card.suit)).size >= 2) return [groups[0][0].rank, ...others.map(c => c.rank)];
  }
  if (owned.has('route-house-bridge') && groups.length === 3 && groups[0].length === 2 &&
      groups[1].length === 2 && groups.slice(0,2).every(group => group.every(card => !card.copy && card.rank < 14))) {
    const [higher, lower, single] = groups.map(group => group[0].rank);
    if (lower < single && single < higher) return [higher, lower, single];
  }
  return null;
}

// Weighted sampling is private. A repeat remains possible for another player, even in the same draft.
export function openOffers(mix, held, seen, tableSeen, tier, roll) {
  const heldTags=new Set(held.flatMap(x=>[familyOf(x),...(x.routeTags || [])]).filter(Boolean));
  const openings=new Set(held.map(x=>x.opening).filter(Boolean));
  const ranked=mix.map(item=>{
    const own=seen[item.id] || 0, table=tableSeen[item.id] || 0;
    const weight=1 / ((1+own*4)*(1+Math.min(3,table)*0.75));
    return {item, key:-Math.log(Math.max(roll(),1e-10))/weight};
  }).sort((a,b)=>(tier ? Math.abs(a.item.tier-tier)-Math.abs(b.item.tier-tier) : 0) || a.key-b.key).map(x=>x.item);
  const choices=[];
  const different=item=>!choices.some(c=>c.id===item.id || c.opening && c.opening===item.opening);
  const candidates=ranked.filter(x=>!openings.has(x.opening));
  const add=test=>{
    const pick=candidates.find(x=>different(x) && test(x));
    if (pick) choices.push(pick);
    return !!pick;
  };
  const fits=x=>heldTags.has(familyOf(x)) || x.routeTags?.some(t=>heldTags.has(t));
  const easy=x=>helpsFormHand(x) && !x.key?.startsWith('delivery-') && !x.key?.startsWith('lining-');
  // An edit-heavy seat needs an actual scoring pattern to spend those edits on.
  const hasEditor=held.some(x=>x.workshop || ['morph','tweak','duplicate','chameleon','hunter','walker'].includes(x.id));
  const hasFlexiblePattern=held.some(x=>x.recipe && !['tripod','twins','missingSuit'].includes(x.key));
  const wantsPattern=hasEditor && !hasFlexiblePattern;
  if (!(wantsPattern && add(x=>x.recipe && x.exampleKey==='stitch' && fits(x))) &&
      !add(x=>easy(x) && fits(x))) add(easy);
  if (!add(x=>easy(x) && familyOf(x)!==familyOf(choices[0] || {}) && !fits(x)))
    add(x=>helpsFormHand(x) && familyOf(x)!==familyOf(choices[0] || {}));
  add(()=>true);
  return [...new Set([...choices,...ranked])].slice(0,3).map(x=>x.id);
}
