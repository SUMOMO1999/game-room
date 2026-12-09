const red = card => card.suit === 'h' || card.suit === 'd';
const original = c => !c.copy && c.id === c.suit + c.rank;
const consecutive = ranks => ranks.every((x,i) => !i || x === ranks[i-1]+1);

// All rules operate on the scoring subset. A virtual pattern never changes a physical card.
export function patternFacts(cards) {
  const sorted=[...cards].sort((a,b)=>a.rank-b.rank);
  const ranks=sorted.map(c=>c.rank);
  const unique=[...new Set(ranks)];
  const groups=unique.map(rank=>cards.filter(c=>c.rank===rank)).sort((a,b)=>b.length-a.length || b[0].rank-a[0].rank);
  const suits=new Set(cards.map(c=>c.suit));
  const colors=sorted.map(red);
  return {sorted,ranks,unique,groups,suits,colors,plain:cards.every(original),plainRank:cards.every(c=>!c.copy && Number(c.id.slice(1))===c.rank),top:ranks.at(-1)};
}
const equalSteps=(r,step)=>r.every((v,i)=>!i || v-r[i-1]===step);
const rows = [
  ['tripod','三足鼎立','sets',2,'relic',3,3,'三色原牌，一对搭邻点按葫芦档，天然三条按四条档。只用 2～K。','7♣ 7♥ 8♦ 当三个 7 计点；把 8♦ 换 7♦ 再升一档。',
    f=>f.plain && f.top<14 && f.suits.size===3 && f.groups[0].length>=2 && f.top-f.ranks[0]<=1,
    f=>({scale:f.unique.length===1?7:6, ranks:Array(3).fill(f.groups[0][0].rank)})],
  ['twins','连环对子','sets',2,'relic',4,6,'两对都是 2～K 的原点数，点差不超过 3，四张算葫芦。','7♠ 7♥、10♣ 10♦ 能成葫芦，手上的第五张可以留下。',f=>f.plainRank && f.groups.length===2 && f.groups[1].length===2 && f.top<14 && f.top-f.ranks[0]<=3],
  ['lanternflush','提灯寻花','flush',1,'relic',4,5,'三张同花色的数字牌，搭一张另一颜色的人头，四张算同花。','3♥、6♥、9♥ 配 Q♣ 即可。',f=>f.sorted.slice(0,3).every(c=>c.rank<=10 && c.suit===f.sorted[0].suit) && f.top>=11 && f.top<=13 && f.colors[0]!==f.colors[3]],
  ['hops','三级跳','run',1,'relic',3,4,'三个不同点数每次跨三点，三张算普通顺子。','4、7、10 可以直接用，余牌留作防守。',f=>equalSteps(f.ranks,3)],
  ['checker','红黑编带','flush',2,'relic',5,5,'五张不同点数从小到大红黑交替，算普通同花。','2♥、4♣、7♦、9♠、K♥ 可以织成同花。',f=>f.unique.length===5 && f.colors.every((c,i)=>!i||c!==f.colors[i-1])],
  ['hinge','铰链','run',1,'tool',4,4,'一对非 A 点数，左右各接相邻一点，四张都算顺子。','6、7、7、8 以两张 7 为轴。',f=>f.unique.length===3 && consecutive(f.unique) && f.ranks[1]===f.ranks[2]],
  ['fourwinds','四风旗','flush',2,'tool',4,5,'四种花色各取一张，恰有一对，四张算同花。','8♥ 8♣ 3♦ J♠ 都能用上。',f=>f.suits.size===4 && f.unique.length===3],
];
export const patternRows=rows.map(([key,name,family,tier,kind,size,type,short,example,test,adjust])=>({
  key,name,family,tier,kind,short,example,recipe:{size,type,test,adjust}
}));
