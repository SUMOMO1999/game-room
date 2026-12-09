import {quoteGoodsTrade,newTradeUsage,recipeMaterials,refinedWithdrawal} from './trade-contract.mjs';
import {expansionProfile} from './content/expansion-one.mjs';
import {EXPANSION_TWO_PACK_ID,composeTradeRoutes} from './content/expansion-two.mjs';
/** UI input contracts consume only the current role projection. No hidden rules/state. */
import { GOODS, getCard,goodsFor,isExpansion } from './presentation-content.mjs';
import { profileForPlayerCount } from './content/player-count-profile.mjs';
const ids = GOODS.map(good => good.id);
const copy = value => structuredClone(value);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fail = message => { throw new RangeError(message); };
const quantity = value => Number.isSafeInteger(value) && value >= 0;
export const goodsTotal = goods => ids.reduce((n, id) => n + (goods?.[id] ?? 0), 0);
export const needsTemporarySlot = (player, incoming) =>
  !!player && !player.temporaryOccupied && goodsTotal(player.goods) + incoming > player.ordinaryCapacity;
export function stockQualityOptions(player,id){
  const total=player?.goods?.[id]??0;
  if(!player?.refined)return total>0?[{count:total}]:[];
  const refined=player.refined[id]??0;
  return [{count:total-refined,refined:false},{count:refined,refined:true}].filter(option=>option.count>0);
}
export const cardKey = card => card.cardId ?? card.ref ?? card.id;
/** A setup display, not the authority that freezes materials when a match starts. */
export function supplySetup(playerCount, configuration = {}) {
  let profile=null;
  if(Number.isSafeInteger(playerCount)&&playerCount>=2&&playerCount<=6){
    if(configuration.packId===EXPANSION_TWO_PACK_ID)profile=composeTradeRoutes(playerCount,configuration.modules);
    else if(configuration.packId==='six-trades-v1')profile=expansionProfile(playerCount,configuration.contentVersion);
    else profile=profileForPlayerCount(playerCount);
  }
  const goodsSupplyMode = configuration.goodsSupplyMode === 'recommended' ? 'recommended' : 'custom';
  const saved = Number.isSafeInteger(configuration.goodsPerType) ? configuration.goodsPerType : 6;
  return { playerCount, deckSize: profile?.deckSize ?? null, stallBoards: profile?.stallBoards ?? null,
    goodsSupplyMode, goodsPerTypeRecommended: profile?.goodsPerTypeRecommended ?? null,
    goodsPerType: goodsSupplyMode === 'recommended' && profile ? profile.goodsPerTypeRecommended : saved };
}
const targetedCharacters = new Set(['C01','C08','M01','M02','M03','M04','M05','M06','M07','M08']);
export const requiresOpponent = (face, type) => type === 'play-character' && targetedCharacters.has(face.sourceCode)
  || type === 'activate-tool' && ['T02','T04'].includes(face.sourceCode);
export function opponentForDraft(game, selfId, targetId) {
  const others = game.players.filter(player => player.id !== selfId);
  const selected = others.length === 1 ? others[0] : others.find(player => player.id === targetId);
  if (!selected) return fail('请明确选择一名对手，再确认使用。');
  return selected;
}

export function canSellFromStock(game,selfId,card){
  const face=getCard(card.definitionId);
  if(face.category!=='goods'||game.remainingActions<1)return false;
  if(!isExpansion(game)||!face.recipe||face.recipe.type==='fixed')return !!tradeAvailability(game,selfId,card)?.canSell;
  const self=game.players.find(player=>player.id===selfId);
  return !!self&&!!recipeMaterials(face,self.goods);
}

export function turnOrder(game){
  const players=game?.players??[];
  const first=players.findIndex(player=>player.id===(game?.firstPlayerId??game?.opening?.firstPlayerId));
  return first<0?[]:[...players.slice(first),...players.slice(0,first)];
}

