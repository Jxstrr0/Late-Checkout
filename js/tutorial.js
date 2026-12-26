// The tutorial: coach cards on the Starlite's first shift. Each step waits
// for its moment in the shift, pauses with one short card (so a running
// shift stays icons-only), then leaves a pointing hand on the target until
// the player does it. Pure functions over the sim state; main.js shows them.
import { SHIFT } from './config.js';
import { cartSlots } from './layout.js';
import { bigParty, tubeSend } from './sim.js';

const lobbyParty = (s) => s.parties.find((p) => p.state === 'lobby' || p.state === 'arriving');
const roomPos = (s, id) => {
  const r = s.layout.rooms.find((x) => x.id === id);
  return { x: r.x, y: (r.door.y0 + r.door.y1) / 2 };
};
const stationPos = (s, key) => {
  const R = s.layout.stations[key].rect;
  return { x: (R.x0 + R.x1) / 2, y: (R.y0 + R.y1) / 2 };
};
const lastRoomed = (s) => s.parties.find((p) => p.roomId && p.bagsLeft > 0);
const asking = (s) => s.parties.find((p) => p.state === 'request');
const leaving = (s) => s.parties.find((p) => p.state === 'checkout');
// A lobby guest and a free room in their colour whose tips have already grown.
const repeatRoom = (s) => {
  for (const p of s.parties) {
    if (p.state !== 'lobby') continue;
    const r = s.rooms.find((x) => x.state === 'free' && x.colour === p.colour && x.mult > 1 && (x.large || !bigParty(s, p)));
    if (r) return { p, r };
  }
  return null;
};
// Her cart is full of things nobody has asked for: tapping one drops it. The
// hand points there first, since a rack or shelf tap does nothing till then.
const dropFirst = (s) => {
  const dropping = (i) => s.queue.some((j) => j.target.kind === 'bin' && j.target.itemId === i.id);
  if (s.owner.carry.filter((i) => !dropping(i)).length < s.rules.cartSlots) return null;
  const n = s.owner.carry.findIndex((i) => i.kind !== 'bag' && !s.parties.some((p) => p.state === 'request' && p.want === i.kind));
  if (n < 0) return null;
  const c = cartSlots(s.rules.cartSlots)[n];
  return { kind: 'tap', at: { x: c.x + c.size / 2, y: c.y + c.size / 2 } };
};
const heldUp = (s) => STEPS.find((x) => x.id === (lastRoomed(s) ? 'bags' : 'request')).hint(s);
const dusty = (s) => s.rooms.find((r) => r.state === 'dirty');

