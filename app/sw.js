// Only verified public game files and the public reader shell may be cached. Private content stays in account storage.
const OFFLINE_PAGE = "<!doctype html>\n<html lang=\"zh-CN\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\"><meta name=\"theme-color\" content=\"#f5f3ec\"><title>暂时离线 · 棋牌室</title><style>html{font-family:system-ui,sans-serif;color:#15171b;background:#f5f3ec}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box}main{width:min(100%,380px)}.mark{display:grid;place-items:center;width:54px;height:68px;border-radius:8px;background:#fffaf0;border:1px solid #dedacb;font-size:40px;font-weight:700;color:#315b50}h1{font-size:25px;font-weight:500;margin:27px 0 15px}p{font-size:14px;line-height:1.9;color:#707b70}a{display:inline-block;color:#fffaf0;background:#315b50;border-radius:8px;padding:13px 20px;margin-top:15px;text-decoration:none}a:focus-visible{outline:2px solid #005bd7;outline-offset:4px}</style></head><body><main><span class=\"mark\" aria-hidden=\"true\">3</span><h1>暂时连不上棋牌室。</h1><p>朋友局需要网络连接。联网后返回大厅，再恢复你的座位。</p><a href=\"./\">重试进入大厅 →</a></main></body></html>\n";
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// This code runs only in the offline response for the game entry. The live
// game never polls for connectivity or reloads as a result of this probe.
function returnToNonameWhenOnline() {
  const entry = new URL(location.href);
  entry.searchParams.set('recoverNoname', '1');
  const retry = document.querySelector('a');
  let timer, pending = false, delay = 1000;
  async function check() {
    clearTimeout(timer);
    if (pending || document.hidden) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(entry, {method:'HEAD', credentials:'same-origin',
        cache:'no-store', redirect:'error', signal:controller.signal});
      if (!document.hidden && response.ok && response.headers.get('content-type')?.startsWith('text/html')) {
        location.replace(entry.href);
        return;
      }
    } catch { /* The network may become available before the next online event. */ }
    finally { clearTimeout(timeout); pending = false; }
    timer = setTimeout(check, delay);
    delay = Math.min(delay * 2, 15000);
  }
  function wake() { delay = 1000; void check(); }
  retry.addEventListener('click', event => { event.preventDefault(); wake(); });
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  wake();
}

async function offlineNoname() {
  const script = '(' + returnToNonameWhenOnline.toString() + ')();';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const html = OFFLINE_PAGE.replace('暂时离线 · 棋牌室','等待联网 · 三国杀')
    .replace('暂时连不上棋牌室。','暂时连不上三国杀。')
    .replace('朋友局需要网络连接。联网后返回大厅，再恢复你的座位。','联网后会自动打开三国杀，回到你的牌桌。')
    .replace('href="./">重试进入大厅 →','href="./noname.html?recoverNoname=1">重新连接 →')
    .replace('</body>', '<script>' + script + '</script></body>');
  return new Response(html, {status:503, headers:{
    'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; connect-src 'self'; script-src 'sha256-" + hash + "'; base-uri 'self'; frame-ancestors 'none'",
    'X-Content-Type-Options':'nosniff',
  }});
}

const typeHelpShell = new Set([
  '/type-help.html', '/games/type-help/reader.css', '/games/type-help/reader.mjs',
  '/games/type-help/runtime.html', '/games/type-help/cloud-save.mjs',
  '/account-client.mjs', '/entry-path.mjs', '/lobby-model.mjs', '/games/types.mjs',
  '/game-viewport.mjs', '/platform/room-viewport.mjs', '/platform/room-viewport-frame.mjs',
  '/platform/practice-navigation.mjs', '/platform/gateway-failure.mjs',
]);
const scope = new URL('./', self.location.href);
const shellCache = 'type-help.public-shell.v1:' + scope.pathname;
const shellURL = path => new URL(path.slice(1), scope);
let preparing;

