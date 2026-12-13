// Sync only SugarCube's durable save slots. Tab state, account credentials and the story stay outside the account record.
export function investigationSync({owner,base,account,active,notify}) {
  const tracking = base.slice(0,-1) + '.cloud/';
  const metaKey = tracking + 'version';
  const digestKey = tracking + 'digest';
  const attemptKey = tracking + 'attempt';
  function readAttempt() {
    try {
      const attempt = JSON.parse(localStorage.getItem(attemptKey));
      return Number.isSafeInteger(attempt?.version) && Array.isArray(attempt.digests) ? attempt : null;
    }
    catch { return null; }
  }
  const local = () => {
    const key = Object.keys(localStorage).find(k=>k.startsWith(base) && k.endsWith('.saves'));
    return key ? {key:key.slice(base.length),data:localStorage.getItem(key)} : null;
  };
  const same = (a,b) => a?.key === b?.key && a?.data === b?.data;
  const hash = async save => {
    if (!save) return '';
    const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(save)));
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  };
  let version = Number(localStorage.getItem(metaKey)) || 0, pending = null, again = false, stopped = false, conflict = false, timer;
  let savedLatest = false;
  const isOnline = () => {
    const state = account();
    return globalThis.navigator?.onLine !== false && state.authenticated && state.userKey === owner;
  };
  function showOffline() { notify('离线 · 本机保存'); }
  async function request(method, save) {
    const state = account();
    if (!active() || !state.authenticated || state.userKey !== owner) throw new Error('账号已切换');
    const headers = {'X-Game-Save-Owner':owner};
    if (method==='PUT') Object.assign(headers,{'Content-Type':'application/json','X-CSRF-Token':state.csrf});
    const body = method === 'PUT' ? JSON.stringify({version,save}) : undefined;
    const cancel = new AbortController();
    const timeout = setTimeout(()=>cancel.abort(),8000);
    try {
      const res = await fetch('./api/type-help/save',{method,credentials:'same-origin',cache:'no-store',
        headers,body,signal:cancel.signal,keepalive:!!body && new Blob([body]).size < 48*1024});
      if (!res.ok) throw Object.assign(new Error('存档暂未同步'),{status:res.status});
      return await res.json();
    } finally {clearTimeout(timeout);}
  }
  async function remember(v, save) {
    const digest = await hash(save);
    if (stopped || !active()) return;
    version = v;
    localStorage.setItem(digestKey,digest);
    localStorage.setItem(metaKey,String(v));
    localStorage.removeItem(attemptKey);
  }
  async function flush() {
    if (stopped || conflict || !active()) return;
    if (pending) {again = true; return pending;}
    if (!isOnline()) { showOffline(); return; }
    const save = local();
    if (!save) return;
    pending = write(save);
    await pending;
    pending=null;
    if (again) {again=false;return flush();}
  }
  async function matchesAttempt(remote, attempt) {
    return !!attempt && remote.version === attempt.version + 1
      && attempt.digests.includes(await hash(remote.save));
  }
  async function upload(save, attempt) {
    const digest = await hash(save);
    if (stopped || !active()) return;
    const earlier = attempt?.version === version ? attempt.digests : [];
    const digests = [...new Set([...earlier,digest])].slice(-8);
    // Record what this browser tried before the request. A lost response can
    // leave the cloud one revision ahead even as the player keeps editing.
    localStorage.setItem(attemptKey,JSON.stringify({version,digests}));
    const result = await request('PUT',save);
    await remember(result.version,save);
  }
  async function recover(save, attempt) {
    const remote = await request('GET');
    const ownUpload = await matchesAttempt(remote,attempt);
    if (stopped || !active()) return 'inactive';
    if (same(remote.save,save) || ownUpload) {
      await remember(remote.version,remote.save);
      return same(remote.save,save) ? 'saved' : 'retry';
    }
    if (remote.version === version) return 'retry';
    conflict = true;
    notify('本机和云端各有一份进度。本机已保留，重新进入时可选择继续哪一份。');
    return 'conflict';
  }
  async function write(save) {
    try {
      const attempt = readAttempt();
      if (attempt) {
        const state = await recover(save,attempt);
        if (state === 'conflict' || state === 'inactive') return;
        if (state === 'retry') await upload(save,attempt);
      } else {
        await upload(save,null);
      }
    } catch (error) {
      if (stopped || !active()) return;
      if (error.status !== 409) {
        notify('已存本机，等待同步');
        clearTimeout(timer); timer=setTimeout(flush,8000);
        return;
      }
      try {
        const state = await recover(save,readAttempt());
        if (state === 'retry') {
          clearTimeout(timer); timer=setTimeout(flush,300);
          return;
        }
        if (state !== 'saved') return;
      } catch {
        if (stopped || !active()) return;
        notify('已存本机，等待同步');
        clearTimeout(timer); timer=setTimeout(flush,8000);
        return;
      }
    }
    if (stopped || !active()) return;
    if (same(local(),save)) {savedLatest=true;notify('已同步');} else again = true;
  }
  const changed = () => {
    if (stopped || conflict) return;
    savedLatest=false;
    clearTimeout(timer);
    if (!isOnline()) {showOffline();return;}
    notify('正在同步…'); timer=setTimeout(flush,300);
  };
  const visibility = () => { if (document.hidden && !savedLatest) void flush(); };
  async function settle() {
    clearTimeout(timer);
    if (!savedLatest && !conflict) await flush();
    while (pending) await pending;
  }
  document.addEventListener('visibilitychange',visibility);
  return {
    changed, settle, showOffline,
    reconnect() {
      if (conflict) return;
      if (savedLatest) notify('已同步');
      else void flush();
    },
    async open(choose) {
      const remote = await request('GET');
      if (stopped || !active()) return;
      const saved = local();
      const previous = Number(localStorage.getItem(metaKey));
      const dirty = saved && await hash(saved) !== localStorage.getItem(digestKey);
      const ownUpload = await matchesAttempt(remote,readAttempt());
      if (stopped || !active()) return;
      version = remote.version;
      let keepLocal = saved && (!remote.save || ownUpload || dirty && previous===version);
      if (saved && remote.save && !same(saved,remote.save) && dirty && !keepLocal)
        keepLocal = await choose();
      if (stopped || !active()) return;
      if (keepLocal && !same(saved,remote.save)) {
        if (ownUpload) await remember(remote.version,remote.save);
        else if (readAttempt()?.version !== version) localStorage.removeItem(attemptKey);
        await flush();
      } else if (remote.save) {
        if (!same(saved,remote.save)) {
          if(saved) localStorage.setItem(tracking+'previous-local',JSON.stringify(saved));
          if(saved && saved.key!==remote.save.key) localStorage.removeItem(base+saved.key);
          localStorage.setItem(base+remote.save.key,remote.save.data);
          for (const key of Object.keys(sessionStorage)) if(key.startsWith(base)) sessionStorage.removeItem(key);
        }
        await remember(remote.version,remote.save); savedLatest=true; notify('已同步');
      }
    },
    close() {
      stopped=true; clearTimeout(timer);
      document.removeEventListener('visibilitychange',visibility);
    }
  };
}