export const STEPS = [
  {
    id: 'room',
    when: (s) => s.parties.some((p) => p.state === 'lobby'), // standing there, not still walking in
    title: 'A guest!',
    text: 'Drag them up to a free room. A door in their own colour means a bigger tip.',
    hint: (s) => {
      const p = lobbyParty(s);
      if (!p) return null;
      const free = s.rooms.filter((r) => r.state === 'free');
      const r = free.find((x) => x.colour === p.colour) || free[0];
      return r && { kind: 'drag', from: { x: p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, r.id) };
    },
    done: (s) => s.parties.some((p) => p.roomId),
  },
  {
    // A guest whose colour is on the door of a room that already pays extra:
    // the core of the game. It may not come up in a first shift, so the
    // tutorial can be over without it (tutorialOver).
    id: 'match',
    extra: true,
    when: (s, seen) => seen.includes('room') && !!repeatRoom(s), // not on top of the first card
    title: 'Same colour again!',
    text: 'Keep giving a room the same colour and its tips grow, up to four times. A new colour starts it over.',
    hint: (s) => {
      const m = repeatRoom(s);
      return m && { kind: 'drag', from: { x: m.p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, m.r.id) };
    },
    done: (s) => !repeatRoom(s),
  },
  {
    id: 'bags',
    when: (s) => s.rack.length > 0,
    title: 'Their luggage',
    text: 'Tap the luggage rack, then tap their room. {She} brings the bag up.',
    hint: (s) => {
      const p = lastRoomed(s);
      if (!p) return null;
      const loaded = s.owner.carry.some((i) => i.kind === 'bag' && i.partyId === p.id) || s.queue.some((j) => j.target.kind === 'rack');
      return loaded ? { kind: 'tap', at: roomPos(s, p.roomId) } : dropFirst(s) || { kind: 'tap', at: stationPos(s, 'rack') };
    },
    done: (s) => !lastRoomed(s),
  },
  {
    id: 'request',
    when: (s) => !!asking(s),
    title: 'A request',
    text: 'The bubble shows what they want. Tap it on the shelf downstairs, then tap their room. Be quick for a bonus.',
    hint: (s) => {
      const p = asking(s);
      if (!p) return null;
      const have = s.owner.carry.some((i) => i.kind === p.want) || s.queue.some((j) => j.target.kind === 'linen' && j.target.item === p.want);
      return have ? { kind: 'tap', at: roomPos(s, p.roomId) } : dropFirst(s) || { kind: 'tap', at: stationPos(s, p.want) };
    },
    done: (s) => !asking(s),
  },
  {
    // Only for a player who has filled the cart on their own.
    id: 'full-cart',
    extra: true,
    when: (s, seen) => seen.includes(lastRoomed(s) ? 'bags' : 'request') && !!dropFirst(s) && heldUp(s)?.at.y === dropFirst(s).at.y,
    title: 'The cart is full',
    text: 'There’s no room for anything else. Tap something nobody has asked for and {she} drops it in the bin.',
    // Their own hands know when to point at the cart, then carry on from there.
    hint: heldUp,
    done: (s) => !lastRoomed(s) && !asking(s),
  },
  {
    id: 'checkout',
    when: (s) => !!leaving(s),
    title: 'Time to go',
    text: 'Tap the $ to collect their money and fill the bar at the top to the goal. When the clock runs out, see the last guests out: each one who walks out costs $100.',
    hint: (s) => {
      const p = leaving(s);
      return p && { kind: 'tap', at: roomPos(s, p.roomId) };
    },
    done: (s) => !leaving(s),
  },
  {
    id: 'clean',
    when: (s) => !!dusty(s),
    title: 'Clean up',
    text: 'A used room can’t take a guest. Tap it and Maggie cleans it.',
    hint: (s) => {
      const r = dusty(s);
      return r && { kind: 'tap', at: roomPos(s, r.id) };
    },
    done: (s) => !dusty(s),
  },
  {
    id: 'floors',
    when: (s) => s.t > 55 && s.queue.length >= 2,
    title: 'Plan your route',
    text: 'Maggie does your taps in order, and the elevator is slow. Finish one floor before the next. Tap a number to cancel it.',
    hint: () => null,
    done: () => true,
  },
];

// The next step to show, given the ids already seen. Steps can come in any
// order, since guests arrive when they like.
export function nextStep(s, seen) {
  if (s.phase !== 'running' || s.t > SHIFT.arrivalWindow * 2) return null;
  return STEPS.find((st) => !seen.includes(st.id) && st.when(s, seen)) || null;
}

// Every step seen. A player who has already finished this shift (past) is also
// done without the extra step, so an older save never gets a new card.
export const tutorialOver = (seen, past = false) => STEPS.every((st) => seen.includes(st.id) || (past && st.extra));

// Kept for the renderer: a hint target in logical pixels.
export function hintFor(step, s) {
  if (!step || step.done(s)) return null;
  return step.hint(s);
}

// The card whose pointing hand is still up. The hand stays only until the
// player does the thing once, then lets go for good: the moment can come
// back (a basket is used up by the next guest, another request turns up)
// and the hand must not come back with it.
export const handStays = (step, s) => (step && !step.done(s) ? step : null);

