import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import cloudWorker from '../cloud/worker.js';
const { MAX_BYTES, NEW_CODES_PER_DAY, RATE } = cloudWorker.limits;
import { newCloudCode, showCode, cleanCode, saveFingerprint, sentAsItStands, copyIsAhead, cloudBody, cloudCopy, cloudSave, cloudSend, cloudLoad, sharedLoad, sharedCopy, CLOUD_URL, OLD_CLOUD_URL } from '../js/cloud.js';
import { createShift, step, assignParty, queueJob, cancelJob, roomById, undoOffer, undoLast, hurrying, planPath, canWalk, canRoom, drainRate, chuteItem, tubeSend, rivalFinal, guestsLeft } from '../js/sim.js';
import { buildLayout, roomIdsOf, cartSlots } from '../js/layout.js';
import { STORY, storiesDue } from '../js/story.js';
import { RULES, POINTS, GUESTS, GUEST_KEYS, QUIRKS, STARS, HONOURS, KEEPSAKES, ENDLESS_LEVELS, COOLER, CUPBOARD, CANOPY, HUT, RIVAL, UPSTAIRS_ITEMS } from '../js/config.js';
import { botTick } from '../js/bot.js';
import { emptyUpgrades, buy, nextPrice, effects } from '../js/upgrades.js';
import { freshSave, loadSave, unreadSave, asideSave, writeSave, savedElsewhere, recordShift } from '../js/save.js';
import { startShift } from '../js/shift.js';
import { HOTELS, UPGRADES, CURVES, SPECIALS, ENDLESS, HOLIDAY, SHIFT } from '../js/config.js';
import { campaignPlan, dailyPlan, endlessPlan, unlockedGuests, unlockedStations, requestKinds, shiftLength, buildSchedule, endlessIntensity, holidayPlan, holidaySeason, makeArrival, scriptFor, scriptSteps } from '../js/generator.js';
import { forSale } from '../js/upgrades.js';
import { makeRng } from '../js/rng.js';
import { packShift, unpackShift, keepShift, keptShift, dropShift } from '../js/resume.js';
import { estimateBest, botScore, goalShare, expertShare } from '../js/shift.js';
import { modesUnlocked, recordDaily, dailyHotels, recordEndless, recordHoliday, buySuiteItem, backupCode, backupCodeNow, readBackup, readBackupCode, checkLetters, saveFromData, settingsOf } from '../js/save.js';
import { CAMPAIGN_SEEDS } from '../js/seeds.js';
import { guestPreview } from '../js/preview.js';
import { tidySave, recordStats, dailyStreak, STAT_KEYS, endlessBest, endlessTime, endlessBoard, endlessOpen } from '../js/save.js';
import { GUEST_BOOK, BO_PAGE, guestFacts, guestScript, firstHotel } from '../js/guestbook.js';
import { createBo, drawBoPortrait, drawBoSvg, BO_NAME, BO_SPOT, BED_OF } from '../js/bo.js';
import { VERSION as GAME_VERSION } from '../js/version.js';
import { stampFields, STAMP_KEY } from '../js/passport.js';
import { clean, eventName, onItch, playCountsOn, playCountsPref, setPlayCounts, track, createPace, paceWord, LIVE_HOST, PLAY_COUNTS_KEY } from '../js/analytics.js';
import { nextStep, hintFor, STEPS, nextCoach, COACHES, handStays, tutorialOver } from '../js/tutorial.js';
import { createFeel } from '../js/feel.js';
import { nearest } from '../js/nearest.js';
import { makeHuman } from '../tools/human-bot.js';
import { SUITE, HOTEL_KEYS, TRACKS, FIXUPS, FIXUP_STEPS } from '../js/config.js';
import { fixupOf, emptyStyle, HIDDEN_STYLES } from '../js/style.js';
import { themeColours } from '../js/hotel-art-river.js';
import { RIVER_LOOKS, RIVER_HONOUR_LOOKS } from '../js/guest-looks-river.js';
import { ALL_HOTEL_KEYS, chapterKeys } from '../js/config.js';
import { mapPins, mapHeight, hasRegion, MAP_W } from '../js/coastmap.js';
import { TROPHIES, TROPHY_IDS, ALL_TROPHIES, earnTrophies, trophiesEarned } from '../js/trophies.js';
import { GLYPH_NAMES } from '../js/trophy-art.js';
import { HEROES, HERO_IDS, heroOf, heroText } from '../js/hero.js';
import { groupsOf } from '../js/style.js';
import { STYLES, STYLE_TABS, lookFor, shopState, buyStyle, useStyle, optionOf, lockText, expertsEarned, setSupporter, picked } from '../js/style.js';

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
// A test can be async (it returns a promise): it is waited for at the end.
const pending = [];
const test = (name, fn) => {
  const done = () => { passed++; console.log('ok -', name); };
  const r = fn();
  if (r && typeof r.then === 'function') pending.push(r.then(done));
  else done();
};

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
  for (const r of s.rooms) r.state = 'dirty';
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

test('a tap on a clean, empty room is turned away; a dusty one queues', () => {
  const s = quiet();
  const r = roomById(s, '201');
  assert.ok(!queueJob(s, { kind: 'room', id: '201' }), 'nothing to do in a free room');
  assert.equal(s.queue.length, 0);
  r.state = 'dirty';
  assert.ok(queueJob(s, { kind: 'room', id: '201' }));
  const p = guest(s);
  assignParty(s, p.id, '202');
  assert.ok(queueJob(s, { kind: 'room', id: '202' }), 'an occupied room queues');
});

test('the clock running out leaves the last guests to see off, counted down', () => {
  const s = startShift(campaignPlan('starlite', 1));
  assert.equal(guestsLeft(s), s.schedule.length, 'everyone is still to come');
  while (s.clock > 0) step(s, 0.1);
  const n = guestsLeft(s);
  assert.ok(n > 0 && s.phase === 'running', 'the shift goes on');
  while (s.phase === 'running' && s.t < 400) step(s, 0.1);
  assert.equal(guestsLeft(s), 0);
  assert.equal(s.phase, 'ended');
});

test('fast finish: the quiet end of a shift runs fast, and closes once the last guest leaves', () => {
  // A one-party shift: the clock still has time when the last guest goes.
  const s = createShift({ seed: 'ff', length: 120 });
  s.schedule = [{ at: 1, type: 'backpacker', colour: 'plum', size: 1, requests: [], stay: 12 }];
  s.stats.arrivals = 1;
  runUntil(s, () => s.parties.some((p) => p.state === 'lobby'));
  assert.ok(!hurrying(s), 'a guest waits in the lobby');
  const p = s.parties[0];
  assignParty(s, p.id, '101');
  runUntil(s, () => p.state === 'resting');
  assert.ok(hurrying(s), 'nothing to do while they rest');
  queueJob(s, { kind: 'rack' });
  assert.ok(!hurrying(s), 'a queued job stops it');
  runUntil(s, () => s.queue.length === 0);
  runUntil(s, () => p.state === 'checkout');
  assert.ok(!hurrying(s), 'a guest waiting to check out');
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state === 'leaving');
  assert.equal(s.phase, 'running', 'a beat for the last tip');
  runUntil(s, () => s.phase === 'ended', 3);
  assert.equal(s.phase, 'ended');
  assert.ok(s.clock > 60, `closed with ${s.clock.toFixed(0)} s still on the clock`);
});

test('fast finish never runs in endless mode, or before the last arrival', () => {
  const e = createShift(endlessPlan('starlite', emptyUpgrades()));
  run(e, 1);
  assert.ok(!hurrying(e));
  const s = createShift({ seed: 'ff2' });
  run(s, 1);
  assert.equal(s.parties.length, 0);
  assert.ok(!hurrying(s), 'guests are still to come');
});

test('star guests: now and then, seeded, never in the goal estimate or the first Starlite shifts', () => {
  const starOf = (plan) => createShift(plan).schedule.filter((a) => a.star);
  const plan = campaignPlan('marlow', 3, emptyUpgrades());
  assert.deepEqual(starOf(plan), starOf(plan), 'a replay has the same star');
  // The star's own draw leaves the arrivals as they were.
  const strip = (list) => list.map(({ star, ...a }) => a);
  assert.deepEqual(strip(createShift(plan).schedule), strip(createShift({ ...plan, stars: false }).schedule));
  assert.equal(starOf({ ...plan, stars: false }).length, 0);
  let shifts = 0, withStar = 0;
  for (const h of HOTEL_KEYS) for (let n = 1; n <= 10; n++) {
    const p = campaignPlan(h, n, emptyUpgrades());
    const stars = starOf(p);
    assert.ok(stars.length <= 1, 'one star at most');
    if (h === 'starlite' && n < STARS.fromStarlite) assert.equal(stars.length, 0, `no star in Starlite shift ${n}`);
    for (const a of stars) {
      assert.ok(STARS.types.includes(a.type));
      assert.ok(!a.honour, `the guest of honour is never the star (${h} ${n})`);
      assert.ok(a.at >= p.length * STARS.window[0] && a.at <= p.length * STARS.window[1]);
    }
    shifts++;
    if (stars.length) withStar++;
  }
  assert.ok(withStar >= shifts * 0.06 && withStar <= shifts * 0.25, `${withStar} of ${shifts} shifts have a star`);
  assert.equal(starOf({ seed: 'test' }).length, 0, 'no stars in test shifts');
});

