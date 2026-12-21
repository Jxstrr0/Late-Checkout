// Starts a shift and sets its goal and expert lines. The best possible score
// is estimated by letting a quick bot play the same seed with a few different
// habits and keeping its best run; the goal and expert lines are shares of
// that (design doc, "Shift generator"; the shares are in SHIFT, config.js).
import { createShift, step, goalsFromBest } from './sim.js';
import { botTick, HABITS } from './bot.js';
import { SHIFT, HOTELS, SPECIALS } from './config.js';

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
  Object.assign(s, goalsFromBest(estimateBest(base), goalShare(plan), expertShare(plan)));
  return s;
}

// How far through its hotel a campaign shift is: 0 on the first, 1 on the last.
function through(plan) {
  const last = HOTELS[plan.hotel].shifts;
  return (Math.min(Math.max(plan.shiftNo || 1, 1), last) - 1) / Math.max(1, last - 1);
}

// The Expert line's share of the best score: it climbs across a hotel's
// shifts too (SHIFT.campaignExpert).
export function expertShare(plan) {
  if (plan.mode !== 'campaign' || !HOTELS[plan.hotel]) return SHIFT.expertShare;
  const [a, b] = SHIFT.campaignExpert;
  return a + (b - a) * through(plan);
}

// The goal's share of the best score. Campaign goals rise across each
// hotel's shifts (SHIFT.campaignGoal, or the hotel's own `goal`), from gentle
// on shift 1 to firmer on the last; Hard mode has its own steeper ramp
// (SHIFT.hard.goal) everywhere; the test hotel is gentler; everything else
// uses goalShare.
export function goalShare(plan) {
  if (plan.mode === 'campaign' && HOTELS[plan.hotel]) {
    const [a, b] = plan.hard ? SHIFT.hard.goal : HOTELS[plan.hotel].goal || SHIFT.campaignGoal;
    // A special can ease its own shift's goal (goalEase in SPECIALS): the
    // River Road fog slows the lift for a casual player more than for the
    // goal robot.
    return (a + (b - a) * through(plan)) * (SPECIALS[plan.special]?.goalEase ?? 1);
  }
  if (plan.mode === 'test') return SHIFT.testGoal;
  return SHIFT.goalShare;
}
