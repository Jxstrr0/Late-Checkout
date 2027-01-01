// Progress saved on the device (localStorage). Every call survives a missing
// or full storage: the game still runs, it just forgets on reload.
import { emptyUpgrades } from './upgrades.js';
import { roomIdsOf } from './layout.js';
import { HOTEL_KEYS, HOTELS, SUITE, UPGRADES, GUEST_KEYS, TRACKS, KEEPSAKES, HONOURS, ENDLESS_LEVELS, RIVAL, FIXUPS, chapterOf } from './config.js';
import { tidyStyle } from './style.js';
import { HERO_IDS } from './hero.js';
import { TROPHY_IDS } from './trophies.js';

const KEY = 'late-checkout-save-v1';

// This phone's storage, or null. A browser told to block site data throws at
// the mention of localStorage, which stopped the game before it drew anything.
export function deviceStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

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
    // hero: 'maggie' or 'milo' appears once the player picks an innkeeper (js/hero.js); none means Maggie
    // style: { owned, maggie, milo, hotels } appears with the first style bought (js/style.js)
    // keepsakes: { vacancy: true, ... } appears with the first guest of honour sent home happy
  };
}

// The save as this page last read or wrote it, to spot another open tab (or
// a second window) having written a newer one since.
let lastRaw = null;
export const savedText = () => lastRaw;
export function savedElsewhere(storage = deviceStorage()) {
  try {
    const raw = storage?.getItem(KEY) ?? null;
    return raw !== null && raw !== lastRaw;
  } catch {
    return false;
  }
}

export function loadSave(storage = deviceStorage()) {
  let raw = null;
  unread = null;
  try {
    raw = storage?.getItem(KEY) ?? null;
    lastRaw = raw;
    if (!raw) return freshSave();
    const data = JSON.parse(raw);
    if (isObj(data)) return tidySave(data);
  } catch {}
  if (raw) putAside(raw, storage);
  return freshSave();
}

