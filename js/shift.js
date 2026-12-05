// Starts a shift and sets its goal and expert lines. The best possible score
// is estimated by letting a quick bot play the same seed (60% goal, 85%
// expert, per the design doc). Stage 6's generator can refine this.
import { createShift, step, goalsFromBest } from './sim.js';
import { botTick } from './bot.js';

export function estimateBest(opts) {
  const s = createShift(opts);
  const dt = 1 / 30;
  while (s.phase === 'running' && s.t < 900) {
    botTick(s);
    step(s, dt);
    s.events.length = 0;
  }
  return s.score;
}

// Goals are set against the hotel as it starts (no upgrades), so buying
// upgrades makes a shift's goal easier to reach.
export function startShift(opts) {
  const s = createShift(opts);
  Object.assign(s, goalsFromBest(estimateBest({ ...opts, upgrades: undefined })));
  return s;
}