test('a star guest tips three times over and is counted', () => {
  const s = quiet();
  const a = guest(s, { state: 'checkout', roomId: '101', multAtRooming: 1 });
  const b = guest(s, { state: 'checkout', roomId: '102', multAtRooming: 1, star: true });
  for (const [p, id] of [[a, '101'], [b, '102']]) { const r = roomById(s, id); r.state = 'occupied'; r.partyId = p.id; }
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => a.state === 'leaving');
  const plain = s.score;
  queueJob(s, { kind: 'room', id: '102' });
  runUntil(s, () => b.state === 'leaving');
  assert.equal(s.score - plain, plain * STARS.tip + POINTS.chainStep, 'three times the tip (plus the checkout chain)');
  assert.equal(s.stats.stars, 1);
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

test('fast service pays more in Hotels 2 to 5, with a wider window', () => {
  assert.equal(effects(undefined, 'starlite').fastBonus, POINTS.fast);
  assert.equal(effects(undefined, 'starlite').fastWindow, POINTS.fastWindow);
  assert.equal(effects(undefined, null).fastBonus, POINTS.fast); // the test hotel
  for (const h of ['marlow', 'stillwater', 'larch', 'grand']) {
    assert.equal(effects(undefined, h).fastBonus, HOTELS[h].fast.bonus);
    assert.ok(HOTELS[h].fast.bonus > POINTS.fast && HOTELS[h].fast.window >= POINTS.fastWindow);
  }
  // At the Grand, a towel delivered 6.5 s after asking still counts as fast.
  const s = createShift({ seed: 'g', hotel: 'grand', roomsPerFloor: [2, 2] });
  s.schedule = [];
  const r = roomById(s, '101');
  const p = guest(s, { state: 'resting', rest: 0.5, requestsLeft: ['towel'], roomId: '101', f: 1, x: r.x, multAtRooming: 1 });
  r.state = 'occupied'; r.partyId = p.id;
  s.owner.carry.push({ id: 1, kind: 'towel' });
  s.owner.f = 1; s.owner.x = r.x;
  runUntil(s, () => p.state === 'request');
  run(s, 6.1);
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 0);
  assert.equal(s.breakdown.fast, HOTELS.grand.fast.bonus);
  // The Daily and Holiday Shifts keep the Starlite's +10.
  assert.equal(createShift(dailyPlan()).rules.fastBonus, POINTS.fast);
  assert.equal(createShift(holidayPlan()).rules.fastBonus, POINTS.fast);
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

test('a save written by another tab is noticed, so an old tab never writes over it', () => {
  const KEY = 'late-checkout-save-v1';
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const mine = loadSave(store);
  assert.equal(savedElsewhere(store), false, 'nothing saved yet');
  writeSave(mine, store);
  assert.equal(savedElsewhere(store), false, 'its own save');
  mem.set(KEY, JSON.stringify({ ...mine, cash: 5000 }));
  assert.equal(savedElsewhere(store), true, 'another tab saved');
  assert.equal(loadSave(store).cash, 5000);
  assert.equal(savedElsewhere(store), false, 'caught up');
  assert.equal(savedElsewhere({ getItem: () => { throw new Error('denied'); } }), false);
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

// ------------------------------------------------------------ stage 6: generator

const count = (arr, lo, hi) => arr.filter((a) => a.at >= lo && a.at < hi).length;
const sched = (plan, seeds = 30) => Array.from({ length: seeds }, (_, i) => buildSchedule(makeRng('c' + i), plan));

test('campaign plans are fixed by hotel and shift number', () => {
  const a = campaignPlan('starlite', 4), b = campaignPlan('starlite', 4);
  assert.deepEqual(createShift(a).schedule, createShift(b).schedule);
  assert.equal(campaignPlan('starlite', 1).curve, 'steady');
  assert.ok(Object.keys(CURVES).includes(a.curve));
  const curves = new Set(Array.from({ length: 10 }, (_, i) => campaignPlan('starlite', i + 1).curve));
  assert.ok(curves.size >= 3, 'the Starlite plays several curves');
});

test('guests unlock one a shift and shifts lengthen across the hotel', () => {
  assert.deepEqual(unlockedGuests('starlite', 1), ['tourist']);
  assert.deepEqual(unlockedGuests('starlite', 2), ['tourist', 'backpacker']);
  assert.deepEqual(unlockedGuests('starlite', 7), ['tourist', 'backpacker', 'business']);
  assert.equal(shiftLength('starlite', 1), 120);
  assert.equal(shiftLength('starlite', 10), 180);
  assert.equal(createShift(campaignPlan('starlite', 10)).clock, 180);
});

test('arrival curves shape when guests come', () => {
  const base = { mix: ['tourist'], length: 180 };
  const all = (curve) => sched({ ...base, curve }).flat();
  const rush = all('twoRushes');
  assert.ok(count(rush, 35, 65) > count(rush, 80, 110) * 1.4, 'first rush is busier than the lull');
  assert.ok(count(rush, 112, 140) > count(rush, 80, 110) * 1.4, 'second rush is busier than the lull');
  const surge = all('lateSurge');
  assert.ok(count(surge, 130, 176) > count(surge, 2, 48) * 1.5, 'late surge ends busy');
  for (const s of sched({ ...base, curve: 'tourBus' })) {
    const bus = s.some((a, i) => s[i + 2] && s[i + 2].at - a.at < 4);
    assert.ok(bus, 'a tour bus drops three parties within seconds');
  }
});

test('special shifts bend the rules', () => {
  const p = { mix: unlockedGuests('starlite', 10), length: 180 };
  const types = sched({ ...p, special: 'convention', weights: SPECIALS.convention.weights }).flat().map((a) => a.type);
  assert.ok(types.filter((t) => t === 'business').length / types.length > 0.55, 'convention is mostly business travellers');
  const n = (sp) => sched({ ...p, special: sp }).flat().length;
  assert.ok(n('longWeekend') > n(null) * 1.2, 'long weekend brings more parties');
  const stay = (sp) => sched({ ...p, special: sp }).flat().reduce((t, a) => t + a.stay, 0) / n(sp);
  assert.ok(stay('blizzard') > stay(null) * 1.5, 'blizzard stays run long');
  for (const s of sched({ ...p, special: 'criticInTown' })) assert.ok(s.some((a) => a.type === 'critic'), 'a critic is guaranteed');
  assert.equal(createShift({ special: 'criticInTown' }).rules.criticSwing, QUIRKS.criticSwing * 2);
  assert.equal(createShift({ special: 'elevatorRepairs' }).rules.liftPerFloor, RULES.liftPerFloor * 2);
  assert.equal(createShift({ special: 'laundryBacklog' }).rules.cleanTime, RULES.cleanTime * 2);
});

test('full house starts with every open room occupied and checking out', () => {
  const s = createShift(campaignPlan('starlite', 8));
  assert.equal(s.special, 'fullHouse');
  const open = s.rooms.filter((r) => r.state !== 'boarded');
  assert.ok(open.length >= 4 && open.every((r) => r.state === 'occupied'));
  assert.equal(s.schedule[0].at >= 12, true, 'arrivals wait while the house empties');
  runUntil(s, () => s.parties.every((p) => p.state === 'checkout'), 20);
  assert.ok(s.parties.every((p) => p.state === 'checkout'), 'all due to check out');
  const r = open[0];
  queueJob(s, { kind: 'room', id: r.id });
  runUntil(s, () => r.state === 'dirty', 20);
  assert.equal(r.state, 'dirty');
});

test('the Daily Shift is the same for everyone on a date', () => {
  const a = dailyPlan(new Date(2026, 11, 5, 9)), b = dailyPlan(new Date(2026, 11, 5, 23));
  assert.equal(a.seed, 'daily-2026-12-05');
  assert.deepEqual(createShift(a).schedule, createShift(b).schedule);
  assert.notDeepEqual(createShift(dailyPlan(new Date(2026, 11, 6))).schedule, createShift(a).schedule);
  assert.equal(a.special, null);
  assert.equal(createShift(a).rooms.filter((r) => r.state === 'boarded').length, 0, 'every room open');
});

test('the Daily Shift moves between the hotels a player has reached, and only those', () => {
  const days = Array.from({ length: 200 }, (_, i) => new Date(2027, 0, 1 + i));
  assert.deepEqual([...new Set(days.map((d) => dailyPlan(d, HOTEL_KEYS).hotel))].sort(), [...HOTEL_KEYS].sort(), 'every hotel gets a turn');
  const two = new Set(days.map((d) => dailyPlan(d, ['starlite', 'marlow']).hotel));
  assert.deepEqual([...two].sort(), ['marlow', 'starlite']);
  assert.equal(dailyPlan(days[0], [...HOTEL_KEYS].reverse()).hotel, dailyPlan(days[0], HOTEL_KEYS).hotel, 'whatever order they opened in');
  for (const k of HOTEL_KEYS) {
    const s = startShift(dailyPlan(days[1], [k]));
    assert.ok(s.goal > 0 && s.rooms.every((r) => r.state !== 'boarded'), `${k} opens every room and has a goal`);
  }
});

test('endless mode keeps coming, faster, until the third walkout', () => {
  assert.ok(endlessIntensity(ENDLESS.wave * 4) > endlessIntensity(0));
  const s = startShift(endlessPlan('starlite', emptyUpgrades(), 'e1'));
  assert.equal(s.goal, null);
  run(s, 60 * 20); // nobody serves, so guests walk out
  assert.equal(s.phase, 'ended');
  assert.equal(s.stats.walkouts, ENDLESS.levels.high.walkouts);
  const b = createShift(endlessPlan('starlite', emptyUpgrades(), 'e2', 'off'));
  run(b, 300, botTick);
  assert.ok(b.schedule.length > 20 && b.t >= 120, `a bot lasts a while in Off-season (${b.t.toFixed(0)}s)`);
  assert.ok(b.clock === b.t, 'clock counts up');
});

test('a kept shift carries on exactly where it stopped', () => {
  // Play each shift straight through, and again packed and unpacked every few
  // seconds: the two must end the same, to the last statistic.
  const play = (plan, cut) => {
    let s = createShift(plan);
    for (let i = 1; i < 60 * 300 && s.phase === 'running'; i++) {
      if (cut && i % 397 === 0) s = unpackShift(packShift(s));
      if (i % 4 === 0) botTick(s);
      step(s, 1 / 60);
      s.events.length = 0;
    }
    return { score: s.score, t: s.t, stats: s.stats, rival: s.rival };
  };
  const plans = [dailyPlan(new Date(2026, 11, 5)), holidayPlan(), endlessPlan('starlite', undefined, 'kept', 'peak'), ...HOTEL_KEYS.map((k) => campaignPlan(k, 9))];
  for (const p of plans) assert.deepEqual(play(p, true), play(p, false), `${p.hotel} ${p.mode}`);
});

test('a save that can\u2019t be read is put aside, never lost', () => {
  const KEY = 'late-checkout-save-v1', ASIDE = 'late-checkout-save-unread';
  const store = (raw) => { const m = new Map([[KEY, raw]]); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
  const cut = '{"cash":5000,"hotels":{"starl';
  const st = store(cut);
  assert.deepEqual(loadSave(st), freshSave());
  assert.equal(asideSave(st), cut);
  assert.equal(unreadSave(), cut, 'the player is told');
  // The blank save takes its place, holds none of it, and there is nothing more to say.
  const blank = freshSave();
  writeSave(blank, st);
  assert.ok(!st.m.get(KEY).includes(ASIDE) && !st.m.get(KEY).includes(cut));
  loadSave(st);
  assert.equal(unreadSave(), null);
  assert.equal(st.m.get(ASIDE), cut);
  // Opened twice before anything is saved: one copy. An empty save never replaces it, and another damaged one goes under it.
  st.m.set(KEY, cut);
  loadSave(st);
  assert.equal(asideSave(st), cut);
  st.m.set(KEY, ' \0 ');
  loadSave(st);
  assert.equal(asideSave(st), cut);
  assert.equal(unreadSave(), null);
  st.m.set(KEY, '[1,2]');
  assert.deepEqual(loadSave(st), freshSave());
  assert.equal(asideSave(st), `${cut}\n\n[1,2]`);
  // A phone with no room, or no storage, still starts.
  assert.deepEqual(loadSave({ getItem: (k) => (k === KEY ? cut : null), setItem() { throw new Error('full'); } }), freshSave());
  assert.equal(unreadSave(), cut);
  assert.deepEqual(loadSave({ getItem() { throw new Error('blocked'); } }), freshSave());
  assert.equal(unreadSave(), null);
});

test('a kept shift is let go when it is unreadable or from another version', () => {
  const box = new Map();
  const st = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) };
  assert.equal(keptShift(st), null);
  keepShift(startShift(campaignPlan('marlow', 2)), { mode: 'campaign', hotel: 'marlow', shiftNo: 2 }, st);
  const [key] = box.keys();
  assert.ok(key.startsWith('late-checkout-'));
  assert.equal(keptShift(st).hotel, 'marlow');
  assert.ok(unpackShift(keptShift(st).text).goal > 0);
  box.set(key, box.get(key).replace(/"v":"[^"]*"/, '"v":"0.0.0.0"'));
  assert.equal(keptShift(st), null);
  // One left by 1.51.2.0 (or 1.51.3.2, or 1.52.0.0) plays on: nothing in a shift under way has changed since.
  box.set(key, box.get(key).replace('"v":"0.0.0.0"', '"v":"1.51.2.0"'));
  assert.equal(keptShift(st).hotel, 'marlow');
  box.set(key, 'not json');
  assert.equal(keptShift(st), null);
  dropShift(st);
  assert.equal(box.size, 0);
  // Endless mode, set up the way the game does it: no goal, no expert line.
  for (const level of ENDLESS_LEVELS) {
    const run0 = startShift(endlessPlan('starlite', undefined, 'kept', level));
    run(run0, 5);
    assert.ok(run0.goal === null && run0.expert === null);
    keepShift(run0, { mode: 'endless', hotel: 'starlite', shiftNo: 1 }, st);
    const back = unpackShift(keptShift(st).text);
    assert.ok(back.goal === null && back.t === run0.t, level);
  }
  assert.doesNotThrow(() => keepShift(startShift(campaignPlan('starlite', 1)), {}, null), 'no storage: nothing kept, nothing broken');
});

test('with site data blocked the game still runs, it just forgets', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  for (const get of [() => { throw new Error('blocked'); }, () => null]) {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get });
    try {
      assert.deepEqual(loadSave(), freshSave());
      assert.doesNotThrow(() => writeSave(freshSave()));
      assert.equal(savedElsewhere(), false);
      assert.equal(keptShift(), null);
      assert.doesNotThrow(() => { keepShift(startShift(campaignPlan('starlite', 1)), {}); dropShift(); });
    } finally {
      if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
    }
  }
});

test('a bent kept shift is refused, so Continue can never freeze on it', () => {
  const good = packShift(startShift(campaignPlan('marlow', 2)));
  assert.ok(unpackShift(good));
  const bend = (fn) => { const d = JSON.parse(good); fn(d.shift, d); return JSON.stringify(d); };
  for (const [name, fn] of Object.entries({
    'no parties': (s) => { s.parties = null; }, 'a party of nothing': (s) => { s.parties = [null]; },
    'no rooms': (s) => { s.rooms = []; }, 'no schedule': (s) => { s.schedule = null; },
    'no innkeeper': (s) => { s.owner = null; }, 'an endless plan': (s) => { s.plan.length = 1e12; },
    'a clock of text': (s) => { s.clock = 'x'; }, 'no plan': (s) => { delete s.plan; }, 'no goal': (s) => { s.goal = null; },
    'a pace of nothing': (s) => { s.plan.pace = 0.001; }, 'a pace that runs backwards': (s) => { s.plan.pace = -1; },
  })) assert.throws(() => unpackShift(bend(fn)), undefined, name);
  // The same for an endless run, which goes on drawing guests as it is played.
  const endless = packShift(startShift(endlessPlan('starlite', undefined, 'bent', 'high')));
  assert.ok(unpackShift(endless));
  for (const [k, v] of [['nextT', ''], ['nextT', -1e9], ['nextT', null], ['lives', 'x'], ['walkouts', {}]]) {
    const d = JSON.parse(endless);
    d.shift.endless[k] = v;
    assert.throws(() => unpackShift(JSON.stringify(d)), /shift endless/, `${k} ${v}`);
  }
});

test('Experts in a row are counted, and a lesser shift starts the count again', () => {
  const at = (save, score) => recordShift(save, 'starlite', 1, { score, goal: 100, expert: 200 }).save;
  let save = freshSave();
  for (let i = 1; i <= SHIFT.hardOffer; i++) { save = at(save, 200); assert.equal(save.expertRun, i); }
  assert.equal(tidySave(JSON.parse(JSON.stringify(save))).expertRun, SHIFT.hardOffer);
  assert.equal(at(save, 150).expertRun, undefined);
  assert.equal(tidySave({ expertRun: 'lots' }).expertRun, undefined);
});

test('goal estimate keeps the best of several bot habits', () => {
  const p = { ...campaignPlan('starlite', 6), upgrades: undefined };
  assert.ok(estimateBest(p) >= botScore(p));
});

test('campaign goals rise across each hotel, from gentle to firm; the test hotel is gentler', () => {
  const shares = Array.from({ length: 10 }, (_, i) => goalShare(campaignPlan('marlow', i + 1)));
  assert.equal(shares[0], SHIFT.campaignGoal[0]);
  assert.ok(Math.abs(shares[9] - SHIFT.campaignGoal[1]) < 1e-9);
  for (let i = 1; i < 10; i++) assert.ok(shares[i] > shares[i - 1], 'each shift asks a little more');
  assert.ok(SHIFT.expertShare > SHIFT.campaignGoal[1], 'expert always sits above the goal');
  // The Expert line climbs too; the Daily keeps the flat one.
  assert.equal(expertShare(campaignPlan('marlow', 1)), SHIFT.campaignExpert[0]);
  assert.ok(Math.abs(expertShare(campaignPlan('marlow', 10)) - SHIFT.campaignExpert[1]) < 1e-9);
  assert.equal(expertShare(dailyPlan()), SHIFT.expertShare);
  assert.equal(goalShare({ mode: 'test' }), SHIFT.testGoal);
  assert.equal(goalShare(dailyPlan()), SHIFT.goalShare);
  const s = startShift(campaignPlan('marlow', 1));
  assert.equal(s.goal, Math.round((s.best * SHIFT.campaignGoal[0]) / 10) * 10);
});

test('the Starlite, the learner hotel, keeps its gentler goal ramp', () => {
  const [a, b] = HOTELS.starlite.goal;
  assert.ok(a < SHIFT.campaignGoal[0] && b < SHIFT.campaignGoal[1]);
  assert.equal(goalShare(campaignPlan('starlite', 1)), a);
  assert.ok(Math.abs(goalShare(campaignPlan('starlite', 10)) - b) < 1e-9);
  const s = startShift(campaignPlan('starlite', 1));
  assert.equal(s.goal, Math.round((s.best * a) / 10) * 10);
  for (const h of HOTEL_KEYS.filter((k) => k !== 'starlite' && !HOTELS[k].chapter)) assert.equal(goalShare(campaignPlan(h, 1)), SHIFT.campaignGoal[0], `${h} uses the main ramp`);
  // The River Road asks a little more than the coast, all along its ramp,
  // and its fog shift eases its own goal.
  for (const h of HOTEL_KEYS.filter((k) => HOTELS[k].chapter === 2)) {
    assert.ok(HOTELS[h].goal[0] > SHIFT.campaignGoal[0] && HOTELS[h].goal[1] > SHIFT.campaignGoal[1], `${h} has the steeper Chapter 2 ramp`);
    assert.ok(HOTELS[h].goal[1] < SHIFT.hard.goal[1], `${h}: Hard still asks more`);
  }
  const fog = campaignPlan('riverboat', 8);
  assert.equal(fog.special, 'riverFog');
  assert.ok(goalShare(fog) < goalShare({ ...fog, special: null }), 'the fog shift eases its goal');
});

test('Hard mode: a steeper goal everywhere, less patient guests, expert still above the goal', () => {
  for (const h of ['starlite', 'grand', 'ice']) {
    const easy = campaignPlan(h, 10), hard = { ...campaignPlan(h, 10), hard: true };
    assert.ok(goalShare(hard) > goalShare(easy), `${h} asks more on Hard`);
    assert.ok(Math.abs(goalShare(hard) - SHIFT.hard.goal[1]) < 1e-9);
  }
  const plan = { ...campaignPlan('marlow', 4), hard: true };
  const normal = createShift(campaignPlan('marlow', 4)), hard = createShift(plan);
  assert.equal(hard.patienceMul, SHIFT.hard.patience);
  assert.equal(normal.patienceMul, 1);
  for (let i = 0; i < 400; i++) { step(normal, 0.05); step(hard, 0.05); }
  const pat = (s) => s.parties.map((p) => p.patience / (p.honour ? HONOURS[p.honour] : GUESTS[p.type]).patience);
  assert.ok(pat(hard).length && pat(hard).every((x) => Math.abs(x - SHIFT.hard.patience) < 1e-9));
  assert.ok(pat(normal).every((x) => x === 1));
  const s = startShift({ ...campaignPlan('grand', 10), hard: true });
  assert.ok(s.expert > s.goal, 'expert sits above even the steepest Hard goal');
  // Only campaign shifts change: the Daily stays the same for everyone.
  assert.equal(goalShare({ ...dailyPlan(), hard: true }), SHIFT.goalShare);
});

test('clearing the Starlite opens the Daily Shift and endless mode', () => {
  let save = freshSave();
  assert.equal(modesUnlocked(save), false);
  save = recordShift(save, 'starlite', 10, { score: 100, goal: 200, expert: 300 }).save;
  assert.equal(modesUnlocked(save), false);
  save = recordShift(save, 'starlite', 10, { score: 250, goal: 200, expert: 300 }).save;
  assert.equal(modesUnlocked(save), true);
  let r = recordDaily(save, '2026-12-05', 900);
  r = recordDaily(r.save, '2026-12-05', 700);
  assert.equal(r.best, 900);
  assert.equal(r.newBest, false);
  assert.equal(r.save.cash, save.cash, 'the Daily Shift pays no cash');
  const e = recordEndless(save, 'starlite', 'high', 1200, 245);
  assert.deepEqual(e.save.endless, { starlite: { high: { best: 1200, time: 245 } } });
  assert.equal(e.save.cash, save.cash, 'endless pays no cash');
});

test('endless: three levels set the pace and the walkouts', () => {
  const L = ENDLESS.levels;
  assert.deepEqual(ENDLESS_LEVELS, ['off', 'high', 'peak']);
  assert.deepEqual([L.off.name, L.high.name, L.peak.name], ['Off-season', 'High season', 'Peak week']);
  // Each level is harder than the one before on every count.
  for (const k of ['start', 'paceUp', 'maxIntensity']) assert.ok(L.off[k] < L.high[k] && L.high[k] < L.peak[k], k);
  assert.deepEqual([L.off.walkouts, L.high.walkouts, L.peak.walkouts], [5, 3, 2]);
  for (const l of ENDLESS_LEVELS) {
    assert.equal(endlessIntensity(0, l), L[l].start);
    assert.ok(Math.abs(endlessIntensity(ENDLESS.wave * 2 + 5, l) - (L[l].start + 2 * L[l].paceUp)) < 1e-9);
    assert.equal(endlessIntensity(ENDLESS.wave * 100, l), L[l].maxIntensity, 'past the top the pace holds');
    const s = startShift(endlessPlan('marlow', emptyUpgrades(), `lv-${l}`, l));
    assert.equal(s.endless.walkouts, L[l].walkouts);
    run(s, 60 * 20); // nobody serves
    assert.equal(s.phase, 'ended');
    assert.equal(s.stats.walkouts, L[l].walkouts, l);
  }
  assert.equal(endlessPlan('starlite', emptyUpgrades(), 'x').level, 'high', 'High season by default');
  assert.equal(endlessPlan('starlite', emptyUpgrades(), 'x', 'nope').level, 'high');
  // Peak week brings more guests in the first five minutes than Off-season.
  const count = (l) => { const s = createShift(endlessPlan('larch', emptyUpgrades(), 'cmp', l)); s.endless.lives = 99; s.endless.walkouts = 99; run(s, 300); return s.schedule.length; };
  assert.ok(count('peak') > count('off'));
});

test('endless: guests left outside a full lobby lose patience and can walk off', () => {
  const s = createShift(endlessPlan('starlite', emptyUpgrades(), 'out', 'peak'));
  s.endless.lives = s.endless.walkouts = 99;
  let outside = 0, firstLost = null;
  for (let i = 0; i < 60 * 200; i++) {
    step(s, 1 / 60);
    if (firstLost == null && s.waitingOutside.length) firstLost = s.waitingOutside[0].lost;
    outside += s.events.filter((e) => e.kind === 'walkout' && e.outside).length;
    s.events.length = 0;
  }
  assert.ok(firstLost != null && outside > 0, 'nobody serves, so the street queue walks off too');
  // Anyone who got in from the street came in with fewer hearts.
  assert.ok(s.parties.some((p) => p.minHearts < RULES.hearts));
  // The campaign never has a street queue that walks off.
  const c = createShift(campaignPlan('marlow', 9));
  for (let i = 0; i < 60 * 240; i++) { step(c, 1 / 60); assert.ok(!c.events.some((e) => e.outside)); c.events.length = 0; }
});

test('endless: every hotel has a board, with its own guests and stations and no specials', () => {
  for (const k of HOTEL_KEYS) {
    const p = endlessPlan(k, emptyUpgrades(), `b-${k}`, 'off');
    const h = HOTELS[k];
    assert.equal(p.hotel, k);
    assert.deepEqual(p.mix, unlockedGuests(k, h.shifts));
    assert.deepEqual(p.stations, unlockedStations(k, h.shifts));
    assert.equal(p.special, null);
    const s = createShift(p);
    assert.equal(s.honour, undefined);
    s.endless.lives = s.endless.walkouts = 99;
    run(s, 400, botTick);
    assert.ok(!s.parties.some((x) => x.honour) && !s.stats.honour, 'no guest of honour');
    assert.ok(s.schedule.length > 10, `${k}: guests keep coming`);
  }
  // The Grand's board has its laundry press, the Stillwater's its baskets.
  assert.ok(createShift(endlessPlan('grand', emptyUpgrades(), 'g')).laundry);
  assert.ok(createShift(endlessPlan('stillwater', emptyUpgrades(), 's')).baskets);
  assert.ok(!createShift(endlessPlan('starlite', emptyUpgrades(), 's')).baskets);
});

test('endless: fifteen boards, each with a best score and a longest time', () => {
  let save = freshSave();
  assert.deepEqual(save.endless, {});
  assert.equal(endlessBest(save), null);
  assert.equal(endlessTime(save), 0);
  assert.equal(endlessOpen(save, 'marlow'), false);
  let r = recordEndless(save, 'marlow', 'peak', 800, 70);
  assert.equal(r.newBest, true);
  assert.equal(r.newTime, false, 'a first run is a best, not a longest');
  r = recordEndless(r.save, 'marlow', 'peak', 600, 130);
  assert.equal(r.newBest, false);
  assert.equal(r.newTime, true);
  assert.deepEqual(endlessBoard(r.save, 'marlow', 'peak'), { best: 800, time: 130 });
  r = recordEndless(r.save, 'grand', 'off', 2400, 300);
  assert.equal(endlessBest(r.save), 2400);
  assert.equal(endlessTime(r.save), 300);
  assert.equal(endlessBoard(r.save, 'grand', 'high'), null);
  // Night owl counts on any board; Still standing only on Peak week.
  const ids = (sv) => earnTrophies(sv, null, '2026-12-05').earned.map((t) => t.id);
  assert.ok(ids(r.save).includes('night-owl'));
  assert.ok(!ids(r.save).includes('still-standing'));
  assert.ok(!ids(recordEndless(r.save, 'larch', 'peak', 900, 179).save).includes('still-standing'));
  assert.ok(ids(recordEndless(r.save, 'larch', 'peak', 900, 181).save).includes('still-standing'));
  // Night rounds: a run in every hotel.
  let all = r.save;
  for (const k of HOTEL_KEYS.filter((h) => !['marlow', 'grand'].includes(h))) all = recordEndless(all, k, 'high', 100, 20).save;
  assert.ok(!ids(r.save).includes('night-rounds'));
  assert.ok(ids(all).includes('night-rounds'));
  // A board opens when its hotel's shift 10 is cleared.
  save = recordShift(save, 'starlite', 10, { score: 250, goal: 200, expert: 300 }).save;
  assert.equal(endlessOpen(save, 'starlite'), true);
  assert.equal(endlessOpen(save, 'marlow'), false);
  // The passport's Endless best is the best across boards.
  const stamp = stampFields(recordShift(all, 'starlite', 1, { score: 900, goal: 500, expert: 800 }).save);
  assert.equal(stamp.stats.find((x) => x.id === 'endless_best').value, 2400);
});

test('endless: an old save’s best moves to the Starlite, High season', () => {
  const t = tidySave({ ...freshSave(), endless: { best: 1450, time: 212 } });
  assert.deepEqual(t.endless, { starlite: { high: { best: 1450, time: 212 } } });
  assert.deepEqual(tidySave({ ...freshSave(), endless: { best: null, time: 0 } }).endless, {});
  // Junk boards, levels and numbers are dropped.
  const j = tidySave({ ...freshSave(), endless: { grand: { peak: { best: 900, time: 'x' }, extreme: { best: 5, time: 5 } }, nowhere: { high: { best: 1, time: 1 } }, larch: { off: { best: 'lots' } }, marlow: 7 } });
  assert.deepEqual(j.endless, { grand: { peak: { best: 900, time: 0 } } });
});

// ------------------------------------------------------------ stage 7: stations

const ALL_ST = ['desk', 'kitchen', 'coffee', 'maintenance'];
const station = (over = {}) => { const s = createShift({ seed: 'st', stations: ALL_ST, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };
const occupy = (s, id, over = {}) => {
  const r = roomById(s, id);
  const p = guest(s, { state: 'resting', roomId: id, f: r.f, x: r.x, slot: null, multAtRooming: 1, rest: 99, ...over });
  r.state = 'occupied'; r.partyId = p.id;
  return p;
};

test('stations open hotel by hotel', () => {
  assert.deepEqual(unlockedStations('starlite', 3), []);
  assert.deepEqual(unlockedStations('starlite', 4), ['desk']);
  assert.deepEqual(unlockedStations('marlow', 1), ['desk', 'kitchen']);
  assert.deepEqual(unlockedStations('grand', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance']);
  assert.deepEqual(unlockedStations('marlow', 3), ['desk', 'kitchen', 'baskets']);
  assert.deepEqual(requestKinds([]), ['towel', 'pillow']);
  assert.deepEqual(requestKinds(['desk', 'kitchen']), ['towel', 'pillow', 'wakeup', 'late', 'meal']);
  const kinds = new Set(createShift(campaignPlan('marlow', 3)).schedule.flatMap((a) => a.requests));
  assert.ok(kinds.has('meal'), 'Marlow guests order room service');
});

// ------------------------------------------------- Hotel 6: the Sandpiper
const beach = (over = {}) => { const s = createShift({ ...campaignPlan('boardwalk', 3), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };

test('the Sandpiper: three room floors, two beach huts and the beach shack up on the sun deck', () => {
  const s = beach();
  assert.equal(s.topFloor, 4);
  assert.equal(s.layout.deck, 4);
  assert.deepEqual(s.rooms.filter((r) => r.f === 4).map((r) => r.id), ['401', '402']);
  for (const r of s.layout.rooms.filter((r) => r.f === 4)) assert.ok(r.cell.x0 >= 168 - 1e-9, 'the huts sit right of the shack');
  for (const item of ['aloe', 'bucket', 'broom']) {
    const st = s.layout.stations[item];
    assert.equal(st.f, 4, item);
    assert.ok(st.rect.x1 - st.rect.x0 >= 44 && st.rect.x1 <= 168, item);
  }
  // The lobby is the Grand's, with every earlier station open, plus the shack.
  assert.deepEqual(unlockedStations('boardwalk', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance', 'laundry', 'shack']);
  assert.ok(s.layout.stations.press);
  // Its guests come one shift at a time, after everyone from the first five hotels.
  assert.ok(unlockedGuests('boardwalk', 1).includes('sunburnt') && !unlockedGuests('boardwalk', 1).includes('sandcastle'));
  assert.ok(unlockedGuests('boardwalk', 3).includes('surfers') && unlockedGuests('boardwalk', 3).includes('novelist'));
  // Open to players, right after the Grand.
  assert.equal(HOTEL_KEYS[HOTEL_KEYS.indexOf('grand') + 1], 'boardwalk');
  // A save that already cleared the hotel before a new one opens it on load.
  const old = tidySave({ ...freshSave(), hotels: { starlite: { unlocked: 10, best: {}, expert: {}, cleared: true }, marlow: { unlocked: 10, best: {}, expert: {}, cleared: true } } });
  assert.ok(old.hotels.stillwater && !old.hotels.larch);
  // Other hotels lay out exactly as before (no deck, no shack).
  const g = createShift(campaignPlan('grand', 6));
  assert.equal(g.layout.deck, 0);
  assert.ok(!g.layout.stations.aloe && !g.stations.has('shack'));
});

test('the beach shack: aloe, buckets and the broom are picked up up on the deck', () => {
  const s = beach();
  assert.ok(queueJob(s, { kind: 'linen', item: 'aloe' }));
  runUntil(s, () => s.owner.carry.length === 1, 30);
  assert.equal(s.owner.carry[0].kind, 'aloe');
  assert.equal(s.owner.f, 4, 'she rode up to the deck for it');
  const p = occupy(s, '101', { type: 'sunburnt', state: 'request', want: 'aloe', wantSince: s.t });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state !== 'request', 30);
  assert.equal(p.state, 'resting');
  assert.equal(s.owner.carry.length, 0);
});

test('a Sunburnt tourist asks for aloe almost as soon as they reach the room', () => {
  const s = beach();
  const p = guest(s, { type: 'sunburnt', bags: 0, requestsLeft: ['aloe'], rest: 8, patience: 9 });
  assert.ok(assignParty(s, p.id, '102'));
  runUntil(s, () => p.state === 'resting', 30);
  const t0 = s.t;
  runUntil(s, () => p.state === 'request', 30);
  assert.equal(p.want, 'aloe');
  assert.ok(s.t - t0 <= GUESTS.sunburnt.firstRest + 0.05, `asked after ${s.t - t0}s`);
  // No bags: straight to resting.
  assert.equal(GUESTS.sunburnt.bags, 0);
});

test('only guests with no bags are said to ask almost at once', () => {
  const quick = /almost at once|right away|as soon as|the moment/i;
  const slow = GUEST_KEYS.filter((k) => GUESTS[k].firstRest != null && GUESTS[k].bags > 0);
  assert.deepEqual(slow.sort(), ['canoeists', 'nightTrain', 'plungers']);
  for (const g of GUEST_BOOK.filter((x) => slow.includes(x.type))) assert.doesNotMatch(`${g.quirk} ${g.note}`, quick, g.type);
  assert.doesNotMatch(COACHES.find((c) => c.id === 'plungers').text, quick);
  // What they really do: the usual rest after the bag, not firstRest.
  const s = beach();
  const p = guest(s, { type: 'plungers', bags: 1, requestsLeft: ['towel'], rest: 5, patience: 60 });
  assert.ok(assignParty(s, p.id, '102'));
  runUntil(s, () => p.state === 'awaitBags', 30);
  assert.ok(queueJob(s, { kind: 'rack' }));
  assert.ok(queueJob(s, { kind: 'room', id: '102' }));
  runUntil(s, () => p.state === 'resting', 60);
  const t0 = s.t;
  runUntil(s, () => p.state === 'request', 30);
  assert.ok(Math.abs(s.t - t0 - 5) < 0.1, `asked after ${s.t - t0}s`);
});

test('the Sandcastle family doubles the tip only if every ask came fast', () => {
  const tipFor = (late) => {
    const s = beach();
    const p = occupy(s, '101', { type: 'sandcastle', size: 3, state: 'request', want: 'bucket', wantSince: 0 });
    s.owner.carry.push({ id: 99, kind: 'bucket' });
    if (late) s.t = HOTELS.boardwalk.fast.window + 1; // the bucket comes late
    p.wantSince = 0;
    queueJob(s, { kind: 'room', id: '101' });
    runUntil(s, () => p.state === 'resting', 30);
    p.state = 'checkout';
    p.hearts = 5;
    const before = s.breakdown.tips;
    queueJob(s, { kind: 'room', id: '101' });
    runUntil(s, () => p.state === 'leaving', 30);
    return s.breakdown.tips - before;
  };
  const fast = tipFor(false), slow = tipFor(true);
  assert.equal(fast, Math.round(POINTS.tipBase * GUESTS.sandcastle.tip * 2));
  assert.equal(slow, Math.round(POINTS.tipBase * GUESTS.sandcastle.tip));
});

test('Surfers leave the room sandy: the broom sweeps it, then it is cleaned as usual', () => {
  const s = beach();
  const p = occupy(s, '102', { type: 'surfers', size: 2, state: 'checkout' });
  queueJob(s, { kind: 'room', id: '102' });
  runUntil(s, () => p.state === 'leaving', 30);
  const r = roomById(s, '102');
  assert.equal(r.state, 'dirty');
  assert.ok(r.sandy);
  // Without the broom the tap is turned away, with a broom sign on the door.
  let signs = 0;
  const q = s.queue.length;
  assert.equal(queueJob(s, { kind: 'room', id: '102' }), false);
  assert.equal(s.queue.length, q);
  signs = s.events.filter((e) => e.kind === 'needBroom').length;
  assert.equal(signs, 1);
  // With the broom on its way, the same tap is taken.
  assert.ok(queueJob(s, { kind: 'linen', item: 'broom' }));
  assert.ok(queueJob(s, { kind: 'room', id: '102' }));
  const before = s.score;
  runUntil(s, () => r.state === 'free', 40);
  assert.ok(!r.sandy);
  assert.equal(s.owner.carry.length, 0, 'the broom goes back');
  assert.equal(s.score - before, POINTS.sweep + POINTS.clean);
  // An ordinary guest leaves no sand.
  const t = beach();
  const q2 = occupy(t, '101', { type: 'tourist', state: 'checkout' });
  queueJob(t, { kind: 'room', id: '101' });
  runUntil(t, () => q2.state === 'leaving', 30);
  assert.ok(!roomById(t, '101').sandy);
  // No sand where there is no beach shack (the test hotel).
  const u = station({ roomsPerFloor: [2, 2] });
  const q3 = occupy(u, '101', { type: 'surfers', size: 2, state: 'checkout' });
  queueJob(u, { kind: 'room', id: '101' });
  runUntil(u, () => q3.state === 'leaving', 30);
  assert.ok(!roomById(u, '101').sandy);
});

test('Fireworks night: every party ends on a late checkout; Heat wave: mostly Sunburnt tourists', () => {
  const f = createShift(campaignPlan('boardwalk', 8));
  assert.equal(f.special, 'fireworks');
  assert.ok(f.schedule.length > 5);
  for (const a of f.schedule) assert.equal(a.requests[a.requests.length - 1], 'late', `${a.type}: ${a.requests}`);
  assert.equal(campaignPlan('boardwalk', 5).special, 'heatWave');
  let sun = 0, all = 0, plain = 0, plainAll = 0;
  for (let i = 0; i < 12; i++) {
    const h = createShift(campaignPlan('boardwalk', 5, undefined, `heat-${i}`)).schedule;
    sun += h.filter((a) => a.type === 'sunburnt').length;
    all += h.length;
    const c = createShift(campaignPlan('boardwalk', 6, undefined, `heat-${i}`)).schedule;
    plain += c.filter((a) => a.type === 'sunburnt').length;
    plainAll += c.length;
  }
  assert.ok(sun / all > 0.3 && sun / all > (2 * plain) / plainAll, `${sun} of ${all}, ${plain} of ${plainAll} on a usual shift`);
});

test('the bot plays the Sandpiper: sweeps sandy rooms and serves aloe and buckets', () => {
  let swept = 0, served = 0, walkouts = 0;
  for (const n of [3, 6, 9]) {
    const s = createShift({ ...campaignPlan('boardwalk', n), upgrades: undefined });
    for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) { botTick(s); step(s, DT); s.events.length = 0; }
    assert.equal(s.phase, 'ended', `shift ${n} ends`);
    swept += s.stats.swept || 0;
    served += s.stats.served;
    walkouts += s.stats.walkouts;
  }
  assert.ok(swept > 0, 'sandy rooms get swept');
  assert.ok(served > walkouts * 3, `${served} served, ${walkouts} walkouts`);
});

const lodge = (over = {}) => { const s = createShift({ ...campaignPlan('canyon', 3), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };

test('the Red Mesa: split-level half floors, the lift at the high halves, steps between', () => {
  const s = lodge();
  const L = s.layout;
  assert.equal(L.floors, 8, 'four levels of two halves, the last half the roof patio');
  // Rooms are numbered by level: one large room on each low half, two on each high half.
  assert.deepEqual(s.rooms.map((r) => r.id), ['101', '102', '103', '201', '202', '203', '301', '302', '303', '401']);
  for (const r of L.rooms) {
    assert.equal(!!r.high, r.f % 2 === 0, r.id);
    if (r.high) assert.ok(r.cell.x0 >= HOTELS.canyon.split.at[1] - 1e-9, `${r.id} on the right`);
    else assert.ok(r.cell.x1 <= HOTELS.canyon.split.at[0] + 1e-9 && r.large, `${r.id} on the left, large`);
    assert.ok(r.door.y1 - r.door.y0 >= 50, `${r.id} has a full-height door`);
    assert.ok(r.door.x1 - r.door.x0 >= 36, `${r.id} door wide enough`);
  }
  // Each half floor is half a level above the one before.
  for (let f = 2; f <= L.floors; f++) assert.ok(Math.abs((L.floorY[f - 1] - L.floorY[f]) - (L.floorY[1] - L.floorY[3]) / 2) < 1e-9);
  assert.deepEqual(L.liftStops, [0, 2, 4, 6, 8]);
  assert.deepEqual(L.topFloors, [6, 7]);
  // The patio cooler is up on the roof patio, clear of the steps and the lift.
  for (const item of COOLER) {
    const st = L.stations[item];
    assert.equal(st.f, 8, item);
    assert.ok(st.rect.x0 >= HOTELS.canyon.split.at[1] && st.rect.x1 <= 314, item);
  }
  // The lobby is the Grand's, with every earlier lobby station open; the
  // beach shack stays at the Sandpiper.
  assert.deepEqual(unlockedStations('canyon', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance', 'laundry', 'cooler']);
  assert.ok(!L.stations.aloe);
  // Its guests come one shift at a time, after everyone from the first six hotels.
  assert.ok(unlockedGuests('canyon', 1).includes('roadTrippers') && unlockedGuests('canyon', 1).includes('surfers') && !unlockedGuests('canyon', 1).includes('stargazers'));
  // Open to players, right after the Sandpiper.
  assert.ok(!HOTELS.canyon.hidden && HOTEL_KEYS[HOTEL_KEYS.indexOf('boardwalk') + 1] === 'canyon');
  // Saves keep its room stars by its own room numbers.
  const sv = tidySave({ ...freshSave(), hotels: { starlite: { unlocked: 10, best: {}, expert: {}, cleared: true }, canyon: { unlocked: 1, best: {}, expert: {}, upgrades: { stars: { 103: 2, 701: 3 } } } } });
  if (sv.hotels.canyon) assert.deepEqual(sv.hotels.canyon.upgrades.stars, { 103: 2 });
  assert.deepEqual(roomIdsOf(HOTELS.canyon), s.rooms.map((r) => r.id));
  assert.deepEqual(roomIdsOf(HOTELS.grand), ['101', '102', '103', '201', '202', '203', '301', '302', '303', '401', '402', '403']);
});

test('the Red Mesa: rooms on the low halves are a few steps from the lift', () => {
  const s = lodge();
  roomById(s, '201').state = 'dirty';
  queueJob(s, { kind: 'room', id: '201' });
  let stepped = false, stops = new Set();
  runUntil(s, () => {
    if (s.owner.climb?.via === 'steps') stepped = true;
    if (s.owner.lift?.phase === 'exit') stops.add(s.owner.lift.to);
    return s.queue.length === 0;
  }, 40);
  assert.ok(stepped, 'down the steps');
  assert.ok([...stops].every((f) => s.layout.liftStops.includes(f)), `lift only at the high halves: ${[...stops]}`);
  assert.equal(roomById(s, '201').state, 'free');
  assert.equal(s.owner.f, 3);
  // A guest of a high-half room rides straight there.
  const near = planPath(s.layout, { f: 0, x: 283 }, { f: 2, x: roomById(s, '102').x }, 'lift', s.rules);
  assert.ok(!near.some((seg) => seg.via));
});

test('the patio cooler: ice and star blankets are picked up on the roof patio', () => {
  const s = lodge();
  assert.ok(queueJob(s, { kind: 'linen', item: 'ice' }));
  runUntil(s, () => s.owner.carry.length === 1, 30);
  assert.equal(s.owner.carry[0].kind, 'ice');
  assert.equal(s.owner.f, 8, 'she rode up to the patio for it');
  const p = occupy(s, '103', { type: 'roadTrippers', size: 2, state: 'request', want: 'ice', wantSince: s.t });
  queueJob(s, { kind: 'room', id: '103' });
  runUntil(s, () => p.state !== 'request', 30);
  assert.equal(p.state, 'resting');
});

test('Stargazers take only a room on the high half; others take any', () => {
  const s = lodge();
  const p = guest(s, { type: 'stargazers', size: 2 });
  assert.equal(canRoom(s, p, roomById(s, '101')), false);
  assert.equal(canRoom(s, p, roomById(s, '102')), true);
  assert.equal(assignParty(s, p.id, '201'), false);
  const q = guest(s, { type: 'roadTrippers', size: 2 });
  assert.equal(canRoom(s, q, roomById(s, '101')), true);
  // Where there is no high half (any other hotel), Stargazers take any room.
  const t = station({ roomsPerFloor: [2, 2] });
  assert.equal(canRoom(t, guest(t, { type: 'stargazers', size: 2 }), roomById(t, '101')), true);
  // VIPs take the top level: its low half and the high half under it.
  const v = guest(s, { type: 'vip' });
  assert.ok(canRoom(s, v, roomById(s, '302')) && !canRoom(s, v, roomById(s, '202')));
});

test('the Prospector leaves a gold nugget only at five hearts', () => {
  const tipFor = (hearts) => {
    const s = lodge();
    const p = occupy(s, '101', { type: 'prospector', state: 'checkout', hearts, minHearts: hearts });
    const before = s.score;
    queueJob(s, { kind: 'room', id: '101' });
    runUntil(s, () => p.state === 'leaving', 30);
    return { gain: s.score - before, nuggets: s.stats.nuggets || 0 };
  };
  const five = tipFor(5), four = tipFor(4);
  assert.equal(five.nuggets, 1);
  assert.equal(four.nuggets, 0);
  assert.ok(five.gain - four.gain >= POINTS.nugget, `${five.gain} vs ${four.gain}`);
});

test('Car rally: mostly Road trippers; Meteor shower: mostly Stargazers', () => {
  assert.equal(campaignPlan('canyon', 5).special, 'carRally');
  assert.equal(campaignPlan('canyon', 8).special, 'meteorShower');
  for (const [n, type] of [[5, 'roadTrippers'], [8, 'stargazers']]) {
    let mine = 0, all = 0;
    for (let i = 0; i < 10; i++) {
      const h = createShift(campaignPlan('canyon', n, undefined, `sp-${i}`)).schedule;
      mine += h.filter((a) => a.type === type).length;
      all += h.length;
    }
    assert.ok(mine / all > 0.3, `${type}: ${mine} of ${all}`);
  }
});

test('the bot plays the Red Mesa: rooms Stargazers high and serves the patio cooler', () => {
  let served = 0, walkouts = 0, ice = 0;
  for (const n of [3, 6, 9]) {
    const s = createShift({ ...campaignPlan('canyon', n), upgrades: undefined });
    for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) {
      botTick(s);
      step(s, DT);
      for (const p of s.parties) if (p.type === 'stargazers' && p.roomId) assert.ok(roomById(s, p.roomId).high, 'Stargazers on the high half');
      s.events.length = 0;
    }
    assert.equal(s.phase, 'ended', `shift ${n} ends`);
    served += s.stats.served;
    walkouts += s.stats.walkouts;
    ice += s.stats.guests.roadTrippers?.served || 0;
  }
  assert.ok(ice > 0, 'Road trippers get their ice and leave happy');
  assert.ok(served > walkouts * 3, `${served} served, ${walkouts} walkouts`);
});

const inn = (over = {}) => { const s = createShift({ ...campaignPlan('castle', 3), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };

test('Ravenmoor: the lobby on the street mid-castle, tower above, crypt below, the lift going down', () => {
  const s = inn();
  const L = s.layout;
  assert.deepEqual(s.rooms.map((r) => r.id), ['B11', 'B12', 'B21', 'B22', 'B23', '101', '102', '103', '201', '202', '203']);
  assert.deepEqual(L.levels, [0, -1, -2, 1, 2]);
  // B1 and B2 are under the lobby's floor, the tower floors over its ceiling.
  for (const r of L.rooms) {
    if (r.low) assert.ok(r.door.y0 >= L.floorY[0] - 1e-9, `${r.id} below the lobby`);
    else assert.ok(r.door.y1 <= L.floorTop[0] + 1e-9, `${r.id} above the lobby`);
  }
  assert.ok(Math.abs(L.floorY[2] - 724) < 1e-9, 'B2 stands on the building\'s foot');
  // Lobby stations hang off the lobby's own floor.
  assert.equal(L.stations.rack.rect.y1, L.floorY[0]);
  // The crypt cupboard sits right of B1's two rooms.
  for (const item of CUPBOARD) {
    const st = L.stations[item];
    assert.equal(st.f, 1, item);
    assert.ok(st.rect.x0 >= 222 && st.rect.x1 <= 314, item);
  }
  assert.deepEqual(unlockedStations('castle', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance', 'laundry', 'cupboard']);
  // VIPs take the top tower floor.
  assert.equal(s.topFloor, 4);
  assert.deepEqual(roomIdsOf(HOTELS.castle), s.rooms.map((r) => r.id));
  // Open to players.
  assert.ok(!HOTELS.castle.hidden && HOTEL_KEYS.includes('castle'));
});

test('Ravenmoor: the lift travels by levels, so B1 is one floor down from the lobby', () => {
  const time = (id) => {
    const s = inn();
    roomById(s, id).state = 'dirty';
    queueJob(s, { kind: 'room', id });
    return { t: runUntil(s, () => s.queue.length === 0, 40), s };
  };
  const b1 = time('B11'), t1 = time('101'), b2 = time('B21');
  assert.equal(b1.s.owner.f, 1);
  assert.equal(b1.s.elevator.pos, -1);
  assert.equal(b2.s.elevator.pos, -2);
  assert.equal(t1.s.elevator.pos, 1);
  assert.ok(Math.abs(b1.t - t1.t) < 0.6, `B1 ${b1.t.toFixed(2)}s, tower 1 ${t1.t.toFixed(2)}s`);
  assert.ok(b2.t > b1.t, 'B2 is further down');
  // A guest climbs the back stairs by levels too.
  const s = inn();
  const g = guest(s, { type: 'tourist', bags: 0 });
  assignParty(s, g.id, 'B11');
  runUntil(s, () => !!g.climb, 20);
  assert.ok(Math.abs(g.climb.total - RULES.stairsTime) < 1e-9);
});

test('the crypt cupboard: candles and hot-water bottles are picked up down on B1', () => {
  const s = inn();
  assert.ok(queueJob(s, { kind: 'linen', item: 'candle' }));
  runUntil(s, () => s.owner.carry.length === 1, 30);
  assert.equal(s.owner.carry[0].kind, 'candle');
  assert.equal(s.owner.f, 1, 'she rode down to the crypt for it');
});

test('Ghost hunters take only a crypt room; the Night owl is noisy', () => {
  const s = inn();
  const p = guest(s, { type: 'ghostHunters', size: 2 });
  assert.equal(canRoom(s, p, roomById(s, '102')), false);
  assert.equal(canRoom(s, p, roomById(s, 'B12')), true);
  const t = station({ roomsPerFloor: [2, 2] });
  assert.equal(canRoom(t, guest(t, { type: 'ghostHunters', size: 2 }), roomById(t, '101')), true);
  assert.ok(GUESTS.nightOwl.noisy);
  assert.equal(GUESTS.knights.bags, 3);
});

test('Ghost tour: mostly Ghost hunters; Jousting tournament: mostly Knight reenactors', () => {
  assert.equal(campaignPlan('castle', 5).special, 'ghostTour');
  assert.equal(campaignPlan('castle', 8).special, 'jousting');
  for (const [n, type] of [[5, 'ghostHunters'], [8, 'knights']]) {
    let mine = 0, all = 0;
    for (let i = 0; i < 10; i++) {
      const h = createShift(campaignPlan('castle', n, undefined, `sp-${i}`)).schedule;
      mine += h.filter((a) => a.type === type).length;
      all += h.length;
    }
    assert.ok(mine / all > 0.3, `${type}: ${mine} of ${all}`);
  }
});

test('the bot plays Ravenmoor: rooms Ghost hunters in the crypt and serves the cupboard', () => {
  let served = 0, walkouts = 0, hunted = 0;
  for (const n of [3, 6, 9]) {
    const s = createShift({ ...campaignPlan('castle', n), upgrades: undefined });
    for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) {
      botTick(s);
      step(s, DT);
      for (const p of s.parties) if (p.type === 'ghostHunters' && p.roomId) assert.ok(roomById(s, p.roomId).low, 'Ghost hunters in the crypt');
      s.events.length = 0;
    }
    assert.equal(s.phase, 'ended', `shift ${n} ends`);
    served += s.stats.served;
    walkouts += s.stats.walkouts;
    hunted += s.stats.guests.ghostHunters?.served || 0;
  }
  assert.ok(hunted > 0, 'Ghost hunters get their candle and leave happy');
  assert.ok(served > walkouts * 3, `${served} served, ${walkouts} walkouts`);
});

const tree = (over = {}) => { const s = createShift({ ...campaignPlan('treetop', 3), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };

test('Cedar Hollow: one trunk below, two crowns above, the rope bridge on floor 3', () => {
  const s = tree();
  const L = s.layout;
  assert.deepEqual(s.rooms.map((r) => r.id), ['101', '102', '103', '201', '202', '203', '301', '302', '401', '402']);
  // One large room in each crown, clear of the gap between them.
  for (const id of ['301', '401']) assert.ok(roomById(s, id).large && L.rooms.find((r) => r.id === id).cell.x1 <= 128 + 1e-9, id);
  for (const id of ['302', '402']) assert.ok(roomById(s, id).large && L.rooms.find((r) => r.id === id).cell.x0 >= 196 - 1e-9, id);
  for (const r of L.rooms) assert.ok(r.door.x1 - r.door.x0 >= 50, `${r.id} door wide enough`);
  // The bridge is on floor 3; floor 4 is open air between the crowns.
  assert.deepEqual(L.bridge, { f: 3, at: [128, 196] });
  assert.ok(canWalk(L, 3, 60, 250) && !canWalk(L, 4, 60, 250));
  // The canopy post stands on the bridge: two shelves, one above the other.
  const [lo, hi] = CANOPY.map((k) => L.stations[k]);
  for (const st of [lo, hi]) assert.ok(st.f === 3 && st.rect.x0 >= 128 && st.rect.x1 <= 196);
  assert.ok(hi.rect.y1 <= lo.rect.y0 && lo.rect.y1 - lo.rect.y0 >= 40 && hi.rect.y1 - hi.rect.y0 >= 40);
  assert.deepEqual(unlockedStations('treetop', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance', 'laundry', 'canopy']);
  assert.ok(unlockedGuests('treetop', 1).includes('birdwatchers') && unlockedGuests('treetop', 1).includes('knights') && !unlockedGuests('treetop', 1).includes('forager'));
  assert.deepEqual(roomIdsOf(HOTELS.treetop), s.rooms.map((r) => r.id));
  assert.equal(s.topFloor, 4);
  // Open to players, right after Ravenmoor.
  assert.ok(!HOTELS.treetop.hidden && HOTEL_KEYS[HOTEL_KEYS.indexOf('castle') + 1] === 'treetop');
});

test('Cedar Hollow: the top of the left crown is over the bridge and up the ladder', () => {
  const s = tree();
  roomById(s, '401').state = 'dirty';
  queueJob(s, { kind: 'room', id: '401' });
  let laddered = false, bridged = false, inGap = false;
  runUntil(s, () => {
    const o = s.owner;
    if (o.climb?.via === 'ladder') laddered = true;
    if (o.f === 3 && o.x > 128 && o.x < 196) bridged = true;
    if (o.f === 4 && !o.climb && o.x > 128 && o.x < 196) inGap = true;
    return s.queue.length === 0;
  }, 40);
  assert.ok(laddered && bridged && !inGap, `ladder ${laddered}, bridge ${bridged}, in the gap ${inGap}`);
  assert.equal(roomById(s, '401').state, 'free');
  // The right crown's top room is a plain lift ride.
  const near = planPath(s.layout, { f: 0, x: 283 }, { f: 4, x: roomById(s, '402').x }, 'lift', s.rules);
  assert.ok(!near.some((seg) => seg.via));
});

test('Cedar Hollow: the rope bridge is slow to cross, twice as slow in a Windstorm', () => {
  const cross = (special) => {
    const s = tree({ special });
    Object.assign(s.owner, { f: 3, x: 250, path: [{ k: 'walk', x: 60 }] });
    let t = 0;
    while (s.owner.path.length && t < 10) { step(s, DT); t += DT; }
    return t;
  };
  const plain = 190 / RULES.walkSpeed;
  const calm = cross(null), windy = cross('windstorm');
  assert.ok(calm > plain + 0.05 && calm < plain + 0.3, `calm ${calm.toFixed(2)}s`);
  assert.ok(windy > calm + 0.25, `windy ${windy.toFixed(2)}s`);
  // The ladder sways too; the hotel's own links are left alone.
  const w = tree({ special: 'windstorm' });
  assert.equal(w.layout.links[0].time, HOTELS.treetop.links[0].time * 2);
  assert.equal(HOTELS.treetop.links[0].time, 1.2);
  assert.equal(campaignPlan('treetop', 8).special, 'windstorm');
});

test('the canopy post: bug spray and binoculars are picked up out on the bridge', () => {
  const s = tree();
  assert.ok(queueJob(s, { kind: 'linen', item: 'binoculars' }));
  runUntil(s, () => s.owner.carry.length === 1, 30);
  assert.equal(s.owner.carry[0].kind, 'binoculars');
  assert.ok(s.owner.f === 3 && s.owner.x > 128 && s.owner.x < 196, 'she went out on the bridge for it');
  const p = occupy(s, '202', { type: 'birdwatchers', size: 2, state: 'request', want: 'binoculars', wantSince: s.t });
  queueJob(s, { kind: 'room', id: '202' });
  runUntil(s, () => p.state !== 'request', 30);
  assert.equal(p.state, 'resting');
});

test('the Mushroom forager at five hearts: the next room-service order is ready at once', () => {
  const s = tree();
  const p = occupy(s, '101', { type: 'forager', state: 'checkout', hearts: 5, minHearts: 5 });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state === 'leaving', 30);
  assert.equal(s.kitchen.forage, 1);
  queueJob(s, { kind: 'kitchen' });
  runUntil(s, () => !!s.kitchen.cooking, 30);
  assert.equal(s.kitchen.cooking.total, RULES.forageCook);
  assert.equal(s.kitchen.forage, 0);
  // A forager sent home on four hearts leaves nothing.
  const t = tree();
  const q = occupy(t, '101', { type: 'forager', state: 'checkout', hearts: 4, minHearts: 4 });
  queueJob(t, { kind: 'room', id: '101' });
  runUntil(t, () => q.state === 'leaving', 30);
  assert.ok(!t.kitchen.forage);
  assert.ok(GUESTS.birdwatchers.lightSleeper && GUESTS.scouts.noisy && GUESTS.scouts.group === 4);
});

test('Dawn chorus: mostly Birdwatchers', () => {
  assert.equal(campaignPlan('treetop', 5).special, 'dawnChorus');
  let mine = 0, all = 0;
  for (let i = 0; i < 10; i++) {
    const h = createShift(campaignPlan('treetop', 5, undefined, `sp-${i}`)).schedule;
    mine += h.filter((a) => a.type === 'birdwatchers').length;
    all += h.length;
  }
  assert.ok(mine / all > 0.3, `${mine} of ${all}`);
});

test('the bot plays Cedar Hollow: crosses the bridge and serves the canopy post', () => {
  let served = 0, walkouts = 0, birders = 0;
  for (const n of [3, 6, 9]) {
    const s = createShift({ ...campaignPlan('treetop', n), upgrades: undefined });
    for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) {
      botTick(s);
      step(s, DT);
      const o = s.owner;
      assert.ok(!(o.f === 4 && !o.climb && o.x > 128 && o.x < 196), 'never standing in the open air');
      s.events.length = 0;
    }
    assert.equal(s.phase, 'ended', `shift ${n} ends`);
    served += s.stats.served;
    walkouts += s.stats.walkouts;
    birders += s.stats.guests.birdwatchers?.served || 0;
  }
  assert.ok(birders > 0, 'Birdwatchers get their binoculars and leave happy');
  assert.ok(served > walkouts * 3, `${served} served, ${walkouts} walkouts`);
});

// Hotel 10, the Snowglass Ice Hotel: the lift up the middle, a wing either
// side, and an ice slide down each outer wall from the top floor.
const ice = (over = {}) => { const s = createShift({ ...campaignPlan('ice', 3), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };
const overlaps = (a, b) => a.x0 < b.x1 - 1e-9 && b.x0 < a.x1 - 1e-9 && a.y0 < b.y1 - 1e-9 && b.y0 < a.y1 - 1e-9;

test('Snowglass: the lift runs up the middle, one large room to a wing', () => {
  const s = ice();
  const L = s.layout;
  assert.deepEqual(s.rooms.map((r) => r.id), ['101', '102', '201', '202', '301', '302', '401', '402']);
  assert.deepEqual(L.shaft, { x0: 165, x1: 225, cx: 195 });
  assert.equal(L.shaftX, 195);
  for (const r of L.rooms) {
    assert.ok(roomById(s, r.id).large, `${r.id} is large`);
    assert.ok(r.cell.x1 <= 165 + 1e-9 || r.cell.x0 >= 225 - 1e-9, `${r.id} clear of the lift`);
    assert.ok(r.door.x1 - r.door.x0 >= 56, `${r.id} door wide enough`);
  }
  // The lobby: desk, coffee and press over the street door on the left;
  // everything else on the right, nothing overlapping, nothing in the lift.
  const S = L.stations;
  for (const k of ['desk', 'coffee', 'press']) assert.ok(S[k].rect.x0 >= 16 && S[k].rect.x1 <= 165, k);
  const right = ['maintenance' in S ? 'maintenance' : 'tools', 'towel', 'pillow', 'kitchen', 'baskets', 'rack', 'bin'];
  for (const k of right) assert.ok(S[k].rect.x0 >= 225 && S[k].rect.x1 <= 374, k);
  const lobby = ['desk', 'coffee', 'press', ...right];
  for (const a of lobby) for (const b of lobby) if (a < b) assert.ok(!overlaps(S[a].rect, S[b].rect), `${a} and ${b} overlap`);
  for (const k of lobby) assert.ok(S[k].rect.x1 - S[k].rect.x0 >= 28, `${k} wide enough to tap`);
  assert.ok(L.lobbySlots.every((x) => x + 16 < 165), 'the queue stands left of the lift');
  // Bo Berry's bed under the linen closet, clear of the bin and the rack.
  assert.ok(L.boX - 22 >= S.bin.rect.x1 && L.boX + 22 <= S.rack.rect.x0 && L.boX > S.towel.rect.x0 && L.boX < S.towel.rect.x1);
  // The warming hut: two shelves on the top floor, beside the lift.
  const [lo, hi] = HUT.map((k) => L.stations[k]);
  for (const st of [lo, hi]) assert.ok(st.f === 4 && st.rect.x0 >= 121 && st.rect.x1 <= 165);
  assert.ok(hi.rect.y1 <= lo.rect.y0);
  assert.ok(L.rooms.find((r) => r.id === '401').cell.x1 <= 121 + 1e-9);
  assert.deepEqual(unlockedStations('ice', 1), ['desk', 'kitchen', 'baskets', 'coffee', 'maintenance', 'laundry', 'hut']);
  assert.ok(unlockedGuests('ice', 1).includes('aurora') && unlockedGuests('ice', 1).includes('forager'));
  assert.deepEqual(roomIdsOf(HOTELS.ice), s.rooms.map((r) => r.id));
  // Open to players, the last hotel on the coast (Chapter 1's ending
  // follows it, and the River Road starts after it).
  assert.ok(!HOTELS.ice.hidden && chapterKeys(1).at(-1) === 'ice' && ALL_HOTEL_KEYS.indexOf('ice') === 9);
  // Every other hotel keeps its lift on the right.
  assert.deepEqual(tree().layout.shaft, { x0: 314, x1: 374, cx: 344 });
});

test('Snowglass: the ice slides go down from the top floor, never up', () => {
  const s = ice();
  const down = planPath(s.layout, { f: 4, x: 60 }, { f: 0, x: 100 }, 'lift', s.rules);
  assert.ok(down.some((seg) => seg.via === 'slide' && seg.from === 4 && seg.to === 0), JSON.stringify(down));
  const up = planPath(s.layout, { f: 0, x: 100 }, { f: 4, x: 60 }, 'lift', s.rules);
  assert.ok(!up.some((seg) => seg.via === 'slide'), 'no sliding up');
  // From floor 2 it's still the lift down.
  assert.ok(!planPath(s.layout, { f: 2, x: 60 }, { f: 0, x: 100 }, 'lift', s.rules).some((seg) => seg.via));
  // Maggie cleans 401, then slides back down for the luggage rack.
  roomById(s, '401').state = 'dirty';
  queueJob(s, { kind: 'room', id: '401' });
  runUntil(s, () => s.queue.length === 0, 40);
  assert.equal(roomById(s, '401').state, 'free');
  s.rack.push({ partyId: 'x', colour: 'sage', roomId: '402' });
  let slid = false;
  queueJob(s, { kind: 'rack' });
  runUntil(s, () => {
    if (s.owner.climb?.via === 'slide') slid = true;
    return s.owner.f === 0 && !s.owner.path.length;
  }, 30);
  assert.ok(slid, 'down the slide');
});

test('Polar plungers lose hearts twice as fast until their towel comes', () => {
  const s = ice();
  const p = occupy(s, '101', { type: 'plungers', size: 2, state: 'request', want: 'towel', wantSince: s.t });
  const q = occupy(s, '102', { type: 'sledders', size: 1, state: 'request', want: 'cocoa', wantSince: s.t });
  const cold = drainRate(s, p) * p.patience, plain = drainRate(s, q) * q.patience;
  assert.ok(Math.abs(cold / plain - QUIRKS.plungeDrain) < 1e-9, `${cold} vs ${plain}`);
  queueJob(s, { kind: 'linen', item: 'towel' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state !== 'request', 30);
  assert.ok(p.warm);
  assert.ok(Math.abs(drainRate(s, p) * p.patience - plain) < 1e-9, 'warm now');
  assert.ok(GUESTS.aurora.topFloor && GUESTS.sledders.bags === 3);
});

test('Aurora chasers take only a top-floor room', () => {
  const s = ice();
  const p = { id: 'a', type: 'aurora', size: 2 };
  assert.ok(!canRoom(s, p, roomById(s, '101')) && !canRoom(s, p, roomById(s, '302')));
  assert.ok(canRoom(s, p, roomById(s, '401')) && canRoom(s, p, roomById(s, '402')));
});

test('Northern lights: halfway through, every resting party wants a wake-up call', () => {
  assert.equal(campaignPlan('ice', 8).special, 'northernLights');
  const s = ice({ ...campaignPlan('ice', 8) });
  s.schedule = [];
  const a = occupy(s, '101', { type: 'sledders', state: 'resting', timer: 0, rest: 9999 });
  const b = occupy(s, '302', { type: 'plungers', state: 'request', want: 'towel', wantSince: 0, patience: 1e6 });
  const half = s.plan.length * SPECIALS.northernLights.aurora;
  while (s.t < half - 0.5) step(s, DT);
  assert.equal(a.state, 'resting');
  let lights = false;
  for (let i = 0; i < 30; i++) { step(s, DT); if (s.events.some((e) => e.kind === 'aurora')) lights = true; s.events.length = 0; }
  assert.ok(lights);
  assert.equal(a.state, 'request');
  assert.equal(a.want, 'wakeup');
  assert.equal(b.want, 'towel', 'a party already asking keeps its ask');
});

test('Ice festival: a coachload of tour groups', () => {
  assert.equal(campaignPlan('ice', 5).special, 'iceFestival');
  let mine = 0, all = 0;
  for (let i = 0; i < 10; i++) {
    const h = createShift(campaignPlan('ice', 5, undefined, `sp-${i}`)).schedule;
    mine += h.filter((a) => a.type === 'tourGroup').length;
    all += h.length;
  }
  assert.ok(mine / all > 0.3, `${mine} of ${all}`);
});

test('the bot plays the Snowglass: both wings, the slides and the warming hut', () => {
  let served = 0, walkouts = 0, plungers = 0, slid = false;
  for (const n of [3, 6, 9]) {
    const s = createShift({ ...campaignPlan('ice', n), upgrades: undefined });
    for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) {
      botTick(s);
      step(s, DT);
      if (s.owner.climb?.via === 'slide') slid = true;
      s.events.length = 0;
    }
    assert.equal(s.phase, 'ended', `shift ${n} ends`);
    served += s.stats.served;
    walkouts += s.stats.walkouts;
    plungers += s.stats.guests.plungers?.served || 0;
  }
  assert.ok(plungers > 0, 'Polar plungers get their towels');
  assert.ok(slid, 'the bot takes a slide down');
  assert.ok(served > walkouts * 3, `${served} served, ${walkouts} walkouts`);
});

// Chapter 2, the River Road (opened December 2026).
const CH2 = ['riverboat', 'grain', 'springs', 'roundhouse', 'railway'];
const river = (key, n = 3, over = {}) => { const s = createShift({ ...campaignPlan(key, n), upgrades: undefined, ...over }); s.schedule = []; s.stats.arrivals = 0; return s; };

test('Chapter 2: five River Road hotels after the Snowglass, open to players', () => {
  assert.deepEqual(ALL_HOTEL_KEYS.slice(10), CH2);
  for (const k of CH2) {
    const h = HOTELS[k];
    assert.ok(!h.hidden && h.chapter === 2 && h.shifts === 10, k);
    assert.ok(HOTEL_KEYS.includes(k), `${k} is on the road`);
    assert.ok(HONOURS[k] && KEEPSAKES[HONOURS[k].keepsake]?.hotel === k, `${k} has a guest of honour and keepsake`);
    // Each hotel's own station holds two items, both on an upper floor.
    const st = Object.keys(UPSTAIRS_ITEMS).find((x) => h.stations[x]);
    const s = river(k);
    for (const item of UPSTAIRS_ITEMS[st]) assert.ok(s.layout.stations[item].f > 0, `${k} ${item}`);
    // The lobby stays clear of Bo's bed, and the chute or tube clears the bin and toolbox.
    const L = s.layout;
    for (const key of ['chute', 'tube']) {
      const S = L.stations[key];
      if (!S) continue;
      for (const other of ['bin', 'tools', 'towel', 'pillow', 'rack']) assert.ok(!overlaps(S.rect, L.stations[other].rect), `${k}: the ${key} clears the ${other}`);
    }
  }
});

test('Marigold Belle: the supply chute brings the most wanted locker item down to the lobby', () => {
  const s = river('riverboat', 2);
  assert.ok(s.chute && !s.tube);
  occupy(s, '101', { state: 'request', want: 'rod', wantSince: s.t });
  occupy(s, '201', { state: 'request', want: 'lifejacket', wantSince: s.t, hearts: 2 });
  occupy(s, '202', { state: 'request', want: 'lifejacket', wantSince: s.t });
  assert.equal(chuteItem(s), 'lifejacket');
  queueJob(s, { kind: 'chute' });
  runUntil(s, () => s.queue.length === 0 && !s.owner.action, 30);
  assert.equal(s.owner.f, 0, 'Maggie never left the lobby');
  assert.deepEqual(s.owner.carry.map((i) => i.kind), ['lifejacket']);
  // A jammed chute needs a tap to clear first.
  s.chute.jammed = true;
  queueJob(s, { kind: 'chute' });
  runUntil(s, () => s.queue.length === 0 && !s.owner.action, 30);
  assert.ok(!s.chute.jammed);
});

test('the bot sends for a locker item down the chute when it is in the lobby', () => {
  const s = river('riverboat', 2);
  occupy(s, '401', { state: 'request', want: 'lifejacket', wantSince: s.t, patience: 99 });
  let chuted = false, up = false;
  for (let i = 0; i < 30 / DT && !chuted; i++) {
    botTick(s);
    step(s, DT);
    if (s.owner.f > 0) up = true;
    if (s.events.some((e) => e.kind === 'chute')) chuted = true;
    s.events.length = 0;
  }
  assert.ok(chuted && !up, 'down the chute, not up to the deck locker');
});

test('Prairie Rose: the grain spout drops Maggie from the top floor to the far side of the lobby', () => {
  const s = river('grain');
  const down = planPath(s.layout, { f: 4, x: 260 }, { f: 0, x: 40 }, 'lift', s.rules);
  const ride = down.find((seg) => seg.via === 'spout');
  assert.ok(ride && ride.from === 4 && ride.to === 0, JSON.stringify(down));
  assert.ok(!planPath(s.layout, { f: 0, x: 40 }, { f: 4, x: 260 }, 'lift', s.rules).some((seg) => seg.via === 'spout'), 'no climbing the spout');
  // Walk her along that route from room 401 to the front desk.
  Object.assign(s.owner, { f: 4, x: 254, path: planPath(s.layout, { f: 4, x: 254 }, { f: 0, x: 38 }, 'lift', s.rules) });
  let spout = false, landed = null;
  runUntil(s, () => {
    if (s.owner.climb?.via === 'spout') spout = true;
    else if (spout && landed == null) landed = s.owner.x;
    return s.owner.f === 0 && !s.owner.path.length;
  }, 30);
  assert.ok(spout, 'down the spout');
  assert.ok(Math.abs(landed - HOTELS.grain.links[0].x1) < 3, `out at the foot of the spout (${landed})`);
});

test('Kettle Creek: the zip line runs from the top terrace down to the bathhouse floor', () => {
  const s = river('springs');
  const path = planPath(s.layout, { f: 4, x: 260 }, { f: 2, x: 30 }, 'lift', s.rules);
  assert.ok(path.some((seg) => seg.via === 'zip' && seg.from === 4 && seg.to === 2), JSON.stringify(path));
  assert.ok(!planPath(s.layout, { f: 2, x: 30 }, { f: 4, x: 260 }, 'lift', s.rules).some((seg) => seg.via === 'zip'));
});

test('every room in every hotel can be walked to, by Maggie and by guests', () => {
  // Where a path really ends, following each leg.
  const endOf = (from, path) => path.reduce((at, seg) => ({
    f: seg.k === 'walk' ? at.f : seg.to,
    x: seg.k === 'walk' ? seg.x : seg.x1 ?? at.x,
  }), from);
  for (const k of ALL_HOTEL_KEYS) {
    const { layout: L, rules } = river(k, 10);
    const spots = [{ id: 'the front door', f: 0, x: L.entranceX }, ...L.rooms];
    for (const a of spots) for (const b of spots) for (const how of ['lift', 'climb']) {
      if (a === b) continue;
      const end = endOf(a, planPath(L, a, b, how, rules));
      assert.ok(end.f === b.f && Math.abs(end.x - b.x) < 0.1, `${k}: ${a.id} to ${b.id} by ${how} ends at floor ${end.f}, x ${end.x}`);
    }
  }
});

test('the Bellwether: Maggie reaches 301, and a new job halfway across the zip line still works', () => {
  const s = river('railway');
  const at = (id) => { const r = roomById(s, id); return s.owner.f === r.f && Math.abs(s.owner.x - r.x) < 3; };
  roomById(s, '301').state = 'dirty';
  queueJob(s, { kind: 'room', id: '301' });
  runUntil(s, () => s.queue.length === 0, 40);
  assert.ok(at('301') && roomById(s, '301').state === 'free');
  // Off along the zip line to 302; while she hangs on it, 302 is called off
  // and 301 wants her back.
  for (const id of ['302', '301']) roomById(s, id).state = 'dirty';
  queueJob(s, { kind: 'room', id: '302' });
  runUntil(s, () => s.owner.climb?.via === 'zip', 10);
  cancelJob(s, 0);
  queueJob(s, { kind: 'room', id: '301' });
  const [g0, g1] = s.layout.gaps[3][0];
  runUntil(s, () => {
    const o = s.owner;
    assert.ok(o.f !== 3 || o.climb || o.x <= g0 || o.x >= g1, `she walks on air at x ${o.x}`);
    return s.queue.length === 0;
  }, 40);
  assert.ok(at('301') && roomById(s, '301').state === 'free', `at floor ${s.owner.f}, x ${s.owner.x}`);
});

test('Turntable: the mail tube sends a carried item up to the guest who wants it', () => {
  const s = river('roundhouse', 2);
  assert.ok(s.tube && !s.chute);
  const p = occupy(s, '301', { state: 'request', want: 'towel', wantSince: s.t });
  assert.equal(tubeSend(s), null, 'nothing to send yet');
  s.owner.carry.push({ id: 'tw', kind: 'towel' });
  assert.deepEqual(tubeSend(s), { itemId: 'tw', partyId: p.id });
  queueJob(s, { kind: 'tube' });
  runUntil(s, () => s.queue.length === 0 && !s.owner.action, 10);
  assert.equal(s.owner.carry.length, 0);
  assert.ok(s.tube.flight);
  runUntil(s, () => !s.tube.flight, 10);
  assert.equal(p.state, 'resting', 'served on arrival');
  assert.equal(s.owner.f, 0, 'without leaving the lobby');
  // Bags never go up the tube.
  s.owner.carry.push({ id: 'b', kind: 'bag', partyId: p.id });
  occupy(s, '302', { state: 'request', want: 'bag', wantSince: s.t });
  assert.equal(tubeSend(s), null);
});

test('rival shifts: 3, 6 and 9 in each Chapter 2 hotel, never in Chapter 1', () => {
  for (const k of CH2) for (let n = 1; n <= 10; n++) assert.equal(!!campaignPlan(k, n).rival, RIVAL.shifts.includes(n), `${k} ${n}`);
  for (const k of chapterKeys(1)) for (let n = 1; n <= HOTELS[k].shifts; n++) assert.ok(!campaignPlan(k, n).rival, `${k} ${n}`);
  assert.equal(campaignPlan('railway', 9).special, 'cupFinal');
  assert.ok(campaignPlan('railway', 10).honour && !campaignPlan('railway', 10).rival);
});

test('the rival: her line sits between the goal and expert, and climbs steadily', () => {
  const s = river('riverboat', 3);
  s.best = 2000; s.goal = 1000; s.expert = 2400;
  step(s, DT);
  assert.equal(s.rival.target, Math.round(1000 + RIVAL.share * (2000 * RIVAL.mark - 1000)));
  s.t = s.plan.length * RIVAL.finish / 2;
  step(s, DT);
  assert.ok(Math.abs(s.rival.score - s.rival.target / 2) < 5, `${s.rival.score}`);
  assert.equal(rivalFinal(s), s.rival.target);
  // In the Cup Final her line is the goal itself.
  const c = river('railway', 9);
  c.goal = 1000; c.expert = 2000;
  step(c, DT);
  assert.equal(c.rival.target, 1000);
});

test("the rival's coach takes a one-heart party that waits too long", () => {
  const s = river('riverboat', 3);
  s.goal = 1000; s.expert = 2000;
  const p = guest(s, { hearts: 1, patience: 999 });
  const t = runUntil(s, () => s.rival.poached > 0, 10);
  assert.ok(t >= RIVAL.coachWait - 0.1 && t < RIVAL.coachWait + 1, `${t}`);
  assert.equal(p.state, 'leaving');
  assert.equal(rivalFinal(s), s.rival.target + RIVAL.poach);
  // A happier party is left alone.
  const q = guest(s, { hearts: 3, patience: 999 });
  runUntil(s, () => false, RIVAL.coachWait + 1);
  assert.equal(q.state, 'lobby');
});

test("the rival's tricks: the truck blocks the door, cold taps need the toolbox", () => {
  const s = river('grain', 3);
  s.goal = 1000; s.expert = 2000;
  s.rival.tricks = [{ at: 0, kind: 'truck' }];
  step(s, DT);
  assert.ok(s.rival.doorUntil > s.t + RIVAL.truck - 1);
  const k = river('springs', 3);
  k.goal = 1000;
  occupy(k, '101');
  occupy(k, '201', { state: 'request', want: 'towel', wantSince: 0 });
  k.rival.tricks = [{ at: 0, kind: 'cold' }];
  step(k, DT);
  assert.equal(roomById(k, '101').broken, 'heat');
  assert.equal(roomById(k, '201').broken, 'heat');
  // The Bellwether runs every trick, one at a time.
  const b = river('railway', 3);
  assert.deepEqual(b.rival.tricks.map((x) => x.kind), ['truck', 'cold', 'jam']);
});

test('the bot plays every River Road hotel, shortcuts and rival included', () => {
  for (const k of CH2) {
    let served = 0, walkouts = 0, rides = 0, tubes = 0, chutes = 0;
    for (const n of [3, 9]) {
      const s = startShift({ ...campaignPlan(k, n), upgrades: undefined });
      for (let i = 0; i < 900 / DT && s.phase === 'running'; i++) {
        botTick(s);
        step(s, DT);
        for (const e of s.events) {
          if (e.kind === 'slide' && ['spout', 'zip'].includes(e.via)) rides++;
          if (e.kind === 'tube') tubes++;
          if (e.kind === 'chute') chutes++;
        }
        s.events.length = 0;
      }
      assert.equal(s.phase, 'ended', `${k} ${n} ends`);
      assert.ok(s.rival && s.rival.target > 0, `${k} ${n} has a rival`);
      served += s.stats.served;
      walkouts += s.stats.walkouts;
    }
    assert.ok(served > walkouts * 2, `${k}: ${served} served, ${walkouts} walkouts`);
    if (k === 'roundhouse') assert.ok(tubes > 0, 'the bot uses the tube');
    if (k === 'grain') assert.ok(rides > 0, 'the bot takes the spout down');
  }
});

test('guest scripts: a guest type asks for the same things in the same order on every stay', () => {
  const all = requestKinds(['desk', 'kitchen', 'coffee', 'maintenance', 'laundry', 'shack', 'cooler', 'cupboard', 'canopy', 'hut', 'locker', 'piesafe', 'bathhouse', 'signalbox', 'porter']);
  for (const type of GUEST_KEYS) {
    // A repair comes as a breakdown, not a bubble (tested on its own).
    const steps = scriptSteps(type).filter((st) => st.item !== 'repair');
    const full = steps.map((st) => st.item);
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const a = makeArrival(makeRng(`script-${type}-${i}`), type, 0, { kinds: all });
      seen.add(a.requests.join(' '));
      // The asks are the script in order, with only "maybe" steps left out.
      let j = 0;
      for (const st of steps) {
        if (a.requests[j] === st.item) j++;
        else assert.ok(st.maybe != null, `${type} skipped a step that is not a maybe: ${a.requests}`);
      }
      assert.equal(j, a.requests.length, `${type} asked for something off script: ${a.requests}`);
    }
    // Maybe steps come and go; everything else is always there.
    const maybes = steps.filter((st) => st.maybe != null).length;
    assert.equal(seen.size, 2 ** maybes, `${type}: ${[...seen].join(' / ')}`);
    assert.ok(seen.has(full.join(' ')));
  }
  // The Critic asks exactly what a Tourist who asked twice would.
  assert.deepEqual(scriptSteps('critic').map((st) => st.item), scriptSteps('tourist').map((st) => st.item));
  // Fallbacks: a pillow before the front desk opens, towels where there is no kitchen.
  const rng = makeRng('fallback');
  assert.deepEqual(scriptFor('business', requestKinds([]), rng), ['pillow']);
  assert.deepEqual(scriptFor('business', requestKinds(['desk']), rng), ['wakeup']);
  assert.deepEqual(scriptFor('family', requestKinds(['desk']), { next: () => 0.9 }), ['towel', 'towel']);
  assert.deepEqual(scriptFor('honeymooners', requestKinds(['desk']), rng), ['pillow', 'late']);
  // The Wedding party adds a meal to the end of every party's script.
  assert.deepEqual(scriptFor('honeymooners', all, rng, true), ['meal', 'late', 'meal']);
  assert.deepEqual(scriptFor('tourGroup', all, rng, true), ['towel', 'meal']);
  // In a real shift, every arrival of a type follows its script.
  const s = createShift(campaignPlan('grand', 10));
  for (const a of s.schedule) {
    if (a.honour) continue; // the guest of honour keeps a script of their own
    const full = scriptSteps(a.type).map((st) => st.item);
    assert.ok(a.requests.every((k) => full.includes(k)), `${a.type}: ${a.requests}`);
  }
});

test('the brief card previews who is checking in, from the schedule, and never shows a Critic', () => {
  const plans = [];
  for (const h of HOTEL_KEYS) for (let n = 1; n <= HOTELS[h].shifts; n++) plans.push(campaignPlan(h, n, undefined));
  plans.push(dailyPlan(new Date('2026-12-20T12:00:00')), holidayPlan());
  for (const plan of plans) {
    const s = createShift(plan);
    const all = guestPreview(s);
    // A guest of honour (every shift 10) comes first, on their own.
    const honour = s.schedule.find((a) => a.honour);
    assert.equal(!!all[0]?.honour, !!honour, `${plan.hotel} ${plan.shiftNo}`);
    assert.equal(plan.shiftNo === 10, !!honour);
    const list = all.filter((g) => !g.honour);
    // Every arrival is counted once, under the type it looks like.
    const want = {};
    for (const a of s.schedule) { if (a.honour) continue; const t = GUESTS[a.type].looksLike || a.type; want[t] = (want[t] || 0) + 1; }
    assert.deepEqual(Object.fromEntries(list.map((g) => [g.type, g.count])), want, `${plan.hotel} ${plan.shiftNo}`);
    assert.ok(!list.some((g) => g.type === 'critic'), 'a Critic is never shown');
    for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].count >= list[i].count, 'most common first');
  }
  // Critic in town has a Critic for sure, and the preview still shows a Tourist.
  const larch7 = createShift(campaignPlan('larch', 7, undefined));
  assert.ok(larch7.schedule.some((a) => a.type === 'critic'));
  assert.ok(guestPreview(larch7).some((g) => g.type === 'tourist'));
  // Endless shows who can turn up, without counts.
  const e = guestPreview(createShift(endlessPlan('grand', undefined, 'e')));
  assert.ok(e.length > 5 && e.every((g) => g.count === null) && !e.some((g) => g.type === 'critic'));
  // Every type that can be shown has a quirk line for the sheet.
  for (const g of GUEST_BOOK) assert.ok(g.quirk && g.quirk.length > 10, g.type);
});

test('room size: in Hotels 3 to 5 a party of three or more needs a large room', () => {
  // Hotels 1 and 2, the Daily and Holiday Shifts have no size rule.
  for (const plan of [campaignPlan('starlite', 5), campaignPlan('marlow', 5), dailyPlan(), holidayPlan()]) {
    const s = createShift(plan);
    assert.ok(!s.sizeRule && !s.rooms.some((r) => r.large), plan.hotel);
  }
  for (const h of ['stillwater', 'larch', 'grand']) {
    const s = createShift(campaignPlan(h, 1, undefined));
    assert.ok(s.sizeRule);
    // At least two large rooms open from the first shift.
    assert.ok(s.rooms.filter((r) => r.large && r.state === 'free').length >= 2, h);
    // Large tiles are wider; every door keeps a 44 px target.
    for (const lr of s.layout.rooms) {
      assert.ok(lr.door.x1 - lr.door.x0 >= 44, `${h} ${lr.id}`);
      const row = s.layout.rooms.filter((x) => x.f === lr.f);
      const small = row.find((x) => !x.large);
      if (lr.large && small) assert.ok(lr.cell.x1 - lr.cell.x0 > small.cell.x1 - small.cell.x0);
    }
  }
  // A family can't take a small room (the door says so), but can take a large one.
  const s = createShift({ seed: 'size', hotel: 'stillwater', roomsPerFloor: [3, 3, 3] });
  s.schedule = [];
  const fam = guest(s, { type: 'family', size: 4, bags: 2, patience: 10 });
  assert.equal(roomById(s, '102').large, false);
  assert.equal(assignParty(s, fam.id, '102'), false);
  assert.ok(s.events.some((e) => e.kind === 'tooSmall' && e.roomId === '102'));
  assert.equal(s.score, 0, 'no penalty');
  const duo = guest(s, { type: 'honeymooners', size: 2, slot: 1 });
  assert.ok(assignParty(s, duo.id, '201'), 'a party of two may take a large room');
  assert.ok(assignParty(s, fam.id, '101'));
  // Undo puts the room back.
  assert.ok(undoLast(s));
  assert.equal(roomById(s, '101').state, 'free');
  assert.equal(fam.roomId, null);
  // Bots never room a big party in a small room, across Hotels 3 to 5.
  for (const h of ['stillwater', 'larch', 'grand']) {
   let roomed = 0;
   for (const n of [3, 6, 10]) {
    const sh = createShift(campaignPlan(h, n, undefined));
    while (sh.phase === 'running' && sh.t < 600) {
      botTick(sh);
      step(sh, 1 / 30);
      for (const p of sh.parties) if (p.roomId && p.size >= RULES.bigParty && !p.counted) {
        p.counted = true;
        roomed++;
        assert.ok(roomById(sh, p.roomId).large, `${h} ${n}: party of ${p.size} in ${p.roomId}`);
      }
      sh.events.length = 0;
    }
   }
   assert.ok(roomed > 0, `${h} roomed a big party`);
  }
  // The test hotel has a large room on each floor.
  assert.equal(createShift({ mode: 'test', roomsPerFloor: [2, 2, 2], large: ['101', '201', '301'] }).rooms.filter((r) => r.large).length, 3);
});

test('the Anglers: always three, first at Stillwater shift 3', () => {
  assert.deepEqual(GUESTS.anglers.size, [3, 3]);
  assert.ok(!unlockedGuests('stillwater', 2).includes('anglers'));
  assert.ok(unlockedGuests('stillwater', 3).includes('anglers'));
  assert.deepEqual(scriptSteps('anglers').map((st) => st.item), ['wakeup', 'meal']);
  // About one arrival in five is a big party in Hotels 3 to 5.
  for (const h of ['stillwater', 'larch', 'grand']) {
    let big = 0, all = 0;
    for (let n = 1; n <= 10; n++) for (let k = 0; k < 4; k++) {
      const sc = createShift(campaignPlan(h, n, undefined, `${h}-${n}-bp${k}`)).schedule;
      big += sc.filter((a) => a.size >= RULES.bigParty).length;
      all += sc.length;
    }
    assert.ok(big / all > 0.14 && big / all < 0.27, `${h}: ${Math.round((100 * big) / all)}% big parties`);
  }
  // The first big party in a hotel with large rooms gets a coach card, once.
  const s = createShift({ seed: 'c', hotel: 'grand', roomsPerFloor: [3, 3, 3, 3] });
  s.schedule = [];
  assert.equal(nextCoach(s, {}), null);
  guest(s, { type: 'anglers', size: 3 });
  assert.equal(nextCoach(s, {}).id, 'big-party');
  assert.equal(nextCoach(s, { 'coach-big-party': true }), null);
  assert.equal(tidySave({ ...freshSave(), seen: { 'coach-big-party': true } }).seen['coach-big-party'], true);
  // The brief card marks big parties only where there are large rooms.
  const g = guestPreview(createShift(campaignPlan('stillwater', 9, undefined)));
  assert.ok(g.filter((x) => x.big).every((x) => ['family', 'anglers'].includes(x.type)));
  assert.ok(!guestPreview(createShift(campaignPlan('marlow', 9, undefined))).some((x) => x.big));
});

test('welcome baskets: shelf, cart, door, and $40 at the next rooming', () => {
  // From Marlow shift 3 on; never at the Starlite, Daily or Holiday Shift.
  assert.ok(!createShift(campaignPlan('marlow', 2)).baskets);
  assert.ok(createShift(campaignPlan('marlow', 3)).baskets);
  assert.ok(!createShift(dailyPlan()).baskets && !createShift(holidayPlan()).baskets);
  const s = createShift({ seed: 'bk', stations: ['baskets'], roomsPerFloor: [2, 2] });
  s.schedule = [];
  assert.equal(s.baskets.stock, RULES.basketShelf);
  // A tap on a clean, free room is turned away until a basket is coming.
  assert.equal(queueJob(s, { kind: 'room', id: '101' }), false);
  assert.ok(queueJob(s, { kind: 'baskets' }));
  assert.ok(queueJob(s, { kind: 'room', id: '101' }), 'with a basket on its way, the room takes the tap');
  assert.equal(queueJob(s, { kind: 'room', id: '102' }), false, 'one basket, one room');
  runUntil(s, () => s.queue.length === 0);
  assert.ok(roomById(s, '101').basket);
  assert.equal(s.baskets.stock, RULES.basketShelf - 1);
  assert.equal(s.score, 0, 'placing pays nothing yet');
  assert.deepEqual(s.chain, { kind: null, n: 0 }, 'and neither builds nor breaks a chain');
  // The shelf restocks one every 30 seconds.
  run(s, RULES.basketRestock + 0.1);
  assert.equal(s.baskets.stock, RULES.basketShelf);
  // One basket per room: a second tap on that room is turned away.
  queueJob(s, { kind: 'baskets' });
  assert.equal(queueJob(s, { kind: 'room', id: '101' }), false);
  s.queue.length = 0;
  // Rooming a party there pays the basket, once; undo takes it back.
  const p = guest(s, { type: 'tourist' });
  assert.ok(assignParty(s, p.id, '101'));
  assert.equal(s.score, POINTS.room + POINTS.basket);
  assert.equal(roomById(s, '101').basket, false);
  assert.equal(s.stats.baskets, 1);
  assert.ok(undoLast(s));
  assert.equal(s.score, 0);
  assert.ok(roomById(s, '101').basket, 'the basket is back by the door');
  assert.equal(s.stats.baskets, 0);
  // The bin takes an unwanted basket.
  s.owner.carry.push({ id: 77, kind: 'basket' });
  queueJob(s, { kind: 'bin', itemId: 77 });
  runUntil(s, () => s.queue.length === 0);
  assert.ok(!s.owner.carry.some((i) => i.kind === 'basket'));
  // The bot sets baskets out only when there is nothing else to do.
  const b = createShift({ ...campaignPlan('stillwater', 4, undefined), stars: false });
  let placed = 0;
  while (b.phase === 'running' && b.t < 600) {
    botTick(b);
    step(b, 1 / 30);
    for (const e of b.events) if (e.kind === 'basketLeft') placed++;
    b.events.length = 0;
  }
  assert.ok(placed > 0 && b.stats.baskets > 0, `bot placed ${placed}, paid ${b.stats.baskets}`);
});

test('laundry: collect at the door, press, take off the rail, bring it back', () => {
  // From Grand shift 2 on, with its own press on the lobby wall.
  assert.ok(!createShift(campaignPlan('grand', 1)).laundry);
  assert.ok(createShift(campaignPlan('grand', 2)).laundry);
  assert.ok(createShift(campaignPlan('grand', 1)).layout.stations.press, 'the Grand keeps the same lobby on shift 1');
  assert.ok(!createShift(campaignPlan('larch', 5)).layout.stations.press);
  const s = createShift({ seed: 'ld', stations: ['laundry'], roomsPerFloor: [2, 2], hotel: 'grand', upgrades: undefined });
  s.schedule = [];
  s.stats.arrivals = 0;
  const p = occupy(s, '101', { type: 'galaCouple', patience: 9, state: 'request', want: 'pressing', wantSince: 0, hearts: 4 });
  // 1. Collect it: +$20, a cart slot in their colour, fast service judged here.
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state !== 'request');
  assert.equal(p.state, 'laundry');
  assert.equal(p.garment, 'out');
  const g = s.owner.carry.find((i) => i.kind === 'garment');
  assert.ok(g && g.partyId === p.id && g.colour === p.colour);
  assert.equal(s.breakdown.service, POINTS.garment);
  assert.equal(s.stats.fastServes, 1);
  assert.deepEqual(s.chain, { kind: 'request', n: 1 }, 'the collection counts as a request for chains');
  // The bin refuses it.
  assert.equal(queueJob(s, { kind: 'bin', itemId: g.id }), false);
  queueJob(s, { kind: 'bin' });
  runUntil(s, () => s.queue.length === 0);
  assert.ok(s.owner.carry.includes(g), 'a plain bin tap leaves the garment too');
  // Hearts don't drain while it is out.
  const h = p.hearts;
  run(s, 3);
  assert.equal(p.hearts, h);
  // 2. Into the press: 8 s, one at a time.
  queueJob(s, { kind: 'press' });
  runUntil(s, () => !!s.laundry.pressing);
  assert.equal(s.laundry.pressing.total, RULES.pressTime);
  assert.ok(!s.owner.carry.includes(g));
  run(s, RULES.pressTime - 1);
  assert.equal(p.hearts, h, 'no drain while pressing');
  run(s, 1.5);
  // Pressed: it waits on the rail, and the guests wait for it again.
  assert.equal(s.laundry.rail.length, 1);
  assert.equal(p.state, 'request');
  assert.equal(p.garment, 'ready');
  assert.equal(s.stats.pressed, 1);
  run(s, 1);
  assert.ok(p.hearts < h, 'drains again once pressed');
  // A garment at the wrong door is turned away.
  const other = occupy(s, '102', { state: 'request', want: 'towel', wantSince: s.t });
  // 3. Off the rail, then back to the door: +$40 as a request, no second fast bonus.
  queueJob(s, { kind: 'press' });
  runUntil(s, () => s.owner.carry.some((i) => i.kind === 'garment'));
  assert.equal(s.laundry.rail.length, 0);
  queueJob(s, { kind: 'room', id: '102' });
  runUntil(s, () => s.queue.length === 0);
  assert.ok(s.owner.carry.some((i) => i.kind === 'garment'), 'the wrong door turns it away');
  assert.equal(other.state, 'request');
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state !== 'request');
  assert.equal(p.state, 'resting');
  assert.equal(p.garment, null);
  assert.ok(!s.owner.carry.some((i) => i.kind === 'garment'));
  assert.equal(s.breakdown.service, POINTS.garment + POINTS.request + POINTS.chainStep);
  assert.equal(s.stats.fastServes, 1);
  assert.deepEqual(s.chain, { kind: 'request', n: 2 }, 'the return extends the chain');
});

test('laundry: a walkout takes the garment from the cart, the press or the rail', () => {
  const mk = () => {
    const s = createShift({ seed: 'lw', stations: ['laundry', 'maintenance'], roomsPerFloor: [2, 2], hotel: 'grand' });
    s.schedule = [];
    s.stats.arrivals = 0;
    return s;
  };
  // Mid-press: a breakdown still drains them, and they walk out.
  const s = mk();
  const p = occupy(s, '101', { type: 'galaCouple', state: 'request', want: 'pressing', wantSince: 0, hearts: 0.3 });
  queueJob(s, { kind: 'room', id: '101' });
  queueJob(s, { kind: 'press' });
  runUntil(s, () => !!s.laundry.pressing);
  roomById(s, '101').broken = 'tap';
  runUntil(s, () => p.state === 'leaving' || p.state === 'gone', 20);
  assert.equal(s.stats.walkouts, 1);
  assert.equal(s.laundry.pressing, null, 'the press is empty again');
  // On the rail, and on the cart.
  const t = mk();
  const a = occupy(t, '101', { state: 'laundry', want: 'pressing', garment: 'ready', hearts: 0.05 });
  const b = occupy(t, '102', { state: 'laundry', want: 'pressing', garment: 'out', hearts: 0.05 });
  t.laundry.rail.push({ id: 1, kind: 'garment', partyId: a.id, colour: 'plum' });
  t.owner.carry.push({ id: 2, kind: 'garment', partyId: b.id, colour: 'sage' });
  a.state = 'request';
  roomById(t, '102').broken = 'tv';
  run(t, 3);
  assert.equal(t.stats.walkouts, 2);
  assert.equal(t.laundry.rail.length, 0);
  assert.equal(t.owner.carry.length, 0, 'never left on the cart as junk');
});

test('laundry: Maggie stops waiting at the press when the garment leaves with its guest', () => {
  const s = createShift({ seed: 'lp', stations: ['laundry'], roomsPerFloor: [2, 2], hotel: 'grand', upgrades: undefined });
  s.schedule = [];
  s.stats.arrivals = 0;
  const p = occupy(s, '101', { type: 'galaCouple', patience: 9, state: 'request', want: 'pressing', wantSince: 0, hearts: 4 });
  queueJob(s, { kind: 'room', id: '101' });
  queueJob(s, { kind: 'press' });
  queueJob(s, { kind: 'press' });
  runUntil(s, () => s.owner.action?.kind === 'waitPress');
  roomById(s, '201').state = 'dirty';
  queueJob(s, { kind: 'room', id: '201' });
  Object.assign(p, { state: 'request', want: 'towel', wantSince: s.t, hearts: 0.001 }); // out of patience
  runUntil(s, () => s.stats.walkouts === 1, 5);
  runUntil(s, () => s.queue.length === 0, 30);
  assert.equal(roomById(s, '201').state, 'free', 'she goes on to her next job');
});

test('laundry: the press waits for a garment, the rail holds two, and the press upgrade and backlog change the time', () => {
  const s = createShift({ seed: 'lr', stations: ['laundry'], roomsPerFloor: [2, 2], hotel: 'grand' });
  s.schedule = [];
  // The rail is full: a finished garment stays in the press until there is room.
  s.laundry.rail.push({ id: 1, kind: 'garment', partyId: 1, colour: 'plum' }, { id: 2, kind: 'garment', partyId: 2, colour: 'sage' });
  s.laundry.pressing = { t: 0, total: 1, garment: { id: 3, kind: 'garment', partyId: 3, colour: 'blue' } };
  run(s, 1.5);
  assert.equal(s.laundry.rail.length, RULES.railMax);
  assert.ok(s.laundry.pressing, 'still in the press');
  queueJob(s, { kind: 'press' });
  runUntil(s, () => s.queue.length === 0);
  run(s, 0.1);
  assert.equal(s.laundry.pressing, null, 'taking one off the rail makes room');
  assert.equal(s.laundry.rail.length, 2);
  // A tap on the press while one presses waits for it, like the kitchen pass.
  const w = createShift({ seed: 'lr2', stations: ['laundry'], roomsPerFloor: [2, 2], hotel: 'grand' });
  w.schedule = [];
  w.laundry.pressing = { t: 0, total: 2, garment: { id: 9, kind: 'garment', partyId: 9, colour: 'blue' } };
  queueJob(w, { kind: 'press' });
  runUntil(w, () => w.owner.carry.length > 0, 10);
  assert.equal(w.owner.carry[0].id, 9);
  // Press upgrade: 2 s off per tier, $700 then $1,400, Grand only.
  assert.ok(forSale('press', 'grand') && !forSale('press', 'larch'));
  let u = emptyUpgrades();
  assert.equal(nextPrice(u, 'press', null, 'grand'), 700);
  u = buy(5000, u, 'press', null, 'grand').upgrades;
  assert.equal(nextPrice(u, 'press', null, 'grand'), 1400);
  assert.equal(effects(u, 'grand').pressTime, RULES.pressTime - 2);
  u = buy(5000, u, 'press', null, 'grand').upgrades;
  assert.equal(effects(u, 'grand').pressTime, RULES.pressTime - 4);
  assert.equal(tidySave({ ...freshSave(), hotels: { grand: { upgrades: { ...u } } } }).hotels.grand.upgrades.press, 2);
  // Laundry backlog (Grand 5) doubles pressing as well as cleaning.
  const back = createShift({ ...campaignPlan('grand', 5), upgrades: undefined });
  assert.equal(back.rules.pressTime, RULES.pressTime * 2);
  assert.equal(back.rules.cleanTime, RULES.cleanTime * 2);
});

test('the Grand: Gala couples from shift 2, the Novelist from 3, Gala night on 8', () => {
  assert.ok(!unlockedGuests('grand', 1).includes('galaCouple'));
  assert.ok(unlockedGuests('grand', 2).includes('galaCouple') && !unlockedGuests('grand', 2).includes('novelist'));
  assert.ok(unlockedGuests('grand', 3).includes('novelist'));
  assert.ok(unlockedGuests('larch', 3).includes('stickler') && !unlockedGuests('larch', 2).includes('stickler'));
  assert.equal(HOTELS.grand.specials[8], 'galaNight');
  const plan = campaignPlan('grand', 8);
  assert.ok(plan.weights.galaCouple > plan.weights.vip);
  let gala = 0, all = 0;
  for (let i = 0; i < 20; i++) {
    const types = createShift(campaignPlan('grand', 8, undefined, `gala-${i}`)).schedule.map((a) => a.type);
    gala += types.filter((t) => t === 'galaCouple' || t === 'vip').length;
    all += types.length;
  }
  assert.ok(gala / all > 0.3, `gala night: ${gala} of ${all}`);
  // Every Gala couple stay asks for pressing, then room service.
  for (const a of createShift(campaignPlan('grand', 6)).schedule.filter((a) => a.type === 'galaCouple')) assert.deepEqual(a.requests, ['pressing', 'meal']);
});

test('the Novelist: a long stay, and coffee carried to the door', () => {
  const kinds = requestKinds(['desk', 'kitchen', 'coffee', 'maintenance', 'laundry']);
  const a = makeArrival(makeRng('nov'), 'novelist', 0, { kinds });
  assert.deepEqual(a.requests, ['coffee', 'coffee', 'late']);
  assert.ok(a.stay >= 26 && a.stay <= 34);
  const s = station();
  const p = occupy(s, '101', { type: 'novelist', state: 'request', want: 'coffee', wantSince: 0 });
  queueJob(s, { kind: 'coffee' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => p.state !== 'request');
  assert.equal(p.state, 'resting');
  assert.equal(s.breakdown.service, POINTS.request);
  // A cup on the cart is still wanted while a door is asking for one.
  const q = occupy(s, '102', { type: 'novelist', state: 'resting', requestsLeft: ['coffee'] });
  s.owner.carry.push({ id: 5, kind: 'coffee' });
  queueJob(s, { kind: 'bin' });
  s.owner.carry.push({ id: 6, kind: 'towel' });
  runUntil(s, () => s.queue.length === 0);
  assert.ok(s.owner.carry.some((i) => i.id === 5), 'the bin takes the unwanted towel, not the coffee');
  assert.ok(q);
});

test('the Stickler: something always breaks early in the stay, and never at random', () => {
  const kinds = requestKinds(['desk', 'kitchen', 'coffee', 'maintenance']);
  for (let i = 0; i < 100; i++) {
    const a = makeArrival(makeRng(`st-${i}`), 'stickler', 0, { kinds, breakdowns: true });
    assert.deepEqual(a.requests, ['pillow']);
    assert.ok(a.breakdown && a.breakdown.at <= 0.15 * a.stay + 1e-9, 'early in the stay');
    // Without a maintenance closet there is nothing to break.
    assert.ok(!makeArrival(makeRng(`st-${i}`), 'stickler', 0, { kinds: ['towel', 'pillow'] }).breakdown);
  }
  // Others still break at random, on about 40% of stays.
  let n = 0;
  for (let i = 0; i < 400; i++) if (makeArrival(makeRng(`bd-${i}`), 'tourist', 0, { kinds, breakdowns: true }).breakdown) n++;
  assert.ok(n > 120 && n < 200, `${n} of 400`);
});

test('guests of honour: every shift 10, one named guest 40% to 50% in, the rest of the shift as it was', () => {
  for (const h of HOTEL_KEYS) {
    const plan = campaignPlan(h, 10, undefined);
    assert.equal(plan.special, 'guestOfHonour');
    assert.equal(plan.honour, h);
    assert.equal(campaignPlan(h, 9, undefined).honour, null);
    const s = createShift(plan);
    const hon = s.schedule.filter((a) => a.honour);
    assert.equal(hon.length, 1, h);
    const H = HONOURS[h];
    assert.ok(hon[0].at >= 0.4 * plan.length && hon[0].at <= 0.5 * plan.length, `${h} at ${hon[0].at}`);
    assert.deepEqual(hon[0].requests, H.script.filter((it) => it !== 'repair'), h);
    assert.equal(hon[0].size, H.size[0]);
    assert.equal(hon[0].type, H.look);
    // Their own draw: everyone else arrives exactly as without them.
    const plain = createShift({ ...plan, honour: null });
    assert.deepEqual(s.schedule.filter((a) => !a.honour), plain.schedule, h);
  }
  // Greta's repair is the heater, early in the stay.
  const greta = createShift(campaignPlan('larch', 10, undefined)).schedule.find((a) => a.honour);
  assert.equal(greta.breakdown.kind, 'heat');
  assert.ok(greta.breakdown.at <= 0.15 * greta.stay + 1e-9);
  // The keepsakes, one per hotel, and a closing panel for each.
  assert.deepEqual(HOTEL_KEYS.map((h) => KEEPSAKES[HONOURS[h].keepsake].hotel), HOTEL_KEYS);
  for (const h of HOTEL_KEYS) assert.ok(STORY[`honour-${h}`]?.[0]?.text.length > 40, h);
});

test('guests of honour: double tips, a keepsake at four hearts, their own rules', () => {
  const s = station({ roomsPerFloor: [2, 2] });
  // Dolores Finch checks out at four hearts: a tip at twice her look's rate, and the keepsake.
  const d = occupy(s, '101', { type: 'retirees', honour: 'starlite', state: 'checkout', hearts: 4 });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => d.state !== 'checkout');
  assert.equal(s.breakdown.tips, Math.round(POINTS.tipBase * HONOURS.starlite.tip * (4 / 5)));
  assert.equal(HONOURS.starlite.tip, GUESTS.retirees.tip * 2);
  assert.deepEqual(s.stats.honour, { hotel: 'starlite', hearts: 4, keepsake: true });
  assert.ok(!s.stats.guests.retirees, 'not counted as a Retiree in the guest book');
  // At three hearts, no keepsake; a walkout, none either.
  const t = station({ roomsPerFloor: [2, 2] });
  const m = occupy(t, '101', { type: 'business', honour: 'marlow', state: 'checkout', hearts: 3 });
  queueJob(t, { kind: 'room', id: '101' });
  runUntil(t, () => m.state !== 'checkout');
  assert.equal(t.stats.honour.keepsake, false);
  const w = station({ roomsPerFloor: [2, 2] });
  occupy(w, '101', { type: 'business', honour: 'marlow', state: 'request', want: 'towel', hearts: 0.01 });
  run(w, 1);
  assert.deepEqual(w.stats.honour, { hotel: 'marlow', hearts: 0, keepsake: false });
  // Cornelius Vane: the top floor only, and a Critic's swing, doubled.
  const g = station({ roomsPerFloor: [2, 2] });
  const v = guest(g, { type: 'critic', honour: 'grand' });
  assert.equal(assignParty(g, v.id, '101'), false, 'not below the top floor');
  assert.ok(assignParty(g, v.id, '201'));
  const c = station({ roomsPerFloor: [2, 2] });
  const cv = occupy(c, '201', { type: 'critic', honour: 'grand', state: 'checkout', hearts: 5 });
  queueJob(c, { kind: 'room', id: '201' });
  runUntil(c, () => cv.state !== 'checkout');
  assert.ok(Math.abs(c.criticSwing - 2 * c.rules.criticSwing) < 1e-9, 'a rave counts double');
  // Walt Pedersen and his grandkids are a party of three: a large room.
  const st = createShift({ ...campaignPlan('stillwater', 10, undefined), upgrades: undefined });
  const walt = st.schedule.find((a) => a.honour);
  assert.equal(walt.size, 3);
  // The bot serves them like anyone, and the goal counts them.
  const b = createShift({ ...campaignPlan('marlow', 10, undefined), stars: false });
  while (b.phase === 'running' && b.t < 900) { botTick(b); step(b, 1 / 30); b.events.length = 0; }
  assert.ok(b.stats.honour, 'the bot met the guest of honour');
});

test('keepsakes: earned once on any play of shift 10, kept through the save check, and a trophy for all five', () => {
  let save = freshSave();
  const r = recordShift(save, 'starlite', 10, { score: 10, goal: 1000, expert: 2000, stats: { honour: { hotel: 'starlite', hearts: 4, keepsake: true } } });
  assert.equal(r.met, false);
  assert.equal(r.newKeepsake, 'vacancy', 'the keepsake is earned even when the goal is missed');
  assert.deepEqual(r.save.keepsakes, { vacancy: true });
  const again = recordShift(r.save, 'starlite', 10, { score: 10, goal: 1000, expert: 2000, stats: { honour: { hotel: 'starlite', hearts: 5, keepsake: true } } });
  assert.equal(again.newKeepsake, null);
  const none = recordShift(save, 'starlite', 10, { score: 10, goal: 1000, expert: 2000, stats: { honour: { hotel: 'starlite', hearts: 3, keepsake: false } } });
  assert.equal(none.newKeepsake, null);
  assert.equal(none.save.keepsakes, undefined);
  // The save check keeps known keepsakes only, as true.
  const t = tidySave({ ...freshSave(), keepsakes: { vacancy: true, bell: 'yes', fly: true, crown: true, __proto__: { skis: true } } });
  assert.deepEqual(t.keepsakes, { vacancy: true, fly: true });
  assert.equal(tidySave({ ...freshSave(), keepsakes: [true] }).keepsakes, undefined);
  // All five: the Guests of honour trophy.
  save = { ...freshSave(), keepsakes: Object.fromEntries(Object.keys(KEEPSAKES).map((id) => [id, true])) };
  assert.ok(earnTrophies(save, null, '2026-12-05').earned.some((tr) => tr.id === 'guests-of-honour'));
});

test('the front desk answers a call with a short hold', () => {
  const s = station();
  const p = occupy(s, '101', { state: 'request', want: 'wakeup', wantSince: 0 });
  queueJob(s, { kind: 'desk' });
  runUntil(s, () => p.state !== 'request', 10);
  assert.equal(p.state, 'resting');
  assert.equal(s.breakdown.service, POINTS.request);
  const late = occupy(s, '102', { state: 'request', want: 'late', wantSince: s.t });
  queueJob(s, { kind: 'desk' });
  runUntil(s, () => late.state !== 'request', 10);
  assert.ok(late.timer < 0, 'a late checkout rests longer');
});

test('the kitchen cooks a meal, it waits at the pass, then goes to the room', () => {
  const s = station();
  const p = occupy(s, '201', { state: 'request', want: 'meal', wantSince: 0, patience: 99 });
  queueJob(s, { kind: 'kitchen' });
  runUntil(s, () => s.kitchen.cooking, 10);
  const started = s.t;
  queueJob(s, { kind: 'kitchen' }); // waits at the pass until it is ready
  runUntil(s, () => s.owner.carry.some((i) => i.kind === 'meal'), 15);
  assert.ok(s.t - started >= RULES.cookTime - 0.05, 'cooks for six seconds');
  queueJob(s, { kind: 'room', id: '201' });
  runUntil(s, () => p.state !== 'request', 15);
  assert.equal(p.state, 'resting');
  const fast = createShift({ seed: 'k', stations: ['kitchen'], upgrades: { ...emptyUpgrades(), kitchen: 2 } });
  assert.equal(fast.rules.cookTime, RULES.cookTime - 2 * UPGRADES.kitchen.cookCut);
});

test('a power flicker stalls the kitchen', () => {
  const s = createShift({ seed: 'pf', stations: ['kitchen'], special: 'powerFlicker' });
  s.schedule = [];
  assert.ok(s.kitchen.stallAt > 0);
  s.kitchen.cooking = { t: 0, total: 6 };
  run(s, s.kitchen.stallAt + 3);
  assert.equal(s.kitchen.pass, 1, 'a meal started before the flicker finishes');
  s.kitchen.cooking = { t: 0, total: 6 };
  run(s, 6.5);
  assert.equal(s.kitchen.pass, 1, 'stalled for ten seconds');
  run(s, 10);
  assert.equal(s.kitchen.pass, 2);
});

test('a coffee restores a heart to a waiting party', () => {
  const s = station();
  const p = guest(s, { hearts: 2.2, patience: 999 });
  queueJob(s, { kind: 'coffee' });
  queueJob(s, { kind: 'party', id: p.id });
  runUntil(s, () => !s.queue.length, 15);
  assert.ok(p.hearts > 3.1);
  assert.equal(s.owner.carry.length, 0);
});

test('a breakdown drains the room until the toolbox fixes it', () => {
  const s = station();
  const p = occupy(s, '101', { breakdown: { at: 0.5, kind: 'tv' }, patience: 20 });
  run(s, 1);
  const r = roomById(s, '101');
  assert.equal(r.broken, 'tv');
  const h = p.hearts;
  run(s, 2);
  assert.ok(p.hearts < h, 'a resting guest drains while the TV is out');
  queueJob(s, { kind: 'tools' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => !r.broken, 20);
  assert.equal(r.broken, null);
  assert.equal(s.breakdown.service, POINTS.request);
  const kinds = createShift(campaignPlan('larch', 2)).schedule.filter((a) => a.breakdown);
  assert.ok(kinds.length > 0, 'Larch Ridge stays have breakdowns');
});

test('the porter carries luggage on his own', () => {
  const s = station({ porter: true, upgrades: { ...emptyUpgrades(), porter: 1 } });
  assert.ok(s.porter);
  const p = guest(s);
  assignParty(s, p.id, '201');
  runUntil(s, () => p.bagsLeft === 0, 30);
  assert.equal(p.bagsLeft, 0);
  assert.equal(s.breakdown.service, POINTS.room + POINTS.luggage);
  assert.equal(s.queue.length, 0, 'Maggie never moved');
  assert.equal(station({ porter: true }).porter, null, 'only once bought');
});

test('kitchen and porter upgrades are sold only where they apply', () => {
  assert.equal(forSale('kitchen', 'starlite'), false);
  assert.equal(forSale('kitchen', 'marlow'), true);
  assert.equal(forSale('porter', 'stillwater'), false);
  assert.equal(forSale('porter', 'grand'), true);
  assert.equal(nextPrice(emptyUpgrades(), 'porter', null, 'starlite'), null);
  assert.equal(nextPrice(emptyUpgrades(), 'porter', null, 'larch'), UPGRADES.porter.price[0]);
});

test('bot plays every hotel with every station without errors', () => {
  for (const h of ['marlow', 'stillwater', 'larch', 'grand']) {
    let walk = 0, n = 0, score = 0;
    for (const shift of [2, 6, 10]) {
      const s = createShift({ ...campaignPlan(h, shift), upgrades: undefined });
      run(s, 1200, botTick);
      assert.equal(s.phase, 'ended', `${h} ${shift} ends`);
      walk += s.stats.walkouts; n += s.stats.arrivals; score += s.score;
    }
    console.log(`   ${h}: ${(n / 3).toFixed(1)} parties, ${(walk / 3).toFixed(1)} walkouts, score ${Math.round(score / 3)}`);
  }
});

// ------------------------------------------------------------ stage 7: campaign

test('clearing a hotel opens the next one on the coast', () => {
  let save = freshSave();
  assert.deepEqual(Object.keys(save.hotels), ['starlite']);
  const r = recordShift(save, 'starlite', 10, { score: 300, goal: 200, expert: 900 });
  assert.equal(r.newHotel, 'marlow');
  assert.ok(r.save.hotels.marlow && r.save.hotels.marlow.unlocked === 1);
  const again = recordShift(r.save, 'starlite', 10, { score: 300, goal: 200, expert: 900 });
  assert.equal(again.newHotel, null, 'only once');
  const grand = recordShift({ ...freshSave(), hotels: { grand: { unlocked: 10, best: {}, expert: {}, upgrades: emptyUpgrades() } } }, 'grand', 10, { score: 300, goal: 200, expert: 900 });
  assert.equal(grand.newHotel, 'boardwalk', 'the Grand Tamarack opens the Sandpiper');
  const end = HOTEL_KEYS[HOTEL_KEYS.length - 1];
  const last = recordShift({ ...freshSave(), hotels: { [end]: { unlocked: 10, best: {}, expert: {}, upgrades: emptyUpgrades() } } }, end, 10, { score: 300, goal: 200, expert: 900 });
  assert.equal(last.newHotel, null, 'the last open hotel opens nothing');
});

test('gold keys furnish the owner suite', () => {
  assert.ok(SUITE.length >= 12 && SUITE.every((i) => i.keys >= 3 && i.keys <= 5));
  assert.ok(SUITE.reduce((t, i) => t + i.keys, 0) <= 50, 'the 50 campaign keys buy everything');
  let save = { ...freshSave(), keys: 6 };
  let r = buySuiteItem(save, 'bed');
  assert.ok(r.ok);
  assert.equal(r.save.keys, 1);
  assert.deepEqual(r.save.suite, ['bed']);
  assert.equal(buySuiteItem(r.save, 'bed').ok, false, 'bought once');
  assert.equal(buySuiteItem(r.save, 'rug').reason, 'keys');
});

test('the campaign plays fixed, picked seeds (ten a hotel)', () => {
  let n = 0;
  for (const h of HOTEL_KEYS) {
    for (let i = 1; i <= HOTELS[h].shifts; i++) {
      const seed = CAMPAIGN_SEEDS[h]?.[i];
      assert.ok(seed, `${h} ${i} has a seed`);
      assert.equal(campaignPlan(h, i).seed, seed);
      n++;
    }
  }
  assert.equal(n, HOTEL_KEYS.length * 10);
});

test('the tutorial coaches each first moment, then lets go', () => {
  const s = createShift(campaignPlan('starlite', 1));
  const player = makeHuman('casual', 1); // takes a moment, like a person; the bot rooms guests at the door
  const seen = [];
  const order = [];
  run(s, 400, (x) => {
    const st = nextStep(x, seen);
    if (st) { seen.push(st.id); order.push(st.id); assert.ok(st.text.length < 160, 'cards stay short'); }
    player.tick(x);
  });
  assert.equal(order[0], 'room', 'rooming comes first');
  for (const id of ['room', 'bags', 'request', 'checkout', 'clean', 'match']) assert.ok(order.includes(id), `${id} was coached`);
  const fresh = createShift(campaignPlan('starlite', 1));
  runUntil(fresh, () => fresh.parties.some((p) => p.state === 'lobby'), 30);
  const hint = hintFor(STEPS[0], fresh);
  assert.equal(hint.kind, 'drag');
});

test('the colour card waits for a room that already pays extra, and an old save never gets it', () => {
  const s = createShift({ seed: 'match-card', stations: [], roomsPerFloor: [2, 2] });
  s.schedule = [];
  run(s, 1);
  const p = guest(s);
  const r = s.rooms.find((x) => x.id === '101');
  r.colour = p.colour;
  const card = STEPS.find((x) => x.id === 'match');
  runUntil(s, () => p.state === 'lobby', 30);
  assert.ok(!card.when(s, ['room']), "an ordinary match is the first card's job");
  r.mult = 2;
  assert.ok(!card.when(s, []), 'never before the first card');
  assert.ok(card.when(s, ['room']));
  assert.equal(hintFor(card, s).kind, 'drag');
  const old = ['room', 'bags', 'request', 'checkout', 'clean', 'floors'];
  assert.ok(tutorialOver(old, true), 'finished before the card existed');
  assert.ok(!tutorialOver(old, false), 'still on the first shift');
  assert.ok(!tutorialOver([], true), 'asked to play the tutorial again');
});

test('big moments: the goal and expert once each, ticks at the end, nothing felt with Motion off', () => {
  const log = [];
  const set = { motion: true, sfxVol: 1 };
  const feel = createFeel({
    audio: { sfx: (n) => log.push(n), duck: () => log.push('duck') },
    renderer: { shake: () => log.push('shake') },
    settings: () => set, buzz: () => log.push('buzz'),
  });
  const s = { phase: 'running', goal: 100, expert: 200, score: 0, clock: 60 };
  feel.reset(s);
  feel.tick(s);
  assert.deepEqual(log, []);
  s.score = 100; feel.tick(s); s.score = 90; feel.tick(s); s.score = 120; feel.tick(s);
  assert.deepEqual(log.splice(0), ['goal', 'duck', 'shake', 'buzz'], 'once, even if the score dips back');
  s.score = 250; feel.tick(s);
  assert.equal(log.splice(0)[0], 'expert');
  s.clock = 9.5; feel.tick(s); s.clock = 9.2; feel.tick(s); s.clock = 8.9; feel.tick(s);
  assert.deepEqual(log.splice(0), ['tick', 'tick']);
  set.sfxVol = 0; feel.events([{ kind: 'walkout' }]);
  assert.deepEqual(log.splice(0), ['duck', 'shake'], 'muted: no buzz');
  Object.assign(set, { sfxVol: 1, muted: true }); feel.events([{ kind: 'walkout' }]);
  assert.deepEqual(log.splice(0), ['duck', 'shake'], 'all sound off: no buzz either');
  set.muted = false;
  set.motion = false; feel.events([{ kind: 'walkout' }, { kind: 'tap' }]);
  assert.deepEqual(log.splice(0), ['duck']);
  feel.reset(s); feel.tick(s);
  assert.deepEqual(log, [], 'a shift picked up again does not repeat its goal');
  feel.tick({ endless: true, phase: 'running', goal: null, score: 9999, clock: 3 });
  assert.deepEqual(log, [], 'endless has no goal and no closing time');
});

test('a coach hand lets go once the thing is done, even if the moment comes back', () => {
  // The welcome basket card: the hand points at the shelf until a basket is
  // taken. Once that basket is used up by the next guest, the hand stays down.
  const basketCard = COACHES.find((c) => c.id === 'baskets');
  const s = createShift({ seed: 'bk-hand', stations: ['baskets'], roomsPerFloor: [2, 2] });
  s.schedule = [];
  run(s, 5);
  assert.equal(nextCoach(s, {}).id, 'baskets', 'the card turns up in a quiet moment');
  let held = handStays(basketCard, s);
  assert.equal(hintFor(held, s).kind, 'tap', 'the hand points at the shelf');
  queueJob(s, { kind: 'baskets' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 0);
  held = handStays(held, s);
  assert.equal(held, null, 'a basket by the door: the hand lets go');
  assignParty(s, guest(s).id, '101'); // the basket is used up
  assert.ok(!basketCard.done(s), 'the moment is back (no basket out)…');
  assert.equal(hintFor(handStays(held, s), s), null, '…but the hand stays down');
  // The same for the tutorial: a second request after the first is served.
  const t = quiet('tut-hand');
  const p = guest(t, { state: 'request', want: 'towel', roomId: '101' });
  const reqStep = STEPS.find((x) => x.id === 'request');
  let h = handStays(reqStep, t);
  assert.ok(hintFor(h, t));
  p.state = 'resting';
  h = handStays(h, t);
  p.state = 'request';
  assert.equal(hintFor(handStays(h, t), t), null);
});

test('a backup code round-trips the whole save, and junk is refused', async () => {
  const s = freshSave();
  s.cash = 4321;
  s.keys = 3;
  s.suite = ['rug'];
  s.hotels.marlow = { unlocked: 2, best: { 1: 900 }, expert: {}, upgrades: emptyUpgrades() };
  s.note = 'Café ♥'; // not a save field: the save check leaves it behind
  const code = await backupCode(s);
  assert.match(code, /^LC2:z[A-Za-z0-9_-]+\.[0-9a-z]{7}$/, 'squashed, URL-safe, 7 check letters');
  const { note, ...kept } = s;
  assert.deepEqual(await readBackup(code), kept);
  assert.deepEqual(await readBackup(`  ${code.slice(0, 20)}\n${code.slice(20)}  `), kept, 'spaces and line breaks from a pasted code are ignored');
  assert.deepEqual(await readBackup(`My backup:\u200B${code}`.slice('My backup:'.length)), kept, 'invisible characters are ignored');
  // Squashed is much shorter than the old plain code for a real career.
  const big = freshSave();
  for (const h of HOTEL_KEYS) big.hotels[h] = { unlocked: 10, best: Object.fromEntries([...Array(10)].map((_, i) => [i + 1, 1000 + i])), expert: {}, upgrades: emptyUpgrades() };
  const plainLength = 4 + Math.ceil(new TextEncoder().encode(JSON.stringify(big)).length / 3) * 4;
  assert.ok((await backupCode(big)).length < plainLength * 0.6, 'the new code is well under the old length');
  // The typo check: a cut-off, changed or re-cased code is turned away.
  const problem = async (text) => (await readBackupCode(text)).problem;
  assert.equal(await problem(code.slice(0, -1)), 'damaged', 'a code missing its last letter');
  assert.equal(await problem(code.slice(0, 30) + code.slice(31)), 'damaged', 'a code missing a letter in the middle');
  const swapped = code.slice(0, 12) + (code[12] === 'A' ? 'B' : 'A') + code.slice(13);
  assert.equal(await problem(swapped), 'damaged', 'a code with one letter changed');
  assert.equal(await problem(code.slice(0, code.lastIndexOf('.'))), 'damaged', 'a code with no check letters');
  assert.equal(await problem('hello'), 'not-ours');
  assert.equal(await problem('BMP1:zabc.1234567'), 'not-ours', 'another game\'s code');
  assert.equal(await problem('   '), 'empty');
  // The plain form ("p"), written where the browser can't squash, loads too.
  const body = 'LC2:p' + Buffer.from(JSON.stringify(s)).toString('base64url');
  assert.deepEqual(await readBackup(`${body}.${checkLetters(body)}`), kept);
  // A code whose check letters are right but holds no save is still refused.
  const junk = 'LC2:p' + Buffer.from('{"cash":"lots"}').toString('base64url');
  assert.equal(await problem(`${junk}.${checkLetters(junk)}`), 'not-a-save');
});

test('old LC1 backup codes still load', async () => {
  const s = freshSave();
  s.cash = 777;
  s.hotels.marlow = { unlocked: 3, best: { 1: 900, 2: 1200 }, expert: { 1: true }, upgrades: emptyUpgrades() };
  // Exactly how versions up to 1.29 wrote a code: "LC1:" + base64 of the JSON.
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  const old = 'LC1:' + btoa(String.fromCharCode(...bytes));
  assert.deepEqual(await readBackup(old), s);
  assert.deepEqual(await readBackup(`  ${old.slice(0, 20)}\n${old.slice(20)}  `), s, 'spaces and line breaks still ignored');
  assert.equal(await readBackup('LC1:bm90IGpzb24='), null);
  assert.equal(await readBackup('LC1:' + btoa('{"cash":"lots"}')), null);
  // A cloud copy goes through the same save check.
  assert.deepEqual(saveFromData(JSON.parse(JSON.stringify(s))), s);
  assert.equal(saveFromData({ cash: 'lots', hotels: {} }), null);
});

test('old music and sound switches become volumes', () => {
  const off = settingsOf({ settings: { music: false, sfx: true } });
  assert.equal(off.musicVol, 0);
  assert.equal(off.ambVol, 0);
  assert.ok(off.sfxVol > 0);
  assert.ok(!('music' in off) && !('sfx' in off));
  const fresh = settingsOf({});
  assert.equal(fresh.motion, true);
  assert.equal(fresh.bigText, false);
  assert.equal(fresh.shapes, false);
  assert.equal(fresh.hard, false, 'Hard mode starts off');
  assert.equal(tidySave({ settings: { hard: 'yes' } }).settings.hard, undefined, 'only a real true or false comes through');
});

test('all sound off is kept in the save, and the volumes stay where they were', () => {
  assert.equal(settingsOf({}).muted, false, 'sound starts on');
  assert.deepEqual(tidySave({ settings: { muted: true, musicVol: 0.4 } }).settings, { muted: true, musicVol: 0.4 });
  assert.equal(tidySave({ settings: { muted: 1 } }).settings.muted, undefined);
});

test('the arrow keys reach every room and station in every hotel, and always find the way back', () => {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const k of ALL_HOTEL_KEYS) {
    const L = createShift(campaignPlan(k, 10)).layout;
    const box = (id, R) => ({ id, x: (R.x0 + R.x1) / 2, y: (R.y0 + R.y1) / 2, w: R.x1 - R.x0, h: R.y1 - R.y0 });
    const all = [...L.rooms.map((r) => box(r.id, r.door)), ...Object.entries(L.stations).filter(([, S]) => S?.rect).map(([id, S]) => box(id, S.rect))];
    for (const start of [all[0], all.at(-1)]) {
      const seen = new Set([start]), todo = [start];
      while (todo.length) {
        const at = todo.pop();
        for (const d of dirs) {
          const to = nearest(at, all.filter((x) => x !== at), d);
          if (to && !seen.has(to)) { seen.add(to); todo.push(to); }
        }
      }
      assert.deepEqual(all.filter((x) => !seen.has(x)).map((x) => x.id), [], `${k} from ${start.id}`);
    }
  }
  assert.equal(nearest({ x: 0, y: 0 }, [{ x: -5, y: 0 }], [1, 0]), null, 'nothing that way');
  // Straight ahead and lined up beats nearer but off to the side.
  const on = { x: 0, y: 60, w: 20, h: 20 }, off = { x: 60, y: 40, w: 20, h: 20 };
  assert.equal(nearest({ x: 0, y: 0, w: 20, h: 20 }, [off, on], [0, 1]), on);
});

test('switched-off songs and sounds survive the save check, and nothing else does', () => {
  const kept = tidySave({ settings: { mute: ['music-marlow-2', 'amb-larch-1', 'music-marlow-2', 'music-nowhere-1', 'music-marlow-4', '<b>', 7] } });
  assert.deepEqual(kept.settings.mute, ['music-marlow-2', 'amb-larch-1']);
  assert.deepEqual(settingsOf({}).mute, [], 'nothing is switched off at first');
  assert.notEqual(settingsOf({}).mute, settingsOf({}).mute, 'each save gets its own list');
  for (const k of HOTEL_KEYS) for (const kind of ['music', 'amb']) assert.equal(TRACKS[k][kind].length, 3, `${k} has three ${kind} versions`);
});

test('Gala night has its own songs: switches for them survive the save check, old saves are untouched', () => {
  assert.deepEqual(TRACKS.gala, { music: ['String quartet', 'Big band'], amb: ['Gala party'] });
  const kept = tidySave({ settings: { mute: ['music-gala-2', 'music-gala-3', 'amb-gala-2', 'music-grand-1'] } });
  assert.deepEqual(kept.settings.mute, ['music-gala-2', 'music-grand-1']);
  // A save from before the gala songs keeps exactly what it had switched off.
  assert.deepEqual(tidySave({ settings: { mute: ['amb-grand-3'] } }).settings.mute, ['amb-grand-3']);
});

test('Chapter 2 story: arrival and honour panels for every River Road hotel, the letter, the Cup and its own ending', async () => {
  const { RIVAL_LINES, FIXUPS, FIXUP_STEPS, chapterOf, chapterKeys } = await import('../js/config.js');
  const ch2 = ALL_HOTEL_KEYS.filter((k) => chapterOf(k) === 2);
  assert.deepEqual(ch2, ['riverboat', 'grain', 'springs', 'roundhouse', 'railway']);
  assert.equal(chapterKeys(1).at(-1), 'ice', 'Chapter 1 still ends at the Snowglass');
  assert.match(STORY.ending[0].text, /^Ten hotels later/, 'Chapter 1\'s ending counts only its own hotels');
  for (const k of ch2) {
    assert.ok(STORY[k]?.[0]?.text && STORY[`honour-${k}`]?.[0]?.text, `${k} has its panels`);
    assert.ok(STORY[`honour-${k}`][0].text.includes(HONOURS[k].name.split(' ').at(-1)), `${k}'s honour panel names ${HONOURS[k].name}`);
    for (const n of RIVAL.shifts) assert.ok(RIVAL_LINES[k][n], `Rook has a line for ${k} shift ${n}`);
    assert.equal(FIXUPS[k].length, 2, `${k} has two fix-up themes`);
  }
  assert.deepEqual(FIXUP_STEPS, RIVAL.shifts.slice(0, 2).concat(10));
  for (const key of ['letter', 'cup', 'ending-2']) assert.ok(STORY[key]?.[0]?.text, key);
  assert.match(STORY['ending-2'][0].text, /^Fifteen hotels/);
  // Every panel draws (scenes exist), and every keepsake has a picture.
  const { drawKeepsake } = await import('../js/keepsakes.js');
  const node = () => ({ setAttribute() {}, appendChild() {}, set textContent(v) {} });
  const fakeDoc = { createElementNS: () => node() };
  globalThis.document ??= fakeDoc;
  const { drawPanel } = await import('../js/story.js');
  const svg = { ...node(), innerHTML: '' };
  for (const key of [...ch2, ...ch2.map((k) => `honour-${k}`), 'letter', 'cup', 'ending-2']) assert.doesNotThrow(() => drawPanel(svg, STORY[key][0]), key);
  let drew = 0;
  const counting = { appendChild() { drew++; }, setAttribute() {} };
  for (const k of ch2) {
    drew = 0;
    drawKeepsake(counting, HONOURS[k].keepsake, 0, 0);
    assert.ok(drew > 0, `${HONOURS[k].keepsake} is drawn`);
  }
  // The suite's keepsake shelf puts up a second shelf for the River Road.
  const { drawKeepsakeShelf } = await import('../js/keepsakes.js');
  const shelf = { appendChild() {}, setAttribute(k, v) { this[k] = v; }, innerHTML: '' };
  const ids = Object.keys(KEEPSAKES);
  assert.equal(ids.length, 15);
  assert.equal(drawKeepsakeShelf(shelf, ids.slice(0, 10)), 1);
  assert.equal(shelf.viewBox, '0 0 300 76', 'ten keepsakes fit one shelf, as before');
  assert.equal(drawKeepsakeShelf(shelf, ids), 2);
  assert.equal(shelf.viewBox, '0 0 300 140', 'fifteen take two shelves');
  if (globalThis.document === fakeDoc) delete globalThis.document;
});

test('rival ribbons: beating Rook on a rival shift earns one, and the Cup Final needs her beaten', () => {
  let save = freshSave();
  save.hotels.riverboat = { unlocked: 3, best: {}, expert: {}, upgrades: emptyUpgrades('riverboat') };
  const shiftOf = (score, rival) => ({ score, goal: 1000, expert: 1600, stats: {}, rival });
  // Behind her: no ribbon, but the goal still clears the shift.
  let r = recordShift(save, 'riverboat', 3, shiftOf(1200, { target: 1210, poached: 0 }), 10);
  assert.equal(r.met, true);
  assert.equal(r.beat, false);
  assert.equal(r.save.ribbons?.riverboat?.[3], undefined);
  // Her coach's guests count for her.
  r = recordShift(save, 'riverboat', 3, shiftOf(1300, { target: 1210, poached: 1 }), 10);
  assert.equal(r.beat, false, 'she is on 1330 with a poached party');
  r = recordShift(save, 'riverboat', 3, shiftOf(1340, { target: 1210, poached: 1 }), 10);
  assert.ok(r.beat && r.newRibbon && r.save.ribbons.riverboat[3]);
  assert.equal(recordShift(r.save, 'riverboat', 3, shiftOf(1500, { target: 1210, poached: 0 }), 10).newRibbon, false, 'one ribbon per shift');
  // The Cup Final: her line is the goal, plus her coach.
  save.hotels.railway = { unlocked: 9, best: {}, expert: {}, upgrades: emptyUpgrades('railway') };
  r = recordShift(save, 'railway', 9, shiftOf(1050, { target: 1000, poached: 1, cup: true }), 10);
  assert.equal(r.met, false, 'goal met but Rook ahead: no Cup, shift 10 stays shut');
  assert.equal(r.save.hotels.railway.unlocked, 9);
  r = recordShift(save, 'railway', 9, shiftOf(1000, { target: 1000, poached: 0, cup: true }), 10);
  assert.ok(r.met && r.beat, 'level with her at the goal wins it');
  assert.equal(r.save.hotels.railway.unlocked, 10);
  // A shift with no rival leaves ribbons alone.
  assert.equal(recordShift(save, 'riverboat', 2, shiftOf(1200), 10).beat, null);
});

test('Chapter 2 save fields: ribbons, fix-up themes and the map tab survive the save check, junk does not', () => {
  const out = tidySave({ hotels: { starlite: {}, riverboat: {} }, ribbons: { riverboat: { 3: true, 4: true, 6: 'yes' }, starlite: { 3: true }, nope: { 3: true } }, fixup: { riverboat: 'showboat', grain: 'plaid', starlite: 'barn' }, mapTab: 'river' });
  assert.deepEqual({ ribbons: out.ribbons, fixup: out.fixup, mapTab: out.mapTab }, { ribbons: { riverboat: { 3: true } }, fixup: { riverboat: 'showboat' }, mapTab: 'river' });
  // The coast tab is the default, so it isn't stored.
  assert.equal(tidySave({ mapTab: 'coast' }).mapTab, undefined);
  assert.equal(tidySave({}).ribbons, undefined, 'old saves are unchanged');
});

test('Chapter 2 has its own songs and sounds: three of each per River Road hotel, Rook\'s theme on the Cup Final', async () => {
  const { LAYERS, SAMPLES_OF } = await import('../js/audio.js');
  for (const k of ALL_HOTEL_KEYS.filter((h) => HOTELS[h].chapter === 2)) {
    for (const kind of ['music', 'amb']) assert.equal(TRACKS[k][kind].length, 3, `${k} has three ${kind} versions`);
    assert.ok(SAMPLES_OF[k].includes('rookHorn') && SAMPLES_OF[k].includes('rookTrick'), `${k} loads Rook's sounds`);
  }
  assert.deepEqual(TRACKS.rook, { music: ["Rook's theme"], amb: ['Cup Final crowd'] });
  assert.equal(HOTELS.railway.specials[9], 'cupFinal');
  // Each big day with a layer is a special of that hotel.
  for (const [k, layer, special] of [['riverboat', 'regatta', 'regatta'], ['grain', 'harvest', 'harvest'], ['springs', 'mud', 'mudBath'], ['roundhouse', 'fair', 'railwayFair']]) {
    assert.ok(LAYERS[k][layer], `${k} ${layer}`);
    assert.ok(Object.values(HOTELS[k].specials).includes(special), `${k} has ${special}`);
  }
  // Switches for Rook's theme survive the save check.
  assert.deepEqual(tidySave({ settings: { mute: ['music-rook-1', 'amb-rook-2', 'music-railway-3'] } }).settings.mute, ['music-rook-1', 'music-railway-3']);
});

test('every recorded song, hotel sound, layer and effect the game asks for is in audio/', async () => {
  const { existsSync } = await import('node:fs');
  const { LAYERS, SAMPLES, SAMPLES_OF } = await import('../js/audio.js');
  const root = new URL('../', import.meta.url);
  const want = [];
  for (const [key, t] of Object.entries(TRACKS)) for (const kind of ['music', 'amb']) t[kind].forEach((_, i) => want.push(`audio/${kind}-${key}${i ? `-${i + 1}` : ''}.mp3`));
  for (const l of Object.values(LAYERS)) want.push(...Object.values(l));
  for (const x of Object.values(SAMPLES)) want.push(x.file);
  for (const f of want) assert.ok(existsSync(new URL(f, root)), f);
  for (const names of Object.values(SAMPLES_OF)) for (const n of names) assert.ok(SAMPLES[n], n);
});

test('sounds the sim reports: a guest of honour arriving, the owner riding the lift, Vane\'s verdict', () => {
  // Greta Lindqvist comes in with her name on the arrival.
  const s = createShift(campaignPlan('larch', 10, undefined));
  const greta = s.schedule.find((a) => a.honour);
  const arrivals = [];
  for (let i = 0; i < (greta.at + 2) / DT && s.phase === 'running'; i++) {
    step(s, DT);
    for (const e of s.events) if (e.kind === 'arrive') arrivals.push(e.honour || null);
    s.events.length = 0;
  }
  assert.ok(arrivals.includes('larch'), 'her arrival says so');
  assert.ok(arrivals.filter((h) => !h).length >= 1, 'everyone else arrives plainly');
  // A ride up: the car sets off with her in it (go), and pulls up (stop).
  const r = station({ roomsPerFloor: [2, 2] });
  occupy(r, '201', { state: 'checkout', hearts: 5 });
  const lift = [];
  queueJob(r, { kind: 'room', id: '201' });
  for (let t = 0; t < 12; t += DT) { step(r, DT); for (const e of r.events) if (e.kind === 'lift') lift.push(e.stop ? 'stop' : 'go'); r.events.length = 0; }
  assert.ok(lift.includes('go') && lift.includes('stop'), lift.join(','));
  assert.equal(lift[lift.indexOf('go') + 1], 'stop', 'every ride that sets off pulls up');
  // Cornelius Vane's review carries his name; a plain Critic's doesn't.
  const c = station({ roomsPerFloor: [2, 2] });
  const cv = occupy(c, '201', { type: 'critic', honour: 'grand', state: 'checkout', hearts: 5 });
  const plain = occupy(c, '202', { type: 'critic', state: 'checkout', hearts: 5 });
  const verdicts = [];
  queueJob(c, { kind: 'room', id: '201' });
  queueJob(c, { kind: 'room', id: '202' });
  for (let t = 0; t < 30 && (cv.state === 'checkout' || plain.state === 'checkout'); t += DT) { step(c, DT); for (const e of c.events) if (e.kind === 'critic') verdicts.push(e.honour); c.events.length = 0; }
  assert.deepEqual(verdicts, ['grand', null]);
});

test('cloud codes are 16 unambiguous characters, and typed codes are cleaned', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const c = newCloudCode((n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)));
    assert.match(c, /^[2-9A-HJKMNP-Z]{16}$/);
    seen.add(c);
  }
  assert.equal(seen.size, 200);
  assert.equal(showCode('K7QF2MXP9WCDHT4R'), 'K7QF-2MXP-9WCD-HT4R');
  assert.equal(cleanCode(' k7qf-2mxp 9wcd-ht4r '), 'K7QF2MXP9WCDHT4R');
  assert.equal(cleanCode('K7QF-2MXP-9WCD-HT4'), null);
  assert.equal(cleanCode('O7QF-2MXP-9WCD-HT4R'), null, 'O is never used, so it is a typo');
});

test('a backup code never carries the cloud code', async () => {
  const s = { ...freshSave(), cash: 4321, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 99, sent: 'a'.repeat(32) } };
  const back = await readBackup(await backupCode(s));
  assert.equal(back.cash, 4321);
  assert.deepEqual(back.cloud, { code: null, on: true, last: 0 }, 'only "backup is on" travels');
  assert.equal(s.cloud.code, 'K7QF2MXP9WCDHT4R', 'the save on the device keeps its code');
  assert.deepEqual((await readBackup(await backupCode({ ...s, cloud: { ...s.cloud, on: false } }))).cloud, { code: null, on: false, last: 0 });
  assert.equal((await readBackup(await backupCode(freshSave()))).cloud, undefined, 'no cloud backup, nothing added');
  // Codes made before 1.31.2 hold their maker's cloud code: reading one leaves it behind.
  const raw = JSON.stringify(s);
  const oldLc2 = 'LC2:p' + Buffer.from(raw).toString('base64url');
  const oldLc1 = 'LC1:' + btoa(raw);
  for (const old of [`${oldLc2}.${checkLetters(oldLc2)}`, oldLc1]) {
    const got = await readBackup(old);
    assert.equal(got.cash, 4321);
    assert.deepEqual(got.cloud, { code: null, on: true, last: 0 });
  }
});

test('the cloud code never leaves the device inside a cloud copy', async () => {
  const save = { ...freshSave(), cash: 120, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 5, sent: 'a'.repeat(32) } };
  for (const backup of [await backupCode(save), backupCodeNow(save)]) {
    const sent = cloudBody(backup, 1234);
    assert.ok(!sent.includes('K7QF2MXP9WCDHT4R'), 'the code is not in what is sent');
    const body = JSON.parse(sent);
    assert.deepEqual(Object.keys(body), ['savedAt', 'code']);
    assert.equal(body.savedAt, 1234);
    // The shared saves service takes LC2: codes of these characters, up to 64 KB.
    assert.ok(body.code.startsWith('LC2:') && /^[A-Za-z0-9+/=_.:$-]+$/.test(body.code) && body.code.length < 64 * 1024);
    assert.equal((await readBackup(body.code)).cash, 120);
  }
  assert.equal(save.cloud.code, 'K7QF2MXP9WCDHT4R', 'the save on the device keeps it');
  // What comes back is checked too: an odd "saved at" becomes 0 (shown as no time).
  assert.deepEqual(cloudCopy({ savedAt: 99, save: { cash: 1 } }), { savedAt: 99, save: { cash: 1 } });
  for (const t of ['<img src=x>', [5], { a: 1 }, null, -1, 1e308, NaN]) assert.equal(cloudCopy({ savedAt: t, save: {} }).savedAt, 0);
  for (const junk of [null, 'x', 5, [1]]) assert.equal(cloudCopy(junk), null);
});

test('cloud copies go to the shared saves service; the older Worker is only read (11 Dec 2026)', async () => {
  assert.equal(CLOUD_URL, 'https://saves.longlight.games/v1/latecheckout/');
  assert.equal(OLD_CLOUD_URL, 'https://late-checkout-saves.jxstrr0.workers.dev/v1/save/');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const policy = html.match(/connect-src ([^;]+);/)[1].split(' ');
  for (const host of ['https://saves.longlight.games', 'https://late-checkout-saves.jxstrr0.workers.dev']) assert.ok(policy.includes(host), host);
  // A copy from the shared service is the backup code, read and checked on the phone.
  const save = { ...freshSave(), cash: 777, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 5 } };
  const got = await sharedCopy({ savedAt: 4321, receivedAt: 4400, code: await backupCode(save) });
  assert.equal(got.savedAt, 4321);
  assert.equal(got.save.cash, 777);
  assert.equal(got.save.cloud.code, null, 'no cloud code comes back in a copy');
  assert.equal(got.old, false);
  for (const junk of [null, 'x', [1], {}, { code: 5 }, { code: 'LC2:pAAAA.0000000' }, { code: 'HD1:abc' }]) assert.equal(await sharedCopy(junk), null);
  assert.equal((await sharedCopy({ savedAt: 'soon', code: await backupCode(save) })).savedAt, 0);
  // Copies last sent to the older Worker count as changed, so they move over once.
  const fp = saveFingerprint(save);
  assert.match(fp, /^[0-9a-f]{32}$/);
});

test('a cloud section of the wrong shape cannot stop a save loading', () => {
  // An object where the code belongs used to throw, and a save that throws
  // on the way in is opened as a new game.
  for (const code of [{ toString: 1 }, [{ toString: 1 }], { valueOf: 'x', toString: 'y' }, 5, null, true]) {
    const t = tidySave(JSON.parse(JSON.stringify({ cash: 777, hotels: { starlite: { unlocked: 4 } }, cloud: { code, last: 1 } })));
    assert.equal(t.cash, 777);
    assert.equal(t.cloud.code, null);
    assert.equal(t.cloud.on, false);
  }
  const store = { getItem: () => '{"cash":777,"hotels":{"starlite":{"unlocked":4}},"cloud":{"code":{"toString":1},"on":true}}' };
  assert.equal(loadSave(store).cash, 777, 'the progress is still there');
  assert.equal(loadSave(store).cloud.on, true, 'switched on stays on');
});

test('an unchanged save has the same fingerprint, so it is not sent to the cloud again', () => {
  const a = { cash: 120, hotels: { starlite: { best: { 1: 3 } } }, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 1 } };
  const fp = saveFingerprint(a);
  assert.match(fp, /^[0-9a-f]{32}$/);
  assert.equal(saveFingerprint({ ...a, cloud: { ...a.cloud, last: 999, sent: fp } }), fp, 'the cloud settings are left out');
  assert.notEqual(saveFingerprint({ ...a, cash: 121 }), fp, 'any progress changes it');
  assert.notEqual(saveFingerprint({ ...a, hotels: { starlite: { best: { 1: 4 } } } }), fp);
});

test('undo takes a guest back out of the wrong room', () => {
  const s = quiet('undo-room');
  const r = s.rooms.find((x) => x.f === 2);
  const colour = r.colour, mult = r.mult;
  const p = guest(s, { colour: colour === 'plum' ? 'sage' : 'plum' });
  assert.ok(assignParty(s, p.id, r.id));
  const score = s.score;
  run(s, 1); // on the way up
  assert.ok(undoOffer(s));
  assert.ok(undoLast(s));
  assert.equal(r.state, 'free');
  assert.equal(r.partyId, null);
  assert.equal(r.colour, colour);
  assert.equal(r.mult, mult);
  assert.equal(s.score, score - POINTS.room);
  assert.equal(s.rack.length, 0);
  assert.equal(undoOffer(s), null, 'one undo only');
  runUntil(s, () => p.state === 'lobby', 20);
  assert.equal(p.state, 'lobby');
  assert.equal(p.f, 0);
  assert.equal(p.roomId, null);
  assert.ok(assignParty(s, p.id, r.id), 'and can be roomed again');
});

test('undo turns a guest around halfway up the stairs', () => {
  const s = quiet('undo-climb');
  const r = s.rooms.find((x) => x.f === 2);
  const p = guest(s);
  assignParty(s, p.id, r.id);
  runUntil(s, () => p.climb && p.climb.t > 0.5, 10);
  assert.ok(p.climb);
  assert.ok(undoLast(s));
  runUntil(s, () => p.state === 'lobby', 20);
  assert.equal(p.f, 0);
  assert.equal(p.state, 'lobby');
});

test('undo runs out: after the window, or once a bag is picked up', () => {
  const s = quiet('undo-late');
  const r = s.rooms.find((x) => x.f === 2);
  const p = guest(s);
  assignParty(s, p.id, r.id);
  run(s, RULES.undoWindow + 0.1);
  assert.equal(undoOffer(s), null);
  const s2 = quiet('undo-bag');
  const p2 = guest(s2);
  assignParty(s2, p2.id, s2.rooms.find((x) => x.f === 2).id);
  s2.rack.shift(); // the bag left the rack
  assert.equal(undoOffer(s2), null);
  assert.equal(undoLast(s2), false);
});

test('critic: endless shows no verdict, since it never counts there; other modes do', () => {
  for (const [plan, shown] of [[endlessPlan('larch', emptyUpgrades(), 'critic-end', 'high'), 0], [campaignPlan('larch', 2, emptyUpgrades()), 1]]) {
    const s = createShift(plan);
    s.nextArrival = s.schedule.length;
    const p = occupy(s, '101', { type: 'critic', state: 'checkout', hearts: 5 });
    queueJob(s, { kind: 'room', id: '101' });
    let signs = 0;
    for (let t = 0; t < 30 && p.state === 'checkout'; t += DT) { step(s, DT); signs += s.events.filter((e) => e.kind === 'critic').length; s.events.length = 0; }
    assert.equal(s.stats.critics, 1, plan.mode);
    assert.equal(signs, shown, plan.mode);
  }
});

test('the bin refuses a bag its guest is waiting for, and takes one nobody waits for', () => {
  const s = quiet('bin-bag');
  const p = occupy(s, '101', { state: 'awaitBags', bags: 1, bagsLeft: 1, hearts: 5 });
  s.owner.carry.push({ id: 992, kind: 'bag', partyId: p.id });
  s.events.length = 0;
  assert.equal(queueJob(s, { kind: 'bin', itemId: 992 }), false);
  assert.deepEqual(s.events.map((e) => e.kind), ['refuse'], 'the same sign as a garment');
  queueJob(s, { kind: 'bin' });
  runUntil(s, () => s.queue.length === 0, 10);
  assert.deepEqual(s.owner.carry.map((i) => i.id), [992], 'a plain bin tap leaves it too');
  // Its guest has walked out: it is dead weight.
  p.bagsLeft = 0;
  p.state = 'leaving';
  assert.ok(queueJob(s, { kind: 'bin', itemId: 992 }));
  runUntil(s, () => s.queue.length === 0, 10);
  assert.equal(s.owner.carry.length, 0);
});

test('undo puts a binned item back on the cart', () => {
  const s = quiet('undo-bin');
  s.owner.carry.push({ id: 991, kind: 'towel' });
  queueJob(s, { kind: 'bin', itemId: 991 });
  runUntil(s, () => s.owner.carry.length === 0, 10);
  assert.equal(s.stats.discarded, 1);
  assert.ok(undoOffer(s));
  assert.ok(undoLast(s));
  assert.deepEqual(s.owner.carry.map((i) => i.id), [991]);
  assert.equal(s.stats.discarded, 0);
});

test('the shift counts checkouts by guest type and five-heart stays', () => {
  const s = quiet('book');
  const p = guest(s, { type: 'business', state: 'checkout', roomId: '101', f: 1, x: s.rooms[0].x });
  const r = roomById(s, '101');
  r.state = 'occupied';
  r.partyId = p.id;
  p.multAtRooming = 1;
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.stats.served === 1, 20);
  assert.equal(s.stats.served, 1);
  assert.deepEqual(s.stats.guests.business, { served: 1, five: 1 });
  assert.equal(s.stats.perfect, 1);
});

test('lifetime stats and the guest book add up across shifts', () => {
  const shift = (score, guests) => ({ score, goal: 500, expert: 800, t: 120, stats: { served: 3, walkouts: 1, perfect: 1, fastServes: 2, bestChain: 3, guests } });
  let save = freshSave();
  save = recordStats(save, shift(900, { tourist: { served: 3, five: 1 } }), '2026-12-05');
  save = recordStats(save, shift(-50, { tourist: { served: 1, five: 0 }, vip: { served: 2, five: 2 }, nobody: { served: 9, five: 9 } }), '2026-12-06');
  assert.equal(save.stats.shifts, 2);
  assert.equal(save.stats.served, 6);
  assert.equal(save.stats.earned, 900, 'a negative shift earns nothing');
  assert.equal(save.stats.goals, 1);
  assert.equal(save.stats.experts, 1);
  assert.equal(save.stats.seconds, 240);
  assert.deepEqual(save.journal.tourist, { served: 4, five: 1, first: '2026-12-05' });
  assert.deepEqual(save.journal.vip, { served: 2, five: 2, first: '2026-12-06' });
  assert.ok(!('nobody' in save.journal));
  const evil = tidySave({ ...save, stats: { shifts: -4, served: 'x', earned: 1e99 }, journal: { tourist: { served: 2, five: 'a', first: '<b>' }, __proto__: { x: 1 }, ghost: { served: 1 } } });
  assert.equal(evil.stats.shifts, 0);
  assert.equal(evil.stats.served, 0);
  assert.ok(evil.stats.earned <= 1e9);
  assert.deepEqual(evil.journal, { tourist: { served: 2, five: 0 } });
  assert.deepEqual(Object.keys(evil.stats).sort(), [...STAT_KEYS].sort());
});

test('the Daily streak counts days in a row up to today or yesterday', () => {
  const save = freshSave();
  assert.equal(dailyStreak(save, '2026-12-05'), 0);
  save.daily = { '2026-12-02': 1, '2026-12-03': 5, '2026-12-04': 9 };
  assert.equal(dailyStreak(save, '2026-12-05'), 3, "today's still waiting");
  save.daily['2026-12-05'] = 2;
  assert.equal(dailyStreak(save, '2026-12-05'), 4);
  assert.equal(dailyStreak(save, '2026-12-07'), 0, 'a missed day ends it');
  save.daily = { '2026-12-31': 1, '2027-01-01': 1 };
  assert.equal(dailyStreak(save, '2027-01-01'), 2, 'across the new year');
});

test('the guest book has a page for every guest type', () => {
  assert.deepEqual(GUEST_BOOK.map((g) => g.type).sort(), [...GUEST_KEYS].sort());
  for (const g of GUEST_BOOK) {
    assert.ok(g.note.length > 20 && g.name);
    assert.match(guestFacts(g.type), /^Tips ×\d\.\d · /);
  }
  assert.equal(firstHotel('vip'), 'The Grand Tamarack');
  assert.equal(firstHotel('tourist'), 'Starlite Motel');
  assert.equal(guestFacts('backpacker'), 'Tips ×0.6 · no bags');
  // Every page shows the guest's script, as pictures and in words.
  for (const g of GUEST_BOOK) {
    const sc = guestScript(g.type);
    assert.equal(sc.icons.length, GUESTS[g.type].script.length, g.type);
    assert.match(sc.words, /^[A-Z].*\.$/);
  }
  assert.equal(guestScript('tourist').words, 'A towel, then maybe a pillow.');
  assert.equal(guestScript('family').words, 'Room service twice, then maybe a pillow.');
});

test('Bo Berry: his page, his pats in the save, his tap target and every pose', () => {
  // The guest book page, and the save check for his pats.
  assert.equal(BO_PAGE.name, BO_NAME);
  assert.equal(BO_NAME, 'Bo Berry');
  assert.ok(BO_PAGE.note.length > 20 && BO_PAGE.hint.length > 10);
  assert.ok(!GUEST_BOOK.some((g) => g.type === BO_PAGE.type), 'he is not a guest type');
  assert.deepEqual(tidySave({ bo: { pats: 3, first: '2026-12-25' } }).bo, { pats: 3, first: '2026-12-25' });
  assert.deepEqual(tidySave({ bo: { pats: 2.4, first: '<b>', extra: 1 } }).bo, { pats: 2 });
  assert.equal(tidySave({ bo: { pats: 0, first: '2026-12-25' } }).bo, undefined);
  assert.equal(tidySave({ bo: { pats: -5 } }).bo, undefined);
  assert.equal(tidySave({ bo: 'good boy' }).bo, undefined);
  assert.equal(freshSave().bo, undefined);

  // A stand-in canvas: every drawing call is counted, and any number that
  // is not finite (a slip in the pose maths) fails the test.
  let calls = 0;
  const ctx = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 52 }) : (...args) => {
      calls++;
      for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(k)} was given ${a}`);
    }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const g = 726;
  const base = { x: BO_SPOT.x, g, scale: BO_SPOT.scale, carpet: '#b5584b', font: 'serif' };
  const bo = createBo();
  // A thumb-sized target on his bed, and nowhere near the linen closet above.
  assert.ok(bo.hit({ x: BO_SPOT.x, y: g - 12 }, g) && bo.hit({ x: BO_SPOT.x - 22, y: g - 43 }, g) && bo.hit({ x: BO_SPOT.x + 22, y: g }, g));
  assert.ok(!bo.hit({ x: BO_SPOT.x, y: g - 70 }, g) && !bo.hit({ x: BO_SPOT.x - 40, y: g - 12 }, g) && !bo.hit({ x: BO_SPOT.x + 40, y: g - 12 }, g));
  // Asleep, stirring, greeting a guest: half a minute in every hotel.
  let now = 1000;
  for (const hotel of [...HOTEL_KEYS, 'nowhere']) {
    for (let i = 0; i < 30 * 20; i++, now += 50) {
      bo.draw(ctx, { ...base, now, hotel, festive: i % 200 > 150, watch: i % 90 < 10, watchSide: i % 2 ? 1 : -1 });
      bo.drawTag(ctx, { ...base, now });
    }
  }
  // Pats step through his three reactions and round again.
  const seen = [];
  for (let n = 0; n < 4; n++) {
    seen.push(bo.pat(now));
    for (let i = 0; i < 80; i++, now += 50) {
      bo.draw(ctx, { ...base, now, hotel: 'grand' });
      bo.drawTag(ctx, { ...base, now });
    }
  }
  assert.deepEqual(seen, ['wag', 'belly', 'hop', 'wag']);
  // With Motion off he still answers a pat, standing still.
  const before = calls;
  bo.pat(now);
  bo.draw(ctx, { ...base, now: now + 500, hotel: 'starlite', motion: false });
  bo.drawTag(ctx, { ...base, now: now + 500, motion: false });
  drawBoPortrait(ctx, 50, 84);
  assert.ok(calls > before + 100, 'he was drawn');

  // The title picture's SVG Bo is made by the same drawing code: every
  // shape is a well-formed path, and with motion his tail and head move.
  const made = [];
  const make = (tag, attrs, parent) => { const e = { tag, attrs, parent }; made.push(e); return e; };
  const root = {};
  const group = drawBoSvg(make, root, 203, 181, 1.12, { motion: true });
  assert.equal(group.parent, root);
  assert.equal(group.attrs.transform, 'translate(203 181) scale(1.12 1.12)');
  const paths = made.filter((e) => e.tag === 'path');
  assert.ok(paths.length > 40, 'body, bib, legs, head, ears and tail');
  for (const e of paths) {
    assert.match(e.attrs.d, /^M[-\d. ]+[LQCA]/, 'a path starts with a move, then draws');
    assert.ok(!/NaN|Infinity|undefined/.test(e.attrs.d + e.attrs.transform), 'no slips in the numbers');
    assert.match(e.attrs.transform, /^matrix\((-?[\d.]+(e-?\d+)? ?){6}\)$/);
  }
  assert.equal(made.filter((e) => e.tag === 'animateTransform').length, 2);
  made.length = 0;
  drawBoSvg(make, root, 83, 184, 1.12, { motion: false });
  assert.equal(made.filter((e) => e.tag === 'animateTransform').length, 0, 'still with Motion off');
});

test('sw.js is up to date with the game files', () => {
  // Run node tools/make-sw.cjs after changing any game file.
  execFileSync(process.execPath, [new URL('../tools/make-sw.cjs', import.meta.url).pathname, '--check'], { stdio: 'pipe' });
});

test('a real save comes back from the save check unchanged', () => {
  let save = freshSave();
  save.settings = { musicVol: 0.5, ambVol: 0, sfxVol: 0.9, motion: false, bigText: true, shapes: true, dailyBadge: true, hints: true, hard: true, mute: ['music-starlite-2', 'amb-grand-3'] };
  save = recordShift(save, 'starlite', 1, { score: 900, goal: 500, expert: 800 }).save;
  save = recordDaily(save, '2026-12-05', 420).save;
  save = recordEndless(save, 'starlite', 'high', 1300, 95).save;
  save = recordEndless(save, 'grand', 'peak', 900, 140).save;
  save.hotels.starlite.upgrades = buy(5000, save.hotels.starlite.upgrades, 'room', '103').upgrades;
  save.hotels.starlite.upgrades.stars['101'] = 2;
  save.seen = { 'story-intro': true, tutorial: ['room', 'bags'] };
  for (let n = 1; n <= 10; n++) save = recordShift(save, 'starlite', n, { score: 900, goal: 500, expert: 800 }).save;
  save.suite = ['bed'];
  save = recordStats(save, { score: 900, goal: 500, expert: 800, t: 150.4, stats: { served: 6, walkouts: 1, perfect: 2, fastServes: 3, bestChain: 4, guests: { tourist: { served: 4, five: 2 }, business: { served: 2, five: 0 } } } }, '2026-12-05');
  save.lastBackup = Date.now() - 3 * 864e5;
  save.cloud = { code: 'K7QF2MXP9WCDHT4R', on: true, last: Date.now() - 60000 };
  assert.deepEqual(tidySave(JSON.parse(JSON.stringify(save))), JSON.parse(JSON.stringify(save)));
});

test('the save check drops what the game does not have', () => {
  const evil = JSON.parse(`{"cash":"<img src=x onerror=alert(1)>","keys":1e99,"hotel":"__proto__",
    "suite":["bed","<b>","bed"],"extra":"rides along","__proto__":{"polluted":1},
    "hotels":{"starlite":{"unlocked":"9","best":{"1":"<i>","2":250,"99":5},"expert":{"1":"yes","2":true},
      "upgrades":{"stars":{"101":7,"999":2},"lobby":-3,"cart":2.6,"opened":["103","x"]}},"nowhere":{"unlocked":3}},
    "seen":{"story-intro":true,"<x>":true,"tutorial":["room",{"a":1}]},
    "daily":{"2026-12-05":"lots","2026-12-04":300,"<b>":5},"endless":{"best":"9","time":1}}`);
  const t = tidySave(evil);
  assert.equal(t.cash, 0);
  assert.equal(t.keys, 1000);
  assert.equal(t.hotel, 'starlite');
  assert.deepEqual(t.suite, ['bed']);
  assert.equal(t.extra, undefined);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(Object.keys(t.hotels), ['starlite']);
  const h = t.hotels.starlite;
  assert.equal(h.unlocked, 1);
  assert.deepEqual(h.best, { 2: 250 });
  assert.deepEqual(h.expert, { 2: true });
  assert.deepEqual(h.upgrades.stars, { 101: 3 });
  assert.equal(h.upgrades.lobby, 0);
  assert.equal(h.upgrades.cart, 2);
  assert.deepEqual(h.upgrades.opened, ['103']);
  assert.deepEqual(t.seen, { 'story-intro': true, tutorial: ['room'] });
  assert.deepEqual(t.daily, { '2026-12-04': 300 });
  assert.deepEqual(t.endless, {});
  const odd = tidySave({ cash: 1, hotels: {}, lastBackup: 'soon', cloud: { code: '<script>', on: 'yes', last: 1e99 } });
  assert.equal(odd.lastBackup, undefined);
  assert.equal(odd.cloud.code, null);
  assert.equal(odd.cloud.on, false, 'no valid cloud code and not switched on: off');
  assert.equal(odd.cloud.sent, undefined);
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code: null, sent: '<b>' } }).cloud.sent, undefined, 'a fingerprint must be 32 hex digits');
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code: null, sent: 'a'.repeat(32) } }).cloud.sent, 'a'.repeat(32));
  // Cloud backup is opt-in: a save that already has a code keeps backing up.
  const code = 'K7QF2MXP9WCDHT4R';
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code, on: true, last: 5 } }).cloud.on, true, 'an existing cloud save keeps syncing');
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code, last: 5 } }).cloud.on, true, 'an existing code with no switch stays on');
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code, on: false, last: 5 } }).cloud.on, false, 'switched off stays off');
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code: null, on: true, last: 0 } }).cloud.on, true, 'switched on before the first shift stays on');
  assert.equal(tidySave({ cash: 1, hotels: {}, cloud: { code: null, last: 0 } }).cloud.on, false, 'no code and never switched on: off');
  assert.equal(tidySave({ cash: 1, hotels: {} }).cloud, undefined, 'a new save has no cloud backup');
  assert.ok(odd.cloud.last <= Date.now() + 864e5);
  assert.deepEqual(tidySave(null), freshSave());
  assert.deepEqual(tidySave([1, 2]), freshSave());
});

test('the version has four numbers and a restored code goes through the save check', async () => {
  assert.match(GAME_VERSION, /^\d+\.\d+\.\d+\.\d+$/);
  const evil = await backupCode({ cash: 5, hotels: { starlite: { unlocked: 2, best: { 1: '<img>' } } }, extra: 'x', settings: { musicVol: 7 } });
  const back = await readBackup(evil);
  assert.equal(back.extra, undefined);
  assert.deepEqual(back.hotels.starlite.best, {});
  assert.equal(back.settings.musicVol, 1);
});

test('how smoothly it ran is one plain word, from the middle second of real play', () => {
  // The word: 85% of what the game meant to paint and up is smooth, 55% and up okay, less is slow.
  assert.equal(paceWord(1), 'smooth');
  assert.equal(paceWord(0.85), 'smooth');
  assert.equal(paceWord(0.84), 'okay');
  assert.equal(paceWord(0.55), 'okay');
  assert.equal(paceWord(0.54), 'slow');
  assert.equal(paceWord(0), 'slow');
  // run(): paint `hz` pictures a second for `secs` seconds, starting at `t` ms; gives the time it ended.
  const run = (p, hz, secs, t = 0, target = 60) => {
    const n = Math.round(hz * secs);
    for (let i = 0; i <= n; i++) p.frame(t + (i * 1000) / hz, target);
    return t + secs * 1000;
  };
  // Fewer than five seconds say nothing, and nothing is what clean() sends.
  let p = createPace();
  assert.equal(p.word(), undefined);
  run(p, 60, 4.5);
  assert.equal(p.word(), undefined, 'four seconds are too few');
  assert.deepEqual(clean({ met: true, fps: p.word() }), { met: true });
  // Full rate, a middling phone and a struggling one.
  p = createPace(); run(p, 60, 8); assert.equal(p.word(), 'smooth');
  p = createPace(); run(p, 40, 8); assert.equal(p.word(), 'okay');
  p = createPace(); run(p, 20, 8); assert.equal(p.word(), 'slow');
  // Judged against what the game meant to paint: 30 a second against a cap of 30 is smooth.
  p = createPace(); run(p, 30, 8, 0, 30); assert.equal(p.word(), 'smooth');
  // The middle second decides: a few bad seconds in a good shift don't make it slow.
  p = createPace();
  let t = run(p, 60, 10);
  p.rest();
  run(p, 15, 3, t + 50);
  assert.equal(p.word(), 'smooth');
  // A rest (a pause, a card, a menu) or a long stall drops the second under way: it is never a slow second.
  p = createPace();
  t = 0;
  for (let i = 0; i < 8; i++) { t = run(p, 60, 1.5, t); p.rest(); t += 400; }
  assert.equal(p.word(), 'smooth', 'short pauses between stretches of play');
  p = createPace();
  t = run(p, 60, 3);
  t = run(p, 60, 3, t + 30000); // the phone was put away for half a minute
  assert.equal(p.word(), 'smooth');
  assert.equal(p.frame(t + 5000, 60), 0, 'a picture after a long gap starts a new second');
  // frame() hands back the rate once a second, for the ?fps=1 number.
  p = createPace();
  const rates = [];
  for (let i = 0; i <= 120; i++) { const r = p.frame((i * 1000) / 60, 60); if (r) rates.push(Math.round(r)); }
  assert.deepEqual(rates, [60, 60]);
  // A lap is one shift: a slow shift, then a smooth one.
  p = createPace();
  t = run(p, 20, 6);
  assert.equal(p.word(true), 'slow');
  p.newLap();
  assert.equal(p.word(true), undefined);
  run(p, 60, 12, t + 2000);
  assert.equal(p.word(true), 'smooth');
  assert.equal(p.word(), 'smooth', 'the visit: twelve smooth seconds and six slow');
  // The word passes the filter for what may be sent, and nothing rides with it.
  assert.deepEqual(clean({ fps: p.word() }), { fps: 'smooth' });
});

test('play counts send plain facts only, from the live address, never from itch or once switched off', async () => {
  // clean(): numbers, true or false and short plain words; anything else stays on the phone.
  assert.deepEqual(clean({ mode: 'campaign', hotel: 'starlite', shift: 3, met: true, load_s: 1.4 }), { mode: 'campaign', hotel: 'starlite', shift: 3, met: true, load_s: 1.4 });
  assert.deepEqual(clean({ Name: 'x', 'bad-key': 1, a_very_long_key_name_over_24: 1, n: NaN, inf: Infinity, o: {}, l: [1], f: () => 1, u: undefined, z: null }), {});
  assert.deepEqual(clean({ code: 'LC2:zabc/def.1234567', name: '<img src=x>', text: 'x'.repeat(41), empty: '' }), {}, 'no codes, markup or long text');
  assert.deepEqual(clean(null), {});
  assert.deepEqual(clean('text'), {});
  assert.ok(eventName('$pageview') && eventName('shift_finished') && !eventName('Shift') && !eventName('a-b') && !eventName('x'.repeat(33)) && !eventName(7));
  // On only at the live address, never on itch.io, local copies or previews, and never once switched off.
  assert.equal(LIVE_HOST, 'latecheckout.longlight.games');
  assert.ok(playCountsOn(LIVE_HOST, 'on'));
  assert.ok(!playCountsOn(LIVE_HOST, 'off'));
  for (const h of ['localhost', '127.0.0.1', 'jxstrr0.github.io', 'html-classic.itch.zone', 'kelbo.itch.io', 'v6p9d9t4.ssl.hwcdn.net', 'latecheckout.longlight.games.evil.com', 'longlight.games', undefined]) assert.ok(!playCountsOn(h, 'on'), h);
  assert.ok(onItch('html-classic.itch.zone') && onItch('kelbo.itch.io') && onItch('v6p9d9t4.ssl.hwcdn.net') && !onItch(LIVE_HOST) && !onItch('notitch.io.example'));
  // The switch: "off" is stored only while off; switching back on removes the key.
  const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  assert.equal(PLAY_COUNTS_KEY, 'late-checkout-analytics');
  assert.equal(playCountsPref(store), 'on');
  setPlayCounts(false, store);
  assert.equal(mem.get(PLAY_COUNTS_KEY), 'off');
  assert.equal(playCountsPref(store), 'off');
  setPlayCounts(true, store);
  assert.ok(!mem.has(PLAY_COUNTS_KEY), 'nothing stored while on');
  assert.equal(playCountsPref({ getItem: () => { throw new Error('blocked'); } }), 'on');
  // Under Node there is no live address and no start: a note is a quiet no-op.
  assert.doesNotThrow(() => track('shift_finished', { met: true }));
  // Not a save key: the save, a backup code and a restore never carry it.
  setPlayCounts(false, store);
  mem.set('late-checkout-save-v1', JSON.stringify(freshSave()));
  const loaded = loadSave(store);
  assert.ok(!JSON.stringify(loaded).includes('analytics'));
  const code = await backupCode(loaded);
  assert.ok(!JSON.stringify(await readBackup(code)).includes('analytics'), 'a backup code leaves the switch on this phone');
  setPlayCounts(true, store);
});

test('the Passport stamp follows the progress and keeps to its rules', () => {
  assert.equal(stampFields(freshSave()), null, 'no stamp before a shift is banked');
  assert.ok(STAMP_KEY.startsWith('late-checkout-'), 'stamp key uses the game prefix');
  let save = freshSave();
  save = recordShift(save, 'starlite', 1, { score: 900, goal: 500, expert: 800 }).save;
  let f = stampFields(save);
  assert.equal(f.game, 'latecheckout');
  assert.match(f.ver, /^\d+\.\d+\.\d+\.\d+$/);
  assert.deepEqual(f.stats.find((x) => x.id === 'shifts_cleared').value, 1);
  assert.deepEqual(f.stats.find((x) => x.id === 'gold_keys').value, 1);
  assert.deepEqual(f.flags, []);
  for (const k of HOTEL_KEYS) {
    save.hotels[k] ||= freshSave().hotels.starlite;
    for (let n = 1; n <= 10; n++) save = recordShift(save, k, n, { score: 1000, goal: 500, expert: 800 }).save;
  }
  f = stampFields(save);
  assert.deepEqual(f.flags, ['career_complete']);
  assert.ok(f.stats.length <= 6 && f.headline.length <= 60);
  for (const s of f.stats) assert.ok(/^[a-z0-9_]{1,32}$/.test(s.id) && s.label.length <= 32 && Number.isFinite(s.value));
  assert.ok(JSON.stringify(f).length < 2048);
});

// ---- styles: the renovate shop's cosmetic looks (js/style.js)

test('every style group starts with a free default, ids are unique and prices sane', () => {
  for (const [g, def] of Object.entries(STYLES)) {
    assert.equal(def.options[0].price, 0, `${g} default is free`);
    assert.ok(!def.options[0].unlock, `${g} default needs no unlock`);
    const ids = def.options.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, `${g} ids are unique`);
    assert.ok(STYLE_TABS.some((t) => t.id === def.tab), `${g} sits on a shop tab`);
    assert.ok(['maggie', 'hotel'].includes(def.scope));
    for (const o of def.options) {
      assert.ok(Number.isInteger(o.price) && o.price >= 0 && o.price <= 2000, `${g}:${o.id} price`);
      if (o.unlock?.hotel) assert.ok(HOTELS[o.unlock.hotel], `${g}:${o.id} unlocks at a real hotel`);
      assert.match(o.name, /^[A-Z]/);
    }
  }
});

test('a fresh save wears every default and old saves without styles still load', () => {
  const save = freshSave();
  const look = lookFor(save, 'starlite');
  for (const g of Object.keys(STYLES)) assert.equal(look[g].id, STYLES[g].options[0].id);
  assert.equal(save.style, undefined, 'a fresh save carries no style field');
  const old = tidySave(JSON.parse(JSON.stringify(save)));
  assert.equal(old.style, undefined, 'a save from before the shop passes unchanged');
});

test('styles are bought with cash, worn at once, and kept for every hotel', () => {
  let save = { ...freshSave(), cash: 1000 };
  save.hotels.marlow = { unlocked: 1, best: {}, expert: {}, upgrades: emptyUpgrades() };
  assert.equal(shopState(save, 'top', 'holiday').state, 'buy');
  let r = buyStyle(save, 'top', 'holiday', 'starlite');
  assert.ok(r.ok);
  assert.equal(r.save.cash, 1000 - optionOf('top', 'holiday').price);
  assert.equal(save.cash, 1000, 'buying does not change the old save');
  assert.equal(lookFor(r.save, 'marlow').top.id, 'holiday', "Maggie's look is the same in every hotel");
  r = buyStyle(r.save, 'paper', 'stripes', 'starlite');
  assert.equal(lookFor(r.save, 'starlite').paper.id, 'stripes');
  assert.equal(lookFor(r.save, 'marlow').paper.id, 'none', 'a hotel style only changes that hotel');
  const used = useStyle(r.save, 'paper', 'stripes', 'marlow');
  assert.ok(used.ok, 'a style bought once can be used in another hotel for free');
  assert.equal(used.save.cash, r.save.cash);
  assert.equal(lookFor(used.save, 'marlow').paper.id, 'stripes');
  const back = useStyle(used.save, 'paper', 'none', 'starlite');
  assert.deepEqual(back.save.style.hotels.starlite, undefined, 'going back to the default leaves no entry');
  assert.equal(buyStyle({ ...save, cash: 10 }, 'top', 'holiday', 'starlite').reason, 'cash');
  assert.equal(useStyle(save, 'top', 'holiday', 'starlite').ok, false, 'cannot wear what is not bought');
  const trial = lookFor(save, 'starlite', { group: 'hat', id: 'santa' });
  assert.equal(trial.hat.id, 'santa', 'a trial shows a style before it is bought');
  assert.equal(lookFor(save, 'starlite').hat.id, 'none');
});

test('Gold Key looks are bought with gold keys, never cash', () => {
  const looks = Object.entries(STYLES).flatMap(([g, def]) => def.options.filter((o) => o.pay === 'keys').map((o) => [g, o]));
  const cost = looks.reduce((t, [, o]) => t + o.price, 0) + SUITE.reduce((t, i) => t + i.keys, 0);
  assert.ok(cost <= HOTEL_KEYS.length * 10, 'every key in the game buys everything');
  for (const [g, o] of looks) {
    const rich = { ...freshSave(), cash: 1e6, keys: o.price - 1 };
    assert.equal(buyStyle(rich, g, o.id, 'starlite').reason, 'keys', `${o.name}: cash won't do`);
    const r = buyStyle({ ...rich, cash: 5, keys: o.price }, g, o.id, 'starlite');
    assert.ok(r.ok);
    assert.deepEqual([r.save.cash, r.save.keys], [5, 0]);
    assert.equal(tidySave(JSON.parse(JSON.stringify(r.save))).style.owned[0], `${g}:${o.id}`);
  }
});

test('locked styles open with progress', () => {
  const save = { ...freshSave(), cash: 5000 };
  assert.equal(shopState(save, 'top', 'blazer').state, 'locked');
  assert.equal(buyStyle(save, 'top', 'blazer', 'starlite').ok, false);
  assert.match(lockText(optionOf('top', 'blazer'), { grand: 'The Grand Tamarack' }), /Grand Tamarack/);
  save.hotels.grand = { unlocked: 1, best: {}, expert: {}, upgrades: emptyUpgrades() };
  assert.equal(shopState(save, 'top', 'blazer').state, 'buy');
  const crown = optionOf('hat', 'crown');
  assert.equal(shopState(save, 'hat', 'crown').state, 'locked');
  for (let n = 1; n <= crown.unlock.experts; n++) save.hotels[HOTEL_KEYS[Math.floor((n - 1) / 10)]] ||= { unlocked: 1, best: {}, expert: {}, upgrades: emptyUpgrades() }, save.hotels[HOTEL_KEYS[Math.floor((n - 1) / 10)]].expert[((n - 1) % 10) + 1] = true;
  assert.equal(expertsEarned(save), crown.unlock.experts);
  assert.equal(shopState(save, 'hat', 'crown').state, 'buy', 'gold keys earned (spent or not) count');
});

test('the Longlight cardigan is for Supporters only, free, and never stored as bought', () => {
  const save = { ...freshSave(), cash: 5000 };
  const opt = optionOf('top', 'longlight');
  assert.ok(opt && opt.price === 0 && opt.unlock.supporter, 'a free Supporter look');
  setSupporter(false);
  assert.equal(shopState(save, 'top', 'longlight').state, 'locked');
  assert.equal(useStyle(save, 'top', 'longlight', 'starlite').ok, false);
  setSupporter(true);
  assert.equal(shopState(save, 'top', 'longlight').state, 'owned');
  const r = useStyle(save, 'top', 'longlight', 'starlite');
  assert.ok(r.ok);
  assert.equal(picked(r.save, 'top', 'starlite'), 'longlight');
  assert.ok(!r.save.style.owned.length, 'nothing bought');
  setSupporter(false);
  assert.equal(picked(r.save, 'top', 'starlite'), 'mustard', 'a lapsed Supporter falls back to the default');
});

test('styles come back from the save check, and junk styles are dropped', () => {
  let save = { ...freshSave(), cash: 3000 };
  save = buyStyle(save, 'hat', 'santa', 'starlite').save;
  save = buyStyle(save, 'lobbyPiece', 'cat', 'starlite').save;
  save = useStyle(save, 'glasses', 'round', 'starlite').save;
  const clean = JSON.parse(JSON.stringify(save));
  assert.deepEqual(tidySave(clean), clean);
  pending.push(backupCode(save).then(readBackup).then((back) => assert.deepEqual(back.style, save.style, 'a backup keeps the styles')));
  const evil = tidySave({ ...clean, style: {
    owned: ['hat:santa', 'hat:santa', 'top:nope', '__proto__:x', 'hat:none', 42, 'season:winter', 'lobbyPiece:cat'],
    maggie: { hat: 'santa', top: 'holiday', glasses: '<img>', __proto__: { polluted: 1 } },
    hotels: { starlite: { lobbyPiece: 'cat', paper: 'stripes', season: 'winter' }, grand: { roof: 'slate' }, nowhere: { door: 'arch' } },
  } });
  assert.deepEqual(evil.style.owned, ['hat:santa', 'season:winter', 'lobbyPiece:cat']);
  assert.deepEqual(evil.style.maggie, { hat: 'santa' }, 'only owned looks can be worn');
  assert.deepEqual(evil.style.hotels, { starlite: { lobbyPiece: 'cat', season: 'winter' } }, 'unbought styles and missing hotels are dropped');
  assert.equal({}.polluted, undefined);
  assert.deepEqual(tidySave({ ...clean, style: 'lots' }).style, undefined);
  assert.deepEqual(tidySave({ ...clean, style: [1] }).style, undefined);
});

test('the innkeeper: Maggie by default, Milo when picked, each with a look of their own', () => {
  // Older saves have no hero and stay Maggie's.
  const old = freshSave();
  assert.equal(heroOf(old).id, 'maggie');
  assert.equal(tidySave(old).hero, undefined, 'an older save gains no hero field');
  assert.equal(tidySave({ ...old, hero: 'milo' }).hero, 'milo');
  assert.equal(tidySave({ ...old, hero: 'maggie' }).hero, 'maggie');
  for (const bad of ['bob', '__proto__', 7, null, { id: 'milo' }]) assert.equal(tidySave({ ...old, hero: bad }).hero, undefined, String(bad));
  // Captions: the name and her words swap; nothing is left in braces.
  const milo = HEROES.milo;
  assert.equal(heroText('Maggie Hale, 28. {She} says {she} loves {her} motel.', milo), 'Milo Hale, 28. He says he loves his motel.');
  assert.equal(heroText('Maggie’s door', milo), 'Milo’s door');
  for (const id of HERO_IDS) {
    for (const [key, panels] of Object.entries(STORY)) for (const p of panels) assert.ok(!/[{}]/.test(heroText(p.text, HEROES[id])), `${key} for ${id}`);
    for (const t of TROPHIES) assert.ok(!/[{}]/.test(heroText(t.name, HEROES[id])), t.id);
  }
  assert.ok(!/Maggie|\bshe\b|\bher\b/.test(STORY.intro.map((p) => heroText(p.text, milo)).join(' ')), 'the opening story speaks of Milo');
  assert.ok(!/Maggie|\bshe\b|\bher\b/.test(heroText(STORY.ending[0].text, milo)));
  // Milo starts with his own free look; Maggie's stays as it was.
  const m = { ...freshSave(), hero: 'milo' };
  const lm = lookFor(m, 'starlite'), lg = lookFor(old, 'starlite');
  assert.equal(lm.hairdo.id, 'crop');
  assert.equal(lm.hair.id, 'chestnut');
  assert.equal(lm.beard.id, 'stubble');
  assert.equal(lg.hairdo.id, 'bun');
  assert.equal(lg.beard.id, 'none');
  assert.equal(shopState(m, 'hairdo', 'crop').state, 'owned', 'his starting crop is free for him');
  assert.equal(shopState(old, 'hairdo', 'crop').state, 'cash', 'but bought for Maggie');
  assert.ok(groupsOf('maggie', m).includes('beard') && !groupsOf('maggie', old).includes('beard'), 'the Face group is on his tab only');
  // Each keeps their own picks; bought styles are shared.
  let s = { ...m, cash: 1000 };
  s = buyStyle(s, 'hat', 'beanie', 'starlite').save;
  s = useStyle(s, 'hairdo', 'bun', 'starlite').save; // Maggie's free bun, picked by Milo
  assert.deepEqual(s.style.milo, { hat: 'beanie', hairdo: 'bun' });
  assert.deepEqual(s.style.maggie, {}, "Milo's picks leave Maggie's look alone");
  assert.equal(lookFor({ ...s, hero: 'maggie' }, 'starlite').hat.id, 'none');
  assert.equal(shopState({ ...s, hero: 'maggie' }, 'hat', 'beanie').state, 'owned');
  s = useStyle(s, 'hairdo', 'crop', 'starlite').save;
  assert.deepEqual(s.style.milo, { hat: 'beanie' }, 'his own default is stored as no entry');
  assert.deepEqual(tidySave(s).style, s.style, 'a real save with both looks passes unchanged');
  // A hand-edited save: Maggie cannot wear his free crop or a beard unbought.
  const evil = tidySave({ ...old, style: { owned: [], maggie: { hairdo: 'crop', beard: 'beard' }, milo: { hairdo: 'swoop', beard: 'none', hair: 'chestnut' }, hotels: {} } });
  assert.deepEqual(evil.style.maggie, {});
  assert.deepEqual(evil.style.milo, { beard: 'none' }, 'clean-shaven is free for him; an unbought quiff and his own default are dropped');
});

test('the Holiday Shift: a fixed snowy Starlite shift in season, its best kept and its gift given once', () => {
  const a = holidayPlan(), b = holidayPlan();
  assert.deepEqual(a, b, 'the same shift every time');
  assert.equal(a.hotel, 'starlite');
  assert.equal(a.holiday, true);
  assert.ok(SPECIALS[a.special], 'its special exists');
  const s = startShift(a);
  assert.ok(s.goal > 0 && s.expert > s.goal, 'it has a goal and an expert score');
  assert.equal(holidaySeason(new Date(2026, 11, 25)), true);
  assert.equal(holidaySeason(new Date(2027, 0, 6)), true);
  assert.equal(holidaySeason(new Date(2027, 0, 7)), false);
  assert.equal(holidaySeason(new Date(2026, 10, 30)), false);
  let save = freshSave();
  let r = recordHoliday(save, 500, false, HOLIDAY.gifts);
  assert.equal(r.gift, false);
  assert.equal(r.save.holiday.best, 500);
  r = recordHoliday(r.save, 900, true, HOLIDAY.gifts);
  assert.equal(r.gift, true);
  assert.deepEqual(r.save.style.owned.filter((k) => HOLIDAY.gifts.includes(k)).sort(), [...HOLIDAY.gifts].sort());
  assert.equal(r.save.cash, 0, 'no cash');
  r = recordHoliday(r.save, 300, true, HOLIDAY.gifts);
  assert.equal(r.gift, false, 'the gift comes once');
  assert.equal(r.save.holiday.best, 900);
  const clean = JSON.parse(JSON.stringify(r.save));
  assert.deepEqual(tidySave(clean).holiday, { best: 900, gift: true });
  assert.ok(HOLIDAY.gifts.every((k) => tidySave(clean).style.owned.includes(k)), 'the save check keeps the gifts');
  assert.deepEqual(tidySave({ ...clean, holiday: { best: 'lots', gift: 'yes' } }).holiday, { best: null, gift: false });
});


test('every hand-placed special shift shows a sign of itself in the sky', async () => {
  const { SPECIAL_SKIES } = await import('../js/special-sky.js');
  for (const k of ALL_HOTEL_KEYS) for (const sp of Object.values(HOTELS[k].specials || {})) assert.ok(SPECIAL_SKIES.includes(sp), `${sp} (${k}) has a sky`);
});

test('trophies: each one is complete, and a fresh save has none', () => {
  assert.equal(new Set(TROPHY_IDS).size, TROPHIES.length, 'ids are unique');
  for (const t of TROPHIES) {
    assert.ok(t.name && t.note && typeof t.test === 'function', t.id);
    assert.ok(GLYPH_NAMES.includes(t.icon), `${t.id} has a drawing`);
    assert.ok(['plum', 'terracotta', 'sage', 'blue', 'gold'].includes(t.colour), t.id);
    assert.doesNotMatch(t.note + t.name, /\bcolor|center|traveler\b/, 'Canadian spelling');
  }
  // Every hotel has a bed of its own for Bo, and from the Marlow on unlocks
  // something in the renovate shop.
  // (The River Road reuses the coast's bed kinds in its own colours, each
  // kind once in the chapter.)
  for (const n of [1, 2]) assert.equal(new Set(chapterKeys(n).map((k) => BED_OF[k])).size, chapterKeys(n).length, `every Chapter ${n} hotel has its own bed for Bo`);
  const unlocks = new Set(Object.values(STYLES).flatMap((g) => g.options.map((o) => o.unlock?.hotel)).filter(Boolean));
  for (const k of HOTEL_KEYS.slice(1)) assert.ok(unlocks.has(k), `${k} unlocks something in the renovate shop`);
  // Every hotel on the coast (Chapter 1) has its own "clear this hotel"
  // trophy, named by its key; the River Road has its rival trophies.
  for (const k of HOTEL_KEYS.filter((h) => !HOTELS[h].chapter || HOTELS[h].chapter === 1)) assert.ok(TROPHY_IDS.includes(k), `${k} has a clear trophy`);
  const r = earnTrophies(freshSave(), null, '2026-12-05');
  assert.deepEqual(r.earned, []);
});

test('Chapter 2 shop unlocks: one per River Road hotel, out of the shop while it is hidden', () => {
  const ch2 = ALL_HOTEL_KEYS.filter((k) => HOTELS[k].chapter === 2);
  const open = ch2.filter((k) => HOTEL_KEYS.includes(k));
  const inShop = Object.entries(STYLES).flatMap(([group, g]) => g.options.map((o) => ({ group, ...o })));
  const all = [...inShop, ...HIDDEN_STYLES].filter((o) => ch2.includes(o.unlock?.hotel));
  assert.deepEqual(all.map((o) => `${o.unlock.hotel}:${o.group}:${o.name}`).sort(), [
    'grain:paper:Wheat sheaf wallpaper', 'railway:top:Emerald cardigan', 'riverboat:lobbyPiece:Ship\u2019s wheel', 'roundhouse:hat:Conductor\u2019s cap', 'springs:carpet:River-stone floor',
  ].sort());
  for (const o of all) assert.equal(inShop.some((x) => x.group === o.group && x.id === o.id), open.includes(o.unlock.hotel), `${o.name} is in the shop only once its hotel is open`);
  for (const o of HIDDEN_STYLES) assert.ok(!HOTEL_KEYS.includes(o.unlock.hotel));
});

test('Chapter 2 trophies: Cup winner, Blue ribbon and Ribbon collector, on the shelf once the River Road opens', () => {
  const ch2 = ALL_TROPHIES.filter((t) => t.chapter === 2);
  assert.deepEqual(ch2.map((t) => t.name), ['Cup winner', 'Blue ribbon', 'Ribbon collector']);
  for (const t of ch2) {
    assert.ok(GLYPH_NAMES.includes(t.icon), `${t.id} has a drawing`);
    assert.equal(TROPHIES.includes(t), HOTEL_KEYS.some((k) => HOTELS[k].chapter === 2), `${t.id} is on the shelf only once Chapter 2 is open`);
  }
  const [cup, blue, all] = ch2;
  const c = (ribbons) => ({ save: { ...freshSave(), ribbons }, shift: null, day: '2026-12-07' });
  assert.equal(cup.test(c({})), false);
  assert.equal(cup.test(c({ railway: { 9: true } })), true, 'the Cup Final ribbon is the Cup');
  assert.equal(cup.test(c({ railway: { 3: true, 6: true } })), false);
  assert.equal(blue.test(c({ grain: { 3: true, 6: true } })), false);
  assert.equal(blue.test(c({ grain: { 3: true, 6: true, 9: true } })), true, 'every rival shift of one hotel');
  assert.equal(blue.test(c({ grain: { 3: true, 6: true }, springs: { 9: true } })), false, 'not spread over two');
  const every = Object.fromEntries(['riverboat', 'grain', 'springs', 'roundhouse', 'railway'].map((k) => [k, { 3: true, 6: true, 9: true }]));
  assert.match(all.note, /all 15 rival ribbons/);
  assert.equal(all.test(c(every)), true);
  assert.equal(all.test(c({ ...every, railway: { 3: true, 6: true } })), false);
  assert.deepEqual(all.progress({ ...freshSave(), ribbons: { grain: { 3: true }, springs: { 6: true, 9: true } } }), [3, 15]);
});

test('trophies: earned from a shift and from the career, once, with the day', () => {
  let save = freshSave();
  const shift = { score: 900, goal: 500, expert: 800, t: 150, stats: { arrivals: 9, served: 9, walkouts: 0, perfect: 9, fastServes: 3, bestChain: 5, stars: 1, raves: 0, bestMult: 4, guests: { tourist: { served: 9, five: 9 } } } };
  save = recordShift(save, 'starlite', 1, shift).save;
  save = recordStats(save, shift, '2026-12-05');
  let r = earnTrophies(save, shift, '2026-12-05');
  const ids = r.earned.map((t) => t.id);
  for (const id of ['first-night', 'nobody-left', 'all-five', 'chain', 'perfect-match', 'gold-key', 'starstruck']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('rave') && !ids.includes('starlite'));
  assert.equal(r.save.trophies['first-night'], '2026-12-05');
  assert.equal(trophiesEarned(r.save), ids.length);
  // Once on the shelf, never again; the day stays the first one.
  const again = earnTrophies(r.save, shift, '2026-12-06');
  assert.deepEqual(again.earned, []);
  // A single-shift trophy needs the shift itself.
  assert.ok(!earnTrophies(save, null, '2026-12-05').earned.some((t) => t.id === 'nobody-left'));
  // The secret rose and cherry, from the save alone.
  r = earnTrophies({ ...r.save, eggs: { rose: true, cherry: true } }, null, '2026-12-07');
  assert.deepEqual(r.earned.map((t) => t.id), ['secrets']);
  // Progress for the shelf.
  const quick = TROPHIES.find((t) => t.id === 'quick');
  assert.deepEqual(quick.progress(save), [3, 100]);
});

test('trophies come back from the save check, and junk is dropped', () => {
  const save = { ...freshSave(), trophies: { 'first-night': '2026-12-05', chain: '2026-12-06' } };
  assert.deepEqual(tidySave(JSON.parse(JSON.stringify(save))), save);
  const t = tidySave({ ...save, trophies: { 'first-night': '2026-12-05', nope: '2026-12-05', chain: 'today', __proto__: { polluted: 1 }, grand: 7 } });
  assert.deepEqual(t.trophies, { 'first-night': '2026-12-05' });
  assert.equal({}.polluted, undefined);
  assert.equal(tidySave({ ...save, trophies: [1] }).trophies, undefined);
});

// ------------------------------------------------- the cloud backup server
// cloud/worker.js against a real SQLite database (Node's own), dressed as
// D1: prepare().bind().first() and batch(), which is all the Worker uses.
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../cloud/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({ sql, args, bind: (...a) => stmt(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, run: async () => db.prepare(sql).run(...args) });
  return {
    db,
    prepare: (sql) => stmt(sql),
    batch: async (list) => {
      db.exec('BEGIN');
      try { const out = list.map((q) => db.prepare(q.sql).run(...q.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
let fakeIp = 0;
function cloudServer() {
  const DB = fakeD1();
  const ip = `198.51.100.${++fakeIp}`; // each test is its own caller
  const waits = [];
  const env = { DB };
  const call = async (method, path, body, headers = {}, base = 'https://backup.example') => {
    const init = { method, headers: { 'CF-Connecting-IP': ip, ...headers } };
    if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
    const r = await cloudWorker.fetch(new Request(base + path, init), env, { waitUntil: (p) => waits.push(p) });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text, headers: r.headers };
  };
  return { DB, env, call, rows: (sql, ...a) => DB.db.prepare(sql).all(...a), settle: () => Promise.all(waits) };
}
const CODE_A = 'K7QF2MXP9WCDHT4R', CODE_B = 'M3NP8QRS2TUV6WXY';
const cloudSaveOf = (over = {}) => ({ ...freshSave(), cash: 120, ...over });

test('the backup server keeps a copy and hands it back, without the cloud code', async () => {
  const s = cloudServer();
  const save = cloudSaveOf({ cloud: { code: CODE_A, on: true, last: 5, sent: 'a'.repeat(32) } });
  assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).status, 404);
  const put = await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: 1000, save });
  assert.deepEqual(put.json, { ok: true, savedAt: 1000 });
  const got = await s.call('GET', '/v1/save/k7qf-2mxp-9wcd-ht4r'); // as a player types it
  assert.equal(got.status, 200);
  assert.equal(got.json.savedAt, 1000);
  assert.deepEqual(got.json.save, cloudSaveOf(), 'the progress comes back, the cloud section does not');
  assert.deepEqual(saveFromData(got.json.save), cloudSaveOf(), 'and it passes the game\'s save check');
  // Nothing in the database holds the code: rows are filed under its hash.
  const all = JSON.stringify([s.rows('SELECT * FROM saves'), s.rows('SELECT * FROM snapshots'), s.rows('SELECT * FROM usage')]);
  assert.ok(!all.includes(CODE_A), 'no code in any table');
  assert.equal(s.rows('SELECT count(*) n FROM snapshots')[0].n, 1, 'one snapshot for the day');
  // The same progress again (only the cloud settings differ) is not written.
  const again = await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: 2000, save: { ...save, cloud: { code: CODE_A, on: true, last: 999 } } });
  assert.equal(again.json.unchanged, true);
  assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).json.savedAt, 1000);
  // Another code is another save: it can't read or change this one.
  await s.call('PUT', '/v1/save/' + CODE_B, { savedAt: 3000, save: cloudSaveOf({ cash: 999 }) });
  assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).json.save.cash, 120);
  assert.equal((await s.call('GET', '/v1/save/' + CODE_B)).json.save.cash, 999);
  await s.settle();
});

