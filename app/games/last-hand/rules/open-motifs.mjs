// Each row describes a physical three-card start. Helpers are shared by scoring, the book and the draft.
export const redSuit = suit => suit === 'h' || suit === 'd';
const court = n => n >= 11 && n <= 13;
const colors = cards => new Set(cards.map(c => redSuit(c.suit))).size;
const suits = cards => new Set(cards.map(c => c.suit)).size;
const different = (a,b,c) => a.rank < b.rank && b.rank < c.rank;
const hasPair = (a,b,c) => (a.rank === b.rank) !== (b.rank === c.rank);
const pairOf = (a,b,c) => a.rank === b.rank ? [a,b,c] : [b,c,a];

const starts = [
  ['steps','连步','run','三张连号','s4 h5 c6',(a,b,c) => b.rank === a.rank+1 && c.rank === b.rank+1],
  ['stride','跳石','run','三点等距，间距至少二','d3 s6 h9',(a,b,c) => b.rank-a.rank >= 2 && c.rank-b.rank === b.rank-a.rank],
  ['elbow','弯道','run','一段连号，另一头隔三点以上','c3 d4 h9',(a,b,c) => Math.min(b.rank-a.rank,c.rank-b.rank) === 1 && Math.max(b.rank-a.rank,c.rank-b.rank) >= 3],
  ['fifteen','十五桥','run','两头凑十五，中间夹一张','s3 c7 d12',(a,b,c) => different(a,b,c) && a.rank+c.rank === 15],
  ['courtRun','领队','run','两张数字连号，配一张人头','h4 s5 c12',(a,b,c) => b.rank <= 10 && b.rank === a.rank+1 && court(c.rank)],
  ['hinged','带扣','sets','一对加一张同花散牌','s5 h5 s9',(a,b,c) => {
    if (!hasPair(a,b,c)) return false;
    const [p,q,x] = pairOf(a,b,c); return p.suit === x.suit || q.suit === x.suit;
  }],
  ['nearPair','短榫','sets','对子配差一或两点的散牌','d5 h5 c7',(a,b,c) => hasPair(a,b,c) && c.rank-a.rank <= 2],
  ['longPair','长榫','sets','对子配相差六点以上的散牌','c3 h3 d10',(a,b,c) => hasPair(a,b,c) && c.rank-a.rank >= 6],
  ['thirdSuit','分席','sets','一对搭散牌，三种花色齐全','c5 d5 h9',(a,b,c) => hasPair(a,b,c) && suits([a,b,c]) === 3],
  ['same','素锦','flush','三张同花','s3 s8 s11',(a,b,c) => a.suit === b.suit && b.suit === c.suit],
  ['framed','花窗','flush','外两张同花，中间异花，点数各异','s3 h6 s10',(a,b,c) => different(a,b,c) && a.suit === c.suit && a.suit !== b.suit],
  ['paint','双色线','flush','三张同颜色，两种花色，点数各异','h3 d6 d10',(a,b,c) => different(a,b,c) && colors([a,b,c]) === 1 && suits([a,b,c]) === 2],
  ['alternate','间色','flush','三种花色按点数红黑交替','h3 s7 d10',(a,b,c) => different(a,b,c) && suits([a,b,c]) === 3 && redSuit(a.suit) === redSuit(c.suit) && redSuit(a.suit) !== redSuit(b.suit)],
  ['low','小集','cards','三种不同小牌，全部为 2～7','s2 h5 c7',(a,b,c) => different(a,b,c) && c.rank <= 7],
  ['court','双客','cards','两种不同人头配一张数字','s4 d11 h13',(a,b,c) => a.rank <= 10 && court(b.rank) && court(c.rank) && b.rank !== c.rank],
  ['span','两岸','rally','小牌、中牌、大牌各一张，同花两张','s3 d8 s12',(a,b,c) => a.rank <= 5 && b.rank >= 6 && b.rank <= 9 && c.rank >= 10 && suits([a,b,c]) === 2],
  ['parity','单行','run','三张不同点数、同为奇数或同为偶数','h3 s7 c11',(a,b,c) => different(a,b,c) && a.rank%2 === b.rank%2 && b.rank%2 === c.rank%2],
  ['ladder','对折','sets','两张数字的和等于第三张','c3 h6 d9',(a,b,c) => a.rank !== b.rank && a.rank+b.rank === c.rank],
];
const startHints=['三连号','三张等距','连号配远点','两头凑十五','连号配人头','对子带同花','对子带邻点','对子带远点','三花带对子','三张同花','两头同花','同色两花','三花交替','三张小牌','双人头带数字','高中低各一','三张同单双','两小合一点'];
export const motifs = starts.map(([key,name,family,rule,example,test],i) => ({key,name,family,rule,example,test,hint:startHints[i]}));

