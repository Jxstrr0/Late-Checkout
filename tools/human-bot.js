// A human-like player for play-checking the campaign (tools/campaign-check.js).
// The test bot (js/bot.js) acts instantly, sees requests before guests make
// them and never slips. This one plays more like a person on a phone:
//
// - it looks at the screen only every so often (reaction, with some jitter)
//   and does one thing per look: a drag to a room or a tap on a job;
// - it only knows what the screen shows, so it can't fetch a towel for a
//   request nobody has made yet (foresight off);
// - it misjudges which guest is most urgent by a little (noise, in hearts);
// - it sometimes misses a colour match, or forgets about noisy neighbours;
// - now and then it picks a worse job (slip), or looks away for a few
//   seconds (lapse).
//
// Each skill level is a set of these numbers. Not shipped with the game.
import { assignParty, queueJob, itemNeeded, targetPos, canRoom, bigParty, guestOf, isNoisy, partyById, deskCallers } from '../js/sim.js';
import { RULES } from '../js/config.js';
import { idleBasket, laundryAndDoorCoffee, sweepJobs, broomFor, pickups, shortcutJobs, HONOUR_PRIORITY } from '../js/bot.js';
import { makeRng } from '../js/rng.js';

export const SKILLS = {
  // Plays now and then, taps one thing at a time, still learning the stations.
  casual: { reaction: 1.5, depth: 2, noise: 1.0, colourCare: 0.6, aware: 0.3, slip: 0.08, lapse: 4, lapseLen: [2, 5], foresight: 0, floorCost: 0.6, baskets: 0 },
  // Has the hang of it: quicker looks, keeps three jobs going, watches colours.
  decent: { reaction: 1.0, depth: 3, noise: 0.6, colourCare: 0.85, aware: 0.7, slip: 0.04, lapse: 2, lapseLen: [1.5, 3.5], foresight: 0.2, floorCost: 0.6, baskets: 0.2 },
  // A practised player: fast and tidy, guesses the next request sometimes.
  good: { reaction: 0.65, depth: 3, noise: 0.3, colourCare: 0.95, aware: 0.9, slip: 0.02, lapse: 1, lapseLen: [1, 2], foresight: 0.5, floorCost: 0.6, baskets: 0.65 },
};

export function makeHuman(skill, seed) {
  const k = typeof skill === 'string' ? SKILLS[skill] : skill;
  const rng = makeRng(`human:${seed}`);
  const gauss = () => (rng.next() + rng.next() + rng.next() - 1.5) * 1.15; // roughly normal, sd ~0.58
  let nextLook = 0.8 + rng.next(); // a moment to take in the screen first
  return {
    skill: k,
    tick(s) {
      if (s.t < nextLook) return;
      nextLook = s.t + k.reaction * rng.range(0.7, 1.3);
      // Looking away for a moment (a lapse), at `lapse` times a minute.
      if (rng.next() < (k.lapse / 60) * k.reaction) nextLook += rng.range(...k.lapseLen);
      // One thing per look: room a waiting guest first, else queue a job.
      const waiting = s.parties.filter((p) => p.state === 'lobby').sort((a, b) => a.hearts - b.hearts);
      for (const p of waiting) {
        const r = pickRoom(s, p, k, rng);
        if (r && assignParty(s, p.id, r.id)) return;
      }
      if (s.queue.length >= k.depth) return;
      const jobs = candidates(s, k, rng);
      if (!jobs.length) {
        // A quiet moment: a good player sometimes sets out a welcome basket.
        const b = k.baskets > 0 && s.baskets && rng.next() < k.baskets ? idleBasket(s) : null;
        if (b) queueJob(s, b);
        return;
      }
      jobs.forEach((j) => (j.score += gauss() * k.noise));
      jobs.sort((a, b) => a.score - b.score);
      const pick = rng.next() < k.slip ? rng.pick(jobs) : jobs[0];
      queueJob(s, pick.target);
    },
  };
}

function pickRoom(s, p, k, rng) {
  const free = s.rooms.filter((r) => canRoom(s, p, r));
  if (!free.length) return null;
  const g = guestOf(p);
  const careful = rng.next() < k.aware;
  const sleeperNext = (r) => s.neighbours[r.id].some((id) => {
    const q = partyById(s, s.rooms.find((x) => x.id === id).partyId);
    return q && guestOf(q).lightSleeper;
  });
  const noisyNext = (r) => s.neighbours[r.id].some((id) => isNoisy(s, id));
  const matchy = rng.next() < k.colourCare;
  // Keeping large rooms for big parties is one more thing to remember.
  const smallFree = free.some((r) => !r.large);
  const hog = (r) => (careful && !bigParty(s, p) && r.large && smallFree ? 1.5 : 0);
  const score = (r) => (matchy && r.colour === p.colour ? 0 : 1) + (careful && g.lightSleeper && noisyNext(r) ? 3 : 0) + (careful && g.noisy && sleeperNext(r) ? 3 : 0) + hog(r) + rng.next() * 0.5;
  return free.sort((a, b) => score(a) - score(b))[0];
}

