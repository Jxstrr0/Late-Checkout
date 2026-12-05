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

export async function cloudSave(code, save, { keepalive = false } = {}) {
  const savedAt = Date.now();
  const r = await fetch(CLOUD_URL + code, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ savedAt, save }),
    keepalive,
    cache: 'no-store',
  });
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  return savedAt;
}

// Resolves to { savedAt, save } or null when the code has no copy.
export async function cloudLoad(code) {
  const r = await fetch(CLOUD_URL + code, { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  return r.json();
}
