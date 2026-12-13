import { choicePoolVersion } from './expansion-items.mjs';
import { items, cardName } from './catalog.mjs';
import { active, chapterIndex, demand, draw, has, note, person, phase, phaseMs, random, takeTool } from './table.mjs';

export const choiceId = key => 'guild-'+key;
export const choiceEnabled = g => (g.itemPoolVersion ?? 0) === choicePoolVersion;
const onceChapter = new Set(['startThree','skipForSilver','callHand','coverFriend','scoreFloor','silverGuard']);
const perBattle = new Set(['publicBid','lookFirst','cardBid','salvage']);
const canMark = p => !p.expansionMark && !p.scoreLien && !p.wasMarked;
export const mayBeMarked = (g,p) => !choiceEnabled(g) || Boolean(p && canMark(p));
export const hasActiveMark = p => Boolean(p.expansionMark || p.scoreLien && !p.scoreLien.cleared);
export const rankLimit = p => p.expansionMark?.kind==='fourLimit' ? 4 : 5;
export const lockedCard = (p,id) => p?.expansionMark?.kind==='lockCard' && p.expansionMark.card===id;
export const mutedSkill = (p,id) => p.expansionMark?.kind==='muteSkill' && p.expansionMark.skill===id;
export const blocksBlind = (g,p) => p.expansionMark?.kind==='noBlind' && p.expansionMark.batch===g.batch;
export const hasSilverLot = (g,card) => g.silverLots?.includes(card);
const spendable = (g,p,key) => {
  const id = choiceId(key), item=items[id];
  if (!choiceEnabled(g) || !item || (g.scoreOnly ? item.survival : item.scoreOnly)) return false;
  if (item.kind==='tool') return p.tools.includes(id);
  if (!has(p,id)) return false;
  if (onceChapter.has(key)) return p.choiceChapter?.[key] !== chapterIndex(g);
  return !perBattle.has(key) || !p.used[id];
};
function spend(g,p,key) {
  demand(spendable(g,p,key), '这项能力本次不可用');
  const id=choiceId(key);
  if (items[id].kind==='tool') takeTool(p,id);
  else if (onceChapter.has(key)) (p.choiceChapter ??= {})[key]=chapterIndex(g);
  else p.used[id]=1;
}

export function resetExpansion(g) {
  if (!choiceEnabled(g)) return;
  delete g.skillChoice;
  delete g.silverLots;
  g.openDiscards=[];
  for (const p of g.players) {
    delete p.expansionMark;
    delete p.wasMarked;
    delete p.sample;
    delete p.spy;
    delete p.startExtra;
    delete p.startPickOffsetMs;
    delete p.declaredType;
  }
}
export function removeExpiredAuctionEffects(g) {
  if (!choiceEnabled(g)) return;
  delete g.silverLots;
  for (const p of g.players) {
    delete p.spy;
    if (p.expansionMark?.kind==='noBlind' && p.expansionMark.batch<g.batch) delete p.expansionMark;
  }
}
const editableRelics = p => p.relics.filter(id=>{
  const i=items[id];
  return i?.workshop || ['sample','black','red','face','number','toFace','step','pair'].includes(i?.aim) ||
    ['recycle1','recycle2','recycle3','duplicate','makeAce'].includes(id);
});
const privateCards = p => p.hand.filter(card=>!card.disclosed &&
  !p.draftTrace?.some(trace=>trace.cardId===card.id && trace.public));
const otherActive = (g,p) => active(g).filter(seat=>seat.id!==p.id);
const rankText = n => cardName({rank:n,suit:''}).replace('undefined','');
const command = (key,label,fields={}) => ({key,label,...fields});
const offer = (g,p,key,label,fields) => spendable(g,p,key) ? [command(key,label,fields)] : [];
const amount = (n,max) => Number.isSafeInteger(n) && n>=1 && n<=max;