test('the backup server treats every value as data, never as SQL', async () => {
  const s = cloudServer();
  const sql = ["' OR '1'='1", "'); DROP TABLE saves;--", "x' UNION SELECT label FROM labels--", "'||(SELECT body FROM saves LIMIT 1)||'", '?1', "%' OR id LIKE '%"];
  const save = cloudSaveOf({ hotel: sql[0], suite: sql, seen: Object.fromEntries(sql.map((q, i) => [q, i])), extra: { deep: sql } });
  s.DB.db.prepare('INSERT INTO labels (id, label) VALUES (?, ?)').run('someone', 'private note');
  assert.equal((await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: 1, save })).status, 200);
  assert.deepEqual((await s.call('GET', '/v1/save/' + CODE_A)).json.save, save, 'it comes back letter for letter');
  assert.equal(s.rows('SELECT count(*) n FROM saves')[0].n, 1);
  assert.equal(s.rows('SELECT count(*) n FROM labels')[0].n, 1, 'the labels table is untouched');
  // The address itself only ever takes a well-formed code, and the labels are not reachable.
  for (const path of ["/v1/save/'OR'1'='1'--AAAAA", '/v1/save/%25%25%25%25%25%25%25%25%25%25%25%25%25%25%25%25', '/v1/labels', '/v1/label/' + CODE_A, '/v1/snapshots/' + CODE_A, '/', '/v1/save/' + CODE_A + '/x']) {
    const r = await s.call('GET', path);
    assert.equal(r.status, 404, path);
    assert.ok(!r.text.includes('private note'));
  }
  assert.equal((await s.call('GET', '/v1/save/O' + CODE_A.slice(1))).status, 400, 'a letter no code has');
  for (const m of ['POST', 'DELETE', 'PATCH']) assert.equal((await s.call(m, '/v1/save/' + CODE_A)).status, 405);
  await s.settle();
});

