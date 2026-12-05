// Progress saved on the device (localStorage). Every call survives a missing
// or full storage: the game still runs, it just forgets on reload.
import { emptyUpgrades } from './upgrades.js';

const KEY = 'late-checkout-save-v1';

export function freshSave() {
  return {
    cash: 0,
    keys: 0, // gold keys, spent on the owner's suite in stage 7
    daily: {}, // best Daily Shift score by date
    endless: { best: null, time: 0 },
    hotels: { starlite: { unlocked: 1, best: {}, expert: {}, upgrades: emptyUpgrades() } },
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
// shift, and the first expert score on a shift earns a gold key.
export function recordShift(save, hotelKey, shiftNo, { score, goal, expert }, maxShifts = 10) {
  const next = structuredClone(save);
  const h = next.hotels[hotelKey];
  next.cash += Math.max(0, score);
  h.best[shiftNo] = Math.max(h.best[shiftNo] ?? -Infinity, score);
  const met = score >= goal;
  if (met) h.unlocked = Math.min(maxShifts, Math.max(h.unlocked, shiftNo + 1));
  if (met && shiftNo >= maxShifts) h.cleared = true;
  let newKey = false;
  if (score >= expert && !h.expert[shiftNo]) {
    h.expert[shiftNo] = true;
    next.keys += 1;
    newKey = true;
  }
  return { save: next, met, newKey };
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