// A save that can't be read is put aside as it is, before a blank one takes
// its place. Its text stays on this phone, under a key of its own: never in
// the save, so never in a backup code or the cloud copy. An older one is
// never lost to a newer one: the newer text goes under it.
const ASIDE = 'late-checkout-save-unread';
let unread = null; // the text the last load couldn't read, to tell the player
export const unreadSave = () => unread;
export function asideSave(storage = deviceStorage()) {
  try {
    return storage?.getItem(ASIDE) || null;
  } catch {
    return null;
  }
}
function putAside(raw, storage) {
  if (!/[^\s\0]/.test(raw)) return; // nothing in it to keep
  unread = raw;
  const older = asideSave(storage);
  if (older?.includes(raw)) return;
  try { storage.setItem(ASIDE, older ? `${older}\n\n${raw}` : raw); } catch {} // no room: it can still be copied now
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
  const rooms = new Set(roomIdsOf(h));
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
  // A hotel added to the coast after this save cleared the one before it
  // (hotels 6 to 8, December 2026) opens straight away, as it would have.
  HOTEL_KEYS.forEach((k, i) => {
    const after = HOTEL_KEYS[i + 1];
    if (after && out.hotels[k]?.cleared && !out.hotels[after]) out.hotels[after] = hotelEntry();
  });
  out.hotel = typeof data.hotel === 'string' && own(out.hotels, data.hotel) ? data.hotel : 'starlite';
  // The innkeeper (js/hero.js). Before the styles: their look depends on it.
  if (typeof data.hero === 'string' && HERO_IDS.includes(data.hero)) out.hero = data.hero;
  if (isObj(data.seen)) {
    for (const k of Object.keys(data.seen)) if (SEEN_KEY.test(k) && data.seen[k] === true) out.seen[k] = true;
    if (Array.isArray(data.seen.tutorial)) out.seen.tutorial = [...new Set(data.seen.tutorial.filter((id) => typeof id === 'string' && STEP_ID.test(id)))];
  }
  if (isObj(data.daily)) for (const d of Object.keys(data.daily).sort().slice(-30)) {
    if (DAY.test(d) && typeof data.daily[d] === 'number' && Number.isFinite(data.daily[d])) out.daily[d] = num(data.daily[d], -MAX_MONEY, MAX_MONEY, 0);
  }
  // Where the last Daily Shift was played (dailyHotels).
  if (isObj(data.dailyAt) && typeof data.dailyAt.day === 'string' && DAY.test(data.dailyAt.day) && typeof data.dailyAt.hotel === 'string' && own(out.hotels, data.dailyAt.hotel)) out.dailyAt = { day: data.dailyAt.day, hotel: data.dailyAt.hotel };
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
    for (const k of ['motion', 'bigText', 'shapes', 'dailyBadge', 'hints', 'hard', 'muted', 'music', 'sfx']) if (typeof data.settings[k] === 'boolean') st[k] = data.settings[k];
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
  // Chapter 2 (December 2026). Rival ribbons: which of each River Road
  // hotel's shifts 3, 6 and 9 beat Delphine Rook. The fix-up theme picked
  // for each, and the map tab open last.
  if (isObj(data.ribbons)) {
    const rb = {};
    for (const k of HOTEL_KEYS) if (chapterOf(k) === 2 && own(data.ribbons, k) && isObj(data.ribbons[k])) {
      const got = {};
      for (const n of RIVAL.shifts) if (data.ribbons[k][n] === true) got[n] = true;
      if (Object.keys(got).length) rb[k] = got;
    }
    if (Object.keys(rb).length) out.ribbons = rb;
  }
  if (isObj(data.fixup)) {
    const fx = {};
    for (const k of Object.keys(FIXUPS)) if (HOTEL_KEYS.includes(k) && own(data.fixup, k) && FIXUPS[k].some((t) => t.id === data.fixup[k])) fx[k] = data.fixup[k];
    if (Object.keys(fx).length) out.fixup = fx;
  }
  if (data.mapTab === 'river') out.mapTab = 'river';
  const run = int(data.expertRun, 0, 99, 0);
  if (run) out.expertRun = run;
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
    const code = typeof data.cloud.code === 'string' && /^[2-9A-HJKMNP-Z]{16}$/.test(data.cloud.code) ? data.cloud.code : null;
    out.cloud = {
      code,
      // Cloud backup is opt-in since 1.30: a save that already has a cloud
      // code keeps backing up (unless it was switched off); one without a
      // code backs up only if the player switched it on.
      on: data.cloud.on === true || (code !== null && data.cloud.on !== false),
      last: typeof data.cloud.last === 'number' && Number.isFinite(data.cloud.last) ? num(data.cloud.last, 0, NOW_PLUS, 0) : 0,
    };
    // Fingerprint of the last copy sent, so an unchanged save isn't sent again.
    if (typeof data.cloud.sent === 'string' && /^[0-9a-f]{32}$/.test(data.cloud.sent)) out.cloud.sent = data.cloud.sent;
    // The saves service's own time on that copy (js/cloud.js), so it is known again.
    if (Number.isSafeInteger(data.cloud.at) && data.cloud.at > 0 && data.cloud.at <= 8.64e15) out.cloud.at = data.cloud.at;
  }
  return out;
}

export function writeSave(save, storage = deviceStorage()) {
  try {
    const raw = JSON.stringify(save);
    storage?.setItem(KEY, raw);
    lastRaw = raw;
    return true;
  } catch {
    return false;
  }
}

// Bank a finished shift: score becomes cash, the goal unlocks the next
// shift, the first expert score on a shift earns a gold key, and clearing
// shift 10 opens the next hotel on the coast.
// Rook's final score on a rival shift: her line plus what her coach took.
export const rivalTotal = (rival) => (rival.target ?? 0) + (rival.poached || 0) * RIVAL.poach;

