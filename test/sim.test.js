import assert from 'node:assert/strict';
import { createShift, step, assignParty, queueJob, cancelJob, roomById } from '../js/sim.js';
import { RULES, POINTS, GUESTS, GUEST_KEYS, QUIRKS } from '../js/config.js';
import { botTick } from '../js/bot.js';
import { emptyUpgrades, buy, nextPrice, effects } from '../js/upgrades.js';
import { freshSave, loadSave, writeSave, recordShift } from '../js/save.js';
import { startShift } from '../js/shift.js';
import { HOTELS, UPGRADES } from '../js/config.js';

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
    id: pid++, type: 'tourist', colour: 'plum', size: 1, hearts: 5, minHearts: 5, patience: 12, bags: 1, bagsLeft: 0,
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

// ---- stage 4: guests
const typed = (s, type, over = {}) => {
  const g = GUESTS[type];
  return guest(s, { type, patience: g.patience, bags: g.bags, ...over });
};
const inRoom = (s, p, id, state = 'resting') => {
  const r = roomById(s, id);
  Object.assign(p, { state, roomId: id, f: r.f, x: r.x, multAtRooming: 1 });
  r.state = 'occupied'; r.partyId = p.id;
  return p;
};

test('backpackers carry no luggage and go straight to resting', () => {
  const s = quiet();
  const p = typed(s, 'backpacker');
  assignParty(s, p.id, '101');
  assert.equal(s.rack.length, 0);
  runUntil(s, () => p.state !== 'toRoom');
  assert.equal(p.state, 'resting');
});

test('families bring two bags; tour groups arrive as four parties at once', () => {
  const s = quiet();
  const f = typed(s, 'family');
  assignParty(s, f.id, '101');
  assert.equal(s.rack.length, 2);
  const t = createShift({ seed: 'tour', mix: ['tourGroup'] });
  const first = t.schedule.filter((a) => a.at === t.schedule[0].at);
  assert.equal(first.length, 4);
  assert.ok(t.schedule.every((a) => a.type === 'tourGroup'));
});

test('the shift mix only brings the hotel\'s guest types', () => {
  const s = createShift({ seed: 'mix', mix: ['tourist', 'backpacker', 'business'] });
  assert.ok(s.schedule.every((a) => ['tourist', 'backpacker', 'business'].includes(a.type)));
  assert.ok(new Set(s.schedule.map((a) => a.type)).size > 1);
});

test('noise: a tour group next door drains waiting guests faster, light sleepers twice as fast', () => {
  const drainNextToTour = (type) => {
    const s = quiet();
    inRoom(s, typed(s, 'tourGroup'), '102');
    const p = inRoom(s, typed(s, type), '101', 'request');
    p.want = 'towel';
    run(s, 3);
    return 5 - p.hearts;
  };
  const tourist = drainNextToTour('tourist');
  assert.ok(Math.abs(tourist - (3 / 12) * QUIRKS.noiseDrain) < 0.02, `tourist drained ${tourist}`);
  const sleeper = drainNextToTour('lightSleeper');
  assert.ok(Math.abs(sleeper - (3 / 9) * QUIRKS.lightSleeperDrain) < 0.02, `sleeper drained ${sleeper}`);
  // Upstairs is not adjacent.
  const s = quiet();
  inRoom(s, typed(s, 'tourGroup'), '201');
  const p = inRoom(s, typed(s, 'tourist'), '101', 'request');
  p.want = 'towel';
  run(s, 3);
  assert.ok(Math.abs(5 - p.hearts - 3 / 12) < 0.02);
});

test('honeymooners double their tip only if they never dropped below 4 hearts', () => {
  const tipFor = (minHearts, hearts) => {
    const s = quiet();
    const p = inRoom(s, typed(s, 'honeymooners', { minHearts, hearts }), '101', 'checkout');
    s.owner.f = 1; s.owner.x = roomById(s, '101').x;
    queueJob(s, { kind: 'room', id: '101' });
    runUntil(s, () => p.state === 'leaving');
    return s.breakdown.tips;
  };
  const happy = tipFor(4.5, 5);
  // 3.5 hearts still shows as 4; 2.9 shows as 3, which is below 4.
  assert.equal(tipFor(3.5, 5), Math.round(100 * 1.6 * 2));
  assert.equal(happy, Math.round(100 * 1.6 * 2));
  assert.equal(tipFor(2.9, 5), Math.round(100 * 1.6));
});