// One-time coach cards for things that turn up after the first shift, in
// any mode but the tests. Each shows once (save.seen['coach-<id>']), with
// the same card and pointing hand as the tutorial.
const inLobby = (p) => p.state === 'lobby' || p.state === 'arriving';
const bigInLobby = (s) => s.parties.find((p) => inLobby(p) && bigParty(s, p));
export const COACHES = [
  {
    id: 'big-party',
    when: (s) => !!bigInLobby(s),
    title: 'A big party',
    text: 'Three or more need a large room: the ones with double doors. Anyone smaller can take any room, so keep the large ones for big parties when you can.',
    hint: (s) => {
      const p = bigInLobby(s);
      const r = p && s.rooms.find((x) => x.state === 'free' && x.large);
      return r && { kind: 'drag', from: { x: p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, r.id) };
    },
    done: (s) => !bigInLobby(s),
  },
];

COACHES.push({
  id: 'baskets',
  when: (s) => !!s.baskets && s.t > 4 && !s.parties.some(inLobby) && s.queue.length === 0,
  title: 'Welcome baskets',
  text: 'In a quiet moment, take a basket from the shelf and leave it by a free room’s door. The next guests roomed there pay $40 more. Never keep a guest waiting for one.',
  hint: (s) => (s.owner.carry.some((i) => i.kind === 'basket') ? null : { kind: 'tap', at: stationPos(s, 'baskets') }),
  done: (s) => s.owner.carry.some((i) => i.kind === 'basket') || s.rooms.some((r) => r.basket),
});

// The laundry (the Grand): the game's first two-trip request.
const pressAsker = (s) => s.parties.find((p) => p.state === 'request' && p.want === 'pressing' && !p.garment);
COACHES.push({
  id: 'laundry',
  when: (s) => !!s.laundry && !!pressAsker(s),
  title: 'Laundry service',
  text: 'Tap their door to collect the jacket, then tap the press. They wait happily while it presses. When it is done, take it off the rail and bring it back to their door.',
  hint: (s) => {
    const L = s.laundry;
    const out = s.owner.carry.find((i) => i.kind === 'garment');
    if (out && !L.pressing) return { kind: 'tap', at: stationPos(s, 'press') };
    const p = pressAsker(s);
    return p ? { kind: 'tap', at: roomPos(s, p.roomId) } : null;
  },
  done: (s) => !!s.laundry && (!!s.laundry.pressing || s.laundry.rail.length > 0 || s.stats.pressed > 0),
});

// The boardwalk's beach shack, up on the sun deck: the first aloe, and the
// first sandy room.
const aloeAsker = (s) => s.parties.find((p) => p.state === 'request' && p.want === 'aloe');
COACHES.push({
  id: 'shack',
  when: (s) => !!s.stations?.has('shack') && (!!aloeAsker(s) || s.parties.some((p) => p.type === 'sunburnt' && p.roomId && p.state !== 'leaving')),
  title: 'The beach shack',
  text: 'Aloe, sand buckets and the broom live up on the sun deck. A Sunburnt tourist asks for aloe as soon as they reach the room, so pick it up on the way.',
  hint: (s) => {
    if (!s.owner.carry.some((i) => i.kind === 'aloe')) return { kind: 'tap', at: stationPos(s, 'aloe') };
    const p = aloeAsker(s);
    return p ? { kind: 'tap', at: roomPos(s, p.roomId) } : null;
  },
  done: (s) => s.owner.carry.some((i) => i.kind === 'aloe') || (s.stats.guests.sunburnt?.served || 0) > 0,
});
COACHES.push({
  id: 'sand',
  when: (s) => s.rooms.some((r) => r.sandy && r.state === 'dirty'),
  title: 'A sandy room',
  text: 'Surfers leave sand behind. Bring the broom from the beach shack, then tap the room: Maggie sweeps it and cleans it in one go, for $20 more.',
  hint: (s) => {
    const r = s.rooms.find((x) => x.sandy && x.state === 'dirty');
    if (!r) return null;
    return s.owner.carry.some((i) => i.kind === 'broom') ? { kind: 'tap', at: roomPos(s, r.id) } : { kind: 'tap', at: stationPos(s, 'broom') };
  },
  done: (s) => (s.stats.swept || 0) > 0 || s.owner.carry.some((i) => i.kind === 'broom'),
});

