// Starts a shift and sets its goal and expert lines. The best possible score
// is estimated by letting a quick bot play the same seed with a few different
// habits and keeping its best run; the goal is 60% of that and expert 85%
// (design doc, "Shift generator").
import { createShift, step, goalsFromBest } from './sim.js';
import { botTick, HABITS } from './bot.js';
import { SHIFT } from './config.js';

export function botScore(plan, habits = HABITS[0], dt = 1 / 30) {
  const s = createShift(plan);
  while (s.phase === 'running' && s.t < 900) {
    botTick(s, habits);
    step(s, dt);
    s.events.length = 0;
  }
  return s.score;
}

// The bot runs take a moment (three whole shifts are played), and the same
// plan always gives the same answer, so the last few answers are kept: Retry
// and Restart then start at once.
const bestSeen = new Map();
export function estimateBest(plan, runs = SHIFT.estimateRuns) {
  const key = `${runs}|${JSON.stringify(plan)}`;
  if (!bestSeen.has(key)) {
    if (bestSeen.size >= 8) bestSeen.delete(bestSeen.keys().next().value); // drop the oldest
    bestSeen.set(key, Math.max(...HABITS.slice(0, runs).map((h) => botScore(plan, h))));
  }
  return bestSeen.get(key);
}

// Goals are set against the hotel as it starts (no upgrades), so buying
// upgrades makes a shift's goal easier to reach. The Daily Shift's plan
// carries its own fixed upgrades, the same for every player. Endless mode
// has no goal: the line to beat is the player's best.
export function startShift(plan) {
  const s = createShift(plan);
  if (plan.endless) {
    Object.assign(s, { best: 0, goal: null, expert: null });
    return s;
  }
  // Star guests are left out of the estimate, so a star is always a bonus.
  const base = plan.mode === 'daily' ? { ...plan, stars: false } : { ...plan, upgrades: undefined, stars: false };
  Object.assign(s, goalsFromBest(estimateBest(base)));
  return s;
}
