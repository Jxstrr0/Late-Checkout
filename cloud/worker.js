// Late Checkout cloud backup: a Cloudflare Worker with a D1 database
// (binding DB, tables in cloud/schema.sql). The game keeps a copy of the save
// here under a private cloud code that only the player's device knows.
//
//   GET  /v1/save/<code>   the latest copy, or 404
//   PUT  /v1/save/<code>   body { savedAt, save }; stores it
//
// Codes are 16 characters (about 79 bits), so they cannot be guessed. Rows
// are filed under a SHA-256 hash of the code, and the save's own cloud
// section (which holds the code) is taken out before anything is stored, so
// the tables reveal no codes. Each PUT also keeps one snapshot per day for
// 30 days, so a bad overwrite can be undone by hand. A save identical to the
// stored one is not written again. Every query is a prepared statement with
// bound values.
//
// Anyone can call this address, so it also keeps itself small and busy
// people out (security test, 5 December 2026):
//   - a copy may be 48 KB at most, counted in bytes (the largest save the
//     game can make is about 13 KB);
//   - one address gets a fair number of reads and writes every ten minutes;
//   - only so many brand-new codes are taken in a day, so nobody can fill
//     the database (a code that already has a copy is never turned away
//     for this);
//   - only HTTPS, and every answer says it is data, not a page.
//
// Until 1.30.1 the saves lived in the KV namespace bound as SAVES. They were
// all copied into D1 and checked. While that binding is still there, a code
// with nothing in D1 is looked up in KV, so a copy made before the move can
// still be restored; nothing is ever written to KV. Deployed with the
// Cloudflare API (see README).

const ORIGINS = ['https://latecheckout.longlight.games', 'http://localhost:8124'];
const CODE = /^[2-9A-HJKMNP-Z]{16}$/;
const MAX_BYTES = 48 * 1024;
const KEEP_DAYS = 30;
const NEW_CODES_PER_DAY = 100;
// Reads and writes one address may make in ten minutes. The game writes at
// most once every four seconds and reads only on a restore; a write that is
// turned away is tried again by itself. Counted in this Worker's memory, so
// it is a brake, not an exact count.
const RATE = { GET: 30, PUT: 60, windowMs: 10 * 60 * 1000 };
const MAX_TIME = 8.64e15; // the last moment a Date can hold

const hits = new Map(); // "PUT 203.0.113.9" -> { from, n }
function allowed(method, ip, now) {
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.from >= RATE.windowMs) hits.delete(k);
  if (hits.size > 20000) hits.clear();
  const key = `${method} ${ip}`;
  let h = hits.get(key);
  if (!h || now - h.from >= RATE.windowMs) hits.set(key, (h = { from: now, n: 0 }));
  h.n++;
  return h.n <= RATE[method];
}

const isPlain = (o) => o != null && typeof o === 'object' && !Array.isArray(o);

// The body, or null once it runs past the limit (so a huge upload is dropped
// part way instead of being read whole).
async function readCapped(req, max) {
  if (Number(req.headers.get('Content-Length')) > max) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.byteLength; }
  return new TextDecoder().decode(all);
}

