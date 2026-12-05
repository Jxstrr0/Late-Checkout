// A greedy player used by the tests and to estimate each shift's best score.
// Each tick it keeps two jobs queued, picking the most urgent one (fewest
// hearts left) and preferring jobs on the floor it will already be on.
import { assignParty, queueJob, itemNeeded, targetPos, canRoom, guestOf, isNoisy, partyById } from './sim.js';
import { RULES } from './config.js';

// Habits: how much a floor of travel is worth in hearts of urgency, and how
// many jobs to keep queued. Goal estimates try a few and keep the best.
export const HABITS = [
  { floorCost: 0.6, depth: 2 },
  { floorCost: 0.25, depth: 2 },
  { floorCost: 1.2, depth: 3 },
];

export function botTick(s, habits = HABITS[0]) {
  // Room waiting parties, colour matches first.
  for (const p of s.parties.filter((p) => p.state === 'lobby' || p.state === 'arriving')) {
    const r = pickRoom(s, p);
    if (r) assignParty(s, p.id, r.id);
  }
  if (s.queue.length >= habits.depth) return;
  const job = bestJob(s, habits.floorCost);
  if (job) queueJob(s, job);
}

// Best free room: allowed, away from noise for light sleepers (and away from
// light sleepers for tour groups), colour match preferred.
function pickRoom(s, p) {
  const g = guestOf(p);
  const sleeperNext = (r) => s.neighbours[r.id].some((id) => {
    const q = partyById(s, s.rooms.find((x) => x.id === id).partyId);
    return q && guestOf(q).lightSleeper;
  });
  const noisyNext = (r) => s.neighbours[r.id].some((id) => isNoisy(s, id));
  const score = (r) => (r.colour === p.colour ? 0 : 1) + (g.lightSleeper && noisyNext(r) ? 3 : 0) + (g.noisy && sleeperNext(r) ? 3 : 0);
  const free = s.rooms.filter((r) => canRoom(s, p, r)).sort((a, b) => score(a) - score(b));
  return free[0] || null;
}

function bestJob(s, floorCost) {
  const o = s.owner;
  const q = s.queue;
  const lastFloor = q.length ? targetPos(s, q[q.length - 1].target).f : o.f;
  const queuedRoom = (id) => q.some((j) => j.target.kind === 'room' && j.target.id === id);
  const partyIn = (r) => s.parties.find((p) => p.id === r.partyId);
  const fetches = q.filter((j) => j.target.kind === 'rack' || j.target.kind === 'linen').length;
  const binQueued = q.some((j) => j.target.kind === 'bin');
  const discards = binQueued ? 1 : 0;
  const free = s.rules.cartSlots - o.carry.length - fetches + discards;
  const out = [];
  const add = (target, urgency) => out.push({ target, score: urgency + floorCost * Math.abs(targetPos(s, target).f - lastFloor) });

  const junk = o.carry.find((i) => !itemNeeded(s, i));
  if (junk && !binQueued) add({ kind: 'bin', itemId: junk.id }, free <= 0 ? 0 : 4);

  for (const r of s.rooms) {
    if (queuedRoom(r.id)) continue;
    const p = partyIn(r);
    if (p) {
      const bag = p.bagsLeft > 0 && o.carry.some((i) => i.kind === 'bag' && i.partyId === p.id);
      const linen = p.state === 'request' && o.carry.some((i) => i.kind === p.want);
      if (bag || linen) add({ kind: 'room', id: r.id }, p.hearts - 1);
      else if (p.state === 'checkout') add({ kind: 'room', id: r.id }, p.hearts - 0.5);
    } else if (r.state === 'dirty') {
      const waiting = s.parties.some((p) => p.state === 'lobby');
      const freeRooms = s.rooms.some((x) => x.state === 'free');
      add({ kind: 'room', id: r.id }, waiting && !freeRooms ? 2.5 : 5.5);
    }
  }

  if (free > 0) {
    const rackQueued = q.filter((j) => j.target.kind === 'rack').length;
    const bag = s.rack[rackQueued];
    if (bag) {
      const owner = s.parties.find((p) => p.id === bag.partyId);
      add({ kind: 'rack' }, (owner?.hearts ?? 5) - 0.5);
    }
    // Linen: what guests are asking for now, then what they will ask for next.
    const onCart = (k) => o.carry.filter((i) => i.kind === k).length + q.filter((j) => j.target.kind === 'linen' && j.target.item === k).length;
    for (const k of ['towel', 'pillow']) {
      const askers = s.parties.filter((p) => p.state === 'request' && p.want === k);
      const soon = s.parties.filter((p) => p.state === 'resting' && p.requestsLeft[0] === k).length;
      if (askers.length > onCart(k)) add({ kind: 'linen', item: k }, Math.min(...askers.map((p) => p.hearts)) - 0.5);
      else if (askers.length + soon > onCart(k)) add({ kind: 'linen', item: k }, 5);
    }
  }
  out.sort((a, b) => a.score - b.score);
  return out[0]?.target || null;
}
