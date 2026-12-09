import { tablePrompt } from './table/prompt.mjs';
import { GOODS, getCard, expansionAsset } from './presentation-content.mjs';
import { renderCard, renderCardBack, renderGoodsIcon } from './digital-card-ui.mjs';
import { assetPath } from './content/manifest.mjs';
import { choiceModel, buildChoiceSelection, defaultChoiceInput, knownCards, cardKey, goodsTotal, stockQualityOptions, needsTemporarySlot } from './game-ui-model.mjs';
import { decisionContext } from './game-dialog-ui.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/gu,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const action=(type,label,fields={},disabled=false,className='')=>`<button type="button" class="${className}" data-hy-action="${type}" data-hy-fields="${esc(JSON.stringify(fields))}" ${disabled?'disabled':''}>${label}</button>`;
const goodName=id=>GOODS.find(good=>good.id===id)?.name??'货物';
const zeros=()=>Object.fromEntries(GOODS.map(good=>[good.id,0]));

/** Same decision: update authority in place without removing a focused native input. */
export function syncTaskMarkup(container, markup, preserve) {
  if (!preserve || !container.childNodes) { container.innerHTML = markup; return; }
  const fresh = container.ownerDocument.createElement('div');
  fresh.innerHTML = markup;
  const active = container.ownerDocument.activeElement;
  function syncChildren(current, next) {
    const previous = [...current.childNodes], desired = [...next.childNodes];
    for (let index = 0; index < Math.max(previous.length, desired.length); index++) {
      const old = previous[index], node = desired[index];
      if (!node) { old.remove(); continue; }
      if (!old) { current.appendChild(node); continue; }
      if (old.nodeType !== node.nodeType || old.nodeName !== node.nodeName || old.id !== node.id) { old.replaceWith(node); continue; }
      if (old.nodeType !== 1) { if (old.nodeValue !== node.nodeValue) old.nodeValue = node.nodeValue; continue; }
      const editing = old === active && old.nodeName === 'INPUT';
      for (const name of old.getAttributeNames()) if (!node.hasAttribute(name) && !(editing && name === 'value')) old.removeAttribute(name);
      for (const name of node.getAttributeNames()) if (!(editing && name === 'value') && old.getAttribute(name) !== node.getAttribute(name)) old.setAttribute(name, node.getAttribute(name));
      if (old.nodeName === 'INPUT' && !editing && old.value !== node.value) old.value = node.value;
      syncChildren(old, node);
    }
  }
  syncChildren(container, fresh);
}
/** Shared accepted source / explanation / confirmation surface. Domain callers
 * supply their own safe markup and authoritative command wiring. */
export function renderTableActionDraft({source,heading,secondary='',description,actions,label='确认前的选牌与材料'}){
  return tablePrompt({visual: source, title: heading, secondary, description, actions, kind:'draft', label:esc(label)});
}
export function renderMaterialTarget({label,fields,disabled=false,selected=false,renderAction=action}){
  return renderAction('draft-value',esc(label),fields,disabled,`hy-material-player${selected?' is-selected':''}`);
}

function materialPiece(icon, label, count, detail = '') {
  return `<span class="hy-material-piece">${icon}<strong>${esc(label)}</strong>${count ? `<b>×${count}</b>` : ''}${detail ? `<small>${esc(detail)}</small>` : ''}</span>`;
}

function materialPreview(outgoing, incoming) {
  return `<div class="hy-material-preview" aria-live="polite">${outgoing}<span class="hy-material-arrow" aria-hidden="true">→</span>${incoming}</div>`;
}

function materialSlot(label, piece, action = '') {
  return `<div class="hy-material-slot"><div><span>${label}</span>${action}</div>${piece}</div>`;
}

/** C06's two local steps still submit the original, authoritative exchange pair. */
export function nativeExchangeState(pending,draft={}){
  if(pending?.code!=='C06'||pending.choice?.kind!=='exchange')return null;
  draft??={};
  const options=pending.choice.options??[],option=options[draft.optionIndex];
  const fromGoodsId=draft.exchangeFromGoodsId??option?.fromGoodsId??null;
  return {fromGoodsId,step:draft.exchangeStep==='from'||!fromGoodsId?'from':'to',options};
}