test('critic: final hearts swing the closing score by up to 10%', () => {
  const close = (hearts) => {
    const s = quiet();
    s.clock = 0.5;
    s.score = 1000;
    const p = inRoom(s, typed(s, 'critic', { hearts, minHearts: hearts }), '101', 'checkout');
    s.owner.f = 1; s.owner.x = roomById(s, '101').x;
    queueJob(s, { kind: 'room', id: '101' });
    runUntil(s, () => s.phase === 'ended');
    return s;
  };
  const rave = close(5);
  assert.equal(rave.breakdown.critic, Math.round((1000 + rave.breakdown.tips) * 0.1));
  const pan = close(1);
  assert.ok(pan.breakdown.critic < 0, 'a one-heart critic costs points');
  assert.equal(GUESTS.critic.looksLike, 'tourist');
});

test('VIP: top floor only, and a 5-heart VIP lifts the whole floor', () => {
  const s = quiet();
  const vip = typed(s, 'vip');
  assert.ok(!assignParty(s, vip.id, '101'), 'not on floor 1');
  assert.ok(assignParty(s, vip.id, '201'));
  const neighbour = inRoom(s, typed(s, 'tourist', { hearts: 3.2 }), '202', 'request');
  neighbour.want = 'pillow';
  s.owner.f = 2; s.owner.x = roomById(s, '201').x;
  s.owner.carry.push(s.rack.shift());
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => s.queue.length === 0);
  assert.ok(neighbour.hearts > 4, `neighbour lifted to ${neighbour.hearts.toFixed(2)}`);
});

test('three-floor test hotel: six rooms, VIP floor is 3', () => {
  const s = createShift({ seed: 'big', roomsPerFloor: [2, 2, 2], mix: GUEST_KEYS });
  assert.deepEqual(s.rooms.map((r) => r.id), ['101', '102', '201', '202', '301', '302']);
  assert.equal(s.topFloor, 3);
  assert.deepEqual(s.neighbours['301'], ['302']);
});

// ---- stage 5: upgrades and saved progress
const starlite = (u) => createShift({ seed: 'up', roomsPerFloor: HOTELS.starlite.roomsPerFloor, hotel: 'starlite', upgrades: u });

test('the Starlite starts with two boarded rooms that open as an upgrade', () => {
  const s = starlite(emptyUpgrades());
  assert.deepEqual(s.rooms.filter((r) => r.state === 'boarded').map((r) => r.id), ['103', '203']);
  const p = guest(s);
  assert.ok(!assignParty(s, p.id, '103'), 'cannot room a boarded room');
  let r = buy(5000, emptyUpgrades(), 'room', '103');
  assert.ok(r.ok);
  assert.equal(r.cash, 5000 - UPGRADES.room.price[0]);
  assert.equal(nextPrice(r.upgrades, 'room', '203'), UPGRADES.room.price[1], 'second room costs more');
  assert.equal(nextPrice(r.upgrades, 'room', '103'), null);
  assert.equal(nextPrice(r.upgrades, 'room', '101'), null, 'open rooms are not for sale');
  const s2 = starlite(r.upgrades);
  assert.equal(roomById(s2, '103').state, 'free');
});

test('buying: tiers, prices, cash and maxing out', () => {
  let u = emptyUpgrades(), cash = 10000;
  for (const price of UPGRADES.cart.price) {
    const r = buy(cash, u, 'cart');
    assert.ok(r.ok);
    assert.equal(r.cash, cash - price);
    ({ cash, upgrades: u } = r);
  }
  assert.equal(buy(cash, u, 'cart').reason, 'maxed');
  assert.equal(buy(100, emptyUpgrades(), 'shoes').reason, 'cash');
  assert.equal(nextPrice(emptyUpgrades(), 'star', '103'), null, 'no stars on a boarded room');
  const orig = emptyUpgrades();
  buy(5000, orig, 'lobby');
  assert.equal(orig.lobby, 0, 'buy does not mutate its input');
});

