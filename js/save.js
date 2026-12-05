// Progress saved on the device (localStorage). Every call survives a missing
// or full storage: the game still runs, it just forgets on reload.
import { emptyUpgrades } from './upgrades.js';

const KEY = 'late-checkout-save-v1';

export function freshSave() {
  return {
    cash: 0,
    keys: 0, // gold keys, spent on the owner's suite in stage 7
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
  let newKey = false;
  if (score >= expert && !h.expert[shiftNo]) {
    h.expert[shiftNo] = true;
    next.keys += 1;
    newKey = true;
  }
  return { save: next, met, newKey };
}
