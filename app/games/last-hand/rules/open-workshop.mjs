const sister={s:'c',c:'s',h:'d',d:'h'};
const opposite={s:'h',h:'s',c:'d',d:'c'};
const step=(from,to)=>Math.sign(to-from);
const rank=n=>Number.isInteger(n) && n>=2 && n<=13 ? {rank:n} : null;
const moves=[
 ['average','对半','点数取两牌平均，须为整数',(a,b)=>rank((a.rank+b.rank)/2)],
 ['difference','剪差','点数改为两牌点差',(a,b)=>rank(Math.abs(a.rank-b.rank))],
 ['sum','合数','点数改为两牌之和',(a,b)=>rank(a.rank+b.rank)],
 ['reflection','翻影','以第二张为中心翻到另一边',(a,b)=>rank(2*b.rank-a.rank)],
 ['inside','收步','朝第二张移动两点，点差至少三',(a,b)=>Math.abs(a.rank-b.rank)>=3 && rank(a.rank+2*step(a.rank,b.rank))],
 ['outside','外展','背向第二张移动两点，两牌点数须不同',(a,b)=>a.rank!==b.rank && rank(a.rank-2*step(a.rank,b.rank))],
 ['join','贴边','变成第二张朝自己这侧的邻点',(a,b)=>a.rank!==b.rank && rank(b.rank+step(b.rank,a.rank))],
 ['leap','跨栏','越过第二张，落在它另一侧的邻点',(a,b)=>a.rank!==b.rank && rank(b.rank+step(a.rank,b.rank))],
 ['fifteen','补十五','变成与第二张相加等于十五的点数',(a,b)=>rank(15-b.rank)],
 ['split','分角','第二张点数折半向下取整，刻到第一张',(a,b)=>rank(Math.floor(b.rank/2))],
 ['double','翻刻','点数改为第二张的两倍',(a,b)=>rank(2*b.rank)],
 ['ink','拓花','跟随第二张的花色',(a,b)=>({suit:b.suit})],
 ['tint','套色','换成第二张同色的另一花色',(a,b)=>({suit:sister[b.suit]})],
 ['contrast','对染','按第二张转花，黑桃与红桃互换、梅花与方块互换',(a,b)=>({suit:opposite[b.suit]})],
 ['even','对齐','第一张为奇数时向第二张走一点，并换成第二张花色',(a,b)=>a.rank%2===1 && a.rank!==b.rank && addSuit(rank(a.rank+step(a.rank,b.rank)),b.suit)],
 ['turn','折染','第一张用十五减去自己的点数，同时换成第二张花色',(a,b)=>addSuit(rank(15-a.rank),b.suit)],
];
function addSuit(patch,suit) { return patch && {...patch,suit}; }
const returns=[
 ['borrow','还花','第二张换成第一张原花色',(a,b)=>({suit:a.suit})],
 ['back','还点','第二张取第一张原点数',(a,b)=>rank(a.rank)],
 ['near','收线','第二张向第一张原点数走一步',(a,b)=>rank(b.rank+step(b.rank,a.rank))],
 ['away','放线','第二张背向第一张原点数走一步',(a,b)=>rank(b.rank-step(b.rank,a.rank))],
 ['mirror','回镜','第二张变成十五减去自己的点数',(a,b)=>rank(15-b.rank)],
 ['flip','翻花','第二张换为自己同色的另一花色',(a,b)=>({suit:sister[b.suit]})],
 ['down','折脚','第二张折半向上取整',(a,b)=>rank(Math.ceil(b.rank/2))],
 ['paint','蘸色','第二张换成第一张同色的另一花色',(a,b)=>({suit:sister[a.suit]})],
 ['unlike','反染','第二张转花，黑桃与红桃互换、梅花与方块互换',(a,b)=>({suit:opposite[b.suit]})],
 ['compass','染点','第二张红牌升一点，黑牌降一点',(a,b)=>rank(b.rank+(['h','d'].includes(b.suit)?1:-1))],
];
const dies=[
 [0,1,2,3,4,5,6,7,9],[0,1,2,3,5,6,7,8,9],[0,1,2,3,4,5,7,6,9],
 [0,1,2,3,5,6,9,4,8],[0,1,3,4,5,6,7,8,9],[0,1,2,4,5,7,9,6,8],
 [0,1,3,4,5,6,8,7,9],[0,1,2,4,5,7,9,6,8],[0,1,3,4,5,6,8,2,9],
 [0,1,2,3,4,7,9,5,8],[0,1,2,3,5,6,8,4,9],[1,2,3,4,6,7,9,5,8],
 [0,1,2,3,4,6,9,5,8],[0,1,2,3,4,5,6,7,9],[0,1,2,3,4,6,7,5,8],[0,1,2,3,5,6,9,4,8],
];
// Two-way tools have a choice of direction, and leave the second card intact.
// Every tuning is distinct from a die, where both cards must actually change.
const switches=[
 [3,4,6,8,10,11,12,15],[0,3,5,7,9,12,13,15],[0,4,6,8,11,13,14,15],
 [1,4,5,7,9,12,13,14],[0,1,6,8,10,11,12,15],[2,3,6,7,9,12,13,15],
 [0,1,4,8,10,12,13,14],[1,3,5,8,9,11,14,15],[0,2,4,6,9,12,13,15],
 [0,1,3,5,7,11,12,14],[0,2,4,6,8,12,14,15],[1,3,5,7,9,12,13,15],
 [0,2,4,6,8,11,13,14],[1,3,5,7,9,11,12,15],
];
const changed=(a,p)=>!!p && (p.rank!==undefined && p.rank!==a.rank || p.suit!==undefined && p.suit!==a.suit);
const cutHints=['取均点','取点差','取两数和','翻到对侧','靠近两点','远离两点','贴对方邻点','跨到另一侧','补成十五','取半点','点数翻番','跟花色','换邻花','换对花','改单并跟花','翻点并跟花'];
const returnHints=['取原花色','取原点数','靠近一点','远离一点','翻点','换邻花','折半','染邻花','染对花','红升黑降'];
const rows=[];
for (const [i,[key,name,desc,cut]] of moves.entries()) {
  const family=i>=11?'flush':([0,2,3,4,6,7].includes(i)?'run':'sets');
  for (const [j,k] of dies[i].entries()) {
    const [key2,name2,desc2,returnCard]=returns[k];
    rows.push({key:'die-'+key+'-'+key2,name:name+'·'+name2,kind:j<7?'relic':'tool',family,
      tier:j%3+1,opening:'die-'+key,routeTags:[family,'edit'],hint:'首张'+cutHints[i]+'，次张'+returnHints[k],short:'依次选两张。第一张'+desc+'，'+desc2+'。两张都须改变，改点范围 2～K。',
      aim:'pair',exampleKey:'die',workshop:{count:2,change:(a,b)=>{
        const first=cut(a,b), second=returnCard(a,b);
        return changed(a,first) && changed(b,second) && [first,second];
      }}});
  }
  for (const [j,k] of (switches[i] || []).entries()) {
    const [key2,name2,desc2,cut2]=moves[k];
    rows.push({key:'switch-'+key+'-'+key2,name:name+'／'+name2,kind:j<6?'relic':'tool',family,
      tier:j%3+1,opening:'switch-'+key,routeTags:[family,'edit'],hint:'点小牌'+name+'，点大牌'+name2,
      short:'选点数不同的两张，只改先点的一张。先点小牌，'+desc+'。先点大牌，'+desc2+'。改点范围 2～K。',
      aim:'pair',exampleKey:'switch',workshop:{count:2,change:(a,b)=>{
        if (a.rank===b.rank) return false;
        const patch=(a.rank<b.rank?cut:cut2)(a,b);
        return changed(a,patch) && [patch,{}];
      }}});
  }
}
export const openWorkshopRows=rows;