// The canyon motor lodge: the split level's steps, the patio cooler's first
// ice, and the first Stargazers waiting for a room on the high half.
COACHES.push({
  id: 'split',
  when: (s) => !!s.layout.split && s.t > 3,
  title: 'A split level',
  text: 'Each floor is two halves, half a level apart. The lift stops at the high halves on the right; the rooms on the left are a few steps down or up from there.',
  hint: () => null,
  done: (s) => !!s.owner.climb || s.t > 40,
});
const iceAsker = (s) => s.parties.find((p) => p.state === 'request' && p.want === 'ice');
COACHES.push({
  id: 'cooler',
  when: (s) => !!s.stations?.has('cooler') && !!iceAsker(s),
  title: 'The patio cooler',
  text: 'Ice and star blankets wait in the cooler up on the roof patio. Road trippers want ice soon after they arrive, so fetch it while you are up there.',
  hint: (s) => {
    if (!s.owner.carry.some((i) => i.kind === 'ice')) return { kind: 'tap', at: stationPos(s, 'ice') };
    const p = iceAsker(s);
    return p ? { kind: 'tap', at: roomPos(s, p.roomId) } : null;
  },
  done: (s) => s.owner.carry.some((i) => i.kind === 'ice') || (s.stats.guests.roadTrippers?.served || 0) > 0,
});
const gazers = (s) => s.parties.find((p) => p.type === 'stargazers' && p.state === 'lobby');
COACHES.push({
  id: 'stargazers',
  when: (s) => !!s.layout.split && !!gazers(s),
  title: 'Stargazers',
  text: 'Stargazers only take a room on the high half, on the right, where the sky is biggest. Keep one free for them.',
  hint: (s) => {
    const p = gazers(s);
    const r = p && s.rooms.find((x) => x.high && x.state === 'free');
    return r && { kind: 'drag', from: { x: p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, r.id) };
  },
  done: (s) => (s.stats.guests.stargazers?.served || 0) > 0 || s.parties.some((p) => p.type === 'stargazers' && p.roomId),
});

// The castle inn: the lift going down to the crypt, the crypt cupboard's
// first candle, and the first Ghost hunters waiting for a crypt room.
COACHES.push({
  id: 'crypt',
  when: (s) => !!s.layout.crypt && s.t > 3,
  title: 'The crypt',
  text: 'The lobby is on the street, halfway up the castle. The tower rooms are above it, and the crypt rooms below. The lift goes down to B1 and B2 too.',
  hint: () => null,
  done: (s) => s.owner.f > 0 && s.owner.f <= (s.layout.crypt || 0) || s.t > 40,
});
const candleAsker = (s) => s.parties.find((p) => p.state === 'request' && p.want === 'candle');
COACHES.push({
  id: 'cupboard',
  when: (s) => !!s.stations?.has('cupboard') && !!candleAsker(s),
  title: 'The crypt cupboard',
  text: 'Candles and hot-water bottles live in the old cupboard down on B1. Ghost hunters want a candle, so take one down with you.',
  hint: (s) => {
    if (!s.owner.carry.some((i) => i.kind === 'candle')) return { kind: 'tap', at: stationPos(s, 'candle') };
    const p = candleAsker(s);
    return p ? { kind: 'tap', at: roomPos(s, p.roomId) } : null;
  },
  done: (s) => s.owner.carry.some((i) => i.kind === 'candle') || (s.stats.guests.ghostHunters?.served || 0) > 0,
});
const hunters = (s) => s.parties.find((p) => p.type === 'ghostHunters' && p.state === 'lobby');
COACHES.push({
  id: 'ghost-hunters',
  when: (s) => !!s.layout.crypt && !!hunters(s),
  title: 'Ghost hunters',
  text: 'Ghost hunters only take a room down in the crypt. Keep one free for them.',
  hint: (s) => {
    const p = hunters(s);
    const r = p && s.rooms.find((x) => x.low && x.state === 'free');
    return r && { kind: 'drag', from: { x: p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, r.id) };
  },
  done: (s) => (s.stats.guests.ghostHunters?.served || 0) > 0 || s.parties.some((p) => p.type === 'ghostHunters' && p.roomId),
});