export function recordShift(save, hotelKey, shiftNo, result, maxShifts = 10) {
  const { score, goal, expert } = result;
  const next = structuredClone(save);
  const h = next.hotels[hotelKey];
  next.cash += Math.max(0, score);
  h.best[shiftNo] = Math.max(h.best[shiftNo] ?? -Infinity, score);
  // A rival shift (Chapter 2): finishing level with or ahead of Delphine
  // Rook earns its ribbon. The Cup Final is the one shift where beating her
  // is needed to clear it.
  const beat = result.rival ? score >= rivalTotal(result.rival) : null;
  if (beat) next.ribbons = { ...next.ribbons, [hotelKey]: { ...next.ribbons?.[hotelKey], [shiftNo]: true } };
  const newRibbon = !!beat && !save.ribbons?.[hotelKey]?.[shiftNo];
  const met = score >= goal && (!result.rival?.cup || !!beat);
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
  // Experts in a row, for the Hard mode offer (SHIFT.hardOffer, js/main.js).
  if (score >= expert) next.expertRun = Math.min(99, (save.expertRun || 0) + 1);
  else delete next.expertRun;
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
  return { save: next, met, newKey, newHotel, newKeepsake, beat, newRibbon };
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
export function recordDaily(save, day, score, hotel) {
  const next = structuredClone(save);
  if (hotel) next.dailyAt = { day, hotel };
  const prev = next.daily[day];
  const newBest = prev == null || score > prev;
  if (newBest) next.daily[day] = score;
  // Keep a short history, not every day ever played.
  const days = Object.keys(next.daily).sort();
  for (const d of days.slice(0, Math.max(0, days.length - 30))) delete next.daily[d];
  return { save: next, best: next.daily[day], newBest };
}

// The hotels today's Daily Shift may be held at: any that are open, until it
// has been played. Then it stays where it was, so opening another hotel
// doesn't move it and leave a best score from somewhere else.
export function dailyHotels(save, day) {
  const at = save.dailyAt;
  return at?.day === day && save.hotels[at.hotel] ? [at.hotel] : Object.keys(save.hotels);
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
export const DEFAULT_SETTINGS = { musicVol: 0.8, ambVol: 0.7, sfxVol: 0.9, motion: true, bigText: false, shapes: false, dailyBadge: false, hints: true, hard: false, muted: false };

export function settingsOf(save) {
  const s = (save.settings ||= {});
  // Older saves had on/off switches for music and sounds.
  if ('music' in s) { if (!('musicVol' in s)) { s.musicVol = s.music ? DEFAULT_SETTINGS.musicVol : 0; s.ambVol = s.music ? DEFAULT_SETTINGS.ambVol : 0; } delete s.music; }
  if ('sfx' in s) { if (!('sfxVol' in s)) s.sfxVol = s.sfx ? DEFAULT_SETTINGS.sfxVol : 0; delete s.sfx; }
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) if (!(k in s)) s[k] = v;
  if (!Array.isArray(s.mute)) s.mute = [];
  return s;
}

// Back up and restore: the whole save as one line of text, so it can be
// copied into a note or kept as a file. The shape follows the other Longlight
// games (Bump Stop's and Lombard's codes):
//
//   LC2:z<squashed save>.<7 check letters>
//
// - "z" + the save's JSON squashed with the browser's own deflate, written in
//   URL-safe letters. A browser without the squasher writes "p" + the plain
//   JSON instead (longer, but it loads everywhere).
// - The 7 check letters are a checksum of everything before them, so a code
//   that was cut off or changed in a message is turned away with a clear
//   message instead of loading the wrong progress.
//
// Old "LC1:" codes (plain base64 of the JSON, no check letters, made up to
// version 1.29) still load, so every backup a player already has keeps
// working. Codes are only ever read here, on the player's own phone. A code
// never carries the cloud code (since 1.31.2), and one inside an older code
// is left behind when it is read.
const CODE = 'LC2:';
const OLD_CODE = 'LC1:';
const CHECK_LEN = 7;
const MAX_UNSQUASHED = 4 * 1024 * 1024; // far past any real save; stops a "zip bomb" code

// base64url by hand, so it works the same in Node (the tests) and browsers.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_INDEX = Object.fromEntries([...B64].map((c, i) => [c, i]));
function toB64(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += B64[n & 63];
  }
  return out;
}
function fromB64(text) {
  if (text.length % 4 === 1) throw new Error('bad length');
  const out = [];
  for (let i = 0; i < text.length; i += 4) {
    const chunk = text.slice(i, i + 4);
    let n = 0;
    for (let j = 0; j < 4; j++) {
      const v = j < chunk.length ? B64_INDEX[chunk[j]] : 0;
      if (v === undefined) throw new Error('bad character');
      n = (n << 6) | v;
    }
    out.push((n >> 16) & 255);
    if (chunk.length > 2) out.push((n >> 8) & 255);
    if (chunk.length > 3) out.push(n & 255);
  }
  return Uint8Array.from(out);
}

