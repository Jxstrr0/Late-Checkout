// Shift simulation. Pure logic with no DOM, so it runs in tests and in the
// browser alike. The renderer reads the state; input calls the actions.

import { makeRng } from './rng.js';
import { COLOUR_KEYS, GUESTS, RULES, POINTS, SHIFT, CHAIN_JOBS, QUIRKS, SPECIALS, endlessLevel, REQUESTS, DESK_CALLS, STARS, HOTELS, HONOURS, HONOUR, RIVAL } from './config.js';
import { buildSchedule, extendEndless } from './generator.js';
import { buildLayout, levelOf } from './layout.js';
import { effects } from './upgrades.js';

let nextId = 1;
const uid = () => nextId++;
// A kept shift brings its own ids back with it (js/resume.js); new ones start past them.
export const idsUsed = () => nextId;
export const idsFrom = (n) => { nextId = Math.max(nextId, n); };

// ---------------------------------------------------------------- setup

// Takes a plan from generator.js (campaignPlan, dailyPlan, endlessPlan) or
// any subset of its fields; the defaults make a short steady test shift.
export function createShift(plan = {}) {
  const { seed = 'starlite-1', roomsPerFloor = [2, 2], upgrades, hotel = null, special = null, endless = false } = plan;
  const mix = plan.mix || ['tourist'];
  const length = endless ? 0 : plan.length ?? SHIFT.arrivalWindow;
  const sp = SPECIALS[special] || {};
  const rng = makeRng(seed);
  // Large rooms (Hotels 3 to 5): a party of three or more needs one. The
  // plan can name its own (the test hotel); otherwise the hotel's.
  const large = plan.large ?? HOTELS[hotel]?.large ?? [];
  // The Grand makes room on the lobby's back wall for the laundry press.
  const H = HOTELS[hotel];
  const layout = buildLayout(roomsPerFloor, large, !!H?.press || (plan.stations || []).includes('laundry'), { spans: H?.spans, upstairs: H?.upstairs, deck: H?.deck, gaps: plan.gaps ?? H?.gaps, links: plan.links ?? H?.links, split: plan.split ?? H?.split, crypt: plan.crypt ?? H?.crypt, bridge: plan.bridge ?? H?.bridge, shaft: plan.shaft ?? H?.shaft, chute: plan.chute ?? H?.chute, tube: plan.tube ?? H?.tube });
  // Windstorm (the treetop lodge): the rope bridge and the ladder sway, so
  // crossing them takes longer. Copies, so the hotel's own config stays put.
  if (sp.windy) {
    if (layout.slow) layout.slow = Object.fromEntries(Object.entries(layout.slow).map(([f, zs]) => [f, zs.map(([a, b, k]) => [a, b, k * sp.windy])]));
    if (layout.links) layout.links = layout.links.map((L) => (L.kind === 'ladder' ? { ...L, time: (L.time ?? RULES.stairsTime) * sp.windy } : L));
  }
  const rules = effects(upgrades, hotel);
  // Special shifts bend the rules for one shift.
  rules.liftPerFloor *= (sp.lift || 1) * (layout.floorScale || 1); // a split level's floors are half floors
  rules.cleanTime = RULES.cleanTime * (sp.clean || 1);
  rules.criticSwing = QUIRKS.criticSwing * (sp.critic || 1);
  rules.pressTime *= sp.press || 1;
  const stations = new Set(plan.stations || []);
  const rooms = layout.rooms.map((r, i) => ({
    id: r.id,
    f: r.f,
    x: r.x,
    large: r.large,
    ...(r.high ? { high: true } : {}), // on a split level's high half
    ...(r.low ? { low: true } : {}), // down in a crypt
    colour: COLOUR_KEYS[i % COLOUR_KEYS.length],
    mult: 1,
    state: rules.boarded.includes(r.id) ? 'boarded' : 'free', // free | occupied | dirty | boarded
    partyId: null,
    broken: null, // tap | tv | heat, until fixed with the toolbox
    brokenSince: 0,
    basket: false, // a welcome basket waiting by the door
    sandy: false, // left sandy by Surfers: needs the beach shack's broom before the clean
  }));
  const schedule = endless ? [] : buildSchedule(rng, { ...plan, mix, length });
  const rackX = layout.stations.rack.x;
  const s = {
    seed,
    mode: plan.mode || 'test', // campaign | daily | endless | test
    hard: !!plan.hard, // Hard mode (Settings): a steeper goal and less patient guests
    patienceMul: plan.hard ? SHIFT.hard.patience : 1,
    plan: { ...plan, mix, length },
    special,
    endless: endless ? { nextT: SHIFT.firstArrival, level: plan.level || 'high', walkouts: endlessLevel(plan.level).walkouts, lives: endlessLevel(plan.level).walkouts } : null,
    layout,
    rng,
    rules, // walk speed, elevator, cart slots and drain cuts from upgrades
    upgrades: upgrades || null,
    t: 0,
    clock: length, // counts down; counts up in endless mode
    phase: 'running', // running | ended
    rooms,
    neighbours: neighboursOf(layout),
    topFloor: layout.floors,
    ...(layout.topFloors ? { topFloors: layout.topFloors } : {}), // a split level's top level is two half floors
    sizeRule: layout.rooms.some((r) => r.large), // big parties need a large room
    mix,
    parties: [],
    schedule,
    nextArrival: 0,
    waitingOutside: [], // arrived while the lobby was full
    rack: [], // bags waiting for pickup
    elevator: { pos: 0 }, // floor the car is at; fractional while moving
    stations, // extra stations open this shift: desk, kitchen, coffee, maintenance
    kitchen: { cooking: null, pass: 0, stallAt: null, stallLeft: 0 },
    baskets: stations.has('baskets') ? { stock: RULES.basketShelf, timer: 0 } : null, // the welcome basket shelf
    // The laundry press (the Grand): one garment pressing, finished ones on the rail.
    laundry: stations.has('laundry') ? { pressing: null, rail: [] } : null,
    porter: plan.porter && rules.porter ? { f: 0, x: rackX + 12, path: [], climb: null, facing: -1, state: 'idle', timer: 0, bag: null } : null,
    owner: {
      f: layout.ownerStart.f,
      x: layout.ownerStart.x,
      path: [],
      climb: null,
      lift: null, // { phase: call | board | ride | exit, t, to }
      facing: 1,
      carry: [], // items on the service cart
      action: null, // { kind, t, total, targetId, itemId }
    },
    queue: [], // jobs; queue[0] is the one being worked
    score: 0,
    breakdown: { service: 0, colour: 0, fast: 0, tips: 0, lost: 0, critic: 0 },
    stats: { served: 0, walkouts: 0, arrivals: schedule.length, discarded: 0, bestChain: 0, fastServes: 0, critics: 0, perfect: 0, stars: 0, raves: 0, bestMult: 1, baskets: 0, pressed: 0, guests: {} },
    chain: { kind: null, n: 0 },
    undo: null, // the last rooming or bin drop, which can be taken back for a few seconds
    criticSwing: 0, // summed critic verdicts, applied to the score at closing
    ...goalsFromBest(roughBest(schedule.length)),
    events: [], // one-frame notices for the renderer (score pops, sounds)
    // Chapter 2's one-way item shortcuts: a supply chute (items down to the
    // lobby hatch) and a mail tube (an item up to the guest waiting for it).
    chute: layout.stations.chute ? { jammed: false, ...(plan.chute ?? H?.chute) } : null,
    tube: layout.stations.tube ? { jammed: false, flight: null, ...(plan.tube ?? H?.tube) } : null,
    rival: plan.rival ? newRival(plan, length) : null,
  };
  s.starRng = starsOn(plan) ? makeRng(`star:${seed}`) : null;
  if (s.starRng && !endless) placeStar(s, schedule, length);
  if (sp.fullHouse) fillHouse(s);
  // Power flicker: the kitchen stalls once, somewhere in the middle of the shift.
  if (sp.kitchenStall && stations.has('kitchen')) {
    s.kitchen.stallAt = rng.range(0.3, 0.6) * length;
    s.kitchen.stallLeft = sp.kitchenStall;
  }
  return s;
}

// Star guests come to the real game (campaign, Daily, endless), not to the
// tests or the goal estimate (plan.stars false), and not to the first
// Starlite shifts. Their own seeded draw leaves the shift's arrivals as
// they were.
function starsOn(plan) {
  if (plan.stars === false) return false;
  if (plan.stars === true) return true;
  if (!['campaign', 'daily', 'endless'].includes(plan.mode)) return false;
  return !(plan.mode === 'campaign' && plan.hotel === 'starlite' && (plan.shiftNo || 1) < STARS.fromStarlite);
}

// Maybe make one of these arrivals a star guest. Never a guest of honour:
// they are their own person, drawn as themselves (and tip their own way).
function placeStar(s, arrivals, length, chance = STARS.chance, t0 = 0) {
  const rng = s.starRng;
  if (rng.next() >= chance) return;
  const [a, b] = STARS.window;
  const span = length || 1;
  const fits = arrivals.filter((x) => STARS.types.includes(x.type) && !x.star && !x.honour && (!length || ((x.at - t0) / span >= a && (x.at - t0) / span <= b)));
  if (fits.length) rng.pick(fits).star = true;
}

