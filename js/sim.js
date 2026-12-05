// Shift simulation. Pure logic with no DOM, so it runs in tests and in the
// browser alike. The renderer reads the state; input calls the actions.

import { makeRng } from './rng.js';
import { COLOUR_KEYS, GUESTS, RULES, POINTS, SHIFT } from './config.js';
import { buildLayout } from './layout.js';

let nextId = 1;
const uid = () => nextId++;

// ---------------------------------------------------------------- setup

export function createShift({ seed = 'stage1', roomsPerFloor = [4] } = {}) {
  const rng = makeRng(seed);
  const layout = buildLayout(roomsPerFloor);
  const rooms = layout.rooms.map((r, i) => ({
    id: r.id,
    f: r.f,
    x: r.x,
    colour: COLOUR_KEYS[i % COLOUR_KEYS.length],
    mult: 1,
    state: 'free', // free | occupied | dirty
    partyId: null,
    cleanT: 0, // seconds of cleaning done, shown as a progress ring
  }));
  const schedule = buildSchedule(rng);
  const est = estimateBest(schedule.length);
  return {
    seed,
    layout,
    rng,
    t: 0,
    clock: SHIFT.arrivalWindow,
    phase: 'running', // running | ended
    rooms,
    parties: [],
    schedule,
    nextArrival: 0,
    waitingOutside: [], // arrived while the lobby was full
    rack: [], // bags waiting for pickup
    owner: {
      f: layout.ownerStart.f,
      x: layout.ownerStart.x,
      path: [],
      climb: null,
      facing: 1,
      carry: [], // bags in hand (the cart arrives in stage 2)
      action: null, // { kind, t, total, targetId }
    },
    queue: [], // jobs; queue[0] is the one being worked
    score: 0,
    breakdown: { service: 0, colour: 0, tips: 0, lost: 0 },
    stats: { served: 0, walkouts: 0, arrivals: schedule.length },
    goal: est.goal,
    expert: est.expert,
    best: est.best,
    events: [], // one-frame notices for the renderer (score pops, sounds)
  };
}

// Stage 1 arrival curve: steady with one rush in the middle.
// The proper curves and generator arrive in stage 6.
function buildSchedule(rng) {
  const out = [];
  let t = 2;
  while (t < SHIFT.arrivalWindow - 4) {
    out.push({ at: t, type: 'tourist', colour: rng.pick(COLOUR_KEYS) });
    const rush = t > SHIFT.rush[0] && t < SHIFT.rush[1];
    t += rush ? rng.range(...SHIFT.rushGap) : rng.range(...SHIFT.gap);
  }
  return out;
}

// Placeholder until estimateGoals() runs (see shift.js).
function estimateBest(parties) {
  const perParty = POINTS.room + POINTS.luggage + POINTS.clean + POINTS.tipBase * GUESTS.tourist.tip;
  const best = Math.round(parties * perParty);
  return goalsFromBest(best);
}

export function goalsFromBest(best) {
  return {
    best,
    goal: Math.round((best * SHIFT.goalShare) / 10) * 10,
    expert: Math.round((best * SHIFT.expertShare) / 10) * 10,
  };
}

// ---------------------------------------------------------------- helpers

export const heartsShown = (p) => Math.max(0, Math.ceil(p.hearts - 1e-9));
export const roomById = (s, id) => s.rooms.find((r) => r.id === id);
export const partyById = (s, id) => s.parties.find((p) => p.id === id);
const roomLayout = (s, id) => s.layout.rooms.find((r) => r.id === id);

function addScore(s, pts, bucket, at) {
  s.score += pts;
  s.breakdown[bucket] += pts;
  if (at) s.events.push({ kind: 'pop', pts, ...at });
}

function targetPos(s, target) {
  if (target.kind === 'rack') return { f: 0, x: s.layout.rack.x };
  const r = roomById(s, target.id);
  return { f: r.f, x: r.x };
}

export function planPath(layout, from, to) {
  if (from.f === to.f) return [{ k: 'walk', x: to.x }];
  return [
    { k: 'walk', x: layout.shaftX },
    { k: 'climb', from: from.f, to: to.f },
    { k: 'walk', x: to.x },
  ];
}

// Moves a walker along its path. Returns true when the path is finished.
function advance(m, dt, speed) {
  while (dt > 0 && m.path.length) {
    const seg = m.path[0];
    if (seg.k === 'walk') {
      const d = seg.x - m.x;
      if (Math.abs(d) > 0.01) m.facing = Math.sign(d);
      const step = speed * dt;
      if (Math.abs(d) <= step) {
        m.x = seg.x;
        dt -= Math.abs(d) / speed;
        m.path.shift();
      } else {
        m.x += Math.sign(d) * step;
        dt = 0;
      }
    } else {
      const total = RULES.stairsTime * Math.abs(seg.to - seg.from);
      m.climb = m.climb || { from: seg.from, to: seg.to, t: 0, total };
      m.climb.t += dt;
      if (m.climb.t >= total) {
        dt = m.climb.t - total;
        m.f = seg.to;
        m.climb = null;
        m.path.shift();
      } else dt = 0;
    }
  }
  return m.path.length === 0;
}