// FNV-1a (32 bit) of the text, in base36, always 7 characters.
export function checkLetters(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(CHECK_LEN, '0');
}

// Squash and unsquash with the browser's own deflate (no download needed).
const canSquash = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
async function squash(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unsquash(bytes) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_UNSQUASHED) {
      await reader.cancel();
      throw new Error('too large');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// Undo what notes and chat apps do to a pasted code: spaces, line breaks,
// invisible characters and smart dashes.
const tidyCode = (text) => String(text).replace(/[\s​-‍⁠﻿]+/g, '').replace(/[‐-―−]/g, '-');

// The save inside a code (or a cloud copy) is someone else's data until it
// checks out: it must look like a Late Checkout save, then tidySave rebuilds it.
export function saveFromData(data) {
  if (!data || typeof data !== 'object' || typeof data.cash !== 'number' || !data.hotels || typeof data.hotels !== 'object') return null;
  return tidySave(data);
}

// A backup code is made to be copied about (a note, a message, a friend),
// so it never carries the cloud code: whoever holds a cloud code can read
// and replace that cloud copy. Only "cloud backup is on" travels with it.
const withoutCloudCode = (save) => {
  const { cloud, ...rest } = save;
  return cloud ? { ...rest, cloud: { code: null, on: cloud.on === true, last: 0 } } : rest;
};

// The save as a code. Resolves to a string like "LC2:z....abc1234".
export async function backupCode(save) {
  const bytes = new TextEncoder().encode(JSON.stringify(withoutCloudCode(save)));
  let payload = `p${toB64(bytes)}`;
  if (canSquash()) {
    try { payload = `z${toB64(await squash(bytes))}`; } catch { /* keep the plain one */ }
  }
  return `${CODE}${payload}.${checkLetters(CODE + payload)}`;
}
// The same code in its plain (unsquashed) form, made at once with no await:
// for a cloud copy sent as the page is put away.
export function backupCodeNow(save) {
  const payload = `p${toB64(new TextEncoder().encode(JSON.stringify(withoutCloudCode(save))))}`;
  return `${CODE}${payload}.${checkLetters(CODE + payload)}`;
}

// Reads a pasted code. Resolves to { save } when it loads, or { problem } with
// one of: 'empty', 'not-ours' (not a Late Checkout code), 'damaged' (cut off
// or changed: the check letters don't match), 'cant-open' (squashed on a
// phone whose browser can't unsquash), 'not-a-save'.
export async function readBackupCode(text) {
  const s = tidyCode(text);
  if (!s) return { problem: 'empty' };
  try {
    if (s.startsWith(OLD_CODE)) {
      const bytes = Uint8Array.from(atob(s.slice(OLD_CODE.length)), (c) => c.charCodeAt(0));
      const save = saveFromData(JSON.parse(new TextDecoder().decode(bytes)));
      return save ? { save: withoutCloudCode(save) } : { problem: 'not-a-save' };
    }
    if (!s.startsWith(CODE)) return { problem: 'not-ours' };
    const dot = s.lastIndexOf('.');
    if (dot < 0 || s.length - dot - 1 !== CHECK_LEN) return { problem: 'damaged' };
    const body = s.slice(0, dot);
    if (checkLetters(body) !== s.slice(dot + 1).toLowerCase()) return { problem: 'damaged' };
    const kind = body[CODE.length];
    let bytes = fromB64(body.slice(CODE.length + 1));
    if (kind === 'z') {
      if (!canSquash()) return { problem: 'cant-open' };
      bytes = await unsquash(bytes);
    } else if (kind !== 'p') return { problem: 'damaged' };
    // A code made before 1.31.2 holds its maker's cloud code: it is left behind.
    const save = saveFromData(JSON.parse(new TextDecoder().decode(bytes)));
    return save ? { save: withoutCloudCode(save) } : { problem: 'not-a-save' };
  } catch {
    return { problem: 'not-a-save' };
  }
}

// The save in a code, or null if it doesn't load (the simple form).
export async function readBackup(text) {
  return (await readBackupCode(text)).save || null;
}