export function nextCoach(s, seen = {}) {
  if (s.phase !== 'running') return null;
  return COACHES.find((c) => !seen[`coach-${c.id}`] && c.when(s)) || null;
}

// The treetop lodge: the crowns and the rope bridge, the canopy post's
// first binoculars, and the first Scout troop.
COACHES.push({
  id: 'crowns',
  when: (s) => !!s.layout.bridge && s.t > 3,
  title: 'Up in the crowns',
  text: 'Above floor 2 the cedar forks in two. The lift runs up the right-hand crown; the left one is across the rope bridge on floor 3, and its top room is up a ladder.',
  hint: () => null,
  done: (s) => s.owner.climb?.via === 'ladder' || (s.owner.f === 3 && s.owner.x < 128) || s.t > 40,
});
const binocAsker = (s) => s.parties.find((p) => p.state === 'request' && (p.want === 'binoculars' || p.want === 'bugspray'));
COACHES.push({
  id: 'canopy',
  when: (s) => !!s.stations?.has('canopy') && !!binocAsker(s),
  title: 'The canopy post',
  text: 'Bug spray and binoculars wait at the post in the middle of the rope bridge. Birdwatchers want binoculars, and almost everyone in the woods wants bug spray.',
  hint: (s) => {
    const p = binocAsker(s);
    if (!p) return null;
    if (!s.owner.carry.some((i) => i.kind === p.want)) return { kind: 'tap', at: stationPos(s, p.want) };
    return { kind: 'tap', at: roomPos(s, p.roomId) };
  },
  done: (s) => s.owner.carry.some((i) => i.kind === 'binoculars' || i.kind === 'bugspray') || (s.stats.guests.birdwatchers?.served || 0) > 0,
});
const troop = (s) => s.parties.find((p) => p.type === 'scouts' && p.state === 'lobby');
COACHES.push({
  id: 'scouts',
  when: (s) => !!s.layout.bridge && !!troop(s),
  title: 'A Scout troop',
  text: 'Four small parties at once, and loud. Birdwatchers sleep lightly, so keep the troop away from them.',
  hint: () => null,
  done: (s) => s.parties.some((p) => p.type === 'scouts' && p.roomId) || s.t > 200,
});

// The ice hotel: the lift up the middle and the slides, the warming hut's
// first throw or cocoa, and the first Polar plungers.
const centreLift = (s) => !!s.layout.shaft && s.layout.shaft.x1 < 370;
COACHES.push({
  id: 'centre-lift',
  when: (s) => centreLift(s) && s.t > 3,
  title: 'A lift up the middle',
  text: 'Here the lift runs up the middle, with a big room in each wing on every floor. The ice slides down the outer walls are the quickest way down from the top floor, and they only go down.',
  hint: () => null,
  done: (s) => s.owner.climb?.via === 'slide' || s.t > 40,
});
const hutAsker = (s) => s.parties.find((p) => p.state === 'request' && (p.want === 'throw' || p.want === 'cocoa'));
COACHES.push({
  id: 'hut',
  when: (s) => !!s.stations?.has('hut') && !!hutAsker(s),
  title: 'The warming hut',
  text: 'Wool throws and hot cocoa wait in the warming hut on the top floor, beside the lift. Fetch one and carry it to the door, like linen.',
  hint: (s) => {
    const p = hutAsker(s);
    if (!p) return null;
    if (!s.owner.carry.some((i) => i.kind === p.want)) return { kind: 'tap', at: stationPos(s, p.want) };
    return { kind: 'tap', at: roomPos(s, p.roomId) };
  },
  done: (s) => s.owner.carry.some((i) => i.kind === 'throw' || i.kind === 'cocoa') || s.t > 240,
});
const plunger = (s) => s.parties.find((p) => p.type === 'plungers' && (p.state === 'lobby' || p.state === 'request'));
COACHES.push({
  id: 'plungers',
  when: (s) => centreLift(s) && !!plunger(s),
  title: 'Polar plungers',
  text: 'Straight out of the frozen bay. They lose hearts twice as fast until their towel comes, and they ask for it almost at once.',
  hint: () => null,
  done: (s) => s.parties.some((p) => p.type === 'plungers' && p.warm) || s.t > 240,
});

