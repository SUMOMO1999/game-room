import { handTypes, items, rankMark } from './rules/catalog.mjs';
import { choiceId } from './rules/expansion.mjs';
import { button, esc, face, gem } from './widgets.mjs';

const headings = {
  start:'起手', declare:'开拍前报牌型', preAuction:'开拍前', postAuction:'收牌后',
  scoreFloor:'本手结算', defense:'受伤前',
};
const restrictions = {noBlind:'本批不能暗抽', muteSkill:'已封住改牌技能', lockCard:'有一张牌仅能作备牌', fourLimit:'本手最多亮四张'};
const actionLabel = option => option.key==='payRelease' ? option.label :
  option.key==='discardStart' ? '放下这张，留下两张' :
  option.key==='lockCard' ? '锁为备牌' :
  option.key==='scoreFloor' ? option.label :
  option.key==='silverGuard' || option.key==='coverFriend' ? option.label :
  option.key==='cardBid' ? '确认封标' :
  option.key==='publicBid' ? '公开并锁定报价' : '确认' + (items[choiceId(option.key)]?.name || '');

export function expansionOrder(v,d) {
  const draft=d.expansion;
  const option=v.choices?.find(choice=>choice.key===draft?.key);
  if (!option) return null;
  const {card,second,target,rank,skill,silver,gold}=draft;
  const isCardBid=option.key==='cardBid';
  const isPublicBid=option.key==='publicBid';
  if (option.cards && !option.cards.some(c=>c.id===card) ||
      option.seats && !option.seats.includes(target) ||
      option.skills && !option.skills[target]?.includes(skill) ||
      (option.ranks || option.types) && !(option.ranks || option.types).includes(rank) ||
      option.key==='findRank' && (!option.cards.some(c=>c.id===second) || card===second) ||
      option.market && !option.market.some(c=>c.id===second) ||
      option.key==='tradeDown' && option.market.find(c=>c.id===second).rank>=option.cards.find(c=>c.id===card).rank ||
      isPublicBid && !(silver>=1 && silver<=option.max)) return null;
  if (option.seal) return {
    type:'seal',kind:option.seal,item:choiceId(option.key),
    ...(option.seats ? {target} : {}),
    ...(option.skills ? {skill} : {}),
    ...(isCardBid ? {card:second,offer:card,silver:silver||0,gold:gold||0} : {}),
  };
  return {
    type:'choiceSkill',key:option.key,
    ...(isPublicBid ? {card:second,silver} : card ? {card} : {}),
    ...(second && !isPublicBid ? {second} : {}),
    ...(target ? {target} : {}),
    ...(rank ? {rank} : {}),
  };
}

export function expansionStatus(v) {
  const own=v.own;
  const mark=own?.expansionMark;
  if (!mark || mark.kind==='noBlind' && mark.batch!==v.batch) return '';
  return mark.kind==='muteSkill' ? '本战封住「'+(items[mark.skill]?.name || '改牌技能')+'」' : restrictions[mark.kind];
}

