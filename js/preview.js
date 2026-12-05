// The brief card's "Checking in" row: who is coming this shift, one head
// per guest type, most common first, with a count. Pure (no DOM), so the
// tests can hold it against the shift's schedule.
//
// Campaign seeds are fixed and the Daily Shift is the same for everyone, so
// the counts are fair to show. Endless mode shows who can turn up, without
// counts. The Critic passes for a Tourist here as everywhere, and a star
// guest is counted as their own type (the star stays a surprise).
import { GUESTS } from './config.js';

const shown = (type) => GUESTS[type]?.looksLike || type;

// s = a shift from createShift/startShift. Returns [{ type, count }], count
// null in endless mode.
export function guestPreview(s) {
  const plan = s.plan || {};
  const order = [...new Set((plan.mix || s.mix || []).map(shown))];
  if (plan.endless || s.endless) return order.map((type) => ({ type, count: null }));
  const counts = new Map();
  for (const a of s.schedule) counts.set(shown(a.type), (counts.get(shown(a.type)) || 0) + 1);
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : order.length);
  return [...counts]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || rank(a.type) - rank(b.type));
}