export function choicesFor(g,p) {
  if (!p || !choiceEnabled(g) || g.status!=='playing' || p.out || p.sit===g.battle) return [];
  const window=g.skillChoice;
  if (window) {
    if (!window.order.includes(p.id)) return [];
    if (window.kind==='start') {
      if (p.startExtra) return [command('discardStart','留下另外两张',{cards:p.hand})];
      return offer(g,p,'startThree','再看一张');
    }
    if (window.kind==='declare') return offer(g,p,'callHand','先报牌型',{types:[4,5,6]});
    if (window.kind==='preAuction') {
      const choices=[];
      if (g.market.some(c=>!hasSilverLot(g,c.id))) choices.push(...offer(g,p,'silverLot','禁用金筹',{cards:g.market.filter(c=>!hasSilverLot(g,c.id))}));
      const market=g.market.filter(c=>!hasSilverLot(g,c.id) && !g.pressure?.some(mark=>mark.card===c.id) && !g.players.some(seat=>seat.pending?.card===c.id));
      const trades=p.hand.filter(c=>!lockedCard(p,c.id) && !p.waxed?.includes(c.id) && market.some(m=>m.rank<c.rank));
      if (trades.length) choices.push(...offer(g,p,'tradeDown','拿高换低',{cards:trades,market}));
      if (!p.pending && p.silver+p.bank>0) choices.push(...offer(g,p,'publicBid','公开银标',{market:g.market,max:p.silver+p.bank}));
      return choices;
    }
    if (window.kind==='postAuction') {
      const rivals=otherActive(g,p).filter(canMark);
      const claims=g.award?.lots.filter(claim=>rivals.some(other=>other.id===claim.winner))??[];
      const cards=claims.map(claim=>g.award.market.find(c=>c.id===claim.card)).filter(Boolean);
      return [
        ...(g.batch<=3 && cards.length ? offer(g,p,'lockCard','锁住一张明牌',{cards}) : []),
        ...(g.batch===3 && rivals.length ? offer(g,p,'fourLimit','限制出牌张数',{seats:rivals.map(other=>other.id)}) : []),
      ];
    }
    if (window.kind==='scoreFloor') {
      const hand=g.showdown.find(row=>row.id===p.id);
      const floor=Math.floor(Math.max(...g.showdown.map(row=>row.points))/3);
      return hand?.type<=1 && hand.points<floor ? offer(g,p,'scoreFloor','本手补到 '+floor+' 分',{floor}) : [];
    }
    if (window.kind==='defense') {
      if (window.remaining<=0) return [];
      if (window.target===p.id) return p.silver>=4 ? offer(g,p,'silverGuard','花 4 银挡 1 伤') : [];
      return p.id!==window.attacker && p.hp>1 && !window.covered ? offer(g,p,'coverFriend','替他挡 1 伤，领 5 银') : [];
    }
  }
  if (!['auction','build'].includes(g.phase) || p.pending && g.phase==='auction' || p.choice && g.phase==='build') return [];
  const choices=[];
  if (hasActiveMark(p)) {
    choices.push(...offer(g,p,'releaseMark','解除限制'));
    const mark=p.expansionMark;
    const cost=({muteSkill:3, lockCard:4, fourLimit:5})[mark?.kind];
    if (cost && p.silver>=cost) choices.push(command('payRelease','花 '+cost+' 银解开',{cost}));
  }
  if (g.phase==='auction') {
    if (g.batch<=3) {
      const others=otherActive(g,p);
      const unseen=others.filter(other=>privateCards(other).length);
      if (unseen.length) choices.push(...offer(g,p,'spyCard','偷看一张',{seats:unseen.map(other=>other.id)}));
      if (others.some(canMark)) choices.push(...offer(g,p,'noBlind','点一人，下一批截暗抽',{seal:'pass',seats:others.filter(canMark).map(other=>other.id)}));
      const hasEdits=others.filter(other=>canMark(other) && editableRelics(other).length);
      if (hasEdits.length) choices.push(...offer(g,p,'muteSkill','选对手的改牌技能',{seal:'pass',seats:hasEdits.map(other=>other.id),
        skills:Object.fromEntries(hasEdits.map(other=>[other.id,editableRelics(other)]))}));
      choices.push(...offer(g,p,'skipForSilver','放弃拿牌，领 5 银',{seal:'pass'}));
    }
    if (!p.sample && p.silver>=1 && !blocksBlind(g,p)) choices.push(...offer(g,p,'lookFirst','花 1 银先看暗牌'));
    if (g.market.length && !p.sample && p.hand.length>=2 && p.hand.some(c=>!c.copy && !lockedCard(p,c.id) && !p.waxed?.includes(c.id)))
      choices.push(...offer(g,p,'cardBid','用手牌抵 3 银',{seal:'bid',cards:p.hand.filter(c=>!c.copy && !lockedCard(p,c.id) && !p.waxed?.includes(c.id)),market:g.market}));
  } else {
    const usable=p.hand.filter(c=>!lockedCard(p,c.id) && !p.waxed?.includes(c.id) && c.id!==p.guard);
    const ranks=Array.from({length:12},(_,i)=>i+2).filter(rank=>!p.hand.some(c=>c.rank===rank));
    const available=(g.openDiscards||[]).filter(id=>g.discard.some(c=>c.id===id && !p.hand.some(m=>m.rank===c.rank)));
    if (usable.length>=3 && ranks.length && g.deck.length+g.discard.length)
      choices.push(...offer(g,p,'findRank','弃两张，找一个点数',{cards:usable,ranks}));
    if (p.silver>=4 && usable.length && available.length)
      choices.push(...offer(g,p,'salvage','花 4 银换回漏牌',{cards:usable,market:g.discard.filter(c=>available.includes(c.id))}));
  }
  return choices.filter(choice=>(!p.sample || ['releaseMark','payRelease'].includes(choice.key)) && !mutedSkill(p,choiceId(choice.key)));
}

