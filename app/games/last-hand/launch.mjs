const input = new URL(location.href).searchParams;
const practice = new URL('./index.html', import.meta.url);
const live = new URL('../last-hand-live/index.html', import.meta.url);
const code = input.get('code') || input.get('room');
if (/^\d{6}$/.test(code || '')) live.searchParams.set('room', code);
else if (['friends', 'join'].includes(input.get('play'))) live.searchParams.set('play', input.get('play'));

async function updatePractice() {
  const scope = new URL('./', practice);
  const registration = await navigator.serviceWorker?.getRegistration(practice.href);
  if (registration?.scope !== scope.href || !registration.active) return;

  // This launcher is outside the table worker's scope. It can see the current
  // manifest even when another tab is still playing from the previous cache.
  const manifest = await fetch(new URL('offline-list.json', scope), { cache: 'no-store' });
  if (!manifest.ok) return;
  const { build, upgradeFrom } = await manifest.json();
  if (!/^[0-9a-f]{20}$/.test(build)) return;
  const url = new URL('offline-worker.js?build=' + build, scope);
  if (registration.active.scriptURL === url.href) return;
  if (!upgradeFrom?.includes(new URL(registration.active.scriptURL).searchParams.get('build'))) return;

  const link = document.querySelector('a');
  link.href = practice.href;
  link.textContent = '直接练习';
  document.querySelector('.loading').textContent = '正在更新电脑练习…';
  document.querySelector('[role=status]').textContent = '更新较慢，可以先练习。';
  const updated = await navigator.serviceWorker.register(url.href);
  const worker = [updated.installing, updated.waiting, updated.active]
    .find(candidate => candidate?.scriptURL === url.href);
  if (!worker) return;
  await new Promise(resolve => {
    function changed() {
      if (worker.state !== 'activated' && worker.state !== 'redundant') return;
      worker.removeEventListener('statechange', changed);
      resolve();
    }
    worker.addEventListener('statechange', changed);
    changed();
  });
}

async function enterPractice() {
  // The previous worker stays active until every updated file is verified.
  let timeout;
  try {
    await Promise.race([
      updatePractice(),
      new Promise(resolve => { timeout = setTimeout(resolve, 15000); }),
    ]);
  } catch {
    // The complete saved practice table remains available without a connection.
  } finally {
    clearTimeout(timeout);
    location.replace(practice.href);
  }
}

async function waitForSkin() {
  // On WebKit the module can run before @import has finished loading.
  const skin = document.getElementById('tableSkin');
  // A failed transfer can leave an empty CSSStyleSheet in either engine.
  // Only accept the parsed table sheet with all its shared styles present.
  const ready = () => {
    const rules = skin.sheet?.cssRules;
    return rules?.length && Array.from(rules).every(rule =>
      rule.type !== CSSRule.IMPORT_RULE || rule.styleSheet?.cssRules?.length);
  };
  if (!ready() && document.readyState !== 'complete') {
    await new Promise(resolve => {
      const timer = setTimeout(finish, 12000);
      function finish() {
        clearTimeout(timer);
        skin.removeEventListener('load', finish);
        skin.removeEventListener('error', finish);
        window.removeEventListener('load', finish);
        resolve();
      }
      skin.addEventListener('load', finish);
      skin.addEventListener('error', finish);
      window.addEventListener('load', finish);
    });
  }
  if (!ready()) throw Error('style');
}

async function start(table) {
  try {
    await waitForSkin();
    await import('./main.mjs');
    table.remove();
  } catch {
    // Reload the same URL on an explicit tap. Never repeat a move, join or leave.
    table.querySelector('[role=status]').textContent = '牌桌没能打开，联网后点重试。';
    table.classList.add('failed');
  }
}

const table = document.getElementById('tableViewport') && document.getElementById('tableStart');
if (live.search && location.pathname !== live.pathname) {
  // No practice registration or download is needed to return to a live seat.
  location.replace(live.href);
} else if (table) {
  await start(table);
} else {
  await enterPractice();
}