/** Reading drafts contain only identities already present in this role projection. */
export function nativeChoiceDraft(pending){
  const model=choiceModel(pending);
  if(!model)return {};
  if(nativeExchangeState(pending))return {optionIndex:-1,exchangeStep:'from'};
  if(model.type==='goods')return model.raw?defaultChoiceInput(pending):{goods:zeros()};
  if(model.type==='cards')return {cardIds:[]};
  return {optionIndex:-1};
}
export function nativeCardInput(pending,id){
  const model=choiceModel(pending);if(!model)return null;
  if(model.type==='cards'&&model.cardIds.includes(id))return {type:'card',id};
  if(model.type==='payment-good'){const index=model.payments.findIndex(item=>item.cardId===id);if(index>=0)return {type:'payment',index};}
  if(model.type==='option'){const index=model.options.findIndex(item=>item.cardId===id||item.payment?.cardId===id);if(index>=0)return {type:'option',index};}
  return null;
}
export function updateNativeChoice(pending,draft,type,fields){
  const model=choiceModel(pending),next=structuredClone(draft??nativeChoiceDraft(pending));if(!model)return next;
  const exchange=nativeExchangeState(pending,next);
  if(exchange){
    if(type==='exchange-source'&&exchange.options.some(option=>option.fromGoodsId===fields.id)){
      if(exchange.options[next.optionIndex]?.fromGoodsId!==fields.id)next.optionIndex=-1;
      next.exchangeFromGoodsId=fields.id;next.exchangeStep='to';
    }else if(type==='exchange-back')next.exchangeStep='from';
    else if(type==='option'&&exchange.step==='to'&&exchange.options[fields.index]?.fromGoodsId===exchange.fromGoodsId)next.optionIndex=fields.index;
    return next;
  }
  if(type==='option'&&model.type==='option'&&model.options[fields.index]){
    next.optionIndex=fields.index;
    if(typeof fields.refined==='boolean')next.refined=fields.refined;
    else delete next.refined;
  }
  else if(type==='card'&&model.type==='cards'&&model.cardIds.includes(fields.id)){
    const selected=next.cardIds??[];
    next.cardIds=selected.includes(fields.id)?selected.filter(id=>id!==fields.id):selected.length<model.maximum?[...selected,fields.id]:selected;
  }else if(type==='quantity'&&model.type==='goods'&&Object.hasOwn(model.stock,fields.id)){
    const {id,delta,quality}=fields;
    if (![1,-1].includes(delta) || delta>0 && goodsTotal(next.goods)>=model.maximum) return next;
    const selected=next.goods?.[id]??0;
    if (model.refined) {
      const grade=stockQualityOptions({goods:model.stock,refined:model.refined},id).find(option=>
        quality===(option.refined?'refined':'ordinary'));
      if (!grade) return next;
      const refined=next.refined?.[id]??0;
      const after=(grade.refined?refined:selected-refined)+delta;
      if (after<0 || after>grade.count) return next;
      if (grade.refined) next.refined={...next.refined,[id]:after};
    }
    const value=selected+delta;
    if(value>=0&&value<=model.stock[id])next.goods={...next.goods,[id]:value};
  }else if(type==='exchange'&&model.type==='exchange'&&['ownGoodId','otherGoodId'].includes(fields.field)){
    const own=fields.field==='ownGoodId',quality=own?'ownRefined':'otherRefined';
    if((own?model.own:model.other).includes(fields.id)){
      next[fields.field]=fields.id;
      if(typeof fields.refined==='boolean')next[quality]=fields.refined;
      else delete next[quality];
    }
  }else if(type==='good'&&model.type==='payment-good'&&model.goods.includes(fields.id))next.goodId=fields.id;
  else if(type==='payment'&&model.type==='payment-good'&&model.payments[fields.index])next.paymentIndex=fields.index;
  return next;
}
export function nativeChoiceReady(pending,draft){try{const exchange=nativeExchangeState(pending,draft);if(exchange&&(exchange.step==='from'||exchange.options[draft?.optionIndex]?.fromGoodsId!==exchange.fromGoodsId))return false;buildChoiceSelection(pending,draft);return true;}catch{return false;}}
export function nativeSelectionText(pending,game,draft,name){
  const model=choiceModel(pending),cards=knownCards(game),cardName=id=>cards.has(id)?getCard(cards.get(id).definitionId).name:'这张牌';
  if(!model)return '';
  const exchange=nativeExchangeState(pending,draft);
  if(exchange){
    const owner=game.players.find(player=>player.id===pending.actorId),own=owner?.goods??{},from=exchange.fromGoodsId,count=own[from]??0;
    const clearQuality=owner?.refined?.[from]?`（其中${owner.refined[from]}件精制，退回公栈清标）`:'';
    if(exchange.step==='from')return '先选交出哪一类：该类现有货物必须全部换出。';
    const option=exchange.options[draft.optionIndex];
    if(!option||option.fromGoodsId!==from)return `交回全部${goodName(from)}${count}件${clearQuality}；再选公库中另一类${count}件。`;
    const to=option.toGoodsId;
    return `交回全部${goodName(from)}${count}件${clearQuality} → 换入${goodName(to)}${count}件。你的${goodName(from)}归零、${goodName(to)}${own[to]??0}→${(own[to]??0)+count}件；公库${goodName(to)}剩${(game.bankGoods[to]??0)-count}件。`;
  }
  if(model.type==='goods' && model.refined){
    const pieces=GOODS.flatMap(({id,name})=>{
      const fine=draft.refined?.[id]??0, ordinary=(draft.goods?.[id]??0)-fine;
      return [ordinary&&`${name}×${ordinary}`,fine&&`精制${name}×${fine}`].filter(Boolean);
    });
    return `${goodsTotal(draft.goods)}/${model.maximum}件${pieces.length?' · '+pieces.join('、'):''}`;
  }
  if(model.type==='goods')return `${model.raw?'保留':'已选'}${goodsTotal(draft.goods)}件：${GOODS.filter(good=>draft.goods?.[good.id]).map(good=>`${good.name}×${draft.goods[good.id]}`).join('、')||'无'}${model.raw?`；${goodsTotal(model.stock)-goodsTotal(draft.goods)}件退公库`:''}`;
  if(model.type==='cards')return `已选${draft.cardIds?.length??0}/${model.minimum===model.maximum?model.minimum:`${model.minimum}～${model.maximum}`}张：${draft.cardIds?.map(cardName).join('、')||'点实际手牌选择'}`;
  if(model.type==='exchange')return draft.ownGoodId&&draft.otherGoodId?`交出${draft.ownRefined?'精制':''}${goodName(draft.ownGoodId)}1件，换取${draft.otherRefined?'精制':''}${goodName(draft.otherGoodId)}1件。`:'分别点选双方各一件库存。';
  if(model.type==='payment-good')return draft.goodId&&model.payments[draft.paymentIndex]?`取得${goodName(draft.goodId)}1件，弃掉${cardName(model.payments[draft.paymentIndex].cardId)}。`:'点选所需货物和自己作为费用的牌。';
  const option=model.options[draft.optionIndex];if(!option)return '材料尚未选定；点物件可预览。';
  if(option.cardId)return `已选${cardName(option.cardId)}`;
  if(option.payment)return `将弃掉${cardName(option.payment.cardId)}${option.payment.zone==='tool'?'（已装道具）':''}`;
  if(option.goodsId||option.goodId)return `已选${(option.refined??draft.refined)?'精制':''}${goodName(option.goodsId??option.goodId)}`;
  if(option.fromGoodsId)return `交回${goodName(option.fromGoodsId)}${game.players.find(player=>player.id===pending.actorId)?.goods[option.fromGoodsId]??0}件，换成同数${goodName(option.toGoodsId)}。`;
  if(option.targetId)return `本次借用作用于${name(option.targetId)}`;
  if(option.kind==='silver')return '支付1两，取得搜寻出的货物牌。';
  if(option.borrow!==undefined)return option.borrow?'借用这件道具一次；效果费用另付。':'不借用，完成人物效果。';
  if(option.branch&&pending.choice.kind==='benefit-branch')return option.branch==='draw'?'自己抽最多2张，对手取得同种最多2件货物。':'自己取得同种最多2件货物，对手抽最多2张。';
  if(option.branch)return pending.choice.kind==='tribute-branch'?option.branch==='pay'?'支付2两给发动者。':'让发动者抽最多2张牌。':option.branch==='draw'?'自己补牌至5张。':'让所选对手弃牌至3张。';
  return '已选定这项材料。';
}

