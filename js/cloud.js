// Cloud backup: a copy of the save kept online under a private cloud code,
// so progress survives a lost phone or a deleted home screen icon. The code
// lives in the save (save.cloud.code); on another device, typing it in
// fetches the copy back.
//
// Since 1.46.0.1 (Kelbo, 11 December 2026) copies go to the shared Longlight
// saves service, as the save's backup code (js/save.js), the same as every
// other Longlight game. The game's own older Worker (cloud/worker.js) is only
// read now: a code with no copy on the shared service yet is looked up there,
// and the next copy moves it over.
import { backupCode, backupCodeNow, readBackupCode, tidySave, STAT_KEYS } from './save.js';

export const CLOUD_URL = 'https://saves.longlight.games/v1/latecheckout/';
export const OLD_CLOUD_URL = 'https://late-checkout-saves.jxstrr0.workers.dev/v1/save/';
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
// security check (the server checks every save on its own). Tidied first, so
// the same progress gives the same fingerprint before and after a reload
// (play adds fields at the end, loading puts them in a fixed order).
export const saveFingerprint = (save) => fingerprint(tidySave(save));

// Up to 1.51.2.0 the mark on a sent copy was taken without tidying. The text
// on the phone still has that version's order, so this tells whether its save
// had gone up as it stands: then only the mark is old, not the copy.
export function sentAsItStands(text, sent) {
  try { return !!sent && fingerprint(JSON.parse(text)) === sent; } catch { return false; }
}

function fingerprint({ cloud, ...rest }) {
  // "shared|" marks copies sent to the shared saves service, so a save last
  // sent to the older Worker counts as changed and goes over once.
  const str = 'shared|' + JSON.stringify(rest);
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

// What goes to the server: the save as its backup code and when it was made.
// A backup code never carries the cloud code (only "backup is on"), and the
// cloud code is the only key to the copy, so it stays on the device (the
// server files copies under a hash).
export function cloudBody(backup, savedAt, over = null) {
  return JSON.stringify(over === null ? { savedAt, code: backup } : { savedAt, code: backup, over });
}

// A copy sent as the page is put away has to start at once, so it uses the
// backup code's plain form, which needs no await (still well under the
// service's 64 KB).
// `over` says which copy this one may replace: the service's own time on it
// (receivedAt), 0 for "there was none", or null when that isn't known. If
// another copy is there by then, the service writes nothing and answers 409.
// Resolves to when it was made and the service's time on it.
export async function cloudSave(code, save, over = null, { keepalive = false } = {}) {
  const savedAt = Date.now();
  const body = cloudBody(keepalive ? backupCodeNow(save) : await backupCode(save), savedAt, over);
  const r = await fetch(CLOUD_URL + code, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive,
    cache: 'no-store',
  });
  if (!r.ok) throw Object.assign(new Error(`cloud ${r.status}`), { status: r.status });
  return { savedAt, at: serviceTime(await r.json()) };
}

// Send a copy over the one last seen (`over`, as above). When another copy
// got there first, look once more: a newer game from another phone is left
// alone ({ ahead: true, at }), anything else is replaced, that one copy only.
// A copy sent as the page closes can't wait for that: the next look sorts it.
// `mine` gives the save as it is now, because play goes on during a send.
export async function cloudSend(code, mine, over, { leaving = false } = {}) {
  try {
    return await cloudSave(code, mine(), over, { keepalive: leaving });
  } catch (e) {
    if (e.status !== 409 || leaving) throw e;
  }
  const { copy, at } = await sharedLoad(code);
  return copyIsAhead(copy, mine()) ? { ahead: true, at } : cloudSave(code, mine(), at);
}

// Does the copy online hold play this phone doesn't have? Then another phone
// with the same cloud code has played on, and sending would wipe it. A newer
// time alone isn't enough: a copy sent as this page closed can be one too.
// This phone's own last copy is known by the service's time on it (cloud.at),
// because two phones' clocks can disagree. Without that, by when it was made.
export function copyIsAhead(copy, save) {
  if (!copy) return false;
  const { at, last } = save.cloud || {};
  if (at && copy.at ? copy.at === at : copy.savedAt <= (last || 0)) return false;
  return STAT_KEYS.some((k) => (copy.save.stats?.[k] || 0) > (save.stats?.[k] || 0));
}

// The copy on the shared service (null when it has none, or one that can't be
// read) and what to send `over` it: 0 when there is none.
export async function sharedLoad(code) {
  const r = await fetch(CLOUD_URL + code, { cache: 'no-store' });
  if (r.status === 404) return { copy: null, at: 0 };
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  const data = await r.json();
  return { copy: await sharedCopy(data), at: serviceTime(data) };
}
// Resolves to { savedAt, at, save, old } or null when the code has no copy
// anywhere. The shared service is asked first; only when it has no copy is
// the older Worker asked (old: true). The copy is someone else's data until
// it checks out: savedAt comes back as a real time or 0, and the save still
// has to pass saveFromData (js/save.js).
export async function cloudLoad(code) {
  const { copy: shared, at } = await sharedLoad(code);
  if (shared) return shared;
  const o = await fetch(OLD_CLOUD_URL + code, { cache: 'no-store' });
  if (o.status === 404) return null;
  if (!o.ok) throw new Error(`cloud ${o.status}`);
  const copy = cloudCopy(await o.json());
  return copy && { ...copy, at, old: true };
}
const cleanTime = (t) => (typeof t === 'number' && Number.isFinite(t) && t > 0 && t <= 8.64e15 ? t : 0);
// The service's own time on a copy, or null when an answer has none to use.
const serviceTime = (data) => (Number.isSafeInteger(data?.receivedAt) && cleanTime(data.receivedAt)) || null;
// A copy from the shared service: { savedAt, code } with the backup code.
export async function sharedCopy(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.code !== 'string') return null;
  const read = await readBackupCode(data.code);
  return read.save ? { savedAt: cleanTime(data.savedAt), at: serviceTime(data), save: read.save, old: false } : null;
}
// A copy from the older Worker: { savedAt, save }.
export function cloudCopy(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  return { savedAt: cleanTime(data.savedAt), save: data.save };
}
