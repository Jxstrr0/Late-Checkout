// A greedy player used by the tests and to estimate each shift's best score.
// Each tick it keeps two jobs queued, picking the most urgent one (fewest
// hearts left) and preferring jobs on the floor it will already be on.
import { assignParty, queueJob, itemNeeded, targetPos, canRoom, bigParty, guestOf, isNoisy, partyById, deskCallers, tubeSend } from './sim.js';
import { RULES, UPSTAIRS_ITEMS } from './config.js';

// Habits: how much a floor of travel is worth in hearts of urgency, and how
// many jobs to keep queued. Goal estimates try a few and keep the best.
export const HABITS = [
  { floorCost: 0.6, depth: 2 },
  { floorCost: 0.25, depth: 2 },
  { floorCost: 1.2, depth: 3 },
];

// A guest of honour's jobs jump ahead as if they had this many hearts fewer
// (their keepsake is worth it; the play-check bot scales it by awareness).
export const HONOUR_PRIORITY = 2;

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
  // Keep large rooms for big parties: a small party takes a large room only
  // when no small one is free.
  const free = s.rooms.filter((r) => canRoom(s, p, r));
  const smallFree = free.some((r) => !r.large);
  const hog = (r) => (!bigParty(s, p) && r.large && smallFree ? 1.5 : 0);
  const score = (r) => (r.colour === p.colour ? 0 : 1) + (g.lightSleeper && noisyNext(r) ? 3 : 0) + (g.noisy && sleeperNext(r) ? 3 : 0) + hog(r);
  free.sort((a, b) => score(a) - score(b));
  return free[0] || null;
}

