// Picks the 50 campaign seeds (design doc: "50 fixed seeds, picked from the
// generator and play-checked"). For every hotel and shift it tries several
// candidate seeds and play-checks each with bots that react only every 1 s
// and every 2 s, standing in for human players. A seed passes when the 2 s
// bot still meets the goal and the 1 s bot loses few guests; among passing
// seeds it keeps the one whose difficulty sits closest to a target that
// tightens across each hotel's ten shifts. On a shift 10 the 1 s bot must
// also earn the guest of honour's keepsake, and one where the 2 s bot earns
// it as well is preferred. Writes js/seeds.js.
//
//   node tools/pick-seeds.js            (all hotels)
//   node tools/pick-seeds.js starlite   (one hotel; others keep their seeds)
import { writeFileSync } from 'node:fs';
import { createShift, step, goalsFromBest } from '../js/sim.js';
import { estimateBest, goalShare } from '../js/shift.js';
import { botTick } from '../js/bot.js';
import { HOTELS, HOTEL_KEYS } from '../js/config.js';
import { campaignPlan } from '../js/generator.js';
import { CAMPAIGN_SEEDS } from '../js/seeds.js';

const CANDIDATES = 10;
// Seeds the bots here pass but tools/campaign-check.js found a step harder
// than the shifts around them for a casual player. Never picked again.
const REJECTED = new Set(['stillwater-2-3', 'larch-3-4']);
const DT = 1 / 30;

function play(plan, reaction) {
  const s = createShift(plan);
  let next = 0;
  while (s.phase === 'running' && s.t < 1500) {
    if (s.t >= next) { botTick(s); next = s.t + reaction; }
    step(s, DT);
    s.events.length = 0;
  }
  return s;
}

// The slow bot should clear shift 1 with room to spare and shift 10 only just.
const target = (n) => 1.5 - (0.35 * (n - 1)) / 9;
const maxWalkouts = (n) => 2 + Math.floor(n / 4);

const only = process.argv[2];
const out = structuredClone(CAMPAIGN_SEEDS);
const report = [];
for (const h of HOTEL_KEYS) {
  if (only && h !== only) continue;
  out[h] = {};
  for (let n = 1; n <= HOTELS[h].shifts; n++) {
    let best = null;
    for (let k = 0; k < CANDIDATES; k++) {
      const seed = k === 0 ? `${h}-${n}` : `${h}-${n}-${k}`;
      if (REJECTED.has(seed)) continue;
      const plan = { ...campaignPlan(h, n, undefined, seed), upgrades: undefined };
      const { goal } = goalsFromBest(estimateBest(plan), goalShare(plan));
      const slow = play(plan, 2);
      const mid = play(plan, 1);
      const ratio = slow.score / Math.max(1, goal);
      // A shift 10 also needs its guest of honour's keepsake to be in reach:
      // the 1 s bot (which serves them first) sends them home happy.
      const pass = ratio >= 1 && mid.stats.walkouts <= maxWalkouts(n) && (!plan.honour || !!mid.stats.honour?.keepsake);
      const miss = Math.abs(ratio - target(n));
      // Better still if the 2 s bot earns it too (a slower player can).
      const keep = !plan.honour || !!slow.stats.honour?.keepsake;
      const c = { seed, curve: plan.curve, goal, ratio, walk: mid.stats.walkouts, pass, miss, keep };
      const better = !best || (c.pass && !best.pass) || (c.pass === best.pass && (c.pass ? (c.keep && !best.keep) || (c.keep === best.keep && c.miss < best.miss) : c.ratio > best.ratio));
      if (better) best = c;
    }
    out[h][n] = best.seed;
    const line = `${h} ${String(n).padStart(2)}  ${best.seed.padEnd(16)} ${best.curve.padEnd(10)} goal ${String(best.goal).padStart(5)}  slow bot ${Math.round(best.ratio * 100)}% of goal (target ${Math.round(target(n) * 100)}%)  1 s bot walkouts ${best.walk}${best.pass ? '' : '  (no candidate passed)'}`;
    report.push(line);
    console.log(line);
  }
}

const body = JSON.stringify(out, null, 2).replace(/"([a-z]+)":/g, '$1:').replace(/"(\d+)":/g, '$1:').replace(/"/g, "'");
writeFileSync(new URL('../js/seeds.js', import.meta.url), `// Campaign seeds, written by tools/pick-seeds.js: picked from the generator
// and play-checked by bots reacting every 1 s and 2 s. Rerun the tool after
// changing rules or tuning numbers, then check the whole campaign with
// tools/campaign-check.js; a seed it finds out of step goes on REJECTED in
// tools/pick-seeds.js. Then play-check by hand.
export const CAMPAIGN_SEEDS = ${body};
`);
