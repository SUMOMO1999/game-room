import { blocksBlind, lockedCard, mutedSkill } from './expansion.mjs';
import { matchesOrder } from './open-market.mjs';
import { canMatchNeighbor, familyOf, helpsFormHand, routePoolVersion } from './route-items.mjs';
import { items } from './catalog.mjs';
import { bestSelection } from './poker.mjs';
import { usesHandcraft } from './handcraft.mjs';
import { possibleEdits, editedHand } from './workshop.mjs';
import { canPayTactic } from './survival-skills.mjs';
import { meetsToll } from './auction-pressure.mjs';
import { trickTarget } from './auction-tricks.mjs';
import { marketAllowed } from './market-skills.mjs';
import { canCarry,remaining } from './effects.mjs';
import { battleRelics } from './table.mjs';
import { planRewards } from './build-rewards.mjs';

// The opponent receives exactly the public table and its own seat's private view.
function variation(v, salt = '') {
  let h = 2166136261;
  for (const ch of [v.matchId, v.epoch, v.self, salt].join('/')) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
function potential(hand, p, card) {
  const trial = [...hand, card];
  const seat = usesHandcraft(p.scoringVersion) ? { ...p, hand: trial } : null;
  const e = bestSelection(trial, p.relics, false, null, p.scoringVersion || 1, false, seat).points;
  const near = hand.filter((c) => Math.abs(c.rank - card.rank) <= 2 && c.rank !== card.rank).length;
  const suited = hand.filter((c) => c.suit === card.suit).length;
  return e + near * 6 + suited * suited * 3 + card.rank * 0.9;
}
function forBuild(v, p) {
  const choices = [];
  const active = battleRelics(p);
  let bestBefore;
  const score = (hand, effects) =>
    bestSelection(hand, effects, p.vow, p.guard, v.scoringVersion || 1,v.scoreOnly,{...p,hand});
  const current = () => (bestBefore ??= score(p.hand, active));
  const cards = p.hand,
    targets = p.waxed?.length ? cards.filter(c=>!p.waxed.includes(c.id) && !lockedCard(p,c.id)) : cards.filter(c=>!lockedCard(p,c.id)),
    low = [...targets].sort((a, b) => a.rank - b.rank)[0],
    fav = [...targets].sort((a, b) => b.rank - a.rank)[0];
  for (const itemId of new Set([...p.relics, ...p.tools])) {
    if (remaining(p, itemId) <= 0 || mutedSkill(p,itemId)) continue;
    const item = items[itemId],
      id = item.effect || itemId;
    const aim = (card, extra = {}) =>
      choices.push({ type: 'effect', item: itemId, card: card?.id, ...extra });
    if (item.workshop) {
      let best=current().points, move=null;
      for (const a of targets) for(const b of (item.workshop.count===1?[null]:targets)) {
        const patches=possibleEdits(item,cards,a,b);
        if(!Array.isArray(patches)) continue;
        const changed=editedHand(item,cards,a,b,patches,'preview-copy');
        const value=score(changed,active).points;
        if(value>best) {best=value;move={type:'effect',item:itemId,card:a.id,...(b?{second:b.id}:{})};}
      }
      if(move) choices.push(move);
      continue;
    }
    if (item.carry && p.carryAllowed) {
      const keep=targets.filter(c=>canCarry(c) && !current().ids.includes(c.id)).sort((a,b)=>b.rank-a.rank)[0];
      if(keep) aim(keep);
    }
    if(item.tactic==='active' && canPayTactic(item.key,p)) aim();
    if (item.duration === 'battle') {
      if(item.tactic && !v.scoreOnly) {
        aim();
        continue;
      }
      if (item.build?.timing==='receipt') {
        const planned=current(), selected=new Set(planned.ids);
        const main=cards.filter(card=>selected.has(card.id)), backup=cards.filter(card=>!selected.has(card.id));
        if(planRewards(p,[...active,id],planned,main,backup).some(award=>award.id===id)) aim();
      } else if ((id === 'life' || id === 'barrier') && p.hp <= 2) aim();
      else if (['fist', 'pick', 'glass'].includes(id)) {
        if (current().type >= 3 && (id !== 'glass' || p.hp > 1)) aim();
      } else if (score(cards, [...active, id]).points > current().points) aim();
      continue;
    }
    if (id === 'heal' && p.hp < p.maxHp) aim();
    if (id === 'adrenaline') aim();
    if (id === 'clone') {
      const other =
        ['once-makeAce', 'heal', 'needle', 'ruler', 'peek', 'insure', 'mask', 'echo'].find((x) =>
          p.tools.includes(x),
        ) || p.tools.find((x) => x !== 'clone');
      if (other) aim(null, { other });
    }
    if (
      id.startsWith('recycle') &&
      p.replacementsAvailable !== false &&
      (!p.used.recycle || p.hand.length < 8)
    ) {
      const planned = current(),
        unhelpful = targets
          .filter((c) => !planned.counted.includes(c.id) && c.id !== p.guard)
          .sort((a, b) => a.rank - b.rank);
      if (planned.type < 4 && unhelpful.length) aim(unhelpful[0]);
    }
    if (id === 'duplicate' && fav && p.hand.length < 12) {
      let target = fav;
      if (v.itemPoolVersion >= routePoolVersion) {
        let highest = -1;
        for (const card of [fav, ...targets.filter(c => c !== fav)]) {
          const possible = score([...cards, {...card, id:'preview-copy', copy:true}], active).points;
          if (possible > highest) { highest = possible; target = card; }
        }
      }
      aim(target);
    }
    if (id === 'makeAce' && low && (v.scoringVersion >= 2 ? p.hand.length < 12 : low.rank !== 14))
      aim(low);
    if (id === 'lastStand' && p.hp === 1 && !p.guard) aim();
    if (id === 'echo' && !p.echo) aim();
    if (id === 'guardPin' && !p.vow && !p.guard) {
      const chosen = current().ids;
      const left = targets.find((c) => c.rank >= 8 && !chosen.includes(c.id));
      if (left) aim(left);
    }
    if (
      [
        'morph',
        'walker',
        'hunter',
        'mask',
        'tweak',
        'route-sets-match',
        'chameleon',
        'red',
        'black',
        'shifter',
        'needle',
        'ruler',
      ].includes(id)
    ) {
      const base = current().points;
      let bestMove = null,
        points = base;
      for (const a of targets) {
        let options = [];
        if (['morph', 'mask', 'walker', 'hunter', 'tweak'].includes(id)) {
          if (id === 'tweak') options = [a.rank - 1, a.rank + 1].filter((n) => n >= 2 && n <= 14);
          else if (
            (id === 'walker' && a.rank <= 10) ||
            (['morph', 'mask'].includes(id) && [11, 12, 13].includes(a.rank))
          )
            options = [11, 12, 13].filter((n) => n !== a.rank);
          else if (id === 'hunter' && [11, 12, 13].includes(a.rank))
            options = [2, 3, 4, 5, 6, 7, 8, 9, 10];
          options = options.map((rank) => ({ rank }));
        } else if (id === 'route-sets-match') {
          options = targets.filter(other => canMatchNeighbor(a, other))
            .map(other => ({ second: other.id }));
        } else if (['red', 'black', 'shifter'].includes(id))
          options = (
            id === 'shifter' ? ['s', 'h', 'c', 'd'] : id === 'red' ? ['h', 'd'] : ['s', 'c']
          )
            .filter((s) => s !== a.suit)
            .map((suit) => ({ suit }));
        else
          options = targets
            .filter(
              (b) =>
                b.id !== a.id &&
                (id === 'chameleon'
                  ? b.suit !== a.suit
                  : id === 'needle'
                    ? b.rank === a.rank && a.rank > 2 && a.rank < 14
                    : Math.abs(a.rank - b.rank) === 1 && a.suit !== b.suit),
            )
            .map((b) => ({ second: b.id }));
        for (const edit of options) {
          const other = cards.find((c) => c.id === edit.second);
          const nextRank = id === 'route-sets-match' ? other.rank : id === 'needle' ? a.rank + 1 : a.rank;
          const changed = cards.map((c) =>
            c === a
              ? {
                  ...c,
                  rank: edit.rank ?? nextRank,
                  suit: edit.suit ?? (id === 'ruler' || id === 'chameleon' ? other.suit : a.suit),
                }
              : c === other && id === 'needle'
                ? { ...c, rank: c.rank - 1 }
                : c === other && id === 'ruler'
                  ? { ...c, suit: a.suit }
                  : c,
          );
          const n = score(changed, active).points;
          if (n > points) {
            points = n;
            bestMove = { type: 'effect', item: itemId, card: a.id, ...edit };
          }
        }
      }
      if (bestMove) choices.push(bestMove);
    }
  }
  return choices[0] || { type: 'submit', ids: current().ids };
}
function chooseExpansion(v,rand) {
  const p=v.own, opts=v.choices || [];
  const get=key=>opts.find(option=>option.key===key);
  const move=(key,values={})=>({type:'choiceSkill',key,...values});
  const low=cards=>[...cards].sort((a,b)=>a.rank-b.rank)[0];
  const focus=[...v.players].sort((a,b)=>b.score-a.score);
  const target=option=>focus.find(seat=>option.seats.includes(seat.id))?.id;
  if (v.phase==='skillChoice') {
    if (get('startThree')) return move('startThree');
    if (get('discardStart')) {
      const dropped=[...p.hand].sort((a,b)=>{
        const fit=c=>p.hand.filter(other=>other!==c).reduce((sum,other)=>
          sum+Number(c.rank===other.rank)*32+Number(c.suit===other.suit)*13+Number(Math.abs(c.rank-other.rank)<=3)*6,c.rank);
        return fit(a)-fit(b);
      })[0];
      return move('discardStart',{card:dropped.id});
    }
    if (get('callHand')) {
      const [a,b]=p.hand;
      return move('callHand',{rank:a.rank===b.rank?6:a.suit===b.suit?5:4});
    }
    if (get('scoreFloor')) return move('scoreFloor');
    if (get('silverGuard')) return move('silverGuard');
    if (get('coverFriend') && p.hp>=4 && rand<.5) return move('coverFriend');
    if (get('silverLot') && rand<.35) return move('silverLot',{card:[...get('silverLot').cards].at(-1).id});
    const trade=get('tradeDown');
    if (trade) {
      for (const out of trade.cards) {
        const keep=p.hand.filter(c=>c.id!==out.id);
        const better=trade.market.find(c=>c.rank<out.rank && potential(keep,p,c)>potential(keep,p,out)+15);
        if (better) return move('tradeDown',{card:out.id,second:better.id});
      }
    }
    const bid=get('publicBid');
    if (bid && rand<.55) {
      const silver=Math.min(bid.max,6);
      const good=bid.market.filter(c=>meetsToll(v.pressure,c.id,v.self,silver,0))
        .sort((a,b)=>potential(p.hand,p,b)-potential(p.hand,p,a))[0];
      if (good) return move('publicBid',{card:good.id,silver});
    }
    const lock=get('lockCard');
    if (lock && rand<.45) return move('lockCard',{card:lock.cards.at(-1).id});
    const limit=get('fourLimit');
    if (limit && rand<.48) return move('fourLimit',{target:target(limit)});
    return move('skip');
  }
  if (v.phase==='auction') {
    if (p.sample) return {type:'seal',kind:p.silver>=2 && potential(p.hand,p,p.sample)>p.sample.rank+35?'blind':'pass'};
    if (get('releaseMark')) return move('releaseMark');
    if (get('lookFirst') && v.batch>=2 && rand<.48) return move('lookFirst');
    const mute=get('muteSkill');
    if (mute && rand<.31) {
      const id=target(mute);
      return {type:'seal',kind:'pass',item:'guild-muteSkill',target:id,skill:mute.skills[id][0]};
    }
    const blind=get('noBlind');
    if (blind && rand<.44) return {type:'seal',kind:'pass',item:'guild-noBlind',target:target(blind)};
    if (get('skipForSilver') && v.batch===2 && rand<.56) return {type:'seal',kind:'pass',item:'guild-skipForSilver'};
    const pledge=get('cardBid');
    if (pledge && rand<.45) {
      const out=low(pledge.cards), keep=p.hand.filter(c=>c.id!==out.id);
      const want=pledge.market.find(c=>potential(keep,p,c)>potential(keep,p,out)+25);
      if (want) return {type:'seal',kind:'bid',item:'guild-cardBid',card:want.id,offer:out.id,silver:Math.min(3,p.silver+p.bank)};
    }
  }
  if (v.phase==='build') {
    if (get('releaseMark')) return move('releaseMark');
    if (get('payRelease') && (p.expansionMark.kind==='fourLimit'||p.silver>9)) return move('payRelease');
    const salvage=get('salvage');
    if (salvage && rand<.65) for (const out of salvage.cards) {
      const keep=p.hand.filter(c=>c.id!==out.id);
      const want=salvage.market.find(c=>potential(keep,p,c)>potential(keep,p,out)+40);
      if(want) return move('salvage',{card:out.id,second:want.id});
    }
  }
  return null;
}
import { botEvent } from './interactions.mjs';
function chooseMove(v, { timeout = false } = {}) {
  const p = v.own,
    self = v.players.find((x) => x.id === v.self),
    rand = variation(v);
  if (v.skillChoice || v.choices?.length || p.sample) {
    const expansion=chooseExpansion(v,rand);
    if (expansion) return expansion;
  }
  if (v.phase === 'interact') return botEvent(v, rand);
  if (v.phase === 'growth') {
    if (v.growth.canLedger) return { type: 'ledger' };
    if (
      !timeout &&
      !v.growth.simultaneous &&
      p.tools.includes('lantern') &&
      !v.growth.personal &&
      v.growth.order.length > 1 &&
      !v.growth.passed.some((id) => v.growth.order.slice(0, 2).includes(id)) &&
      rand < 0.32
    )
      return { type: 'light' };
    const options = [...v.growth.offers, ...(v.growth.personal ? [v.growth.personal] : [])].filter(
      (id) => items[id].kind === 'tool' || !p.relics.includes(id),
    );
    const lean =
      self.style === '争牌'
        ? ['ledger', 'insure', 'tail', 'rebate', 'reserve', 'dealer']
        : self.style === '构筑'
          ? ['trinity', 'duplicate', 'recycle2', 'makeAce', 'chameleon', 'needle']
          : ['life', 'bucket', 'charm', 'fist', 'guardPin', 'heal'];
    const routes = v.itemPoolVersion >= routePoolVersion;
    const family = item => routes ? familyOf(item) : item.build?.family;
    const routeHolding = Object.create(null);
    for (const id of p.relics) {
      const held = family(items[id]);
      if (held) routeHolding[held] = (routeHolding[held] || 0) + 1;
    }
    const affinities = self.style==='构筑' ? ['run','flush','sets'] :
      self.style==='争牌' ? ['bids','cards'] : ['guard','recover','counter','rally'];
    const sorted = options
      .map((id) => ({
        id,
        v: items[id].tier * 0.18 + variation(v, id) + (lean.includes(id) ? 0.85 : 0) +
          (affinities.includes(family(items[id])) ? .34 : 0) +
          (routes && p.relics.length === 0 && helpsFormHand(items[id]) ? .4 : 0) +
          Math.min(.36,.12*(routeHolding[family(items[id])]||0)),
      }))
      .sort((a, b) => b.v - a.v);
    return { type: 'pick', item: sorted[0]?.id ?? null };
  }
  if (v.phase === 'auction') {
    if (p.scoreLien && !p.scoreLien.cleared && p.scoreLien.batch===v.batch-1 && rand<.72) return {type:'seal',kind:'pass'};
    const lots = v.market
      .map((c) => ({ c, score: potential(p.hand, p, c) + variation(v, c.id) * 16 }))
      .sort((a, b) => b.score - a.score);
    const card = lots[0].c.id,
      need = lots.length > 1 ? lots[0].score - lots[1].score : 0,
      total = p.silver + p.bank;
    if (rand < 0.14 && p.silver >= 2 && !blocksBlind(v,p))
      return { type: 'seal', kind: 'blind', item: p.tools.includes('peek') ? 'peek' : null };
    if (rand < (self.style === '稳健' ? 0.36 : 0.21) || (!total && !p.gold))
      return {
        type: 'seal',
        kind: 'pass',
        card,
        item: p.tools.includes('reserve') ? 'reserve' : null,
      };
    const gold = p.gold > 0 && !v.silverLots?.includes(card) && ((need > 70 && rand > 0.5) || total === 0) ? 1 : 0;
    const silver = Math.min(
      total,
      Math.max(
        gold ? 0 : 1,
        Math.round(
          (total / (7 - v.batch)) * (self.style === '争牌' ? 1.45 : 0.85) * (0.4 + rand) +
            Math.min(need, 60) / 18,
        ),
      ),
    );
    let targetCard=card, price=silver;
    if (!meetsToll(v.pressure,card,v.self,silver,gold)) {
      if (total>=3) price=3;
      else {
        const other=lots.find(lot=>(!gold || !v.silverLots?.includes(lot.c.id)) && meetsToll(v.pressure,lot.c.id,v.self,silver,gold));
        if (!other) return {type:'seal',kind:'pass'};
        targetCard=other.c.id;
      }
    }
    return {
      type: 'seal',
      kind: 'bid',
      card:targetCard,
      silver:price,
      gold,
      item:
        gold && p.tools.includes('insure')
          ? 'insure'
          : !gold && p.tools.includes('tail')
            ? 'tail'
            : null,
    };
  }
  if (v.phase === 'peek') {
    const choices = [...p.peek].sort((a, b) => potential(p.hand, p, b) - potential(p.hand, p, a));
    return { type: 'peek', card: choices[0].id };
  }
  if (v.phase === 'build')
    return timeout
      ? {
          type: 'submit',
          ids: bestSelection(p.hand, battleRelics(p), p.vow, p.guard, v.scoringVersion || 1,v.scoreOnly,p).ids,
        }
      : forBuild(v, p);
  if (v.phase === 'attack') {
    const t = v.players
      .filter((x) => v.targets.includes(x.id))
      .sort((a, b) =>
        v.settings.mode === 'survival'
          ? a.hp - b.hp || b.score - a.score
          : b.score - a.score || a.hp - b.hp,
      );
    return { type: 'attack', target: t[0].id };
  }
  throw new Error('当前阶段无需电脑操作');
}
export function opponent(v,options) {
  const move=chooseMove(v,options),p=v.own;
  if (p.sample) return move;
  if (move.type!=='seal' || move.item || v.itemPoolVersion<6) return move;
  for(const id of [...p.relics,...p.tools]) {
    const item=items[id];
    if(!item.marketAction || remaining(p,id)<=0 || item.marketAction!==move.kind) continue;
    if (item.pressure && v.batch>=4) continue;
    const draft={...move,silver:move.silver||0,gold:move.gold||0};
    if (item.trick) {
      const targets=v.players.filter(t=>(item.key!=='scoreLien' || !t.expansionMark && !t.wasMarked) && trickTarget(item.key,p,t,v.scoreOnly,v.batch));
      if (!targets.length) continue;
      draft.target=targets.sort((a,b)=>b.score-a.score)[0].id;
      if (item.key==='blindSwap') {
        const keep=bestSelection(p.hand,battleRelics(p),p.vow,p.guard,v.scoringVersion,v.scoreOnly,p).counted;
        draft.offer=p.hand.filter(c=>!lockedCard(p,c.id)).sort((a,b)=>Number(keep.includes(a.id))-Number(keep.includes(b.id)) || a.rank-b.rank)[0]?.id;
        if (!draft.offer) continue;
      }
    }
    if(item.key==='suitFan') draft.card=v.market.find(c=>p.hand.some(x=>x.suit===c.suit))?.id || v.market[0].id;
    if(item.key==='backupBid') draft.fallback=v.market.find(c=>c.id!==move.card)?.id;
    if(item.key==='silversmith' && p.silver+p.bank>=8) {draft.silver=8;draft.gold=0;}
    if (item.shop?.channel==='rebate' && (!draft.silver || !matchesOrder(item,v.market.find(c=>c.id===draft.card),p.hand))) continue;
    if(marketAllowed(item.key,draft.kind,p,v.market,draft)) return {...draft,item:id};
  }
  return move;
}