test('the backup server turns away what is not a save, or is too big', async () => {
  const s = cloudServer();
  const put = (body, headers) => s.call('PUT', '/v1/save/' + CODE_A, body, headers);
  for (const bad of ['hello', '', 'null', '[]', '"x"', { savedAt: 1 }, { savedAt: 1, save: [] }, { savedAt: 1, save: { cash: '1', hotels: { starlite: {} } } },
    { savedAt: 1, save: { cash: 1 } }, { savedAt: 1, save: { cash: 1, hotels: 1 } }, { savedAt: 1, save: { cash: 1, hotels: {} } }, { savedAt: 1, save: { cash: -5, hotels: { starlite: {} } } },
    '{"savedAt":1,"save":{"cash":1e400,"hotels":{"starlite":{}}}}', { savedAt: '1', save: cloudSaveOf() }, { savedAt: null, save: cloudSaveOf() }, { savedAt: 1.5, save: cloudSaveOf() },
    { savedAt: -1, save: cloudSaveOf() }, { savedAt: 1e308, save: cloudSaveOf() }, '{"savedAt":1e999,"save":{"cash":1,"hotels":{"starlite":{}}}}']) {
    assert.equal((await put(bad)).status, 400, JSON.stringify(bad).slice(0, 60));
  }
  assert.equal(s.rows('SELECT count(*) n FROM saves')[0].n, 0, 'none of it was stored');
  // The limit is in bytes: 3-byte letters count three times.
  const padded = (ch, bytes) => { const base = JSON.stringify({ savedAt: 1, save: cloudSaveOf({ pad: '' }) }); const each = new TextEncoder().encode(ch).length; return JSON.stringify({ savedAt: 1, save: cloudSaveOf({ pad: ch.repeat(Math.floor((bytes - base.length) / each)) }) }); };
  assert.equal((await put(padded('a', MAX_BYTES))).status, 200, 'right at the limit');
  assert.equal((await put(padded('a', MAX_BYTES + 2))).status, 413);
  assert.equal((await put(padded('€', MAX_BYTES + 3))).status, 413, 'counted in bytes, not letters');
  assert.equal((await put(padded('€', MAX_BYTES * 2))).status, 413);
  assert.equal((await put('{}', { 'Content-Length': String(MAX_BYTES * 100) })).status, 413, 'a huge upload is refused before it is read');
  assert.ok(new TextEncoder().encode(s.rows('SELECT body FROM saves')[0].body).length <= MAX_BYTES + 256);
  await s.settle();
});