export function tryExpansionWindow(g,now,kind,details={}) {
  if (!choiceEnabled(g)) return false;
  g.skillChoice={kind,order:active(g).map(p=>p.id),...details};
  g.skillChoice.order=g.skillChoice.order.filter(id=>choicesFor(g,person(g,id)).length);
  if (!g.skillChoice.order.length) {
    delete g.skillChoice;
    return false;
  }
  phase(g,'skillChoice',now);
  return true;
}

function finishMark(p,kind,batch,fields={}) {
  p.expansionMark={kind,batch,...fields};
  p.wasMarked=true;
}
function releaseMark(p) {
  delete p.expansionMark;
  if (p.scoreLien) p.scoreLien.cleared=true;
}
function selectFrom(options,id) {
  const match=options.find(candidate=>candidate.id===id);
  demand(match,'请选择可用的牌');
  return match;
}
function replaceCard(cards,from,to) {
  cards[cards.indexOf(from)]=to;
}
function randomOf(g,list) {
  return list[Math.floor(random(g)*list.length)];
}
export function validateExtraSeal(g,p,m) {
  if (!choiceEnabled(g)) return;
  if (m.kind==='blind') demand(!blocksBlind(g,p),'受到截暗抽，本批只能出价或跳过');
  if (m.kind==='bid' && hasSilverLot(g,m.card)) demand(!m.gold,'这张明牌只能使用银筹');
  if (p.sample) demand(!m.item && m.kind!=='bid','看牌后可再付 2 银拿走，或跳过');
  const item = items[m.item];
  if (item?.expansionChoice) {
    const choice = choicesFor(g,p).find(c=>c.seal===m.kind && choiceId(c.key)===m.item);
    demand(choice,'这项能力不能配合这次出价');
    if (choice.seats) demand(choice.seats.includes(m.target),'请选择可指定的对手');
    if (choice.skills) demand(choice.skills[m.target].includes(m.skill),'请选择对手的改牌技能');
    if (choice.cards) selectFrom(choice.cards,m.offer);
  }
}
export function settleExpansionSeals(g,seats,spendTool) {
  if (!choiceEnabled(g)) return;
  for (const p of seats) {
    const m=p.pending, key=items[m.item]?.key;
    if (key==='noBlind' || key==='muteSkill') {
      const target=person(g,m.target);
      if (!target || !canMark(target)) continue;
      finishMark(target,key,g.batch+1,key==='muteSkill'?{skill:m.skill}:{});
      spendTool(p,m.item);
      note(g,p.name+' 对 '+target.name+' 使用「'+items[m.item].name+'」');
    } else if (key==='skipForSilver') {
      spend(g,p,key);
      p.silver+=5;
      note(g,p.name+' 放弃拿牌，领 5 银');
    } else if (key==='cardBid') {
      spend(g,p,key);
    }
  }
}
export function finishAuctionSample(g,p) {
  if (!p.sample) return false;
  const card=p.sample;
  delete p.sample;
  if (p.pending.kind==='blind') {
    p.hand.push(card);
    return true;
  }
  g.discard.push(card);
  return false;
}

