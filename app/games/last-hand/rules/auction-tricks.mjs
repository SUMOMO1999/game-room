import { choiceEnabled, lockedCard, mayBeMarked } from './expansion.mjs';
// Only the two participants get a receipt with card faces. Public bids carry seat IDs only.
export const trickRows = [
  { key:'blindSwap', name:'暗中换手', tier:2, icon:'shifter', hint:'送一张手牌，盲换对手一张',
    short:'竞拍时选自己的牌、对手和一张牌背，再确认跳过。双方各有 1～5 张时先互换，再分本批牌。每人每战限换一次。',
    example:'你送出 4♦，可能盲换到朋友手里的 Q♥。换了哪两张只有你们知道。多人撞在一起，没换成的保留道具。' },
  { key:'scoreLien', name:'压分签', tier:3, icon:'ledger', scoreOnly:true, hint:'标记一席，这手少得一成',
    short:'前三批跳过时标记一位对手。对手下批跳过可解签，否则本手少得 10%（扣分向下取整）。每席每战只受一次签。',
    example:'对手本来有 50,000 分，本手 8,000 分。未解签就拿 7,200 分，累计 57,200。你不会拿走差额。' },
].map(row => ({...row, kind:'tool', family:'bids', aim:'auction', marketAction:'pass', trick:true}));

const swapId = 'guild-blindSwap';
const lienId = 'guild-scoreLien';
const itemsForExtraOrder=new Set(['guild-cardBid','guild-noBlind','guild-muteSkill']);
const count = seat => seat.handCount ?? seat.hand?.length ?? 0;
const canSwap = seat => !seat.swapped && count(seat) >= 1 && count(seat) <= 5;
export function trickTarget(key, actor, target, scoreOnly, batch) {
  if (!target || target.id === actor.id || target.out || target.sitting) return false;
  if (key === 'blindSwap') return canSwap(actor) && canSwap(target);
  return key === 'scoreLien' && scoreOnly && batch < 4 && !target.scoreLien && !actor.used?.[lienId];
}

function giveCard(sender, receiver, card) {
  if (sender.waxed?.includes(card.id)) {
    sender.waxed = sender.waxed.filter(id => id !== card.id);
    (receiver.waxed ??= []).push(card.id);
  }
}

// Resolve sealed choices against hands BEFORE any seat receives its auction card.
export function settleTricks(g, seats, shuffle, random, rewards) {
  const spent = new Set();
  for (const target of seats) {
    if (target.scoreLien?.batch === g.batch - 1 && target.pending.kind === 'pass') {
      target.scoreLien.cleared = true;
      rewards.push({id:target.id,text:'跳过 · 压分签已解'});
    }
  }
  const orders = seats.filter(p => [swapId,lienId].includes(p.pending.item));
  for (const actor of shuffle(g,orders)) {
    const order = actor.pending;
    const target = seats.find(p => p.id === order.target);
    const swap = order.item === swapId;
    if (!swap && !mayBeMarked(g,target) || !trickTarget(swap ? 'blindSwap' : 'scoreLien',actor,target,!!g.scoreOnly,g.batch)) {
      rewards.push({id:actor.id,text:'目标已被使用，保留道具'});
      continue;
    }
    if (swap) {
      const index = actor.hand.findIndex(c => c.id === order.offer);
      if (index < 0) throw Error('换出的手牌已失效');
      // Conceal the hand order with a private random cut. Each visible back selects a distinct card.
      const available = target.hand.map((card,index)=>({card,index})).filter(({card})=>!choiceEnabled(g) ||
        (target.pending?.offer!==card.id && !lockedCard(target,card.id)));
      if (!available.length) {
        rewards.push({id:actor.id,text:'没有可交换的牌，保留道具'});
        continue;
      }
      const other = available[(Math.floor(random(g) * available.length) + (order.back ?? 0)) % available.length].index;
      const sent = actor.hand[index], received = target.hand[other];
      giveCard(actor,target,sent);
      giveCard(target,actor,received);
      actor.hand[index] = received;
      target.hand[other] = sent;
      actor.swapped = target.swapped = true;
      actor.exchange = {batch:g.batch,peer:target.id,sent:sent.id,received:received.id};
      target.exchange = {batch:g.batch,peer:actor.id,sent:received.id,received:sent.id};
      rewards.push({id:actor.id,text:'与 '+target.name+' 盲换一张'});
    } else {
      actor.used[lienId] = 1;
      target.scoreLien = {source:actor.id,batch:g.batch};
      rewards.push({id:target.id,text:'收到压分签 · 下一批跳过可解'});
    }
    spent.add(actor.id);
  }
  return spent;
}

export function trickProblem(g, enabled) {
  return g.players.some(p => {
    const order = p.pending;
    if (order?.item === swapId || order?.item === lienId) {
      const swap = order.item === swapId;
      const target = g.players.find(seat => seat.id === order.target && seat.sit !== g.battle);
      if (!enabled || g.phase !== 'auction' || order.kind !== 'pass' || !p.tools.includes(order.item) ||
          !trickTarget(swap ? 'blindSwap' : 'scoreLien', p, target, !!g.scoreOnly, g.batch) ||
          (swap ? !p.hand.some(c => c.id === order.offer) : order.offer != null) ||
          (order.back != null && (!swap || !Number.isInteger(order.back) || order.back < 0 || order.back >= target.hand.length))) return true;
    } else if (!(choiceEnabled(g) && itemsForExtraOrder.has(order?.item)) && (order?.offer != null || order?.target != null || order?.back != null)) return true;
    if (p.scoreLien !== undefined) {
      const mark = p.scoreLien;
      if (!enabled || !g.scoreOnly || !mark || !Number.isInteger(mark.batch) || mark.batch < 1 ||
          mark.batch > Math.min(3,g.batch) || mark.source === p.id || !g.players.some(q=>q.id===mark.source) ||
          (mark.cleared !== undefined && mark.cleared !== true)) return true;
    }
    if (p.swapped === undefined && p.exchange === undefined) return false;
    const swap = p.exchange;
    return !enabled || p.swapped !== true || !swap || !Number.isInteger(swap.batch) || swap.batch<1 || swap.batch>g.batch ||
      ![swap.sent,swap.received].every(id=>typeof id==='string' && id.length>0 && id.length<=32) ||
      swap.sent===swap.received || !g.players.some(other=>other.id===swap.peer && other.exchange?.peer===p.id &&
        other.exchange.batch===swap.batch && other.exchange.sent===swap.received && other.exchange.received===swap.sent);
  });
}