// ---------------------------------------------------------------- actions

// Room a waiting party. Returns true if it worked.
export function assignParty(s, partyId, roomId) {
  if (s.phase !== 'running') return false;
  const p = partyById(s, partyId);
  const r = roomById(s, roomId);
  if (!p || !r || !inLobby(p) || r.state !== 'free') return false;
  r.state = 'occupied';
  r.partyId = p.id;
  if (r.colour === p.colour) {
    r.mult = Math.min(RULES.maxMult, r.mult + 1);
    s.events.push({ kind: 'match', roomId: r.id, mult: r.mult });
  } else {
    r.colour = p.colour;
    r.mult = 1;
  }
  p.roomId = r.id;
  p.multAtRooming = r.mult;
  p.state = 'toRoom';
  p.slot = null;
  p.path = planPath(s.layout, p, { f: r.f, x: r.x });
  for (let i = 0; i < p.bags; i++) {
    s.rack.push({ id: uid(), partyId: p.id, roomId: r.id, colour: p.colour });
  }
  p.bagsLeft = p.bags;
  addScore(s, POINTS.room, 'service', { f: r.f, x: r.x });
  reflowLobby(s);
  return true;
}

// Add a job for a room or station. Returns true if it was queued.
export function queueJob(s, target) {
  if (s.phase !== 'running') return false;
  if (s.queue.length >= RULES.queueMax) {
    s.events.push({ kind: 'queueFull' });
    return false;
  }
  s.queue.push({ id: uid(), target });
  return true;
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

function stopOwner(o) {
  if (o.climb) {
    // Finish the flight of stairs already started.
    o.path = [{ k: 'climb', from: o.climb.from, to: o.climb.to }];
  } else o.path = [];
  o.walkingTo = null;
}

// ---------------------------------------------------------------- step

export function step(s, dt) {
  if (s.phase !== 'running') return;
  s.t += dt;
  s.clock = Math.max(0, s.clock - dt);
  arrivals(s);
  updateParties(s, dt);
  updateOwner(s, dt);
  checkEnd(s);
}

function arrivals(s) {
  const elapsed = SHIFT.arrivalWindow - s.clock;
  while (s.nextArrival < s.schedule.length && s.schedule[s.nextArrival].at <= elapsed) {
    s.waitingOutside.push(s.schedule[s.nextArrival++]);
  }
  while (s.waitingOutside.length && lobbyCount(s) < RULES.lobbySlots) {
    const a = s.waitingOutside.shift();
    const g = GUESTS[a.type];
    const p = {
      id: uid(),
      type: a.type,
      colour: a.colour,
      size: 1,
      hearts: RULES.hearts,
      patience: g.patience,
      bags: g.bags,
      bagsLeft: 0,
      state: 'arriving', // arriving | lobby | toRoom | awaitBags | resting | checkout | leaving | gone
      f: 0,
      x: s.layout.entranceX,
      facing: 1,
      path: [],
      climb: null,
      slot: null,
      roomId: null,
      timer: 0,
      stay: s.rng.range(g.stay[0], g.stay[1]),
    };
    s.parties.push(p);
    reflowLobby(s);
    s.events.push({ kind: 'arrive' });
  }
}

const inLobby = (p) => p.state === 'arriving' || p.state === 'lobby';
const lobbyCount = (s) => s.parties.filter(inLobby).length;

// Parties in the lobby fill slots front first, in arrival order.
function reflowLobby(s) {
  const lobby = s.parties.filter(inLobby);
  lobby.forEach((p, i) => {
    if (p.slot !== i) {
      p.slot = i;
      p.path = [{ k: 'walk', x: s.layout.lobbySlots[i] }];
    }
  });
}

const DRAINS = new Set(['lobby', 'awaitBags', 'checkout']);

function updateParties(s, dt) {
  for (const p of s.parties) {
    if (p.state === 'gone') continue;
    if (p.path.length) advance(p, dt, RULES.guestSpeed);

    if (DRAINS.has(p.state)) {
      p.hearts -= dt / p.patience;
      if (p.hearts <= 0) {
        walkout(s, p);
        continue;
      }
    }

    switch (p.state) {
      case 'arriving':
        if (!p.path.length) p.state = 'lobby';
        break;
      case 'toRoom':
        if (!p.path.length) {
          p.state = p.bagsLeft > 0 ? 'awaitBags' : 'resting';
          p.timer = 0;
        }
        break;
      case 'resting':
        p.timer += dt;
        if (p.timer >= p.stay) {
          p.state = 'checkout';
          s.events.push({ kind: 'ring', roomId: p.roomId });
        }
        break;
      case 'leaving':
        if (!p.path.length) p.state = 'gone';
        break;
    }
  }
  s.parties = s.parties.filter((p) => p.state !== 'gone');
}

function walkout(s, p) {
  const r = p.roomId && roomById(s, p.roomId);
  const at = r ? { f: r.f, x: r.x } : { f: 0, x: p.x };
  addScore(s, POINTS.walkout, 'lost', at);
  s.stats.walkouts++;
  s.events.push({ kind: 'walkout' });
  if (r) {
    r.mult = 1;
    r.state = 'dirty';
    r.partyId = null;
  }
  s.rack = s.rack.filter((b) => b.partyId !== p.id);
  const before = s.owner.carry.length;
  s.owner.carry = s.owner.carry.filter((b) => b.partyId !== p.id);
  if (s.owner.carry.length !== before) s.events.push({ kind: 'drop' });
  leave(s, p);
}

function leave(s, p) {
  p.state = 'leaving';
  p.slot = null;
  // Parties only leave while standing still (lobby, room door), never mid-climb.
  p.path = planPath(s.layout, p, { f: 0, x: s.layout.entranceX });
  reflowLobby(s);
}

function updateOwner(s, dt) {
  const o = s.owner;
  if (o.action) {
    o.action.t += dt;
    if (o.action.kind === 'clean') roomById(s, o.action.targetId).cleanT = o.action.t;
    if (o.action.t >= o.action.total) {
      finishAction(s, o.action);
      o.action = null;
      s.queue.shift();
    }
    return;
  }
  if (!s.queue.length) {
    if (o.path.length) advance(o, dt, RULES.walkSpeed); // finishing a cancelled climb
    return;
  }
  const job = s.queue[0];
  if (o.walkingTo !== job.id) {
    o.walkingTo = job.id;
    const from = o.climb ? { f: o.climb.to, x: s.layout.shaftX } : o;
    const pre = o.climb ? [{ k: 'climb', from: o.climb.from, to: o.climb.to }] : [];
    o.path = [...pre, ...planPath(s.layout, from, targetPos(s, job.target))];
  }
  if (advance(o, dt, RULES.walkSpeed)) {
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
  if (target.kind === 'rack') {
    if (o.carry.length >= RULES.cartSlots) return null;
    const bag = s.rack[0];
    return bag ? { kind: 'pickup', total: RULES.pickupTime } : null;
  }
  const r = roomById(s, target.id);
  const p = r.partyId && partyById(s, r.partyId);
  if (p && p.bagsLeft > 0 && o.carry.some((b) => b.roomId === r.id && b.partyId === p.id)) {
    return { kind: 'deliver', total: RULES.deliverTime };
  }
  if (p && p.state === 'checkout') return { kind: 'collect', total: RULES.collectTime };
  if (r.state === 'dirty') return { kind: 'clean', total: RULES.cleanTime };
  return null;
}

function finishAction(s, a) {
  const o = s.owner;
  if (a.kind === 'pickup') {
    const bag = s.rack.shift();
    if (bag && o.carry.length < RULES.cartSlots) o.carry.push(bag);
    else if (bag) s.rack.unshift(bag);
    return;
  }
  const r = roomById(s, a.targetId);
  const at = { f: r.f, x: r.x };
  const p = r.partyId && partyById(s, r.partyId);
  if (a.kind === 'deliver') {
    const i = p ? o.carry.findIndex((b) => b.roomId === r.id && b.partyId === p.id) : -1;
    if (i < 0) return; // the party walked out mid-delivery
    o.carry.splice(i, 1);
    p.bagsLeft--;
    addScore(s, POINTS.luggage, 'service', at);
    if (p.bagsLeft === 0 && p.state === 'awaitBags') {
      p.state = 'resting';
      p.timer = 0;
    }
  } else if (a.kind === 'collect') {
    if (!p || p.state !== 'checkout') return;
    const hearts = heartsShown(p);
    const base = POINTS.tipBase * GUESTS[p.type].tip * (hearts / 5);
    const tip = Math.round(base * p.multAtRooming);
    s.score += tip;
    s.breakdown.tips += Math.round(base);
    s.breakdown.colour += tip - Math.round(base);
    s.events.push({ kind: 'pop', pts: tip, tip: true, ...at });
    s.stats.served++;
    r.state = 'dirty';
    r.partyId = null;
    leave(s, p);
  } else if (a.kind === 'clean') {
    r.state = 'free';
    r.cleanT = 0;
    addScore(s, POINTS.clean, 'service', at);
  }
}

function checkEnd(s) {
  const done =
    s.clock <= 0 &&
    s.nextArrival >= s.schedule.length &&
    s.waitingOutside.length === 0 &&
    s.parties.length === 0;
  if (done) {
    s.phase = 'ended';
    s.events.push({ kind: 'end' });
  }
}
