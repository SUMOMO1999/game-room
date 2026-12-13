import { isOriginalRank } from './build-items.mjs';

export const handcraftPoolVersion = 7;
export const bestPointsVersion = 13;
export const handcraftSurvivalVersion = 14;
export const openPoolVersion = 8;
export const openPointsVersion = 15;
export const openSurvivalVersion = 16;
export const usesOpenRoutes = version => version === openPointsVersion || version === openSurvivalVersion;
export const usesBestPoints = version => version === bestPointsVersion || version === openPointsVersion;
export const usesHandType = version => version === handcraftSurvivalVersion || version === openSurvivalVersion;
export const usesHandcraft = version => usesBestPoints(version) || usesHandType(version);

const different = values => new Set(values).size;
const suit = card => card.suit;
const sameSuit = cards => different(cards.map(suit)) === 1;
const numeric = card => card.rank >= 2 && card.rank <= 10;
const sisterSuit = { h: 'd', d: 'h', s: 'c', c: 's' };

function reservedPair(f, reserves) {
  if (f.top === 14 || f.sorted.some(card => card.copy)) return false;
  const single = f.groups.at(-1);
  if (single.length !== 1 || f.groups.slice(0, -1).some(group => group.length !== 2)) return false;
  const matches = reserves.filter(card => card.rank === single[0].rank && !card.copy);
  const witness = matches.find(isOriginalRank) || matches[0];
  return witness && { rankSource: !isOriginalRank(witness) && witness.rankBy };
}

function straddledTriple(f) {
  if (f.groups.length !== 3 || f.groups[0].length !== 3 || f.top === 14) return false;
  const middle = f.groups[0][0].rank;
  return middle > f.ranks[0] && middle < f.top;
}

function doubledStep(f) {
  if (f.unique.length !== 4 || f.top === 14) return false;
  const repeated = f.groups[0][0].rank;
  return [repeated - 1, repeated + 1].some(fill => {
    if (fill < 2 || fill > 13 || f.unique.includes(fill)) return false;
    return Math.max(f.top, fill) - Math.min(f.ranks[0], fill) === 4;
  });
}

function twoFifteens(f) {
  if (f.unique.length !== 4) return false;
  const [a,b,c,d] = f.unique;
  return a + d === 15 && b + c === 15 && (f.ranks.length === 4 || f.groups[0].every(card => !card.copy));
}

function pairedSuit(f) {
  if (f.suits.size !== 3) return false;
  for (const color of f.suits) {
    const other = f.sorted.filter(card => card.suit !== color);
    if (other.length === 2 && other[0].rank === other[1].rank) return true;
  }
  return false;
}

function recipe(key, name, family, tier, hint, short, example, size, type, test, options = {}) {
  return { key, name, family, tier, hint, short, example, kind: 'relic', recipe: { size, type, test, ...options } };
}
function workshop(key, name, family, tier, hint, short, example, count, change, createsCard = false) {
  return { key, name, family, tier, hint, short, example, kind: 'relic',
    aim: count === 1 ? 'one' : 'pair', workshop: { count, change, createsCard } };
}

