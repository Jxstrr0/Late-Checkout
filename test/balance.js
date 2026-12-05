// Balance check: how a fast bot and a slower "human-paced" bot do.
import { step } from '../js/sim.js';
import { startShift as createShift } from '../js/shift.js';
import { botTick } from '../js/bot.js';
const DT = 1 / 60;
for (const reaction of [0, 1.0, 2.0]) {
  let tot = { score: 0, walk: 0, n: 0, goal: 0, exp: 0, met: 0, expert: 0, hearts: 0, served: 0 };
  for (let i = 0; i < 30; i++) {
    const s = createShift({ seed: 'bal' + i });
    let next = 0;
    while (s.phase === 'running' && s.t < 900) {
      if (s.t >= next) { botTick(s); next = s.t + reaction; }
      step(s, DT);
      for (const e of s.events) if (e.tip) { tot.hearts += e.pts; }
      s.events.length = 0;
    }
    tot.score += s.score; tot.walk += s.stats.walkouts; tot.n += s.stats.arrivals; tot.goal += s.goal; tot.exp += s.expert;
    tot.served += s.stats.served; if (s.score >= s.goal) tot.met++; if (s.score >= s.expert) tot.expert++;
  }
  const k = 30;
  console.log(`reaction ${reaction}s: score ${(tot.score/k)|0} goal ${(tot.goal/k)|0} expert ${(tot.exp/k)|0} parties ${(tot.n/k).toFixed(1)} walkouts ${(tot.walk/k).toFixed(1)} avg tip ${(tot.hearts/tot.served).toFixed(0)} | goal met ${tot.met}/30 expert ${tot.expert}/30`);
}
