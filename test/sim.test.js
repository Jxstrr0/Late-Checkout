import assert from 'node:assert/strict';
import { createShift, step, assignParty, queueJob, cancelJob, roomById } from '../js/sim.js';
import { RULES, POINTS } from '../js/config.js';
import { botTick } from '../js/bot.js';

const DT = 1 / 60;
const run = (s, secs, fn) => {
  for (let i = 0; i < secs / DT && s.phase === 'running'; i++) {
    fn && fn(s);
    step(s, DT);
    s.events.length = 0;
  }
};
const runUntil = (s, cond, max = 60) => {
  let t = 0;
  while (!cond() && t < max) { step(s, DT); s.events.length = 0; t += DT; }
  return t;
};
// An empty shift: no arrivals, so tests control every guest.
const quiet = (seed = 'q') => { const s = createShift({ seed }); s.schedule = []; s.stats.arrivals = 0; return s; };
let pid = 1e6;
const guest = (s, over = {}) => {
  const p = {
    id: pid++, type: 'tourist', colour: 'plum', size: 1, hearts: 5, patience: 12, bags: 1, bagsLeft: 0,
    requestsLeft: [], want: null, wantSince: 0, rest: 2, state: 'lobby', f: 0, x: 140, facing: 1,
    path: [], climb: null, slot: 0, roomId: null, timer: 0, ...over,
  };
  s.parties.push(p);
  return p;
};

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok -', name); };

test('same seed replays the same shift', () => {
  const a = createShift({ seed: 'x' }), b = createShift({ seed: 'x' });
  assert.deepEqual(a.schedule, b.schedule);
  assert.notDeepEqual(a.schedule, createShift({ seed: 'y' }).schedule);
});

test('Starlite starts with two guest floors of two rooms', () => {
  const s = createShift();
  assert.deepEqual(s.rooms.map((r) => r.id), ['101', '102', '201', '202']);
  assert.equal(s.layout.floors, 2);
});

test('idle player: everyone walks out and the shift still ends', () => {
  const s = createShift({ seed: 'idle' });
  run(s, 600);
  assert.equal(s.phase, 'ended');
  assert.equal(s.stats.walkouts, s.stats.arrivals);
  assert.equal(s.score, POINTS.walkout * s.stats.arrivals);
});

test('full loop upstairs: room, luggage, towel request, checkout, clean', () => {
  const s = quiet();
  const p = guest(s, { requestsLeft: ['towel'] });
  const r = roomById(s, '201');
  assert.ok(assignParty(s, p.id, r.id));
  assert.equal(s.score, POINTS.room);
  assert.ok(!assignParty(s, p.id, '202'), 'cannot room twice');
  queueJob(s, { kind: 'rack' });
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => p.state === 'request');
  assert.equal(s.score, POINTS.room + POINTS.luggage);
  assert.equal(p.want, 'towel');
  queueJob(s, { kind: 'linen', item: 'towel' });
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => p.state === 'checkout');
  assert.equal(s.score, POINTS.room + POINTS.luggage + POINTS.request);
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => r.state === 'dirty');
  assert.ok(s.score >= POINTS.room + POINTS.luggage + POINTS.request + 60, 'tip paid');
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => r.state === 'free');
  assert.equal(s.queue.length, 0);
});

test('colour match raises the room multiplier, a different colour resets it', () => {
  const s = quiet();
  const r = s.rooms[0];
  const free = () => { r.state = 'free'; r.partyId = null; };
  assignParty(s, guest(s, { colour: r.colour }).id, r.id); assert.equal(r.mult, 2); free();
  assignParty(s, guest(s, { colour: r.colour }).id, r.id); assert.equal(r.mult, 3); free();
  const other = ['plum', 'terracotta', 'sage', 'blue'].find((c) => c !== r.colour);
  assignParty(s, guest(s, { colour: other }).id, r.id);
  assert.equal(r.mult, 1);
  assert.equal(r.colour, other);
});

test('queue holds six jobs; cancelling works, but not mid-action', () => {
  const s = quiet();
  for (let i = 0; i < 8; i++) queueJob(s, { kind: 'room', id: s.rooms[i % 4].id });
  assert.equal(s.queue.length, RULES.queueMax);
  assert.ok(cancelJob(s, 3));
  assert.equal(s.queue.length, 5);
  s.queue = [];
  s.owner.path = [];
  s.owner.walkingTo = null;
  s.rooms[0].state = 'dirty';
  queueJob(s, { kind: 'room', id: s.rooms[0].id });
  runUntil(s, () => s.owner.action);
  assert.equal(s.owner.action.kind, 'clean');
  assert.ok(!cancelJob(s, 0), 'cannot cancel a clean in progress');
});

test('elevator: grouping jobs by floor beats bouncing between floors', () => {
  const timeFor = (ids) => {
    const s = quiet();
    for (const id of ids) { roomById(s, id).state = 'dirty'; queueJob(s, { kind: 'room', id }); }
    return runUntil(s, () => s.queue.length === 0);
  };
  const grouped = timeFor(['201', '202']);
  const bouncing = timeFor(['201', '101']);
  assert.ok(grouped < bouncing, `grouped ${grouped.toFixed(2)}s < bouncing ${bouncing.toFixed(2)}s`);
});

