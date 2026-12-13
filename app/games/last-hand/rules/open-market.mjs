import { redSuit } from './open-motifs.mjs';
const byRank=(hand,n)=>hand.filter(c=>c.rank===n).length;
const bySuit=(hand,s)=>hand.filter(c=>c.suit===s).length;
const other=(hand,card)=>hand.filter(c=>c.id!==card.id);
const ranks=hand=>[...new Set(hand.map(c=>c.rank))];
const bothSides=(ns,n,d)=>ns.includes(n-d) && ns.includes(n+d);
const prefs=[
 ['pair','搭对','手中恰有一张同点牌','h6 c9','s6',(c,h)=>byRank(h,c.rank)===1],
 ['trio','补刻','手中至少有两张同点牌','h6 d6 s9','c6',(c,h)=>byRank(h,c.rank)>=2],
 ['hinge','填隙','能填进相差两点的两张牌中间','h4 d6','c5',(c,h)=>!byRank(h,c.rank) && bothSides(ranks(h),c.rank,1)],
 ['wing','续段','能延长一段连号，且花色跟相邻那张相同','h4 d5','d6',(c,h)=>!byRank(h,c.rank) && h.some(x=>x.suit===c.suit && Math.abs(c.rank-x.rank)===1 && byRank(h,2*x.rank-c.rank))],
 ['weave','凑花','手里恰有两张同花，且这点数尚无','h4 h9','h7',(c,h)=>bySuit(h,c.suit)===2 && !byRank(h,c.rank)],
 ['longSuit','守花','手里已有至少三张同花','h4 h7 h9','h12',(c,h)=>bySuit(h,c.suit)>=3],
 ['newSuit','集门','手中缺这门花色，已有同点牌','h4 d7','c7',(c,h)=>!bySuit(h,c.suit) && byRank(h,c.rank)>0],
 ['cross','穿色','既补新点，又在手中有异色邻点','s5 d9','h6',(c,h)=>!byRank(h,c.rank) && h.some(x=>redSuit(x.suit)!==redSuit(c.suit) && Math.abs(x.rank-c.rank)===1)],
 ['fifteen','配秤','手里有一张异花牌与它凑十五','c4 d7','h11',(c,h)=>h.some(x=>x.suit!==c.suit && x.rank+c.rank===15)],
 ['face','引客','有人头搭档的数字同花牌','c12 d3','c8',(c,h)=>c.rank<=10 && h.some(x=>x.suit===c.suit && x.rank>=11 && x.rank<=13)],
 ['low','找底','比手中每张都小，且手中有同花','d6 h8','h4',(c,h)=>h.length>0 && c.rank<Math.min(...h.map(x=>x.rank)) && bySuit(h,c.suit)>0],
 ['peak','拓顶','比手中每张都大，且手中有同色异花','h6 d9','d12',(c,h)=>h.length>0 && c.rank>Math.max(...h.map(x=>x.rank)) && h.some(x=>x.suit!==c.suit && redSuit(x.suit)===redSuit(c.suit))],
 ['square','补角','能与手中的牌拼出两点数、两花色的四角','h5 c5 h9','c9',(c,h)=>h.some(x=>x.rank===c.rank && x.suit!==c.suit && h.some(y=>y.suit===c.suit && y.rank!==c.rank && h.some(z=>z.suit===x.suit && z.rank===y.rank)))],
 ['span','跳格','能补进等距四点的中点','c3 d7','h5',(c,h)=>!byRank(h,c.rank) && bothSides(ranks(h),c.rank,2)],
 ['twin','搭双','能把两张散牌中的一张配对，另已有一对','s4 h4 d8','s8',(c,h)=>byRank(h,c.rank)===1 && ranks(h).some(n=>n!==c.rank && byRank(h,n)>=2)],
 ['band','织梯','能与两张同花手牌组成三张同花连号','h5 h7','h6',(c,h)=>{
   const ns=h.filter(x=>x.suit===c.suit).map(x=>x.rank);
   return !ns.includes(c.rank) && (bothSides(ns,c.rank,1) || ns.includes(c.rank-1) && ns.includes(c.rank-2) || ns.includes(c.rank+1) && ns.includes(c.rank+2));
 }],
];
const channels=[
 ['stall','拣摊','pass','跳过时，从无人竞得的明牌优先拿符合条件的一张。找不到便照常拿牌。'],
 ['deck','探堆','blind','花 2 银抽牌，看牌库顶至多三张，自动取首张符合条件的牌。未命中取第一张。'],
 ['cover','后备','bid','出价失手后，从剩下的明牌优先拿符合条件的一张。'],
 ['rebate','回银','bid','拍下符合条件的明牌，返还实际押银，最多 4 银。金筹不折银。'],
 ['scout','寻货券','blind','花 2 银看牌库顶至多四张。若命中，从首张符合条件的牌和另一张里自选。未命中取第一张。'],
];
// Hard finishes first assemble their missing pieces. A shop can help from the two-card opening.
const preparations={
  trio:['先给手里最大的数字牌配对',(c,h)=>c.rank<=10 && c.rank===Math.max(0,...h.filter(x=>x.rank<=10).map(x=>x.rank)) && byRank(h,c.rank)===1],
  hinge:['先找能隔一个空位的点数',(c,h)=>!byRank(h,c.rank) && h.some(x=>Math.abs(x.rank-c.rank)===2)],
  wing:['先接手中最小或最大点的外侧',(c,h)=>h.length && (c.rank===Math.min(...h.map(x=>x.rank))-1 || c.rank===Math.max(...h.map(x=>x.rank))+1)],
  longSuit:['先跟张数最多的一门，并列跟最低牌的花色',(c,h)=>{
    if(!h.length)return false;
    const reference=[...h].sort((a,b)=>bySuit(h,b.suit)-bySuit(h,a.suit) || a.rank-b.rank || a.suit.localeCompare(b.suit))[0];
    return c.suit===reference.suit;
  }],
  square:['先拼出两种点数、两种花色的三个角',(c,h)=>h.some((x,i)=>h.slice(i+1).some(y=>
    new Set([c.rank,x.rank,y.rank]).size===2 && new Set([c.suit,x.suit,y.suit]).size===2 &&
    new Set([c,x,y].map(a=>a.suit+a.rank)).size===3))],
  span:['先找相隔四点的另一头',(c,h)=>!byRank(h,c.rank) && h.some(x=>Math.abs(x.rank-c.rank)===4)],
  twin:['先给手里最小的散牌配对',(c,h)=>c.rank===Math.min(...h.filter(x=>byRank(h,x.rank)===1).map(x=>x.rank))],
  band:['先找同花色的相邻点数',(c,h)=>h.some(x=>x.suit===c.suit && Math.abs(x.rank-c.rank)===1)],
};
export const openMarketRows=prefs.flatMap(([key,name,condition,hand,win,test],i)=>channels.map(([channel,tag,action,desc],j)=>({
  key:'shop-'+key+'-'+channel,name:name+'·'+tag,kind:j===4?'tool':'relic',family:'bids',tier:(i+j)%3+1,
  opening:'shop-'+key,routeTags:[key,'bids'],hint:({pass:'跳过',blind:'抽牌',bid:'出价'})[action]+'找'+name,
  aim:'auction',marketAction:action,shop:{channel,condition,test,prepare:preparations[key]?.[1],hand,win},exampleKey:'shop',
  short:desc+'目标是'+condition+'。'+(preparations[key] ? '缺目标时，'+preparations[key][0]+(channel==='rebate'?'，最多返 2 银。':'。') : ''),
})));

export function orderPriority(item,card,hand) {
  if(!card)return 0;
  const own=other(hand,card);
  if(item.shop.test(card,own))return 2;
  return item.shop.prepare?.(card,own)?1:0;
}
export const matchesOrder=(item,card,hand)=>orderPriority(item,card,hand)>0;
export function preferredStock(item,cards,hand) {
  let best=null,priority=0;
  for(const card of cards){
    const value=orderPriority(item,card,hand);
    if(value>priority){best=card;priority=value;}
  }
  return best;
}
export function chooseStock(item,options,hand) {
  const hit=preferredStock(item,options,hand);
  if (hit && item.shop.channel==='scout' && options.length>1)
    return [hit,options.find(c=>c!==hit)];
  return [hit || options[0]];
}