export function handleExpansion(g,p,m,now,seal) {
  const window=g.skillChoice;
  if (m.key==='skip') {
    demand(window?.order.includes(p.id),'当前没有待选的技能');
    if (window.kind==='start' && p.startExtra) {
      const extra=p.hand.find(c=>c.id===p.startExtra);
      g.discard.push(extra);
      p.hand=p.hand.filter(c=>c!==extra);
      delete p.startExtra;
      delete p.startPickOffsetMs;
    }
    window.order=window.order.filter(id=>id!==p.id);
    return;
  }
  const choice=choicesFor(g,p).find(option=>option.key===m.key && !option.seal);
  demand(choice,'这项能力现在不能用');
  const selected=choice.cards && m.card ? selectFrom(choice.cards,m.card) : null;
  if (choice.seats) demand(choice.seats.includes(m.target),'请选择可用的对手');
  switch (m.key) {
    case 'startThree': {
      spend(g,p,m.key);
      const card=draw(g);
      p.hand.push(card);
      p.startExtra=card.id;
      // A relative deadline follows room pauses and survives a reconnect.
      p.startPickOffsetMs=Math.max(0,now+phaseMs.skillChoice-g.deadline);
      return;
    }
    case 'discardStart':
      demand(selected,'请选一张要放下的牌');
      g.discard.push(selected);
      p.hand=p.hand.filter(c=>c!==selected);
      delete p.startExtra;
      delete p.startPickOffsetMs;
      break;
    case 'callHand':
      demand(choice.types.includes(m.rank),'请选择顺子、同花或葫芦');
      spend(g,p,m.key);
      p.declaredType=m.rank;
      note(g,p.name+' · 报 '+({4:'顺子',5:'同花',6:'葫芦'})[m.rank]);
      break;
    case 'silverLot':
      demand(selected,'请选择一张明牌');
      spend(g,p,m.key);
      (g.silverLots ??= []).push(selected.id);
      note(g,p.name+' · '+cardName(selected)+' 只能用银筹');
      break;
    case 'tradeDown': {
      const market=selectFrom(choice.market,m.second);
      demand(selected && selected.rank>market.rank,'请换入点数更低的明牌');
      spend(g,p,m.key);
      selected.disclosed=true;
      market.disclosed=true;
      replaceCard(p.hand,selected,market);
      replaceCard(g.market,market,selected);
      note(g,p.name+' 用 '+cardName(selected)+' 换 '+cardName(market));
      break;
    }
    case 'publicBid':
      demand(amount(m.silver,choice.max),'请输入有效银标');
      seal(g,p,{kind:'bid',card:selectFrom(g.market,m.card).id,silver:m.silver});
      spend(g,p,m.key);
      p.pending.openBid=true;
      note(g,p.name+' 公开封标 · '+cardName(selectFrom(g.market,m.card))+' '+m.silver+' 银');
      break;
    case 'lockCard': {
      demand(selected,'请选择刚拍到的牌');
      const winner=person(g,g.award.lots.find(row=>row.card===selected.id).winner);
      spend(g,p,m.key);
      finishMark(winner,m.key,g.batch,{card:selected.id});
      note(g,p.name+' 锁了 '+winner.name+' 的 '+cardName(selected));
      break;
    }
    case 'fourLimit': {
      spend(g,p,m.key);
      const target=person(g,m.target);
      finishMark(target,m.key,g.batch);
      note(g,target.name+' 本手至多亮四张');
      break;
    }
    case 'spyCard': {
      spend(g,p,m.key);
      const target=person(g,m.target);
      p.spy={target:target.id,card:{...randomOf(g,privateCards(target))}};
      return;
    }
    case 'releaseMark':
      spend(g,p,m.key);
      releaseMark(p);
      return;
    case 'payRelease':
      p.silver-=choice.cost;
      releaseMark(p);
      return;
    case 'lookFirst':
      spend(g,p,m.key);
      p.silver--;
      p.sample=draw(g);
      return;
    case 'salvage': {
      const card=selectFrom(choice.market,m.second);
      demand(selected,'请选择换出的手牌');
      spend(g,p,m.key);
      p.silver-=4;
      replaceCard(p.hand,selected,card);
      g.openDiscards=g.openDiscards.filter(id=>id!==card.id);
      g.discard=g.discard.filter(c=>c!==card);
      g.discard.push(selected);
      return;
    }
    case 'findRank': {
      const second=selectFrom(choice.cards,m.second);
      demand(selected && selected!==second && choice.ranks.includes(m.rank),'请选择两张不同的手牌与要找的点数');
      spend(g,p,m.key);
      const hits=g.deck.filter(c=>c.rank===m.rank);
      const card=hits.length?randomOf(g,hits):draw(g);
      if (hits.length) g.deck.splice(g.deck.indexOf(card),1);
      p.hand=p.hand.filter(c=>c!==selected && c!==second);
      p.hand.push(card);
      g.discard.push(selected,second);
      return;
    }
    case 'scoreFloor': {
      spend(g,p,m.key);
      const row=g.showdown.find(r=>r.id===p.id), delta=choice.floor-row.points;
      p.score+=delta;
      p.best=Math.max(p.best,choice.floor);
      row.points+=delta;
      row.total=p.score;
      row.lines.push(['差牌保底',delta]);
      row.receipt?.extra.push(['差牌保底',delta]);
      row.receipt?.triggers.push(choiceId(m.key));
      g.handPointsTotal+=delta;
      break;
    }
    case 'silverGuard':
      spend(g,p,m.key);
      p.silver-=4;
      window.remaining--;
      window.silverGuard=true;
      break;
    case 'coverFriend':
      spend(g,p,m.key);
      p.hp--;
      p.silver+=5;
      window.remaining--;
      window.covered=p.id;
      note(g,p.name+' 替 '+person(g,window.target).name+' 挡 1 伤，领 5 银');
      break;
    default: demand(false,'未知的扩充动作');
  }
  if (!window) return;
  window.order=window.order.filter(id=>id!==p.id && choicesFor(g,person(g,id)).length);
}