test('upgrade effects: shoes, elevator, cart slots, lobby and room stars', () => {
  const u = { ...emptyUpgrades(), shoes: 3, elevator: 2, cart: 2, lobby: 3, stars: { '101': 3 } };
  const e = effects(u, 'starlite');
  assert.ok(Math.abs(e.walkSpeed - RULES.walkSpeed * 1.36) < 1e-9);
  assert.ok(e.liftPerFloor < RULES.liftPerFloor);
  assert.equal(e.cartSlots, 4);
  const s = starlite(u);
  for (let i = 0; i < 5; i++) queueJob(s, { kind: 'linen', item: 'towel' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.owner.carry.length, 4, 'a fully upgraded cart holds four');
  // Stars slow drain in that room; the lobby upgrade slows the queue.
  const lobbyGuest = guest(s);
  const roomGuest = inRoom(s, typed(s, 'tourist'), '101', 'request');
  roomGuest.want = 'pillow';
  run(s, 3);
  assert.ok(Math.abs(5 - lobbyGuest.hearts - (3 / 12) * (1 - 0.36)) < 0.02);
  assert.ok(Math.abs(5 - roomGuest.hearts - (3 / 12) * (1 - 0.3)) < 0.02);
});

test('faster shoes and elevator finish the same jobs sooner', () => {
  const timeFor = (u) => {
    const s = starlite(u);
    for (const id of ['201', '102']) { roomById(s, id).state = 'dirty'; queueJob(s, { kind: 'room', id }); }
    return runUntil(s, () => s.queue.length === 0);
  };
  const base = timeFor(emptyUpgrades());
  const fast = timeFor({ ...emptyUpgrades(), shoes: 3, elevator: 2 });
  assert.ok(fast < base - 1, `upgraded ${fast.toFixed(2)}s vs ${base.toFixed(2)}s`);
});

test('saved progress: cash, unlocks, best scores and gold keys', () => {
  let save = freshSave();
  let r = recordShift(save, 'starlite', 1, { score: 1500, goal: 1200, expert: 1700 });
  assert.ok(r.met && !r.newKey);
  assert.equal(r.save.cash, 1500);
  assert.equal(r.save.hotels.starlite.unlocked, 2);
  r = recordShift(r.save, 'starlite', 1, { score: 1800, goal: 1200, expert: 1700 });
  assert.ok(r.newKey);
  assert.equal(r.save.keys, 1);
  r = recordShift(r.save, 'starlite', 1, { score: 1900, goal: 1200, expert: 1700 });
  assert.ok(!r.newKey, 'one key per shift');
  assert.equal(r.save.hotels.starlite.best[1], 1900);
  r = recordShift(r.save, 'starlite', 2, { score: -200, goal: 1200, expert: 1700 });
  assert.equal(r.save.cash, 1500 + 1800 + 1900, 'a negative shift costs no cash');
  assert.equal(r.save.hotels.starlite.unlocked, 2, 'missing the goal unlocks nothing');
  // Round trip through storage, and survive broken storage.
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.ok(writeSave(r.save, store));
  assert.deepEqual(loadSave(store), r.save);
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
  assert.deepEqual(loadSave(broken), freshSave());
  assert.equal(writeSave(r.save, broken), false);
  mem.set('late-checkout-save-v1', '{not json');
  assert.deepEqual(loadSave(store), freshSave());
});

test('goals ignore upgrades, so upgrades make a shift easier to pass', () => {
  const opts = { seed: 'g', roomsPerFloor: HOTELS.starlite.roomsPerFloor, hotel: 'starlite', mix: ['tourist'] };
  const plain = startShift({ ...opts, upgrades: emptyUpgrades() });
  const rich = startShift({ ...opts, upgrades: { ...emptyUpgrades(), shoes: 3, cart: 2, opened: ['103', '203'] } });
  assert.equal(plain.goal, rich.goal);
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

test('bot plays all ten guest types in the three-floor hotel without errors', () => {
  let walk = 0, n = 0;
  for (let i = 0; i < 20; i++) {
    const s = createShift({ seed: 'all' + i, roomsPerFloor: [2, 2, 2], mix: GUEST_KEYS });
    run(s, 900, botTick);
    assert.equal(s.phase, 'ended');
    assert.ok(Number.isFinite(s.score));
    walk += s.stats.walkouts; n += s.stats.arrivals;
  }
  console.log(`   all ten: ${(n / 20).toFixed(1)} parties, ${(walk / 20).toFixed(1)} walkouts per shift`);
});

console.log(`${passed} tests passed`);
