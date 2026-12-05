// The guest book: one page per guest type, filled in the first time a party
// of that type checks out. Words only (no DOM), so main.js lays it out and
// the tests can check every guest has a page.
import { GUESTS, HOTEL_GUESTS, HOTEL_KEYS, HOTELS } from './config.js';

export const GUEST_BOOK = [
  { type: 'tourist', name: 'Tourist', colour: 'sage', note: 'A sun hat, a paper map and a camera full of the lobby. Easy company, and the first guest every owner meets.' },
  { type: 'backpacker', name: 'Backpacker', colour: 'terracotta', note: 'Travels light: no luggage to haul and hardly a request. Small tips, but they will wait all day.' },
  { type: 'business', name: 'Business traveller', colour: 'blue', note: 'In for one night, out before breakfast. Short on patience, generous with the tip.' },
  { type: 'family', name: 'Family', colour: 'terracotta', note: 'Two bags, two or three requests, and somebody always needs a pillow. Worth it: they tip well.' },
  { type: 'honeymooners', name: 'Honeymooners', colour: 'plum', note: 'Keep them at four hearts or more for the whole stay and their tip doubles.' },
  { type: 'retirees', name: 'Retirees', colour: 'blue', note: 'Unhurried and kind. They have stayed in a hundred hotels, and they like this one.' },
  { type: 'tourGroup', name: 'Tour group', colour: 'sage', note: 'Four parties off the same bus, all at once. Lovely people, very loud: the rooms beside them lose patience faster.' },
  { type: 'lightSleeper', name: 'Light sleeper', colour: 'plum', note: 'Hears everything. Beside a noisy room they lose hearts twice as fast, so find them a quiet corner.' },
  { type: 'critic', name: 'Critic', colour: 'sage', note: 'Passes for a tourist until checkout. Their final hearts move the whole shift’s score up or down by up to 10%.' },
  { type: 'vip', name: 'VIP', colour: 'plum', note: 'Top floor only. Check one in and out at five hearts and everyone on that floor gains a heart.' },
];

// The hotel where a guest type first turns up.
export function firstHotel(type) {
  const i = HOTEL_GUESTS.findIndex((list) => list.includes(type));
  return HOTELS[HOTEL_KEYS[Math.max(0, i)]].name;
}

// The small facts under a guest's note: tip and requests, from the rules.
export function guestFacts(type) {
  const g = GUESTS[type];
  const [lo, hi] = g.requests;
  const many = (n) => `${n} request${n === 1 ? '' : 's'}`;
  const req = hi === 0 ? 'no requests' : lo === hi ? many(lo) : lo === 0 ? `up to ${many(hi)}` : `${lo} to ${hi} requests`;
  const bags = g.bags === 0 ? 'no bags' : g.bags === 1 ? '1 bag' : `${g.bags} bags`;
  return `Tips ×${g.tip.toFixed(1)} · ${req} · ${bags}`;
}

// Bo Berry, the hotel dog, has the last page. It is a shadow until he has
// had his first pat (tap him on his bed in any lobby).
export const BO_PAGE = {
  type: 'bo',
  name: 'Bo Berry',
  colour: 'terracotta',
  note: 'The hotel dog. He comes with the place: every hotel on the coast keeps a bed for him in the lobby. A small chocolate and white Chihuahua with a very big heart, he greets each guest from his bed, naps through the rush, and never says no to a belly rub.',
  hint: 'Somebody small is asleep in the lobby. Go and say hello.',
};

// The star guest has a page of their own, added to the book the first time
// one checks out (until then the book doesn't let on that they exist).
export const STAR_PAGE = {
  type: 'star',
  name: 'Star guest',
  colour: 'plum',
  note: 'A wide hat, dark glasses and a very small dog. Nobody is quite sure who they are, but they tip three times over. They only turn up now and then.',
};
