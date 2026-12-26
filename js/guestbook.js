// The guest book: one page per guest type, filled in the first time a party
// of that type checks out. Words only (no DOM), so main.js lays it out and
// the tests can check every guest has a page.
import { GUESTS, HOTEL_GUESTS, ALL_HOTEL_KEYS, HOTELS, REQUESTS, HONOURS } from './config.js';
import { scriptSteps } from './generator.js';

// note = the page's paragraph; quirk = one line for the brief card's guest
// sheet.
export const GUEST_BOOK = [
  { type: 'tourist', name: 'Tourist', colour: 'sage', quirk: 'Easy company, with no quirks at all.', note: 'A sun hat, a paper map and a camera full of the lobby. The first guest every owner meets.' },
  { type: 'backpacker', name: 'Backpacker', colour: 'terracotta', quirk: 'No luggage, and all the patience in the world.', note: 'Carries the house on their back and won’t let you touch it. Small tips, but they will wait all day.' },
  { type: 'business', name: 'Business traveller', colour: 'blue', quirk: 'A short stay, and short on patience.', note: 'In for one night, out before breakfast. Short on patience, generous with the tip.' },
  { type: 'family', name: 'Family', colour: 'terracotta', quirk: 'Three or four of them, with two bags.', note: 'Snacks in every pocket and somebody already needs the bathroom. Worth it: they tip well.' },
  { type: 'honeymooners', name: 'Honeymooners', colour: 'plum', quirk: 'Their tip doubles if they stay at four hearts or more.', note: 'Keep them at four hearts or more for the whole stay and their tip doubles.' },
  { type: 'retirees', name: 'Retirees', colour: 'blue', quirk: 'Unhurried and patient.', note: 'Unhurried and kind. They have stayed in a hundred hotels, and they like this one.' },
  { type: 'tourGroup', name: 'Tour group', colour: 'sage', quirk: 'Four parties off one bus, and noisy next door.', note: 'Four parties off the same bus, all at once. Lovely people, very loud: the rooms beside them lose patience faster.' },
  { type: 'lightSleeper', name: 'Light sleeper', colour: 'plum', quirk: 'Loses hearts twice as fast beside a noisy room.', note: 'Hears everything. Beside a noisy room they lose hearts twice as fast, so find them a quiet corner.' },
  { type: 'critic', name: 'Critic', colour: 'sage', quirk: 'Their final hearts swing the whole shift’s score.', note: 'Passes for a tourist until checkout. Their final hearts move the whole shift’s score up or down by up to 10%.' },
  { type: 'vip', name: 'VIP', colour: 'plum', quirk: 'Top floor only. A five-heart stay lifts the whole floor.', note: 'Top floor only. Check one in and out at five hearts and everyone on that floor gains a heart.' },
  { type: 'anglers', name: 'Anglers', colour: 'sage', quirk: 'Always three of them, so they need a large room.', note: 'Three old friends in bucket hats, rods over their shoulders, up before the loons. Large room only, for all that gear.' },
  { type: 'stickler', name: 'Stickler', colour: 'blue', quirk: 'Something in their room always breaks early on.', note: 'Reading glasses on a chain and a list of everything wrong with the room. Something always breaks soon after they arrive, so keep the toolbox handy.' },
  { type: 'galaCouple', name: 'Gala couple', colour: 'plum', quirk: 'A jacket to press: collect it, press it, bring it back.', note: 'Dressed for the ballroom, nearly. Collect the jacket at their door, press it and bring it back. They wait happily while it presses.' },
  { type: 'novelist', name: 'Novelist', colour: 'terracotta', quirk: 'A long stay, and coffee carried up to the door.', note: 'A scarf, a notebook and a book that is nearly finished. It has been nearly finished for years. Stays longer than anyone.' },
  { type: 'sunburnt', name: 'Sunburnt tourist', colour: 'terracotta', quirk: 'Wants aloe the moment they reach the room.', note: 'Fell asleep on the beach and has the stripes to prove it. Have aloe from the beach shack on the cart when you room them.' },
  { type: 'sandcastle', name: 'Sandcastle family', colour: 'sage', quirk: 'Bucket, towel, bucket: all fast, and the tip doubles.', note: 'A spade each and big plans for the tide line. Bring everything fast and the tip doubles. Large room only.' },
  { type: 'surfers', name: 'Surfers', colour: 'blue', quirk: 'Leave the room sandy: sweep it with the broom.', note: 'Wetsuits, one board each and sand in everything. Bring the broom from the beach shack before you clean up after them.' },
  { type: 'roadTrippers', name: 'Road trippers', colour: 'blue', quirk: 'Ice for the cooler, then an early wake-up call.', note: 'A map that no longer folds and a cooler between the seats. Gone again before the road heats up.' },
  { type: 'stargazers', name: 'Stargazers', colour: 'plum', quirk: 'Only a room on the high half, for the view.', note: 'A telescope in a long case and a thermos of cocoa. They only take a room on the high half of the lodge, where the sky is biggest.' },
  { type: 'prospector', name: 'Prospector', colour: 'terracotta', quirk: 'Patient and long-staying. Five hearts and he leaves a nugget.', note: 'A dusty hat, a gold pan and stories about the one that got away. In no hurry at all. If he leaves with five hearts he puts a gold nugget on the desk.' },
  { type: 'ghostHunters', name: 'Ghost hunters', colour: 'sage', quirk: 'Only a room down in the crypt.', note: 'A crackling radio and a notebook of everything that went bump. They only take a room down in the crypt.' },
  { type: 'nightOwl', name: 'Night owl', colour: 'plum', quirk: 'Plays the organ at 3 a.m.: neighbours lose patience faster.', note: 'Plays the great organ at three in the morning and thinks nobody minds. The rooms beside theirs lose patience faster, so find them a corner.' },
  { type: 'knights', name: 'Knight reenactors', colour: 'blue', quirk: 'Three bags of armour, then a feast: room service twice.', note: 'You hear them before you see them. Three bags of armour, then a feast. Large room only.' },
  { type: 'birdwatchers', name: 'Birdwatchers', colour: 'sage', quirk: 'Binoculars, then a dawn wake-up call. Light sleepers.', note: 'Matching hats, and a field guide with every page turned down. They sleep lightly, so keep them away from noisy neighbours.' },
  { type: 'scouts', name: 'Scout troop', colour: 'terracotta', quirk: 'Four parties at once, noisy, and every one wants bug spray.', note: 'A whole troop off the trail at once, four small parties with badges on every sleeve. Loud, too: the rooms beside theirs lose patience faster.' },
  { type: 'forager', name: 'Mushroom forager', colour: 'plum', quirk: 'Five hearts and the next room-service order is ready at once.', note: 'A wicker basket, a little knife and muddy boots. If they leave with five hearts the kitchen gets the chanterelles: your next room-service order is ready almost at once.' },
  { type: 'aurora', name: 'Aurora chasers', colour: 'blue', quirk: 'Only a room on the top floor. A throw, then a wake-up call.', note: 'A tripod, a flask and the forecast, checked every five minutes. They only take a room on the top floor, closest to the sky.' },
  { type: 'sledders', name: 'Dog sledders', colour: 'terracotta', quirk: 'Three bags off the sled, then cocoa and room service.', note: 'A fur-trimmed hood, frost in the eyebrows, the team settled outside. Three bags come off the sled first.' },
  { type: 'plungers', name: 'Polar plungers', colour: 'sage', quirk: 'Lose hearts twice as fast until their towel comes.', note: 'Straight out of a hole in the ice and very pleased about it. They lose hearts twice as fast until their towel comes.' },
  // Chapter 2, the River Road.
  { type: 'canoeists', name: 'Canoe trippers', colour: 'blue', quirk: 'A life jacket almost at once, then room service.', note: 'Two paddlers, damp to the knees, a canoe left upside down on the landing. The life jacket is in the deck locker, and they want it early.' },
  { type: 'showboat', name: 'Showboat players', colour: 'plum', quirk: 'A troupe of three parties at once, and noisy.', note: 'Three small parties in feather boas, still singing the finale. They rehearse at all hours, so the rooms beside theirs lose patience faster.' },
  { type: 'catfish', name: 'Catfish anglers', colour: 'sage', quirk: 'Always three: a fishing rod, an early call, then supper.', note: 'A cooler and a story about the one that got away. It was this big. Large room only.' },
  { type: 'harvest', name: 'Harvest crew', colour: 'terracotta', quirk: 'Up before dawn, then pie and supper.', note: 'Overalls, with dust in every crease. Supper is whenever the combine finally stops.' },
  { type: 'curlers', name: 'Curling team', colour: 'blue', quirk: 'Always four, with two bags of brooms.', note: 'A skip, a vice and two sweepers who never stop arguing about ice. Two bags of brooms come up first.' },
  { type: 'stormChasers', name: 'Storm chasers', colour: 'plum', quirk: 'Only a room on the top floor. A quilt, then a wake-up call.', note: 'A radar on a phone and mud on the van. They only take a room on the top floor, to watch the clouds build.' },
  { type: 'spa', name: 'Spa weekenders', colour: 'sage', quirk: 'A robe, then mint tea, then a late checkout. Big tippers.', note: 'Matching slippers, here to do absolutely nothing. They tip very well for it.' },
  { type: 'hikers', name: 'Trail hikers', colour: 'terracotta', quirk: 'A towel, supper, then an early call for the trail.', note: 'Boots by the door, a map with the switchbacks circled. Up the ridge before the sun gets there.' },
  { type: 'yoga', name: 'Yoga retreat', colour: 'blue', quirk: 'Four calm guests at once. Light sleepers.', note: 'Four guests at once, with rolled mats and very calm voices. They sleep lightly, so keep them away from noisy neighbours.' },
  { type: 'trainspotters', name: 'Trainspotters', colour: 'sage', quirk: 'A timetable, a coffee, then an early call.', note: 'A notebook of engine numbers and a flask. The first freight of the morning is not to be missed.' },
  { type: 'modelClub', name: 'Model railway club', colour: 'plum', quirk: 'Three bags of track, then a timetable and supper.', note: 'Track, points and a hundred tiny trees. By supper there is a working railway on the bedspread. Large room only.' },
  { type: 'nightTrain', name: 'Night-train travellers', colour: 'blue', quirk: 'Ready to rest almost at once: a lantern, then a late checkout.', note: 'Off the overnight express, coat still buttoned, ready for bed almost at once. Nobody sleeps well on a train.' },
  { type: 'commuters', name: 'Commuters', colour: 'terracotta', quirk: 'A short stay and very short patience. Big tippers.', note: 'A briefcase, a lanyard and a train to catch. They lose patience fast, but they tip very well.' },
  { type: 'theatre', name: 'Theatre-goers', colour: 'plum', quirk: 'A shoe shine, supper, then a late checkout.', note: 'Dressed for opening night, programmes in hand. The shoe shine is at the porter\'s stand.' },
  { type: 'cupFans', name: 'Cup fans', colour: 'sage', quirk: 'Three or four, scarves on, and noisy.', note: 'Here for the Innkeepers\' Cup and very sure who will win it. They sing in the halls, so the rooms beside theirs lose patience faster.' },
];

