const scope = new URL(self.registration.scope);
const build = new URL(self.location.href).searchParams.get('build');
const family = 'sumomo-last-hand:' + scope.pathname + ':';
const cacheName = family + build;
const manifestUrl = new URL('./offline-list.json', scope);
const entryUrl = new URL('./index.html', scope);

async function cacheAssets(cache, previous, manifest) {
  const requests = manifest.urls.map(file => {
    const integrity = manifest.integrity?.[file];
    if (manifest.integrity && !/^sha256-[a-zA-Z0-9+/]{43}=$/.test(integrity))
      throw Error('离线牌桌资源校验无效');
    return new Request(new URL(file, scope), {
      cache: 'reload', credentials: 'omit', redirect: 'error', integrity,
    });
  });
  // A previous release can supply unchanged public assets. Validate the
  // decoded bytes before reuse and let fetch verify network replacements.
  let index = 0, failure;
  async function loadBatch() {
    while (!failure && index < requests.length) {
      const request = requests[index++];
      try {
        const stored = request.integrity && previous ? await previous.match(request, { ignoreVary: true }) : null;
        if (stored?.ok) {
          const digest = await crypto.subtle.digest('SHA-256', await stored.clone().arrayBuffer());
          if ('sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest))) === request.integrity) {
            await cache.put(request, stored);
            continue;
          }
        }
        await cache.add(request);
      } catch (error) { failure ??= error; }
    }
  }
  await Promise.all(Array.from({ length: 6 }, loadBatch));
  if (failure) throw failure;
}

self.addEventListener('install', event => event.waitUntil((async () => {
  const response = await fetch(manifestUrl, { cache: 'no-store', credentials: 'omit' });
  if (!response.ok) throw Error('离线牌桌目录暂时不可用');
  const manifest = await response.json();
  if (!build || manifest.build !== build) throw Error('牌桌正在更新');
  const previous = self.registration.active?.scriptURL;
  const previousBuild = previous && new URL(previous).searchParams.get('build');
  const upgrade = manifest.upgradeFrom?.includes(previousBuild);
  const previousName = family + previousBuild;
  const previousCache = upgrade && previousName !== cacheName && await caches.has(previousName)
    ? await caches.open(previousName) : null;
  const cache = await caches.open(cacheName);
  try {
    await cacheAssets(cache, previousCache, manifest);
  } catch (error) {
    await caches.delete(cacheName);
    throw error;
  }
  if (upgrade) await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(family) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin ||
      url.href === manifestUrl.href || url.pathname.endsWith('/offline-worker.js') ||
      /\/(?:api|auth|voice)\//.test(url.pathname)) return;
  const isTable = request.mode === 'navigate' && url.pathname === entryUrl.pathname;
  if (request.mode === 'navigate' && !isTable) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(isTable ? entryUrl.href : request, { ignoreVary: true })) || fetch(request);
  })());
});
