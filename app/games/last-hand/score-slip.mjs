import { items } from './rules/catalog.mjs';
import { esc, face } from './widgets.mjs';

const fmt=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:5});
export function scoreFormula(hand) {
  const r=hand.receipt;
  if (!r) {
    if (!hand.lines?.length) return '';
    return hand.lines.map(([,n],i)=>(i ? (n<0?' − ':' + '):'')+fmt(Math.abs(n))).join('');
  }
  let input=fmt(r.base)+' + '+fmt(r.plain)+(r.weight===1?'':' × '+fmt(r.weight));
  if(r.single) input+=' + '+fmt(r.single);
  let expr='('+input+') × '+fmt(r.multiplier);
  for (const [,n] of r.extra) expr+=(n<0?' − ':' + ')+fmt(Math.abs(n));
  return r.rounded?'⌊'+expr+'⌋':expr;
}
export function scoredCards(hand,main,editable=false) {
  return main.map(card=>{
    const counts=hand.counted?.includes(card.id);
    return face(card,{action:editable?'hand':'',css:counts===false?'passenger':'scoringCard',
      badge:counts===false?'陪张':'',label:(counts===false?'陪张':counts?'计分牌':'主手牌')+(editable?'，点选移回':'')});
  }).join('');
}
export function triggerChips(ids,awards=[]) {
  return '<div class="scoreTriggers" aria-label="触发的技能和道具">'+[...new Set(ids)].map(id=>{
    const item=items[id],award=awards.find(row=>row.id===id);
    if (!item) return '';
    const payout=award?' +'+award.amount+({silver:'银',heal:'血',attack:'攻',shield:'盾'}[award.reward] || ''):'';
    return '<button class="scoreTag" type="button" data-act="inspectItem" data-val="'+esc(id)+'">'+
      '<img alt="" src="./assets/emblems/'+esc(item.icon||id)+'.png">'+esc(item.name+(id==='guild-scoreLien'?' −10%':payout))+'</button>';
  }).join('')+'</div>';
}
function triggerStrip(hand,awards) {
  if (!hand.receipt) return '';
  const ids=[...hand.receipt.triggers,...awards.map(a=>a.id)];
  return ids.length ? triggerChips(ids,awards) : '<span class="naturalHand">天然成牌</span>';
}
function formulaDetails(hand) {
  const r=hand.receipt;
  const rows=r ? [
    ['牌型底分',fmt(r.base)],
    ['计分牌点数',fmt(r.plain)+' × '+fmt(r.weight)+' = '+fmt(r.plain*r.weight)],
    ...(r.single?[['单牌加成','+ '+fmt(r.single)]]:[]),
    ['牌型倍率','× '+fmt(r.multiplier)],
    ...r.extra.map(([name,n])=>[name,(n<0?'− ':'+ ')+fmt(Math.abs(n))]),
    [r.rounded?'向下取整':'本手得分',fmt(hand.points)+' 分'],
  ] : hand.lines.map(([name,n])=>[name,fmt(n)]);
  return '<dl class="scoreBreakdown">'+rows.map(([name,value])=>'<dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl>';
}
export function scoreSlip(hand,awards=[],compact=false) {
  const expr=scoreFormula(hand);
  if(!expr) return '';
  const label=hand.receipt?.rounded?'向下取整':'本手得分';
  const title=hand.lines.map(([name,n])=>name+' '+fmt(n)).join(' · ');
  return '<div class="scoreSlip'+(compact?' compact':'')+'">'+triggerStrip(hand,awards)+
    '<button type="button" data-act="inspectScore" aria-haspopup="dialog" class="scoreEquation" aria-label="'+esc(label+' '+fmt(hand.points)+' 分，查看算分明细')+'" title="'+esc(title)+'">'+
    '<span>'+esc(expr)+'</span><b> = '+fmt(hand.points)+'<small> 分</small></b></button><template>'+formulaDetails(hand)+'</template></div>';
}
export function runningScore(previous,points) {
  return '<span class="runningScore">累计 '+fmt(previous)+' + '+fmt(points)+' = <b>'+fmt(previous+points)+'</b></span>';
}
