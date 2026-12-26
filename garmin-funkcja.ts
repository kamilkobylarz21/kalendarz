// Funkcja "garmin" w Supabase. Klucz do Garmina jest w sekrecie GARMIN_KEY, nigdy w aplikacji.
const API = 'https://personal.connectapi.garmin.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
};
const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    // Wpuszczamy tylko osobę zalogowaną w kalendarzu.
    const auth = req.headers.get('Authorization') ?? '';
    const user = await fetch(Deno.env.get('SUPABASE_URL') + '/auth/v1/user', {
      headers: { Authorization: auth, apikey: req.headers.get('apikey') ?? '' },
    });
    if (!user.ok || !(await user.json())?.id) return reply({ error: 'logowanie' }, 401);

    const key = (Deno.env.get('GARMIN_KEY') ?? '').trim();
    if (!key) return reply({ error: 'brak-klucza' });
    const { from } = await req.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? '')) return reply({ error: 'data' }, 400);

    const t = await fetch(API + '/personalapitoken-service/personal-api/personal-api-key/token', {
      method: 'POST', headers: { Accept: '*/*', Authorization: 'ApiKey ' + key },
    });
    if (!t.ok) return reply({ error: t.status === 429 ? 'limit' : [400, 401, 403, 404].includes(t.status) ? 'zly-klucz' : 'garmin-' + t.status });
    const token = (await t.text()).trim();

    const list = [];
    for (let start = 0; start < 500; start += 100) {
      const r = await fetch(`${API}/activitylist-service/activities/search/activities?start=${start}&limit=100&startDate=${from}`, {
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token },
      });
      if (!r.ok) return reply({ error: r.status === 429 ? 'limit' : 'garmin-' + r.status });
      const d = await r.json();
      const page = Array.isArray(d) ? d : d?.activities ?? d?.activityList ?? [];
      list.push(...page);
      if (page.length < 100) break;
    }
    return reply({
      activities: list.map((a) => ({
        id: String(a.activityId), name: a.activityName ?? '', start: a.startTimeLocal ?? a.startTimeGMT ?? '',
        type: a.activityType?.typeKey ?? '', m: a.distance ?? 0, s: a.duration ?? 0, hr: a.averageHR ?? 0,
      })),
    });
  } catch (_) {
    return reply({ error: 'blad' });
  }
});