// Full house: every open room starts occupied, its guests due to check out
// one after another over the first few seconds.
function fillHouse(s) {
  const open = s.rooms.filter((r) => r.state === 'free');
  open.forEach((r, i) => {
    const a = { type: pickResident(s), colour: r.colour, size: 1, requests: [], stay: 0 };
    const p = newParty(s, a);
    p.state = 'resting';
    p.rest = 1.5 + i * 2.2;
    p.roomId = r.id;
    p.multAtRooming = 1;
    p.f = r.f;
    p.x = r.x;
    r.state = 'occupied';
    r.partyId = p.id;
    s.parties.push(p);
    s.stats.arrivals++;
  });
}
// Surfers leave sand behind, where there's a beach shack broom to sweep it.
const sandsRoom = (s, p) => !!guestOf(p).sandy && s.stations.has('shack');

const pickResident = (s) => s.rng.pick(s.mix.filter((k) => !GUESTS[k].vip && !GUESTS[k].group).concat('tourist'));

// Rooms beside each other on the same floor are adjacent (noise travels).
function neighboursOf(layout) {
  const out = {};
  for (const r of layout.rooms) {
    const row = layout.rooms.filter((x) => x.f === r.f).sort((a, b) => a.x - b.x);
    const i = row.indexOf(r);
    out[r.id] = [row[i - 1], row[i + 1]].filter(Boolean).map((x) => x.id);
  }
  return out;
}

// Placeholder until shift.js estimates the best score with the bot.
function roughBest(parties) {
  const per = POINTS.room + POINTS.luggage + POINTS.request * 1.5 + POINTS.clean + POINTS.tipBase;
  return Math.round(parties * per);
}

export function goalsFromBest(best, share = SHIFT.goalShare, expertShare = SHIFT.expertShare) {
  return {
    best,
    goal: Math.round((best * share) / 10) * 10,
    expert: Math.round((best * Math.max(expertShare, share + SHIFT.expertGap)) / 10) * 10,
  };
}

// ---------------------------------------------------------------- helpers

export const heartsShown = (p) => Math.max(0, Math.ceil(p.hearts - 1e-9));
// A guest of honour has their own rules (config.js HONOURS); everyone else
// their type's.
export const guestOf = (p) => (p.honour ? HONOURS[p.honour] : GUESTS[p.type]);

// VIPs only take rooms on the top floor. Where there are large rooms, a
// party of three or more needs one (a party of one or two takes any room).
export const bigParty = (s, p) => !!s.sizeRule && (p.size || 1) >= RULES.bigParty;
export function canRoom(s, p, r) {
  if (!p || !r || r.state !== 'free') return false;
  if (bigParty(s, p) && !r.large) return false;
  const g = guestOf(p);
  // Stargazers (and June Castillo) take only a room on a split level's high
  // half, where there is one.
  if (g.high && !r.high && s.rooms.some((x) => x.high)) return false;
  // Ghost hunters take only a room down in a crypt, where there is one.
  if (g.low && !r.low && s.rooms.some((x) => x.low)) return false;
  return !(g.vip || g.topFloor) || (s.topFloors ? s.topFloors.includes(r.f) : r.f === s.topFloor);
}

// A room is noisy while a noisy party (a tour group) is in it.
export function isNoisy(s, roomId) {
  const r = roomById(s, roomId);
  const p = r?.partyId && partyById(s, r.partyId);
  return !!p && !!guestOf(p).noisy && p.state !== 'toRoom' && p.state !== 'leaving';
}

// How fast a waiting party loses hearts, with noise from next door.
export function drainRate(s, p) {
  let rate = 1 / p.patience;
  if (p.state === 'lobby' || p.back) rate *= s.rules.lobbyDrain;
  else if (p.roomId) rate *= s.rules.roomDrain(p.roomId);
  if (p.roomId && p.state !== 'lobby' && s.neighbours[p.roomId].some((id) => isNoisy(s, id))) {
    rate *= guestOf(p).lightSleeper ? QUIRKS.lightSleeperDrain : QUIRKS.noiseDrain;
  }
  // Polar plungers come in freezing, until their towel comes.
  if (guestOf(p).plunge && !p.warm) rate *= QUIRKS.plungeDrain;
  return rate;
}
export const roomById = (s, id) => s.rooms.find((r) => r.id === id);
export const partyById = (s, id) => s.parties.find((p) => p.id === id);

function addScore(s, pts, bucket, at, extra) {
  s.score += pts;
  s.breakdown[bucket] += pts;
  if (at) s.events.push({ kind: 'pop', pts, ...at, ...extra });
}

// A finished owner job extends the chain if it repeats the last one.
// Returns the chain bonus (0 for the first link).
function chainJob(s, kind, at) {
  if (!CHAIN_JOBS.includes(kind)) return 0;
  const c = s.chain;
  if (c.kind === kind) c.n++;
  else {
    c.kind = kind;
    c.n = 1;
  }
  s.stats.bestChain = Math.max(s.stats.bestChain, c.n);
  if (c.n < 2) return 0;
  const bonus = POINTS.chainStep * (c.n - 1);
  addScore(s, bonus, 'service', { ...at, lift: 1 }, { chain: c.n });
  return bonus;
}

export function targetPos(s, target) {
  if (target.kind === 'room') {
    const r = roomById(s, target.id);
    return { f: r.f, x: r.x };
  }
  if (target.kind === 'party') {
    const p = partyById(s, target.id);
    return { f: 0, x: p ? p.x + 16 : s.layout.stations.coffee.x };
  }
  const key = target.kind === 'linen' ? target.item : target.kind;
  const st = s.layout.stations[key];
  return { f: st.f || 0, x: st.x };
}

// The owner rides the elevator; guests take the back stairs (hidden).
// A hotel with gaps or links (Hotels 7 and 8) is routed by routePath.
export function planPath(layout, from, to, mode = 'lift', rates = RULES) {
  if (layout.gaps || layout.links) return routePath(layout, from, to, mode, rates);
  if (from.f === to.f) return [{ k: 'walk', x: to.x }];
  const change = mode === 'lift' ? { k: 'lift', to: to.f } : { k: 'climb', from: from.f, to: to.f };
  return [{ k: 'walk', x: layout.shaftX }, change, { k: 'walk', x: to.x }];
}

// Can a walker get from xa to xb on floor f without crossing a gap (the
// canyon between two cliffs, say)?
export function canWalk(layout, f, xa, xb) {
  const lo = Math.min(xa, xb), hi = Math.max(xa, xb);
  return !(layout.gaps?.[f] || []).some(([g0, g1]) => lo < g1 && hi > g0);
}

// The quickest way between two spots in a hotel whose floors have gaps or
// whose floors are joined by more than the lift: links are ladders, stairs
// or secret passages, { f0, f1, x, time } (time = seconds for the whole
// trip; missing = the back stairs' pace). Guests (mode 'climb') take the
// back stairs by the lift instead of riding it. A small search over the
// lift stops and link ends, by estimated seconds.
function routePath(layout, from, to, mode, shiftRules) {
  const rates = { ...RULES, ...shiftRules }; // a shift's rules hold only what upgrades change
  const nodes = [{ f: from.f, x: from.x }, { f: to.f, x: to.x }];
  const edges = []; // [a, b, seconds, segment that takes a walker from a to b]
  const scale = layout.floorScale || 1; // a split level's sim floors are half floors
  const stops = layout.liftStops || Array.from({ length: layout.floors + 1 }, (_, f) => f);
  for (const f of stops) nodes.push({ f, x: layout.shaftX, shaft: true });
  for (const L of layout.links || []) {
    const a = nodes.push({ f: L.f0, x: L.x }) - 1;
    const b = nodes.push({ f: L.f1, x: L.x1 ?? L.x }) - 1;
    const secs = L.time ?? rates.stairsTime * Math.abs(L.f1 - L.f0);
    // A spout or zip line ends across the floor from where it starts (x1).
    const across = L.x1 != null ? { x0: L.x, x1: L.x1 } : {};
    edges.push([a, b, secs, { k: 'climb', from: L.f0, to: L.f1, time: L.time, via: L.kind, ...across }]);
    if (!L.oneWay) edges.push([b, a, secs, { k: 'climb', from: L.f1, to: L.f0, time: L.time, via: L.kind, ...(L.x1 != null ? { x0: L.x1, x1: L.x } : {}) }]); // an ice slide only goes down
  }
  nodes.forEach((a, i) => nodes.forEach((b, j) => {
    if (i === j) return;
    if (a.f === b.f && canWalk(layout, a.f, a.x, b.x)) edges.push([i, j, Math.abs(a.x - b.x) / rates.walkSpeed, { k: 'walk', x: b.x }]);
    else if (a.shaft && b.shaft && a.f !== b.f) {
      const df = Math.abs(levelOf(layout, a.f) - levelOf(layout, b.f));
      // rates.liftPerFloor already counts half floors (createShift); RULES' doesn't.
      if (mode === 'lift') edges.push([i, j, 2 * rates.liftDoors + df * rates.liftPerFloor * (shiftRules === RULES ? scale : 1), { k: 'lift', to: b.f }]);
      else {
        const time = rates.stairsTime * df * scale;
        edges.push([i, j, time, scale === 1 ? { k: 'climb', from: a.f, to: b.f } : { k: 'climb', from: a.f, to: b.f, time }]);
      }
    }
  }));
  // Dijkstra over a few dozen nodes.
  const best = nodes.map(() => Infinity), prev = nodes.map(() => null), done = new Set();
  best[0] = 0;
  while (done.size < nodes.length) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) if (!done.has(i) && (u < 0 || best[i] < best[u])) u = i;
    if (best[u] === Infinity || u === 1) break;
    done.add(u);
    for (const e of edges) if (e[0] === u && best[u] + e[2] < best[e[1]] - 1e-9) {
      best[e[1]] = best[u] + e[2];
      prev[e[1]] = e;
    }
  }
  if (best[1] === Infinity) return [{ k: 'walk', x: from.x }]; // no way there: stay put
  const path = [];
  for (let e = prev[1]; e; e = prev[e[0]]) path.unshift(e[3]);
  if (!path.length) return [{ k: 'walk', x: to.x }];
  // Two walks in a row on one floor are one walk to the second spot.
  return path.filter((seg, i) => !(seg.k === 'walk' && path[i + 1]?.k === 'walk'));
}