export function settleScoreFloorRanks(g) {
  const rows=g.showdown;
  rows.sort((a,b)=>b.points-a.points || a.rankTie-b.rankTie);
  g.attacker=null;
  for (const [i,row] of rows.entries()) {
    row.rank=i>0 && row.points===rows[i-1].points ? rows[i-1].rank : i+1;
    row.overallRank=1+g.players.filter(other=>other.score>row.total).length;
    row.sharedRank=g.players.some(other=>other.id!==row.id && other.score===row.total);
  }
}

export function expansionView(g,p) {
  if (!choiceEnabled(g)) return {};
  return {
    skillChoice: g.skillChoice ? {kind:g.skillChoice.kind,target:g.skillChoice.target,remaining:g.skillChoice.remaining} : null,
    openBids:openBidView(g),
    silverLots:g.silverLots||[],
    choices:choicesFor(g,p).map(choice=>choice.ranks?{...choice,rankLabels:choice.ranks.map(rankText)}:choice),
  };
}
function openBidView(g) {
  return active(g).filter(p=>p.pending?.openBid).map(p=>({id:p.id,card:p.pending.card,silver:p.pending.silver}));
}

const windowKinds = new Set(['start', 'declare', 'preAuction', 'postAuction', 'scoreFloor', 'defense']);
const markKinds = new Set(['noBlind', 'muteSkill', 'lockCard', 'fourLimit']);
const cardId = id => typeof id==='string' && id.length>0 && id.length<=32;
const savedCard = card => card && cardId(card.id) && ['s','h','c','d'].includes(card.suit) && amount(card.rank,14) && card.rank>=2;
const distinctIds = (ids,max,valid) => Array.isArray(ids) && ids.length<=max && new Set(ids).size===ids.length && ids.every(valid);

