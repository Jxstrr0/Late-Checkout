// Late Checkout cloud backup: a Cloudflare Worker with a D1 database
// (binding DB, tables in cloud/schema.sql). The game keeps a copy of the save
// here under a private cloud code that only the player's device knows.
//
//   GET  /v1/save/<code>   the latest copy, or 404
//   PUT  /v1/save/<code>   body { savedAt, save }; stores it
//
// Codes are 16 characters (about 79 bits), so they cannot be guessed. Rows
// are filed under a SHA-256 hash of the code, so the tables reveal none.
// Each PUT also keeps one snapshot per day for 30 days, so a bad overwrite
// can be undone by hand. A save identical to the stored one is not written
// again. Every query is a prepared statement with bound values.
//
// Until 1.30.1 the saves lived in the KV namespace bound as SAVES. While that
// binding is still there, a code with nothing in D1 is looked up in KV, so
// a copy made before the move can still be restored. Deployed with the
// Cloudflare API (see README).

const ORIGINS = ['https://latecheckout.longlight.games', 'http://localhost:8124'];
const CODE = /^[2-9A-HJKMNP-Z]{16}$/;
const MAX_BYTES = 128 * 1024;
const KEEP_DAYS = 30;

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    };
    const headers = { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const m = new URL(req.url).pathname.match(/^\/v1\/save\/([A-Za-z0-9-]{16,24})$/);
    if (!m) return reply({ error: 'not found' }, 404);
    const code = m[1].toUpperCase().replace(/-/g, '');
    if (!CODE.test(code)) return reply({ error: 'bad code' }, 400);
    const id = await sha256(code);

    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT body FROM saves WHERE id = ?1').bind(id).first();
      if (row) return new Response(row.body, { headers });
      const old = env.SAVES ? await env.SAVES.get('save:' + id) : null;
      if (old) return new Response(old, { headers });
      return reply({ error: 'no save for this code' }, 404);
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
      if (!save || typeof save !== 'object' || Array.isArray(save) || typeof save.cash !== 'number' || !save.hotels || typeof data.savedAt !== 'number' || !Number.isFinite(data.savedAt)) {
        return reply({ error: 'not a Late Checkout save' }, 400);
      }
      // The same progress as the stored copy (the game's own cloud settings
      // aside): nothing to write.
      const { cloud, ...progress } = save;
      const hash = await sha256(JSON.stringify(progress));
      const now = Date.now();
      const day = new Date(now).toISOString().slice(0, 10);
      const same = await env.DB.prepare('SELECT 1 FROM saves WHERE id = ?1 AND hash = ?2').bind(id, hash).first();
      if (same) return reply({ ok: true, savedAt: data.savedAt, unchanged: true });

      const stored = JSON.stringify({ savedAt: data.savedAt, receivedAt: now, save });
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO saves (id, saved_at, received_at, hash, body) VALUES (?1, ?2, ?3, ?4, ?5) ' +
            'ON CONFLICT (id) DO UPDATE SET saved_at = excluded.saved_at, received_at = excluded.received_at, hash = excluded.hash, body = excluded.body',
        ).bind(id, data.savedAt, now, hash, stored),
        env.DB.prepare(
          'INSERT INTO snapshots (id, day, saved_at, received_at, body) VALUES (?1, ?2, ?3, ?4, ?5) ' +
            'ON CONFLICT (id, day) DO UPDATE SET saved_at = excluded.saved_at, received_at = excluded.received_at, body = excluded.body',
        ).bind(id, day, data.savedAt, now, stored),
      ]);
      // Snapshots older than 30 days go (KV used to expire them by itself).
      const cutoff = new Date(now - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
      ctx.waitUntil(env.DB.prepare('DELETE FROM snapshots WHERE day < ?1').bind(cutoff).run().catch(() => {}));
      return reply({ ok: true, savedAt: data.savedAt });
    }

    return reply({ error: 'method not allowed' }, 405);
  },
};

async function sha256(text) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
