// Late Checkout cloud backup: a Cloudflare Worker with one KV namespace
// (binding SAVES). The game keeps a copy of the save here under a private
// cloud code that only the player's device knows.
//
//   GET  /v1/save/<code>   the latest copy, or 404
//   PUT  /v1/save/<code>   body { savedAt, save }; stores it
//
// Codes are 16 characters (about 79 bits), so they cannot be guessed. KV
// keys are a hash of the code, so a listing of the namespace reveals none.
// Each PUT also keeps one snapshot per day for 30 days, so a bad overwrite
// can be undone by hand. Deployed with the Cloudflare API (see README).

const ORIGINS = ['https://latecheckout.longlight.games', 'http://localhost:8124'];
const CODE = /^[2-9A-HJKMNP-Z]{16}$/;
const MAX_BYTES = 128 * 1024;
const DAY_TTL = 30 * 24 * 3600;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/v1\/save\/([A-Za-z0-9-]{16,24})$/);
    if (!m) return reply({ error: 'not found' }, 404);
    const code = m[1].toUpperCase().replace(/-/g, '');
    if (!CODE.test(code)) return reply({ error: 'bad code' }, 400);
    const key = 'save:' + (await sha256(code));

    if (req.method === 'GET') {
      const v = await env.SAVES.get(key);
      if (!v) return reply({ error: 'no save for this code' }, 404);
      return new Response(v, { headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }

    if (req.method === 'PUT') {
      const body = await req.text();
      if (body.length > MAX_BYTES) return reply({ error: 'too big' }, 413);
      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return reply({ error: 'not JSON' }, 400);
      }
      const save = data && data.save;
      if (!save || typeof save !== 'object' || typeof save.cash !== 'number' || !save.hotels || typeof data.savedAt !== 'number') {
        return reply({ error: 'not a Late Checkout save' }, 400);
      }
      const stored = JSON.stringify({ savedAt: data.savedAt, receivedAt: Date.now(), save });
      await env.SAVES.put(key, stored);
      const day = new Date().toISOString().slice(0, 10);
      await env.SAVES.put(`${key}:${day}`, stored, { expirationTtl: DAY_TTL });
      return reply({ ok: true, savedAt: data.savedAt });
    }

    return reply({ error: 'method not allowed' }, 405);
  },
};

async function sha256(text) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