function bestJob(s, floorCost) {
  const o = s.owner;
  const q = s.queue;
  const lastFloor = q.length ? targetPos(s, q[q.length - 1].target).f : o.f;
  const queuedRoom = (id) => q.some((j) => j.target.kind === 'room' && j.target.id === id);
  const queued = (kind) => q.filter((j) => j.target.kind === kind).length;
  const has = (kind) => o.carry.some((i) => i.kind === kind);
  const partyIn = (r) => s.parties.find((p) => p.id === r.partyId);
  const fetches = q.filter((j) => j.target.kind === 'rack' || j.target.kind === 'linen').length;
  const binQueued = q.some((j) => j.target.kind === 'bin');
  const discards = binQueued ? 1 : 0;
  const free = s.rules.cartSlots - o.carry.length - fetches + discards;
  const out = [];
  // A guest of honour comes first: their hearts count as fewer than they are.
  const pri = (p) => p.hearts - (p.honour ? HONOUR_PRIORITY : 0);
  const add = (target, urgency) => out.push({ target, score: urgency + floorCost * Math.abs(targetPos(s, target).f - lastFloor) });

  const junk = o.carry.find((i) => !itemNeeded(s, i));
  if (junk && !binQueued) add({ kind: 'bin', itemId: junk.id }, free <= 0 ? 0 : 4);

  for (const r of s.rooms) {
    if (queuedRoom(r.id) || s.tube?.flight?.roomId === r.id) continue; // a capsule is on its way up
    const p = partyIn(r);
    if (p) {
      const bag = p.bagsLeft > 0 && o.carry.some((i) => i.kind === 'bag' && i.partyId === p.id);
      const linen = p.state === 'request' && o.carry.some((i) => i.kind === p.want);
      const fix = r.broken && has('toolbox');
      if (bag || linen || fix) add({ kind: 'room', id: r.id }, pri(p) - 1);
      else if (p.state === 'checkout') add({ kind: 'room', id: r.id }, pri(p) - 0.5);
    } else if (r.broken && has('toolbox')) {
      add({ kind: 'room', id: r.id }, 4);
    } else if (r.state === 'dirty' && r.sandy && !broomFor(s)) {
      continue; // the broom first (sweepJobs)
    } else if (r.state === 'dirty') {
      const waiting = s.parties.some((p) => p.state === 'lobby');
      const freeRooms = s.rooms.some((x) => x.state === 'free');
      add({ kind: 'room', id: r.id }, waiting && !freeRooms ? 2.5 : 5.5);
    }
  }

  // Front desk: answer calls (no cart slot needed).
  const callers = deskCallers(s);
  if (callers.length > queued('desk')) add({ kind: 'desk' }, pri(callers[queued('desk')]) - 1);

  // Kitchen: order when meals are wanted beyond what is cooking or ready, and
  // collect from the pass when someone is waiting.
  if (s.stations.has('kitchen') && !queued('kitchen')) {
    const k = s.kitchen;
    const askers = s.parties.filter((p) => p.state === 'request' && p.want === 'meal');
    const supply = o.carry.filter((i) => i.kind === 'meal').length + k.pass + (k.cooking ? 1 : 0);
    const urgent = askers.length ? Math.min(...askers.map(pri)) : 5;
    if (!k.cooking && k.pass < RULES.passMax && askers.length > supply) add({ kind: 'kitchen' }, urgent - 1.5);
    else if (free > 0 && (k.pass > 0 || k.cooking) && askers.length > o.carry.filter((i) => i.kind === 'meal').length) add({ kind: 'kitchen' }, urgent - 0.5);
  }

  // Coffee bar: a cup for the least patient party in the lobby.
  if (s.stations.has('coffee')) {
    const low = s.parties.filter((p) => (p.state === 'lobby' || p.state === 'arriving') && p.hearts < 3).sort((a, b) => a.hearts - b.hearts)[0];
    const pouring = q.some((j) => j.target.kind === 'party');
    if (low && has('coffee') && !pouring) add({ kind: 'party', id: low.id }, pri(low) - 0.5);
    else if (low && free > 0 && !has('coffee') && !queued('coffee')) add({ kind: 'coffee' }, pri(low));
  }

  // Maintenance: fetch the toolbox for a broken room.
  if (s.stations.has('maintenance') && !has('toolbox') && !queued('tools') && free > 0) {
    const broken = s.rooms.filter((r) => r.broken);
    if (broken.length) {
      const hearts = broken.map((r) => (partyIn(r) ? pri(partyIn(r)) : 5));
      add({ kind: 'tools' }, Math.min(...hearts) - 0.5);
    }
  }

  if (free > 0) {
    const rackQueued = q.filter((j) => j.target.kind === 'rack').length;
    const bag = s.rack[rackQueued];
    if (bag) {
      const owner = s.parties.find((p) => p.id === bag.partyId);
      add({ kind: 'rack' }, (owner ? pri(owner) : 5) - 0.5);
    }
    // Linen: only what guests are asking for now. The bot sees what a player
    // sees, so it can't fetch a towel before anyone has asked for one; the
    // goals it sets stay within reach of someone playing from the screen.
    const onCart = (k) => o.carry.filter((i) => i.kind === k).length + q.filter((j) => j.target.kind === 'linen' && j.target.item === k).length;
    for (const k of pickups(s)) {
      const askers = s.parties.filter((p) => p.state === 'request' && p.want === k);
      if (askers.length > onCart(k)) add({ kind: 'linen', item: k }, Math.min(...askers.map(pri)) - 0.5);
    }
  }
  laundryAndDoorCoffee(s, add, free, pri);
  sweepJobs(s, add, free);
  shortcutJobs(s, add, free, pri);
  out.sort((a, b) => a.score - b.score);
  return out[0]?.target || idleBasket(s) || null;
}

// The Grand's two newer asks, shared with the play-check bot: coffee carried
// to a door (the Novelist), and the laundry's two trips (the Gala couple):
// collect the garment at the door, load the press, take it off the rail,
// bring it back. add(target, urgency) as in bestJob; free = cart slots
// left after queued fetches.
export function laundryAndDoorCoffee(s, add, free, pri = (p) => p.hearts) {
  const o = s.owner;
  const q = s.queue;
  const queuedRoom = (id) => q.some((j) => j.target.kind === 'room' && j.target.id === id);
  if (s.stations.has('coffee')) {
    const askers = s.parties.filter((p) => p.state === 'request' && p.want === 'coffee');
    const cups = o.carry.filter((i) => i.kind === 'coffee').length + q.filter((j) => j.target.kind === 'coffee').length;
    if (askers.length > cups && free > 0) add({ kind: 'coffee' }, Math.min(...askers.map(pri)) - 0.5);
  }
  const L = s.laundry;
  if (!L) return;
  for (const p of s.parties) {
    if (p.state !== 'request' || p.want !== 'pressing' || queuedRoom(p.roomId)) continue;
    if (!p.garment && free > 0) add({ kind: 'room', id: p.roomId }, pri(p) - 1);
    else if (p.garment === 'ready' && o.carry.some((i) => i.kind === 'garment' && i.partyId === p.id)) add({ kind: 'room', id: p.roomId }, pri(p) - 1);
  }
  if (q.some((j) => j.target.kind === 'press')) return;
  const toLoad = o.carry.some((i) => i.kind === 'garment' && s.parties.find((p) => p.id === i.partyId)?.garment === 'out');
  const waiting = L.rail.map((g) => ((p) => (p ? pri(p) : 5))(s.parties.find((q) => q.id === g.partyId)));
  if (toLoad && !L.pressing) add({ kind: 'press' }, 2.5);
  else if (waiting.length && free > 0) add({ kind: 'press' }, Math.min(...waiting) - 0.5);
}

