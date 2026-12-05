// Progress saved on the device (localStorage). Every call survives a missing
// or full storage: the game still runs, it just forgets on reload.
import { emptyUpgrades } from './upgrades.js';
import { HOTEL_KEYS, SUITE } from './config.js';

const KEY = 'late-checkout-save-v1';

export const hotelEntry = () => ({ unlocked: 1, best: {}, expert: {}, upgrades: emptyUpgrades() });

export function freshSave() {
  return {
    cash: 0, // shared by every hotel; upgrades stay with their hotel
    keys: 0, // gold keys, spent on the owner's suite
    hotel: 'starlite', // the hotel being played
    suite: [], // owner's suite items bought
    seen: {}, // story panels and tutorial steps already shown
    daily: {}, // best Daily Shift score by date
    endless: { best: null, time: 0 },
    hotels: { starlite: hotelEntry() }, // an entry appears when a hotel opens
  };
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return freshSave();
    const data = JSON.parse(raw);
    const base = freshSave();
    return { ...base, ...data, hotels: { ...base.hotels, ...data.hotels } };
  } catch {
    return freshSave();
  }
}

export function writeSave(save, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

// Bank a finished shift: score becomes cash, the goal unlocks the next
// shift, the first expert score on a shift earns a gold key, and clearing
// shift 10 opens the next hotel on the coast.
export function recordShift(save, hotelKey, shiftNo, { score, goal, expert }, maxShifts = 10) {
  const next = structuredClone(save);
  const h = next.hotels[hotelKey];
  next.cash += Math.max(0, score);
  h.best[shiftNo] = Math.max(h.best[shiftNo] ?? -Infinity, score);
  const met = score >= goal;
  if (met) h.unlocked = Math.min(maxShifts, Math.max(h.unlocked, shiftNo + 1));
  let newHotel = null;
  if (met && shiftNo >= maxShifts && !h.cleared) {
    h.cleared = true;
    const after = HOTEL_KEYS[HOTEL_KEYS.indexOf(hotelKey) + 1];
    if (after && !next.hotels[after]) {
      next.hotels[after] = hotelEntry();
      newHotel = after;
    }
  }
  let newKey = false;
  if (score >= expert && !h.expert[shiftNo]) {
    h.expert[shiftNo] = true;
    next.keys += 1;
    newKey = true;
  }
  return { save: next, met, newKey, newHotel };
}

// The owner's suite: gold keys furnish it, item by item.
export function buySuiteItem(save, id) {
  const it = SUITE.find((x) => x.id === id);
  if (!it || save.suite.includes(id)) return { ok: false, reason: 'owned', save };
  if (save.keys < it.keys) return { ok: false, reason: 'keys', save };
  const next = structuredClone(save);
  next.keys -= it.keys;
  next.suite.push(id);
  return { ok: true, save: next };
}

// Clearing the Starlite (the goal on its last shift) unlocks the Daily Shift
// and endless mode.
export const modesUnlocked = (save) => !!save.hotels.starlite?.cleared;

// The Daily Shift and endless mode keep a best score but pay no cash, so the
// campaign's upgrade economy stays as tuned.
export function recordDaily(save, day, score) {
  const next = structuredClone(save);
  const prev = next.daily[day];
  const newBest = prev == null || score > prev;
  if (newBest) next.daily[day] = score;
  // Keep a short history, not every day ever played.
  const days = Object.keys(next.daily).sort();
  for (const d of days.slice(0, Math.max(0, days.length - 30))) delete next.daily[d];
  return { save: next, best: next.daily[day], newBest };
}

export function recordEndless(save, score, time) {
  const next = structuredClone(save);
  const prev = next.endless.best;
  const newBest = prev == null || score > prev;
  if (newBest) next.endless = { best: score, time };
  return { save: next, best: next.endless.best, newBest };
}

// Settings live in the save. Volumes run 0 to 1; 0 is off.
export const DEFAULT_SETTINGS = { musicVol: 0.8, ambVol: 0.7, sfxVol: 0.9, motion: true, hints: true };

export function settingsOf(save) {
  const s = (save.settings ||= {});
  // Older saves had on/off switches for music and sounds.
  if ('music' in s) { if (!('musicVol' in s)) { s.musicVol = s.music ? DEFAULT_SETTINGS.musicVol : 0; s.ambVol = s.music ? DEFAULT_SETTINGS.ambVol : 0; } delete s.music; }
  if ('sfx' in s) { if (!('sfxVol' in s)) s.sfxVol = s.sfx ? DEFAULT_SETTINGS.sfxVol : 0; delete s.sfx; }
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) if (!(k in s)) s[k] = v;
  return s;
}

// Back up and restore: the whole save as one line of text, "LC1:" then
// base64 of its JSON, so it can be copied into a note or kept as a file.
const CODE = 'LC1:';

export function backupCode(save) {
  const bytes = new TextEncoder().encode(JSON.stringify(save));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return CODE + btoa(bin);
}

// Returns the save in a code, or null if the code is not a Late Checkout save.
export function readBackup(code) {
  try {
    const s = String(code).trim().replace(/\s+/g, '');
    if (!s.startsWith(CODE)) return null;
    const bin = atob(s.slice(CODE.length));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!data || typeof data !== 'object' || typeof data.cash !== 'number' || !data.hotels || typeof data.hotels !== 'object') return null;
    const base = freshSave();
    return { ...base, ...data, hotels: { ...base.hotels, ...data.hotels } };
  } catch {
    return null;
  }
}
