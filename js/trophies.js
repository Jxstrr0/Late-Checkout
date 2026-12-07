// Trophies (added December 2026): little rosettes for long-term goals, kept
// on the trophy shelf (open from the map). Pure, with no DOM, so the tests
// can check every one. Each trophy is earned once and kept for good, with
// the day it was earned in save.trophies ({ id: 'YYYY-MM-DD' }).
//
// test(c) says whether it is earned now. c = { save, shift, day }: shift is
// the shift just finished (null outside a results screen), so the trophies
// for a single shift can only be earned at the end of one. progress(save)
// gives [so far, needed] for the shelf's page, where it makes sense.
// colour: the rosette's colour; gold for the big ones. secret: shown as a
// question mark until earned.
import { GUEST_KEYS, HOTEL_KEYS, ALL_HOTEL_KEYS, HOTELS, SUITE, KEEPSAKES, RIVAL, chapterOf, chapterKeys } from './config.js';
import { dailyStreak, endlessTime } from './save.js';

// The coast's ten hotels (Chapter 1). The keepsake and endless trophies
// keep to these, so opening Chapter 2 doesn't move them for players
// partway there.
const CH1 = HOTEL_KEYS.filter((k) => chapterOf(k) === 1);
const stat = (save, k) => save.stats?.[k] || 0;
const keysEarned = (save) => HOTEL_KEYS.reduce((n, k) => n + Object.values(save.hotels[k]?.expert || {}).filter((v) => v === true).length, 0);
const guestsMet = (save) => GUEST_KEYS.filter((k) => save.journal?.[k]?.served).length;
const owned = (save) => save.style?.owned?.length || 0;
// Single-shift trophies count in the campaign, the Daily Shift, endless and
// the Holiday Shift, never in the test hotel (main.js leaves its shifts out).
const shiftStat = (c, k) => c.shift?.stats?.[k] || 0;
const cleared = (key) => ({
  test: (c) => !!c.save.hotels[key]?.cleared,
  progress: (save) => [save.hotels[key]?.cleared ? 10 : Math.max(0, (save.hotels[key]?.unlocked || 1) - 1), HOTELS[key].shifts],
});
// Chapter 2's rival ribbons: one for each rival shift where Maggie finished
// level with or ahead of Delphine Rook (save.ribbons[hotel][shift]).
const RIVER = ALL_HOTEL_KEYS.filter((k) => chapterOf(k) === 2);
const ribbonsOf = (save, k) => RIVAL.shifts.filter((n) => save.ribbons?.[k]?.[n] === true).length;
const allRibbons = (save) => RIVER.reduce((n, k) => n + ribbonsOf(save, k), 0);
// The Cup Final is the Bellwether's shift with the cupFinal special; its
// ribbon means Rook was beaten there, which is winning the Cup.
const CUP = Object.entries(HOTELS).flatMap(([k, h]) => Object.entries(h.specials || {}).filter(([, v]) => v === 'cupFinal').map(([n]) => [k, +n]))[0];
const count = (get, need) => ({ test: (c) => get(c.save) >= need, progress: (save) => [Math.min(need, get(save)), need] });