// Is a cart item still useful to anyone?
export function itemNeeded(s, item) {
  if (item.kind === 'bag') {
    const p = partyById(s, item.partyId);
    return !!p && p.state !== 'leaving' && p.bagsLeft > 0;
  }
  if (item.kind === 'coffee') return s.parties.some((p) => (inLobby(p) && p.hearts < RULES.hearts) || p.want === 'coffee' || p.requestsLeft.includes('coffee'));
  if (item.kind === 'garment') {
    // A garment always belongs to someone still here (a walkout takes theirs).
    const p = partyById(s, item.partyId);
    return !!p && p.state !== 'leaving';
  }
  if (item.kind === 'toolbox') return s.rooms.some((r) => r.broken);
  if (item.kind === 'basket') return s.rooms.some((r) => r.state !== 'boarded' && !r.basket);
  // The broom is for a sandy room, now or once Surfers check out.
  if (item.kind === 'broom') return s.rooms.some((r) => r.sandy) || s.parties.some((p) => guestOf(p).sandy && p.state !== 'leaving');
  // Linen and meals count as needed if a guest wants one now or will ask later.
  return s.parties.some((p) => p.want === item.kind || p.requestsLeft.includes(item.kind));
}

// The slow stretch (x0, x1, how many times slower) a walker at x on floor f
// is crossing, heading dir (+1 right, -1 left), if any.
function slowAt(L, f, x, dir) {
  for (const z of L.slow?.[f] || []) if ((dir > 0 ? x >= z[0] && x < z[1] : x > z[0] && x <= z[1])) return z;
  return null;
}
// The first slow stretch's edge between x and the goal, if any.
function nextSlowEdge(L, f, x, goal) {
  let best = null;
  for (const [a, b] of L.slow?.[f] || []) for (const e of [a, b]) {
    if ((goal > x ? e > x && e <= goal : e < x && e >= goal) && (best == null || Math.abs(e - x) < Math.abs(best - x))) best = e;
  }
  return best;
}

// Links that are a ride, not a climb: a whoosh as Maggie sets off.
const RIDES = ['slide', 'spout', 'zip'];

// Moves a walker along its path. Returns true when the path is finished.
function advance(s, m, dt, speed) {
  while (dt > 0 && m.path.length) {
    const seg = m.path[0];
    if (seg.k === 'walk') {
      const d = seg.x - m.x;
      if (Math.abs(d) > 0.01) m.facing = Math.sign(d);
      // A slow stretch (the treetop lodge's rope bridge) is walked at a
      // fraction of the pace: walk to its nearest edge, then on at its pace.
      const zone = slowAt(s.layout, m.f, m.x, Math.sign(d));
      // Maggie stepping onto the rope bridge: a creak (sound only).
      if (m === s.owner && zone && !m.onSlow) s.events.push({ kind: 'bridge' });
      if (m === s.owner) m.onSlow = !!zone;
      const v = speed / (zone ? zone[2] : 1);
      let goal = seg.x;
      const edge = zone ? (d > 0 ? zone[1] : zone[0]) : nextSlowEdge(s.layout, m.f, m.x, seg.x);
      if (edge != null && (d > 0 ? edge < goal : edge > goal)) goal = edge;
      const dist = Math.abs(goal - m.x), step = v * dt;
      if (dist <= step) {
        m.x = goal;
        dt -= dist / v;
        if (goal === seg.x) m.path.shift();
      } else {
        m.x += Math.sign(d) * step;
        dt = 0;
      }
    } else if (seg.k === 'climb') {
      const total = seg.time ?? RULES.stairsTime * Math.abs(levelOf(s.layout, seg.to) - levelOf(s.layout, seg.from));
      if (!m.climb && m === s.owner && RIDES.includes(seg.via)) s.events.push({ kind: 'slide', via: seg.via }); // whee (sound only)
      m.climb = m.climb || { from: seg.from, to: seg.to, t: 0, total, ...(seg.via ? { via: seg.via } : {}), ...(seg.x1 != null ? { x0: seg.x0, x1: seg.x1 } : {}) };
      m.climb.t += dt;
      if (m.climb.t >= total) {
        dt = m.climb.t - total;
        m.f = seg.to;
        if (seg.x1 != null) m.x = seg.x1; // a spout or zip line lands across the floor
        m.climb = null;
        m.path.shift();
      } else dt = 0;
    } else {
      dt = rideLift(s, m, seg, dt);
      if (!m.lift) m.path.shift();
    }
  }
  return m.path.length === 0;
}

// One elevator trip: call the car, step in, ride, step out. Returns unused dt.
function rideLift(s, m, seg, dt) {
  const car = s.elevator;
  const rate = 1 / s.rules.liftPerFloor; // floors per second
  m.lift = m.lift || { phase: 'call', t: 0, to: seg.to };
  const L = m.lift;
  const moveCar = (target) => {
    const d = target - car.pos;
    const step = rate * dt;
    if (Math.abs(d) <= step) {
      car.pos = target;
      dt -= Math.abs(d) / rate;
      return true;
    }
    car.pos += Math.sign(d) * step;
    dt = 0;
    return false;
  };
  const wait = (secs) => {
    L.t += dt;
    if (L.t >= secs) {
      dt = L.t - secs;
      L.t = 0;
      return true;
    }
    dt = 0;
    return false;
  };
  // Lift events are for sound only (the Grand's brass cage): stop when the
  // car pulls up at a floor, go when it sets off with her inside.
  // The car's position is in levels (a crypt's floors are below the lobby's 0).
  const lv = (f) => levelOf(s.layout, f);
  while (dt > 0 && m.lift) {
    if (L.phase === 'call') {
      const away = car.pos !== lv(m.f);
      if (moveCar(lv(m.f))) {
        L.phase = 'board';
        if (away) s.events.push({ kind: 'lift', stop: true });
      }
    } else if (L.phase === 'board') {
      if (wait(RULES.liftDoors)) {
        L.phase = 'ride';
        s.events.push({ kind: 'lift', go: true });
      }
    } else if (L.phase === 'ride') {
      if (moveCar(lv(L.to))) {
        m.f = L.to;
        L.phase = 'exit';
        s.events.push({ kind: 'lift', stop: true });
      }
    } else if (wait(RULES.liftDoors)) {
      m.lift = null;
    }
  }
  return dt;
}

// ---------------------------------------------------------------- actions

// Room a waiting party. Returns true if it worked.
export function assignParty(s, partyId, roomId) {
  if (s.phase !== 'running') return false;
  const p = partyById(s, partyId);
  const r = roomById(s, roomId);
  if (!p || !r || !inLobby(p)) return false;
  if (!canRoom(s, p, r)) {
    // A big party dropped on a free small room: the door says "3+".
    if (r.state === 'free' && bigParty(s, p) && !r.large) s.events.push({ kind: 'tooSmall', roomId: r.id, f: r.f, x: r.x });
    return false;
  }
  s.undo = { kind: 'room', at: s.t, partyId: p.id, roomId: r.id, colour: r.colour, mult: r.mult, bestMult: s.stats.bestMult };
  if (p.back) p.back = false;
  r.state = 'occupied';
  r.partyId = p.id;
  if (r.colour === p.colour) {
    r.mult = Math.min(RULES.maxMult, r.mult + 1);
    s.stats.bestMult = Math.max(s.stats.bestMult, r.mult);
    s.events.push({ kind: 'match', roomId: r.id, mult: r.mult });
  } else {
    r.colour = p.colour;
    r.mult = 1;
  }
  p.roomId = r.id;
  p.multAtRooming = r.mult;
  p.state = 'toRoom';
  p.slot = null;
  p.path = pathFrom(s, p, { f: r.f, x: r.x });
  for (let i = 0; i < p.bags; i++) {
    s.rack.push({ id: uid(), kind: 'bag', partyId: p.id, roomId: r.id, colour: p.colour });
  }
  p.bagsLeft = p.bags;
  addScore(s, POINTS.room, 'service', { f: r.f, x: r.x });
  // A welcome basket by the door pays now, and is used up.
  if (r.basket) {
    r.basket = false;
    s.undo.basket = true;
    addScore(s, POINTS.basket, 'service', { f: r.f, x: r.x, lift: 1 }, { basket: true });
    s.stats.baskets = (s.stats.baskets || 0) + 1;
  }
  reflowLobby(s);
  return true;
}

// What the bin refuses: a garment, or a bag while its guest is still waiting
// for it. Binning either would leave them waiting until they walk out.
const guestWaitsFor = (s, item) => item?.kind === 'garment' || (item?.kind === 'bag' && itemNeeded(s, item));

