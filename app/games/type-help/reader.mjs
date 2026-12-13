import {accountState, loginHref, onAccountChange, watchAccountLifecycle, INVESTIGATION_OWNER_KEY, reportAuthFailure} from '../../account-client.mjs';
import {investigationSync} from './cloud-save.mjs';
import {entryStorageKey} from '../../entry-path.mjs';
import {mountGameViewport} from '../../platform/room-viewport.mjs';

const shelf = document.getElementById('library');
const desk = document.getElementById('desk');
const notice = document.getElementById('notice');
const play = document.getElementById('play');
const status = document.getElementById('status');
const download = document.getElementById('download');
const releases = new Set([
  '9a12b587f3f89a30c52974a9c99fc53c09511b46ac7ab40c3111df19c15b8c03',
  '66b01ec4ede3cbdec49b2ff1c3af657137a47d5ffbfb5f922a6af4638f12698f',
  '6098dab96a5cb48e2065bc7abb0710234b2d5fc5608804f1add00b0193a84d8a',
  'fb5cccdc777f04c5aff850b1893ec275c1d1a8d1aefb930929443764cc8ec417',
  '05dcd301f44a2d108a673982e57b6eed89a363e4749512c0f27ce22f610addfb',
  '7d3ac753922d91514d95327a8944fd4e9d19d62669e1726ec9269fd0c5631541',
  '9d226cca4fa1a771efc2499e48b2a49d1478b1fda5b038d771a4d0c093395ede',
  '3331a139caf2d1852dc75253f94938369eb83c57d8f866849f8b3fe87ba3d8af',
  '73dbe17767758e0836e25f424f427cef666ae702448f73293e042365d81070c1',
  '529e6f49c31795b22bafb165dfbb6debc09e2712e97980979d3287885c266f38',
]);
const prefix = entryStorageKey('type-help.v1');
let owner = null;
let nickname = null;
let running = null;
let busy = false;
let revision = 0;
let sync = null;
let cancelChoice = null;
// Older saved editions use the shell notice until their notebook can display sync.
function showSaveStatus(message) {
  const inline = !!running?.inlineStatus;
  const routine = message === '已同步' || message === '正在同步…' || message === '离线 · 本机保存';
  const inFrame = inline && (routine || running.saveAlerts);
  notice.textContent = inFrame ? '' : message;
  if (running) running.saveMessage = message;
  if (inline) running.port.postMessage({kind:'save-status', text:inFrame ? message : '', routine});
}

// Only the top-level document can measure the part covered by a phone keyboard.
// Keep the frame full-size and send the visible edges to its editor.
function syncEditorViewport() {
  const game = running;
  if (!game?.started) return;
  const view = window.visualViewport;
  const rect = game.frame.getBoundingClientRect();
  const typing = game.editing && view && Math.abs(view.scale - 1) < .025;
  const top = typing ? Math.max(0, Math.min(rect.height, view.offsetTop - rect.top)) : 0;
  const bottom = typing ? Math.max(0, rect.bottom - view.offsetTop - view.height) : 0;
  if (rect.height > 0) {
    const style = getComputedStyle(document.documentElement);
    const safe = ['left','right','bottom','top'].map(edge => parseFloat(style.getPropertyValue('--desk-safe-'+edge)) || 0);
    game.port.postMessage({kind:'editor-viewport', safe, top:top / rect.height, bottom:Math.min(1,bottom / rect.height)});
  }
}
const viewport = mountGameViewport({window, document, sync:syncEditorViewport, recoveryDelays:[80,300,650]});
function chooseInvestigation() {
  const choices = document.getElementById('save-choices');
  choices.hidden = false;
  status.textContent = '本机和云端各有一份进度，接着玩哪一份？';
  return new Promise(resolve => {
    const finish = value => {choices.hidden = true; cancelChoice = null; resolve(value);};
    choices.querySelector('[data-local]').onclick = () => finish(true);
    choices.querySelector('[data-cloud]').onclick = () => finish(false);
    cancelChoice = () => finish(false);
  });
}

function clearDownload() {
  if (download.hasAttribute('href')) URL.revokeObjectURL(download.href);
  download.removeAttribute('href');
  download.hidden = true;
}
download.onclick = () => { download.hidden = true; };