export function expansionPanel(v,d) {
  const choices=v.choices || [];
  const current=choices.find(option=>option.key===d.expansion?.key) || choices.find(c=>c.key==='discardStart');
  const who=id=>v.players.find(seat=>seat.id===id)?.name || '牌友';
  const section=(title,entries)=>entries ? '<div class="choiceGroup"><span>'+esc(title)+'</span><div>'+entries+'</div></div>' : '';
  const cardButtons=(entries,action,selected,label)=>{
    return entries.map(c=>face(c,{action,sel:c.id===selected,label})).join('');
  };
  const active=v.actors.includes(v.self);
  const pending=v.skillChoice?.kind==='defense'?'<p>'+esc(who(v.skillChoice.target))+' 即将受 '+v.skillChoice.remaining+' 伤</p>':'';
  const overview=v.skillChoice?.kind==='preAuction' ? section('本批明牌',v.market.map(c=>
    face(c,{badge:v.silverLots.includes(c.id)?'仅银筹':v.openBids.some(bid=>bid.card===c.id)?'已亮价':'',label:'明牌'})).join('')):'';

  if (!current) {
    if (!v.skillChoice) return '';
    const title=headings[v.skillChoice.kind];
    return '<div class="central choicePanel"><h2>'+title+'</h2>'+pending+overview+
      (active && choices.length ? '<div class="choiceOptions">'+choices.map(option=>{
        const item=items[choiceId(option.key)];
        return '<button type="button" data-act="expandOpen" data-val="'+esc(option.key)+'">'+
          (item?gem(item.id):'')+'<b>'+esc(item?.name || option.label)+'</b></button>';
      }).join('')+'</div>' : '<p>等牌友选择</p>')+
      (active ? '<div class="panelButtons">'+button('跳过','expandSkip')+'</div>' : '')+'</div>';
  }
  const draft=d.expansion?.key===current.key ? d.expansion : {};
  const item=items[choiceId(current.key)];
  const {card,second,target,rank,skill}=draft;
  const prior=current.key==='findRank' ? current.cards?.filter(c=>c.id!==card) :
    current.key==='tradeDown' && card ? current.market?.filter(c=>c.rank<current.cards.find(item=>item.id===card)?.rank) : current.market;
  const price = (current.key==='cardBid' || current.key==='publicBid') ?
    section('报价', ['silver', ...(current.key==='cardBid' && v.own.gold>0 && !v.silverLots.includes(second) ? ['gold'] : [])].map(key=> {
      const max=key==='silver' ? v.own.silver+v.own.bank : v.own.gold;
      const n=draft[key]||0;
      const label=key==='silver'?'银':'金';
      return '<span class="choicePrice">'+button('−','expandPrice',key+'-', '',n<=0)+
        '<b>'+n+' '+label+'</b>'+button('+','expandPrice',key+'+','',n>=max)+'</span>';
    }).join('')) : '';
  const cardsLabel = current.key==='discardStart' || current.key==='findRank' ? '放下' :
    current.key==='silverLot' || current.key==='lockCard' ? '选明牌' : '换出';
  return '<div class="central choicePanel"><h2>'+esc(item?.name || current.label)+'</h2>'+
    pending+(item ? '<p>'+esc(item.short)+'</p>' : '')+'<div class="choiceContents">'+
    section(cardsLabel,current.cards && cardButtons(current.cards,'expandCard',card,cardsLabel))+
    section(current.key==='findRank'?'再放下一张':current.key==='tradeDown'||current.key==='salvage'?'换入':'选明牌',
      prior && (current.key==='findRank'||current.key==='tradeDown' ? card : true) && cardButtons(prior,'expandSecond',second,'第二步'))+
    section('选对手',current.seats?.map(id=>button(who(id),'expandTarget',id,id===target?'gold':'')).join(''))+
    section('选技能',current.skills?.[target]?.map(id=>button(items[id].name,'expandSkill',id,id===skill?'gold':'')).join(''))+
    section(current.types?'报牌型':'找点数',(current.types || current.ranks)?.map(n=>
      button(current.types?handTypes[n]:rankMark(n),'expandRank',n,n===rank?'gold':'')).join(''))+price+'</div>'+
    '<div class="panelButtons">'+
    (current.key==='discardStart' ? button('留下最初两张','expandSkip') : button('返回','expandCancel'))+
    button(actionLabel(current),'expandConfirm','','gold',!expansionOrder(v,d))+'</div></div>';
}

export function privateAuctionPanel(v) {
  const own=v.own;
  if (!own?.sample && !own?.spy) return '';
  const spy=v.players.find(seat=>seat.id===own.spy?.target);
  const title=own.sample ? '暗牌 · 只有你能看见' : '偷看 · '+(spy?.name || '牌友');
  return '<div class="central choicePanel privateLook"><h2>'+esc(title)+'</h2>'+
    '<div class="choiceGroup"><div>'+face(own.sample || own.spy.card,{label:title})+'</div></div>'+
    (own.sample ? '<div class="panelButtons">'+button('跳过本批','pass')+
      button('再付 2 银拿走','blind','','gold',own.silver<2)+'</div>' : button('收起','expandDismiss','spy'))+
    '</div>';
}