// Add a job for a room or station. Returns true if it was queued.
// Targets: { kind: 'room', id } | { kind: 'rack' } | { kind: 'linen', item }
//        | { kind: 'bin', itemId? }
export function queueJob(s, target) {
  if (s.phase !== 'running') return false;
  // A clean, empty room has nothing to do now or later (until a guest is
  // roomed there), so a stray tap on one is turned away rather than sending
  // her on a wasted trip.
  if (target.kind === 'room') {
    const r = roomById(s, target.id);
    if (!r || r.state === 'boarded' || (r.state === 'free' && !r.broken && !basketFor(s, r))) {
      s.events.push({ kind: 'fizzle', ...(r ? { f: r.f, x: r.x } : {}) });
      return false;
    }
  }
  // A sandy room can't be cleaned without the broom: with none on the cart
  // or on its way, the tap is turned away with a broom sign on the door.
  if (target.kind === 'room') {
    const r = roomById(s, target.id);
    const broom = s.owner.carry.filter((i) => i.kind === 'broom').length + s.queue.filter((j) => j.target.kind === 'linen' && j.target.item === 'broom').length;
    const sweeps = s.queue.filter((j) => j.target.kind === 'room' && roomById(s, j.target.id)?.sandy && roomById(s, j.target.id)?.state === 'dirty').length;
    if (r.state === 'dirty' && r.sandy && !r.partyId && broom <= sweeps) {
      s.events.push({ kind: 'needBroom', roomId: r.id, f: r.f, x: r.x });
      return false;
    }
  }
  if (target.kind === 'bin' && target.itemId != null && guestWaitsFor(s, s.owner.carry.find((i) => i.id === target.itemId))) {
    s.events.push({ kind: 'refuse', itemId: target.itemId });
    return false;
  }
  if (s.queue.length >= RULES.queueMax) {
    s.events.push({ kind: 'queueFull' });
    return false;
  }
  s.queue.push({ id: uid(), target });
  return true;
}

// A free, clean room can take a welcome basket when one is on the cart or
// on its way (a shelf pickup queued) and the room has none yet, and no other
// basket job is already headed there.
function basketFor(s, r) {
  if (r.basket || !s.baskets) return false;
  const coming = s.owner.carry.filter((i) => i.kind === 'basket').length + s.queue.filter((j) => j.target.kind === 'baskets').length;
  const placing = s.queue.filter((j) => j.target.kind === 'room' && roomById(s, j.target.id)?.state === 'free').length;
  return coming > placing && !s.queue.some((j) => j.target.kind === 'room' && j.target.id === r.id);
}

// Cancel a queued job by its position. The job being worked can be cancelled
// while the owner walks to it, but not once the work has started.
export function cancelJob(s, index) {
  if (index < 0 || index >= s.queue.length) return false;
  if (index === 0 && s.owner.action) return false;
  if (index === 0) stopOwner(s.owner);
  s.queue.splice(index, 1);
  return true;
}

// Undo: a guest dropped in the wrong room, or an item binned by mistake,
// can be taken back for a few seconds. A rooming can be undone while the
// party is still on its way up and none of its bags has left the rack; the
// room gets its old colour and multiplier back and the rooming points go.
// Returns the undo on offer, or null.
export function undoOffer(s) {
  const u = s.undo;
  if (!u || s.phase !== 'running' || s.t - u.at > RULES.undoWindow) return null;
  if (u.kind === 'discard') return s.owner.carry.length < s.rules.cartSlots ? u : null;
  const p = partyById(s, u.partyId);
  const r = roomById(s, u.roomId);
  if (!p || p.state !== 'toRoom' || p.roomId !== r.id || r.partyId !== p.id) return null;
  if (lobbyCount(s) >= RULES.lobbySlots) return null;
  const onRack = s.rack.filter((b) => b.partyId === p.id).length;
  if (onRack !== p.bags || s.porter?.bag?.partyId === p.id) return null;
  return u;
}

export function undoLast(s) {
  const u = undoOffer(s);
  s.undo = null;
  if (!u) return false;
  if (u.kind === 'discard') {
    s.owner.carry.push(u.item);
    s.stats.discarded--;
    s.events.push({ kind: 'undo' });
    return true;
  }
  const p = partyById(s, u.partyId);
  const r = roomById(s, u.roomId);
  s.rack = s.rack.filter((b) => b.partyId !== p.id);
  p.bagsLeft = 0;
  r.state = 'free';
  r.partyId = null;
  r.colour = u.colour;
  r.mult = u.mult;
  s.stats.bestMult = u.bestMult ?? s.stats.bestMult; // a match taken back earns no trophy
  s.score -= POINTS.room;
  s.breakdown.service -= POINTS.room;
  if (u.basket) {
    // The basket goes back by the door, and its pay with it.
    r.basket = true;
    s.score -= POINTS.basket;
    s.breakdown.service -= POINTS.basket;
    s.stats.baskets--;
  }
  p.roomId = null;
  p.multAtRooming = 1;
  // Back to the lobby, the way they came: down the back stairs if they had
  // started up (a climb in progress turns around), then to their place.
  const climb = p.climb;
  p.state = 'arriving';
  p.slot = null;
  // They were waiting all along: the time since the drop costs them the
  // hearts it would have in the lobby, and so does the walk back (draining).
  p.back = true;
  p.hearts -= (s.t - u.at) * drainRate(s, p);
  p.minHearts = Math.min(p.minHearts, p.hearts);
  if (climb) {
    p.climb = { from: climb.to, to: climb.from, t: climb.total - climb.t, total: climb.total, ...(climb.via ? { via: climb.via } : {}) };
    p.path = [{ k: 'climb', from: climb.to, to: climb.from, time: climb.total }]; // the walk to their place is added by reflowLobby
  }
  reflowLobby(s);
  s.events.push({ kind: 'undo', f: r.f, x: r.x });
  return true;
}

// Stop where she stands, but finish an elevator ride or stair climb in progress.
function stopOwner(o) {
  const seg = o.path[0];
  if ((o.lift && o.lift.phase !== 'call') || o.climb) o.path = [seg];
  else {
    o.lift = null;
    o.path = [];
  }
  o.walkingTo = null;
}

// ---------------------------------------------------------------- step

export function step(s, dt) {
  if (s.phase !== 'running') return;
  s.t += dt;
  s.clock = s.endless ? s.t : Math.max(0, s.clock - dt);
  arrivals(s);
  updateOutside(s, dt);
  updateKitchen(s, dt);
  updateBaskets(s, dt);
  updateLaundry(s, dt);
  updateTube(s, dt);
  updateRival(s, dt);
  updateParties(s, dt);
  northernLights(s);
  updateOwner(s, dt);
  updatePorter(s, dt);
  checkEnd(s);
}

// Northern lights (the ice hotel's special): partway through, the lights
// come out and every party resting in a room wants a wake-up call at once
// (rung through from the desk), whatever else they were going to ask for.
function northernLights(s) {
  const at = SPECIALS[s.special]?.aurora;
  if (!at || s.auroraDone || s.endless || s.t < (s.plan.length || 0) * at) return;
  s.auroraDone = true;
  s.events.push({ kind: 'aurora' });
  if (!s.stations.has('desk')) return;
  for (const p of s.parties) {
    if (p.state !== 'resting' || !p.roomId) continue;
    p.state = 'request';
    p.want = 'wakeup';
    p.wantSince = s.t;
    s.events.push({ kind: 'request', roomId: p.roomId, item: p.want });
  }
}

function arrivals(s) {
  const elapsed = s.t;
  // Endless mode lays the next wave before the current one runs out.
  if (s.endless && s.endless.nextT < elapsed + 20) {
    const w = extendEndless(s.rng, s.plan, s.endless.nextT);
    if (s.starRng) placeStar(s, w.arrivals, w.next - s.endless.nextT, STARS.endlessChance, s.endless.nextT);
    s.schedule.push(...w.arrivals);
    s.stats.arrivals += w.arrivals.length;
    s.endless.nextT = w.next;
  }
  while (s.nextArrival < s.schedule.length && s.schedule[s.nextArrival].at <= elapsed) {
    const a = s.schedule[s.nextArrival++];
    // In endless, a guest left outside a full lobby starts losing patience
    // at once (lost: hearts gone before they get in; see updateOutside).
    s.waitingOutside.push(s.endless ? { ...a, lost: 0 } : a);
  }
  // The rival's truck can block the street door for a few seconds.
  while (s.waitingOutside.length && lobbyCount(s) < RULES.lobbySlots && !(s.rival?.doorUntil > s.t)) {
    const p = newParty(s, s.waitingOutside.shift());
    s.parties.push(p);
    reflowLobby(s);
    s.events.push({ kind: 'arrive', honour: p.honour });
  }
}

// Endless only: guests waiting outside a full lobby lose hearts faster
// than in it (RULES.outsideDrain), so a pace the owner can't keep up with ends in walkouts
// rather than an endless queue on the street. They come in with what is
// left; one who runs out walks off without ever getting in.
function updateOutside(s, dt) {
  if (!s.endless || !s.waitingOutside.length) return;
  for (let i = s.waitingOutside.length - 1; i >= 0; i--) {
    const a = s.waitingOutside[i];
    const g = GUESTS[a.type];
    a.lost += (dt * RULES.outsideDrain) / (g.patience * s.patienceMul); // the street has no lobby comforts
    if (a.lost < RULES.hearts) continue;
    s.waitingOutside.splice(i, 1);
    const at = { f: 0, x: s.layout.lobbySlots[0] };
    addScore(s, POINTS.walkout, 'lost', at);
    s.stats.walkouts++;
    if (g.critic) criticVerdict(s, 0, at, g.criticMul);
    s.events.push({ kind: 'walkout', outside: true });
  }
}