self.addEventListener('message', event => {
  const reply = event.ports[0];
  if (event.data?.kind !== 'prepare-type-help' || !reply || event.source?.url !== shellURL('/type-help.html').href) return;
  if (!preparing) {
    const paths = [...typeHelpShell].map(path => new Request(shellURL(path),{
      cache:'reload', credentials:'omit', redirect:'error',
    }));
    preparing = caches.open(shellCache).then(cache=>cache.addAll(paths)).finally(()=>{preparing=null;});
  }
  event.waitUntil(preparing.then(()=>reply.postMessage({ready:true}),()=>reply.postMessage({ready:false})));
});

// Only fixed, publicly served game files enter this cache. Each release is
// assembled separately. An interrupted update leaves the last edition playable.
const stationFiles = {
  "/outpost.html": "119ffd7d7e1680f01afb32805da5f946cbc8057949c3ce5b3ecb442d5ad2e46f",
  "/account-client.mjs": "1a8224dcdcb8d55fa40be3573266dee1775fc058d39a3621f6fb1e7360054289",
  "/entry-path.mjs": "421789422141d210421b07c39e615ba73274873679f6b77da9bf14353882ec0c",
  "/lobby-model.mjs": "42f1dd6ee37e2acee9cc6cf50a55dedac82123d0a111d9faac08f6a9f77ed89b",
  "/games/types.mjs": "6e160e291c3a4f831bde3c76ea2ac3001ca51740cfd4c109580709626e720ee1",
  "/platform/gateway-failure.mjs": "71793ae9603f716743cdb988c818e0bebe0ca196883c66622c7a201d70965143",
  "/games/outpost/game.mjs": "2583071584dae8ed2f05ad404e4ddbbda47bd80a05ba4463275877091eaccae0",
  "/games/outpost/checkpoint.mjs": "923b15174748073cc73c485403af5c917184cc95473e50d7d308205e0943fe11",
  "/games/outpost/station.css": "b15d47ec36f1ea0f3869f89a7f88030f9f721d1f5cc039b340a59a067a4dd0cb",
  "/games/outpost/journal.mjs": "bccc6e0af82e40438edca0d32703f2a084d1721faa0146c2e199c4b78c58ed95",
  "/games/outpost/play.mjs": "96eac33e443faa08ab7f6d2249a6839b1a3229917285beb3458889e5bf4da0e9"
}
const stationPrefix='solo-outpost.v1:'+scope.pathname+':'
const stationName=stationPrefix+'9e9ed26bbf51cbbd96aeeca7'
const sealURL=shellURL('/.outpost-ready')
const stationPage='/outpost.html'
let assembling
async function verifiedFile(response,expected){
  if(!response?.ok||response.redirected)return false
  const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())
  return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')===expected
}
async function openStation(verify=false) {
  const names=(await caches.keys()).filter(n=>n.startsWith(stationPrefix)).reverse()
  for(const name of names){
    const cache=await caches.open(name)
    const seal=await cache.match(sealURL)
    if(!seal)continue
    try{
      const manifest=await seal.json()
      if(!manifest[stationPage]||!manifest['/games/outpost/game.mjs'])continue
      if(verify){
        const entries=await Promise.all(Object.entries(manifest).map(async([path,hash])=>verifiedFile(await cache.match(shellURL(path)),hash)))
        if(!entries.every(Boolean))continue
      }
      return {name,cache,manifest}
    }catch{}
  }
  return null
}
async function installStation(){
  const previous=await openStation(true)
  if(previous?.name===stationName)return true
  const next=await caches.open(stationName)
  try{
    await Promise.all(Object.entries(stationFiles).map(async([path,hash])=>{
      const url=shellURL(path)
      if(await verifiedFile(await next.match(url),hash))return
      let response=previous?.manifest[path]===hash?await previous.cache.match(url):undefined
      if(!response){
        const cancel=new AbortController()
        const timeout=setTimeout(()=>cancel.abort(),9000)
        try{
          response=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',signal:cancel.signal})
          if(!await verifiedFile(response,hash))throw Error('incomplete edition')
        }finally{clearTimeout(timeout)}
      }
      await next.put(url,response)
    }))
    await next.put(sealURL,new Response(JSON.stringify(stationFiles)))
    for(const name of await caches.keys())if(name.startsWith(stationPrefix)&&name!==stationName&&name!==previous?.name)await caches.delete(name)
    return true
  }catch{return !!previous}
}
self.addEventListener('message',event=>{
  const reply=event.ports[0]
  if(!reply||!event.source?.url)return
  const source=new URL(event.source.url)
  if(source.origin!==scope.origin||!source.pathname.startsWith(scope.pathname))return
  let result
  if(event.data?.kind==='outpost-status')result=openStation(true).then(Boolean)
  else if(event.data?.kind==='prepare-outpost'&&source.pathname===shellURL(stationPage).pathname){
    assembling??=installStation().finally(()=>{assembling=null})
    result=assembling
  }else return
  event.waitUntil(result.then(ready=>reply.postMessage({ready}),()=>reply.postMessage({ready:false})))
})
async function stationAsset(event,path){
  const isEntry=path===stationPage
  if(!isEntry&&!path.startsWith('/games/outpost/')){
    const client=event.clientId&&await self.clients.get(event.clientId)
    if(!client||new URL(client.url).pathname!==shellURL(stationPage).pathname){
      if(typeHelpShell.has(path))return typeHelpAsset(event,path)
      return fetch(event.request)
    }
  }
  try{
    const edition=await openStation(isEntry)
    if(edition?.manifest[path]){
      const cached=await edition.cache.match(shellURL(path))
      if(cached)return cached
    }
  }catch{}
  try{
    const response=await fetch(event.request)
    if(response.ok||!isEntry)return response
  }catch{}
  if(isEntry)return offlineLobby('本机还没有完整的荒原哨站。请联网打开一次修复，已存的进度会保留。',false)
  return Response.error()
}
async function addOfflineStation(html){
  const csp=[]
  if(await openStation(true).catch(()=>null)){
    // The worker cannot read account state. Reveal the shortcut only on a
    // browser that still has this game's local, non-authorizing owner marker.
    const script=`try{if(/^[a-f0-9]{64}$/.test(localStorage.getItem('${scope.pathname==='/game/'?'agora-game:':''}outpost.offline-owner.v1')||''))document.getElementById('station').hidden=false}catch{}`
    const hash=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(script)))))
    csp.push("'sha256-"+hash+"'")
    html=html.replace('</main>',' <a hidden id="station" href="'+shellURL(stationPage).pathname+'">继续荒原哨站</a></main><script>'+script+'</script>')
      .replace('</style>','[hidden]{display:none!important}a{margin-right:6px}</style>')
  }
  return {html,csp}
}


