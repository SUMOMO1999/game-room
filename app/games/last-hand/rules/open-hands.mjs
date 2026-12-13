import { motifs, joins, startsIn, routeType, routeLabel } from './open-motifs.mjs';

// Each opening has its own finishing curriculum. The last entry is an expendable
// trick with a finish outside that opening's permanent choices.
const joined = [
 [0,1,2,4,6,7,8,15,12], [1,2,4,5,7,9,11,12,14], [0,2,3,4,5,7,10,13,6],
 [1,2,3,4,6,8,11,15,5], [0,1,2,3,5,9,11,14,13], [0,2,4,5,6,10,12,14,15],
 [1,2,3,4,7,9,13,15,6], [0,2,3,5,6,8,10,14,4], [0,3,4,7,8,11,12,15,2],
 [0,1,4,5,6,7,9,11,12], [1,2,3,4,6,8,12,15,10], [0,1,4,5,7,8,10,13,6],
 [0,1,2,4,6,7,9,14,15], [0,2,3,5,6,7,10,13,14], [0,1,2,4,5,8,11,13,15],
 [1,3,4,5,7,8,12,14,2], [0,1,2,4,6,7,13,15,8], [0,2,3,4,5,8,9,11,12],
];
const reserved = [
 [1,3,4,7,9,13], [0,2,4,6,10,12], [0,3,4,6,11,15], [1,3,6,8,11,14],
 [0,1,2,8,9,15], [0,3,4,5,7,12], [1,2,3,4,10,14], [1,2,4,5,6,11],
 [0,1,4,8,12,13], [0,1,4,6,7,15], [1,3,6,8,9,13], [0,2,4,6,10,14],
 [0,1,3,4,7,14], [1,3,5,6,10,15], [0,1,2,4,11,13], [1,2,4,6,9,12],
];

function stitches(f, start, join) {
  for (const {a,b,c,rest} of startsIn(f.sorted,start)) {
    if (!rest.length) return {type:3};
    for (const x of rest) {
      if (!join.first(a,b,c,x)) continue;
      if (rest.length === 1) return true;
      if (rest.some(y => y !== x && join.second(a,b,c,y))) return {scale:7};
    }
  }
  return false;
}

function lining(f, back, start, join) {
  for (const {a,b,c,rest} of startsIn(f.sorted,start)) {
    if (!back.some(x => join.first(a,b,c,x))) continue;
    if (rest.length === 0) return true;
    if (join.second(a,b,c,rest[0])) return {scale:7};
  }
  return false;
}

const sources = [
 ['stamp','落槌','竞得的明牌',t=>t.won,'出价拍下'],
 ['blind','暗袋','抽牌拿的牌',t=>t.kind==='blind','花 2 银抽到'],
 ['free','拾零','跳过拿的牌',t=>t.kind==='pass','跳过拿到'],
 ['rival','夺标','至少两人争、由你赢走的牌',t=>t.won && t.contenders>=2,'和朋友争标并赢下'],
 ['second','后手','落标后拿到的牌',t=>t.kind==='bid' && !t.won,'落标后拿到'],
];
const contracts = [0,1,2,3,4,5,6,7,8,9,11,13,15];
const rows = [];

for (const [i,start] of motifs.entries()) {
  const label = routeLabel(start.family), type = routeType(start.family);
  for (const [j,index] of joined[i].entries()) {
    const join = joins[index];
    rows.push({key:'stitch-'+start.key+'-'+join.key, name:start.name+'·'+join.name,
      kind:j===8?'tool':'relic', family:start.family, tier:j%3+1, opening:'stitch-'+start.key,
      routeTags:[start.key,join.key], hint:start.hint+'，'+join.hint,
      short:start.rule+'先算三条。'+join.rule+'。接一张成'+label+'，两张都接上按四条档计分。',
      recipe:{sizes:[3,4,5],type,test:f=>stitches(f,start,join)}, exampleKey:'stitch', start, join});
  }
  for (const [j,index] of (reserved[i] || []).entries()) {
    const join=joins[index], [first,second]=join.rule.split('，再');
    rows.push({key:'lining-'+start.key+'-'+join.key,name:start.name+'·'+join.name+'藏',
      kind:'relic',family:start.family,tier:j%3+1,opening:'lining-'+start.key,routeTags:[start.key,'reserve'],
      hint:start.hint+'，备牌'+join.hint,
      short:'亮'+start.rule+'。按「'+first+'」留一张备牌，三张就成'+label+'。另亮一张能「'+second+'」的牌，升四条档。备牌可防守。',
      recipe:{sizes:[3,4],type,needsReserve:true,test:(f,back)=>lining(f,back,start,join)},exampleKey:'lining', start, join});
  }
  if (!contracts.includes(i)) continue;
  for (const [j,[key,name,source,check,verb]] of sources.entries()) {
    rows.push({key:'delivery-'+start.key+'-'+key,name:start.name+'·'+name,kind:'relic',
      family:start.family,tier:j%3+1,opening:'delivery-'+key,routeTags:[start.key,'bids'],
      hint:start.hint+'配'+name+'成'+label,
      short:start.rule+'成'+label+'，其中须有一张'+source+'。再配一张与这张牌同花的散牌，四张按四条档计分。',
      exampleKey:'delivery',start,sourceVerb:verb,
      recipe:{sizes:[3,4],type,test:(f,back,seat)=>{
        const marked = seat?.draftTrace?.filter(check).map(t=>t.cardId);
        if (!marked?.length) return false;
        for (const {a,b,c,rest} of startsIn(f.sorted,start)) {
          if ([a,b,c].some(x=>marked.includes(x.id) && (!rest.length || rest[0].suit===x.suit)))
            return rest.length ? {scale:7} : true;
        }
        return false;
      }}});
  }
}
export const openHandRows=rows;