function newParty(s, a) {
  const g = a.honour ? HONOURS[a.honour] : GUESTS[a.type];
  return {
    id: uid(),
    type: a.type,
    colour: a.colour,
    size: a.size,
    hearts: RULES.hearts - (a.lost || 0),
    minHearts: RULES.hearts - (a.lost || 0),
    patience: g.patience * s.patienceMul,
    bags: g.bags,
    bagsLeft: 0,
    requestsLeft: [...a.requests],
    want: null,
    garment: null, // laundry: out (collected, being pressed) | ready (pressed, to bring back)
    wantSince: 0,
    rest: a.stay / (a.requests.length + 1), // rest before each request and before checkout
    // arriving | lobby | toRoom | awaitBags | resting | request | checkout | leaving | gone
    state: 'arriving',
    f: 0,
    x: s.layout.entranceX,
    facing: 1,
    path: [],
    climb: null,
    slot: null,
    roomId: null,
    timer: 0,
    rested: 0, // seconds rested so far, for breakdowns
    breakdown: a.breakdown || null, // { at, kind }: when in the stay something fails
    star: !!a.star, // a star guest: tips STARS.tip times over
    honour: a.honour || null, // a guest of honour: the hotel whose finale this is
  };
}

const inLobby = (p) => p.state === 'arriving' || p.state === 'lobby';
const lobbyCount = (s) => s.parties.filter(inLobby).length;

// Parties in the lobby fill slots front first, in arrival order.
// A guest's way from where they are. After an undo that can be on the stairs:
// they finish the climb under way, then go on from its far end.
const pathFrom = (s, p, to) => (p.climb
  ? [p.path[0], ...planPath(s.layout, { f: p.climb.to, x: p.climb.x1 ?? p.x }, to, 'climb')]
  : planPath(s.layout, p, to, 'climb'));

function reflowLobby(s) {
  const lobby = s.parties.filter(inLobby);
  lobby.forEach((p, i) => {
    if (p.slot !== i) {
      p.slot = i;
      const spot = { f: 0, x: s.layout.lobbySlots[i] };
      p.path = !p.climb && p.f === 0 ? [{ k: 'walk', x: spot.x }] : pathFrom(s, p, spot);
    }
  });
}

const DRAINS = new Set(['lobby', 'awaitBags', 'request', 'checkout']);
const IN_ROOM = new Set(['awaitBags', 'resting', 'request', 'checkout', 'laundry']);

// Waiting drains hearts, and so does a room with a breakdown. A party whose
// garment is out for pressing (state laundry) doesn't drain until it is
// pressed, except once the clock has run out, so a garment kept on the cart
// can never hold the shift open.
const draining = (s, p) =>
  DRAINS.has(p.state) || (p.state === 'arriving' && !!p.back) || (IN_ROOM.has(p.state) && !!roomById(s, p.roomId)?.broken) || (p.state === 'laundry' && !s.endless && s.clock <= 0 && arrivalsOver(s));

function updateParties(s, dt) {
  for (const p of s.parties) {
    if (p.state === 'gone') continue;
    if (p.path.length) advance(s, p, dt, RULES.guestSpeed);

    if (draining(s, p)) {
      p.hearts -= dt * drainRate(s, p);
      p.minHearts = Math.min(p.minHearts, p.hearts);
      if (p.hearts <= 0 && !p.climb) { // (sent back by an undo: off the stairs first)
        walkout(s, p);
        continue;
      }
    }
    if (s.rival && coach(s, p)) continue;

    switch (p.state) {
      case 'arriving':
        if (!p.path.length) {
          p.state = 'lobby';
          if (p.back) p.back = false;
        }
        break;
      case 'toRoom':
        if (!p.path.length) {
          p.state = p.bagsLeft > 0 ? 'awaitBags' : 'resting';
          // A Sunburnt tourist asks for the aloe almost at once. So does a party
          // with a firstRest whose bag got here first. If the bag is still to
          // come, they have the usual rest after it (on purpose, design-doc.md).
          const quick = guestOf(p).firstRest;
          p.timer = quick != null && p.state === 'resting' ? Math.max(0, p.rest - quick) : 0;
        }
        break;
      case 'resting':
        p.timer += dt;
        p.rested = (p.rested || 0) + dt;
        if (p.breakdown && p.rested >= p.breakdown.at && s.stations.has('maintenance')) breakDown(s, p);
        if (p.timer >= p.rest) {
          p.timer = 0;
          if (p.requestsLeft.length) {
            p.state = 'request';
            p.want = p.requestsLeft.shift();
            p.wantSince = s.t;
            s.events.push({ kind: 'request', roomId: p.roomId, item: p.want });
          } else {
            p.state = 'checkout';
            s.events.push({ kind: 'ring', roomId: p.roomId });
          }
        }
        break;
      case 'leaving':
        if (!p.path.length) p.state = 'gone';
        break;
    }
  }
  s.parties = s.parties.filter((p) => p.state !== 'gone');
}

// Something in the room fails: it drains whoever is inside until fixed.
function breakDown(s, p) {
  const r = roomById(s, p.roomId);
  const kind = p.breakdown.kind;
  p.breakdown = null;
  if (!r || r.broken) return;
  r.broken = kind;
  r.brokenSince = s.t;
  s.events.push({ kind: 'breakdown', roomId: r.id, what: kind });
}

// The kitchen cooks one meal at a time; finished meals wait at the pass.
function updateKitchen(s, dt) {
  const k = s.kitchen;
  if (k.stallAt != null && s.t >= k.stallAt && k.stallLeft > 0) {
    if (k.stallLeft === SPECIALS.powerFlicker.kitchenStall) s.events.push({ kind: 'flicker' });
    k.stallLeft -= dt;
    return;
  }
  if (!k.cooking) return;
  k.cooking.t += dt;
  if (k.cooking.t >= k.cooking.total) {
    k.cooking = null;
    k.pass++;
    s.events.push({ kind: 'ding' });
  }
}

// The basket shelf restocks one basket at a time, up to its size.
function updateBaskets(s, dt) {
  const b = s.baskets;
  if (!b || b.stock >= RULES.basketShelf) return;
  b.timer += dt;
  if (b.timer >= RULES.basketRestock) {
    b.timer = 0;
    b.stock++;
  }
}

// The laundry press presses one garment at a time. Once pressed, its party
// starts waiting again (draining) until it is back, and it moves to the
// rail when there is room there.
function updateLaundry(s, dt) {
  const L = s.laundry;
  const P = L?.pressing;
  if (!P) return;
  if (P.t < P.total) {
    P.t += dt;
    if (P.t >= P.total) {
      const p = partyById(s, P.garment.partyId);
      if (p && p.state === 'laundry') {
        p.state = 'request';
        p.garment = 'ready';
      }
      s.stats.pressed++;
      s.events.push({ kind: 'pressed' });
    }
  }
  if (P.t >= P.total && L.rail.length < RULES.railMax) {
    L.rail.push(P.garment);
    L.pressing = null;
  }
}

// The porter (Hotels 4 and 5) carries bags from the rack to rooms, on the
// back stairs like the guests. Luggage only, and no chains.
function updatePorter(s, dt) {
  const P = s.porter;
  if (!P) return;
  if (P.path.length) {
    advance(s, P, dt, RULES.porterSpeed);
    if (P.path.length) return;
  }
  if (P.state === 'idle') {
    if (s.rack.length) {
      P.state = 'pickup';
      P.timer = 0;
    }
  } else if (P.state === 'pickup') {
    P.timer += dt;
    if (P.timer < RULES.porterPickup) return;
    P.bag = s.rack.shift() || null;
    if (!P.bag) return void (P.state = 'idle');
    const r = roomById(s, P.bag.roomId);
    P.path = planPath(s.layout, P, { f: r.f, x: r.x + 14 }, 'climb');
    P.state = 'toRoom';
  } else if (P.state === 'toRoom') {
    const r = roomById(s, P.bag.roomId);
    const p = partyById(s, P.bag.partyId);
    if (p && p.roomId === r.id && p.bagsLeft > 0 && p.state !== 'leaving') {
      p.bagsLeft--;
      addScore(s, POINTS.luggage, 'service', { f: r.f, x: r.x });
      if (p.bagsLeft === 0 && p.state === 'awaitBags') {
        p.state = 'resting';
        p.timer = 0;
      }
    }
    P.bag = null;
    P.state = 'back';
    P.path = planPath(s.layout, P, { f: 0, x: s.layout.stations.rack.x + 12 }, 'climb');
  } else if (P.state === 'back') P.state = 'idle';
}

function walkout(s, p) {
  const r = p.roomId && roomById(s, p.roomId);
  const at = r ? { f: r.f, x: r.x } : { f: 0, x: p.x };
  addScore(s, POINTS.walkout, 'lost', at);
  s.stats.walkouts++;
  if (guestOf(p).critic) criticVerdict(s, 0, at, guestOf(p).criticMul);
  if (p.honour) s.stats.honour = { hotel: p.honour, hearts: 0, keepsake: false };
  s.events.push({ kind: 'walkout' });
  if (r) {
    r.mult = 1;
    r.state = 'dirty';
    r.partyId = null;
    if (sandsRoom(s, p)) r.sandy = true;
  }
  // Bags still on the rack go with them; bags already on the cart are now
  // dead weight and need a trip to the discard bin.
  s.rack = s.rack.filter((b) => b.partyId !== p.id);
  p.bagsLeft = 0;
  p.requestsLeft = [];
  p.want = null;
  // A garment out for pressing goes with them, from the cart, the press or
  // the rail, so it never sits there as junk.
  if (p.garment) {
    s.owner.carry = s.owner.carry.filter((i) => !(i.kind === 'garment' && i.partyId === p.id));
    const L = s.laundry;
    if (L) {
      if (L.pressing?.garment.partyId === p.id) L.pressing = null;
      L.rail = L.rail.filter((g) => g.partyId !== p.id);
    }
    p.garment = null;
  }
  leave(s, p);
}

