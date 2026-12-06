// Cloud backup: a copy of the save kept online under a private cloud code,
// so progress survives a lost phone or a deleted home screen icon. The
// server is cloud/worker.js. The code lives in the save (save.cloud.code);
// on another device, typing it in fetches the copy back.

export const CLOUD_URL = 'https://late-checkout-saves.jxstrr0.workers.dev/v1/save/';
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // no 0, 1, I, L or O to misread

export function newCloudCode(random = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let out = '';
  while (out.length < 16) {
    for (const b of random(24)) {
      if (b < 248 && out.length < 16) out += ALPHABET[b % 31]; // 248 = 8 x 31, so every letter is equally likely
    }
  }
  return out;
}

// "K7QF2MXP9WCDHT4R" -> "K7QF-2MXP-9WCD-HT4R"; typed codes are cleaned up.
export const showCode = (code) => code.replace(/(.{4})(?=.)/g, '$1-');
export function cleanCode(text) {
  const c = String(text).toUpperCase().replace(/[^0-9A-Z]/g, '');
  return c.length === 16 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

// A fingerprint of the save, leaving out the cloud settings (their "last
// sent" time changes on every send). Two saves with the same fingerprint
// hold the same progress, so the second needn't be sent. It is worked out
// at once (no await), so a copy sent as the page closes still goes out.
// cyrb128, a fast 128-bit string hash: fine for spotting a change, not a
// security check (the server checks every save on its own).
export function saveFingerprint(save) {
  const { cloud, ...rest } = save || {};
  const str = JSON.stringify(rest);
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
  return [h1, h2, h3, h4].map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('');
}

// What goes to the server: the progress and settings, never the cloud
// section. That section holds the cloud code itself, which is the only key to
// the copy, so it stays on the device (the server files copies under a hash).
export function cloudBody(save, savedAt) {
  const { cloud, ...progress } = save || {};
  return JSON.stringify({ savedAt, save: progress });
}

export async function cloudSave(code, save, { keepalive = false } = {}) {
  const savedAt = Date.now();
  const r = await fetch(CLOUD_URL + code, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: cloudBody(save, savedAt),
    keepalive,
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  return savedAt;
}

// Resolves to { savedAt, save } or null when the code has no copy. The copy
// is someone else's data until it checks out: savedAt comes back as a real
// time or 0, and the save still has to pass saveFromData (js/save.js).
export async function cloudLoad(code) {
  const r = await fetch(CLOUD_URL + code, { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  return cloudCopy(await r.json());
}
export function cloudCopy(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const t = data.savedAt;
  const savedAt = typeof t === 'number' && Number.isFinite(t) && t > 0 && t <= 8.64e15 ? t : 0;
  return { savedAt, save: data.save };
}
