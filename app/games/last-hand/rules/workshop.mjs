const plain=c=>!c.copy && c.id===c.suit+c.rank;
const numeric=c=>c.rank>=2 && c.rank<=10;
const rank=value=>[{rank:value}];
// A proposal is also the source of the hand highlights, AI simulation and server mutation.
const rows=[
  ['rankSwap','移花换位','flush',1,'relic',2,'交换两张不同花色牌的点数。','4♥、K♣ 换成 K♥、4♣。',(a,b)=>a.rank!==b.rank && a.suit!==b.suit && [{rank:b.rank},{rank:a.rank}]],
  ['share','匀点','sets',2,'relic',2,'高牌给低牌 1 点。先选高牌，两张相差至少 2。','9 和 7 匀成两张 8。',(a,b)=>a.rank-b.rank>=2 && [{rank:a.rank-1},{rank:b.rank+1}]],
  ['dyePair','鸳鸯染','flush',2,'relic',2,'选两张 3～A 的同点异花牌。第二张跟第一张花色，第一张降一点。','8♥、8♣ 变 7♥、8♥。',(a,b)=>a.rank===b.rank && a.rank>2 && a.suit!==b.suit && [{rank:a.rank-1},{suit:a.suit}]],
  ['half','折半尺','run',1,'tool',1,'将一张 4～Q 的偶数牌对半。','10 变 5，Q 变 6。',a=>a.rank>=4 && a.rank%2===0 && a.rank<=12 && rank(a.rank/2)],
  ['fountain','升降梯','run',2,'tool',2,'先点小牌，再点大牌。两张是 3～Q 的邻点，各向外走一点。','5 和 6 拆开成 4 和 7。',(a,b)=>a.rank>=3 && b.rank<=12 && b.rank-a.rank===1 && [{rank:a.rank-1},{rank:b.rank+1}]],
  ['spareAce','卸下王牌','cards',2,'tool',2,'选 A，再选原样的数字牌。A 变成那张牌的点数和花色。','A♣ 对 7♥ 使用，得到另一张 7♥。',(a,b)=>a.rank===14 && numeric(b) && plain(b) && [{rank:b.rank,suit:b.suit}]],
];
export const workshopRows=rows.map(([key,name,family,tier,kind,count,short,example,change])=>({
  key,name,family,tier,short,example,kind,aim:count===2?'pair':'one',workshop:{count,change}
}));
export function possibleEdits(item,hand,first,second) {
  const work=item.workshop;
  if (!first || !work || work.createsCard && hand.length >= 12) return false;
  if (work.count===1) return work.change(first) || false;
  if (second) return second.id!==first.id && work.change(first,second) || false;
  return hand.some(target=>target.id!==first.id && work.change(first,target));
}

// The preview, bot and server apply the same rank/suit edits and provenance to distinct card objects.
export function editedHand(item, hand, first, second, patches, newId) {
  const edited = hand.map(card => {
    const patch = card.id === first.id ? patches[0] : card.id === second?.id ? patches[1] : null;
    if (!patch) return card;
    return { ...card, ...patch,
      ...(patch.rank !== undefined && patch.rank !== card.rank ? { rankBy: item.id } : {}),
      ...(patch.suit !== undefined && patch.suit !== card.suit ? { suitBy: item.id } : {}) };
  });
  if (item.workshop.createsCard) {
    edited.push({ ...first, ...patches[1], id: newId, copy: true, rankBy: item.id, copyBy: item.id });
  }
  return edited;
}
