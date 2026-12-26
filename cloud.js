// Warstwa danych: logowanie w Supabase, kopia w pamięci telefonu do czytania offline.
// Udostępnia aplikacji proste API: doc(path), collection(path), all().
window.Cloud = (() => {
  const CACHE = 'kz-cache';
  const CONF = 'kz-config';
  let conf = window.CONFIG?.url ? window.CONFIG : null;
  if (!conf) try { conf = JSON.parse(localStorage.getItem(CONF)); } catch {}
  const ready = !!(conf?.url && conf?.key);
  const sb = ready ? supabase.createClient(conf.url, conf.key) : null;
  const docs = new Map();
  const listeners = new Set();
  let uid = null, writes = 0, loading = null, fresh = false, onError = () => {}, onFresh = () => {};

  const parent = p => p.slice(0, p.lastIndexOf('/'));
  const snap = p => ({ id: p.split('/').pop(), exists: docs.has(p), data: () => docs.get(p), metadata: { fromCache: !fresh } });
  const emit = () => listeners.forEach(f => f());
  const store = () => { try { localStorage.setItem(CACHE, JSON.stringify({ uid, docs: [...docs] })); } catch {} };

  // Pobiera wszystkie wpisy stronami po 1000. Jeśli w trakcie coś zapisano, pobiera jeszcze raz.
  async function pull() {
    for (;;) {
      const w = writes, rows = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('docs').select('path,data').order('path').range(from, from + 999);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 1000) break;
      }
      if (w !== writes) continue;
      docs.clear();
      rows.forEach(r => docs.set(r.path, r.data));
      fresh = true; store(); emit(); onFresh();
      return;
    }
  }
  const refresh = () => loading ??= pull().catch(e => { fresh = false; onError(e); }).finally(() => loading = null);

  async function put(list) {
    for (let i = 0; i < list.length; i += 500) {
      const now = new Date().toISOString();
      const part = list.slice(i, i + 500);
      const { error } = await sb.from('docs').upsert(part.map(d => ({ user_id: uid, path: d.path, data: d.data, updated_at: now })), { onConflict: 'user_id,path' });
      if (error) throw error;
      writes++;
      part.forEach(d => docs.set(d.path, d.data));
    }
    store(); emit();
  }
  const sub = f => { listeners.add(f); queueMicrotask(f); return () => listeners.delete(f); };
  const doc = path => ({
    id: path.split('/').pop(), path,
    set: data => put([{ path, data: JSON.parse(JSON.stringify(data)) }]),
    async delete() {
      const { error } = await sb.from('docs').delete().eq('path', path);
      if (error) throw error;
      writes++; docs.delete(path); store(); emit();
    },
    onSnapshot: next => sub(() => next(snap(path)))
  });
  const collection = c => ({
    doc: id => doc(c + '/' + (id || crypto.randomUUID())),
    onSnapshot: next => sub(() => next({ docs: [...docs.keys()].filter(p => parent(p) === c).map(snap), metadata: { fromCache: !fresh } }))
  });

  return {
    ready, fixed: !!window.CONFIG?.url,
    // Zapisuje adres i publiczny klucz na tym urządzeniu. Zwraca treść błędu albo pusty tekst.
    configure(url, key) {
      const ref = url.trim().match(/^(?:https:\/\/)?([a-z0-9]{10,40})\.supabase\.co(?:\/.*)?$/i);
      if (!ref) return 'Adres powinien wyglądać tak: https://abcdefgh.supabase.co';
      key = key.trim();
      let role = '';
      try { role = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch {}
      if (/^sb_secret_/.test(key) || role === 'service_role') return 'To jest klucz tajny. Skopiuj klucz „publishable”.';
      if (!/^sb_publishable_\S+$/.test(key) && role !== 'anon') return 'Klucz powinien zaczynać się od sb_publishable_';
      try { localStorage.setItem(CONF, JSON.stringify({ url: 'https://' + ref[1].toLowerCase() + '.supabase.co', key })); } catch { return 'Przeglądarka nie pozwala zapisać ustawień.'; }
      return '';
    },
    forget() { localStorage.removeItem(CONF); localStorage.removeItem(CACHE); },
    doc, collection, refresh,
    all: () => [...docs].filter(([p]) => p.startsWith('log/')).map(([p, d]) => ({ ...d, id: p.split('/').pop() })),
    // Bez zasięgu sesji nie da się odświeżyć, więc otwieramy ostatnią kopię z telefonu do czytania.
    async session() {
      let c = null;
      try { c = JSON.parse(localStorage.getItem(CACHE)); } catch {}
      const local = c?.uid ? { user: { id: c.uid } } : null;
      if (!navigator.onLine && local) return local;
      const { data, error } = await sb.auth.getSession();
      return data.session || (error?.name === 'AuthRetryableFetchError' ? local : null);
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },
    async signOut() { localStorage.removeItem(CACHE); await sb.auth.signOut({ scope: 'local' }); },
    open(session, err, ok) {
      uid = session.user.id; onError = err; onFresh = ok;
      try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c?.uid === uid) c.docs.forEach(([p, d]) => docs.set(p, d)); } catch {}
      if (!navigator.onLine) onError();
      refresh();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
      addEventListener('online', refresh);
    },
    dump: () => ({ app: 'kalendarz-zycia', version: 1, docs: [...docs].map(([path, data]) => ({ path, data })) }),
    async restore(o) {
      const ok = /^(settings\/main|events\/[\w.-]+|log\/\d{4}-\d{2}\/items\/[\w.-]+)$/;
      if (o?.app !== 'kalendarz-zycia' || !Array.isArray(o.docs) || !o.docs.every(d => ok.test(d.path) && d.data && typeof d.data === 'object')) throw new Error('format');
      await put([...new Map(o.docs.map(d => [d.path, d])).values()]);
      return o.docs.length;
    }
  };
})();