// The hotel where a guest type first turns up.
export function firstHotel(type) {
  const i = HOTEL_GUESTS.findIndex((list) => list.includes(type));
  return HOTELS[ALL_HOTEL_KEYS[Math.max(0, i)]].name;
}

// The small facts under a guest's note: tip and bags, from the rules.
export function guestFacts(type) {
  const g = GUESTS[type];
  const bags = g.bags === 0 ? 'no bags' : g.bags === 1 ? '1 bag' : `${g.bags} bags`;
  const party = g.size[0] === g.size[1] ? (g.size[0] > 1 ? ` · always ${g.size[0]}` : '') : ` · ${g.size[0]} to ${g.size[1]} guests`;
  return `Tips ×${g.tip.toFixed(1)} · ${bags}${party}`;
}

// A guest's script for the page: the same asks in the same order on every
// stay. icons = one per step, for the row of pictures; words = the same in
// a sentence ("A towel, then maybe a pillow."). A fallback for shifts
// without the station is left out: the page shows the guest at their best.
// The brief card is about one shift, so it passes the request kinds open on
// it (requestKinds) and gets what the guest can ask for there, as scriptFor does.
export const guestScript = (type, kinds = null) => scriptWords(!kinds ? scriptSteps(type) : scriptSteps(type)
  .map((st) => ({ ...st, item: kinds.includes(st.item) ? st.item : kinds.includes(st.alt) ? st.alt : null }))
  .filter((st) => st.item));