function savedIdentity() {
  try {
    const last = JSON.parse(localStorage.getItem(INVESTIGATION_OWNER_KEY));
    if (/^[a-f0-9]{64}$/.test(last?.userKey) && typeof last.nickname === 'string') return last;
  } catch { /* The browser may have cleared local data. */ }
  return null;
}

async function fileShelf(ownerKey, edition) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(prefix, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('editions');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('editions', edition ? 'readwrite' : 'readonly');
      const store = tx.objectStore('editions');
      const request = edition ? store.put(edition,ownerKey) : store.get(ownerKey);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

async function prepareShell() {
  const serviceWorkers = navigator.serviceWorker;
  if (!serviceWorkers || !('caches' in window)) return false;
  const registration = await serviceWorkers.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const workerURL = new URL('./sw.js',location.href).href;
  return new Promise(resolve=>{
    let reply;
    const finish = ready=>{
      clearTimeout(timer);
      clearInterval(probe);
      serviceWorkers.removeEventListener('controllerchange',requestShell);
      reply?.close();
      resolve(ready);
    };
    const requestShell = ()=>{
      const worker = serviceWorkers.controller;
      if (worker?.scriptURL !== workerURL || worker.state === 'redundant') return;
      reply?.close();
      const channel = new MessageChannel();
      reply = channel.port1;
      reply.onmessage = event=>{if (event.data?.ready === true) finish(true);};
      worker.postMessage({kind:'prepare-type-help'},[channel.port2]);
    };
    const timer = setTimeout(()=>finish(false),15000);
    // A return from the old installed view may change controllers after
    // registration resolves. Retry the public-shell request until it is acknowledged.
    const probe = setInterval(requestShell,1200);
    serviceWorkers.addEventListener('controllerchange',requestShell);
    void registration.update().catch(()=>{});
    requestShell();
  });
}

async function prepareOffline(data, target, currentRevision, downloaded) {
  try {
    if (downloaded) await fileShelf(target,data);
    if (!await prepareShell() || currentRevision !== revision || owner !== target) return;
    localStorage.setItem(INVESTIGATION_OWNER_KEY,JSON.stringify({userKey:target,nickname:nickname || ''}));
    document.documentElement.dataset.offlineReady = 'true';
  } catch { /* Failure to reserve offline assets does not prevent online play. */ }
}

async function editionTag(data) {
  if (!(data instanceof ArrayBuffer) || data.byteLength > 4_000_000) return false;
  const bytes = await crypto.subtle.digest('SHA-256',data);
  const hash = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
  return releases.has(hash) ? 'W/"'+hash+'"' : null;
}

function unlockDesk() {
  sync?.close(); sync = null; cancelChoice?.();
  clearDownload();
  if (running) {
    clearTimeout(running.startTimer);
    running.release?.();
    running.port?.close();
    running.frame.remove();
    running = null;
  }
  notice.textContent = '';
  document.querySelector('body > header').hidden = false;
  shelf.hidden = false;
}

function identity(state) {
  if (state.verification !== 'verified') return null;
  return state.authenticated ? state.userKey : null;
}

async function selectOwner(state) {
  const verifiedOwner = identity(state);
  const signedOut = state.verification === 'anonymous' || state.verification === 'verified' && !verifiedOwner;
  if (signedOut) {
    ++revision;
    owner = null;
    unlockDesk();
    status.textContent = '请登录棋牌室后继续调查。';
    if (navigator.onLine !== false) location.replace(loginHref('/type-help.html'));
    return;
  }

  if (!verifiedOwner && navigator.onLine !== false && state.verification !== 'unavailable') return;
  const local = verifiedOwner ? null : (owner ? {userKey:owner,nickname} : savedIdentity());
  const next = verifiedOwner || local?.userKey;
  if (!next) {
    status.textContent = '请联网并登录后打开一次 Type Help，才能在本机离线继续。';
    play.hidden = false;
    return;
  }
  if (next === owner) {
    if (verifiedOwner && running?.started && navigator.onLine !== false) sync?.reconnect();
    else sync?.showOffline();
    if (!running && !busy && !play.hidden) await openInvestigation(revision);
    return;
  }
  const version = ++revision;
  unlockDesk();
  owner = next;
  nickname = verifiedOwner ? state.profile?.nickname : local.nickname;
  play.hidden = true;
  busy = false;
  await openInvestigation(version);
}

async function openInvestigation(version) {
  if (!owner || busy || running) return;
  play.hidden = true;
  busy = true;
  status.textContent = '正在打开调查档案…';
  try {
    const target = owner;
    const cached = await fileShelf(target).catch(() => null);
    const tag = await editionTag(cached);
    if (version !== revision) return;
    let data = tag ? cached : null;
    let downloaded = false;
    if (identity(accountState()) === target && navigator.onLine !== false) {
      // Bound the wait for headers separately. A slow but progressing download
      // must not fail just because six seconds have passed since the request.
      const controller = new AbortController();
      let timer = setTimeout(() => controller.abort(), tag ? 4000 : 15000);
      try {
        const headers = tag ? {'If-None-Match':tag} : {};
        const response = await fetch('./api/type-help/edition',{cache:'no-store',headers,signal:controller.signal});
        clearTimeout(timer);
        if (version !== revision) { controller.abort(); return; }
        if ([401,403,404].includes(response.status)) { reportAuthFailure({status:401}); return; }
        if (response.status !== 304) {
          if (!response.ok) throw new Error('档案下载失败');
          status.textContent = '正在下载调查档案…';
          timer = setTimeout(() => controller.abort(), tag ? 12000 : 90000);
          const incoming = await response.arrayBuffer();
          if (await editionTag(incoming)) { data = incoming; downloaded = true; }
        }
      } catch { /* Only the same account's verified copy can substitute. */ }
      finally { clearTimeout(timer); }
      if (!data) throw new Error('调查档案没下载完，请重试。');
    }
    if (version !== revision) return;
    if (!data) throw new Error('请联网打开一次 Type Help，以保存在这台设备。');
    if (downloaded || (identity(accountState()) === target && navigator.onLine !== false))
      void prepareOffline(data,target,version,downloaded);
    await launch(data);
  } catch (error) {
    if (version !== revision) return;
    status.textContent = error.message || '暂时无法打开调查，请重试。';
    play.hidden = false;
  } finally { if (version === revision) busy = false; }
}

function storagePrefix(ownerKey) { return prefix + ':' + ownerKey + ':'; }
function snapshot(storage, base) {
  const items = [];
  for (let i=0; i<storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(base)) items.push([key.slice(base.length), storage.getItem(key)]);
  }
  return items;
}

