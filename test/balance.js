// Balance check: how a fast bot and slower "human-paced" bots do. Goal and
// expert come from the fast bot's best habit (see js/shift.js), with no
// upgrades. A reaction of 1 s means the bot only acts once a second.
import { step } from '../js/sim.js';
import { startShift } from '../js/shift.js';
import { botTick } from '../js/bot.js';
import { GUEST_KEYS, CURVE_KEYS, HOTELS, EXTRA_STATIONS } from '../js/config.js';
import { campaignPlan, endlessPlan, unlockedGuests } from '../js/generator.js';
import { emptyUpgrades } from '../js/upgrades.js';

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

console.log('\nTest hotel (all ten guests, 6 rooms)');
const row = REACTIONS.map((r) => {
  let met = 0;
  for (let i = 0; i < N; i++) if ((() => { const s = play({ mode: 'test', seed: 'bal-all' + i, roomsPerFloor: [2, 2, 2], large: ['101', '201', '301'], mix: GUEST_KEYS, stations: EXTRA_STATIONS, pace: 1.5 }, r); return s.score >= s.goal; })()) met++;
  return `${met}/${N}`;
});
console.log(`  goal met ${row.join('   ')}`);
