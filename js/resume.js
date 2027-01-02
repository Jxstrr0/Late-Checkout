// Keeping a shift under way: the shift is written to this phone as it goes,
// so if the phone closes the game, the start screen offers it back
// ("Continue your shift", js/main.js). It is a note of its own, never part of
// the save, so it isn't in a backup code or the cloud copy.
import { createShift, step, idsUsed, idsFrom } from './sim.js';
import { VERSION } from './version.js';
import { deviceStorage } from './save.js';

const KEY = 'late-checkout-shift-v1';

// Rebuilt from the plan every time, so not written down: the building, the
// rules, the lookups, and the seeded draws (only where they have got to).
const REBUILT = ['layout', 'rules', 'stations', 'neighbours', 'rng', 'starRng', 'events'];

// JSON has no Infinity, which an open-ended wait uses.
const FOREVER = '\u221e';
const pack = (k, v) => (v === Infinity ? FOREVER : v);
const unpack = (k, v) => (v === FOREVER ? Infinity : v);

export function packShift(s) {
  const kept = { ...s };
  for (const k of REBUILT) delete kept[k];
  return JSON.stringify({ ids: idsUsed(), rng: s.rng.state, starRng: s.starRng?.state, shift: kept }, pack);
}

// Is a kept value the same kind of thing the game itself puts there? A note
// on the phone can be bent, and a bent shift would freeze the game on every
// "Continue". null stands for "nothing just now" in many places.
const kind = (v) => (v === null || v === undefined ? 'none' : Array.isArray(v) ? 'list' : typeof v);
const LISTS_OF_THINGS = ['rooms', 'parties', 'schedule', 'rack'];
const MAX_LENGTH = 3600; // seconds, far past the longest shift
const MIN_PACE = 0.1; // far below any hotel's

function build(d) {
  const { length, pace = 1 } = d.shift.plan;
  if (length !== undefined && !(Number.isFinite(length) && length >= 0 && length <= MAX_LENGTH)) throw new Error('shift length');
  // Guests are drawn a step of this size at a time: none, or backwards, and the drawing never ends.
  if (!(pace >= MIN_PACE && Number.isFinite(pace))) throw new Error('shift pace');
  const s = createShift(d.shift.plan);
  for (const [k, v] of Object.entries(s)) {
    if (REBUILT.includes(k) || kind(v) === 'none') continue;
    if (d.shift.plan.endless && (k === 'goal' || k === 'expert') && d.shift[k] === null) continue; // an endless run has neither
    if (kind(d.shift[k]) !== kind(v)) throw new Error(`shift ${k}`);
    if (typeof v === 'number' && Number.isNaN(d.shift[k])) throw new Error(`shift ${k}`);
  }
  // An endless run draws its next guests from this time on.
  if (s.endless && !['nextT', 'walkouts', 'lives'].every((k) => d.shift.endless[k] >= 0 && Number.isFinite(d.shift.endless[k]))) throw new Error('shift endless');
  if (d.shift.rooms.length !== s.rooms.length) throw new Error('shift rooms');
  for (const k of LISTS_OF_THINGS) if (d.shift[k].some((x) => kind(x) !== 'object')) throw new Error(`shift ${k}`);
  Object.assign(s, d.shift);
  s.rng.state = d.rng;
  if (s.starRng) s.starRng.state = d.starRng;
  return s;
}

// Throws on a note the game can't play, after trying it for a moment on a copy.
export function unpackShift(text) {
  const read = () => JSON.parse(text, unpack);
  const trial = build(read());
  for (let i = 0; i < 30; i++) step(trial, 1 / 60);
  const d = read();
  const s = build(d);
  idsFrom(d.ids);
  return s;
}

// about: { mode, hotel, shiftNo }, what main.js needs to pick it up again.
// The game's version goes with it: after an update the rules may have
// changed, so an older version's shift is let go, unless it is listed here:
// these rules play its shifts on as they are. Empty the list when a release
// changes a building or what a shift holds.
const PLAYS_ON = ['1.51.2.0', '1.51.3.2', '1.52.0.0'];
export function keepShift(s, about, storage = deviceStorage()) {
  try {
    storage.setItem(KEY, JSON.stringify({ v: VERSION, ...about, left: s.clock, text: packShift(s) }));
  } catch {} // no room or no storage: the shift just isn't kept
}

// What is kept, or null: { mode, hotel, shiftNo, left, text }.
export function keptShift(storage = deviceStorage()) {
  try {
    const k = JSON.parse(storage.getItem(KEY));
    return (k?.v === VERSION || PLAYS_ON.includes(k?.v)) && typeof k.text === 'string' ? k : null;
  } catch {
    return null;
  }
}

export function dropShift(storage = deviceStorage()) {
  try { storage.removeItem(KEY); } catch {}
}