export const handcraftRows = [
  recipe('threePairs', '三对开席', 'sets', 3, '两对可作三条，三对升葫芦',
    '留下一张，亮出其余对子和它的搭档。两对算三条，三对算葫芦并按四条档计分。只用非复制的 2～K，可改点。',
    '5、5、8、8 可亮 5、8、8。再有两张 Q，就亮 5、8、8、Q、Q。留在手里的另一张 5 不计点。',
    5, 6, reservedPair, { sizes: [3, 5], needsReserve: true, adjust: f => f.ranks.length === 5 ? { scale: 7 } : { type: 3 } }),
  recipe('tripleBeam', '三条挑梁', 'sets', 2, '三条配一大一小成葫芦',
    '三条配一张比它小、一张比它大的牌，五张算葫芦。都用 2～K，两端与三条等距时按四条档计分。',
    '5、8、8、8、J 是葫芦。5 和 J 离 8 各三点，这手还能升到四条档。',
    5, 6, straddledTriple, { adjust: f => ({ scale: f.ranks[0] + f.top === 2 * f.groups[0][0].rank ? 7 : 6 }) }),
  recipe('twoFifteens', '双十五', 'sets', 2, '两组十五成葫芦，添对升档',
    '四个不同点数分两组，每组相加等于 15，算葫芦。第五张若和其中一张成对，五张按四条档计分。这对须用非复制牌。',
    '2 和 K、6 和 9 各凑 15。再加一张 6 就能升档。J、Q、K 是 11、12、13 点。',
    4, 6, twoFifteens, { sizes: [4, 5], adjust: f => ({ scale: f.ranks.length === 5 ? 7 : 6 }) }),
  recipe('missingSuit', '四门补刻', 'sets', 3, '三花三条借第四花成四条',
    '三张原点数的同点牌占三种花色。添一张剩下花色的 2～K，四张算四条，各按牌面计点。三条也须是 2～K。',
    '8♠、8♥、8♣ 缺方块。添一张 3♦ 就成四条，计点是 8＋8＋8＋3。',
    4, 7, f => f.groups[0].length === 3 && f.groups[0].every(isOriginalRank) && f.suits.size === 4 && f.top < 14),
  recipe('stepLadder', '隔点长梯', 'run', 1, '四张每次加二成顺',
    '四张牌点数依次加 2，算普通顺子。A 在这里当 14。',
    '3、5、7、9 是顺子。8、10、Q、A 也可以。',
    4, 4, f => f.ranks.every((value, index) => !index || value === f.ranks[index - 1] + 2)),
  recipe('doubleStep', '错位一步', 'run', 2, '对子的一张可补邻点成顺',
    '五张里恰有一对。把其中一张看作高一点或低一点，能排出五连就算普通顺子。只用 2～K，计点照牌面。',
    '4、5、6、6、8 缺 7。第二张 6 补在 7 的位置，仍按 6 点算。',
    5, 4, doubledStep),
  recipe('suitRelay', '花色接力', 'run', 1, '两段同花连号接成长顺',
    '选四个不同点数。较小两张同花连号，较大两张也同花连号，两段花色不同，合成普通顺子。A 当 14。',
    '3♥、4♥ 接 9♣、10♣，中间隔了几档也能成顺。',
    4, 4, f => f.unique.length === 4 && f.ranks[1] - f.ranks[0] === 1 && f.ranks[3] - f.ranks[2] === 1 &&
      sameSuit(f.sorted.slice(0, 2)) && sameSuit(f.sorted.slice(2)) && f.suits.size === 2),
  recipe('suitBrooch', '三色花扣', 'flush', 2, '三同花配异花对子成花',
    '三张同花作底。再用另外两种花色各出一张，两张点数相同，五张算普通同花。',
    '3♥、7♥、J♥，扣上 8♠ 和 8♦，五张都计分。',
    5, 5, pairedSuit),
  recipe('suitSquare', '方格花布', 'flush', 1, '三角拼同花，四角升档',
    '两种点数配两种花色，每个组合占一格。占三格且点差至少 5，算同花。占满四格，按葫芦档计分。',
    '4♥、4♣、Q♥ 能拼三格。再添 Q♣，凑齐四角升一档。',
    4, 5, f => f.unique.length === 2 && f.suits.size === 2 && (f.ranks.length === 4 || f.top - f.ranks[0] >= 5) &&
      f.groups.every(group => different(group.map(suit)) === group.length),
    { sizes: [3, 4], adjust: f => ({ scale: f.ranks.length === 4 ? 6 : 5 }) }),
  recipe('suitFrame', '夹色花窗', 'flush', 1, '外两张一花、内两张另一花',
    '选四个不同点数。最小和最大同花，夹在中间的两张同属另一花色，四张算普通同花。',
    '2♠、5♥、8♥、Q♠，两头是黑桃，中间都是红桃。',
    4, 5, f => f.unique.length === 4 && f.suits.size === 2 && f.sorted[0].suit === f.sorted[3].suit && f.sorted[1].suit === f.sorted[2].suit),
  workshop('suitMidpoint', '花尺取中', 'run', 2, '同花两头取中间点',
    '选两张同花的 2～K，点差为偶数且至少 4。第一张改成两张的中点，第二张保留。',
    '先点 3♥，再点 9♥，3♥ 变 6♥。可以把 4、5、7、8 中间的空位补上。', 2,
    (a, b) => a.suit === b.suit && Math.max(a.rank, b.rank) <= 13 && Math.abs(a.rank - b.rank) >= 4 &&
      (a.rank + b.rank) % 2 === 0 && [{ rank: (a.rank + b.rank) / 2 }, {}]),
  workshop('tenMirror', '十点翻面', 'sets', 1, '把数字翻成它的十点搭档',
    '选 2、3、4、6、7、8 中的一张，把点数改成 10 减去它。',
    '手里有 2♣ 和两张 8。把 2♣ 翻成 8♣，就凑出了三条。', 1,
    a => a.rank >= 2 && a.rank <= 8 && a.rank !== 5 && [{ rank: 10 - a.rank }]),
  workshop('pairRise', '对子跳级', 'sets', 2, '红先升两点，黑先降两点',
    '选同点异花的两张数字牌。先点红牌，两张都升 2 点。对子至少为 4 时，先点黑牌可让两张都降 2 点。',
    '8♥、8♣ 可以一起变 10，也能一起变 6。想凑哪一组，就先点对应颜色。', 2,
    (a, b) => {
      if (!numeric(a) || a.rank !== b.rank || a.suit === b.suit) return false;
      const target = a.rank + (a.suit === 'h' || a.suit === 'd' ? 2 : -2);
      return target >= 2 && [{ rank: target }, { rank: target }];
    }),
  workshop('doubleDye', '双面染缸', 'flush', 2, '两张同花一起换到邻花',
    '选两张同花、不同点的牌，一起换成同颜色的另一花色。红桃和方块互换，黑桃和梅花互换。',
    '把 3♥、7♥ 一起染成 3♦、7♦，就能和手里的三张方块凑自然同花。', 2,
    (a, b) => a.suit === b.suit && a.rank !== b.rank && [{ suit: sisterSuit[a.suit] }, { suit: sisterSuit[b.suit] }]),
  workshop('sumStamp', '合点印', 'run', 2, '把两张数字相加写到第一张',
    '选两张不同点的 2～10，点数和最多 13。第一张改成两数之和，第二张保留。',
    '先点 3♠，再点 7♥，得到 10♠，7♥ 还能继续用。', 2,
    (a, b) => numeric(a) && numeric(b) && a.rank !== b.rank && a.rank + b.rank <= 13 && [{ rank: a.rank + b.rank }, {}]),
  workshop('splitCourt', '人头拆张', 'sets', 2, '一张人头拆成两张同花数字',
    '选一张原点数的 J、Q 或 K，拆成两张同花数字牌。J 拆 5 和 6，Q 拆两个 6，K 拆 6 和 7。新增的一张算复制牌，手牌满 12 张时不能用。',
    'Q♣ 拆成 6♣、6♣。手里原来有两张 9，就能亮两对。', 1,
    a => isOriginalRank(a) && a.rank >= 11 && a.rank <= 13 && [{ rank: Math.floor(a.rank / 2) }, { rank: Math.ceil(a.rank / 2) }], true),
];
