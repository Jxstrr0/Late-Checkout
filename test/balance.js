// Balance check: how a fast bot and slower "human-paced" bots do on a few
// kinds of shift. Goal and expert come from the fast bot (see js/shift.js).
import { step } from '../js/sim.js';
import { startShift } from '../js/shift.js';
import { botTick } from '../js/bot.js';
import { HOTEL_GUESTS, GUEST_KEYS } from '../js/config.js';

const DT = 1 / 60;
const N = 20;
const KINDS = [
  ['Starlite shift 1 (Tourists)', { roomsPerFloor: [2, 2], mix: ['tourist'] }],
  ['Starlite shifts 2+ (three types)', { roomsPerFloor: [2, 2], mix: HOTEL_GUESTS[0] }],
  ['Test hotel (all ten, 6 rooms)', { roomsPerFloor: [2, 2, 2], mix: GUEST_KEYS }],
];
for (const [name, opts] of KINDS) {
  console.log(name);
  for (const reaction of [0, 1.0, 2.0]) {
    const tot = { score: 0, walk: 0, n: 0, goal: 0, exp: 0, met: 0, expert: 0 };
    for (let i = 0; i < N; i++) {
      const s = startShift({ ...opts, seed: 'bal' + i });
      let next = 0;
      while (s.phase === 'running' && s.t < 900) {
        if (s.t >= next) { botTick(s); next = s.t + reaction; }
        step(s, DT);
        s.events.length = 0;
      }
      tot.score += s.score; tot.walk += s.stats.walkouts; tot.n += s.stats.arrivals;
      tot.goal += s.goal; tot.exp += s.expert;
      if (s.score >= s.goal) tot.met++;
      if (s.score >= s.expert) tot.expert++;
    }
    const a = (k) => Math.round(tot[k] / N);
    console.log(`  reaction ${reaction}s: score ${a('score')} goal ${a('goal')} expert ${a('exp')} parties ${(tot.n / N).toFixed(1)} walkouts ${(tot.walk / N).toFixed(1)} | goal met ${tot.met}/${N} expert ${tot.expert}/${N}`);
  }
}