const ALL = [
  { id: 'first-night', name: 'First night', note: 'Finish your first shift.', icon: 'moon', colour: 'blue', ...count((s) => stat(s, 'shifts'), 1) },
  { id: 'nobody-left', name: 'Nobody left', note: 'Get through a shift of eight guests or more without a single walkout.', icon: 'door', colour: 'sage',
    test: (c) => !!c.shift && c.shift.stats.arrivals >= 8 && c.shift.stats.walkouts === 0 },
  { id: 'all-five', name: 'Five hearts all round', note: 'Check out every guest of a shift at five hearts (six guests or more).', icon: 'heart', colour: 'terracotta',
    test: (c) => !!c.shift && shiftStat(c, 'served') >= 6 && shiftStat(c, 'perfect') === shiftStat(c, 'served') && shiftStat(c, 'walkouts') === 0 },
  { id: 'chain', name: 'Chain reaction', note: 'Do the same job five times in a row for a chain of five.', icon: 'chain', colour: 'plum', ...count((s) => stat(s, 'bestChain'), 5) },
  { id: 'perfect-match', name: 'Perfect match', note: 'Raise a room’s tip multiplier all the way to ×4.', icon: 'match', colour: 'plum', test: (c) => shiftStat(c, 'bestMult') >= 4 },
  { id: 'quick', name: 'Quick on {her} feet', note: 'Make 100 fast deliveries.', icon: 'bolt', colour: 'blue', ...count((s) => stat(s, 'fast'), 100) },
  { id: 'gold-key', name: 'Gold key', note: 'Beat a shift’s expert score.', icon: 'key', colour: 'gold', ...count(keysEarned, 1) },
  { id: 'key-ring', name: 'Key ring', note: 'Earn ten gold keys.', icon: 'keys', colour: 'gold', ...count(keysEarned, 10) },
  { id: 'starlite', name: 'Roadside rescue', note: 'Clear the Starlite Motel.', icon: 'motel', colour: 'terracotta', ...cleared('starlite') },
  { id: 'marlow', name: 'Downtown darling', note: 'Clear Hotel Marlow.', icon: 'tower', colour: 'plum', ...cleared('marlow') },
  { id: 'stillwater', name: 'Lakeside legend', note: 'Clear Stillwater Lodge.', icon: 'lodge', colour: 'sage', ...cleared('stillwater') },
  { id: 'larch', name: 'Top of the ridge', note: 'Clear Larch Ridge Resort.', icon: 'peak', colour: 'blue', ...cleared('larch') },
  { id: 'grand', name: 'Grand finale', note: 'Clear The Grand Tamarack.', icon: 'dome', colour: 'gold', ...cleared('grand') },
  { id: 'boardwalk', name: 'Lifeguard on duty', note: 'Clear The Sandpiper.', icon: 'lighthouse', colour: 'blue', ...cleared('boardwalk') },
  { id: 'canyon', name: 'Under the big sky', note: 'Clear The Red Mesa Motor Lodge.', icon: 'mesa', colour: 'terracotta', ...cleared('canyon') },
  { id: 'castle', name: 'Lights on at Ravenmoor', note: 'Clear Ravenmoor Castle Inn.', icon: 'castle', colour: 'plum', ...cleared('castle') },
  { id: 'treetop', name: 'Keeping watch', note: 'Clear Cedar Hollow Treetop Lodge.', icon: 'forked', colour: 'sage', ...cleared('treetop') },
  { id: 'ice', name: 'Top of the map', note: 'Clear The Snowglass Ice Hotel.', icon: 'snowflake', colour: 'blue', ...cleared('ice') },
  // Chapter 2 (December 2026), on the shelf once the River Road opens.
  { id: 'cup-winner', name: 'Cup winner', note: 'Win the Cup Final: finish ahead of Delphine Rook for the Innkeepers\u2019 Cup.', icon: 'cup', colour: 'gold', chapter: 2,
    test: (c) => !!CUP && c.save.ribbons?.[CUP[0]]?.[CUP[1]] === true },
  { id: 'blue-ribbon', name: 'Blue ribbon', note: 'Beat Delphine Rook on every rival shift of one hotel.', icon: 'ribbon', colour: 'blue', chapter: 2,
    ...count((s) => Math.max(0, ...RIVER.map((k) => ribbonsOf(s, k))), RIVAL.shifts.length) },
  { id: 'ribbon-collector', name: 'Ribbon collector', note: `Earn all ${RIVER.length * RIVAL.shifts.length} rival ribbons on the River Road.`, icon: 'ribbons', colour: 'gold', chapter: 2,
    ...count(allRibbons, RIVER.length * RIVAL.shifts.length) },
  { id: 'guest-book', name: 'Full guest book', note: 'Meet ten kinds of guest.', icon: 'book', colour: 'terracotta', ...count(guestsMet, 10) },
  { id: 'happy-100', name: 'A hundred happy stays', note: 'Check out 100 guests at five hearts.', icon: 'hearts', colour: 'terracotta', ...count((s) => stat(s, 'perfect'), 100) },
  { id: 'open-all-hours', name: 'Open all hours', note: 'Check out 500 guests.', icon: 'bell', colour: 'gold', ...count((s) => stat(s, 'served'), 500) },
  { id: 'red-carpet', name: 'Red carpet', note: 'Check out 25 VIPs.', icon: 'crown', colour: 'plum', ...count((s) => s.journal?.vip?.served || 0, 25) },
  { id: 'rave', name: 'Rave review', note: 'Send a critic home at five hearts.', icon: 'quill', colour: 'sage', test: (c) => shiftStat(c, 'raves') >= 1 },
  { id: 'starstruck', name: 'Starstruck', note: 'Check out a star guest.', icon: 'star', colour: 'gold', secret: true, ...count((s) => stat(s, 'stars'), 1) },
  { id: 'seeing-stars', name: 'Seeing stars', note: 'Check out ten star guests.', icon: 'stars', colour: 'gold', secret: true, ...count((s) => stat(s, 'stars'), 10) },
  { id: 'daily', name: 'Daily regular', note: 'Play the Daily Shift seven days in a row.', icon: 'calendar', colour: 'sage',
    test: (c) => dailyStreak(c.save, c.day) >= 7, progress: (save, day) => [Math.min(7, dailyStreak(save, day)), 7] },
  { id: 'night-owl', name: 'Night owl', note: 'Last five minutes in endless mode.', icon: 'owl', colour: 'blue', ...count((s) => Math.floor(endlessTime(s) / 60), 5) },
  { id: 'night-rounds', name: 'Night rounds', note: 'Play endless in every hotel on the Coast Road.', icon: 'doors', colour: 'plum', ...count((s) => CH1.filter((k) => s.endless?.[k] && Object.keys(s.endless[k]).length).length, CH1.length) },
  { id: 'still-standing', name: 'Still standing', note: 'Last three minutes in endless on Peak week.', icon: 'hourglass', colour: 'gold', ...count((s) => Math.floor(Math.max(0, ...HOTEL_KEYS.map((k) => s.endless?.[k]?.peak?.time || 0)) / 60), 3) },
  { id: 'nest-egg', name: 'Nest egg', note: 'Earn $100,000 over all your shifts.', icon: 'coin', colour: 'gold', ...count((s) => stat(s, 'earned'), 100000) },
  { id: 'moving-in', name: 'Moving in', note: 'Place the first piece in the owner’s suite.', icon: 'lamp', colour: 'sage', ...count((s) => s.suite?.length || 0, 1) },
  { id: 'home', name: 'Home sweet home', note: 'Furnish the whole owner’s suite.', icon: 'house', colour: 'gold', ...count((s) => s.suite?.length || 0, SUITE.length) },
  { id: 'dressed-up', name: 'Dressed to impress', note: 'Own five styles from the renovate shop.', icon: 'hanger', colour: 'plum', ...count(owned, 5) },
  { id: 'guests-of-honour', name: 'Guests of honour', note: 'Earn every keepsake: send every Coast Road hotel’s guest of honour home with four hearts or more.', icon: 'frame', colour: 'gold', ...count((s) => Object.keys(s.keepsakes || {}).filter((k) => CH1.includes(KEEPSAKES[k]?.hotel)).length, CH1.length) },
  { id: 'holidays', name: 'Home for the holidays', note: 'Meet the goal on the Holiday Shift.', icon: 'snow', colour: 'blue', test: (c) => !!c.save.holiday?.gift },
  { id: 'secrets', name: 'Little secrets', note: 'Find the hidden rose and the hidden cherry.', icon: 'rose', colour: 'terracotta', secret: true,
    test: (c) => !!(c.save.eggs?.rose && c.save.eggs?.cherry) },
];
// Every trophy, and the ones on the shelf now: a chapter's trophies wait
// until one of its hotels is open.
export const ALL_TROPHIES = ALL;
export const TROPHIES = ALL.filter((t) => !t.chapter || chapterKeys(t.chapter).length > 0);
export const TROPHY_IDS = TROPHIES.map((t) => t.id);

// Award every trophy that is earned now and not yet on the shelf. Returns
// the new save and the trophies just earned, in shelf order.
export function earnTrophies(save, shift = null, day) {
  const have = save.trophies || {};
  const c = { save, shift, day };
  const fresh = TROPHIES.filter((t) => !have[t.id] && t.test(c));
  if (!fresh.length) return { save, earned: [] };
  const next = structuredClone(save);
  next.trophies = { ...have };
  for (const t of fresh) next.trophies[t.id] = day;
  return { save: next, earned: fresh };
}

export const trophiesEarned = (save) => TROPHIES.filter((t) => save.trophies?.[t.id]).length;
