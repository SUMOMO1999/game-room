function groups(cards) {
  const counts=new Map();
  for (const c of cards) counts.set(c.rank,1+(counts.get(c.rank)||0));
  return [...counts];
}
// These finishing bonuses compete for one slot. The input is the counted cards
// and unsubmitted reserves; a submitted passenger can never also be a reserve.
const rows=[
  ['sidePot','对子边池','sets',1,'relic','亮一对或两对时，备牌最高点 ×35 加分。','亮 7、7，留下 Q，另加 420 分。',f=>[1,2].includes(f.type) && 35*Math.max(0,...f.back.map(c=>c.rank))],
  ['routeLedger','换道手册','rally',2,'relic','上战和这战都是顺子、同花或葫芦且牌型不同，加上战主手分的四分之一，最多本手基础分的 45%。','上战同花 4,000，这战顺子基础 3,000，加 1,000。',f=>[4,5,6].includes(f.type) && [4,5,6].includes(f.pos.oldType) && f.pos.oldType!==f.type && Math.floor(Math.min((f.pos.oldPoints||0)/4,f.bare*45/100))],
  ['bidStencil','落槌印','bids',2,'relic','竞得的明牌进计分牌时，这些牌实际押过的银总数 ×80 加分，最多 800。','竞得的两张都计分，共花 7 银，加 560。',f=>Math.min(800,80*f.used.reduce((n,c)=>n+(f.trace.find(t=>t.won && t.cardId===c.id)?.silver||0),0))],
  ['twinBack','暗对子凭据','sets',2,'tool','备牌里的对子可给顺子或同花添分。取最高备牌对子点数 ×85。','亮四张顺子，留下两张 9，加 765。',f=>[4,5].includes(f.type) && 85*Math.max(0,...groups(f.back).filter(([,n])=>n>=2).map(([r])=>r))],
];
export const styleRows=rows.map(([key,name,family,tier,kind,short,example,award])=>({key,name,family,tier,short,
  example,kind,award}));
