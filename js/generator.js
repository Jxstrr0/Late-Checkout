// Shift generator. Every shift is built from a seed and three inputs: the
// hotel, the shift number and an arrival curve (design doc, "Shift
// generator"). Pure functions over config, so they run under Node.
//
// A plan is the full recipe for one shift. createShift() turns a plan into a
// running shift, and buildSchedule() lays its arrivals.
import { makeRng } from './rng.js';
import { CAMPAIGN_SEEDS } from './seeds.js';
import { COLOUR_KEYS, GUESTS, SHIFT, CURVES, CURVE_KEYS, SPECIALS, HOTELS, ALL_HOTEL_KEYS, HOTEL_GUESTS, ENDLESS, endlessLevel, DAILY, HOLIDAY, REQUESTS, RULES, BREAKDOWNS, HONOURS, HONOUR, UPSTAIRS_STATIONS, RIVAL } from './config.js';

// The campaign plays fixed seeds, so a failed shift replays exactly the same.
// tools/pick-seeds.js picks them from the generator and play-checks them.
export const campaignSeed = (hotelKey, n) => CAMPAIGN_SEEDS[hotelKey]?.[n] ?? `${hotelKey}-${n}`;

// Guests unlocked by a hotel's shift n: every guest from earlier hotels, plus
// this hotel's new guests one shift at a time (the Starlite brings Tourists
// on shift 1, Backpackers on 2 and Business travellers from 3).
export function unlockedGuests(hotelKey, n) {
  const h = HOTELS[hotelKey];
  const earlier = HOTEL_GUESTS.slice(0, h.guests).flat();
  const fresh = HOTEL_GUESTS[h.guests].slice(0, Math.max(1, n));
  return [...earlier, ...fresh];
}

// Stations open by a hotel's shift n: every station from earlier hotels,
// plus this hotel's from the shift it first appears.
export function unlockedStations(hotelKey, n) {
  const out = [];
  for (const k of ALL_HOTEL_KEYS) {
    const h = HOTELS[k];
    // A station up on a guest floor (the beach shack, the patio cooler) is
    // only where its own hotel has room for it.
    for (const [st, from] of Object.entries(h.stations || {})) if (k === hotelKey ? n >= from : !UPSTAIRS_STATIONS.includes(st)) out.push(st);
    if (k === hotelKey) break;
  }
  return out;
}

// What guests can ask for, given the stations: linen always, desk calls with
// the front desk, meals with the kitchen.
export const requestKinds = (stations = []) =>
  Object.keys(REQUESTS).filter((k) => REQUESTS[k].station === 'linen' || stations.includes(REQUESTS[k].station));

// Shift length grows across a hotel's ten shifts, in whole 10 s steps.
export function shiftLength(hotelKey, n) {
  const h = HOTELS[hotelKey];
  const [a, b] = h.length;
  const x = (Math.min(n, h.shifts) - 1) / Math.max(1, h.shifts - 1);
  return Math.round((a + (b - a) * x) / 10) * 10;
}

// A campaign shift: the hotel's layout and upgrades, its unlocked guests, a
// curve picked by the seed (shift 1 is always steady) and any special shift.
export function campaignPlan(hotelKey, n, upgrades, seed = campaignSeed(hotelKey, n)) {
  const h = HOTELS[hotelKey];
  // Shift 10 of every hotel is its finale: a guest of honour.
  const special = h.specials?.[n] || (n === h.shifts ? 'guestOfHonour' : null);
  const sp = SPECIALS[special] || {};
  const pick = makeRng(`curve:${seed}`);
  const plan = {
    mode: 'campaign',
    seed,
    hotel: hotelKey,
    shiftNo: n,
    roomsPerFloor: h.roomsPerFloor,
    upgrades,
    mix: unlockedGuests(hotelKey, n),
    weights: null,
    stations: unlockedStations(hotelKey, n),
    porter: !!h.porter,
    pace: h.pace || 1,
    curve: n === 1 ? 'steady' : pick.pick(CURVE_KEYS),
    length: shiftLength(hotelKey, n),
    special,
    honour: special === 'guestOfHonour' ? hotelKey : null,
    // Chapter 2: Delphine Rook's rival shifts (RIVAL in config.js).
    ...(h.chapter === 2 && RIVAL.shifts.includes(n) ? { rival: true } : {}),
  };
  if (sp.mix) plan.mix = [...new Set([...plan.mix, ...sp.mix])];
  // A hotel can set its own guest weights (big parties in Hotels 3 to 5);
  // a special shift's weights win over them.
  if (h.weights || sp.weights) plan.weights = { ...h.weights, ...sp.weights };
  return plan;
}