test('the backup server slows one busy address and caps new codes in a day', async () => {
  const s = cloudServer();
  const codeFor = (i) => { const A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; let c = ''; for (let n = i + 31 ** 4, k = 0; k < 16; k++, n = Math.floor(n / 31)) c += A[n % 31]; return c; };
  // Writes: RATE.PUT in ten minutes from one address, then 429.
  let last;
  for (let i = 0; i < RATE.PUT; i++) last = await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: i, save: cloudSaveOf({ cash: i }) });
  assert.equal(last.status, 200);
  const over = await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: 1, save: cloudSaveOf({ cash: 7777 }) });
  assert.equal(over.status, 429);
  assert.ok(over.headers.get('Retry-After'));
  assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).json.save.cash, RATE.PUT - 1, 'the write past the limit changed nothing');
  // Reads have their own count.
  for (let i = 1; i < RATE.GET; i++) assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).status, 200);
  assert.equal((await s.call('GET', '/v1/save/' + CODE_A)).status, 429);
  // Brand-new codes: NEW_CODES_PER_DAY a day across everyone, then "busy".
  // (Each from its own address, as a crowd would be.)
  const crowd = (i) => ({ 'CF-Connecting-IP': `203.0.113.${i % 250}:${i}` });
  const taken = s.rows('SELECT new_saves FROM usage')[0].new_saves;
  assert.equal(taken, 1);
  for (let i = taken; i < NEW_CODES_PER_DAY; i++) assert.equal((await s.call('PUT', '/v1/save/' + codeFor(i), { savedAt: 1, save: cloudSaveOf() }, crowd(i))).status, 200);
  const full = await s.call('PUT', '/v1/save/' + codeFor(5000), { savedAt: 1, save: cloudSaveOf() }, crowd(5000));
  assert.equal(full.status, 429);
  assert.equal(s.rows('SELECT count(*) n FROM saves')[0].n, NEW_CODES_PER_DAY);
  // A player who already has a copy is never turned away for that.
  const mine = await s.call('PUT', '/v1/save/' + codeFor(3), { savedAt: 2, save: cloudSaveOf({ cash: 4321 }) }, crowd(9000));
  assert.equal(mine.status, 200);
  assert.equal((await s.call('GET', '/v1/save/' + codeFor(3), undefined, crowd(9001))).json.save.cash, 4321);
  await s.settle();
});

