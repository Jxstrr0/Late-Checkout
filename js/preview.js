// The brief card's "Checking in" row: who is coming this shift, one head
// per guest type, most common first, with a count. Pure (no DOM), so the
// tests can hold it against the shift's schedule.
//
// Campaign seeds are fixed and the Daily Shift is the same for everyone, so
// the counts are fair to show. Endless mode shows who can turn up, without
// counts. The Critic passes for a Tourist here as everywhere, and a star
// guest is counted as their own type (the star stays a surprise).
import { GUESTS, RULES } from './config.js';

const shown = (type) => GUESTS[type]?.looksLike || type;

// s = a shift from createShift/startShift. Returns [{ type, count, big }],
// count null in endless mode; big = a party that needs a large room here.
export function guestPreview(s) {
  const plan = s.plan || {};
  const order = [...new Set((plan.mix || s.mix || []).map(shown))];
  const big = (type) => !!s.sizeRule && GUESTS[type].size[0] >= RULES.bigParty;
  if (plan.endless || s.endless) return order.map((type) => ({ type, count: null, big: big(type) }));
  const counts = new Map();
  for (const a of s.schedule) counts.set(shown(a.type), (counts.get(shown(a.type)) || 0) + 1);
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : order.length);
  return [...counts]
    .map(([type, count]) => ({ type, count, big: big(type) }))
    .sort((a, b) => b.count - a.count || rank(a.type) - rank(b.type));
}