// The Daily Shift takes the date as its seed, so every player with the same
// hotels open gets the same shift that day. It runs live, without special
// shifts, with every room open and no other upgrades (the same for everyone).
// Its hotel changes with the date: each hotel draws a number for the day, and
// the highest among those the player has reached hosts, so it never shows a
// hotel ahead of its time.
const dailyHotel = (day, open) => {
  const draw = (k) => makeRng(`daily-hotel:${day}:${k}`).next();
  return open.reduce((a, b) => (draw(b) > draw(a) ? b : a));
};
export function dailyPlan(date = new Date(), open = ['starlite']) {
  const day = dateKey(date);
  const seed = `daily-${day}`;
  const pick = makeRng(`curve:${seed}`);
  const hotel = dailyHotel(day, open);
  const h = HOTELS[hotel];
  return {
    mode: 'daily',
    day,
    seed,
    hotel,
    roomsPerFloor: h.roomsPerFloor,
    upgrades: { stars: {}, lobby: 0, shoes: 0, cart: 0, elevator: 0, opened: [...h.boarded] },
    mix: unlockedGuests(hotel, h.shifts),
    weights: h.weights || null,
    stations: unlockedStations(hotel, h.shifts),
    pace: h.pace || 1,
    curve: pick.pick(CURVE_KEYS),
    length: DAILY.length,
    special: null,
  };
}

// The Holiday Shift: the same snowy Christmas Eve every year, on a Starlite
// with every room open.
export function holidayPlan() {
  const h = HOTELS[HOLIDAY.hotel];
  const sp = SPECIALS.christmasEve;
  return {
    mode: 'holiday',
    holiday: true,
    seed: HOLIDAY.seed,
    hotel: HOLIDAY.hotel,
    roomsPerFloor: h.roomsPerFloor,
    upgrades: { stars: {}, lobby: 0, shoes: 0, cart: 0, elevator: 0, opened: [...h.boarded] },
    mix: HOLIDAY.mix,
    weights: sp.weights,
    stations: unlockedStations(HOLIDAY.hotel, h.shifts),
    curve: 'steady',
    length: HOLIDAY.length,
    special: 'christmasEve',
  };
}

// Is it the holiday season (1 December to 6 January) on the player's calendar?
export function holidaySeason(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  const [fm, fd] = HOLIDAY.from, [tm, td] = HOLIDAY.to;
  return (m === fm && day >= fd) || (m === tm && day <= td);
}