// A guest of honour's script (config.js HONOURS), the same way.
export const honourScript = (hotelKey) => scriptWords((HONOURS[hotelKey]?.script || []).map((item) => ({ item, maybe: null })));
function scriptWords(steps) {
  const icons = steps.map((st) => ({ item: st.item, maybe: st.maybe != null }));
  // Repeated asks read as a pair: "two room service orders".
  const parts = [];
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const name = REQUESTS[st.item]?.name || st.item;
    const twice = steps[i + 1] && steps[i + 1].item === st.item && st.maybe == null && steps[i + 1].maybe == null;
    if (twice) {
      parts.push(TWICE[st.item] || `${name}, twice`);
      i++;
    } else parts.push(st.maybe != null ? `maybe ${name}` : name);
  }
  const words = !parts.length ? 'Nothing at all.' : `${cap(parts.join(', then '))}.`;
  return { icons, words };
}
const TWICE = { meal: 'room service twice', coffee: 'two coffees', towel: 'two towels', pillow: 'two pillows' };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Bo Berry, the hotel dog, has the last page. It is a shadow until he has
// had his first pat (tap him on his bed in any lobby).
export const BO_PAGE = {
  type: 'bo',
  name: 'Bo Berry',
  colour: 'terracotta',
  note: 'The hotel dog. He comes with the place: every hotel on the coast keeps a bed for him in the lobby. He greets each guest from it, naps through the rush, and has never said no to a belly rub.',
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
