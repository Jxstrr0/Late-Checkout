// Progress saved on the device (localStorage). Every call survives a missing
// or full storage: the game still runs, it just forgets on reload.
import { emptyUpgrades } from './upgrades.js';
import { HOTEL_KEYS, HOTELS, SUITE, UPGRADES, GUEST_KEYS, TRACKS, KEEPSAKES, HONOURS, ENDLESS_LEVELS } from './config.js';
import { tidyStyle } from './style.js';
import { TROPHY_IDS } from './trophies.js';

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
    endless: {}, // best score and longest time per board: { starlite: { high: { best, time } } }
    hotels: { starlite: hotelEntry() }, // an entry appears when a hotel opens
    // style: { owned, maggie, hotels } appears with the first style bought (js/style.js)
    // keepsakes: { vacancy: true, ... } appears with the first guest of honour sent home happy
  };
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return freshSave();
    return tidySave(JSON.parse(raw));
  } catch {
    return freshSave();
  }
}

// A save can come from anyone (a hand-edited phone, a pasted copy), so every
// save is rebuilt field by field before the game uses it: unknown fields and
// hotels are dropped, numbers must be real and in range, ids must be ones
// the game has, and `__proto__` never comes across. A real save passes
// unchanged. A new field in the save needs a line here (tested in
// test/sim.test.js).
const own = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const isObj = (o) => o != null && typeof o === 'object' && !Array.isArray(o);
const MAX_MONEY = 1e9; // far past anything a real career reaches
const num = (v, lo, hi, dflt) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
const int = (v, lo, hi, dflt) => Math.round(num(v, lo, hi, dflt));
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const STEP_ID = /^[a-z0-9_-]{1,32}$/;
const SEEN_KEY = /^(story|coach)-[a-z0-9_-]{1,32}$/; // comics read, one-time coach cards shown

// Per-shift numbers (best scores) or flags (expert keys), shifts 1 to 10.
function tidyShifts(o, maxShifts, flag) {
  const out = {};
  if (!isObj(o)) return out;
  for (let n = 1; n <= maxShifts; n++) {
    if (!own(o, n)) continue;
    if (flag) { if (o[n] === true) out[n] = true; }
    else if (typeof o[n] === 'number' && Number.isFinite(o[n])) out[n] = num(o[n], -MAX_MONEY, MAX_MONEY, 0);
  }
  return out;
}

function tidyUpgrades(u, hotelKey) {
  const out = emptyUpgrades();
  if (!isObj(u)) return out;
  const h = HOTELS[hotelKey];
  const rooms = new Set();
  h.roomsPerFloor.forEach((n, f) => { for (let r = 1; r <= n; r++) rooms.add(`${f + 1}${String(r).padStart(2, '0')}`); });
  if (isObj(u.stars)) for (const id of rooms) if (own(u.stars, id)) {
    const t = int(u.stars[id], 0, UPGRADES.star.tiers, 0);
    if (t) out.stars[id] = t;
  }
  for (const k of ['lobby', 'shoes', 'cart', 'elevator', 'kitchen', 'press', 'porter']) out[k] = int(u[k], 0, UPGRADES[k].tiers, 0);
  if (Array.isArray(u.opened)) out.opened = [...new Set(u.opened.filter((id) => h.boarded.includes(id)))];
  return out;
}

function tidyHotel(e, hotelKey) {
  const max = HOTELS[hotelKey].shifts;
  const out = hotelEntry();
  if (!isObj(e)) return out;
  out.unlocked = int(e.unlocked, 1, max, 1);
  out.best = tidyShifts(e.best, max, false);
  out.expert = tidyShifts(e.expert, max, true);
  out.upgrades = tidyUpgrades(e.upgrades, hotelKey);
  if (e.cleared === true) out.cleared = true;
  return out;
}