function leave(s, p) {
  p.state = 'leaving';
  p.slot = null;
  // Parties only leave while standing still (lobby, room door), never mid-climb.
  p.path = planPath(s.layout, p, { f: 0, x: s.layout.entranceX }, 'climb');
  reflowLobby(s);
}

function updateOwner(s, dt) {
  const o = s.owner;
  if (o.action?.kind === 'waitPass' && s.kitchen.pass > 0) {
    o.action = { kind: 'plate', t: 0, total: RULES.pickupTime };
  }
  if (o.action?.kind === 'waitPress' && s.laundry?.rail.length) {
    o.action = { kind: 'pressOut', t: 0, total: RULES.pressLoad };
  }
  // Its guest walked out and took the garment along: nothing left to wait for.
  if (o.action?.kind === 'waitPress' && !s.laundry?.pressing) {
    o.action = null;
    s.queue.shift();
  }
  if (o.action) {
    o.action.t += dt;
    if (o.action.t >= o.action.total) {
      finishAction(s, o.action);
      o.action = null;
      s.queue.shift();
    }
    return;
  }
  if (!s.queue.length) {
    if (o.path.length) advance(s, o, dt, s.rules.walkSpeed); // finishing a cancelled ride
    return;
  }
  const job = s.queue[0];
  if (o.walkingTo !== job.id) {
    o.walkingTo = job.id;
    const riding = o.lift && o.lift.phase !== 'call';
    if (!riding) o.lift = null;
    // A ladder or passage trip already under way (Hotels 7 and 8) finishes
    // first too, and a spout or zip line lets her off at its far end (x1).
    const from = riding ? { f: o.lift.to, x: s.layout.shaftX } : o.climb ? { f: o.climb.to, x: o.climb.x1 ?? o.x } : o;
    const pre = riding || o.climb ? [o.path[0]] : [];
    o.path = [...pre, ...planPath(s.layout, from, targetPos(s, job.target), 'lift', s.rules)];
  }
  if (advance(s, o, dt, s.rules.walkSpeed)) {
    o.walkingTo = null;
    const a = chooseAction(s, job.target);
    if (a) o.action = { ...a, t: 0, targetId: job.target.id };
    else {
      s.events.push({ kind: 'fizzle', ...targetPos(s, job.target) });
      s.queue.shift();
    }
  }
}

// What the owner does on reaching a target depends on what is there now.
function chooseAction(s, target) {
  const o = s.owner;
  const full = o.carry.length >= s.rules.cartSlots;
  if (target.kind === 'rack') {
    return !full && s.rack.length ? { kind: 'pickup', total: RULES.pickupTime } : null;
  }
  if (target.kind === 'linen') {
    return full ? null : { kind: 'linen', item: target.item, total: RULES.linenTime };
  }
  if (target.kind === 'bin') {
    const item = pickDiscard(s, target.itemId);
    return item ? { kind: 'discard', itemId: item.id, total: RULES.discardTime } : null;
  }
  if (target.kind === 'desk') return deskCallers(s).length ? { kind: 'call', total: RULES.holdTime } : null;
  if (target.kind === 'kitchen') {
    const k = s.kitchen;
    if (k.pass > 0 && !full) return { kind: 'plate', total: RULES.pickupTime };
    if (!k.cooking && k.pass < RULES.passMax) return { kind: 'order', total: RULES.orderTime };
    if (k.cooking && !full) return { kind: 'waitPass', total: Infinity };
    return null;
  }
  if (target.kind === 'coffee') return full ? null : { kind: 'coffee', total: RULES.coffeeTime };
  if (target.kind === 'tools') return full ? null : { kind: 'tools', total: RULES.toolTime };
  if (target.kind === 'baskets') return !full && s.baskets?.stock > 0 ? { kind: 'basket', total: RULES.basketTime } : null;
  if (target.kind === 'press') {
    // Load a collected garment if the press is free; else take a finished
    // one off the rail; else wait for the one pressing (like the kitchen pass).
    const L = s.laundry;
    if (!L) return null;
    const g = o.carry.find((i) => i.kind === 'garment' && partyById(s, i.partyId)?.garment === 'out');
    if (g && !L.pressing) return { kind: 'pressIn', total: RULES.pressLoad, itemId: g.id };
    if (!full && L.rail.length) return { kind: 'pressOut', total: RULES.pressLoad };
    if (!full && L.pressing) return { kind: 'waitPress', total: Infinity };
    return null;
  }
  // Chapter 2: the supply chute's hatch and the mail tube's mouth. Either
  // can be jammed by the rival: the first visit frees it.
  if (target.kind === 'chute' || target.kind === 'tube') {
    const c = s[target.kind];
    if (!c) return null;
    if (c.jammed) return { kind: 'unjam', total: RIVAL.unjam, what: target.kind };
    if (target.kind === 'chute') {
      const item = chuteItem(s);
      return item && !full ? { kind: 'chute', item, total: c.time } : null;
    }
    const send = tubeSend(s);
    return send && !c.flight ? { kind: 'tubeLoad', total: RULES.pickupTime, ...send } : null;
  }
  if (target.kind === 'party') {
    const p = partyById(s, target.id);
    const cup = o.carry.some((i) => i.kind === 'coffee');
    return p && inLobby(p) && cup && p.hearts < RULES.hearts ? { kind: 'pour', total: RULES.pourTime, partyId: p.id } : null;
  }
  const r = roomById(s, target.id);
  const p = r.partyId && partyById(s, r.partyId);
  if (p && p.bagsLeft > 0 && o.carry.some((b) => b.kind === 'bag' && b.partyId === p.id)) {
    return { kind: 'deliver', total: RULES.deliverTime };
  }
  if (p && p.state === 'request' && p.want === 'pressing') {
    // Laundry: collect the garment at the door, or bring the pressed one back.
    if (!p.garment && !full) return { kind: 'garment', total: RULES.garmentTime };
    if (p.garment === 'ready' && o.carry.some((i) => i.kind === 'garment' && i.partyId === p.id)) return { kind: 'returnGarment', total: RULES.deliverTime };
  } else if (p && p.state === 'request' && o.carry.some((i) => i.kind === p.want)) {
    return { kind: 'serve', total: RULES.deliverTime };
  }
  if (r.broken && o.carry.some((i) => i.kind === 'toolbox')) return { kind: 'fix', total: RULES.fixTime };
  if (p && p.state === 'checkout') return { kind: 'collect', total: RULES.collectTime };
  if (r.state === 'dirty' && r.sandy) {
    // A sandy room needs the broom first: sweep, then the usual clean.
    if (o.carry.some((i) => i.kind === 'broom')) return { kind: 'sweep', total: RULES.sweepTime + s.rules.cleanTime };
    s.events.push({ kind: 'needBroom', roomId: r.id, f: r.f, x: r.x });
    return null;
  }
  if (r.state === 'dirty') return { kind: 'clean', total: s.rules.cleanTime };
  if (r.state === 'free' && !r.basket && o.carry.some((i) => i.kind === 'basket')) return { kind: 'leaveBasket', total: RULES.basketDrop };
  return null;
}

// Parties waiting on a desk call, the least patient first.
export const deskCallers = (s) =>
  s.parties.filter((p) => p.state === 'request' && DESK_CALLS.includes(p.want)).sort((a, b) => a.hearts - b.hearts);

// The bin takes the item named by the job, else the first item nobody
// needs, else the oldest item on the cart.
function pickDiscard(s, itemId) {
  const c = s.owner.carry.filter((i) => !guestWaitsFor(s, i));
  if (itemId != null) return c.find((i) => i.id === itemId) || null;
  return c.find((i) => !itemNeeded(s, i)) || c[0] || null;
}

// A VIP served while still at 5 hearts lifts every other party on that floor.
function vipDelight(s, p, r) {
  if (!guestOf(p).vip || heartsShown(p) < RULES.hearts) return;
  for (const q of s.parties) {
    if (q === p || !q.roomId || q.state === 'leaving') continue;
    if (roomById(s, q.roomId).f !== r.f) continue;
    q.hearts = Math.min(RULES.hearts, q.hearts + 1);
  }
  s.events.push({ kind: 'delight', f: r.f, x: r.x });
}

// The critic's final hearts set a swing of up to +/-10% on the closing score.
function criticVerdict(s, hearts, at, mul = 1, honour = null) {
  const swing = s.rules.criticSwing * (mul || 1) * ((hearts - 2.5) / 2.5);
  s.criticSwing += swing;
  s.stats.critics++;
  if (hearts >= RULES.hearts) s.stats.raves++;
  // Endless closes on its last walkout with no swing (checkEnd), so it never
  // shows one either.
  if (!s.endless) s.events.push({ kind: 'critic', swing, hearts, honour, ...at });
}