test('the backup server answers only over HTTPS, as data, and hides its errors', async () => {
  const s = cloudServer();
  const plain = await s.call('GET', '/v1/save/' + CODE_A, undefined, {}, 'http://backup.example');
  assert.equal(plain.status, 400);
  assert.equal(plain.json.error, 'use https');
  await s.call('PUT', '/v1/save/' + CODE_A, { savedAt: 1, save: cloudSaveOf({ note: '<script>alert(1)</script>' }) });
  const got = await s.call('GET', '/v1/save/' + CODE_A, undefined, { Origin: 'https://evil.example' });
  assert.equal(got.headers.get('Content-Type'), 'application/json');
  assert.equal(got.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(got.headers.get('Cache-Control'), 'no-store');
  assert.match(got.headers.get('Content-Security-Policy'), /default-src 'none'/);
  assert.equal(got.headers.get('Access-Control-Allow-Origin'), 'https://latecheckout.longlight.games', 'a stranger\'s page is not let in');
  assert.equal((await s.call('OPTIONS', '/v1/save/' + CODE_A, undefined, { Origin: 'https://evil.example' })).status, 204);
  // A database that fails says "try again later" and nothing about itself.
  s.env.DB = { prepare() { throw new Error('D1_ERROR: no such table: saves at secret/path.js:12'); } };
  const down = await s.call('GET', '/v1/save/' + CODE_A);
  assert.equal(down.status, 503);
  assert.deepEqual(down.json, { error: 'try again later' });
  await s.settle();
});

// Hotels 7 and 8 (December 2026): floors with gaps (a canyon) and extra
// links between floors (ladders, secret passages), routed by planPath.
const CANYON = { gaps: { 1: [[150, 180]], 2: [[150, 180]] }, links: [{ f0: 1, f1: 2, x: 30, kind: 'ladder' }, { f0: 2, f1: 3, x: 30, kind: 'ladder' }] };
// Walks a path from a spot, failing on any walk across a gap; returns where it ends.
const follow = (layout, from, path) => {
  let { f, x } = from;
  for (const seg of path) {
    if (seg.k === 'walk') { assert.ok(canWalk(layout, f, x, seg.x), `no walk across a gap on floor ${f} (${x} to ${seg.x})`); x = seg.x; }
    else if (seg.k === 'lift') { assert.equal(x, layout.shaftX, 'the lift is boarded at the shaft'); f = seg.to; }
    else { assert.equal(seg.from, f, 'a climb starts on the floor she is on'); f = seg.to; }
  }
  return { f, x };
};

test('routes: hotels without gaps or links keep the plain lift route', () => {
  const L = buildLayout([2, 2, 2]);
  assert.deepEqual(planPath(L, { f: 0, x: 100 }, { f: 2, x: 50 }), [{ k: 'walk', x: L.shaftX }, { k: 'lift', to: 2 }, { k: 'walk', x: 50 }]);
  assert.deepEqual(planPath(L, { f: 1, x: 100 }, { f: 1, x: 50 }), [{ k: 'walk', x: 50 }]);
  assert.equal(L.gaps, undefined);
  assert.equal(L.links, undefined);
});

test('routes: across the canyon by the floor that has a bridge, then down the ladder', () => {
  const L = buildLayout([2, 2, 2], [], false, CANYON);
  const room = L.rooms.find((r) => r.id === '101');
  for (const mode of ['lift', 'climb']) {
    const path = planPath(L, { f: 0, x: 283 }, { f: 1, x: room.x }, mode);
    assert.deepEqual(follow(L, { f: 0, x: 283 }, path), { f: 1, x: room.x }, mode);
    assert.ok(path.some((seg) => seg.via === 'ladder'), `${mode}: down the ladder`);
    assert.equal(path.some((seg) => seg.k === 'lift'), mode === 'lift', `${mode}: only the owner rides the lift`);
  }
  // On her own side of the canyon, the plain route.
  const near = L.rooms.find((r) => r.id === '102');
  assert.deepEqual(planPath(L, { f: 0, x: 283 }, { f: 1, x: near.x }), [{ k: 'walk', x: L.shaftX }, { k: 'lift', to: 1 }, { k: 'walk', x: near.x }]);
  // Back from the far side to the lobby.
  assert.deepEqual(follow(L, { f: 1, x: room.x }, planPath(L, { f: 1, x: room.x }, { f: 0, x: 283 })), { f: 0, x: 283 });
});

test('routes: a secret passage beats the lift only when it is on the way', () => {
  const L = buildLayout([3, 3, 3], [], false, { links: [{ f0: 1, f1: 3, x: 30, time: 0.6, kind: 'passage' }] });
  const viaPassage = planPath(L, { f: 3, x: 60 }, { f: 1, x: 90 });
  assert.ok(viaPassage.some((seg) => seg.via === 'passage' && seg.time === 0.6));
  assert.deepEqual(follow(L, { f: 3, x: 60 }, viaPassage), { f: 1, x: 90 });
  const byLift = planPath(L, { f: 3, x: 290 }, { f: 1, x: 290 });
  assert.ok(byLift.some((seg) => seg.k === 'lift') && !byLift.some((seg) => seg.via));
});

test('routes: the owner crosses the canyon in play and never walks over it', () => {
  const s = createShift({ seed: 'canyon', roomsPerFloor: [2, 2, 2], ...CANYON });
  s.schedule = [];
  roomById(s, '101').state = 'dirty';
  queueJob(s, { kind: 'room', id: '101' });
  let sawLadder = false;
  runUntil(s, () => {
    const o = s.owner;
    if (o.climb) sawLadder = true;
    else if (!o.lift || o.lift.phase === 'call') assert.ok(canWalk(s.layout, o.f, o.x, o.x) && !(s.layout.gaps[o.f] || []).some(([a, b]) => o.x > a && o.x < b), 'never standing in the canyon');
    return s.queue.length === 0;
  });
  assert.ok(sawLadder, 'she took the ladder');
  assert.equal(roomById(s, '101').state, 'free');
  // A cancel mid-ladder finishes that rung of the climb rather than dropping her.
  roomById(s, '101').state = 'dirty';
  queueJob(s, { kind: 'rack' });
  queueJob(s, { kind: 'room', id: '101' });
  runUntil(s, () => s.queue.length === 1);
  runUntil(s, () => !!s.owner.climb);
  const to = s.owner.climb.to;
  cancelJob(s, 0);
  runUntil(s, () => !s.owner.climb);
  assert.equal(s.owner.f, to);
});

test('the coast road map: every hotel has a patch, in order up the map', () => {
  for (const k of ALL_HOTEL_KEYS) assert.ok(hasRegion(k), `${k} needs an entry in REGIONS (js/coastmap.js)`);
  for (const n of [5, 8, 10]) {
    const pins = mapPins(n);
    assert.equal(pins.length, n);
    assert.ok(mapHeight(n) > mapHeight(n - 1));
    pins.forEach((p, i) => {
      // Room for the building and its name plate inside the map.
      assert.ok(p.x - 66 >= 0 && p.x + 66 <= MAP_W, `pin ${i} fits across`);
      assert.ok(p.y - 120 > 0 && p.y + 80 < mapHeight(n), `pin ${i} fits down`);
      if (i) assert.ok(p.y < pins[i - 1].y, 'each hotel is north of the one before');
    });
  }
});


test('Chapter 2 guest looks: every River Road guest and guest of honour has one, and each draws cleanly', () => {
  // A stand-in canvas that accepts any drawing call.
  const calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { calls.push(k); for (const v of a) assert.ok(typeof v !== 'number' || Number.isFinite(v), `${String(k)} got a bad number`); }), set: (o, k, v) => { o[k] = v; return true; } });
  const shade = (c) => c;
  for (const k of ALL_HOTEL_KEYS.filter((h) => HOTELS[h].chapter === 2)) {
    for (const t of Object.keys(HOTELS[k].weights)) if (!['family', 'anglers'].includes(t)) assert.ok(RIVER_LOOKS[t], `${t} (at ${k}) has a look`);
    assert.ok(RIVER_LOOKS[RIVER_HONOUR_LOOKS[k]], `${k}'s guest of honour has a look`);
  }
  for (const [id, lk] of Object.entries(RIVER_LOOKS)) {
    for (const role of [0, 1, 2, 3]) for (const kid of [false, true]) {
      const P = { hy: -52, bob: 0, col: '#8d6a9f', role, kid, phase: 1.3, motion: true, skin: lk.skin ? lk.skin('#e8b994') : '#e8b994', ownSkin: '#e8b994', hair: lk.hair ? lk.hair('#3f2f26', 99) : '#3f2f26', C: {}, shade };
      for (const hook of ['back', 'front', 'face', 'head']) lk[hook]?.(ctx, P);
    }
    assert.ok(lk.trousers, `${id} sets trouser colour`);
  }
  assert.ok(calls.length > 500);
});