export function tidySave(data) {
  const out = freshSave();
  if (!isObj(data)) return out;
  out.cash = num(data.cash, 0, MAX_MONEY, 0);
  out.keys = int(data.keys, 0, 1000, 0);
  if (Array.isArray(data.suite)) out.suite = [...new Set(data.suite.filter((id) => SUITE.some((it) => it.id === id)))];
  if (isObj(data.hotels)) for (const k of HOTEL_KEYS) if (own(data.hotels, k)) out.hotels[k] = tidyHotel(data.hotels[k], k);
  if (!out.hotels.starlite) out.hotels.starlite = hotelEntry();
  out.hotel = typeof data.hotel === 'string' && own(out.hotels, data.hotel) ? data.hotel : 'starlite';
  if (isObj(data.seen)) {
    for (const k of Object.keys(data.seen)) if (SEEN_KEY.test(k) && data.seen[k] === true) out.seen[k] = true;
    if (Array.isArray(data.seen.tutorial)) out.seen.tutorial = [...new Set(data.seen.tutorial.filter((id) => typeof id === 'string' && STEP_ID.test(id)))];
  }
  if (isObj(data.daily)) for (const d of Object.keys(data.daily).sort().slice(-30)) {
    if (DAY.test(d) && typeof data.daily[d] === 'number' && Number.isFinite(data.daily[d])) out.daily[d] = num(data.daily[d], -MAX_MONEY, MAX_MONEY, 0);
  }
  // The Holiday Shift: best score, and whether its gift was given.
  if (isObj(data.holiday)) {
    const hb = data.holiday.best;
    out.holiday = { best: typeof hb === 'number' && Number.isFinite(hb) ? num(hb, -MAX_MONEY, MAX_MONEY, 0) : null, gift: data.holiday.gift === true };
  }
  // Endless: one best score and longest time per hotel and level. A save
  // from before the five boards kept one { best, time }, from the Starlite
  // at today's High season numbers, so it moves there.
  if (isObj(data.endless)) {
    const board = (b) => isObj(b) && typeof b.best === 'number' && Number.isFinite(b.best) ? { best: num(b.best, -MAX_MONEY, MAX_MONEY, 0), time: num(b.time, 0, 1e6, 0) } : null;
    const old = board(data.endless);
    if (old) out.endless.starlite = { high: old };
    for (const h of HOTEL_KEYS) {
      if (!isObj(data.endless[h])) continue;
      for (const l of ENDLESS_LEVELS) {
        const b = board(data.endless[h][l]);
        if (b) (out.endless[h] ||= {})[l] = b;
      }
    }
  }
  // Styles (js/style.js): only known, owned looks, for hotels this save has.
  if (isObj(data.style)) out.style = tidyStyle(data.style, out);
  if (isObj(data.settings)) {
    const st = {};
    for (const k of ['musicVol', 'ambVol', 'sfxVol']) if (typeof data.settings[k] === 'number' && Number.isFinite(data.settings[k])) st[k] = num(data.settings[k], 0, 1, 0);
    for (const k of ['motion', 'bigText', 'shapes', 'dailyBadge', 'hints', 'music', 'sfx']) if (typeof data.settings[k] === 'boolean') st[k] = data.settings[k];
    // Switched-off music and hotel-sound versions, like "music-marlow-2".
    if (Array.isArray(data.settings.mute)) st.mute = [...new Set(data.settings.mute.filter((id) => typeof id === 'string' && MUTE_IDS.has(id)))];
    out.settings = st; // settingsOf fills in the rest and moves old switches over
  }
  // Lifetime stats and the guest book (both appear after the first shift).
  if (isObj(data.stats)) {
    out.stats = {};
    for (const k of STAT_KEYS) out.stats[k] = int(data.stats[k], 0, k === 'earned' ? MAX_MONEY : 1e7, 0);
  }
  if (isObj(data.journal)) {
    out.journal = {};
    for (const k of GUEST_KEYS) if (own(data.journal, k) && isObj(data.journal[k])) {
      const e = data.journal[k];
      out.journal[k] = { served: int(e.served, 0, 1e7, 0), five: int(e.five, 0, 1e7, 0) };
      if (typeof e.first === 'string' && DAY.test(e.first)) out.journal[k].first = e.first;
    }
  }
  // Trophies on the shelf (js/trophies.js), each with the day it was earned.
  if (isObj(data.trophies)) {
    const tr = {};
    for (const id of TROPHY_IDS) if (own(data.trophies, id) && typeof data.trophies[id] === 'string' && DAY.test(data.trophies[id])) tr[id] = data.trophies[id];
    out.trophies = tr;
  }
  // The hidden rose and cherry, once found.
  if (isObj(data.eggs)) {
    const eggs = {};
    for (const k of ['rose', 'cherry']) if (data.eggs[k] === true) eggs[k] = true;
    if (Object.keys(eggs).length) out.eggs = eggs;
  }
  // Keepsakes from the guests of honour, one per hotel's shift 10.
  if (isObj(data.keepsakes)) {
    const ks = {};
    for (const id of Object.keys(KEEPSAKES)) if (own(data.keepsakes, id) && data.keepsakes[id] === true) ks[id] = true;
    if (Object.keys(ks).length) out.keepsakes = ks;
  }
  // Bo Berry, the hotel dog: how many pats he has had, and the day of the first.
  if (isObj(data.bo)) {
    const pats = int(data.bo.pats, 0, 1e7, 0);
    if (pats) {
      out.bo = { pats };
      if (typeof data.bo.first === 'string' && DAY.test(data.bo.first)) out.bo.first = data.bo.first;
    }
  }
  // When a backup code was last made, and the cloud backup's code and last copy.
  const NOW_PLUS = Date.now() + 864e5;
  if (typeof data.lastBackup === 'number' && Number.isFinite(data.lastBackup)) out.lastBackup = num(data.lastBackup, 0, NOW_PLUS, 0);
  if (isObj(data.cloud)) {
    out.cloud = {
      code: typeof data.cloud.code === 'string' && /^[2-9A-HJKMNP-Z]{16}$/.test(data.cloud.code) ? data.cloud.code : null,
      on: data.cloud.on !== false,
      last: typeof data.cloud.last === 'number' && Number.isFinite(data.cloud.last) ? num(data.cloud.last, 0, NOW_PLUS, 0) : 0,
    };
  }
  return out;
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
export function recordShift(save, hotelKey, shiftNo, result, maxShifts = 10) {
  const { score, goal, expert } = result;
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
  // A guest of honour sent home with four hearts or more leaves a keepsake,
  // whether or not the goal was met, on any play of shift 10.
  let newKeepsake = null;
  const hon = result.stats?.honour;
  const id = hon?.keepsake && HONOURS[hon.hotel]?.keepsake;
  if (id && !next.keepsakes?.[id]) {
    next.keepsakes = { ...next.keepsakes, [id]: true };
    newKeepsake = id;
  }
  return { save: next, met, newKey, newHotel, newKeepsake };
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
// and endless mode. Each hotel's endless board opens with its own shift 10.
export const modesUnlocked = (save) => !!save.hotels.starlite?.cleared;
export const endlessOpen = (save, hotel) => !!save.hotels[hotel]?.cleared;

// Endless boards: one { best, time } per hotel and level, or null before the
// first run there. endlessBest and endlessTime look across every board.
export const endlessBoard = (save, hotel, level) => save.endless?.[hotel]?.[level] || null;
const boards = (save) => Object.values(save.endless || {}).flatMap((h) => Object.values(h));
export function endlessBest(save) {
  const all = boards(save).map((b) => b.best);
  return all.length ? Math.max(...all) : null;
}
export const endlessTime = (save) => Math.max(0, ...boards(save).map((b) => b.time));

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

// Endless keeps a best score and a longest time for each board. Every run
// leaves its board in the save, so a played board is one that is there.
export function recordEndless(save, hotel, level, score, time) {
  const next = structuredClone(save);
  const prev = endlessBoard(next, hotel, level);
  const newBest = prev == null || score > prev.best;
  const newTime = prev == null || time > prev.time;
  const b = { best: newBest ? score : prev.best, time: newTime ? time : prev.time };
  (next.endless[hotel] ||= {})[level] = b;
  return { save: next, best: b.best, time: b.time, newBest, newTime: newTime && prev != null };
}

// The Holiday Shift keeps a best score and pays no cash. Meeting its goal
// once gives Maggie the holiday styles (owned, ready in the shop).
export function recordHoliday(save, score, met, gifts = []) {
  const next = structuredClone(save);
  const prev = next.holiday?.best ?? null;
  const newBest = prev == null || score > prev;
  next.holiday = { best: newBest ? score : prev, gift: !!next.holiday?.gift };
  let gift = false;
  if (met && !next.holiday.gift) {
    next.holiday.gift = gift = true;
    next.style ||= { owned: [], maggie: {}, hotels: {} };
    next.style.owned ||= [];
    for (const k of gifts) if (!next.style.owned.includes(k)) next.style.owned.push(k);
  }
  return { save: next, best: next.holiday.best, newBest, gift };
}

// Lifetime stats, and the guest book: every guest type checked out at least
// once, how many, how many left at five hearts, and the day they first came.
// Every mode counts except the test hotel.
export const STAT_KEYS = ['shifts', 'served', 'walkouts', 'perfect', 'fast', 'bestChain', 'earned', 'seconds', 'goals', 'experts', 'stars'];
export function recordStats(save, shift, day) {
  const next = structuredClone(save);
  const st = (next.stats ||= Object.fromEntries(STAT_KEYS.map((k) => [k, 0])));
  for (const k of STAT_KEYS) st[k] ||= 0;
  const x = shift.stats;
  st.shifts++;
  st.served += x.served;
  st.walkouts += x.walkouts;
  st.perfect += x.perfect || 0;
  st.fast += x.fastServes;
  st.bestChain = Math.max(st.bestChain, x.bestChain);
  st.stars += x.stars || 0; // star guests checked out
  st.earned += Math.max(0, Math.round(shift.score));
  st.seconds += Math.round(shift.t);
  if (shift.goal != null && shift.score >= shift.goal) st.goals++;
  if (shift.expert != null && shift.score >= shift.expert) st.experts++;
  const j = (next.journal ||= {});
  for (const [type, g] of Object.entries(x.guests || {})) {
    if (!GUEST_KEYS.includes(type)) continue;
    const e = (j[type] ||= { served: 0, five: 0, first: day });
    e.served += g.served;
    e.five += g.five;
  }
  return next;
}

// Days in a row with a Daily Shift played, up to today (or yesterday, if
// today's is still waiting). The save keeps 30 days of Daily scores.
export function dailyStreak(save, today) {
  const d = new Date(`${today}T12:00:00Z`);
  const key = (x) => x.toISOString().slice(0, 10);
  if (save.daily[key(d)] == null) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (save.daily[key(d)] != null) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

// Every version that Settings can switch off: "<kind>-<hotel>-<1, 2 or 3>".
const MUTE_IDS = new Set(Object.entries(TRACKS).flatMap(([hotel, t]) => ['music', 'amb'].flatMap((kind) => t[kind].map((_, i) => `${kind}-${hotel}-${i + 1}`))));

// Settings live in the save. Volumes run 0 to 1; 0 is off. mute lists the
// music and hotel-sound versions switched off (see TRACKS in config.js).
export const DEFAULT_SETTINGS = { musicVol: 0.8, ambVol: 0.7, sfxVol: 0.9, motion: true, bigText: false, shapes: false, dailyBadge: false, hints: true };

export function settingsOf(save) {
  const s = (save.settings ||= {});
  // Older saves had on/off switches for music and sounds.
  if ('music' in s) { if (!('musicVol' in s)) { s.musicVol = s.music ? DEFAULT_SETTINGS.musicVol : 0; s.ambVol = s.music ? DEFAULT_SETTINGS.ambVol : 0; } delete s.music; }
  if ('sfx' in s) { if (!('sfxVol' in s)) s.sfxVol = s.sfx ? DEFAULT_SETTINGS.sfxVol : 0; delete s.sfx; }
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) if (!(k in s)) s[k] = v;
  if (!Array.isArray(s.mute)) s.mute = [];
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
    return tidySave(data);
  } catch {
    return null;
  }
}
