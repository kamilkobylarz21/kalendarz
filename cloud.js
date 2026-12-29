// Warstwa danych: logowanie w Supabase, kopia w telefonie i kolejka zmian zrobionych bez zasięgu.
// Udostępnia aplikacji proste API: doc(path), collection(path), all(), batch(lista).
window.Cloud = (() => {
  const CACHE = 'kz-cache', CONF = 'kz-config', OUT = 'kz-kolejka';
  let conf = window.CONFIG?.url ? window.CONFIG : null;
  if (!conf) try { conf = JSON.parse(localStorage.getItem(CONF)); } catch {}
  const ready = !!(conf?.url && conf?.key);
  const sb = ready ? supabase.createClient(conf.url, conf.key) : null;
  const docs = new Map();
  const out = new Map(); // zmiany czekające na wysłanie: ścieżka -> dane albo null (usunięcie)
  const listeners = new Set();
  let uid = null, writes = 0, loading = null, flushing = null, fresh = false, err = null, onState = () => {};

  const parent = p => p.slice(0, p.lastIndexOf('/'));
  const snap = p => ({ id: p.split('/').pop(), exists: docs.has(p), data: () => docs.get(p), metadata: { fromCache: !fresh } });
  const emit = () => listeners.forEach(f => f());
  const store = () => {
    if (!uid) return;
    try { out.size ? localStorage.setItem(OUT, JSON.stringify({ uid, out: [...out] })) : localStorage.removeItem(OUT); } catch {}
    try { localStorage.setItem(CACHE, JSON.stringify({ uid, docs: [...docs] })); } catch {}
  };
  const state = () => onState({ pending: out.size, fresh, error: err });
  const overlay = () => out.forEach((d, p) => d === null ? docs.delete(p) : docs.set(p, d));

  // Wysyła kolejkę. Wpis znika z niej dopiero po potwierdzeniu przez bazę.
  const flush = () => flushing ??= (async () => {
    await null; // bez tego pusta kolejka kończyłaby się przed przypisaniem i blokowała następne wysyłki
    try {
      while (out.size) {
        const batch = [...out], up = batch.filter(([, d]) => d !== null), del = batch.filter(([, d]) => d === null);
        for (let i = 0; i < up.length; i += 500) {
          const now = new Date().toISOString();
          const { error } = await sb.from('docs').upsert(up.slice(i, i + 500).map(([path, data]) => ({ user_id: uid, path, data, updated_at: now })), { onConflict: 'user_id,path' });
          if (error) throw error;
        }
        for (const [path] of del) {
          const { error } = await sb.from('docs').delete().eq('path', path);
          if (error) throw error;
        }
        batch.forEach(([p, d]) => { if (out.get(p) === d) out.delete(p); });
        writes++; err = null;
      }
    } catch (e) { err = e; } finally { flushing = null; store(); state(); }
  })();

  // Najpierw zapis w telefonie, potem wysyłka. Ekran nie czeka na sieć dłużej niż 5 s.
  async function commit(list) {
    list.forEach(({ path, data }) => { data === null ? docs.delete(path) : docs.set(path, data); out.set(path, data); });
    writes++; store(); emit();
    await Promise.race([flush(), new Promise(r => setTimeout(r, 5000))]);
    if (out.size) state();
  }

  // Pobiera wszystkie wpisy stronami po 1000. Jeśli w trakcie coś zapisano, pobiera jeszcze raz.
  async function pull() {
    await flush();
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
      overlay();
      fresh = true; if (!out.size) err = null; store(); emit(); state();
      return;
    }
  }
  const refresh = () => loading ??= pull().catch(e => { fresh = false; err = e; state(); }).finally(() => loading = null);

  const copy = d => JSON.parse(JSON.stringify(d));
  const sub = f => { listeners.add(f); queueMicrotask(f); return () => listeners.delete(f); };
  const doc = path => ({
    id: path.split('/').pop(), path,
    set: data => commit([{ path, data: copy(data) }]),
    delete: () => commit([{ path, data: null }]),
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
    batch: list => commit(list.map(d => ({ path: d.path, data: copy(d.data) }))),
    pending: () => out.size,
    // Pyta funkcję "garmin" w Supabase o aktywności od podanego dnia.
    async garmin(from) {
      const { data, error } = await sb.functions.invoke('garmin', { body: { from } });
      if (error) return { error: !navigator.onLine ? 'offline' : error.context?.status === 401 ? 'logowanie' : error.context?.status === 404 || !error.context?.status ? 'brak-funkcji' : 'blad' };
      return data;
    },
    all: () => [...docs].filter(([p]) => p.startsWith('log/')).map(([p, d]) => ({ ...d, id: p.split('/').pop() })),
    // Bez zasięgu sesji nie da się odświeżyć, więc otwieramy ostatnią kopię z telefonu.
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
    // Niewysłane zmiany zostają w kolejce i wyślą się po ponownym zalogowaniu na to samo konto.
    async signOut() { store(); uid = null; localStorage.removeItem(CACHE); await sb.auth.signOut({ scope: 'local' }); },
    open(session, cb) {
      uid = session.user.id; onState = cb;
      try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c?.uid === uid) c.docs.forEach(([p, d]) => docs.set(p, d)); } catch {}
      try { const o = JSON.parse(localStorage.getItem(OUT)); if (o?.uid === uid) o.out.forEach(([p, d]) => out.set(p, d)); } catch {}
      overlay();
      if (!navigator.onLine) { err = new Error('offline'); state(); }
      refresh();
      const wake = () => { if (out.size) flush(); refresh(); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
      addEventListener('online', wake);
      setInterval(() => { if (out.size && navigator.onLine && !document.hidden) flush(); }, 20000);
    },
    dump: () => ({ app: 'kalendarz-zycia', version: 1, docs: [...docs].map(([path, data]) => ({ path, data })) }),
    async restore(o) {
      const ok = /^(settings\/(main|plans|garmin|food)|(?:days|weight)\/\d{4}-\d{2}-\d{2}|(?:events|products)\/[\w.-]+|log\/\d{4}-\d{2}\/items\/[\w.-]+)$/;
      if (o?.app !== 'kalendarz-zycia' || !Array.isArray(o.docs) || !o.docs.every(d => ok.test(d.path) && d.data && typeof d.data === 'object')) throw new Error('format');
      const list = new Map(o.docs.map(d => [d.path, { path: d.path, data: d.data }]));
      // Plany się dopisują: nowe trafiają na początek, a istniejący zmienia się tylko, gdy plik ma jego nowszą wersję (rev).
      // Pole remove wskazuje plany do zdjęcia z arkusza. Zapisane treningi zawsze zostają.
      const P = 'settings/plans', plik = list.get(P)?.data;
      if (Array.isArray(plik?.list)) {
        const mine = docs.get(P)?.list || [], drop = new Set(plik.remove || []);
        const newer = y => plik.list.find(x => x.id === y.id && (x.rev || 0) > (y.rev || 0)) || y;
        list.set(P, { path: P, data: { list: [...plik.list.filter(x => !mine.some(y => y.id === x.id)), ...mine.filter(y => !drop.has(y.id)).map(newer)] } });
      }
      // Plan z pliku nie nadpisuje zrobionego treningu i nie dubluje go, gdy tego dnia jest już trening z tego samego sportu.
      const done = [...docs].filter(([p, d]) => p.startsWith('log/') && d.type === 'train' && d.done);
      for (const [p, { data: d }] of list) if (d.type === 'train' && d.done === false && done.some(([q, e]) => q === p || (e.date === d.date && e.sport === d.sport))) list.delete(p);
      await commit([...list.values()]);
      return list.size;
    }
  };
})();
