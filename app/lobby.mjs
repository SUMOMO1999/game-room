import { api, normalizeCode, rememberMembership, recentSeats, forgetMembership } from './room-client.mjs';
import { OUTPOST_OWNER_KEY, outpostKey, loadAccount, accountState, accountGeneration, onAccountChange, logoutAccount, watchAccountLifecycle, reauthenticationHref } from './account-client.mjs';
import { roomPhaseLabel, exitConsequence, createExitRequest, historyOutcome, historyPoints, historyBalanceLabel,historyParksRating } from './lobby-model.mjs';
import { gamePath } from './entry-path.mjs';
import { gameName, roomHref, gameDetails } from './game-routing.mjs';
import { gamePresentation, gamePresentations, creatableGamePresentations } from './games/catalog.mjs';
import { gameIllustrationSvg } from './practice-hub.mjs';
const $=id=>document.getElementById(id);
const raw=new URLSearchParams(location.search).get('room');
const incoming=/^\d{6}$/.test(raw || '')?raw:'';
if(incoming) $('join-code').value=incoming;
const loginFailure=new URLSearchParams(location.search).get('login');
if(loginFailure==='retry') notice('登录未完成或链接已过期，请重新登录。');
else if(loginFailure==='verify') notice('登录尚未通过账号核验。可先重新验证账号，再返回登录棋牌室。');
else if(loginFailure==='unavailable') notice('登录服务暂时不可用，请稍后重试。');
else if(loginFailure==='account') notice('登录账号与当前棋牌账号不同。请先退出棋牌室，再切换账号。');
const returnTo=incoming?`/?room=${incoming}`:'/';
$('account-login').href=gamePath(`/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
function notice(message) { $('lobby-notice').textContent=message;$('lobby-notice').hidden=false; }
function go(seat) { location.href=roomHref(seat.roomCode,seat.view?.gameType || seat.gameType); }
function historyScore(item,points) {const kind=gamePresentation(item.game).scoreKind;return kind==='outcome'?'仅记录胜负':kind==='score'?(Number.isSafeInteger(points)?`${points} 分`:'本局未计分'):historyPoints(points);}
let renderedGeneration=-1;
let exitState=null;
let historySequence=0,historyCursor=null,historyLoading=false,historyRefreshQueued=false;
let invitationCheckedGeneration=-1;
const historySeen=new Set();
const privateRequests=new Set(),entrySubmissions=new Map();
let entrySubmissionSequence=0;
let privateReady=false,privateEpoch=0;
const privateLive=(generation,epoch)=>privateReady && !document.hidden && generation===accountGeneration() && epoch===privateEpoch;
async function privateApi(path,options={}) {
  const controller=new AbortController();privateRequests.add(controller);
  try {return await api(path,{...options,signal:controller.signal});}
  finally {privateRequests.delete(controller);}
}
function cancelPrivateWork() {
  for(const controller of privateRequests) controller.abort();
  privateRequests.clear();
  for(const submission of entrySubmissions.values()) submission.button.disabled=false;
  entrySubmissions.clear();
  // A cancelled response may follow a committed write. Keep the original
  // fingerprint/requestId; restoration only reads state and recent rooms.
}
function concealLobby() {
  privateReady=false;privateEpoch++;
  cancelPrivateWork();
  $('lobby-name-field').hidden=true;
  $('lobby-forms').hidden=true;$('recent-list').replaceChildren();$('recent-section').hidden=true;
  $('create-name').value='';$('join-name').value='';clearHistory();exitState=null;
  if($('lobby-exit-dialog').open) $('lobby-exit-dialog').close();
  $('lobby-exit-title').textContent='';$('lobby-exit-description').textContent='';$('lobby-exit-status').textContent='';
}
function suspendLobby() {
  concealLobby();$('account-panel').hidden=false;
  document.body.dataset.lobbyAuth='checking';
  $('lobby-workspace').hidden=true;$('lobby-loading').hidden=false;
  $('wordbank-link').hidden=true;
  $('account-heading').textContent='来一局。';$('account-description').textContent='正在载入大厅…';
  for(const id of ['account-login','account-reauth','account-logout','account-retry']) $(id).hidden=true;
}
async function checkIncomingInvitation() {
  if(!privateReady || !incoming || accountState().mode==='legacy' || !accountState().authenticated) return;
  const generation=accountGeneration(),epoch=privateEpoch;
  if(invitationCheckedGeneration===generation) return;
  invitationCheckedGeneration=generation;
  try {await privateApi(`/api/rooms/${incoming}`);}
  catch(error) {
    if(!privateLive(generation,epoch)) return;
    if(error.status===404) {
      notice(`邀请的房间 ${incoming} 已关闭或到期，请向朋友获取新的房间号。`);
      if($('join-code').value===incoming) $('join-code').value='';
    } else if(error.status===503) {invitationCheckedGeneration=-1;notice('暂时无法核对邀请房间，请稍后重试。');}
  }
}
function dateText(value) {
  return Number.isFinite(value) && value>0 ? new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(value) : '';
}
function clearHistory() {
  historySequence++;historyLoading=false;historyRefreshQueued=false;historyCursor=null;historySeen.clear();
  $('history-list').replaceChildren();$('history-stats').textContent='';$('history-section').hidden=true;
  $('history-more').hidden=true;$('history-status').textContent='';
}
function renderExit() {
  if(!exitState) return;
  $('lobby-exit-title').textContent=`退出房间 ${exitState.seat.roomCode}？`;
  $('lobby-exit-description').textContent=exitConsequence(exitState.view.phase,{role:exitState.view.selfRole,
    gameType:exitState.view.gameType,playerCount:exitState.view.matchPlayers?.length || exitState.view.players?.length});
}
async function prepareExit(seat,button) {
  if(!privateReady) return;
  const generation=accountGeneration(),epoch=privateEpoch;button.disabled=true;
  try {
    const data=await privateApi(`/api/rooms/${seat.roomCode}`,{token:seat.token});
    if(!privateLive(generation,epoch)) return;
    if(data.view?.selfId!==seat.playerId) throw Object.assign(new Error('原来的座位已失效，请重新进入房间。'),{status:403,code:'SEAT_REQUIRED'});
    exitState={seat,view:data.view,body:null,generation,epoch};renderExit();
    $('lobby-exit-status').textContent='';$('lobby-exit-confirm').disabled=false;
    $('lobby-exit-dialog').showModal();
  } catch(error) {
    if(!privateLive(generation,epoch)) return;
    notice(error.message);
    if(error.status===404 || error.code==='SEAT_REQUIRED') {forgetMembership(seat.roomCode,seat.playerId);button.closest('.recent-seat').remove();$('recent-section').hidden=!$('recent-list').children.length;}
  } finally {button.disabled=false;}
}
async function loadHistory(append=false) {
  const state=accountState();
  if(!privateReady || state.mode==='legacy' || !state.authenticated) return;
  if(historyLoading) {if(!append) historyRefreshQueued=true;return;}
  const sequence=++historySequence,generation=accountGeneration(),epoch=privateEpoch;historyLoading=true;
  $('history-section').hidden=false;$('history-status').textContent='正在读取…';$('history-retry').hidden=true;$('history-more').disabled=true;
  try {
    const query=new URLSearchParams({limit:'10',...(append && historyCursor?{cursor:historyCursor}:{})});
    const data=await privateApi(`/api/history?${query}`);
    if(sequence!==historySequence || !privateLive(generation,epoch)) return;
    if(!append) {$('history-list').replaceChildren();historySeen.clear();}
    for(const item of data.items || []) {
      if(!item || typeof item.matchId!=='string' || historySeen.has(item.matchId)) continue;
      historySeen.add(item.matchId);
      const row=document.createElement('details');row.className='history-match';
      const summary=document.createElement('summary'),title=document.createElement('strong'),time=document.createElement('span');
      title.textContent=`${gameName(item.game)} · ${historyOutcome(item)}`;time.textContent=dateText(item.endedAt);summary.append(title,time);
      const meta=document.createElement('p');meta.textContent=`房间 ${item.roomCode} · ${historyScore(item,item.self?.score ?? item.self?.remainingPoints)}${historyBalanceLabel(item.self)?` · ${historyBalanceLabel(item.self)}`:''}${item.game==='parks' && historyParksRating(item.self)?` · ${historyParksRating(item.self)}`:''}`;
      const players=document.createElement('ul');
      for(const player of item.players || []) {const li=document.createElement('li');li.textContent=`${player.nickname || '朋友'} · ${historyOutcome({game:item.game,reason:item.reason,status:item.status,self:{outcome:player.outcome}})} · ${historyScore(item,player.score ?? player.remainingPoints)}${historyBalanceLabel(player)?` · ${historyBalanceLabel(player)}`:''}`;players.append(li);}
      row.append(summary,meta,players);$('history-list').append(row);
    }
    const stats=data.stats || {};const count=key=>Number.isSafeInteger(stats[key]) && stats[key]>=0?stats[key]:0;
    $('history-stats').textContent=`近 ${data.retentionDays || 180} 天：${count('completed')} 局完成 · ${count('wins')} 胜 · ${count('draws')} 平 · ${count('losses')} 负${count('aborted')?` · ${count('aborted')} 局中止`:''}`;
    historyCursor=typeof data.nextCursor==='string'?data.nextCursor:null;
    $('history-more').hidden=!historyCursor;
    $('history-status').textContent=historySeen.size?'点开一局查看结果。中止局按对应玩法处理；414主动离席会记赔分。':'还没有战绩。玩完的结果会留在这里。';
  } catch(error) {
    if(sequence!==historySequence || !privateLive(generation,epoch)) return;
    $('history-status').textContent=error.message;$('history-retry').hidden=false;
  } finally {if(sequence===historySequence) {
    historyLoading=false;$('history-more').disabled=false;
    if(historyRefreshQueued) {historyRefreshQueued=false;loadHistory(false);}
  }}
}
function drawAccount() {
  const current=accountState();
  if(document.hidden || ['checking','paused'].includes(current.verification)) {suspendLobby();return;}
  const changed=renderedGeneration!==accountGeneration();
  if(changed && privateReady) concealLobby();
  const restored=!privateReady;renderedGeneration=accountGeneration();
  const state=accountState(),legacy=state.mode==='legacy';
  refreshGameChoices(state);
  privateReady=legacy || state.authenticated;
  $('lobby-forms').hidden=!(legacy || state.authenticated);
  document.body.dataset.lobbyAuth=privateReady?'member':'guest';
  $('lobby-name-field').hidden=!privateReady;
  $('account-panel').hidden=false;
  $('account-login').hidden=state.authenticated || !state.loginReady || (state.failureStatus===503);
  $('account-logout').hidden=!state.authenticated;
  $('account-retry').hidden=state.failureStatus!==503;
  const reauth=reauthenticationHref();
  $('account-reauth').hidden=state.authenticated || state.failureStatus===503 || !reauth;
  $('account-reauth').href=reauth || '#';
  $('account-heading').textContent=state.authenticated?`来一局，${state.profile?.nickname || '新朋友'}`:state.failureStatus===503?'暂时连不上登录服务。':'来一局。';
  $('account-description').textContent=state.authenticated
    ?'选个游戏，或输入朋友的房间号。'
    :state.failureStatus===503?'请稍后重试，你在房间的座位会保留。':state.loginReady
      ?`使用原日历账号，无需重新注册。${reauth?'若登录仍失败，请在 Agora 完成账号验证后返回，再登录棋牌室。':''}`
      :'登录入口正在准备，请稍后再来。';
  $('environment-note').textContent=legacy?'当前为本机房间预览。远程朋友入口将在部署后提供。':state.mode==='mock'?'本机隔离预览 · 使用虚构身份。':'与 Agora 共用账号，棋牌昵称与房间分别管理。';
  // Reveal only the catalog returned by a completed account check. Unknown
  // feature flags must never paint the smaller anonymous layout first.
  $('lobby-loading').hidden=true;$('lobby-workspace').hidden=false;
  $('recent-list').replaceChildren();$('recent-section').hidden=true;
  if(!legacy && !state.authenticated) {
    concealLobby();return;
  }
  if(!legacy) for(const id of ['create-name','join-name']) if(changed || !$(id).value) $(id).value=state.profile?.nickname || '';
  if(!$('create-name').value.trim())$('lobby-name-field').open=true;
  $('recent-description').textContent=legacy?'恢复这台设备保存的座位。':'恢复这个账号的座位，换设备也可以接着玩。';
  for(const seat of (legacy?recentSeats():state.recentRooms || [])) {
    const row=document.createElement('div');row.className='recent-seat';
    const label=document.createElement('div');label.className='recent-room-label';
    const retired=seat.gameType==='parks' && !state.parksEnabled;
    const status=retired?'已下架':roomPhaseLabel(seat.phase)+(seat.selfRole==='spectator'?' · 观战':'');
    const title=document.createElement('strong');title.textContent=`${gameName(seat.gameType)} · 房间 ${seat.roomCode} · ${status}`;
    const info=document.createElement('span');info.textContent=`${seat.name || '我的座位'}${seat.playersCount?` · ${seat.playersCount} 人`:''}${seat.expiresAt?` · 保留至 ${dateText(seat.expiresAt)}`:''}`;label.append(title,info);
    const controls=document.createElement('div');controls.className='recent-room-controls';
    const button=document.createElement('button');button.className='secondary-button';button.textContent='进入房间 ↗';
    const leave=document.createElement('button');leave.className='text-button';leave.textContent='退出房间';
    if (!retired) controls.append(button);
    controls.append(leave);row.append(label,controls);$('recent-list').append(row);
    leave.addEventListener('click',()=>prepareExit(seat,leave));
    if (retired) continue;
    button.addEventListener('click',async()=>{
      if(!privateReady) return;
      const generation=accountGeneration(),epoch=privateEpoch;button.disabled=true;
      try { const data=await privateApi(`/api/rooms/${seat.roomCode}`,{token:seat.token});if(!privateLive(generation,epoch)) return;
        const restored=legacy?rememberMembership({...seat,view:data.view},seat.name):{roomCode:seat.roomCode,playerId:data.view.selfId,view:data.view};go(restored);
      } catch(error) {if(!privateLive(generation,epoch)) return;notice(error.message);if(error.status===404 || error.code==='SEAT_REQUIRED' || legacy && error.status===401) {forgetMembership(seat.roomCode,seat.playerId);row.remove();$('recent-section').hidden=!$('recent-list').children.length;} else button.disabled=false;}
    });
  }
  $('recent-section').hidden=!$('recent-list').children.length;
  if(legacy) clearHistory();else {if(changed || restored) loadHistory();checkIncomingInvitation();}
}
async function enter(form,join) {
  const state=accountState();if(!privateReady || state.mode!=='legacy' && !state.authenticated) {notice('请先完成登录核验。');return;}
  if (!join && $('create-game').value === 'last-hand') {
    // Honour the table launcher's verified upgrade path for installed practice caches.
    location.assign(gamePath('/last-hand.html?play=friends'));
    return;
  }
  if (!join && $('create-game').value === 'noname') {
    if (state.nonameEnabled) location.assign(gamePath('/noname.html'));
    return;
  }
  if(entrySubmissions.has(form)) return;
  const button=form.querySelector('button[type=submit]'),name=$('create-name').value.trim(),code=normalizeCode($('join-code').value);
  if(!name || [...name].length>16) {notice('昵称需要 1～16 个字。');$('lobby-name-field').open=true;$('create-name').focus();return;}
  if(join && !/^\d{6}$/.test(code)) {notice('请填写六位房间号。');return;}
  const generation=accountGeneration(),epoch=privateEpoch;button.disabled=true;$('lobby-notice').hidden=true;
  const gameType=join?undefined:$('create-game').value;
  const role=join?$('join-role')?.value || 'player':undefined;
  if(!join) gameDetails(gameType);
  const fingerprint=JSON.stringify({name,code:join?code:null,...(!join?{gameType}:{role})});
  if(form.requestFingerprint!==fingerprint) {form.requestFingerprint=fingerprint;form.requestId=crypto.randomUUID();}
  const submission={sequence:++entrySubmissionSequence,button,generation,epoch,navigating:false};entrySubmissions.set(form,submission);
  const live=()=>entrySubmissions.get(form)===submission && privateLive(generation,epoch);
  try {const data=await privateApi(join?`/api/rooms/${code}/join`:'/api/rooms',{method:'POST',body:{name,...(!join?{gameType}:{role}),...(state.mode!=='legacy'?{requestId:form.requestId}:{})}});
    if(!live()) return;
    go(state.mode==='legacy'?rememberMembership(data,name):data);
    submission.navigating=true;form.requestId=null;form.requestFingerprint=null;
  } catch(error) {if(!live()) return;notice(error.message);}
  // Navigation is asynchronous. Keep a confirmed entry busy until this page
  // leaves so a second click cannot create another room with a fresh requestId.
  finally {if(entrySubmissions.get(form)===submission && !submission.navigating) {entrySubmissions.delete(form);button.disabled=false;}}
}
$('create-form').addEventListener('submit',event=>{event.preventDefault();enter(event.currentTarget,false);});
function updateCreateGame() {
  const selected = $('create-game').value;
  const launcher = selected === 'noname';
  const banks = $('wordbank-link');
  if (banks) {
    const relay = selected === 'sketch-relay' || !accountState().drawingEnabled;
    banks.hidden = !accountState().drawingEnabled && !Array.from($('create-game').options).some(item=>item.value==='sketch-relay');
    banks.href = relay ? './words.html?game=sketch-relay' : './words.html';
    banks.textContent = relay ? '画画传话 · 题库 ↗' : '词库 · 你画我猜 / 画画传话 ↗';
  }
  $('noname-launch-row').hidden = !launcher;
  $('create-form').closest('.create-card').hidden = launcher;
  const practice = $('selected-practice');
  practice.hidden = launcher;
  for (const card of $('lobby-games').children) {
    if (card.tagName === 'BUTTON') card.setAttribute('aria-pressed', String(card.dataset.game === selected));
  }
  if (launcher) return;
  const game=gameDetails(selected);
  $('create-game-description').textContent=`${game.name} · ${game.minPlayers===game.maxPlayers?game.minPlayers:`${game.minPlayers}～${game.maxPlayers}`} 人 · ${gamePresentation($('create-game').value).createHint}`;
  practice.href=`./${gamePresentation($('create-game').value).practicePage}`;practice.setAttribute('aria-label',`${game.name}先练一局`);practice.textContent=`练习${game.name} ↗`;
  $('create-form').querySelector('button[type=submit]').textContent=`创建${game.name}房间 →`;
}
function refreshGameChoices(state) {
  const select = $('create-game');
  const previousGameChoice = select.value;
  const roomGames = creatableGamePresentations(state);
  const soloGames = gamePresentations().filter(game => game.route === null);
  const launchers = state.nonameEnabled ? [{ gameType: 'noname', name: '三国杀', playerLabel: '联机对战' }] : [];
  const selectableGames = [...roomGames, ...launchers];
  const menuGames = [...roomGames, ...soloGames, ...launchers];
  select.replaceChildren(...selectableGames.map(game => {
    const option = document.createElement('option');
    option.value = game.gameType;
    option.textContent = game.name;
    return option;
  }));
  select.value = selectableGames.some(game => game.gameType === previousGameChoice)
    ? previousGameChoice : selectableGames[0].gameType;

  const picker = $('lobby-games');
  if (picker.children.length !== menuGames.length ||
      menuGames.some((game, index) => picker.children[index].dataset.game !== game.gameType)) {
    picker.replaceChildren(...menuGames.map(game => {
      const solo = game.route === null;
      const card = document.createElement(solo ? 'a' : 'button');
      card.className = 'lobby-game';
      card.dataset.game = game.gameType;

      const art = document.createElement('span');
      art.className = 'lobby-game-art';
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = gameIllustrationSvg(game.gameType);

      const caption = document.createElement('span');
      const title = document.createElement('strong');
      const players = document.createElement('small');
      title.textContent = game.name;
      if (solo) {
        players.textContent = '单人';
        if(game.gameType==='outpost'){
          try {
            if(localStorage.getItem(OUTPOST_OWNER_KEY)===accountState().userKey && accountState().userKey) {
              players.textContent = '准备中';
              const worker=navigator.serviceWorker?.controller;
              if(worker){
                const pipe=new MessageChannel();
                pipe.port1.onmessage=event=>{pipe.port1.close();players.textContent=event.data?.ready?'可离线':'单人';};
                worker.postMessage({kind:'outpost-status'},[pipe.port2]);
              }else players.textContent='单人';
            }
          } catch {players.textContent='单人';}
        }
        card.href = gamePath('/' + game.practicePage);
      } else {
        players.textContent = game.playerLabel ||
          `${game.minPlayers === game.maxPlayers ? game.minPlayers : `${game.minPlayers}～${game.maxPlayers}`} 人`;
        card.type = 'button';
        card.addEventListener('click', () => {
          select.value = game.gameType;
          updateCreateGame();
        });
      }
      caption.append(title, players);
      card.append(art, caption);
      return card;
    }));
  }
  updateCreateGame();
}
$('create-game').addEventListener('change',updateCreateGame);
$('join-form').addEventListener('submit',event=>{event.preventDefault();enter(event.currentTarget,true);});
$('create-name').addEventListener('input',()=>{$('join-name').value=$('create-name').value;});
$('create-name').addEventListener('invalid',()=>{$('lobby-name-field').open=true;$('create-name').focus();notice('请先填一个 1～16 字的昵称。');});
$('account-retry').addEventListener('click',()=>accountLifecycle.refresh());
$('account-logout').addEventListener('click',async()=>{
  let dirty=false;
  try {dirty=JSON.parse(localStorage.getItem(outpostKey(accountState().userKey)))?.dirty;}catch{}
  if(dirty&&!window.confirm('荒原哨站有进度只存在本机。退出后，需要用同一账号登录这台设备才能继续同步。确定退出？'))return;
  try {await logoutAccount();drawAccount();notice('已退出棋牌室，房间座位会保留。');} catch(error) {notice(error.message);}});
$('lobby-exit-cancel').addEventListener('click',()=>{$('lobby-exit-dialog').close();exitState=null;});
$('lobby-exit-confirm').addEventListener('click',async()=>{
  const pending=exitState;if(!pending || !privateLive(pending.generation,pending.epoch)) return;
  const button=$('lobby-exit-confirm');button.disabled=true;
  try {
    pending.body ||= createExitRequest(pending.view,crypto.randomUUID());
    const data=await privateApi(`/api/rooms/${pending.seat.roomCode}/actions`,{method:'POST',token:pending.seat.token,body:pending.body});
    if(pending!==exitState || !privateLive(pending.generation,pending.epoch)) return;
    if(!data.left) throw new Error('退出结果暂时无法确认，请重试。');
    forgetMembership(pending.seat.roomCode,pending.seat.playerId);$('lobby-exit-dialog').close();exitState=null;
    notice('已退出房间。最后一位玩家退出后，房间会自动关闭。');
    if(accountState().mode==='legacy') drawAccount();else await loadAccount();
  } catch(error) {
    if(pending!==exitState || !privateLive(pending.generation,pending.epoch)) return;
    $('lobby-exit-status').textContent=error.message;
    if(error.status===409) {
      try {const data=await privateApi(`/api/rooms/${pending.seat.roomCode}`,{token:pending.seat.token});
        if(pending===exitState && privateLive(pending.generation,pending.epoch)) {pending.view=data.view;pending.body=null;renderExit();$('lobby-exit-status').textContent='房间刚刚更新，请重新确认退出。';}}
      catch(failure) {if(pending===exitState && privateLive(pending.generation,pending.epoch)) $('lobby-exit-status').textContent=failure.message;}
    }
  } finally {button.disabled=false;}
});
$('history-more').addEventListener('click',()=>loadHistory(true));
$('history-retry').addEventListener('click',()=>loadHistory(false));
$('history-refresh').addEventListener('click',()=>loadHistory(false));
onAccountChange(drawAccount);
const accountLifecycle=watchAccountLifecycle({onSuspend:suspendLobby,onVerified:()=>{if(!privateReady && accountState().authenticated) drawAccount();},onError:error=>notice(error.message)});
accountLifecycle.refresh();
window.addEventListener('pageshow',event=>{if(event.persisted) cancelPrivateWork();});