// The Workers runtime takes only handlers as named exports, so the limits
// ride on the default one (the tests read them from there).
export default {
  limits: { MAX_BYTES, NEW_CODES_PER_DAY, RATE },
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const headers = {
      ...cors,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      'Strict-Transport-Security': 'max-age=31536000',
    };
    const reply = (body, status = 200, more = {}) => new Response(JSON.stringify(body), { status, headers: { ...headers, ...more } });
    const url = new URL(req.url);
    // A code sent over plain HTTP can be read on the way, so nothing is served there.
    if (url.protocol === 'http:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') return reply({ error: 'use https' }, 400);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = url.pathname.match(/^\/v1\/save\/([A-Za-z0-9-]{16,24})$/);
    if (!m) return reply({ error: 'not found' }, 404);
    const code = m[1].toUpperCase().replace(/-/g, '');
    if (!CODE.test(code)) return reply({ error: 'bad code' }, 400);
    if (req.method !== 'GET' && req.method !== 'PUT') return reply({ error: 'method not allowed' }, 405);

    const now = Date.now();
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (!allowed(req.method, ip, now)) return reply({ error: 'too many requests' }, 429, { 'Retry-After': '600' });
    const id = await sha256(code);

    try {
      if (req.method === 'GET') {
        const row = await env.DB.prepare('SELECT body FROM saves WHERE id = ?1').bind(id).first();
        if (row) return new Response(row.body, { headers });
        const old = env.SAVES ? await env.SAVES.get('save:' + id) : null;
        if (old) return new Response(old, { headers });
        return reply({ error: 'no save for this code' }, 404);
      }

      const body = await readCapped(req, MAX_BYTES);
      if (body === null) return reply({ error: 'too big' }, 413);
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return reply({ error: 'not JSON' }, 400);
      }
      const save = data && data.save;
      const at = data && data.savedAt;
      if (
        !isPlain(data) || !isPlain(save) ||
        typeof save.cash !== 'number' || !Number.isFinite(save.cash) || save.cash < 0 ||
        !isPlain(save.hotels) || !isPlain(save.hotels.starlite) ||
        !Number.isSafeInteger(at) || at < 0 || at > MAX_TIME
      ) {
        return reply({ error: 'not a Late Checkout save' }, 400);
      }
      // The cloud section holds the code itself: it is never stored. The rest
      // is the progress, and the same progress as the stored copy is not
      // written again.
      const { cloud, ...progress } = save;
      const stored = JSON.stringify({ savedAt: at, receivedAt: now, save: progress });
      if (new TextEncoder().encode(stored).byteLength > MAX_BYTES + 256) return reply({ error: 'too big' }, 413);
      const hash = await sha256(JSON.stringify(progress));
      const day = new Date(now).toISOString().slice(0, 10);
      const had = await env.DB.prepare('SELECT hash FROM saves WHERE id = ?1').bind(id).first();
      if (had && had.hash === hash) return reply({ ok: true, savedAt: at, unchanged: true });

      const writes = [
        env.DB.prepare(
          'INSERT INTO saves (id, saved_at, received_at, hash, body) VALUES (?1, ?2, ?3, ?4, ?5) ' +
            'ON CONFLICT (id) DO UPDATE SET saved_at = excluded.saved_at, received_at = excluded.received_at, hash = excluded.hash, body = excluded.body',
        ).bind(id, at, now, hash, stored),
        env.DB.prepare(
          'INSERT INTO snapshots (id, day, saved_at, received_at, body) VALUES (?1, ?2, ?3, ?4, ?5) ' +
            'ON CONFLICT (id, day) DO UPDATE SET saved_at = excluded.saved_at, received_at = excluded.received_at, body = excluded.body',
        ).bind(id, day, at, now, stored),
      ];
      if (!had) {
        // A brand-new code: only so many a day.
        const used = await env.DB.prepare('SELECT new_saves FROM usage WHERE day = ?1').bind(day).first();
        if (used && used.new_saves >= NEW_CODES_PER_DAY) return reply({ error: 'busy, try again tomorrow' }, 429, { 'Retry-After': '3600' });
        writes.push(env.DB.prepare('INSERT INTO usage (day, new_saves) VALUES (?1, 1) ON CONFLICT (day) DO UPDATE SET new_saves = new_saves + 1').bind(day));
      }
      await env.DB.batch(writes);
      // Snapshots and day counts older than 30 days go.
      const cutoff = new Date(now - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
      ctx.waitUntil(
        env.DB.batch([
          env.DB.prepare('DELETE FROM snapshots WHERE day < ?1').bind(cutoff),
          env.DB.prepare('DELETE FROM usage WHERE day < ?1').bind(cutoff),
        ]).catch(() => {}),
      );
      return reply({ ok: true, savedAt: at });
    } catch {
      // The database said no (busy, or over the day's free use): say so
      // plainly, and say nothing about why.
      return reply({ error: 'try again later' }, 503, { 'Retry-After': '300' });
    }
  },
};

async function sha256(text) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