export function renderNativeMaterials({pending,game,selfId,draft,name,canChoose,partIndex,borrowPartIndex,modelOverride=null,renderAction=action,canIncreaseGood=()=>true,optionLabel=null}){
  const chooseAction=(type,label,fields={},disabled=false,className='')=>renderAction(type,label,{...fields,...(partIndex!==undefined?{part:partIndex}:{}),...(borrowPartIndex!==undefined?{borrowPart:borrowPartIndex}:{})},disabled,className);
function materialCard(card,selected,disabled,type,fields,caption=''){
  return chooseAction('native-select',`${renderCard(card,{interactive:false})}${caption?`<span class="hy-material-caption">${esc(caption)}</span>`:''}`,{type,...fields},disabled,`hy-material-card${selected?' is-selected':''}`).replace('<button ',`<button aria-pressed="${!!selected}" aria-label="${esc(getCard(card.definitionId??card.id).name)}" data-material-card="${esc(cardKey(card))}" `);
}
function goodsObject(id,selected,disabled,type,fields,caption=''){
  return chooseAction('native-select',`${renderGoodsIcon(id)}<strong>${goodName(id)}</strong>${caption?`<small>${esc(caption)}</small>`:''}`,{type,...fields},disabled,`hy-material-good${selected?' is-selected':''}`).replace('<button ',`<button data-material-good="${esc(id)}" aria-pressed="${!!selected}" `);
}
  const model=modelOverride??choiceModel(pending),cards=knownCards(game),self=game.players.find(player=>player.id===selfId);
  const owned=new Set([...(self?.hand??[]),...(self?.tools??[])].flatMap(card=>[cardKey(card),card.ref].filter(Boolean)));
  const disabled=!canChoose;
  if(pending.auction){
    return (pending.pool??[]).map((card,index)=>{
      const face=getCard(card.definitionId??card.id);
      return `<button type="button" class="hy-material-card hy-source-reader" data-material-card="${esc(cardKey(card))}" data-auction-card-index="${index}" data-detail-id="${esc(face.id)}" aria-label="阅读${esc(face.name)}完整牌文">${renderCard(card,{interactive:false})}</button>`;
    }).join('')+GOODS.filter(good=>pending.goods[good.id]).map(good=>`<article class="hy-material-good" data-material-good="${good.id}">${renderGoodsIcon(good.id)}<strong>${good.name} ×${pending.goods[good.id]}</strong><small>整组拍品</small></article>`).join('');
  }
  if(!model)return (pending.pool??[]).map(card=>{
    const id=card.definitionId??card.id;
    return `<button type="button" class="hy-material-card hy-source-reader" data-material-card="${esc(cardKey(card))}" data-detail-id="${esc(id)}" aria-label="查看${esc(getCard(id).name)}的牌文">${renderCard(card,{interactive:false})}</button>`;
  }).join('');
  const exchange=nativeExchangeState(pending,draft);
  if(exchange){
    const owner=game.players.find(player=>player.id===pending.actorId);
    const stock=owner?.goods??{};
    if(exchange.step==='from'){
      const sources=GOODS.filter(good=>stock[good.id]>0);
      return `<section class="hy-exchange-stage" data-exchange-step="from"><h3>交出整类</h3><div class="hy-exchange-options" role="group" aria-label="选择交出的货物">${sources.map(good=>{
        const possible=exchange.options.some(option=>option.fromGoodsId===good.id);
        return goodsObject(good.id,exchange.fromGoodsId===good.id,disabled||!possible,'exchange-source',{id:good.id},`×${stock[good.id]}${possible?'':' · 缺货'}`);
      }).join('')}</div>${sources.length?'':'<p class="hy-material-chosen">货摊没有存货</p>'}</section>`;
    }
    const from=exchange.fromGoodsId;
    const count=stock[from]??0;
    const refined=owner?.refined?.[from]??0;
    const selected=exchange.options[draft.optionIndex];
    const to=selected?.fromGoodsId===from ? selected.toGoodsId : null;
    const outgoing=materialPiece(renderGoodsIcon(from),goodName(from),count,refined?`精制${refined}件退为普通`:'');
    const incoming=to ? materialPiece(renderGoodsIcon(to),goodName(to),count) : materialPiece('','点公共货栈',count);
    const reselect=chooseAction('native-select','改选',{type:'exchange-back'},disabled,'hy-exchange-back');
    return `<section class="hy-exchange-stage" data-exchange-step="to">${materialPreview(materialSlot('交出',outgoing,reselect),materialSlot('换入',incoming))}
    <div class="hy-exchange-options" role="group" aria-label="选择换入的货物">${GOODS.filter(good=>Object.hasOwn(stock,good.id)).map(good=>{
      const index=exchange.options.findIndex(option=>option.fromGoodsId===from&&option.toGoodsId===good.id);
      const available=game.bankGoods[good.id]??0;
      const caption=good.id===from?'同种':index<0?`库存${available} · 不足`:`×${count} · 库存${available}`;
      return goodsObject(good.id,index>=0&&draft.optionIndex===index,disabled||index<0,'option',{index},caption);
    }).join('')}</div></section>`;
  }
  if(model.type==='goods'){
    const rows=GOODS.flatMap(({id,name})=>stockQualityOptions({goods:model.stock,refined:model.refined},id).map(grade=>{
    const quality=grade.refined===undefined?null:grade.refined?'refined':'ordinary';
    const fine=draft.refined?.[id]??0,total=draft.goods?.[id]??0;
    const selected=grade.refined?fine:total-fine;
    const field={type:'quantity',id,...(quality?{quality}:{})};
    const caption=quality?(grade.refined?'精制':'普通'):(model.raw?'共':'可选');
    return `<article data-material-good="${id}"${quality?` data-material-quality="${quality}"`:''} class="hy-material-quantity${selected?' is-selected':''}">${renderGoodsIcon(id)}<strong>${name}</strong><small>${caption}${grade.count}件</small><div>${chooseAction('native-select','−',{...field,delta:-1},disabled||selected===0)}<b aria-live="polite">${selected}</b>${chooseAction('native-select','＋',{...field,delta:1},disabled||selected>=grade.count||goodsTotal(draft.goods)>=model.maximum||!canIncreaseGood(id))}</div></article>`;
    })).join('');
    return model.refined ? `<div class="hy-material-options hy-material-options--quantities hy-graded-cargo" role="group" aria-label="选择交出的货物">${rows}</div>` : rows;
  }
  if(model.type==='cards')return model.cardIds.filter(id=>!owned.has(id)).map(id=>cards.get(id)?materialCard(cards.get(id),draft.cardIds?.includes(id),disabled,'card',{id}):'').join('');
  if(model.type==='exchange'){
    const peer=game.players.find(player=>player.id===(pending.borrowedTargetId??pending.targetId))
      ??(game.players.length===2?game.players.find(player=>player.id!==selfId):null);
    const quality=pending.choice.kind==='tool-exchange'&&self?.refined&&peer?.refined;
    const bankExchange=pending.choice.kind==='tool-class-exchange'&&self?.refined;
    const material=(id,field,qualityField,player,showCount)=>{
      if(!quality&&!(bankExchange&&showCount))return goodsObject(id,draft[field]===id,disabled,'exchange',{field,id},showCount?`${self?.goods?.[id]??0}件`:'');
      return stockQualityOptions(player,id).map(({count,refined})=>goodsObject(id,draft[field]===id&&draft[qualityField]===refined,
        disabled,'exchange',{field,id,refined},`${refined?'精制':'普通'}${count}件`)).join('');
    };
    return `<div class="hy-material-steps" data-material-flow="exchange"><section class="hy-material-step" data-material-step="own"><h3>${esc(model.ownLabel??'交出自己的1件')}</h3><div class="hy-material-options">${model.own.map(id=>material(id,'ownGoodId','ownRefined',self,true)).join('')}</div></section><section class="hy-material-step" data-material-step="other"><h3>${esc(model.otherLabel??'换取对方的1件')}</h3><div class="hy-material-options">${model.other.map(id=>material(id,'otherGoodId','otherRefined',peer,false)).join('')}</div></section></div>`;
  }
  if(model.type==='payment-good'){
    const selected=model.payments[draft.paymentIndex];
    const selectedCard=selected?cards.get(selected.cardId):null;
    const face=selectedCard?getCard(selectedCard.definitionId??selectedCard.id):null;
    const ownedPayments=model.payments.filter(payment=>owned.has(payment.cardId));
    const zones=[...new Set(ownedPayments.map(payment=>payment.zone==='tool'?'已装备道具':'手牌'))];
    const art=face?.artPath ? expansionAsset(face.artPath) : assetPath(face?.artId??'card-back');
    const cardMark=`<span class="hy-payment-card-mark" aria-hidden="true"><img src="${esc(art)}" alt="" draggable="false"></span>`;
    const paymentLabel=face?.name??(zones.length?`选${zones.join('或')}`:'选费用牌');
    const payment=materialPiece(cardMark,paymentLabel);
    const good=draft.goodId;
    const fee=needsTemporarySlot(self,1)?'临时格另付2两':'';
    const incoming=good ? materialPiece(renderGoodsIcon(good),goodName(good),1,fee) : materialPiece('','点公共货栈',1,fee);
    const otherPayments=model.payments.map((payment,index)=>({payment,index})).filter(({payment})=>!owned.has(payment.cardId));
    return `<div class="hy-payment-materials" data-material-flow="payment-good">${materialPreview(materialSlot('弃1张',payment),materialSlot('换入',incoming))}<div class="hy-material-options" data-material-step="good" role="group" aria-label="选择取得的货物">${model.goods.map(id=>goodsObject(id,draft.goodId===id,disabled,'good',{id},`库存${game.bankGoods[id]}`)).join('')}</div><div class="hy-material-payment-cards" data-material-step="payment">${otherPayments.map(({payment,index})=>cards.get(payment.cardId)?materialCard(cards.get(payment.cardId),draft.paymentIndex===index,disabled,'payment',{index},'作为费用弃掉'):'').join('')}</div></div>`;
  }
  const contextual=pending.choice.kind==='tool-search-payment'?(pending.pool??[]).map(card=>`<article class="hy-material-card" data-material-card="${esc(cardKey(card))}">${renderCard(card,{interactive:false})}<span class="hy-material-caption">支付后取得</span></article>`).join(''):['borrow-tool','borrowed-target'].includes(pending.choice.kind)&&pending.target?.definitionId?`<article class="hy-material-card">${renderCard(pending.target,{interactive:false})}<span class="hy-material-caption">刚拆除 · ${pending.choice.kind==='borrowed-target'?'本次借用':'可借用一次'}</span></article>`:'';
  // Preserve the order of the actual cards on the table and in a private peek.
  // The rule's option index still identifies the command, even when it was sorted separately.
  const pool=pending.privatePool??pending.pool;
  const entries=[...model.options.entries()];
  const byCard=new Map(entries.map(entry=>[entry[1].cardId,entry]));
  const ordered=pool?.length===entries.length && pool.every(card=>byCard.has(cardKey(card)))
    ? pool.map(card=>byCard.get(cardKey(card))) : entries;
  return contextual+ordered.map(([index,option])=>{
    const selected=draft.optionIndex===index;
    if(option.cardId||option.payment?.cardId){const id=option.cardId??option.payment.cardId;if(owned.has(id)&&pending.choice.kind!=='keep-tool')return '';return cards.get(id)?materialCard(cards.get(id),selected,disabled,'option',{index},option.payment?'作为费用弃掉':pending.choice.kind==='keep-tool'?'只保留这件道具':'') : '';}
    if(option.goodsId||option.goodId){
      const id=option.goodsId??option.goodId;
      if(pending.choice.kind==='tool-goods-draw'&&self?.refined){
        return stockQualityOptions(self,id).map(({count,refined})=>goodsObject(id,selected&&draft.refined===refined,disabled,'option',
          {index,refined},`${refined?'精制':'普通'}${count}件`)).join('');
      }
      return goodsObject(id,selected,disabled,'option',{index},option.refined===undefined?'':option.refined?'精制':'普通');
    }
    if(option.fromGoodsId)return chooseAction('native-select',`${renderGoodsIcon(option.fromGoodsId)}<span>全部${goodName(option.fromGoodsId)} →</span>${renderGoodsIcon(option.toGoodsId)}<strong>${goodName(option.toGoodsId)}</strong>`,{type:'option',index},disabled,`hy-material-exchange${selected?' is-selected':''}`);
    const label=optionLabel?.(option)??(option.targetId?name(option.targetId):option.kind==='silver'?'支付1两':option.borrow!==undefined?option.borrow?'借用一次':'不借用':option.branch?pending.choice.kind==='benefit-branch'?option.branch==='draw'?'自己抽2张':'自己取得货物':pending.choice.kind==='tribute-branch'?option.branch==='pay'?'付给发动者2两':'让发动者抽2张':option.branch==='draw'?'自己补至5张':'对方弃至3张':'选择此项');
    return chooseAction('native-select',`${option.kind==='silver'||option.branch==='pay'?'<span class="hy-material-coin">两</span>':option.branch==='draw'?renderCardBack():''}<strong>${esc(label)}</strong>`,{type:'option',index},disabled,`hy-material-branch${selected?' is-selected':''}`);
  }).join('');
}

