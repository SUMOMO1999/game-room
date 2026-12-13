import {
  active,
  shuffle,
  phase,
  draw,
  has,
  person,
  takeTool,
  random,
  demand,
  note,
} from './table.mjs';
import { cardName, items } from './catalog.mjs';
import { auctionToolAllowed, auctionToolPrize } from './build-items.mjs';
import { marketAllowed,edgePriority,effectiveQuote,compareBids } from './market-skills.mjs';
import { matchesOrder, orderPriority, preferredStock, chooseStock } from './open-market.mjs';
import { handcraftPoolVersion, openPoolVersion } from './handcraft.mjs';
import { nextPressure, meetsToll, rivalMark, challenges } from './auction-pressure.mjs';
import { remaining as usesLeft } from './effects.mjs';
import { trickTarget, settleTricks } from './auction-tricks.mjs';
import { choiceEnabled, removeExpiredAuctionEffects, validateExtraSeal, mayBeMarked, lockedCard, settleExpansionSeals, finishAuctionSample } from './expansion.mjs';
const actionKey = p=>items[p.pending?.item]?.key;
export function openAuction(g, now) {
  g.batch++;
  removeExpiredAuctionEffects(g);
  g.market = active(g).map(() => draw(g));
  if (g.itemPoolVersion >= handcraftPoolVersion) {
    const marks = nextPressure(g.market, g.batch > 1 ? g.award?.entries : null);
    if (marks.length) g.pressure = marks;
    else delete g.pressure;
  }
  g.award = null;
  for (const p of active(g)) {
    p.pending = null;
    p.two = null;
    p.autoPass = false;
  }
  phase(g, 'auction', now);
}
export function seal(g, p, m) {
  demand(!p.pending, '已经封标');
  const kind = m.kind;
  demand(['bid', 'pass', 'blind'].includes(kind), '请选择拿牌方式');
  const silver = m.silver ?? 0,
    gold = m.gold ?? 0;
  demand(
    [silver, gold].every((n) => Number.isSafeInteger(n) && n >= 0),
    '筹码数无效',
  );
  demand(kind === 'bid' || silver + gold === 0, '过牌或盲抽不能附带出价');
  validateExtraSeal(g,p,m);
  if (kind === 'bid') {
    demand(
      g.market.some((c) => c.id === m.card),
      '请选择一张明牌',
    );
    demand(
      silver + gold + (m.item==='guild-cardBid' ? 3 : 0) > 0 && silver <= p.silver+p.bank && gold <= p.gold,
      '筹码不足或出价为零',
    );
    demand(meetsToll(g.pressure,m.card,p.id,silver+(m.item==='guild-cardBid'?3:0),gold), '这张明牌有门槛，至少出 3 银或 1 金');
  }
  if (kind === 'blind') demand(p.silver >= 2, '盲抽需要 2 银');
  if (m.item) {
    demand(Object.hasOwn(items,m.item) && usesLeft(p,m.item)>0, '这项能力目前不可用');
    const item=items[m.item];
    if (item.shop) {
      demand(g.itemPoolVersion >= openPoolVersion, '这桌未启用此技能');
      if (item.shop.channel === 'rebate') demand(silver > 0 && matchesOrder(item,g.market.find(c=>c.id===m.card),p.hand), '请给符合条件的明牌出银标');
    }
    if (item.trick) {
      demand(g.itemPoolVersion >= handcraftPoolVersion && g.settings.expansion && kind === 'pass', '桌边花招未启用或阶段不符');
      const target = active(g).find(seat => seat.id === m.target);
      demand((item.key!=='scoreLien' || mayBeMarked(g,target)) && trickTarget(item.key,p,target,!!g.scoreOnly,g.batch), '这位对手目前不能作为目标');
      if (item.key === 'blindSwap') {
        demand(p.hand.some(c=>c.id===m.offer && !lockedCard(p,c.id)), '请选择自己要换出的一张手牌');
        demand(m.back == null || Number.isInteger(m.back) && m.back >= 0 && m.back < target.hand.length, '请选择对手的一张牌背');
      }
    }
    if (item.pressure) demand(g.itemPoolVersion >= handcraftPoolVersion && g.settings.expansion && g.batch < 4, '干扰需要下一批明牌才能生效');
    const allowed =
      (item.marketAction && g.itemPoolVersion>=6 && item.marketAction===kind &&
        marketAllowed(item.key,kind,p,g.market,m)) ||
      (m.item === 'tail' && kind === 'bid' && gold === 0) ||
      (m.item === 'insure' && kind === 'bid' && gold > 0) ||
      (m.item === 'reserve' && kind === 'pass' && g.market.some((c) => c.id === m.card)) ||
      (m.item === 'peek' && kind === 'blind') || auctionToolAllowed(items[m.item],kind,g.batch,silver,gold);
    demand(allowed || item.expansionChoice && choiceEnabled(g), '道具与拿牌方式不符');
  }
  if (m.fallback!=null) demand(m.item==='guild-backupBid' && m.fallback!==m.card &&
    g.market.some(c=>c.id===m.fallback),'备选要选另一张明牌');
  demand(m.target == null || items[m.item]?.trick || choiceEnabled(g) && ['guild-noBlind','guild-muteSkill'].includes(m.item), '当前行动不能指定对手');
  demand((m.offer == null && m.back == null) || m.item === 'guild-blindSwap' || choiceEnabled(g) && m.item==='guild-cardBid', '当前行动不能交换手牌');
  demand(m.skill == null || choiceEnabled(g) && m.item==='guild-muteSkill', '当前行动不能禁用技能');
  p.pending = {
    ...(items[m.item]?.trick ? {target:m.target} : {}),
    ...(m.item === 'guild-blindSwap' ? {offer:m.offer, back:m.back ?? 0} : {}),
    ...(m.item==='guild-cardBid' ? {offer:m.offer,pledged:3} : {}),
    ...(['guild-noBlind','guild-muteSkill'].includes(m.item) ? {target:m.target,...(m.skill?{skill:m.skill}:{})} : {}),
    ...(m.fallback ? {fallback:m.fallback}:{}),
    kind,
    card: kind === 'bid' || ['reserve','guild-suitFan'].includes(m.item) ? m.card : null,
    silver,
    gold,
    item: m.item || null,
  };
  g.ready.push(p.id);
}
function highest(g, ranked, rolls) {
  let tied = ranked;
  const sides = g.scoringVersion >= 2 ? 20 : 6;
  while (tied.length > 1) {
    const roll=()=>1+Math.floor(random(g)*sides);
    const dice = tied.map(p=>{
      const first=roll();
      if (actionKey(p)!=='luckyDie') return {id:p.id,die:first};
      const other=roll();
      return {id:p.id,die:Math.max(first,other),dice:[first,other]};
    });
    rolls.push(dice);
    const high = Math.max(...dice.map((d) => d.die));
    tied = tied.filter((p, i) => dice[i].die === high);
  }
  return tied[0];
}
export function resolveAuction(g, now) {
  const ps = active(g),
    remaining = [...g.market],
    held = new Map(),
    won = new Set(),
    lots = [],
    rewards = [];
  const entries = ps.map(p => {
    const {offer, back, ...publicOrder} = p.pending;
    return {id:p.id,...publicOrder};
  });
  const spent = settleTricks(g,ps,shuffle,random,rewards);
  settleExpansionSeals(g,ps,takeTool);
  for (const p of ps) {
    const m = p.pending;
    if (m.item && !items[m.item].expansionChoice) {
      if (items[m.item].kind==='relic') p.used[m.item]=1;
      else if (!items[m.item].trick || spent.has(p.id)) takeTool(p,m.item);
      if (items[m.item].pressure) rewards.push({id:p.id,text:items[m.item].name+' · 下一批生效'});
    }
    if (m.kind === 'bid') {
      p.gold -= m.gold;
      const bankSpent = Math.min(p.bank, m.silver);
      p.bank -= bankSpent;
      p.silver -= m.silver - bankSpent;
    }
    if (m.kind === 'blind') p.silver -= 2;
    p.silver += p.bank;
    p.bank = 0;
  }
  for (const c of g.market) {
    const bids = ps
      .filter((p) => p.pending.kind === 'bid' && p.pending.card === c.id)
      .sort((a, b) => compareBids(b.pending,a.pending));
    if (!bids.length) continue;
    const first = effectiveQuote(bids[0].pending),
      leaders = bids.filter(p=>compareBids(p.pending,first)===0),
      challengers = bids.filter(p=>challenges(g.pressure,c.id,p,first)),
      tied = [...leaders, ...challengers],
      rolls = [];
    const opened=tied.filter(p=>p.pending.openBid && compareBids(p.pending,first)===0);
    const winner=highest(g,opened.length?[...opened,...challengers]:tied,rolls);
    if (winner.pending.pledged) {
      const i=winner.hand.findIndex(card=>card.id===winner.pending.offer);
      demand(i>=0,'抵作银筹的手牌已失效');
      g.discard.push(winner.hand.splice(i,1)[0]);
    }
    held.set(winner.id, c);
    won.add(winner.id);
    remaining.splice(remaining.indexOf(c), 1);
    if (bids.length > 1) winner.flags.bid = true;
    if (rolls.length) winner.flags.tiebreak = true;
    if (
      first.gold === 0 &&
      first.silver === 1 &&
      bids.length === 1 &&
      has(winner, 'ledger') &&
      !winner.used.ledger
    ) {
      winner.ledger = true;
      winner.used.ledger = 1;
      rewards.push({ id: winner.id, text: '偏门账本 · 私人选物' });
    }
    for (const p of bids.filter((x) => x !== winner)) {
      if (
        p.pending.item === 'tail' &&
        tied.length === 1 &&
        first.gold === 0 &&
        p.pending.silver + 1 === first.silver
      ) {
        const value = Math.min(2, p.pending.silver);
        p.silver += value;
        rewards.push({ id: p.id, text: '尾标券 +' + value + ' 银' });
      }
      if (p.pending.item === 'insure') {
        p.silver += 3;
        rewards.push({ id: p.id, text: '赌注保险 +3 银' });
      }
    }
    lots.push({ card: c.id, winner: winner.id, rolls, ...(challengers.length ? { challenge: challengers.map(p=>p.id) } : {}) });
  }
  // Resolve competing reservations without exposing any sealed intent before every seat has acted.
  for (const p of shuffle(
    g,
    ps.filter((p) => p.pending.item === 'reserve'),
  )) {
    const i = remaining.findIndex((c) => c.id === p.pending.card);
    if (i >= 0) {
      const c = remaining.splice(i, 1)[0];
      held.set(p.id, c);
      p.reserved.push(c.id);
      rewards.push({ id: p.id, text: '留座成功' });
    }
  }
  for (const p of shuffle(g,ps.filter(p=>p.pending.fallback && !held.has(p.id)))) {
    const i=remaining.findIndex(c=>c.id===p.pending.fallback);
    if(i>=0) {held.set(p.id,remaining.splice(i,1)[0]);rewards.push({id:p.id,text:'备选标 · 得到备选牌'});}
  }
  for (const p of shuffle(g,ps.filter(p=>actionKey(p)==='edgePick'))) {
    const priority=c=>edgePriority(c,p.hand);
    const first=[...remaining].sort((a,b)=>priority(b)-priority(a))[0];
    if (first && priority(first)>0) {
      held.set(p.id,first);remaining.splice(remaining.indexOf(first),1);
      rewards.push({id:p.id,text:items[p.pending.item].name+' · 优先取牌'});
    }
  }
  // Existing reservations keep priority. Competing pickup orders are dealt in a seeded random order.
  const orders=ps.filter(p=>{
    const shop=items[p.pending.item]?.shop;
    return shop && (shop.channel==='stall' || shop.channel==='cover' && !won.has(p.id));
  });
  if (orders.length) for (const p of shuffle(g,orders)) {
    const item=items[p.pending.item];
    const index=remaining.indexOf(preferredStock(item,remaining,p.hand));
    if (index<0) continue;
    held.set(p.id,remaining.splice(index,1)[0]);
    rewards.push({id:p.id,text:item.name+' · 拿到剩牌'});
  }
  const drawsPrivately=p=>p.pending.kind==='blind' || actionKey(p)==='tailDraw' && !won.has(p.id);
  const randomLeft = shuffle(g, remaining);
  const skipsCard = p=>p.pending.item==='guild-skipForSilver';
  for (const p of shuffle(
    g,
    ps.filter((p) => !skipsCard(p) && !drawsPrivately(p) && !held.has(p.id)),
  ))
    held.set(p.id, randomLeft.pop());
  g.discard.push(...randomLeft);
  if (choiceEnabled(g)) g.openDiscards=[...new Set([...g.openDiscards,...randomLeft.map(card=>card.id)])];
  for (const p of ps) {
    const m = p.pending;
    const key=actionKey(p);
    const item=items[m.item];
    const usedSample=finishAuctionSample(g,p);
    if (skipsCard(p) || usedSample) continue;
    if (won.has(p.id) && item?.shop?.channel==='rebate' && matchesOrder(item,held.get(p.id),p.hand)) {
      const refund=Math.min(2*orderPriority(item,held.get(p.id),p.hand),m.silver);
      p.silver+=refund;
      rewards.push({id:p.id,text:item.name+' +'+refund+' 银'});
    }
    if (drawsPrivately(p) && (m.item==='peek' || ['suitFan','tailDraw'].includes(key) || item?.shop)) {
      const options=[draw(g)];
      const needed=ps.slice(ps.indexOf(p)+1).filter(drawsPrivately).length;
      const limit=item?.shop?.channel==='scout'?4:key==='suitFan' || item?.shop?3:2;
      while (options.length<limit && g.deck.length+g.discard.filter(c=>!c.copy).length>needed) options.push(draw(g));
      if (item?.shop) {
        const stock=chooseStock(item,options,p.hand);
        if (stock.length===2) p.two=stock;
        else p.hand.push(stock[0]);
        g.discard.push(...options.filter(c=>!stock.includes(c)));
        rewards.push({id:p.id,text:item.name+' · 已抽牌'});
      } else if ((m.item==='peek' || key==='tailDraw') && options.length>1) p.two=options;
      else {
        const sample=g.market.find(c=>c.id===m.card);
        const chosen=options.find(card=>key==='suitFan' && card.suit===sample?.suit) || options[0];
        p.hand.push(chosen);g.discard.push(...options.filter(c=>c!==chosen));
      }
      continue;
    }
    const publicCard = held.get(p.id);
    const c = publicCard || draw(g);
    if (choiceEnabled(g) && publicCard) c.disclosed=true;
    p.hand.push(c);
    if (publicCard && rivalMark(g.pressure,'wax',c.id,p.id)) {
      (p.waxed ??= []).push(c.id);
      rewards.push({ id:p.id, text:cardName(c)+' 封蜡，本战组牌技能不能选它' });
    }
    if (
      m.kind === 'pass' &&
      !p.autoPass &&
      has(p, 'escrow') &&
      !p.used.escrow &&
      p.silver >= 2 &&
      g.batch < 4
    ) {
      p.bank = 2;
      p.silver -= 2;
      p.used.escrow = 1;
      rewards.push({ id: p.id, text: '压住 2 银供下批使用' });
    }
  }
  const hidden=new Set(ps.filter(drawsPrivately).map(p=>p.id));
  const received = ps.map((p) => ({
    id: p.id,
    card: hidden.has(p.id) ? null : held.get(p.id)?.id,
    blind: hidden.has(p.id),
  }));
  for (const p of ps) {
    if (!p.draftTrace) continue;
    const m=p.pending, lot=lots.find(row=>row.winner===p.id);
    const won=m.kind==='bid' && Boolean(lot);
    const card=won ? g.market.find(c=>c.id===lot.card) : null;
    const contenders=m.kind==='bid' ? entries.filter(entry=>entry.kind==='bid'&&entry.card===m.card).length : 0;
    const item=items[m.item];
    if (item?.auction) {
      const prize=auctionToolPrize(item.auction,won,contenders,m.kind==='bid' ? card : p.hand.at(-1));
      if (prize) {
        p.silver += prize;
        rewards.push({id:p.id,text:item.name+' +'+prize+' 银'});
      }
    }
    p.draftTrace.push({kind:m.kind,won,
      ...(g.itemPoolVersion>=6 ? {cardId:p.two?null:(hidden.has(p.id)?p.hand.at(-1)?.id:held.get(p.id)?.id),
        public:!hidden.has(p.id)} : {}),
      contenders,
      silver:m.kind==='blind'?2:m.silver,gold:m.gold,rank:card?.rank??null,suit:card?.suit??null});
  }
  g.award = { batch: g.batch, entries, lots, rewards, received, market: [...g.market], ...(g.pressure ? {pressure:g.pressure} : {}) };
  g.lastAward = g.award;
  for (const x of lots) {
    const c = g.market.find((c) => c.id === x.card);
    note(
      g,
      person(g, x.winner).name +
        ' 竞得 ' +
        cardName(c) +
        (x.rolls.length
          ? ' · 掷骰 ' +
            x.rolls
              .at(-1)
              .map((d) => d.die)
              .join('/')
          : ''),
    );
  }
  for (const e of rewards) note(g, person(g, e.id).name + ' · ' + e.text);
  for (const p of ps) p.pending = null;
  phase(g, ps.some((p) => p.two) ? 'peek' : 'award', now);
}
export function pickPeek(g, p, m, now) {
  demand(
    p.two?.some((c) => c.id === m.card),
    '请选择这次摸到的一张牌',
  );
  const c = p.two.find((c) => c.id === m.card);
  p.hand.push(c);
  g.discard.push(...p.two.filter((x) => x !== c));
  p.two = null;
  if(g.itemPoolVersion>=6 && p.draftTrace?.length) p.draftTrace.at(-1).cardId=c.id;
  g.ready.push(p.id);
  if (!active(g).some((p) => p.two)) phase(g, 'award', now);
}