// Local calendar date, so the Daily Shift turns over at the player's midnight.
export function dateKey(d = new Date()) {
  const p = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Endless mode generates live: waves of arrivals that speed up until the
// level's last walkout. It plays the player's own renovated hotel, with
// every guest and station that hotel opens, and no special shifts.
export function endlessPlan(hotelKey, upgrades, seed = `endless-${Date.now()}`, level = 'high') {
  const h = HOTELS[hotelKey];
  return {
    mode: 'endless',
    seed,
    hotel: hotelKey,
    level: ENDLESS.levels[level] ? level : 'high',
    roomsPerFloor: h.roomsPerFloor,
    upgrades,
    mix: unlockedGuests(hotelKey, h.shifts),
    weights: h.weights || null,
    stations: unlockedStations(hotelKey, h.shifts),
    porter: !!h.porter,
    pace: h.pace || 1,
    curve: 'steady',
    length: Infinity,
    special: null,
    endless: true,
  };
}

// ------------------------------------------------------------ arrivals

function pickType(rng, mix, weights) {
  const w = (k) => weights?.[k] ?? GUESTS[k].weight;
  const total = mix.reduce((t, k) => t + w(k), 0);
  let x = rng.next() * total;
  for (const k of mix) if ((x -= w(k)) < 0) return k;
  return mix[mix.length - 1];
}

// A guest's script as plain steps: { item, alt, maybe } (config.js GUESTS).
export const scriptSteps = (type) =>
  (GUESTS[type]?.script || []).map((st) => (typeof st === 'string' ? { item: st } : { item: st.item, alt: st.alt || null, maybe: st.chance != null ? st.chance : null }));

// What one stay of this guest type asks for, in order, given the request
// kinds open on the shift: each step's item, or its fallback where the
// item's station isn't open, with "maybe" steps rolled. A step with neither
// open is left out. extraMeal (the Wedding party) adds a meal at the end.
// A repair (the Stickler's) is not a bubble but a breakdown, so it stays
// out of the list; makeArrival schedules it.
export function scriptFor(type, kinds, rng, extraMeal = false, extraLate = false) {
  const out = [];
  for (const st of scriptSteps(type)) {
    if (REQUESTS[st.item]?.breakdown) continue;
    if (st.maybe != null && rng.next() >= st.maybe) continue;
    const item = kinds.includes(st.item) ? st.item : st.alt && kinds.includes(st.alt) ? st.alt : null;
    if (item) out.push(item);
  }
  if (extraMeal && kinds.includes('meal')) out.push('meal');
  // Fireworks night: everyone stays up, so every party ends on a late checkout.
  if (extraLate && kinds.includes('late') && !out.includes('late')) out.push('late');
  return out;
}

export function makeArrival(rng, type, at, opts = {}) {
  const g = GUESTS[type];
  const kinds = opts.kinds || ['towel', 'pillow'];
  const a = {
    at,
    type,
    colour: rng.pick(COLOUR_KEYS),
    size: rng.int(g.size[0], g.size[1]),
    requests: scriptFor(type, kinds, rng, opts.extraMeal, opts.extraLate),
    stay: rng.range(g.stay[0], g.stay[1]) * (opts.stayMul || 1),
  };
  // With a maintenance closet, some stays have a breakdown partway through.
  // A guest with a scripted repair (the Stickler) always has one, early in
  // the stay, and is left out of the random roll.
  const scripted = (g.script || []).some((st) => REQUESTS[st.item ?? st]?.breakdown);
  if (scripted) {
    if (opts.breakdowns) a.breakdown = { at: rng.range(0.05, 0.15) * a.stay, kind: rng.pick(BREAKDOWNS) };
  } else if (opts.breakdowns && rng.next() < RULES.breakdownChance) a.breakdown = { at: rng.range(0.15, 0.7) * a.stay, kind: rng.pick(BREAKDOWNS) };
  return a;
}

// A guest of honour (a hotel's shift 10): their own fixed script and party,
// in a colour of their own draw. A repair in the script comes as a
// breakdown early in the stay, like the Stickler's.
export function makeHonour(rng, hotelKey, at, opts = {}) {
  const H = HONOURS[hotelKey];
  const kinds = opts.kinds || ['towel', 'pillow'];
  const a = {
    at,
    type: H.look,
    honour: hotelKey,
    colour: rng.pick(COLOUR_KEYS),
    size: H.size[0],
    requests: H.script.filter((it) => !REQUESTS[it]?.breakdown && kinds.includes(it)),
    stay: rng.range(H.stay[0], H.stay[1]) * (opts.stayMul || 1),
  };
  if (H.breakdown && opts.breakdowns) a.breakdown = { at: rng.range(0.05, 0.15) * a.stay, kind: H.breakdown };
  return a;
}

// Lays arrivals from time t0 up to t1 at the given intensity (a function of
// time). A tour group is four parties at once, so the next gap doubles.
// Returns the arrivals and the time the next one would come.
export function layArrivals(rng, opts, t0, t1, intensity) {
  const { mix, weights } = opts;
  const out = [];
  let t = t0;
  while (t < t1) {
    const type = pickType(rng, mix, weights);
    const group = GUESTS[type].group || 1;
    for (let i = 0; i < group; i++) out.push(makeArrival(rng, type, t, opts));
    t += (rng.range(...SHIFT.gap) / intensity(t)) * (group > 1 ? 2 : 1);
  }
  return { arrivals: out, next: t };
}

// The whole arrival list for a timed shift.
export function buildSchedule(rng, plan) {
  const len = plan.length ?? SHIFT.arrivalWindow;
  const curve = CURVES[plan.curve] || CURVES.steady;
  const sp = SPECIALS[plan.special] || {};
  const opts = { mix: plan.mix, weights: plan.weights, stayMul: sp.stay || 1, kinds: requestKinds(plan.stations), extraMeal: !!sp.extraMeal, extraLate: !!sp.extraLate, breakdowns: !!plan.stations?.includes('maintenance') };
  const start = SHIFT.firstArrival + (sp.fullHouse ? 12 : 0); // a full house checks out first
  const k = (sp.parties || 1) / (plan.pace || 1); // bigger hotels space arrivals out
  const { arrivals } = layArrivals(rng, opts, start, len - SHIFT.lastCall, (t) => curve.intensity(t / len) * k);

  // Tour bus: one coach drops several parties a moment apart.
  if (curve.bus) {
    const b = curve.bus;
    const at = rng.range(b.at[0], b.at[1]) * len;
    const n = rng.int(b.parties[0], b.parties[1]);
    const solo = plan.mix.filter((t) => !GUESTS[t].group);
    for (let i = 0; i < n; i++) arrivals.push(makeArrival(rng, pickType(rng, solo.length ? solo : plan.mix, plan.weights), at + i * b.spacing, opts));
  }

  // A guest of honour checks in 40% to 50% of the way through, from a draw
  // of their own, so the rest of the shift is laid as it would be anyway.
  if (plan.honour && HONOURS[plan.honour]) {
    const hr = makeRng(`honour:${plan.seed}`);
    arrivals.push(makeHonour(hr, plan.honour, hr.range(HONOUR.window[0], HONOUR.window[1]) * len, opts));
  }

  // Critic in town: a Critic is guaranteed, arriving in the middle of the shift.
  if (sp.critic && !arrivals.some((a) => GUESTS[a.type].critic)) {
    const mid = arrivals.filter((a) => a.at > len * 0.25 && a.at < len * 0.75 && !GUESTS[a.type].group);
    const a = mid.length ? rng.pick(mid) : arrivals[Math.floor(arrivals.length / 2)];
    Object.assign(a, makeArrival(rng, 'critic', a.at, opts));
  }
  return arrivals.sort((a, b) => a.at - b.at);
}

// Endless pace: each wave is a little busier, up to the level's ceiling,
// where it holds.
export function endlessIntensity(t, level = 'high') {
  const l = endlessLevel(level);
  return Math.min(l.maxIntensity, l.start + l.paceUp * Math.floor(t / ENDLESS.wave));
}

// Arrivals for endless mode, laid one wave ahead of the clock.
export function extendEndless(rng, plan, from) {
  const pace = plan.pace || 1;
  return layArrivals(rng, { mix: plan.mix, weights: plan.weights, kinds: requestKinds(plan.stations), breakdowns: !!plan.stations?.includes('maintenance') }, from, from + ENDLESS.wave, (t) => endlessIntensity(t, plan.level) / pace);
}