test('Chapter 2 fix-up: a theme for every pick, restored a step at shifts 3, 6 and 10', () => {
  assert.deepEqual(FIXUP_STEPS, [3, 6, 10]);
  for (const [k, list] of Object.entries(FIXUPS)) {
    assert.equal(list.length, 2, k);
    for (const t of list) for (const part of ['roof', 'wall', 'lobbyWall', 'carpet']) assert.match(themeColours(t.id)?.[part] || '', /^#[0-9a-f]{6}$/, `${k} ${t.id} ${part}`);
  }
  assert.equal(fixupOf({ hotels: { ice: { unlocked: 4 } } }, 'ice'), null); // Chapter 1 never gets one
  const at = (unlocked, cleared, fixup) => fixupOf({ hotels: { grain: { unlocked, cleared } }, fixup }, 'grain');
  assert.deepEqual(at(1), { theme: 'barn', picked: false, step: 0 });
  assert.equal(at(3).step, 0); // shift 3 still to play
  assert.equal(at(4).step, 1);
  assert.equal(at(7, false, { grain: 'wheatgold' }).step, 2);
  assert.deepEqual(at(10, true, { grain: 'wheatgold' }), { theme: 'wheatgold', picked: true, step: 3 });
  const look = lookFor({ hotels: { grain: { unlocked: 4 } }, style: emptyStyle() }, 'grain');
  assert.equal(look.fixup.step, 1);
  assert.equal(lookFor({ hotels: {}, style: emptyStyle() }, 'starlite').fixup, undefined);
});

test('Chapter 2 coach cards: each River Road shortcut, station and Rook trick gets one, only there', () => {
  // Every card that would show now, in order, marking each seen (as main.js does).
  const cards = (s) => {
    const seen = {}, out = [];
    for (let c = nextCoach(s, seen); c; c = nextCoach(s, seen)) {
      seen[`coach-${c.id}`] = true;
      out.push(c.id);
      hintFor(c, s); // the hand's target can be worked out
    }
    return out;
  };
  const inn = (k, n = 1) => { const s = createShift(campaignPlan(k, n)); s.schedule = []; s.stats.arrivals = 0; run(s, 4); return s; };
  // The way round each building, a few seconds in.
  assert.ok(cards(inn('grain')).includes('spout'));
  assert.ok(cards(inn('springs')).includes('zip'));
  assert.ok(cards(inn('railway')).includes('towers'));
  const RIVER_ONLY = ['chute', 'spout', 'zip', 'towers', 'tube', 'signal-box', 'storm-chasers', 'rival', 'rook-coach', 'rook-jam', 'rook-truck', 'rook-cold'];
  for (const k of ['ice', 'treetop', 'castle', 'canyon', 'grand']) assert.deepEqual(cards(inn(k)).filter((id) => RIVER_ONLY.includes(id)), [], k);
  // The supply chute, when a guest wants what it brings.
  const boat = inn('riverboat');
  assert.ok(!cards(boat).includes('chute'));
  occupy(boat, '101', { type: 'canoeists', state: 'request', want: 'lifejacket', wantSince: boat.t });
  assert.ok(cards(boat).includes('chute'));
  // The mail tube, when Maggie carries what someone upstairs is waiting for.
  const yard = inn('roundhouse');
  occupy(yard, '201', { type: 'trainspotters', state: 'request', want: 'towel', wantSince: yard.t });
  assert.ok(!cards(yard).includes('tube'));
  yard.owner.carry.push({ id: 'tw', kind: 'towel' });
  assert.ok(cards(yard).includes('tube'));
  // Storm chasers in the lobby.
  const elev = inn('grain');
  guest(elev, { type: 'stormChasers' });
  assert.ok(cards(elev).includes('storm-chasers'));
  // Rook's shifts: the race, then each trick as it happens.
  const race = startShift(campaignPlan('riverboat', 3));
  race.schedule = [];
  run(race, 3);
  assert.deepEqual(cards(race).filter((id) => id.startsWith('r')), ['rival']);
  race.chute.jammed = true;
  race.rival.doorUntil = race.t + 5;
  const r = race.rooms[0];
  r.broken = 'heat'; // a heat breakdown of the ordinary kind isn't Rook's doing
  assert.deepEqual(cards(race).filter((id) => id.startsWith('rook')), ['rook-jam', 'rook-truck']);
  race.rival.coldAt = race.t;
  assert.ok(cards(race).includes('rook-cold'));
});

test('an undone guest on the stairs still gets back when the line moves up', () => {
  for (const hotel of ['starlite', 'canyon', 'railway']) {
    const s = createShift({ ...campaignPlan(hotel, 2), stars: false });
    s.schedule = [];
    s.stats.arrivals = 0;
    const front = guest(s, { slot: 0 }), p = guest(s, { slot: 1 });
    const r = s.rooms.filter((x) => x.f > 0 && canRoom(s, p, x)).at(-1);
    assert.ok(assignParty(s, p.id, r.id));
    runUntil(s, () => p.climb?.t > 0.3, 10);
    assert.ok(undoLast(s));
    run(s, 0.1);
    assert.ok(p.climb, 'still on the stairs');
    assert.ok(assignParty(s, front.id, r.id)); // the guest in front goes: the line moves up
    runUntil(s, () => p.state === 'lobby', 20);
    assert.equal(p.climb, null, `${hotel}: off the stairs`);
    assert.equal(p.f, 0);
    assert.equal(p.x, s.layout.lobbySlots[0]);
  }
});

test('undo sends a guest back down for as long as they had climbed, half floors too', () => {
  const s = createShift(campaignPlan('canyon', 2));
  s.schedule = [];
  s.parties = [];
  const p = guest(s);
  assert.ok(assignParty(s, p.id, s.rooms.filter((x) => x.f > 0 && canRoom(s, p, x)).at(-1).id));
  runUntil(s, () => p.climb?.t > 0.6, 10);
  const up = p.climb.t;
  assert.ok(undoLast(s));
  assert.ok(Math.abs(runUntil(s, () => !p.climb, 10) - up) < 0.05);
});

test('rooming a guest and taking it back, over and over, doesn’t stop the wait', () => {
  const wait = (undo) => {
    const s = quiet('undo-park');
    const p = guest(s, { type: 'tourist', patience: 30 });
    const r = s.rooms.find((x) => x.f === 2);
    for (let i = 0; i < 60 * 40 && s.parties.includes(p); i++) {
      if (undo && p.state === 'lobby') assignParty(s, p.id, r.id);
      if (undo && p.state === 'toRoom' && s.t - s.undo?.at > 2.5) assert.ok(undoLast(s));
      step(s, DT);
      s.events.length = 0;
    }
    return p.hearts;
  };
  const still = wait(false), parked = wait(true);
  assert.ok(Math.abs(still - parked) < 0.2, `${parked.toFixed(2)} hearts left, ${still.toFixed(2)} by just waiting`);
});

test('a guest who runs out of hearts on the way back from an undo leaves from the lobby', () => {
  const s = quiet('undo-late-heart');
  const p = guest(s, { hearts: 0.2 });
  assignParty(s, p.id, s.rooms.find((x) => x.f === 2).id);
  runUntil(s, () => p.climb?.t > 1, 10);
  assert.ok(undoLast(s));
  run(s, 0.5);
  assert.equal(s.stats.walkouts, 0, 'not on the stairs');
  runUntil(s, () => s.stats.walkouts === 1, 10);
  assert.equal(p.f, 0);
  assert.equal(p.climb, null);
  run(s, 5);
  assert.equal(s.stats.walkouts, 1, 'they walk out once');
});

test('a match that is taken back leaves no Perfect match behind', () => {
  const s = quiet('undo-match');
  const r = s.rooms[0];
  Object.assign(r, { colour: 'plum', mult: 3 });
  s.stats.bestMult = 3;
  const p = guest(s, { colour: 'plum' });
  assignParty(s, p.id, r.id);
  assert.equal(s.stats.bestMult, 4);
  assert.ok(undoLast(s));
  assert.equal(s.stats.bestMult, 3);
});

test('the same progress has the same cloud fingerprint before and after a reload', () => {
  let save = freshSave();
  settingsOf(save);
  for (const n of [1, 2]) {
    save = recordShift(save, 'starlite', n, { score: 900, goal: 300, expert: 700 }).save;
    save = recordStats(save, { stats: { served: 6, walkouts: 0, fastServes: 1, bestChain: 1, guests: { tourist: { served: 6, five: 2 } } }, score: 900, t: 120, goal: 300, expert: 700 }, '2026-12-20');
  }
  save.seen = { 'story-marlow': true, tutorial: ['match', 'drag'] };
  assert.equal(saveFingerprint(tidySave(JSON.parse(JSON.stringify(save)))), saveFingerprint(save));
});

test('a copy sent by 1.51.2.0 still counts as sent after the update', () => {
  // As that version left it: played, so its fields are out of order, and the mark taken over them as they were.
  const text = '{"cash":900,"keys":2,"hotel":"starlite","suite":[],"seen":{},"daily":{},"endless":{},"hotels":{"starlite":{"unlocked":2,"best":{"1":900},"expert":{"1":true},"upgrades":{}}},"stats":{"shifts":1,"served":6},"expertRun":1,"cloud":{"code":"K7QF2MXP9WCDHT4R","on":true,"last":1,"sent":"MARK"}}';
  const mark = '1cfc2d49b2f3df69608903039c9ed905';
  assert.ok(sentAsItStands(text.replace('MARK', mark), mark));
  assert.ok(!sentAsItStands(text.replace('MARK', mark).replace('"cash":900', '"cash":800'), mark), 'changed since');
  assert.ok(!sentAsItStands(text, undefined) && !sentAsItStands(null, mark) && !sentAsItStands('not json', mark));
});

test('a cloud copy another phone has played on with is never sent over', () => {
  const mine = { ...freshSave(), stats: { shifts: 3, served: 20 }, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 1000 } };
  const copy = (savedAt, stats) => ({ savedAt, save: { ...freshSave(), stats } });
  assert.equal(copyIsAhead(copy(2000, { shifts: 8, served: 60 }), mine), true);
  assert.equal(copyIsAhead(copy(2000, { shifts: 2, served: 12 }), mine), false, 'this phone’s own copy, sent as the page closed');
  assert.equal(copyIsAhead(copy(1000, { shifts: 8, served: 60 }), mine), false, 'the copy this phone last sent or restored');
  assert.equal(copyIsAhead(null, mine), false, 'no copy yet');
});