function finishAction(s, a) {
  const o = s.owner;
  if (a.kind === 'pickup') {
    const bag = s.rack.shift();
    if (bag && o.carry.length < s.rules.cartSlots) o.carry.push(bag);
    else if (bag) s.rack.unshift(bag);
    return;
  }
  if (a.kind === 'linen') {
    if (o.carry.length < s.rules.cartSlots) o.carry.push({ id: uid(), kind: a.item });
    return;
  }
  if (a.kind === 'order') {
    // The forager's chanterelles: the next order is ready almost at once.
    const quick = (s.kitchen.forage || 0) > 0;
    if (quick) s.kitchen.forage--;
    s.kitchen.cooking = { t: 0, total: quick ? RULES.forageCook : s.rules.cookTime };
    return;
  }
  if (a.kind === 'plate') {
    if (s.kitchen.pass > 0 && o.carry.length < s.rules.cartSlots) {
      s.kitchen.pass--;
      o.carry.push({ id: uid(), kind: 'meal' });
    }
    return;
  }
  if (a.kind === 'coffee' || a.kind === 'tools') {
    if (o.carry.length < s.rules.cartSlots) o.carry.push({ id: uid(), kind: a.kind === 'coffee' ? 'coffee' : 'toolbox' });
    return;
  }
  if (a.kind === 'basket') {
    if (s.baskets?.stock > 0 && o.carry.length < s.rules.cartSlots) {
      s.baskets.stock--;
      o.carry.push({ id: uid(), kind: 'basket' });
    }
    return;
  }
  if (a.kind === 'pressIn') {
    const i = o.carry.findIndex((x) => x.id === a.itemId);
    if (i < 0 || s.laundry.pressing) return;
    const [g] = o.carry.splice(i, 1);
    s.laundry.pressing = { t: 0, total: s.rules.pressTime, garment: g };
    s.events.push({ kind: 'pressIn' });
    return;
  }
  if (a.kind === 'pressOut') {
    const L = s.laundry;
    if (L.rail.length && o.carry.length < s.rules.cartSlots) o.carry.push(L.rail.shift());
    return;
  }
  if (a.kind === 'pour') {
    const p = partyById(s, a.partyId);
    const i = o.carry.findIndex((x) => x.kind === 'coffee');
    if (!p || !inLobby(p) || i < 0) return;
    o.carry.splice(i, 1);
    p.hearts = Math.min(RULES.hearts, p.hearts + RULES.coffeeHearts);
    s.events.push({ kind: 'coffee', f: 0, x: p.x });
    return;
  }
  if (a.kind === 'call') {
    const p = deskCallers(s)[0];
    if (!p) return;
    serveRequest(s, p, roomById(s, p.roomId));
    return;
  }
  if (a.kind === 'unjam') {
    if (s[a.what]) s[a.what].jammed = false;
    s.events.push({ kind: 'unjam', what: a.what });
    return;
  }
  if (a.kind === 'chute') {
    if (o.carry.length < s.rules.cartSlots) o.carry.push({ id: uid(), kind: a.item });
    s.events.push({ kind: 'chute', item: a.item });
    return;
  }
  if (a.kind === 'tubeLoad') {
    const i = o.carry.findIndex((x) => x.id === a.itemId);
    const p = partyById(s, a.partyId);
    if (i < 0 || !p || s.tube.flight) return;
    const [item] = o.carry.splice(i, 1);
    s.tube.flight = { t: 0, total: s.tube.time, item, partyId: p.id, roomId: p.roomId };
    s.events.push({ kind: 'tube', item: item.kind, roomId: p.roomId });
    return;
  }
  if (a.kind === 'discard') {
    const i = o.carry.findIndex((x) => x.id === a.itemId);
    if (i >= 0) {
      s.undo = { kind: 'discard', at: s.t, item: o.carry[i] };
      o.carry.splice(i, 1);
      s.stats.discarded++;
      s.events.push({ kind: 'discard' });
    }
    return;
  }
  const r = roomById(s, a.targetId);
  const at = { f: r.f, x: r.x };
  const p = r.partyId && partyById(s, r.partyId);
  if (p && ['deliver', 'collect'].includes(a.kind)) vipDelight(s, p, r);
  if (a.kind === 'deliver') {
    const i = p ? o.carry.findIndex((b) => b.kind === 'bag' && b.partyId === p.id) : -1;
    if (i < 0) return; // the party walked out mid-delivery
    o.carry.splice(i, 1);
    p.bagsLeft--;
    addScore(s, POINTS.luggage, 'service', at);
    chainJob(s, 'luggage', at);
    if (p.bagsLeft === 0 && p.state === 'awaitBags') {
      p.state = 'resting';
      p.timer = 0;
    }
  } else if (a.kind === 'serve') {
    const i = p && p.state === 'request' ? o.carry.findIndex((x) => x.kind === p.want) : -1;
    if (i < 0) return;
    o.carry.splice(i, 1);
    serveRequest(s, p, r);
  } else if (a.kind === 'garment') {
    // Collected: it rides the cart like a bag, and the guests stop losing
    // hearts until it is pressed. Fast service is judged here.
    if (!p || p.state !== 'request' || p.want !== 'pressing' || p.garment || o.carry.length >= s.rules.cartSlots) return;
    o.carry.push({ id: uid(), kind: 'garment', partyId: p.id, roomId: r.id, colour: p.colour });
    p.garment = 'out';
    p.state = 'laundry';
    vipDelight(s, p, r);
    addScore(s, POINTS.garment, 'service', at);
    fastBonus(s, s.t - p.wantSince, at);
    chainJob(s, 'request', at);
    s.events.push({ kind: 'garment', roomId: r.id });
  } else if (a.kind === 'returnGarment') {
    const i = p && p.garment === 'ready' ? o.carry.findIndex((x) => x.kind === 'garment' && x.partyId === p.id) : -1;
    if (i < 0) return;
    o.carry.splice(i, 1);
    p.garment = null;
    serveRequest(s, p, r, false);
  } else if (a.kind === 'fix') {
    const i = o.carry.findIndex((x) => x.kind === 'toolbox');
    if (i < 0 || !r.broken) return;
    o.carry.splice(i, 1);
    addScore(s, POINTS.request, 'service', at);
    fastBonus(s, s.t - r.brokenSince, at);
    chainJob(s, 'request', at);
    s.events.push({ kind: 'fixed', roomId: r.id, what: r.broken });
    r.broken = null;
  } else if (a.kind === 'collect') {
    if (!p || p.state !== 'checkout') return;
    const hearts = heartsShown(p);
    const g = guestOf(p);
    // Honeymooners double their tip if they never dropped below 4 hearts.
    const honey = g.honeymoon && p.minHearts > QUIRKS.honeymoonFloor - 1 ? 2 : 1;
    // The Sandcastle family doubles it if every ask came fast.
    const castle = g.allFast && !p.slow ? 2 : 1;
    const starry = p.star ? STARS.tip : 1;
    const base = POINTS.tipBase * g.tip * honey * castle * starry * (hearts / 5);
    if (castle > 1) s.events.push({ kind: 'castle', ...at });
    if (g.critic) criticVerdict(s, hearts, at, g.criticMul, p.honour);
    const tip = Math.round(base * p.multAtRooming);
    s.score += tip;
    s.breakdown.tips += Math.round(base);
    s.breakdown.colour += tip - Math.round(base);
    s.events.push({ kind: 'pop', pts: tip, tip: true, star: p.star, ...at });
    if (p.star) {
      s.stats.stars++;
      s.events.push({ kind: 'star', ...at });
    }
    chainJob(s, 'checkout', at);
    s.stats.served++;
    // For the guest book: who checked out, and who left at five hearts. (A
    // guest of honour isn't a guest type: they earn a keepsake instead.)
    if (p.honour) {
      const keepsake = hearts >= HONOUR.keepsakeHearts;
      s.stats.honour = { hotel: p.honour, hearts, keepsake };
      s.events.push({ kind: 'honour', keepsake, ...at });
    } else {
      const g5 = (s.stats.guests[p.type] ||= { served: 0, five: 0 });
      g5.served++;
    }
    if (hearts >= RULES.hearts) {
      if (!p.honour) s.stats.guests[p.type].five++;
      s.stats.perfect++;
      // The Prospector strikes it rich: a gold nugget on the desk.
      if (g.nugget) {
        addScore(s, POINTS.nugget, 'tips', { ...at, lift: 1 }, { nugget: true });
        s.stats.nuggets = (s.stats.nuggets || 0) + 1;
        s.events.push({ kind: 'star', ...at });
      }
      // The Mushroom forager leaves a basket of chanterelles for the kitchen.
      if (g.forager && s.stations.has('kitchen')) {
        s.kitchen.forage = (s.kitchen.forage || 0) + 1;
        s.stats.forage = (s.stats.forage || 0) + 1;
        s.events.push({ kind: 'forage', ...at });
      }
    }
    r.state = 'dirty';
    r.partyId = null;
    if (sandsRoom(s, p)) r.sandy = true;
    leave(s, p);
  } else if (a.kind === 'leaveBasket') {
    // Neutral: it neither builds nor breaks a chain, and earns nothing until
    // the next party is roomed here.
    const i = o.carry.findIndex((x) => x.kind === 'basket');
    if (i < 0 || r.state !== 'free' || r.basket) return;
    o.carry.splice(i, 1);
    r.basket = true;
    s.events.push({ kind: 'basketLeft', roomId: r.id });
  } else if (a.kind === 'clean') {
    r.state = 'free';
    addScore(s, POINTS.clean, 'service', at);
    chainJob(s, 'clean', at);
  } else if (a.kind === 'sweep') {
    // The broom goes back to the shack with her; the sweep pays on its own,
    // then the clean as usual (one link of a cleaning chain).
    const i = o.carry.findIndex((x) => x.kind === 'broom');
    if (i < 0 || r.state !== 'dirty' || !r.sandy) return;
    o.carry.splice(i, 1);
    r.sandy = false;
    r.state = 'free';
    addScore(s, POINTS.sweep, 'service', { ...at, lift: 1 }, { sweep: true });
    addScore(s, POINTS.clean, 'service', at);
    chainJob(s, 'clean', at);
    s.stats.swept = (s.stats.swept || 0) + 1;
    s.events.push({ kind: 'swept', roomId: r.id });
  }
}

