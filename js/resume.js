// Keeping a shift under way: the shift is written to this phone as it goes,
// so if the phone closes the game, the start screen offers it back
// ("Continue your shift", js/main.js). It is a note of its own, never part of
// the save, so it isn't in a backup code or the cloud copy.
import { createShift, idsUsed, idsFrom } from './sim.js';
import { VERSION } from './version.js';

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

export function unpackShift(text) {
  const d = JSON.parse(text, unpack);
  const s = createShift(d.shift.plan);
  Object.assign(s, d.shift);
  s.rng.state = d.rng;
  if (s.starRng) s.starRng.state = d.starRng;
  idsFrom(d.ids);
  return s;
}

// about: { mode, hotel, shiftNo }, what main.js needs to pick it up again.
// The game's version goes with it: after an update the rules may have
// changed, so an older version's shift is let go.
export function keepShift(s, about, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ v: VERSION, ...about, left: s.clock, text: packShift(s) }));
  } catch {} // no room or no storage: the shift just isn't kept
}

// What is kept, or null: { mode, hotel, shiftNo, left, text }.
export function keptShift(storage = globalThis.localStorage) {
  try {
    const k = JSON.parse(storage.getItem(KEY));
    return k?.v === VERSION && typeof k.text === 'string' ? k : null;
  } catch {
    return null;
  }
}

export function dropShift(storage = globalThis.localStorage) {
  try { storage.removeItem(KEY); } catch {}
}