// A small stand-in for the shared saves service: one copy, and the `over` rule.
// These tests run side by side and share one fetch, so they take turns.
let savesTurn = Promise.resolve();
const withSaves = (fn) => (savesTurn = savesTurn.then(() => savesStandIn(fn)));
async function savesStandIn(fn) {
  const real = globalThis.fetch;
  const svc = { copy: null, now: 5000, log: [], beforePut: null, stamp: true };
  const answer = (status, data) => new Response(JSON.stringify(data), { status });
  const stamped = (data, at) => (svc.stamp ? { ...data, receivedAt: at } : data);
  globalThis.fetch = async (url, { method = 'GET', body } = {}) => {
    if (!String(url).startsWith(CLOUD_URL)) return answer(404, {});
    svc.log.push(method);
    if (method === 'GET') return svc.copy ? answer(200, stamped({ savedAt: svc.copy.savedAt, code: svc.copy.code }, svc.copy.at)) : answer(404, {});
    const cut = svc.beforePut;
    svc.beforePut = null;
    await cut?.();
    const { savedAt, code, over } = JSON.parse(body);
    if (svc.copy?.code === code) return answer(200, stamped({ ok: true, unchanged: true }, svc.copy.at));
    const there = svc.copy ? svc.copy.at : 0;
    if (over !== undefined && over !== there) return answer(409, { error: 'another copy is there', receivedAt: there });
    svc.copy = { savedAt, code, at: ++svc.now };
    return answer(200, stamped({ ok: true }, svc.now));
  };
  try { await fn(svc); } finally { globalThis.fetch = real; }
}
const phone = (shifts, cloud = {}) => ({ ...freshSave(), stats: { shifts, served: shifts * 6 }, cloud: { code: 'K7QF2MXP9WCDHT4R', on: true, last: 0, ...cloud } });
const shiftsUp = async (svc) => (await sharedCopy(svc.copy)).save.stats.shifts;

test('two phones saving in the same second: the second is told, and nothing is replaced', () => withSaves(async (svc) => {
  const K = CODE_A;
  const { copy, at } = await sharedLoad(K);
  assert.deepEqual([copy, at], [null, 0], 'none there yet');
  svc.beforePut = () => cloudSave(K, phone(8), 0); // the other phone, between our look and our send
  const done = await cloudSend(K, () => phone(3), at);
  assert.deepEqual(done, { ahead: true, at: svc.copy.at });
  assert.equal(await shiftsUp(svc), 8);
  assert.deepEqual(svc.log, ['GET', 'PUT', 'PUT', 'GET'], 'one more look, no second try');
  // Back up now replaces the copy the player was told about, and no later one.
  svc.beforePut = () => cloudSave(K, phone(9), svc.copy.at);
  assert.equal((await cloudSend(K, () => phone(3), done.at)).ahead, true);
  assert.equal(await shiftsUp(svc), 9);
  assert.equal((await cloudSend(K, () => phone(3), svc.copy.at)).at, svc.copy.at);
  assert.equal(await shiftsUp(svc), 3);
}));

test('this phone’s own copy is never taken for another phone’s', () => withSaves(async (svc) => {
  const K = CODE_A;
  // Stored, but the answer was lost; then a little more play. The old mark is refused, one look, and it goes.
  await cloudSave(K, phone(3), 0);
  assert.equal((await cloudSend(K, () => phone(4), 0)).at, svc.copy.at);
  assert.equal(await shiftsUp(svc), 4);
  // Sent twice: taken as it is.
  assert.equal((await cloudSave(K, phone(4), 0)).at, svc.copy.at);
  // As the page closes: refused, not looked at, nothing replaced.
  svc.log.length = 0;
  await assert.rejects(cloudSend(K, () => phone(5), 1, { leaving: true }), (e) => e.status === 409);
  assert.deepEqual(svc.log, ['PUT']);
  assert.equal(await shiftsUp(svc), 4);
  // Refused every time: it gives up after one more try.
  svc.log.length = 0;
  svc.beforePut = async () => { svc.copy.at = ++svc.now; svc.beforePut = async () => { svc.copy.at = ++svc.now; }; };
  await assert.rejects(cloudSend(K, () => phone(5), svc.copy.at), (e) => e.status === 409);
  assert.deepEqual(svc.log, ['PUT', 'GET', 'PUT']);
}));

test('an answer without the service’s own time sends as before', () => withSaves(async (svc) => {
  svc.stamp = false;
  await cloudSave(CODE_A, phone(2));
  const { copy, at } = await sharedLoad(CODE_A);
  assert.equal(copy.save.stats.shifts, 2);
  assert.equal(at, null);
  assert.equal(JSON.parse(cloudBody('x', 1, at)).over, undefined);
  assert.equal(JSON.parse(cloudBody('x', 1, 0)).over, 0);
  assert.equal((await cloudSend(CODE_A, () => phone(3), at)).at, null);
  assert.equal(await shiftsUp(svc), 3);
  for (const t of ['5', -1, 1.5, 0, null, 1e300]) assert.equal((await sharedCopy({ savedAt: 1, receivedAt: t, code: await backupCode(phone(1)) })).at, null);
}));

test('whose copy it is goes by the service’s clock, and that mark stays on the phone', async () => {
  const mine = phone(3, { last: 9000, at: 50 });
  const copy = (at, shifts) => ({ savedAt: 2000, at, save: phone(shifts) });
  assert.equal(copyIsAhead(copy(60, 8), mine), true, 'the other phone’s clock is slow');
  assert.equal(copyIsAhead(copy(60, 2), mine), false);
  assert.equal(copyIsAhead(copy(50, 8), mine), false, 'the copy this phone last sent or restored');
  assert.equal(tidySave(mine).cloud.at, 50);
  for (const at of ['50', -1, 1.5, 1e300, NaN]) assert.equal('at' in tidySave(phone(3, { at })).cloud, false);
  assert.equal('at' in tidySave(phone(3)).cloud, false, 'an older save has none');
  assert.equal('at' in (await readBackup(await backupCode(mine))).cloud, false, 'never in a backup code or a copy');
  assert.equal(saveFingerprint(mine), saveFingerprint(phone(3)));
  await withSaves(async (svc) => {
    await cloudSave(CODE_A, phone(6), 0);
    assert.equal((await cloudLoad(CODE_A)).at, svc.copy.at, 'Restore keeps it too');
  });
});

test('a cart full of things nobody asked for: the hand shows how to clear it first', () => {
  const s = quiet('full-cart');
  const p = guest(s);
  assignParty(s, p.id, s.rooms[0].id);
  const bags = STEPS.find((x) => x.id === 'bags'), card = STEPS.find((x) => x.id === 'full-cart');
  const rack = hintFor(bags, s);
  assert.ok(!card.when(s, ['room', 'bags']));
  s.owner.carry.push({ id: 991, kind: 'towel' }, { id: 992, kind: 'pillow' });
  const slot = cartSlots(s.rules.cartSlots)[0];
  const on = (h) => h.kind === 'tap' && h.at.x > slot.x && h.at.x < slot.x + slot.size && h.at.y > slot.y && h.at.y < slot.y + slot.size;
  assert.ok(on(hintFor(bags, s)), 'points at the cart, not the rack');
  assert.equal(nextStep(s, ['room', 'bags'])?.id, 'full-cart');
  assert.ok(!nextStep(s, ['room']) || nextStep(s, ['room']).id === 'bags', 'their luggage comes first');
  queueJob(s, { kind: 'bin', itemId: 991 }); // what a tap on the cart does
  assert.deepEqual(hintFor(bags, s), rack, 'back to the rack');
  assert.deepEqual(hintFor(card, s), rack, 'and the new card’s hand goes on there too');
  // A request the same way: the shelf waits until there is room, and what a guest asked for stays.
  const s2 = quiet('full-cart-2');
  occupy(s2, '101', { state: 'request', want: 'towel', wantSince: 0 });
  occupy(s2, '102', { state: 'request', want: 'pillow', wantSince: 0 });
  s2.owner.carry.push({ id: 993, kind: 'pillow' }, { id: 994, kind: 'pillow' });
  assert.ok(!card.when(s2, ['request']), 'both could still be wanted');
  assert.match(heroText(card.text, HEROES.milo), /and he drops/);
});

test('every loop for one special day belongs to a hotel that has that day', async () => {
  const { LAYERS, LAYER_DAY } = await import('../js/audio.js');
  for (const [k, l] of Object.entries(LAYERS)) for (const name of Object.keys(l)) {
    if (k === 'larch') assert.equal(LAYER_DAY[name], undefined, 'the fire and the gondola are heard every day');
    else assert.ok(Object.values(HOTELS[k].specials).includes(LAYER_DAY[name]), `${k} ${name}`);
  }
});

test('the closing comics are owed by the save until they are seen', () => {
  let save = freshSave();
  assert.deepEqual(storiesDue(save), []);
  const last = chapterKeys(1).at(-1);
  save.hotels[last] = { unlocked: 10, best: {}, expert: {}, upgrades: emptyUpgrades() };
  save = recordShift(save, last, 10, { score: 900, goal: 300, expert: 700, stats: { honour: { hotel: last, keepsake: true } } }).save;
  save = tidySave(JSON.parse(JSON.stringify(save))); // closed on the results card, and opened again
  assert.deepEqual(storiesDue(save), [`honour-${last}`, 'ending']);
  save.seen[`story-honour-${last}`] = true;
  assert.deepEqual(storiesDue(save), ['ending']);
  save.seen['story-ending'] = true;
  assert.deepEqual(storiesDue(save), []);
  // The Cup, and the end of Chapter 2.
  save.hotels.railway = { unlocked: 10, best: {}, expert: {}, upgrades: emptyUpgrades(), cleared: true };
  save.ribbons = { railway: { 3: true } };
  assert.deepEqual(storiesDue(save), ['ending-2']);
  save.ribbons.railway[9] = true;
  assert.deepEqual(storiesDue(save), ['cup', 'ending-2']);
});

test('the brief card’s script holds only what a guest can ask for on that shift', () => {
  assert.equal(guestScript('business', requestKinds([])).words, 'A pillow.');
  assert.equal(guestScript('business', requestKinds(['desk'])).words, guestScript('business').words);
  for (const k of HOTEL_KEYS) for (let n = 1; n <= HOTELS[k].shifts; n++) {
    const plan = campaignPlan(k, n), kinds = requestKinds(plan.stations);
    for (const type of plan.mix) for (const { item } of guestScript(type, kinds).icons) assert.ok(kinds.includes(item), `${k} ${n}: ${type} can't ask for ${item}`);
  }
});

test('today’s Daily stays at its hotel once it has been played', () => {
  let save = freshSave();
  save.hotels.marlow = structuredClone(save.hotels.starlite);
  const day = '2026-12-05';
  assert.deepEqual(dailyHotels(save, day), ['starlite', 'marlow'], 'any open hotel before it is played');
  save = tidySave(JSON.parse(JSON.stringify(recordDaily(save, day, 900, 'starlite').save)));
  assert.deepEqual(save.dailyAt, { day, hotel: 'starlite' });
  assert.deepEqual(dailyHotels(save, day), ['starlite'], 'opening another hotel doesn’t move it');
  assert.deepEqual(dailyHotels(save, '2026-12-06'), ['starlite', 'marlow'], 'the next day it can be anywhere again');
  for (const bad of ['x', { day }, { day: 5, hotel: 'starlite' }, { day, hotel: 'grand' }, { day, hotel: { toString: 1 } }]) assert.equal(tidySave({ dailyAt: bad }).dailyAt, undefined);
});

test('a guest roomed again while on the zip line goes on from its far end', () => {
  const s = river('railway');
  const p = guest(s);
  Object.assign(p, { f: 3, x: 132, slot: null, state: 'arriving', back: true });
  p.climb = { from: 3, to: 3, t: 0.1, total: 0.9, via: 'zip', x0: 132, x1: 198 };
  p.path = [{ k: 'climb', from: 3, to: 3, time: 0.9, via: 'zip', x0: 132, x1: 198 }];
  roomById(s, '401').state = 'free';
  assert.ok(assignParty(s, p.id, '401'));
  const [g0, g1] = s.layout.gaps[3][0];
  runUntil(s, () => {
    assert.ok(p.f !== 3 || p.climb || p.x <= g0 || p.x >= g1, `they walk on air at x ${p.x}`);
    return p.state !== 'toRoom';
  }, 60);
  assert.equal(p.f, 4);
});

test('a guest roomed again while still on the stairs after an undo keeps the whole climb', () => {
  const s = quiet('undo-again');
  const r = s.rooms.find((x) => x.f === 2);
  const p = guest(s);
  assignParty(s, p.id, r.id);
  const straight = runUntil(s, () => p.state !== 'toRoom', 30);
  const s2 = quiet('undo-again');
  const p2 = guest(s2);
  assignParty(s2, p2.id, r.id);
  runUntil(s2, () => p2.climb?.t > 0.4, 10);
  assert.ok(undoLast(s2));
  assert.ok(assignParty(s2, p2.id, r.id));
  const again = runUntil(s2, () => p2.state !== 'toRoom', 30);
  assert.ok(again > straight - 1.5, `${again.toFixed(1)} s, ${straight.toFixed(1)} s straight up`);
  assert.equal(p2.f, r.f);
});

test('a goal that the short first rest would move stays as the live game has it', () => {
  // Kelbo, 26 December 2026: guests with a bag keep a full first rest for now,
  // because shortening it moves campaign goals and some Bellwether Dailies.
  assert.equal(startShift(campaignPlan('railway', 1)).goal, 1910);
});

// Keep this last: every test above has run (async ones too) before the count.
await Promise.all(pending);
console.log(`${passed} tests passed`);