// The supply chute brings down whichever of its items is wanted most: the
// one the least patient guest asking for one wants, else one a guest will
// ask for later, else nothing (the tap fizzles).
export function chuteItem(s) {
  const items = s.chute?.items || [];
  const onCart = (k) => s.owner.carry.filter((i) => i.kind === k).length;
  const askers = s.parties.filter((p) => p.state === 'request' && items.includes(p.want) && onCart(p.want) < s.parties.filter((q) => q.state === 'request' && q.want === p.want).length);
  if (askers.length) return askers.sort((a, b) => a.hearts - b.hearts)[0].want;
  return items.find((k) => s.parties.some((p) => p.state !== 'leaving' && p.requestsLeft.includes(k)) && !onCart(k)) || null;
}

// What the mail tube would send: the cart item that the least patient
// guest upstairs is waiting for right now (requests only: not luggage, a
// garment, the toolbox, the broom, a basket or a lobby coffee's cup, and
// never to the lobby itself). null if nothing fits.
const TUBE_SKIP = new Set(['bag', 'garment', 'toolbox', 'broom', 'basket']);
export function tubeSend(s) {
  let best = null;
  for (const p of s.parties) {
    if (p.state !== 'request' || !p.roomId || p.want === 'pressing') continue;
    const r = roomById(s, p.roomId);
    if (!r || r.f === 0 || s.tube?.flight?.partyId === p.id) continue;
    const item = s.owner.carry.find((i) => i.kind === p.want && !TUBE_SKIP.has(i.kind));
    if (item && (!best || p.hearts < best.hearts)) best = { itemId: item.id, partyId: p.id, hearts: p.hearts };
  }
  return best && { itemId: best.itemId, partyId: best.partyId };
}

// A capsule in the mail tube arrives after tube.time seconds and serves the
// guest it was sent to, if they still want it; otherwise it is wasted.
function updateTube(s, dt) {
  const F = s.tube?.flight;
  if (!F) return;
  F.t += dt;
  if (F.t < F.total) return;
  s.tube.flight = null;
  const p = partyById(s, F.partyId);
  const r = roomById(s, F.roomId);
  if (p && r && p.roomId === r.id && p.state === 'request' && p.want === F.item.kind) {
    s.events.push({ kind: 'tubeIn', roomId: r.id, f: r.f, x: r.x });
    serveRequest(s, p, r);
  } else s.events.push({ kind: 'tubeMiss', ...(r ? { f: r.f, x: r.x } : {}) });
}

// The rival's side of a rival shift (RIVAL in config.js). Her line is set
// from the shift's goal and expert lines once those are known (startShift
// sets them just after createShift).
function newRival(plan, length) {
  const list = RIVAL.tricks[plan.hotel] || [];
  const at = list.length > 2 ? list.map((_, i) => 0.28 + 0.24 * i) : RIVAL.trickAt;
  return {
    cup: plan.special === 'cupFinal',
    target: null,
    score: 0,
    poached: 0,
    tricks: list.length ? at.map((u, i) => ({ at: u * length, kind: list[i % list.length] })) : [],
    doorUntil: 0,
  };
}

// Her score climbs steadily to her target, plus what her coach takes.
export const rivalFinal = (s) => (s.rival ? (s.rival.target ?? 0) + s.rival.poached * RIVAL.poach : null);
function updateRival(s, dt) {
  const R = s.rival;
  if (!R) return;
  if (R.target == null && s.goal != null) {
    const mark = Math.max(RIVAL.mark * s.best, s.goal + RIVAL.markGap * s.best);
    R.target = R.cup ? s.goal : Math.round(s.goal + RIVAL.share * (mark - s.goal));
  }
  const length = s.plan.length || 1;
  R.score = Math.round((R.target ?? 0) * Math.min(1, s.t / (length * RIVAL.finish))) + R.poached * RIVAL.poach;
  while (R.tricks.length && s.t >= R.tricks[0].at) trick(s, R.tricks.shift().kind);
}

function trick(s, kind) {
  const R = s.rival;
  if (kind === 'jam') {
    const what = s.chute ? 'chute' : s.tube ? 'tube' : null;
    if (!what) return;
    s[what].jammed = true;
    s.events.push({ kind: 'trick', trick: 'jam', what });
  } else if (kind === 'truck') {
    R.doorUntil = s.t + RIVAL.truck;
    s.events.push({ kind: 'trick', trick: 'truck', until: R.doorUntil });
  } else if (kind === 'cold') {
    if (!s.stations.has('maintenance')) return;
    R.coldAt = s.t; // for the coach card: this heat went off on purpose
    const rooms = s.rooms.filter((r) => r.partyId && !r.broken && ['resting', 'request'].includes(partyById(s, r.partyId)?.state));
    for (const r of rooms.slice(0, RIVAL.cold)) {
      r.broken = 'heat';
      r.brokenSince = s.t;
      s.events.push({ kind: 'breakdown', roomId: r.id, what: 'heat', rival: true });
    }
    s.events.push({ kind: 'trick', trick: 'cold', n: Math.min(RIVAL.cold, rooms.length) });
  }
}

// The rival's coach at the street: a party left in the lobby at
// RIVAL.coachAt hearts or fewer has RIVAL.coachWait seconds to be roomed
// (or cheered up with a coffee) before boarding it. True if they left.
function coach(s, p) {
  if (p.state !== 'lobby' || p.hearts > RIVAL.coachAt) {
    p.coachSince = null;
    return false;
  }
  if (p.coachSince == null) {
    p.coachSince = s.t;
    s.events.push({ kind: 'coach', partyId: p.id });
    return false;
  }
  if (s.t - p.coachSince < RIVAL.coachWait) return false;
  s.rival.poached++;
  s.events.push({ kind: 'poached', partyId: p.id });
  walkout(s, p);
  return true;
}

function fastBonus(s, secs, at) {
  if (secs > s.rules.fastWindow) return;
  addScore(s, s.rules.fastBonus, 'fast', { ...at, lift: 2 }, { fast: true });
  s.stats.fastServes++;
}

// A request delivered to the door or answered at the desk. (A pressed
// garment brought back pays as a request, but its fast service was judged
// at the collection.)
function serveRequest(s, p, r, fast = true) {
  const at = { f: r.f, x: r.x };
  vipDelight(s, p, r);
  addScore(s, POINTS.request, 'service', at);
  const secs = s.t - p.wantSince;
  if (fast) fastBonus(s, secs, at);
  if (secs > s.rules.fastWindow) p.slow = true; // the Sandcastle family's double tip is off
  chainJob(s, 'request', at);
  s.events.push({ kind: 'served', roomId: r.id, item: p.want, secs });
  // A late checkout means a longer rest before they ring to leave.
  const extra = REQUESTS[p.want]?.extraStay || 0;
  if (p.want === 'towel') p.warm = true; // a Polar plunger warms up
  p.want = null;
  p.state = 'resting';
  p.timer = -extra;
}

// Fast finish: once every guest has arrived and nobody needs Maggie (the
// lobby and rack are empty, each guest left is resting, walking or on the
// way out, no room is dusty or broken, and her queue is clear), the shift
// runs fast until something needs her again. Same rules, same score: only
// the waiting gets shorter. Tapping anything queues a job and stops it.
export function hurrying(s) {
  if (s.phase !== 'running' || s.endless || !arrivalsOver(s)) return false;
  const o = s.owner;
  if (s.queue.length || o.action || o.path.length || s.rack.length) return false;
  if (s.porter && (s.porter.state !== 'idle' || s.porter.path.length)) return false;
  if (s.rooms.some((r) => r.state === 'dirty' || r.broken)) return false;
  return s.parties.every((p) => !inLobby(p) && !draining(s, p) && p.state !== 'laundry');
}

const arrivalsOver = (s) => s.nextArrival >= s.schedule.length && s.waitingOutside.length === 0;

// Parties still to be seen off: everyone here and anyone yet to come in. The
// top bar counts them down once the clock has run out.
export const guestsLeft = (s) => s.schedule.length - s.nextArrival + s.waitingOutside.length + s.parties.filter((p) => p.state !== 'leaving').length;

function checkEnd(s) {
  // Endless mode closes on the third walkout.
  if (s.endless) {
    s.endless.lives = Math.max(0, s.endless.walkouts - s.stats.walkouts);
    if (s.endless.lives > 0) return;
    s.phase = 'ended';
    s.events.push({ kind: 'end' });
    return;
  }
  // The shift closes once every guest has arrived and the last one is on
  // the way out: there is no waiting out the clock, or for them to reach
  // the street. A short beat lets the last tip land before the results.
  // (A shift with no schedule at all, as in the tests, runs to its clock.)
  const done = arrivalsOver(s) && (s.schedule.length > 0 || s.clock <= 0) && s.parties.every((p) => p.state === 'leaving');
  if (!done) {
    s.closingAt = null;
    return;
  }
  s.closingAt ??= s.t;
  if (s.t - s.closingAt >= RULES.closeBeat) {
    if (s.criticSwing) {
      const pts = Math.round(Math.abs(s.score) * s.criticSwing);
      s.score += pts;
      s.breakdown.critic += pts;
    }
    s.phase = 'ended';
    s.events.push({ kind: 'end' });
  }
}