/** A price/availability hint from public stock and the viewer's own shop. Server still settles. */
export function tradeAvailability(game, selfId, card) {
  const face = getCard(card.definitionId), self = game.players.find(player => player.id === selfId);
  if (face.category !== 'goods' || !self) return null;
  if(isExpansion(game)&&face.recipe?.type==='fixed'||isExpansion(game)&&!face.recipe){
    const usage=Object.fromEntries(Object.keys(newTradeUsage()).map(k=>[k,game.turnUsage[k]]));
    const quoted=direction=>{try{return quoteGoodsTrade({owner:self,bankGoods:game.bankGoods,usage,bookLayers:game.bookLayers,definitionId:face.id,direction});}catch{return null;}};
    const buy=quoted('buy'),sell=quoted('sell'),baseBuy=Math.max(0,face.buySilver-2*game.bookLayers),baseSell=face.sellSilver+2*game.bookLayers;
    return {publicStock:!!buy,space:!!buy,silver:!!buy,ownStock:!!sell,action:game.remainingActions>0,buyPrice:buy?.goodsPrice??baseBuy,sellPrice:sell?.saleProceeds??baseSell,
      temporaryFee:buy?.temporaryFee??0,buyTotal:buy?.totalPayment??baseBuy,canBuy:!!buy&&game.remainingActions>0,canSell:!!sell&&game.remainingActions>0};
  }

  const count = goodsTotal(face.goods), nextCount = goodsTotal(self.goods) + count;
  const temporaryFee = nextCount > self.ordinaryCapacity && !self.temporaryOccupied ? 2 : 0;
  const buyPrice = Math.max(0, face.buySilver - 2 * game.bookLayers), sellPrice = face.sellSilver + 2 * game.bookLayers;
  const conditions = {
    publicStock: ids.every(id => (game.bankGoods[id] ?? 0) >= (face.goods[id] ?? 0)),
    space: nextCount <= self.ordinaryCapacity + 1,
    silver: self.silver >= buyPrice + temporaryFee,
    ownStock: ids.every(id => (self.goods[id] ?? 0) >= (face.goods[id] ?? 0)),
    action: game.remainingActions > 0,
  };
  return { ...conditions, buyPrice, sellPrice, temporaryFee, buyTotal: buyPrice + temporaryFee,
    canBuy: conditions.publicStock && conditions.space && conditions.silver && conditions.action,
    canSell: conditions.ownStock && conditions.action };
}
export function choiceModel(pending) {
  const choice = pending?.choice;
  if (!choice?.options) return null;
  const first = choice.options[0] ?? {};
  if (choice.kind === 'retain-goods') return { type: 'goods', stock: first.combined, minimum: 0, maximum: first.capacity, raw: true, ordinaryCapacity: first.ordinaryCapacity, temporaryFee: first.temporaryFee };
  if (first.goods && Number.isInteger(first.minimum)) return { type: 'goods', stock: first.goods, minimum: first.minimum, maximum: first.maximum, raw: false, ...(first.refined ? {refined:first.refined} : {}) };
  if (first.cardIds) return { type: 'cards', cardIds: first.cardIds, minimum: first.count ?? first.min, maximum: first.count ?? first.max };
  if (choice.kind === 'tool-exchange') return { type: 'exchange', own: first.ownGoodIds, other: first.otherGoodIds };
  if (choice.kind === 'tool-payment-good') return { type: 'payment-good', goods: first.goodIds, payments: first.payments };
  return { type: 'option', options: choice.options };
}
export function buildChoiceSelection(pending, input) {
  const model = choiceModel(pending); if (!model) return fail('当前没有可处理的选择。');
  if (model.type === 'goods') {
    const stockKeys=Object.keys(model.stock);
    const goods = Object.fromEntries(stockKeys.map(id => [id, Number(input.goods?.[id] ?? 0)]));
    if (stockKeys.some(id => !quantity(goods[id]) || goods[id] > model.stock[id]) || goodsTotal(goods) < model.minimum || goodsTotal(goods) > model.maximum) return fail(`请选择${model.minimum}～${model.maximum}件现有货物。`);
    if (model.refined) return {goods, refined:refinedWithdrawal({goods:model.stock,refined:model.refined},goods,input.refined ?? {})};
    return model.raw ? goods : { goods };
  }
  if (model.type === 'cards') {
    const cardIds = input.cardIds ?? [];
    if (!Array.isArray(cardIds) || new Set(cardIds).size !== cardIds.length || cardIds.some(id => !model.cardIds.includes(id)) || cardIds.length < model.minimum || cardIds.length > model.maximum) return fail(`请选择${model.minimum}～${model.maximum}张牌。`);
    return { cardIds: [...cardIds] };
  }
  if (model.type === 'exchange') {
    if (!model.own.includes(input.ownGoodId) || !model.other.includes(input.otherGoodId)) return fail('请选择双方各一种现有货物。');
    return {ownGoodId:input.ownGoodId,otherGoodId:input.otherGoodId,
      ...(typeof input.ownRefined==='boolean'?{ownRefined:input.ownRefined}:{}),
      ...(typeof input.otherRefined==='boolean'?{otherRefined:input.otherRefined}:{})};
  }
  if (model.type === 'payment-good') {
    const payment = model.payments[input.paymentIndex];
    if (!model.goods.includes(input.goodId) || !payment) return fail('请选择货物和支付牌。');
    return { goodId: input.goodId, payment: copy(payment) };
  }
  const option = model.options[input.optionIndex];
  if (!option) return fail('请先选择一项。');
  return pending.choice.kind==='tool-goods-draw'&&typeof input.refined==='boolean'
    ?{...option,refined:input.refined}:copy(option);
}
export function defaultChoiceInput(pending) {
  const model = choiceModel(pending), selected = pending?.choice?.defaultSelection;
  if (!model) return {};
  if (model.type === 'goods') return { goods: copy(model.raw ? selected : selected.goods) };
  if (model.type === 'cards') return { cardIds: [...selected.cardIds] };
  if (model.type === 'exchange') return copy(selected);
  if (model.type === 'payment-good') return { goodId: selected.goodId, paymentIndex: model.payments.findIndex(payment => same(payment, selected.payment)) };
  return { optionIndex: model.options.findIndex(option => same(option, selected)) };
}
export function knownCards(game) {
  const all = [...(game?.players.flatMap(player => [...(player.hand ?? []), ...player.tools]) ?? []), ...(game?.discard ?? []),
    ...(game?.pending?.sourceCards ?? []), ...(game?.pending?.pool ?? []), ...(game?.pending?.privatePool ?? []), ...(game?.pending?.choice?.candidateCards ?? [])];
  return new Map(all.map(card => [cardKey(card), card]));
}
/** One representative confirmed material move; private identities stay in this viewer's projection. */
export function materialTransition(before, after, selfId, input) {
  const auctionWon=before?.pending?.auction&&after?.lastPublicEvents?.some(event=>event.type==='auction-settled'&&event.targetSeatId===selfId);
  if(!before?.pending||before.pending.actorId!==selfId&&!auctionWon||!after)return null;
  const oldSelf=before.players.find(player=>player.id===selfId),self=after.players.find(player=>player.id===selfId);
  if(!oldSelf||!self)return null;
  let selection;
  try{selection=buildChoiceSelection(before.pending,input??defaultChoiceInput(before.pending));}catch{selection={};}
  const selected=[selection.cardId,selection.payment?.cardId,...(selection.cardIds??[])].filter(Boolean),cards=knownCards(before);
  const oldOwned=new Set([...oldSelf.hand,...oldSelf.tools].map(cardKey));
  const addedHand=self.hand.filter(card=>!oldOwned.has(cardKey(card))),addedTool=self.tools.filter(card=>!oldOwned.has(cardKey(card)));
  if(before.pending.response){
    const played=after.lastPublicEvents?.find(event=>event.type==='response-played'&&event.actorSeatId===selfId);
    const response=played&&oldSelf.hand.find(card=>card.definitionId===played.cardId&&!self.hand.some(next=>cardKey(next)===cardKey(card)));
    if(response&&after.discard?.at(-1)?.definitionId===response.definitionId)return {card:{fromId:cardKey(response),zone:'discard'}};
    if(addedHand.length){const source=before.pending.sourceCards?.find(card=>card.definitionId===addedHand[0].definitionId);if(source)return {card:{fromId:cardKey(source),toId:cardKey(addedHand[0]),zone:'hand'}};}
    return null;
  }
  if(auctionWon&&addedHand.length){const pool=before.pending.pool?.find(card=>card.definitionId===addedHand[0].definitionId);if(pool)return {card:{fromId:cardKey(pool),toId:cardKey(addedHand[0]),zone:'hand'}};}
  for(const id of selected){
    const card=cards.get(id);if(!card)continue;
    const hand=addedHand.find(next=>next.definitionId===card.definitionId),tool=addedTool.find(next=>next.definitionId===card.definitionId);
    if(hand||tool)return {card:{fromId:id,toId:cardKey(hand??tool),zone:hand?'hand':'tool'}};
    if(oldOwned.has(id)&&![...self.hand,...self.tools].some(next=>cardKey(next)===id)&&after.discard?.at(-1)?.definitionId===card.definitionId)return {card:{fromId:id,zone:'discard'}};
  }
  for(const good of GOODS){
    const delta=self.goods[good.id]-oldSelf.goods[good.id];
    if(delta){
      const peer=before.pending.choice?.kind==='tool-exchange'?after.players.find(player=>player.id!==selfId&&player.goods[good.id]>(before.players.find(previous=>previous.id===player.id)?.goods[good.id]??0)):null;
      return {goods:{id:good.id,delta,...(peer&&delta<0?{toPeerId:peer.id}:{})}};
    }
  }
  if(addedHand.length)return {card:{zone:'hand',toId:cardKey(addedHand[0]),fromDeck:true}};
  return null;
}
export function actionDraft(game, selfId, card, type, input = {}) {
  if (!game || game.status !== 'playing' || game.turnPlayerId !== selfId || game.pending || game.clock?.paused) return fail('现在不是你的可操作阶段。');
  const self = game.players.find(player => player.id === selfId);
  const key = cardKey(card), face = getCard(card.definitionId);
  // The legacy effect envelope carries a peer even for C08's self-only draw.
  // Resolve that unused field without asking the player to target an opponent.
  const selfDraw=face.sourceCode==='C08'&&input.initialChoices?.[0]?.selection?.branch==='draw';
  const peer = requiresOpponent(face,type) ? opponentForDraft(game,selfId,selfDraw?game.players.find(player=>player.id!==selfId)?.id:input.targetId) : null;
  const params = peer && game.version>=2 ? { targetId:peer.id } : {};
  if (type === 'activate-tool') {
    if (!self.tools.some(tool => cardKey(tool) === key && !tool.exhausted)) return fail('该道具目前不可使用。');
    if (face.sourceCode === 'T07' ? game.stage !== 'draw' || game.drawStarted : game.stage !== 'use') return fail('不在这张道具的使用时机。');
    if (face.sourceCode === 'T02' && (input.ownGoodId !== undefined || input.otherGoodId !== undefined)) {
      if (!ids.includes(input.ownGoodId) || !ids.includes(input.otherGoodId)
          || !self.goods[input.ownGoodId] || !peer?.goods[input.otherGoodId]) return fail('请选择双方当前库存中的各一件货物。');
      params.ownGoodId = input.ownGoodId; params.otherGoodId = input.otherGoodId;
    }
    if (input.toolSelection !== undefined) Object.assign(params, structuredClone(input.toolSelection));
    return { cardId: key, params };
  }
  if (game.stage !== 'use' || !self.hand.some(item => cardKey(item) === key)) return fail('请先进入用牌阶段，并使用自己的手牌。');
  if (['buy', 'sell'].includes(type) && face.category === 'goods') return { cardId: key };
  if (type === 'buy-stall' && face.category === 'stall_permit') return { cardId: key };
  if (type === 'install-tool' && face.category === 'tool') {
    if (self.tools.length === 3) {
      if (!self.tools.some(tool => cardKey(tool) === input.replaceCardId)) return fail('请选择要弃掉的已装道具。');
      return { cardId: key, replaceCardId: input.replaceCardId };
    }
    return { cardId: key };
  }
  if (type === 'play-character' && ['ordinary_character', 'monitored_character'].includes(face.category) && !['C04','C07'].includes(face.sourceCode)) {
    if (input.initialChoices !== undefined) params.initialChoices = structuredClone(input.initialChoices);
    if (face.sourceCode === 'M01') {
      if (!ids.includes(input.goodsId) || !peer.goods[input.goodsId]) return fail('请选择对手现有的一件货物。');
      if(input.refined!==undefined&&!stockQualityOptions(peer,input.goodsId).some(option=>option.refined===input.refined))
        return fail('所选品质已经没有库存。');
      return { cardId: key, params: { ...params, goodsId: input.goodsId,...(input.refined===undefined?{}:{refined:input.refined}) } };
    }
    if (face.sourceCode === 'M08') {
      if (!peer.tools.some(tool => cardKey(tool) === input.toolCardId)) return fail('请选择对手的道具。');
      return { cardId: key, params: { ...params, toolCardId: input.toolCardId } };
    }
    return { cardId: key, params };
  }
  return fail('当前牌不能执行该操作。');
}
export function tableProjection(room) {
  const game = room.game, GOODS=goodsFor(game??room.hyakkiConfig), self = game?.players.find(player => player.id === room.selfId);
  const setup = supplySetup(room.players.length, room.hyakkiConfig);
  const players = (game?.players ?? room.players).map(player => ({...player, name: [...room.players,...(room.matchPlayers??[])].find(member => member.id === player.id)?.name ?? player.name ?? '伙伴',
    ready: !!room.players.find(member => member.id === player.id)?.ready, silver: player.silver ?? 20, handCount: player.handCount ?? 0, ordinaryCapacity: player.ordinaryCapacity ?? 5,
    goods: GOODS.map(good => ({id: good.id, count: player.goods?.[good.id] ?? 0})), tools: (player.tools ?? []).map(tool => ({...tool,id:cardKey(tool),tapped:tool.exhausted})) }));
  while (players.length < 2) players.push({ id: 'empty-seat', name: '等待伙伴', ready: false, silver: 0, handCount: 0, ordinaryCapacity: 5, goods: GOODS.map(good => ({id:good.id,count:0})),tools:[] });
  return {roomId:room.roomId ?? room.code,matchId:game?.matchId ?? room.matchId,selfId:room.selfId,selfRole:room.selfRole,roomCode:room.roomCode ?? room.code,
    scene: 'active',phase:room.phase,players,turnOrder:turnOrder(game).map(player=>player.id),currentPlayerId:game?.turnPlayerId ?? room.selfId,decision:null,decisionActorId:game?.pending?.actorId??null,bookLayers:game?.bookLayers??0,closing:game?.closing??null,
    hand:(self?.hand??[]).map(card=>({...card,id:cardKey(card)})),actionLimit:game?.actionLimit??room.hyakkiConfig?.actionLimit??5,actionsUsed:game?.actionsUsed??0,goodsPerType:game?.goodsPerType??setup.goodsPerType,
    clock:'--:--',deckCount:game?.deckCount??0,discardCount:game?.discard?.length??0,discard:game?.discard?.at(-1)?{...game.discard.at(-1),id:cardKey(game.discard.at(-1))}:null,
    market:GOODS.map(good=>({...good,count:game?.bankGoods?.[good.id]??setup.goodsPerType})),spectatorCount:room.spectators?.length??0,
    temporaryPaid:!!self?.temporaryOccupied,expansionStock:game?.availableStalls??setup.stallBoards??5,expansionPrice:game?.purchasedStalls?3:6,resultReason:''};
}