window.addEventListener('message', event => {
  const game = running;
  if (!game || event.source !== game.frame.contentWindow || event.origin !== 'null' ||
      event.data?.kind !== 'type-help-ready' || game.started) return;
  const base = storagePrefix(game.owner);
  try {
    if (owner !== game.owner) return;
    game.started = true;
    clearTimeout(game.startTimer);
    const state = {kind:'start', book:game.source, nickname, localStorage:snapshot(localStorage,base), sessionStorage:snapshot(sessionStorage,base)};
    game.port.onmessage = ({data}) => {
      if (running !== game) return;
      if (data?.kind === 'inline-status-ready') {
        game.inlineStatus = true;
        game.saveAlerts = data.saveAlerts === true;
        shelf.hidden = true;
        game.frame.style.visibility = '';
        status.textContent = '';
        document.querySelector('body > header').hidden = true;
        showSaveStatus(game.saveMessage ?? notice.textContent);
        return;
      }
      if (data?.kind === 'return-to-lobby') {
        document.querySelector('[data-practice-exit]').click();
        return;
      }
      if (data?.kind === 'editor-focus') {
        game.editing = data.editing === true;
        viewport.recover();
        return;
      }
      if (data?.kind === 'portable-save' && typeof data.save === 'string' && data.save.length <= 16_000_000) {
        if (owner !== game.owner) return;
        clearDownload();
        download.href = URL.createObjectURL(new Blob([data.save],{type:'application/octet-stream'}));
        download.download = 'Type-Help-'+new Date().toISOString().slice(0,10)+'.save';
        download.hidden = false;
        download.focus();
        return;
      }
      if (!(data?.area === 'localStorage' || data?.area === 'sessionStorage') ||
          typeof data.key !== 'string' || (data.value !== null && typeof data.value !== 'string')) return;
      try {
        const storage = data.area === 'localStorage' ? localStorage : sessionStorage;
        if (data.value === null) storage.removeItem(base+data.key);
        else storage.setItem(base+data.key,data.value);
        if (data.area==='localStorage' && data.key.endsWith('.saves') && data.value !== null) sync?.changed();
      } catch { showSaveStatus('存储空间不足，请在调查手记里导出存档。'); }
    };
    event.source.postMessage(state,'*',[game.peer]);
    game.source = null;
    shelf.hidden = true;
    game.frame.style.visibility = '';
  } catch {
    unlockDesk();
    status.textContent = '未能读取本机存档，请检查浏览器存储权限。';
  }
});