// Chapter 2, the River Road: a card for each inn's one-way shortcut and
// supply station the first time it matters, the Storm chasers' top-floor
// rule, and Delphine Rook's race, coach and tricks on her rival shifts.
const linkOf = (s, kind) => (s.layout.links || []).find((l) => l.kind === kind);
const wants = (s, items) => s.parties.find((p) => p.state === 'request' && items.includes(p.want));
const carrying = (s, items) => s.owner.carry.some((i) => items.includes(i.kind));
// A tap on the station for whatever the first asker wants, then on their door.
const fetchHint = (items) => (s) => {
  const p = wants(s, items);
  if (!p) return null;
  return carrying(s, [p.want]) ? { kind: 'tap', at: roomPos(s, p.roomId) } : { kind: 'tap', at: stationPos(s, p.want) };
};
COACHES.push({
  id: 'chute',
  when: (s) => !!s.chute && !s.chute.jammed && !!wants(s, s.chute.items),
  title: 'The supply chute',
  text: 'Life jackets and fishing rods live in the locker on the top deck. Or tap the hatch over the bin in the lobby: the supply chute drops down whichever one a guest is waiting for. It only goes down.',
  hint: (s) => ({ kind: 'tap', at: stationPos(s, 'chute') }),
  done: (s) => carrying(s, s.chute?.items || []) || s.t > 240,
});
COACHES.push({
  id: 'spout',
  when: (s) => !!linkOf(s, 'spout') && s.t > 3,
  title: 'The grain spout',
  text: 'Pie and patchwork quilts wait in the pie safe on floor 3. From the top room, the old grain spout slides Maggie down the outside of the elevator to the street door. It only goes down.',
  hint: () => null,
  done: (s) => s.owner.climb?.via === 'spout' || s.t > 60,
});
const chasers = (s) => s.parties.find((p) => p.type === 'stormChasers' && inLobby(p));
COACHES.push({
  id: 'storm-chasers',
  when: (s) => !!chasers(s),
  title: 'Storm chasers',
  text: 'Storm chasers only take a room on the top floor, for the view. Keep it free for them. They want a patchwork quilt from the pie safe.',
  hint: (s) => {
    const p = chasers(s);
    const r = p && s.rooms.find((x) => x.f === s.topFloor && x.state === 'free');
    return r && { kind: 'drag', from: { x: p.x, y: s.layout.floorY[0] - 30 }, to: roomPos(s, r.id) };
  },
  done: (s) => s.parties.some((p) => p.type === 'stormChasers' && p.roomId) || s.t > 240,
});
COACHES.push({
  id: 'zip',
  when: (s) => { const z = linkOf(s, 'zip'); return !!z && z.f0 !== z.f1 && s.t > 3; },
  title: 'The zip line',
  text: 'Each floor steps back up the cliff. Robes and mint tea wait in the bathhouse on the floor 2 terrace, and from the top terrace a zip line whizzes Maggie straight down to it. It only goes down.',
  hint: () => null,
  done: (s) => s.owner.climb?.via === 'zip' || s.t > 60,
});
COACHES.push({
  id: 'towers',
  when: (s) => { const z = linkOf(s, 'zip'); return !!z && z.f0 === z.f1 && s.t > 3; },
  title: 'Two towers',
  text: 'Above the concourse the hotel splits into two towers. The skybridge joins them on the top floor, where the porter’s stand keeps papers and shoe shines. Room 301 is down the stairs from 401. A zip line crosses from there to the right tower, one way only.',
  hint: () => null,
  done: (s) => s.owner.climb?.via === 'zip' || s.t > 60,
});
COACHES.push({
  id: 'signal-box',
  when: (s) => !!s.tube && !!s.stations?.has('signalbox') && !!wants(s, ['timetable', 'lantern']),
  title: 'The signal box',
  text: 'Timetables and signal lanterns wait in the signal box on the top floor, beside the lift.',
  hint: fetchHint(['timetable', 'lantern']),
  done: (s) => carrying(s, ['timetable', 'lantern']) || s.t > 240,
});
COACHES.push({
  id: 'tube',
  when: (s) => !!s.tube && !s.tube.jammed && !s.tube.flight && !!tubeSend(s),
  title: 'The mail tube',
  text: 'Someone upstairs is waiting for what Maggie is carrying. Tap the brass mail tube over the bin in the lobby and it shoots up to their door in a few seconds, one thing at a time.',
  hint: (s) => ({ kind: 'tap', at: stationPos(s, 'tube') }),
  done: (s) => !!s.tube?.flight || s.t > 240,
});
COACHES.push({
  id: 'rival',
  when: (s) => !!s.rival && s.t > 2,
  title: 'Delphine Rook',
  text: 'Rook is running her own hotel tonight. Her score climbs along the top bar beside yours. Finish level with her or ahead to win a ribbon.',
  hint: () => null,
  done: () => true,
});
COACHES.push({
  id: 'rook-coach',
  when: (s) => !!s.rival && s.parties.some((p) => p.state === 'lobby' && p.coachSince != null),
  title: 'Rook’s coach',
  text: 'A guest left in the lobby on one heart gets an offer from Rook’s coach. Room them, or bring them a coffee, within five seconds, or they board it and her score goes up.',
  hint: () => null,
  done: () => true,
});
COACHES.push({
  id: 'rook-jam',
  when: (s) => !!s.rival && !!(s.chute?.jammed || s.tube?.jammed),
  title: 'Jammed!',
  text: 'Rook has jammed the shortcut over the bin. Tap it once to free it, and it works as before.',
  hint: (s) => (s.chute?.jammed ? { kind: 'tap', at: stationPos(s, 'chute') } : s.tube?.jammed ? { kind: 'tap', at: stationPos(s, 'tube') } : null),
  done: (s) => !(s.chute?.jammed || s.tube?.jammed),
});
COACHES.push({
  id: 'rook-truck',
  when: (s) => s.rival?.doorUntil > s.t,
  title: 'Rook’s truck',
  text: 'Rook’s delivery truck is parked across the street door. Nobody new can come in until it moves, in a few seconds: a good moment to catch up upstairs.',
  hint: () => null,
  done: () => true,
});
COACHES.push({
  id: 'rook-cold',
  when: (s) => s.rival?.coldAt != null && s.rooms.some((r) => r.broken === 'heat'),
  title: 'The heat is off',
  text: 'Rook has turned the heat off in a room or two. Bring the toolbox from the lobby to each one: the guests lose hearts until it is fixed.',
  hint: (s) => {
    const r = s.rooms.find((x) => x.broken === 'heat');
    if (!r) return null;
    return carrying(s, ['toolbox']) ? { kind: 'tap', at: roomPos(s, r.id) } : { kind: 'tap', at: stationPos(s, 'tools') };
  },
  done: (s) => !s.rooms.some((r) => r.broken === 'heat'),
});
