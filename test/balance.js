// Balance check: how a fast bot and slower "human-paced" bots do. Goal and
// expert come from the fast bot's best habit (see js/shift.js), with no
// upgrades. A reaction of 1 s means the bot only acts once a second.
import { step } from '../js/sim.js';
import { startShift } from '../js/shift.js';
import { botTick } from '../js/bot.js';
import { GUEST_KEYS, CURVE_KEYS, HOTELS, HOTEL_KEYS, EXTRA_STATIONS, ENDLESS, ENDLESS_LEVELS, UPGRADES } from '../js/config.js';
import { campaignPlan, endlessPlan, unlockedGuests } from '../js/generator.js';
import { emptyUpgrades, buy } from '../js/upgrades.js';
import { makeHuman } from '../tools/human-bot.js';

const DT = 1 / 60;
const N = 12;
const REACTIONS = [0, 1.0, 2.0];

function play(plan, reaction) {
  const s = startShift(plan);
  let next = 0;
  while (s.phase === 'running' && s.t < 1800) {
    if (s.t >= next) { botTick(s); next = s.t + reaction; }
    step(s, DT);
    s.events.length = 0;
  }
  return s;
}

const pct = (v, of) => `${Math.round((v / of) * 100)}%`;

// The ten Starlite campaign shifts on their fixed seeds.
console.log('Starlite campaign (fixed seeds, no upgrades): score as % of goal at each reaction time');
for (let n = 1; n <= HOTELS.starlite.shifts; n++) {
  const plan = campaignPlan('starlite', n, undefined);
  const row = REACTIONS.map((r) => {
    const s = play(plan, r);
    return `${pct(s.score, s.goal).padStart(5)} (${s.stats.walkouts} out)`;
  });
  const tag = `${n}`.padStart(2) + ` ${plan.curve}${plan.special ? ' + ' + plan.special : ''}`;
  console.log(`  ${tag.padEnd(30)} ${row.join('   ')}`);
}

// Each curve across many seeds, so one lucky seed doesn't hide a hard curve.
console.log(`\nCurves (${N} seeds each, Starlite guests, 2:30, 4 rooms): goal met at each reaction time`);
for (const curve of CURVE_KEYS) {
  const row = REACTIONS.map((r) => {
    let met = 0, walk = 0;
    for (let i = 0; i < N; i++) {
      const s = play({ seed: `bal-${curve}-${i}`, roomsPerFloor: [3, 3], hotel: 'starlite', mix: unlockedGuests('starlite', 10), curve, length: 150 }, r);
      if (s.score >= s.goal) met++;
      walk += s.stats.walkouts;
    }
    return `${met}/${N} (${(walk / N).toFixed(1)} out)`;
  });
  console.log(`  ${curve.padEnd(12)} ${row.join('   ')}`);
}

// Endless: how long each pace of player lasts, unrenovated and fully renovated.
console.log('\nEndless: seconds lasted (mean of 6)');
const full = { stars: { 101: 3, 102: 3, 103: 3, 201: 3, 202: 3, 203: 3 }, lobby: 3, shoes: 3, cart: 2, elevator: 2, opened: ['103', '203'] };
for (const [name, up] of [['as found', emptyUpgrades()], ['renovated', full]]) {
  const row = REACTIONS.map((r) => {
    let t = 0;
    for (let i = 0; i < 6; i++) t += play(endlessPlan('starlite', up, `bal-end-${i}`), r).t;
    return `${Math.round(t / 6)}s`;
  });
  console.log(`  ${name.padEnd(12)} ${row.join('   ')}`);
}

// The fifteen endless boards: each hotel at each level, fully renovated,
// played by the human-like bots from tools/human-bot.js. Start targets for
// "decent": 4 minutes or more in Off-season, 2 to 4 in High season, 1 to
// 2.5 in Peak week.
function renovated(hotelKey) {
  let u = emptyUpgrades();
  const h = HOTELS[hotelKey];
  const rooms = h.roomsPerFloor.flatMap((n, f) => Array.from({ length: n }, (_, r) => `${f + 1}0${r + 1}`));
  for (let changed = true; changed;) {
    changed = false;
    const buys = [...Object.keys(UPGRADES).filter((k) => k !== 'room' && k !== 'star').map((k) => [k]), ...h.boarded.map((id) => ['room', id]), ...rooms.map((id) => ['star', id])];
    for (const [kind, id] of buys) {
      const r = buy(Infinity, u, kind, id, hotelKey);
      if (r.ok) { u = r.upgrades; changed = true; }
    }
  }
  return u;
}
function humanRun(plan, skill, seed) {
  const s = startShift(plan);
  const human = makeHuman(skill, seed);
  while (s.phase === 'running' && s.t < 1800) {
    human.tick(s);
    step(s, DT);
    s.events.length = 0;
  }
  return s;
}
const RUNS = 4;
const SKILL_COLS = ['casual', 'decent', 'good'];
const mmss = (t) => { const r = Math.round(t); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };
console.log(`\nEndless boards, fully renovated: time lasted (mean of ${RUNS}) for ${SKILL_COLS.join(' / ')}`);
console.log(`  ${''.padEnd(12)} ${ENDLESS_LEVELS.map((l) => ENDLESS.levels[l].name.padEnd(24)).join('')}`);
for (const k of HOTEL_KEYS) {
  const up = renovated(k);
  const cells = ENDLESS_LEVELS.map((l) => SKILL_COLS.map((skill) => {
    let t = 0;
    for (let i = 0; i < RUNS; i++) t += humanRun(endlessPlan(k, up, `bal-board-${k}-${l}-${i}`, l), skill, `bal-board-${skill}-${i}`).t;
    return mmss(t / RUNS);
  }).join(' / ').padEnd(24));
  console.log(`  ${k.padEnd(12)} ${cells.join('')}`);
}

console.log('\nTest hotel (all ten guests, 6 rooms)');
const row = REACTIONS.map((r) => {
  let met = 0;
  for (let i = 0; i < N; i++) if ((() => { const s = play({ mode: 'test', seed: 'bal-all' + i, roomsPerFloor: [2, 2, 2], large: ['101', '201', '301'], mix: GUEST_KEYS, stations: EXTRA_STATIONS, pace: 1.5 }, r); return s.score >= s.goal; })()) met++;
  return `${met}/${N}`;
});
console.log(`  goal met ${row.join('   ')}`);