async function launch(data) {
  const version = revision;
  const target = owner;
  const source = new TextDecoder().decode(data);
  if (!navigator.locks) throw new Error('请使用支持保存调查的浏览器打开。');
  await navigator.locks.request(storagePrefix(target), {ifAvailable:true}, async lock => {
    if (version !== revision) return;
    if (!lock) throw new Error('这份调查已在另一个标签页打开。请先关闭那个标签页。');
    const cloud = investigationSync({owner:target,base:storagePrefix(target),
      account:()=>identity(accountState())===target ? accountState() : {authenticated:false},
      active:()=>version===revision && owner===target,notify:showSaveStatus});
    sync = cloud;
    if (identity(accountState()) === target && navigator.onLine !== false) {
      try { await cloud.open(chooseInvestigation); }
      catch (error) {
        if (version !== revision) return;
        if ([401,403].includes(error.status)) {reportAuthFailure({status:401});return;}
        cloud.showOffline();
      }
    } else cloud.showOffline();
    if (version !== revision) return;

    const frame = document.createElement('iframe');
    frame.title = 'Type Help 调查';
    frame.style.visibility = 'hidden';
    // The runtime response applies its own CSP sandbox. An iframe attribute
    // would make browsers bypass the service worker for this first navigation.
    // The start handshake still requires an opaque origin before sending data.
    frame.src = './games/type-help/runtime.html';
    const channel = new MessageChannel();
    let release;
    const closed = new Promise(resolve => { release = resolve; });
    const startTimer = setTimeout(()=>{
      if (version !== revision || running?.frame !== frame) return;
      unlockDesk();
      status.textContent = '这次没有打开档案，请重试。';
      play.hidden = false;
    },12000);
    running = {owner:target,frame,port:channel.port1,peer:channel.port2,source,release,startTimer};
    // A cached historical edition may not have an inline toolbar handshake.
    frame.onload = () => {
      if (running?.frame !== frame) return;
      if (running.started) {shelf.hidden = true;frame.style.visibility = '';}
    };
    desk.append(frame);
    await closed;
  });
}

document.querySelector('[data-practice-exit]').addEventListener('click',async event=>{
  if (!sync || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (navigator.onLine !== false && identity(accountState()) === owner) await sync.settle();
  location.replace('./');
},{capture:true});
play.onclick = () => { if (owner) void openInvestigation(revision); else void lifecycle.refresh(); };
onAccountChange(selectOwner);
const lifecycle = watchAccountLifecycle({onVerified:selectOwner,onSuspend:clearDownload,onError:()=>void selectOwner(accountState())});
window.addEventListener('offline',()=>{
  if (running) sync?.showOffline();
  else void selectOwner(accountState());
});
window.addEventListener('storage',event=>{
  if (event.key !== INVESTIGATION_OWNER_KEY || !owner || savedIdentity()?.userKey === owner) return;
  ++revision;
  owner = null;
  unlockDesk();
  status.textContent = '请联网后重新登录棋牌室。';
  play.hidden = false;
  void lifecycle.refresh();
});
void lifecycle.refresh();
if (navigator.onLine === false) void selectOwner(accountState());
