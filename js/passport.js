// The Longlight Passport (https://longlight.games/passport), a studio piece.
// The Passport collects a small "stamp" from every Longlight game: its name,
// version and a few headline numbers. This builds Late Checkout's stamp from
// the saved progress and keeps it under its own key,
// `late-checkout-passport`, where the bridge page (passport-stamp.html at the
// repo root) can read it when the Passport opens that page in a hidden
// frame. The "Add to Longlight Passport" button on the title card sends the
// same stamp by link instead.
//
// The stamp is not a save: it's rebuilt from the progress every time the game
// saves. Numbers only. `career_complete` = cleared the last shift of The
// Grand Tamarack (the story's ending).
//
// It uses window.LonglightPassport from js/passport-stamp.js (the studio kit,
// copied in unchanged, loaded by a plain <script> before the modules), so it
// does nothing in Node tests or a browser without it.
import { HOTELS, HOTEL_KEYS } from './config.js';
import { VERSION } from './version.js';
import { endlessBest } from './save.js';

export const STAMP_KEY = 'late-checkout-passport';
let last = '';

const kit = () => (typeof window !== 'undefined' && window.LonglightPassport) || null;
const whole = (v) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);

/** The stamp's fields for the progress as it stands, or null before the first shift is banked. Pure, for tests. */
export function stampFields(save) {
  const open = HOTEL_KEYS.filter((k) => save?.hotels?.[k]);
  const played = open.some((k) => Object.keys(save.hotels[k].best || {}).length);
  if (!played) return null;
  let cleared = 0, keys = 0, best = 0;
  for (const k of open) {
    const h = save.hotels[k];
    cleared += h.cleared ? HOTELS[k].shifts : Math.max(0, whole(h.unlocked) - 1);
    keys += Object.values(h.expert || {}).filter((v) => v === true).length;
    for (const v of Object.values(h.best || {})) best = Math.max(best, whole(v));
  }
  // The career is complete once the last hotel on the coast is cleared.
  const last = HOTEL_KEYS[HOTEL_KEYS.length - 1];
  const done = !!save.hotels[last]?.cleared;
  const here = HOTELS[HOTEL_KEYS.includes(save.hotel) ? save.hotel : open[open.length - 1]];
  const stats = [{ id: 'shifts_cleared', label: 'Shifts cleared', value: cleared }];
  const more = [
    ['hotels_open', 'Hotels opened', open.length],
    ['gold_keys', 'Gold keys earned', keys],
    ['best_shift', 'Best shift', best, '$'],
    ['suite_items', 'Suite items', save.suite?.length],
    ['endless_best', 'Endless best', endlessBest(save), '$'], // the best across every board
  ];
  for (const [id, label, v, unit] of more) if (whole(v)) stats.push(unit ? { id, label, value: whole(v), unit } : { id, label, value: whole(v) });
  const headline = done ? `Owner of ${HOTELS[last].name}` : `Now at ${here.name}`;
  return { game: 'latecheckout', ver: VERSION, headline, stats: stats.slice(0, 6), flags: done ? ['career_complete'] : [] };
}

/** The checked stamp, or null. */
export function makeStamp(save) {
  const P = kit();
  const f = P && stampFields(save);
  return f ? P.make(f) : null;
}

/** Keep the stamp for the bridge page, writing only when it changed. Never throws. */
export function syncStamp(save) {
  try {
    const s = makeStamp(save);
    if (!s) {
      // Started over: the old career's stamp goes with it.
      if (kit()) localStorage.removeItem(STAMP_KEY);
      last = '';
      return;
    }
    const j = JSON.stringify(s);
    if (j !== last && kit().save(STAMP_KEY, s)) last = j;
  } catch { /* play on */ }
}

/** Can this browser open the Passport? */
export const passportSupported = () => !!(kit() && kit().supported());

/** The button: open the Passport with the stamp, straight from the tap. Returns false when there's nothing to send. */
export function openStamp(save, onFail) {
  const s = makeStamp(save);
  if (!s) return false;
  syncStamp(save);
  kit().open(s).catch(() => onFail && onFail());
  return true;
}