test('elevator: the car stays where it was left and must be called back', () => {
  const s = quiet();
  roomById(s, '201').state = 'dirty';
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.elevator.pos, 2);
  assert.equal(s.owner.f, 2);
  // Cancelling mid-ride finishes the ride rather than stranding her in the shaft.
  queueJob(s, { kind: 'rack' });
  runUntil(s, () => s.owner.lift?.phase === 'ride');
  cancelJob(s, 0);
  runUntil(s, () => !s.owner.lift);
  assert.equal(s.owner.f, 0);
});

test('wrong item: the guest will not take it, the bin clears it', () => {
  const s = quiet();
  const r = roomById(s, '101');
  const p = guest(s, { state: 'request', want: 'pillow', roomId: '101', f: 1, x: r.x, multAtRooming: 1 });
  r.state = 'occupied'; r.partyId = p.id;
  queueJob(s, { kind: 'linen', item: 'towel' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(p.state, 'request', 'towel is not a pillow');
  assert.deepEqual(s.owner.carry.map((i) => i.kind), ['towel']);
  queueJob(s, { kind: 'bin' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.owner.carry.length, 0);
  assert.equal(s.stats.discarded, 1);
});

test('cart holds two items; a third pickup does nothing', () => {
  const s = quiet();
  for (let i = 0; i < 3; i++) queueJob(s, { kind: 'linen', item: 'pillow' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.owner.carry.length, RULES.cartSlots);
});

test('a walkout leaves their bag on the cart as junk for the bin', () => {
  const s = quiet();
  const keep = guest(s, { colour: 'sage' });
  const p = guest(s, { colour: 'plum', patience: 1 });
  assignParty(s, keep.id, '102');
  assignParty(s, p.id, '101');
  queueJob(s, { kind: 'rack' });
  queueJob(s, { kind: 'rack' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.owner.carry.length, 2);
  runUntil(s, () => p.state === 'leaving', 20);
  assert.equal(s.owner.carry.length, 2, 'bag stays on the cart');
  queueJob(s, { kind: 'bin' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.owner.carry.length, 1);
  assert.equal(s.owner.carry[0].partyId, keep.id, 'the bin took the junk, not the useful bag');
});

test('chains: the same job back to back pays +20, +40, ...', () => {
  const s = quiet();
  for (const id of ['201', '202', '101']) { roomById(s, id).state = 'dirty'; queueJob(s, { kind: 'room', id }); }
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.score, 3 * POINTS.clean + 20 + 40);
  assert.equal(s.stats.bestChain, 3);
  assert.equal(s.breakdown.service, s.score, 'chain bonus counts as service');
});

test('chains: a different job breaks the chain, pickups do not', () => {
  const s = quiet();
  const a = guest(s, { colour: 'sage' }), b = guest(s, { colour: 'plum' });
  assignParty(s, a.id, '101');
  assignParty(s, b.id, '102');
  roomById(s, '201').state = 'dirty';
  // pickup, pickup, deliver, deliver: two luggage links in a row despite the pickups.
  for (const t of [{ kind: 'rack' }, { kind: 'rack' }, { kind: 'room', id: '101' }, { kind: 'room', id: '102' }, { kind: 'room', id: '201' }]) queueJob(s, t);
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.score, 2 * POINTS.room + 2 * POINTS.luggage + 20 + POINTS.clean);
  assert.deepEqual(s.chain, { kind: 'clean', n: 1 });
});

test('fast service: +10 for a request delivered within 5 seconds', () => {
  const s = quiet();
  const r = roomById(s, '101');
  const p = guest(s, { state: 'resting', rest: 0.5, requestsLeft: ['towel', 'pillow'], roomId: '101', f: 1, x: r.x, multAtRooming: 1 });
  r.state = 'occupied'; r.partyId = p.id;
  // Towel already on the cart and the owner waiting at the door: fast.
  s.owner.carry.push({ id: 1, kind: 'towel' });
  s.owner.f = 1; s.owner.x = r.x;
  runUntil(s, () => p.state === 'request');
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.breakdown.fast, POINTS.fast);
  // Pillow fetched only after waiting 6 seconds: no bonus.
  runUntil(s, () => p.state === 'request');
  run(s, 6);
  queueJob(s, { kind: 'linen', item: 'pillow' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.breakdown.fast, POINTS.fast);
  assert.equal(s.stats.fastServes, 1);
});

test('bot plays whole shifts without errors across many seeds', () => {
  const scores = [];
  for (let i = 0; i < 40; i++) {
    const s = createShift({ seed: 'bot' + i });
    run(s, 900, botTick);
    assert.equal(s.phase, 'ended', 'shift ends');
    assert.ok(s.t < 400, 'shift is not endless');
    scores.push({ score: s.score, walk: s.stats.walkouts, n: s.stats.arrivals, t: s.t });
  }
  const avg = (k) => (scores.reduce((a, b) => a + b[k], 0) / scores.length).toFixed(1);
  console.log(`   bot: score ${avg('score')} parties ${avg('n')} walkouts ${avg('walk')} length ${avg('t')}s`);
});

console.log(`${passed} tests passed`);
