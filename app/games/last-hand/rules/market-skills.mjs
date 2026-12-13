const rows=[
  ['keep','留一手','cards',2,'relic','keep','每章一次。组牌时标记一张 2～10 的原牌，留作备牌可带去下战，替换一张起手牌。','标记 6♥，推荐主手会留下它。自己把它点回主手亮出，这战就放弃保留。'],
  ['backupBid','备选标','bids',2,'relic','bid','封标前可再指一张备选。主标落败，竞拍与留座分完后优先拿备选。多人备选同牌随机先后。','抢 Q♠，备选 8♥。Q 被拍走，8♥ 仍在就拿它。'],
  ['suitFan','采样扇','flush',1,'relic','blind','先点一张明牌作花色样本，再抽牌。牌库顶三张中优先拿同花色，未命中拿第一张。','点 5♠ 作样本，从 2♥、10♠、9♦ 拿 10♠。'],
  ['silversmith','熔银锤','bids',3,'relic','bid','只报 8 银时，可把这次报价当 1 金 0 银比较。仍支付 8 银。','对手报 6 银你胜，遇到 1 金 1 银你败。'],
  ['edgePick','边线哨','run',2,'relic','pass','跳过时优先取能紧接手中最长连续点数段任一端的剩牌。最长段至少两张。','已经有 5、6、7，桌上剩 8 时拿 8。'],
  ['luckyDie','复掷杯','bids',2,'tool','bid','同价要摇骰时，本席每次掷两颗取大，其他人照常。','两颗是 4、15，用 15 和对手比。'],
  ['tailDraw','候补车票','bids',2,'tool','bid','输掉竞拍后放弃随机剩牌，改为私看两张牌库牌，选一张。','9 被抢走，改看暗牌 3、J，可自己选 J。'],
];
export const marketRows=rows.map(([key,name,family,tier,kind,action,short,example])=>({key,name,family,tier,
  short,example,kind,aim:action==='keep'?'one':'auction',
  ...(action==='keep'?{carry:true}:{marketAction:action})}));
export function effectiveQuote(order) {
  return order.item==='guild-silversmith' ? {gold:1,silver:0} :
    order.pledged ? {gold:order.gold,silver:order.silver+order.pledged} : order;
}
export function compareBids(left,right) {
  const a=effectiveQuote(left), b=effectiveQuote(right);
  return a.gold-b.gold || a.silver-b.silver;
}
export function marketAllowed(key,kind,seat,market,order) {
  if (key==='suitFan' && !market.some(c=>c.id===order.card)) return false;
  if (key==='silversmith') return order.silver===8 && !order.gold;
  return kind!=='blind' || seat.silver>=2;
}
export function edgePriority(c,hand) {
  const ranks=new Set(hand.map(card=>card.rank));
  if (!ranks.has(c.rank)) {
    let longest=0,adjacent=0;
    for (const start of ranks) {
      if (ranks.has(start-1)) continue;
      let end=start;while(ranks.has(end+1)) end++;
      const length=end-start+1;
      longest=Math.max(longest,length);
      if (c.rank===start-1 || c.rank===end+1) adjacent=Math.max(adjacent,length);
    }
    return adjacent>=2 && adjacent===longest ? adjacent : 0;
  }
  return 0;
}