// What can be picked up like linen on this shift: towels and pillows, and
// the beach shack's aloe and buckets where it is open (the broom is
// fetched by sweepJobs).
export const pickups = (s) => ['towel', 'pillow', ...Object.entries(UPSTAIRS_ITEMS).flatMap(([st, items]) => (s.stations.has(st) ? items.filter((k) => k !== 'broom') : []))];

// Chapter 2's shortcuts, shared with the play-check bot: free a jammed chute
// or tube; fetch from the supply chute's hatch in the lobby (a short wait,
// but no ride up to the deck locker) when one of its items is wanted; send
// a wanted item up the mail tube instead of carrying it. add, free and pri
// as in bestJob; use = whether the player thinks of the tube at all.
export function shortcutJobs(s, add, free, pri = (p) => p.hearts, use = true) {
  const q = s.queue;
  const queued = (kind) => q.some((j) => j.target.kind === kind);
  for (const what of ['chute', 'tube']) if (s[what]?.jammed && !queued(what)) add({ kind: what }, 3.5);
  const C = s.chute;
  if (C && !C.jammed && free > 0 && !queued('chute')) {
    const onCart = (k) => s.owner.carry.filter((i) => i.kind === k).length + q.filter((j) => j.target.kind === 'linen' && j.target.item === k).length;
    const askers = s.parties.filter((p) => p.state === 'request' && C.items.includes(p.want) && s.parties.filter((x) => x.state === 'request' && x.want === p.want).length > onCart(p.want));
    if (askers.length) add({ kind: 'chute' }, Math.min(...askers.map(pri)) - 0.3);
  }
  const T = s.tube;
  if (use && T && !T.jammed && !T.flight && !queued('tube')) {
    const send = tubeSend(s);
    const p = send && partyById(s, send.partyId);
    if (p && !q.some((j) => j.target.kind === 'room' && j.target.id === p.roomId)) add({ kind: 'tube' }, pri(p) - 1.3);
  }
}

// Is there a broom on the cart, or on its way, for every sandy room queued?
export function broomFor(s) {
  const o = s.owner;
  const brooms = o.carry.filter((i) => i.kind === 'broom').length + s.queue.filter((j) => j.target.kind === 'linen' && j.target.item === 'broom').length;
  const sweeps = s.queue.filter((j) => j.target.kind === 'room' && s.rooms.find((r) => r.id === j.target.id)?.sandy).length;
  return brooms > sweeps;
}

// The boardwalk's sandy rooms (left by Surfers): fetch the broom from the
// beach shack when a sandy room waits and no broom is on hand, a little
// ahead of an ordinary clean when rooms run short. Shared with the
// play-check bot.
export function sweepJobs(s, add, free) {
  if (!s.stations.has('shack') || free <= 0 || broomFor(s)) return;
  const sandy = s.rooms.filter((r) => r.state === 'dirty' && r.sandy);
  if (!sandy.length) return;
  const waiting = s.parties.some((p) => p.state === 'lobby');
  const freeRooms = s.rooms.some((x) => x.state === 'free');
  add({ kind: 'linen', item: 'broom' }, waiting && !freeRooms ? 2.2 : 5.2);
}

// Welcome baskets: only in a quiet moment, with nothing else to do, while
// guests are still to come (a basket pays at the next rooming).
export function idleBasket(s) {
  if (!s.baskets || s.queue.length) return null;
  const o = s.owner;
  const comeLater = s.nextArrival < s.schedule.length || s.waitingOutside.length || s.endless;
  if (!comeLater) return null;
  const spot = s.rooms.filter((r) => r.state === 'free' && !r.basket).sort((a, b) => Math.abs(a.f - o.f) - Math.abs(b.f - o.f))[0];
  if (!spot) return null;
  if (o.carry.some((i) => i.kind === 'basket')) return { kind: 'room', id: spot.id };
  if (s.baskets.stock > 0 && o.carry.length < s.rules.cartSlots) return { kind: 'baskets' };
  return null;
}