async function typeHelpAsset(event, path) {
  const client = event.clientId ? await self.clients.get(event.clientId) : null;
  const inReader = path.startsWith('/games/type-help/') || path === '/type-help.html'
    || client && new URL(client.url).pathname === shellURL('/type-help.html').pathname;
  if (!inReader) return fetch(event.request);
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),4000);
  try {
    const response = await fetch(event.request,{cache:'no-store',signal:controller.signal});
    if (response.status < 500) return response;
  } catch { /* Fall back to the prepared public shell. */ }
  finally {clearTimeout(timeout);}
  const cached = await (await caches.open(shellCache)).match(shellURL(path));
  if (cached) return cached;
  if (path === '/type-help.html') return offlineLobby('请联网并登录后打开一次 Type Help，才能在本机离线继续。',false);
  return Response.error();
}

// Frozen from the same public launcher. Only the fixed mount varies.
const HAND_RETRY_PAGE = "<!doctype html>\n<html lang=\"zh-CN\"><head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover\">\n<meta name=\"theme-color\" content=\"#30272f\">\n<title>最后一手 · 棋牌室</title>\n<style>\n  #tableStart { position:fixed; inset:0; z-index:9999; display:grid; place-content:center;\n    justify-items:center; gap:12px; text-align:center; padding:12px; box-sizing:border-box;\n    overflow:auto; background:#30272f; color:#fff1d2; font:16px/1.45 system-ui,sans-serif; }\n  #tableStart strong { font-size:22px; color:#f8d598; }\n  #tableStart a { display:inline-block; margin:4px; padding:11px 18px; text-decoration:none;\n    font-weight:600; border-radius:7px; color:#fff1d2; background:#52434a; touch-action:manipulation; }\n  #tableStart a.retry { color:#35262a; background:#f6cf88; }\n  #tableStart span { grid-area:2 / 1; }\n  #tableStart .loading { animation:handLoading 4s steps(1,end); visibility:hidden; }\n  #tableStart.failed .loading { display:none; }\n  #tableStart:not(.failed) :is(nav,[role=status]) { animation:handSlow 4s steps(1,end); }\n  @keyframes handLoading { from { visibility:visible } to { visibility:hidden } }\n  @keyframes handSlow { from { visibility:hidden } to { visibility:visible } }\n  #tableStart ~ #tableViewport { visibility:hidden; }\n</style></head>\n<body>\n  <main id=\"tableStart\" class=\"failed\">\n    <strong>最后一手</strong>\n    <span class=\"loading\">正在打开牌桌…</span>\n    <span role=\"status\">暂时连不上牌桌，联网后点重试。</span>\n    <nav><a class=\"retry\" href=\"\">重试</a><a href=\"./\">回大厅</a></nav>\n  </main>\n  \n</body></html>\n";
async function offlineLobby(message, showInvestigation, retryTable = false) {
  let html = OFFLINE_PAGE.replace('href="./"', 'href="' + scope.pathname + '"');
  if (message) html = html.replace('朋友局需要网络连接。联网后返回大厅，再恢复你的座位。',message);
  if (retryTable) html = HAND_RETRY_PAGE.replace('href="./"', 'href="' + scope.pathname + '"');
  if (showInvestigation && await (await caches.open(shellCache)).match(shellURL('/type-help.html'))) {
    html = html.replace('</main>',' <a href="' + shellURL('/type-help.html').pathname + '">继续 Type Help</a></main>');
  }
  const offline=showInvestigation?await addOfflineStation(html):{html,csp:[]}
  return new Response(offline.html, {
    status:503,
    headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src "+(offline.csp.join(' ')||"'none'")+"; base-uri 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff'},
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const mount = new URL('./', self.location.href).pathname;
  const url = new URL(request.url);
  const logicalPath = url.pathname.slice(mount.length - 1);
  if (request.method !== 'GET'
      || !['/', '/game/'].includes(mount) || url.origin !== self.location.origin || !url.pathname.startsWith(mount)
      || /%(?:2f|5c|2e)/i.test(url.pathname) || logicalPath === '/api' || logicalPath.startsWith('/api/')
      || logicalPath === '/auth' || logicalPath.startsWith('/auth/')) return;
  if(Object.hasOwn(stationFiles,logicalPath)&&!url.search){event.respondWith(stationAsset(event,logicalPath));return}
  if (typeHelpShell.has(logicalPath)) { event.respondWith(typeHelpAsset(event,logicalPath)); return; }
  if (request.mode !== 'navigate') return;
  if (logicalPath === '/games/last-hand-live/index.html' || logicalPath === '/last-hand.html') {
    const online = logicalPath !== '/last-hand.html' || url.searchParams.has('play') ||
      url.searchParams.has('code') || url.searchParams.has('room');
    event.respondWith((async () => {
      try {
        const reply = await fetch(request, {cache:'no-store'});
        if (reply.status < 500) return reply;
      } catch { /* Keep this navigation recoverable at its original URL. */ }
      if (!online) {
        const local = shellURL('/games/last-hand/index.html');
        if (await caches.match(local)) return Response.redirect(local.href, 302);
      }
      return offlineLobby(null,false,true);
    })());
    return;
  }
  if (logicalPath === '/noname.html') {
    // WebKit's worker can still report offline after the page regains its
    // connection. A successful probe retries using the normal browser network.
    if (url.searchParams.get('recoverNoname') === '1') return;
    event.respondWith(fetch(request, {cache:'no-store'}).catch(offlineNoname));
    return;
  }
  event.respondWith(fetch(request,{cache:'no-store'}).catch(()=>offlineLobby(null,logicalPath === '/' || logicalPath === '/practice-hub.html')));
});
