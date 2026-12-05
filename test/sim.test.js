import assert from 'node:assert/strict';
import { createShift, step, assignParty, queueJob, cancelJob } from '../js/sim.js';
import { RULES, POINTS } from '../js/config.js';
import { botTick } from '../js/bot.js';

const DT = 1 / 60;
const run = (s, secs, fn) => { for (let i = 0; i < secs / DT && s.phase === 'running'; i++) { fn && fn(s); step(s, DT); s.events.length = 0; } };
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('ok -', name); };

test('same seed replays the same shift', () => {
  const a = createShift({ seed: 'x' }), b = createShift({ seed: 'x' });
  assert.deepEqual(a.schedule, b.schedule);
  assert.notDeepEqual(a.schedule, createShift({ seed: 'y' }).schedule);
});

test('idle player: everyone walks out and the shift still ends', () => {
  const s = createShift({ seed: 'idle' });
  run(s, 600);
  assert.equal(s.phase, 'ended');
  assert.equal(s.stats.walkouts, s.stats.arrivals);
  assert.equal(s.score, POINTS.walkout * s.stats.arrivals);
});

test('full loop: room, luggage, rest, checkout, clean', () => {
  const s = createShift({ seed: 'loop' });
  run(s, 6);
  const p = s.parties.find((p) => p.state === 'lobby');
  assert.ok(p, 'a party is waiting');
  const r = s.rooms[0];
  assert.ok(assignParty(s, p.id, r.id));
  assert.equal(s.score, POINTS.room);
  assert.equal(s.rack.length, 1);
  assert.ok(!assignParty(s, p.id, s.rooms[1].id), 'cannot room twice');
  queueJob(s, { kind: 'rack' });
  queueJob(s, { kind: 'room', id: r.id });
  run(s, 8);
  assert.equal(s.owner.carry.length, 0);
  assert.equal(s.score, POINTS.room + POINTS.luggage);
  assert.equal(p.state, 'resting');
  run(s, p.stay + 0.1);
  assert.equal(p.state, 'checkout');
  const before = s.score;
  queueJob(s, { kind: 'room', id: r.id });
  run(s, 4);
  assert.ok(s.score - before >= 90, 'tip near full hearts');
  assert.equal(r.state, 'dirty');
  queueJob(s, { kind: 'room', id: r.id });
  run(s, RULES.cleanTime + 0.5);
  assert.equal(r.state, 'free');
});

test('colour match raises the room multiplier, a different colour resets it', () => {
  const s = createShift({ seed: 'c' });
  const r = s.rooms[0];
  const fake = (colour) => { const p = { id: 1e6 + Math.random(), colour, state: 'lobby', f: 0, x: 100, path: [], bags: 1, hearts: 5, patience: 12, type: 'tourist' }; s.parties.push(p); return p; };
  const p1 = fake(r.colour); assignParty(s, p1.id, r.id); assert.equal(r.mult, 2);
  r.state = 'free'; r.partyId = null;
  const p2 = fake(r.colour); assignParty(s, p2.id, r.id); assert.equal(r.mult, 3);
  r.state = 'free'; r.partyId = null;
  const other = ['plum', 'terracotta', 'sage', 'blue'].find((c) => c !== r.colour);
  const p3 = fake(other); assignParty(s, p3.id, r.id); assert.equal(r.mult, 1); assert.equal(r.colour, other);
});

test('queue holds six jobs; cancelling works, but not mid-action', () => {
  const s = createShift({ seed: 'q' });
  for (let i = 0; i < 8; i++) queueJob(s, { kind: 'room', id: s.rooms[i % 4].id });
  assert.equal(s.queue.length, RULES.queueMax);
  assert.ok(cancelJob(s, 3));
  assert.equal(s.queue.length, 5);
  s.rooms[0].state = 'dirty';
  s.queue = [{ id: 99, target: { kind: 'room', id: s.rooms[0].id } }];
  run(s, 4.5);
  assert.equal(s.owner.action?.kind, 'clean');
  assert.ok(!cancelJob(s, 0), 'cannot cancel a clean in progress');
});

test('bot plays whole shifts without errors across many seeds', () => {
  const scores = [];
  for (let i = 0; i < 40; i++) {
    const s = createShift({ seed: 'bot' + i });
    run(s, 900, botTick);
    assert.equal(s.phase, 'ended', 'shift ends');
    assert.ok(s.t < 400, 'shift is not endless');
    scores.push({ score: s.score, goal: s.goal, expert: s.expert, walk: s.stats.walkouts, n: s.stats.arrivals, t: s.t });
  }
  const avg = (k) => (scores.reduce((a, b) => a + b[k], 0) / scores.length).toFixed(1);
  const met = scores.filter((x) => x.score >= x.goal).length;
  const exp = scores.filter((x) => x.score >= x.expert).length;
  console.log(`   bot: score ${avg('score')} goal ${avg('goal')} expert ${avg('expert')} parties ${avg('n')} walkouts ${avg('walk')} length ${avg('t')}s; goal met ${met}/40, expert ${exp}/40`);
});

console.log(`${passed} tests passed`);