export function renderNativeWork({pending,game,selfId,draft,step=0,short=false,narrow=false,name,canChoose,readyOverride=true,costOverride=null,borrowPreview=null}){
  const context=decisionContext(pending,game,selfId,name),face=context.source;
  const source=pending.sourceCards?.find(card=>card.definitionId===face?.id)??(face?{definitionId:face.id}:pending.sourceCards?.[0]);
  const sourceArt=source?renderCard(source,{interactive:false,configuration:game.configuration}):renderCardBack();
  const ready=(pending.auction?true:nativeChoiceReady(pending,draft))&&readyOverride;
  const summary=borrowPreview|| (pending.auction?`整组拍品${pending.pool?.length?` · ${pending.pool.length}张牌`:""} · 当前最高${pending.auction.highestBid}两${pending.auction.highestBidderId?'（'+name(pending.auction.highestBidderId)+'）':''}`:nativeSelectionText(pending,game,draft,name));
  let cost=context.cost;
  const model=choiceModel(pending),actor=game.players.find(player=>player.id===pending.actorId);
  let effect=face?.summary??context.reason,task=context.task;
  if(['borrow-tool','borrowed-target'].includes(pending.choice?.kind)&&pending.target?.definitionId){const borrowed=getCard(pending.target.definitionId);effect=`借用${borrowed.name}：${borrowed.summary}`;if(pending.choice.kind==='borrow-tool')task=short?'点下方材料，选择本次借用。':'刚拆除的道具现在可借用一次；不安装、不另耗行动，效果费用另付。';}
  if(model?.type==='goods'&&model.raw)cost=`${pending.code==='C10'?'匠人2两已付 · ':''}本次不再耗行动 · 保留${goodsTotal(draft.goods)}件${goodsTotal(draft.goods)>model.ordinaryCapacity&&model.temporaryFee?`须另付临时格${model.temporaryFee}两`:'不另付银两'}。`;
  if(pending.choice?.kind==='draft-good')cost=`发动已用1行动 · 本次取1件${actor&&goodsTotal(actor.goods)>=actor.ordinaryCapacity&&!actor.temporaryOccupied?'须付临时格2两':'不付银两'}。`;
  if(pending.choice?.kind==='sell-stock'&&goodsTotal(draft.goods))task=`出售${goodsTotal(draft.goods)}件，取得${goodsTotal(draft.goods)*2}两。`;
  if(pending.choice?.kind==='sell-goods'&&goodsTotal(draft.goods)){const trade=pending.sourceCards?.find(card=>getCard(card.definitionId).category==='goods');if(trade)task=`出售3件，取得${getCard(trade.definitionId).sellSilver+2*game.bookLayers}两。`;}
  if(!pending.code?.startsWith('T')&&!['retain-goods','draft-good'].includes(pending.choice?.kind)&&pending.code!=='C10')cost='发动已用1行动 · 本次选择不再消耗行动。';
  if(pending.code?.startsWith('T')&&!['retain-goods','tool-search-payment','tool-payment-good','tool-goods-draw','tool-payment-silver','tool-buy-good'].includes(pending.choice?.kind))cost='激活已用1行动 · 本次选择不再消耗行动。';
  const borrowed=pending.kind==='tool'&&pending.sourceCards?.some(card=>getCard(card.definitionId).sourceCode==='M08');
  if(borrowed&&pending.choice?.kind==='tool-exchange')cost='术士1行动已用 · 借用不再耗行动。';
  const targetId=pending.borrowedTargetId??pending.targetId??(game.players.length===2?game.players.find(player=>player.id!==pending.ownerId)?.id:null),targetSeat=game.players.findIndex(player=>player.id===targetId)+1;
  const outcome=short&&pending.choice?.kind==='tool-exchange'?`与${targetSeat}席各换1件；临时格不重复收费。`:context.outcome;
  if(short&&!borrowed&&pending.choice?.kind!=='retain-goods'){
    const costs={
      'tool-search-payment':'已用1行动；另付1两或弃1手牌取得所搜牌。',
      'tool-payment-good':'已用1行动；弃所选牌取1货，新占临时格付2两。',
      'tool-goods-draw':'已用1行动；交回所选1货，抽1牌。',
      'tool-payment-silver':'已用1行动；弃所选牌，得2两。',
      'tool-buy-good':'已用1行动；付2两取1货，新占临时格付2两。',
      'artisan-good':'已付1行动和2两；新占临时格另付2两。',
    };
    cost=costs[pending.choice?.kind]??cost.replace('发动已用1行动 · 本次选择不再消耗行动。','已用1行动；这次选择不计步。').replace('激活已用1行动 · 本次选择不再消耗行动。','已用1行动；这次选择不计步。');
  }
  if(short&&model?.type==='goods'&&model.raw)cost=`${pending.code==='C10'?'已付1行动和2两':'已计步'}；${goodsTotal(draft.goods)>model.ordinaryCapacity&&model.temporaryFee?`临时格付${model.temporaryFee}两`:'无额外费用'}。`;
  if(costOverride)cost=costOverride;
  const auctionSummary=pending.auction?`<span class="hy-auction-full">${esc(summary)}</span><span class="hy-auction-brief">最高${pending.auction.highestBid}两${pending.auction.highestBidderId?' · '+(game.players.findIndex(player=>player.id===pending.auction.highestBidderId)+1)+'席':''}</span>`:esc(summary);
  let body=`<p class="hy-work-effect">${esc(effect)}</p><p class="hy-work-preview">${esc(ready||nativeExchangeState(pending,draft)?summary:task)}</p><p class="hy-work-cost">${esc(cost)}</p>`,actions='';
  if(!canChoose&&pending.actorId!==selfId){
    body=`<p class="hy-work-effect">${esc(effect)}</p>${pending.auction?`<p class="hy-work-preview">${auctionSummary}</p>`:''}<p>等待${esc(name(pending.actorId))}完成这一步。</p>`;
  }else if(pending.auction){
    const bid=pending.decision.options?.find(option=>option.type==='bid'),amount=draft.amount??bid?.minimum;
    body=`<div class="hy-auction-context"><p class="hy-work-effect">${esc(effect)}</p><p class="hy-work-preview">${auctionSummary}</p><p class="hy-work-cost">你有${actor?.silver??0}两；报价不扣款，成交付最终报价。</p></div>${bid?`<div class="hy-native-bid">${action('native-bid-adjust','−',{delta:-1},!canChoose||amount<=bid.minimum)}<label><input id="hy-native-bid-amount" aria-label="本次报价" type="number" inputmode="numeric" min="${bid.minimum}" max="${bid.maximum}" step="1" value="${amount}" ${!canChoose?'disabled':''}>两</label>${action('native-bid-adjust','＋',{delta:1},!canChoose||amount>=bid.maximum)}<small>${bid.minimum}～${bid.maximum}两</small></div>`:''}`;
    actions=(bid?action('native-bid','确认报价',{},!canChoose,'hy-primary-action'):'')+action('pass-bid','放弃本次竞价',{},!canChoose);
  }else{
    actions=action('native-confirm',pending.code==='C06'?'确认换货':'确认选择',{},!canChoose||!ready,'hy-primary-action')+action('native-reset','重新选择',{},!canChoose);
  }
  const borrowedLabel=pending.choice?.kind==='borrowed-target'&&pending.target?.definitionId?` · 借${getCard(pending.target.definitionId).name}`:'';
  const visual = face ? `<button type="button" class="hy-source-reader" data-detail-id="${esc(face.id)}" aria-label="阅读${esc(face.name)}完整牌文">${sourceArt}</button>` : sourceArt;
  return tablePrompt({visual, title:esc(face?.name ?? '当前牌') + esc(borrowedLabel),
    context:esc(pending.actorId === selfId ? '轮到你' : name(pending.actorId))+' · '+esc(context.owner),
    description:body, actions, kind:'resolve', step:esc(pending.choice?.kind ?? 'auction')});
}