/** Only newly confirmed public events may enter the opponent's table scene.
 * A refresh/reconnect never replays history, and kept/private cards stay backs. */
export function opponentTableEvent(before,next,previous=null) {
  if(!before?.game||!next?.game||before.game.matchId!==next.game.matchId||before.selfId!==next.selfId||before.selfRole!==next.selfRole||next.phase!=='playing'||next.game.turnPlayerId===next.selfId)return null;
  const retained=before.game.turnId===next.game.turnId?previous:null;
  if(next.game.publicEventSequence<=before.game.publicEventSequence)return retained;
  const types=new Set(['draw-peeked','draw-kept','draw-discarded','character-played','trade-bought','trade-sold','tool-installed','tool-activated','response-played']);
  const event=[...(next.game.lastPublicEvents??[])].reverse().find(event=>event.actorSeatId&&event.actorSeatId!==next.selfId&&types.has(event.type));
  if(!event)return retained;
  // These private draw events intentionally carry no face, even if a malformed
  // caller supplied one. Do not infer a face from hand differences or deck data.
  const publicEvent={...event};
  if(['draw-peeked','draw-kept'].includes(event.type))delete publicEvent.cardId;
  return {event:publicEvent,sequence:next.game.publicEventSequence,turnId:next.game.turnId};
}