// The test bot's job list, limited to what the screen shows.
function candidates(s, k, rng) {
  const floorCost = k.floorCost;
  const o = s.owner;
  const q = s.queue;
  const lastFloor = q.length ? targetPos(s, q[q.length - 1].target).f : o.f;
  const queuedRoom = (id) => q.some((j) => j.target.kind === 'room' && j.target.id === id);
  const queued = (kind) => q.filter((j) => j.target.kind === kind).length;
  const has = (kind) => o.carry.some((i) => i.kind === kind);
  const partyIn = (r) => s.parties.find((p) => p.id === r.partyId);
  const fetches = q.filter((j) => ['rack', 'linen', 'coffee', 'tools'].includes(j.target.kind)).length;
  const binQueued = q.some((j) => j.target.kind === 'bin');
  const free = s.rules.cartSlots - o.carry.length - fetches + (binQueued ? 1 : 0);
  const foresee = rng.next() < k.foresight;
  const out = [];
  // A guest of honour comes first: their hearts count as fewer than they are.
  const pri = (p) => p.hearts - (p.honour ? HONOUR_PRIORITY * (0.5 + 0.5 * k.aware) : 0); // the rosette is hard to miss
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

  const callers = deskCallers(s);
  if (callers.length > queued('desk')) add({ kind: 'desk' }, pri(callers[queued('desk')]) - 1);

  if (s.stations.has('kitchen') && !queued('kitchen')) {
    const kt = s.kitchen;
    const askers = s.parties.filter((p) => p.state === 'request' && p.want === 'meal');
    const soon = foresee ? s.parties.filter((p) => p.state === 'resting' && p.requestsLeft[0] === 'meal').length : 0;
    const supply = o.carry.filter((i) => i.kind === 'meal').length + kt.pass + (kt.cooking ? 1 : 0);
    const urgent = askers.length ? Math.min(...askers.map(pri)) : 5;
    if (!kt.cooking && kt.pass < RULES.passMax && askers.length + soon > supply) add({ kind: 'kitchen' }, urgent - 1.5);
    else if (free > 0 && (kt.pass > 0 || kt.cooking) && askers.length > o.carry.filter((i) => i.kind === 'meal').length) add({ kind: 'kitchen' }, urgent - 0.5);
  }

  if (s.stations.has('coffee')) {
    const low = s.parties.filter((p) => (p.state === 'lobby' || p.state === 'arriving') && p.hearts < 3).sort((a, b) => a.hearts - b.hearts)[0];
    const pouring = q.some((j) => j.target.kind === 'party');
    if (low && has('coffee') && !pouring) add({ kind: 'party', id: low.id }, pri(low) - 0.5);
    else if (low && free > 0 && !has('coffee') && !queued('coffee')) add({ kind: 'coffee' }, pri(low));
  }

  if (s.stations.has('maintenance') && !has('toolbox') && !queued('tools') && free > 0) {
    const broken = s.rooms.filter((r) => r.broken);
    if (broken.length) add({ kind: 'tools' }, Math.min(...broken.map((r) => (partyIn(r) ? pri(partyIn(r)) : 5))) - 0.5);
  }

  if (free > 0) {
    const rackQueued = q.filter((j) => j.target.kind === 'rack').length;
    const bag = s.rack[rackQueued];
    if (bag) add({ kind: 'rack' }, ((q0) => (q0 ? pri(q0) : 5))(s.parties.find((p) => p.id === bag.partyId)) - 0.5);
    const onCart = (it) => o.carry.filter((i) => i.kind === it).length + q.filter((j) => j.target.kind === 'linen' && j.target.item === it).length;
    for (const it of pickups(s)) {
      const askers = s.parties.filter((p) => p.state === 'request' && p.want === it);
      const soon = foresee ? s.parties.filter((p) => p.state === 'resting' && p.requestsLeft[0] === it).length : 0;
      if (askers.length > onCart(it)) add({ kind: 'linen', item: it }, Math.min(...askers.map(pri)) - 0.5);
      else if (askers.length + soon > onCart(it)) add({ kind: 'linen', item: it }, 5);
    }
  }
  laundryAndDoorCoffee(s, add, free, pri);
  sweepJobs(s, add, free);
  shortcutJobs(s, add, free, pri, rng.next() < 0.5 + 0.5 * k.aware); // the mail tube is easy to forget
  return out;
}
