// The guest book: one page per guest type, filled in the first time a party
// of that type checks out. Words only (no DOM), so main.js lays it out and
// the tests can check every guest has a page.
import { GUESTS, HOTEL_GUESTS, ALL_HOTEL_KEYS, HOTELS, REQUESTS, HONOURS } from './config.js';
import { scriptSteps } from './generator.js';

// note = the page's paragraph; quirk = one line for the brief card's guest
// sheet.
export const GUEST_BOOK = [
  { type: 'tourist', name: 'Tourist', colour: 'sage', quirk: 'Easy company, with no quirks at all.', note: 'A sun hat, a paper map and a camera full of the lobby. Easy company, and the first guest every owner meets.' },
  { type: 'backpacker', name: 'Backpacker', colour: 'terracotta', quirk: 'No luggage, and all the patience in the world.', note: 'Travels light: no luggage to haul and hardly a request. Small tips, but they will wait all day.' },
  { type: 'business', name: 'Business traveller', colour: 'blue', quirk: 'A short stay, and short on patience.', note: 'In for one night, out before breakfast. Short on patience, generous with the tip.' },
  { type: 'family', name: 'Family', colour: 'terracotta', quirk: 'Three or four of them, with two bags.', note: 'Two bags, room service for everyone, and half the time somebody needs a pillow too. Worth it: they tip well.' },
  { type: 'honeymooners', name: 'Honeymooners', colour: 'plum', quirk: 'Their tip doubles if they stay at four hearts or more.', note: 'Keep them at four hearts or more for the whole stay and their tip doubles.' },
  { type: 'retirees', name: 'Retirees', colour: 'blue', quirk: 'Unhurried and patient.', note: 'Unhurried and kind. They have stayed in a hundred hotels, and they like this one.' },
  { type: 'tourGroup', name: 'Tour group', colour: 'sage', quirk: 'Four parties off one bus, and noisy next door.', note: 'Four parties off the same bus, all at once. Lovely people, very loud: the rooms beside them lose patience faster.' },
  { type: 'lightSleeper', name: 'Light sleeper', colour: 'plum', quirk: 'Loses hearts twice as fast beside a noisy room.', note: 'Hears everything. Beside a noisy room they lose hearts twice as fast, so find them a quiet corner.' },
  { type: 'critic', name: 'Critic', colour: 'sage', quirk: 'Their final hearts swing the whole shift’s score.', note: 'Passes for a tourist until checkout. Their final hearts move the whole shift’s score up or down by up to 10%.' },
  { type: 'vip', name: 'VIP', colour: 'plum', quirk: 'Top floor only. A five-heart stay lifts the whole floor.', note: 'Top floor only. Check one in and out at five hearts and everyone on that floor gains a heart.' },
  { type: 'anglers', name: 'Anglers', colour: 'sage', quirk: 'Always three of them, so they need a large room.', note: 'Three old friends in bucket hats, rods over their shoulders, up before the loons. They want a wake-up call and a hot breakfast, and a big room for all that gear.' },
  { type: 'stickler', name: 'Stickler', colour: 'blue', quirk: 'Something in their room always breaks early on.', note: 'Reading glasses on a chain and a list of everything wrong with the room. Something always breaks soon after they arrive, so keep the toolbox handy, then fetch the pillow they ask for. Fussy, and they tip for it.' },
  { type: 'galaCouple', name: 'Gala couple', colour: 'plum', quirk: 'A jacket to press: collect it, press it, bring it back.', note: 'Dressed for the ballroom, nearly. Collect the jacket at their door, put it in the press and bring it back when it is done: they wait happily while it presses. Then supper in the room, and a handsome tip.' },
  { type: 'novelist', name: 'Novelist', colour: 'terracotta', quirk: 'A long stay, and coffee carried up to the door.', note: 'A scarf, a notebook and a book that is nearly finished. Stays longer than anyone, wants two coffees brought to the door, then a late checkout to write the last chapter.' },
  { type: 'sunburnt', name: 'Sunburnt tourist', colour: 'terracotta', quirk: 'Wants aloe the moment they reach the room.', note: 'Fell asleep on the beach and has the stripes to prove it. No bags, just a beach towel, and they ask for aloe from the beach shack almost as soon as they reach the room: have it on the cart when you room them.' },
  { type: 'sandcastle', name: 'Sandcastle family', colour: 'sage', quirk: 'Bucket, towel, bucket: all fast, and the tip doubles.', note: 'Three or four of them, a spade each and big plans for the tide line. They ask for a sand bucket, a towel, then another bucket. Bring every one fast and the tip doubles. They need a large room.' },
  { type: 'surfers', name: 'Surfers', colour: 'blue', quirk: 'Leave the room sandy: sweep it with the broom.', note: 'Wetsuits, one board each and sand in everything. They want a towel and a hot meal, and they leave the room sandy: bring the broom from the beach shack before you clean it.' },
  { type: 'roadTrippers', name: 'Road trippers', colour: 'blue', quirk: 'Ice for the cooler, then an early wake-up call.', note: 'Two of them, a map that no longer folds and a cooler between the seats. They want ice from the patio cooler, then a wake-up call to beat the heat on the road. Short stays, and they tip well.' },
  { type: 'stargazers', name: 'Stargazers', colour: 'plum', quirk: 'Only a room on the high half, for the view.', note: 'A telescope in a long case and a thermos of cocoa. They only take a room on the high half of the lodge, where the sky is biggest, then want a star blanket from the patio cooler and a late checkout after a long night.' },
  { type: 'prospector', name: 'Prospector', colour: 'terracotta', quirk: 'Patient and long-staying. Five hearts and he leaves a nugget.', note: 'A dusty hat, a gold pan and stories about the one that got away. He stays a long while, wants supper in the room and a coffee at the door, and if he leaves with five hearts he puts a gold nugget on the desk.' },
  { type: 'ghostHunters', name: 'Ghost hunters', colour: 'sage', quirk: 'Only a room down in the crypt.', note: 'Two of them, a crackling radio and a notebook of everything that went bump. They only take a room down in the crypt, then want a candle from the crypt cupboard and a late checkout, in case something turns up at dawn.' },
  { type: 'nightOwl', name: 'Night owl', colour: 'plum', quirk: 'Plays the organ at 3 a.m.: neighbours lose patience faster.', note: 'Up all night and proud of it. They want a hot-water bottle and a coffee at the door, and they play the great organ at three in the morning, so the rooms beside theirs lose patience faster. Give them a quiet corner.' },
  { type: 'knights', name: 'Knight reenactors', colour: 'blue', quirk: 'Three bags of armour, then a feast: room service twice.', note: 'Three or four of them, clanking. Three bags of armour come up first, then they want a feast: room service twice, then a towel after the joust. They need a large room.' },
  { type: 'birdwatchers', name: 'Birdwatchers', colour: 'sage', quirk: 'Binoculars, then a dawn wake-up call. Light sleepers.', note: 'Two of them in matching hats, a field guide with every page turned down. They want binoculars from the canopy post, then a wake-up call for the dawn chorus. They sleep lightly, so keep them away from noisy neighbours.' },
  { type: 'scouts', name: 'Scout troop', colour: 'terracotta', quirk: 'Four parties at once, noisy, and every one wants bug spray.', note: 'A whole troop off the trail at once, four small parties with badges on every sleeve. Each wants bug spray from the canopy post, and they are loud, so the rooms beside theirs lose patience faster.' },
  { type: 'forager', name: 'Mushroom forager', colour: 'plum', quirk: 'Five hearts and the next room-service order is ready at once.', note: 'A wicker basket, a little knife and muddy boots. They stay a long while, want bug spray for the woods and supper in the room, and if they leave with five hearts the kitchen gets their chanterelles: the next room-service order is ready almost at once.' },
  { type: 'aurora', name: 'Aurora chasers', colour: 'blue', quirk: 'Only a room on the top floor. A throw, then a wake-up call.', note: 'Two of them with a tripod and a flask, checking the forecast every five minutes. They only take a room on the top floor, closest to the sky, then want a wool throw from the warming hut and a wake-up call the moment the lights come out.' },
  { type: 'sledders', name: 'Dog sledders', colour: 'terracotta', quirk: 'Three bags off the sled, then cocoa and room service.', note: 'A musher in a fur-trimmed hood, frost in the eyebrows, the team settled outside. Three bags come off the sled, then they want hot cocoa from the warming hut and a hot supper in the room.' },
  { type: 'plungers', name: 'Polar plungers', colour: 'sage', quirk: 'Lose hearts twice as fast until their towel comes.', note: 'Two of them, straight out of a hole in the ice and very pleased about it. They come in freezing and lose hearts twice as fast until their towel arrives, which they ask for almost at once. Then they want hot cocoa.' },
  // Chapter 2, the River Road.
  { type: 'canoeists', name: 'Canoe trippers', colour: 'blue', quirk: 'A life jacket almost at once, then room service.', note: 'Two paddlers, damp to the knees, a canoe left upside down on the landing. They want a life jacket from the deck locker almost as soon as they are in, then a hot supper in the room.' },
  { type: 'showboat', name: 'Showboat players', colour: 'plum', quirk: 'A troupe of three parties at once, and noisy.', note: 'The whole troupe at once, three small parties in feather boas, still singing the finale. They want a towel and a late checkout, and they rehearse at all hours, so the rooms beside theirs lose patience faster.' },
  { type: 'catfish', name: 'Catfish anglers', colour: 'sage', quirk: 'Always three: a fishing rod, an early call, then supper.', note: 'Always three of them, with a cooler and a story about the one that got away. They want a fishing rod from the deck locker, a wake-up call before dawn, and supper in the room when they get back. They need a large room.' },
  { type: 'harvest', name: 'Harvest crew', colour: 'terracotta', quirk: 'Up before dawn, then pie and supper.', note: 'Three or four of them in overalls, dust in every crease. They want a wake-up call before dawn, a slice of pie from the pie safe, and supper in the room when the combine finally stops.' },
  { type: 'curlers', name: 'Curling team', colour: 'blue', quirk: 'Always four, with two bags of brooms.', note: 'Always four: a skip, a vice and two sweepers who never stop arguing about ice. Two bags of brooms come up first, then they want a towel, a coffee and a late checkout after the bonspiel.' },
  { type: 'stormChasers', name: 'Storm chasers', colour: 'plum', quirk: 'Only a room on the top floor. A quilt, then a wake-up call.', note: 'Two of them with a radar on a phone and mud on the van. They only take a room on the top floor, for the view of the sky, then want a patchwork quilt from the pie safe and a wake-up call the moment the clouds build.' },
  { type: 'spa', name: 'Spa weekenders', colour: 'sage', quirk: 'A robe, then mint tea, then a late checkout. Big tippers.', note: 'Two of them in matching slippers, here to do absolutely nothing. They want a robe from the bathhouse, a pot of mint tea and a late checkout, and they tip very well for it.' },
  { type: 'hikers', name: 'Trail hikers', colour: 'terracotta', quirk: 'A towel, supper, then an early call for the trail.', note: 'Boots by the door, a map with the switchbacks circled. They want a towel, a hot supper in the room and a wake-up call early enough to beat the heat up the ridge.' },
  { type: 'yoga', name: 'Yoga retreat', colour: 'blue', quirk: 'Four calm guests at once. Light sleepers.', note: 'A whole retreat arrives at once, four guests with rolled mats and very calm voices. Each wants mint tea and a robe. They sleep lightly, so keep them away from noisy neighbours.' },
  { type: 'trainspotters', name: 'Trainspotters', colour: 'sage', quirk: 'A timetable, a coffee, then an early call.', note: 'A notebook of engine numbers and a flask. They want a timetable from the signal box, a coffee, and a wake-up call in time for the first freight of the morning.' },
  { type: 'modelClub', name: 'Model railway club', colour: 'plum', quirk: 'Three bags of track, then a timetable and supper.', note: 'Three or four members and three bags of track, points and tiny trees. They want a timetable to check the real ones, then supper in the room while they lay out a whole layout on the bedspread. They need a large room.' },
  { type: 'nightTrain', name: 'Night-train travellers', colour: 'blue', quirk: 'Ready to rest almost at once: a lantern, then a late checkout.', note: 'Off the overnight express, coat still buttoned, ready for bed almost at once. They want a signal lantern to read by and a late checkout, because nobody sleeps well on a train.' },
  { type: 'commuters', name: 'Commuters', colour: 'terracotta', quirk: 'A short stay and very short patience. Big tippers.', note: 'A briefcase, a lanyard and a train to catch. They want the morning paper and a wake-up call, they stay a short time, and they lose patience fast, but they tip very well.' },
  { type: 'theatre', name: 'Theatre-goers', colour: 'plum', quirk: 'A shoe shine, supper, then a late checkout.', note: 'Two of them dressed for opening night, programmes in hand. They want their shoes shined at the porter\'s stand, supper in the room after the curtain, and a late checkout.' },
  { type: 'cupFans', name: 'Cup fans', colour: 'sage', quirk: 'Three or four, scarves on, and noisy.', note: 'Three or four of them in scarves, here for the Innkeepers\' Cup and very sure who will win it. They want a towel and a coffee, and they sing in the halls, so the rooms beside theirs lose patience faster.' },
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
export const guestScript = (type) => scriptWords(scriptSteps(type));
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