// A finishing move has two different jobs. One extra card can do the first job.
// For a five-card finish the player must acquire *another* card for the second job.
const finishers = [
 ['echo','双扣','配最低点，再配最高点',(a,b,c,x)=>x.rank===a.rank,(a,b,c,x)=>x.rank===c.rank],
 ['hem','锁边','接最小牌或最大牌的邻点，再用异花牌配中点',(a,b,c,x)=>x.rank===a.rank-1 || x.rank===c.rank+1,(a,b,c,x)=>x.rank===b.rank && x.suit!==b.suit],
 ['braid','穿梭','接最低牌的花色，再接最高牌的点数',(a,b,c,x)=>x.suit===a.suit && x.rank!==a.rank,(a,b,c,x)=>x.rank===c.rank],
 ['sash','织带','接最高牌的花色，再配最低两张中任一点',(a,b,c,x)=>x.suit===c.suit && x.rank!==c.rank,(a,b,c,x)=>x.rank===a.rank || x.rank===b.rank],
 ['middle','过桥','接中间点的邻点，再收一张同花大牌',(a,b,c,x)=>Math.abs(x.rank-b.rank)===1,(a,b,c,x)=>x.rank>=10 && x.suit===b.suit],
 ['inside','夹层','接两头之间的新点，再配中间牌花色',(a,b,c,x)=>x.rank>a.rank && x.rank<c.rank && x.rank!==b.rank,(a,b,c,x)=>x.suit===b.suit && x.rank!==b.rank],
 ['court','迎客','接一张异色人头，再配最低牌的花色',(a,b,c,x)=>court(x.rank) && redSuit(x.suit)!==redSuit(c.suit),(a,b,c,x)=>x.suit===a.suit && x.rank!==a.rank],
 ['mirror','对镜','和中间牌凑十五，再接最高点的邻点',(a,b,c,x)=>x.rank+b.rank===15,(a,b,c,x)=>Math.abs(x.rank-c.rank)===1],
 ['low','铺底','接一张异色小牌，再配最高牌的花色',(a,b,c,x)=>x.rank<=6 && redSuit(x.suit)!==redSuit(a.suit),(a,b,c,x)=>x.suit===c.suit && x.rank!==c.rank],
 ['balance','归秤','和最低牌凑十五，再接中间牌的邻点',(a,b,c,x)=>x.rank+a.rank===15,(a,b,c,x)=>Math.abs(x.rank-b.rank)===1],
 ['crest','挑顶','接比中点大的异花牌，再和最高牌凑十五',(a,b,c,x)=>x.rank>b.rank && x.suit!==b.suit,(a,b,c,x)=>x.rank+c.rank===15],
 ['under','藏针','接不高于中点的同色异花，再配最低点',(a,b,c,x)=>x.rank<=b.rank && x.suit!==b.suit && redSuit(x.suit)===redSuit(b.suit),(a,b,c,x)=>x.rank===a.rank],
 ['rungs','搭梯','接一个比中点高二的点，再接一个低二的点',(a,b,c,x)=>x.rank===b.rank+2,(a,b,c,x)=>x.rank===b.rank-2],
 ['leaves','分枝','接最低点的邻点，再接最高牌的同色异花',(a,b,c,x)=>Math.abs(x.rank-a.rank)===1,(a,b,c,x)=>x.suit!==c.suit && redSuit(x.suit)===redSuit(c.suit)],
 ['edge','挑色','接与低牌同花的小牌，再接与高牌异色的大牌',(a,b,c,x)=>x.suit===a.suit && x.rank<=8,(a,b,c,x)=>x.rank>=9 && redSuit(x.suit)!==redSuit(c.suit)],
 ['spoke','辐条','接中点的同色异花，再配任一端点',(a,b,c,x)=>x.suit!==b.suit && redSuit(x.suit)===redSuit(b.suit),(a,b,c,x)=>x.rank===a.rank || x.rank===c.rank],
];
const joinHints=['配低点','接外侧邻点','跟最低牌花色','跟最高牌花色','接中点的邻张','夹新点','配异色人头','与中点凑十五','配异色小牌','与低点凑十五','接异花高牌','配同色小牌','接中点加二','邻接低点','配同花小牌','配中点的邻花'];
export const joins = finishers.map(([key,name,rule,first,second],i) => ({key,name,rule,first,second,hint:joinHints[i]}));
export const routeType = family => ({run:4,flush:5,sets:6,cards:5,rally:4})[family];
export const routeLabel = family => ({run:'顺子',flush:'同花',sets:'葫芦',cards:'同花',rally:'顺子'})[family];

export function *startsIn(cards, motif) {
  for (let i=0;i<cards.length-2;i++) for (let j=i+1;j<cards.length-1;j++) for (let k=j+1;k<cards.length;k++) {
    const a=cards[i], b=cards[j], c=cards[k];
    if (a.rank === c.rank || !motif.test(a,b,c)) continue;
    const rest=cards.filter((_,n)=>n!==i && n!==j && n!==k);
    yield {a,b,c,rest};
    if (a.rank === b.rank) yield {a:b,b:a,c,rest};
    if (b.rank === c.rank) yield {a,b:c,c:b,rest};
  }
}