export function expansionProblem(g) {
  const x=g.skillChoice;
  if (!choiceEnabled(g)) return Boolean(x || g.phase==='skillChoice' || g.openDiscards || g.silverLots ||
    g.players.some(p=>p.expansionMark || p.choiceChapter || p.declaredType || p.sample || p.spy || p.startPickOffsetMs!==undefined));
  const inGame=id=>g.players.some(p=>p.id===id);
  if (!g.settings.expansion || (g.phase==='skillChoice')!==Boolean(x) ||
      !distinctIds(g.openDiscards,52,cardId) ||
      g.silverLots!=null && !distinctIds(g.silverLots,6,cardId)) return true;
  if (x && (!windowKinds.has(x.kind) || !distinctIds(x.order,6,inGame) || !x.order.length ||
      x.kind==='defense' && (x.target===x.attacker || !inGame(x.target) || !inGame(x.attacker) ||
        !Number.isSafeInteger(x.remaining) || x.remaining<0 ||
        x.covered!=null && (!inGame(x.covered) || [x.target,x.attacker].includes(x.covered)) ||
        x.silverGuard!=null && x.silverGuard!==true))) return true;
  return g.players.some(p=>{
    const mark=p.expansionMark, order=p.pending;
    if (mark && (!markKinds.has(mark.kind) || !amount(mark.batch,4) || p.wasMarked!==true ||
        mark.kind==='muteSkill' && !p.relics.includes(mark.skill) ||
        mark.kind==='lockCard' && !cardId(mark.card) || mark.kind==='fourLimit' && !g.scoreOnly)) return true;
    if (p.declaredType!=null && (!g.scoreOnly || ![4,5,6].includes(p.declaredType))) return true;
    if (p.startExtra!=null && (x?.kind!=='start' || !x.order.includes(p.id) || !p.hand.some(c=>c.id===p.startExtra))) return true;
    if (p.startPickOffsetMs!==undefined && (!p.startExtra || !Number.isSafeInteger(p.startPickOffsetMs) ||
        p.startPickOffsetMs<0 || p.startPickOffsetMs>=phaseMs.skillChoice || !Number.isSafeInteger(g.deadline+p.startPickOffsetMs))) return true;
    if (p.sample && (g.phase!=='auction' || !savedCard(p.sample))) return true;
    if (p.spy && (p.spy.target===p.id || !inGame(p.spy.target) || !savedCard(p.spy.card))) return true;
    if (p.choiceChapter!=null && (typeof p.choiceChapter!=='object' || Array.isArray(p.choiceChapter) ||
        Object.entries(p.choiceChapter).some(([key,n])=>!onceChapter.has(key) || !Number.isSafeInteger(n) || n<0 || n>chapterIndex(g)))) return true;
    if (order?.openBid && (order.kind!=='bid' || order.item || order.gold!==0 || order.silver<1)) return true;
    if (order?.item==='guild-cardBid')
      return order.kind!=='bid' || order.pledged!==3 || !p.hand.some(c=>c.id===order.offer&&!c.copy);
    if (['guild-noBlind','guild-muteSkill'].includes(order?.item))
      return order.kind!=='pass' || order.target===p.id || !inGame(order.target) ||
        (order.item==='guild-muteSkill' && !g.players.find(seat=>seat.id===order.target).relics.includes(order.skill));
    return false;
  });
}
