// Tunable numbers for the game. Values come from the design doc where it
// gives them; the rest are stage 1 starting points, marked "tuning".

export const COLOURS = {
  plum: '#8d6a9f',
  terracotta: '#cf8466',
  sage: '#7fa287',
  blue: '#7890ad',
};
export const COLOUR_KEYS = ['plum', 'terracotta', 'sage', 'blue'];

// Guest types, from the design doc's guest table. patience = seconds of
// waiting to lose one heart. stay = total seconds resting, split around the
// requests; size = guests in a party; weight = how often the type is picked
// (all three are tuning, not from the doc).
//
// script (December 2026): every guest type asks for the same things in the
// same order, every time, so a player who knows a guest can have the item
// on the cart before the bubble appears. A step is an item, or
// { item, alt, chance }: alt is asked for instead on a shift where the
// item's station isn't open yet, and chance makes the step a "maybe" (asked
// for on that share of stays). The Critic's script is the Tourist's longest
// form, so the disguise holds.
export const GUESTS = {
  tourist:      { patience: 12, tip: 1.0, script: ['towel', { item: 'pillow', chance: 0.5 }], bags: 1, stay: [16, 24], size: [1, 2], weight: 3 },
  backpacker:   { patience: 18, tip: 0.6, script: [{ item: 'towel', chance: 0.5 }], bags: 0, stay: [16, 24], size: [1, 1], weight: 2 },
  business:     { patience: 7,  tip: 1.5, script: [{ item: 'wakeup', alt: 'pillow' }], bags: 1, stay: [8, 12],  size: [1, 1], weight: 2 },
  family:       { patience: 10, tip: 1.3, script: [{ item: 'meal', alt: 'towel' }, { item: 'meal', alt: 'towel' }, { item: 'pillow', chance: 0.5 }], bags: 2, stay: [20, 28], size: [3, 4], weight: 2 },
  honeymooners: { patience: 14, tip: 1.6, script: [{ item: 'meal', alt: 'pillow' }, 'late'], bags: 1, stay: [20, 28], size: [2, 2], weight: 1.5, honeymoon: true },
  retirees:     { patience: 16, tip: 1.0, script: ['pillow', { item: 'wakeup', chance: 0.5 }], bags: 1, stay: [18, 26], size: [2, 2], weight: 2 },
  tourGroup:    { patience: 10, tip: 0.8, script: ['towel'], bags: 1, stay: [14, 20], size: [1, 2], weight: 0.6, group: 4, noisy: true },
  lightSleeper: { patience: 9,  tip: 1.4, script: ['pillow'], bags: 1, stay: [14, 20], size: [1, 1], weight: 1.5, lightSleeper: true },
  critic:       { patience: 8,  tip: 1.0, script: ['towel', 'pillow'], bags: 1, stay: [16, 24], size: [1, 1], weight: 1, critic: true, looksLike: 'tourist' },
  vip:          { patience: 5,  tip: 3.0, script: ['meal', 'towel', 'late'], bags: 1, stay: [16, 22], size: [1, 2], weight: 0.8, vip: true },
  // Added December 2026 (Hotel Dash comparison): always three, so always a large room.
  anglers:      { patience: 13, tip: 1.2, script: ['wakeup', 'meal'], bags: 2, stay: [16, 24], size: [3, 3], weight: 1.5 },
  // Something in the Stickler's room always breaks early in the stay (the
  // scripted repair), and they are never part of the random breakdown roll.
  stickler:     { patience: 8,  tip: 1.4, script: ['repair', 'pillow'], bags: 1, stay: [16, 24], size: [1, 1], weight: 1.2 },
  // The laundry service's guest: an evening jacket to press for the gala.
  galaCouple:   { patience: 9,  tip: 1.8, script: ['pressing', 'meal'], bags: 2, stay: [16, 24], size: [2, 2], weight: 1.5 },
  // A long stay and two coffees carried up to the door.
  novelist:     { patience: 15, tip: 1.1, script: ['coffee', 'coffee', 'late'], bags: 1, stay: [26, 34], size: [1, 1], weight: 1.2 },
  // The boardwalk (Hotel 6). A Sunburnt tourist travels light and asks for
  // aloe almost as soon as they reach the room (firstRest seconds). The
  // Sandcastle family asks for the beach shack's buckets and a towel in turn,
  // and doubles the tip if every one comes fast (allFast). Surfers leave
  // their room sandy (sandy): it needs the beach shack's broom before it can
  // be cleaned. alt = what they ask for where there's no beach shack.
  sunburnt:     { patience: 9,  tip: 1.2, script: [{ item: 'aloe', alt: 'towel' }, { item: 'towel', chance: 0.5 }], bags: 0, stay: [14, 20], size: [1, 2], weight: 2, firstRest: 1.5 },
  sandcastle:   { patience: 11, tip: 1.4, script: [{ item: 'bucket', alt: 'towel' }, 'towel', { item: 'bucket', alt: 'pillow' }], bags: 2, stay: [20, 26], size: [3, 4], weight: 1.6, allFast: true },
  surfers:      { patience: 12, tip: 1.3, script: ['towel', { item: 'meal', alt: 'towel' }], bags: 1, stay: [16, 22], size: [2, 2], weight: 1.8, sandy: true },
  // The canyon motor lodge (Hotel 7). Road trippers want ice from the patio
  // cooler for their own cooler, then an early wake-up call. Stargazers only
  // take a room on the high half of a split level (high), for the view, and
  // want a star blanket from the cooler. The Prospector stays long, and
  // leaves a gold nugget (POINTS.nugget) if he goes at five hearts (nugget).
  roadTrippers: { patience: 10, tip: 1.3, script: [{ item: 'ice', alt: 'towel' }, { item: 'wakeup', alt: 'pillow' }], bags: 2, stay: [12, 18], size: [2, 2], weight: 2 },
  stargazers:   { patience: 13, tip: 1.4, script: [{ item: 'blanket', alt: 'pillow' }, 'late'], bags: 1, stay: [18, 24], size: [2, 2], weight: 1.8, high: true },
  // The castle inn (Hotel 8). Ghost hunters only take a room down in the
  // crypt (low) and want a candle from the crypt cupboard. The Night owl
  // plays the organ at 3 a.m.: noisy, like a Tour group, so the rooms beside
  // theirs drain faster. Knight reenactors bring three bags of armour and
  // want a feast: room service twice, then a towel.
  ghostHunters: { patience: 12, tip: 1.4, script: [{ item: 'candle', alt: 'towel' }, 'late'], bags: 1, stay: [16, 22], size: [2, 2], weight: 2, low: true },
  nightOwl:     { patience: 14, tip: 1.3, script: [{ item: 'hotwater', alt: 'pillow' }, { item: 'coffee', alt: 'towel' }], bags: 1, stay: [18, 24], size: [1, 1], weight: 1.6, noisy: true },
  knights:      { patience: 11, tip: 1.5, script: [{ item: 'meal', alt: 'towel' }, { item: 'meal', alt: 'towel' }, 'towel'], bags: 3, stay: [20, 26], size: [3, 4], weight: 1.6 },
  prospector:   { patience: 16, tip: 1.2, script: [{ item: 'meal', alt: 'towel' }, { item: 'coffee', alt: 'pillow' }], bags: 2, stay: [24, 32], size: [1, 1], weight: 1.4, nugget: true },
  // The treetop lodge (Hotel 9). Birdwatchers want binoculars from the
  // canopy post, then a dawn wake-up call, and sleep lightly (lightSleeper:
  // noisy neighbours drain them twice as fast). A Scout troop comes as four
  // small parties at once (group), noisy like a Tour group, each wanting bug
  // spray. The Mushroom forager stays long and, sent home at five hearts,
  // leaves a basket of chanterelles: the next room-service order is ready at
  // once (forager).
  birdwatchers: { patience: 11, tip: 1.4, script: [{ item: 'binoculars', alt: 'pillow' }, { item: 'wakeup', alt: 'towel' }], bags: 1, stay: [16, 22], size: [2, 2], weight: 2, lightSleeper: true },
  scouts:       { patience: 10, tip: 0.9, script: [{ item: 'bugspray', alt: 'towel' }], bags: 1, stay: [14, 20], size: [1, 2], weight: 0.7, group: 4, noisy: true },
  forager:      { patience: 15, tip: 1.2, script: [{ item: 'bugspray', alt: 'towel' }, { item: 'meal', alt: 'pillow' }], bags: 1, stay: [24, 32], size: [1, 1], weight: 1.4, forager: true },
  // The ice hotel (Hotel 10). Aurora chasers take only a top-floor room and
  // want a wool throw from the warming hut, then a wake-up call when the
  // lights come out. Dog sledders bring three bags (a sled's worth) and want
  // hot cocoa and room service. Polar plungers come in from the bay
  // freezing: they lose hearts twice as fast until their towel comes
  // (plunge), ask for it almost at once, then want cocoa.
  aurora:       { patience: 13, tip: 1.5, script: [{ item: 'throw', alt: 'pillow' }, 'wakeup'], bags: 1, stay: [18, 24], size: [2, 2], weight: 1.6, topFloor: true },
  sledders:     { patience: 12, tip: 1.3, script: [{ item: 'cocoa', alt: 'towel' }, { item: 'meal', alt: 'pillow' }], bags: 3, stay: [18, 24], size: [1, 2], weight: 1.8 },
  plungers:     { patience: 14, tip: 1.3, script: ['towel', { item: 'cocoa', alt: 'pillow' }], bags: 1, stay: [12, 18], size: [2, 2], weight: 2, plunge: true, firstRest: 1.5 },
};
export const GUEST_KEYS = Object.keys(GUESTS);

// Which guests each hotel brings in (cumulative in the campaign).
export const HOTEL_GUESTS = [
  ['tourist', 'backpacker', 'business'],
  ['family', 'honeymooners'],
  ['retirees', 'tourGroup', 'anglers'],
  ['lightSleeper', 'critic', 'stickler'],
  ['vip', 'galaCouple', 'novelist'],
  ['sunburnt', 'sandcastle', 'surfers'],
  ['roadTrippers', 'stargazers', 'prospector'],
  ['ghostHunters', 'nightOwl', 'knights'],
  ['birdwatchers', 'scouts', 'forager'],
  ['aurora', 'sledders', 'plungers'],
];

// Star guests (added December 2026): now and then a guest turns up in a
// wide hat and a fur collar, and tips several times over. About one shift in
// three has one, placed by the shift's own seed, so a replay has the same
// star. Never in the first two Starlite shifts, and never in the goal
// estimate, so a star is always a bonus. types = who can be a star.
export const STARS = {
  chance: 0.3, // share of timed shifts with a star guest
  endlessChance: 0.15, // share of endless waves with one
  tip: 3, // the tip is multiplied by this
  window: [0.2, 0.75], // when in the shift the star can arrive
  types: ['tourist', 'backpacker', 'business', 'honeymooners', 'retirees', 'lightSleeper'],
  fromStarlite: 3, // first Starlite shift that can have one
};

// Guests of honour (December 2026): every hotel's shift 10 is a special
// shift with one named, one-off guest who checks in 40% to 50% of the way
// through, keeps to a fixed script and tips double (twice their look's
// type). Four hearts or more at checkout earns a keepsake for the owner's
// suite and a closing comic panel. look = the guest type they are drawn as
// (and counted under nowhere: they are their own page of the story).
// topFloor = a top-floor room only; criticMul = their final hearts swing
// the shift's score like a Critic's, this many times over.
export const HONOURS = {
  starlite: { name: 'Dolores Finch', who: 'sold Maggie the motel, and is back for one night', look: 'retirees', size: [1, 1], bags: 1, patience: 30, tip: 2.0, stay: [20, 26], script: ['towel', 'pillow', 'wakeup'], keepsake: 'vacancy' },
  marlow: { name: 'Abel Marlow', who: 'the retiring owner', look: 'business', size: [1, 1], bags: 1, patience: 30, tip: 3.0, stay: [22, 28], script: ['meal', 'meal', 'late'], keepsake: 'bell' },
  stillwater: { name: 'Walt Pedersen', who: 'here every summer since 1974, with two grandkids', look: 'anglers', size: [3, 3], bags: 2, patience: 32, tip: 2.4, stay: [22, 28], script: ['wakeup', 'meal', 'pillow'], keepsake: 'fly' },
  larch: { name: 'Greta Lindqvist', who: 'a retired ski champion who sleeps lightly', look: 'lightSleeper', size: [1, 1], bags: 1, patience: 26, tip: 2.8, stay: [20, 26], script: ['repair', 'towel', 'meal'], breakdown: 'heat', lightSleeper: true, keepsake: 'skis' },
  grand: { name: 'Cornelius Vane', who: 'the critic who never takes their sunglasses off', look: 'critic', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [24, 30], script: ['pressing', 'meal', 'towel', 'late'], topFloor: true, critic: true, criticMul: 2, keepsake: 'review' },
  boardwalk: { name: 'Ida Wren', who: 'the lifeguard who has watched this beach for forty summers', look: 'retirees', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['aloe', 'towel', 'late'], keepsake: 'whistle' },
  canyon: { name: 'June Castillo', who: 'the astronomer who spotted her first comet from this roof', look: 'stargazers', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['blanket', 'meal', 'late'], high: true, keepsake: 'meteorite' },
  castle: { name: 'Sir Percival', who: 'the castle ghost, who has never once been given a room', look: 'retirees', size: [1, 1], bags: 0, patience: 34, tip: 2.0, stay: [22, 28], script: ['candle', 'meal', 'late'], keepsake: 'candlestick' },
  treetop: { name: 'Hazel Fairweather', who: 'the fire-lookout keeper who kept watch over these trees for fifty years', look: 'birdwatchers', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['binoculars', 'meal', 'late'], keepsake: 'owl' },
  ice: { name: 'Eli Northcott', who: 'the ice carver who has carved this hotel out of the frozen bay every winter for thirty years', look: 'sledders', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['throw', 'cocoa', 'late'], keepsake: 'globe' },
};
export const HONOUR = { window: [0.4, 0.5], keepsakeHearts: 4 };
// The keepsakes, in hotel order, for the suite's shelf.
export const KEEPSAKES = {
  vacancy: { name: 'The old neon Vacancy sign', hotel: 'starlite' },
  bell: { name: 'A brass desk bell', hotel: 'marlow' },
  fly: { name: 'A framed fishing fly', hotel: 'stillwater' },
  skis: { name: 'A pair of wooden skis', hotel: 'larch' },
  review: { name: 'A framed five-star review', hotel: 'grand' },
  whistle: { name: "A lifeguard's whistle on a red cord", hotel: 'boardwalk' },
  meteorite: { name: 'A sliver of meteorite', hotel: 'canyon' },
  candlestick: { name: 'A silver candlestick', hotel: 'castle' },
  owl: { name: 'A carved wooden owl', hotel: 'treetop' },
  globe: { name: 'A snow globe of the Starlite', hotel: 'ice' },
};

export const QUIRKS = {
  noiseDrain: 1.5, // waiting guests beside a noisy room lose hearts this much faster (tuning)
  lightSleeperDrain: 2, // light sleepers beside a noisy room: twice as fast (doc)
  plungeDrain: 2, // Polar plungers, until their towel comes
  honeymoonFloor: 4, // tip doubles if hearts never drop below this (doc)
  criticSwing: 0.1, // final hearts move the shift score up or down by up to 10% (doc)
};

// Items the cart can hold. Bags belong to one party; linen is generic.
export const LINEN = ['towel', 'pillow'];

// What guests ask for (in their scripts, above) and where it is handled.
// Linen is fetched from the closet, desk calls are answered at the front
// desk with a short hold, meals come from the kitchen. name = the words for
// it in the guest book.
export const REQUESTS = {
  towel: { station: 'linen', name: 'a towel' },
  pillow: { station: 'linen', name: 'a pillow' },
  wakeup: { station: 'desk', name: 'a wake-up call' },
  late: { station: 'desk', extraStay: 8, name: 'a late checkout' }, // they stay longer
  meal: { station: 'kitchen', name: 'room service' },
  // Added December 2026. A coffee carried to the door (the lobby pour is
  // unchanged). Pressing is the laundry service's two trips: collect the
  // garment at the door, press it, bring it back. A repair is the
  // Stickler's breakdown: it comes as a broken room, not a bubble.
  coffee: { station: 'coffee', name: 'a coffee' },
  pressing: { station: 'laundry', name: 'a jacket to press' },
  repair: { station: 'maintenance', name: 'a repair', breakdown: true },
  // The boardwalk's beach shack: picked up like linen, from its own shelf.
  aloe: { station: 'shack', name: 'aloe for a sunburn' },
  bucket: { station: 'shack', name: 'a sand bucket' },
  // The canyon motor lodge's patio cooler, up on the roof patio.
  ice: { station: 'cooler', name: 'a bucket of ice' },
  blanket: { station: 'cooler', name: 'a star blanket' },
  // The castle inn's crypt cupboard, down in the crypt.
  candle: { station: 'cupboard', name: 'a candle' },
  hotwater: { station: 'cupboard', name: 'a hot-water bottle' },
  // The treetop lodge's canopy post, out on the rope bridge.
  bugspray: { station: 'canopy', name: 'bug spray' },
  binoculars: { station: 'canopy', name: 'binoculars' },
  // The ice hotel's warming hut, on the top floor beside the lift.
  throw: { station: 'hut', name: 'a wool throw' },
  cocoa: { station: 'hut', name: 'a hot cocoa' },
};
// What the beach shack holds: aloe and buckets (requests) and the broom for
// a sandy room. Each is picked up like linen, from its own spot.
export const SHACK = ['aloe', 'bucket', 'broom'];
// What the canyon motor lodge's patio cooler holds, each picked up like linen.
export const COOLER = ['ice', 'blanket'];
// What the castle inn's crypt cupboard holds, each picked up like linen.
export const CUPBOARD = ['candle', 'hotwater'];
// What the treetop lodge's canopy post holds, each picked up like linen.
export const CANOPY = ['bugspray', 'binoculars'];
// What the ice hotel's warming hut holds, each picked up like linen.
export const HUT = ['throw', 'cocoa'];
export const DESK_CALLS = ['wakeup', 'late'];

// Breakdowns (maintenance closet, Hotel 4 on): a tap, TV or heater fails in
// an occupied room and drains whoever is in it until fixed with the toolbox.
export const BREAKDOWNS = ['tap', 'tv', 'heat'];

export const RULES = {
  hearts: 5,
  queueMax: 6,
  cartSlots: 2,
  cleanTime: 3,
  pickupTime: 0.35, // luggage, tuning
  linenTime: 0.15, // the doc's "instant pickup"
  discardTime: 0.25, // tuning
  deliverTime: 0.35, // tuning
  collectTime: 0.5, // tuning
  walkSpeed: 220, // px per second, tuning
  stairsTime: 1.2, // guests take the back stairs, seconds per floor, tuning
  liftPerFloor: 0.5, // elevator seconds per floor, tuning (upgradable in stage 5)
  liftDoors: 0.2, // seconds to board or step out, tuning
  guestSpeed: 110, // tuning
  lobbySlots: 4,
  outsideDrain: 2, // endless only: guests left outside a full lobby lose hearts this many times faster than base
  undoWindow: 4, // seconds to take back a rooming or a bin drop
  maxMult: 4,
  holdTime: 1.2, // front desk: the short hold to answer a call (tuning)
  cookTime: 6, // kitchen: a meal cooks for 6 seconds (doc)
  orderTime: 0.3, // tuning
  passMax: 2, // meals that can wait at the pass
  coffeeTime: 0.2,
  coffeeHearts: 1, // a coffee restores one heart (doc)
  pourTime: 0.3,
  toolTime: 0.2,
  fixTime: 1.5, // tuning
  breakdownChance: 0.4, // share of stays with a breakdown, tuning
  porterSpeed: 130,
  porterPickup: 0.4,
  bigParty: 3, // a party this size or bigger needs a large room (Hotels 3 to 5)
  // Welcome baskets (Hotels 2 to 5): a shelf of them restocks slowly; one
  // left by a free room's door pays at the next rooming there.
  basketShelf: 2, // baskets the shelf holds
  basketRestock: 30, // seconds to restock one
  basketTime: 0.15, // taking one from the shelf
  basketDrop: 0.35, // leaving it by a door
  // Laundry service (the Grand): collect a garment at the door, press it,
  // return it.
  pressTime: 8, // seconds in the press, one garment at a time
  railMax: 2, // finished garments the rail holds
  garmentTime: 0.35, // collecting it at the door
  pressLoad: 0.3, // putting it in the press, or taking one off the rail
  forageCook: 0.5, // the forager's chanterelles: the next room-service order cooks this fast
  sweepTime: 1, // the beach shack's broom: a sandy room's sweep, before the usual clean
  hurry: 4, // fast finish: how much faster the end of a shift runs while nobody needs her
  closeBeat: 0.8, // seconds between the last guest leaving and the results
};

export const POINTS = {
  room: 20,
  luggage: 30,
  request: 40,
  clean: 20,
  basket: 40, // a welcome basket waiting in the room, paid at rooming
  garment: 20, // collecting a garment for pressing (the return pays as a request)
  sweep: 20, // sweeping a sandy room (the clean after it pays as usual)
  nugget: 150, // the Prospector's gold nugget, left at five hearts
  walkout: -100,
  tipBase: 100,
  fast: 10, // request delivered within fastWindow seconds (the default;
  fastWindow: 5, // Hotels 2 to 5 set their own, HOTELS[h].fast)
  chainStep: 20, // second link +20, third +40, and so on
};

// Owner jobs that form chains when the same one repeats back to back.
// Rooming is a drag, not a queued job, so it neither builds nor breaks a chain.
// Pickups, discards and wasted trips are neutral too.
export const CHAIN_JOBS = ['luggage', 'request', 'checkout', 'clean'];

export const SHIFT = {
  arrivalWindow: 150, // default seconds on the clock; campaign shifts set their own length
  gap: [13, 18], // seconds between arrivals at a curve intensity of 1, tuning
  firstArrival: 2,
  lastCall: 4, // no arrivals in the final seconds of the clock
  // Goal and expert lines, as shares of the bot's best score on the shift
  // (tuned December 2026 with tools/campaign-check.js). A campaign goal
  // starts low on a hotel's first shift, when there are no upgrades yet and
  // a new station to learn, and rises to its last shift, when the upgrades
  // she has bought carry her. Other shifts (Daily, Holiday, the test hotel)
  // use goalShare. Raised from [0.45, 0.65] after playtest feedback that the
  // hotels were too easy (December 2026); a hotel can keep its own ramp with
  // `goal` in HOTELS (the Starlite, the learner hotel, keeps the old one).
  campaignGoal: [0.5, 0.8], // a hotel's first shift, its last
  goalShare: 0.6,
  testGoal: 0.5, // the "Try every guest and station" test hotel: every guest and station at once
  expertShare: 0.95,
  expertGap: 0.15, // the expert line always sits at least this share above the goal
  // Hard mode (a switch in Settings, campaign shifts only): a steeper goal
  // ramp in every hotel, the Starlite too, and guests who lose hearts faster
  // (patience is multiplied by this). The goal robot plays the same impatient
  // guests, so the goal stays fair.
  hard: { goal: [0.75, 1.0], patience: 0.8 },
  estimateRuns: 3, // bot runs with different habits; the best one sets the goals
};

// Arrival curves (the doc's four). Each maps time through the shift (0 to 1)
// to an arrival intensity: 1 is the base gap, 2 is twice as many arrivals.
// The tour bus is a steady shift plus one coach of parties at once.
export const CURVES = {
  steady: { name: 'Steady', intensity: () => 1 },
  twoRushes: { name: 'Two rushes', intensity: (x) => 0.8 + 0.85 * bump(x, 0.28, 0.1) + 0.85 * bump(x, 0.7, 0.1) },
  lateSurge: { name: 'Late surge', intensity: (x) => (x < 0.55 ? 0.8 : 0.8 + 1.0 * Math.min(1, (x - 0.55) / 0.25)) },
  tourBus: { name: 'Tour bus', intensity: () => 0.9, bus: { at: [0.4, 0.6], parties: [3, 4], spacing: 1.5 } },
};
export const CURVE_KEYS = Object.keys(CURVES);
function bump(x, centre, width) {
  const d = (x - centre) / width;
  return Math.exp(-d * d);
}

// Special shifts: hand-placed set pieces that bend one campaign shift's rules
// (the doc's table). Kitchen effects (room service, power flicker) wait for
// the kitchen station in stage 7.
export const SPECIALS = {
  convention: { name: 'Convention', note: 'Mostly Business travellers', weights: { business: 8 } },
  wedding: { name: 'Wedding party', note: 'Honeymooners plus a Tour group, and everyone orders room service', mix: ['honeymooners', 'tourGroup'], weights: { honeymooners: 4 }, extraMeal: true },
  longWeekend: { name: 'Long weekend', note: '30% more parties', parties: 1.3 },
  blizzard: { name: 'Blizzard', note: 'Stays run long', stay: 1.8 },
  elevatorRepairs: { name: 'Elevator repairs', note: 'Rides take twice as long', lift: 2 },
  powerFlicker: { name: 'Power flicker', note: 'The kitchen stalls for 10 seconds', kitchenStall: 10 },
  laundryBacklog: { name: 'Laundry backlog', note: 'Cleaning and pressing take twice as long', clean: 2, press: 2 },
  criticInTown: { name: 'Critic in town', note: 'A Critic is coming, and their review counts double', critic: 2 },
  fullHouse: { name: 'Full house', note: 'Every room starts occupied and due to check out', fullHouse: true },
  guestOfHonour: { name: 'Guest of honour', note: 'A guest of honour checks in partway through', honour: true },
  heatWave: { name: 'Heat wave', note: 'Sunburnt tourists all day, and the aloe flies off the shelf', weights: { sunburnt: 16 } },
  fireworks: { name: 'Fireworks night', note: 'Everyone stays up for the fireworks, and every party wants a late checkout', extraLate: true },
  carRally: { name: 'Car rally', note: 'Road trippers all day, and every one wants ice', weights: { roadTrippers: 24 } },
  meteorShower: { name: 'Meteor shower', note: 'Stargazers all night, and the high half fills first', weights: { stargazers: 18 } },
  ghostTour: { name: 'Ghost tour', note: 'Ghost hunters all night, and every one wants the crypt', weights: { ghostHunters: 24 } },
  jousting: { name: 'Jousting tournament', note: 'Knight reenactors all day, and the kitchen never stops', weights: { knights: 26 } },
  dawnChorus: { name: 'Dawn chorus', note: 'Birdwatchers all morning, and every one wants binoculars', weights: { birdwatchers: 22 } },
  windstorm: { name: 'Windstorm', note: 'The rope bridge and the ladder sway, so crossing takes twice as long', windy: 2 },
  iceFestival: { name: 'Ice festival', note: 'A coachload of ice carvers in town for the festival', mix: ['tourGroup'], weights: { tourGroup: 12 } },
  northernLights: { name: 'Northern lights', note: 'The lights come out halfway through, and every party wants a wake-up call at once', aurora: 0.5 },
  galaNight: { name: 'Gala night', note: 'Gala couples and VIPs dress up for the ballroom', weights: { galaCouple: 8, vip: 3 } }, // the handoff's 5 and 2 left them under a quarter of arrivals
  christmasEve: { name: 'Christmas Eve', note: 'Families and newlyweds home for the holidays, and the snow keeps everyone in a little longer', weights: { family: 4, honeymooners: 3 }, stay: 1.2 },
};

// Endless mode: every hotel has a board, opened by clearing its shift 10, in
// three difficulties. Arrivals keep coming, faster each 60 s wave, up to a
// top intensity where the pace holds, until a set number of walkouts ends
// the run. Tuned (Kelbo, 5 Dec 2026: tightened, then loosened a touch) so
// a decent player in a renovated hotel lasts about 7, 3.5 and 2.5 minutes;
// test/balance.js reports it.
// Daily Shift: one shift a day from the date, the same for every player, so
// it runs on the hotel as it starts (no upgrades).
export const ENDLESS = {
  wave: 60,
  levels: {
    off: { name: 'Off-season', note: 'Five walkouts, an easy pace', start: 1.4, paceUp: 0.25, maxIntensity: 3.6, walkouts: 5 },
    high: { name: 'High season', note: 'Three walkouts, a busy pace', start: 2.1, paceUp: 0.4, maxIntensity: 5, walkouts: 3 },
    peak: { name: 'Peak week', note: 'Two walkouts, a rush from the start', start: 3.2, paceUp: 0.65, maxIntensity: 7, walkouts: 2 },
  },
};
export const ENDLESS_LEVELS = Object.keys(ENDLESS.levels);
export const endlessLevel = (level) => ENDLESS.levels[level] || ENDLESS.levels.high;
export const DAILY = { hotel: 'starlite', length: 180, openAll: true };

// The Holiday Shift: a snowy Christmas Eve at the Starlite, open from
// 1 December to 6 January (months count from 0). Meeting its goal gives
// Maggie a Santa hat and a holiday jumper.
export const HOLIDAY = {
  hotel: 'starlite', length: 150, seed: 'christmas-eve', from: [11, 1], to: [0, 6],
  mix: ['tourist', 'business', 'family', 'honeymooners', 'retirees'],
  gifts: ['hat:santa', 'top:holiday'],
};

// The hotels, south to north up the coast (design doc, "Structure"). Rooms per guest floor are the
// renovated layout; boarded rooms start closed and open as an upgrade.
// guests = index into HOTEL_GUESTS; stations = the shift each new station
// first appears; specials = hand-placed special shifts by shift number.
export const HOTELS = {
  starlite: {
    name: 'Starlite Motel',
    kind: 'roadside motor inn',
    roomsPerFloor: [3, 3],
    boarded: ['103', '203'],
    shifts: 10,
    length: [120, 180], // shift 1 to shift 10, seconds (the doc's 2 to 3 min)
    goal: [0.45, 0.65], // the learner hotel keeps the gentler goal ramp (SHIFT.campaignGoal)
    guests: 0,
    stations: { desk: 4 },
    specials: { 5: 'convention', 8: 'fullHouse' },
  },
  marlow: {
    pace: 1.3, // arrival gaps stretch for bigger hotels with more to do per guest (tuning)
    fast: { bonus: 20, window: 6 }, // fast service pays more in the bigger hotels (Hotel 2 on)
    name: 'Hotel Marlow',
    kind: 'downtown boutique',
    roomsPerFloor: [3, 3, 2],
    boarded: ['203', '302'],
    shifts: 10,
    length: [180, 180],
    guests: 1,
    stations: { kitchen: 1, baskets: 3 },
    specials: { 4: 'wedding', 8: 'longWeekend' },
  },
  stillwater: {
    pace: 1.65, // arrival gaps stretch for bigger hotels with more to do per guest (tuning)
    fast: { bonus: 35, window: 6 },
    large: ['101', '201', '301'], // large rooms, for parties of three or more
    weights: { family: 1.8, anglers: 1.3 }, // tuned so about one arrival in five is a big party
    name: 'Stillwater Lodge',
    kind: 'lakeside lodge',
    roomsPerFloor: [3, 3, 3],
    boarded: ['103', '203', '303'],
    shifts: 10,
    length: [180, 240],
    guests: 2,
    stations: { coffee: 1 },
    specials: { 5: 'blizzard', 8: 'powerFlicker' },
  },
  larch: {
    pace: 1.7, // arrival gaps stretch for bigger hotels with more to do per guest (tuning)
    fast: { bonus: 40, window: 7 },
    large: ['301', '401', '302', '402'], // the two wide top floors
    weights: { family: 2.2, anglers: 1.6 },
    name: 'Larch Ridge Resort',
    kind: 'mountain resort',
    roomsPerFloor: [3, 3, 2, 2],
    boarded: ['302', '402'],
    shifts: 10,
    length: [240, 240],
    guests: 3,
    stations: { maintenance: 1 },
    specials: { 4: 'elevatorRepairs', 7: 'criticInTown' },
    porter: true,
  },
  grand: {
    pace: 2.15, // arrival gaps stretch for bigger hotels with more to do per guest (tuning)
    fast: { bonus: 50, window: 7 },
    large: ['101', '201', '301', '403'], // the starting top floor (401, 402) stays small
    weights: { family: 2.2, anglers: 1.6 },
    name: 'The Grand Tamarack',
    kind: 'grand hotel',
    roomsPerFloor: [3, 3, 3, 3],
    boarded: ['103', '203', '303', '403'],
    shifts: 10,
    length: [240, 300],
    guests: 4,
    stations: { laundry: 2 }, // the laundry press, from the Gala couple's first visit
    specials: { 5: 'laundryBacklog', 8: 'galaNight' },
    press: true, // the lobby's back wall makes room for the laundry press
    porter: true,
  },
  // Hotel 6 (December 2026): the first of three hotels with a layout of
  // its own. The lobby is the Grand's (every earlier station is open), so
  // the beach shack sits up on the roof's sun deck, beside two beach huts:
  // spans gives the huts the right part of floor 4, and upstairs puts the
  // shack's aloe, buckets and broom on the left.
  boardwalk: {
    pace: 2.3,
    fast: { bonus: 55, window: 7 },
    large: ['101', '201', '301'],
    weights: { family: 1.4, anglers: 1, sunburnt: 4, sandcastle: 2.6, surfers: 3.2 }, // its own three guests turn up often
    name: 'The Sandpiper',
    kind: 'boardwalk hotel',
    roomsPerFloor: [3, 3, 3, 2],
    boarded: ['203', '303', '402'],
    shifts: 10,
    length: [240, 300],
    guests: 5,
    stations: { shack: 1 },
    specials: { 5: 'heatWave', 8: 'fireworks' },
    press: true,
    porter: true,
    deck: 4, // the floor that is the open-air sun deck
    spans: { 4: [168, 314] }, // floor 4's rooms (the beach huts) sit right of the shack
    upstairs: { aloe: { f: 4, x0: 20 }, bucket: { f: 4, x0: 68 }, broom: { f: 4, x0: 116 } },
  },
  // Hotel 7 (December 2026): a split-level motor lodge in a desert canyon
  // (Kelbo picked the layout). Each level is a low half on the left and a
  // high half on the right, half a level up, joined by a few steps; the lift
  // opens only onto the high halves and the roof patio, where the patio
  // cooler keeps the ice and star blankets. roomsPerFloor counts half
  // floors (low, high, low, ...; the last is the patio).
  canyon: {
    pace: 2.3,
    fast: { bonus: 55, window: 7 },
    large: ['101', '201', '301', '401'], // the low halves' single rooms
    weights: { family: 1.4, anglers: 1, roadTrippers: 4, stargazers: 3.2, prospector: 2.4 }, // its own three guests turn up often
    name: 'The Red Mesa Motor Lodge',
    kind: 'canyon motor lodge',
    roomsPerFloor: [1, 2, 1, 2, 1, 2, 1, 0],
    boarded: ['203', '401'],
    shifts: 10,
    length: [240, 300],
    guests: 6,
    stations: { cooler: 1 },
    specials: { 5: 'carRally', 8: 'meteorShower' },
    press: true,
    porter: true,
    split: { at: [128, 152], step: 0.5 }, // the steps between the halves, and seconds per half level on them
    upstairs: { ice: { f: 8, x0: 170 }, blanket: { f: 8, x0: 222 } }, // the patio cooler, on the roof patio
  },
  // Hotel 8 (December 2026), the last on the road: a haunted castle inn
  // with its crypt under the lobby (Kelbo picked the layout). The lobby
  // sits on the street mid-building, two tower floors above and two crypt
  // floors below; the lift goes down too. roomsPerFloor lists the crypt
  // first, B1 (just under the lobby) then B2, then the tower floors. The
  // crypt cupboard (candles, hot-water bottles) takes the right of B1.
  castle: {
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['B11', 'B21', '101', '201'],
    weights: { family: 1.2, anglers: 1, ghostHunters: 4, nightOwl: 2.6, knights: 3 }, // its own three guests turn up often
    name: 'Ravenmoor Castle Inn',
    kind: 'castle inn',
    roomsPerFloor: [2, 3, 3, 3],
    crypt: 2,
    boarded: ['B23', '103', '203'],
    shifts: 10,
    length: [240, 300],
    guests: 7,
    stations: { cupboard: 1 },
    specials: { 5: 'ghostTour', 8: 'jousting' },
    press: true,
    porter: true,
    spans: { 1: [16, 222] }, // B1's two rooms sit left of the cupboard
    upstairs: { candle: { f: 1, x0: 224 }, hotwater: { f: 1, x0: 268 } },
  },
  // Hotel 9 (December 2026): a treetop lodge in the old-growth forest north
  // of Ravenmoor (Kelbo picked the forked tree). Floors 1 and 2 are one
  // great trunk; above them it forks into two crowns. The lift runs up the
  // right-hand crown; the left one is across the rope bridge on floor 3,
  // with a ladder up to its top room. The canopy post (bug spray,
  // binoculars) stands in the middle of the bridge. Floor 4 has no bridge:
  // the gap between the crowns is open air.
  treetop: {
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['301', '302', '401', '402'], // the crowns' rooms, one to a crown
    weights: { family: 1.2, anglers: 1, birdwatchers: 3.6, scouts: 1.1, forager: 2.4 }, // its own three guests turn up often
    name: 'Cedar Hollow Treetop Lodge',
    kind: 'treetop lodge',
    roomsPerFloor: [3, 3, 2, 2],
    boarded: ['103', '401'],
    shifts: 10,
    length: [240, 300],
    guests: 8,
    stations: { canopy: 1 },
    specials: { 5: 'dawnChorus', 8: 'windstorm' },
    press: true,
    porter: true,
    spans: { 3: [[16, 128], [196, 314]], 4: [[16, 128], [196, 314]] }, // one room in each crown
    gaps: { 4: [[128, 196]] }, // open air between the crowns at the top
    links: [{ f0: 3, f1: 4, x: 118, time: 1.2, kind: 'ladder' }], // up the left crown
    bridge: { f: 3, at: [128, 196], slow: 1.25 }, // the rope bridge: a little slower to cross
    upstairs: { bugspray: { f: 3, x0: 140, row: 0 }, binoculars: { f: 3, x0: 140, row: 1 } }, // the canopy post, two shelves
  },
  // Hotel 10 (December 2026), the end of the road: an ice hotel on a frozen
  // bay under the northern lights (Kelbo picked the ice slides). A round
  // ice hall with the lift up the middle and one large room in each wing
  // on every floor. The warming hut (wool throws, hot cocoa) sits on the
  // top floor beside the lift, and an ice slide runs down each outer wall
  // from the top floor to the lobby: quick, but only down.
  ice: {
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '102', '201', '202', '301', '302', '401', '402'], // one big room to a wing
    weights: { family: 1.2, anglers: 1, aurora: 2.6, sledders: 3.4, plungers: 3.6 }, // its own three guests turn up often
    name: 'The Snowglass Ice Hotel',
    kind: 'ice hotel',
    roomsPerFloor: [2, 2, 2, 2],
    boarded: ['202'],
    shifts: 10,
    length: [240, 300],
    guests: 9,
    stations: { hut: 1 },
    specials: { 5: 'iceFestival', 8: 'northernLights' },
    press: true,
    porter: true,
    shaft: [165, 225], // the lift, up the middle
    spans: { 4: [[16, 121], [225, 374]] }, // the warming hut takes the top floor's left wing beside the lift
    links: [
      { f0: 4, f1: 0, x: 24, time: 1.4, kind: 'slide', oneWay: true }, // down the left wall to the street door
      { f0: 4, f1: 0, x: 366, time: 1.4, kind: 'slide', oneWay: true }, // down the right wall
    ],
    upstairs: { throw: { f: 4, x0: 121, row: 0 }, cocoa: { f: 4, x0: 121, row: 1 } }, // the warming hut, two shelves
  },
};
// The hotels players can reach, in order. A hotel still being built is
// hidden (HOTELS[k].hidden) and only the tests and tools see it, through
// ALL_HOTEL_KEYS.
export const ALL_HOTEL_KEYS = Object.keys(HOTELS);
// The balance tools can play a hidden hotel as if it were open
// (LC_SHOW_HIDDEN=1 node tools/campaign-check.js); the game never can.
const SHOW_HIDDEN = typeof process !== 'undefined' && process.env?.LC_SHOW_HIDDEN === '1';
export const HOTEL_KEYS = ALL_HOTEL_KEYS.filter((k) => SHOW_HIDDEN || !HOTELS[k].hidden);

// Stations beyond the core seven's lobby, rack, cart, elevator, linen and bin.
export const EXTRA_STATIONS = ['desk', 'kitchen', 'coffee', 'maintenance', 'baskets', 'laundry'];
// Stations that live upstairs (the boardwalk's beach shack), so only a
// hotel with room for them opens them.
export const UPSTAIRS_STATIONS = ['shack', 'cooler', 'cupboard', 'canopy', 'hut'];

// Upgrades bought between shifts. Prices and effect sizes are tuning; the doc
// sets the kinds and tiers. Upgrades stay with their hotel; cash carries over.
export const UPGRADES = {
  star: { name: 'Room stars', tiers: 3, price: [300, 600, 900], drainCut: 0.1 }, // per room
  lobby: { name: 'Lobby', tiers: 3, price: [400, 800, 1200], drainCut: 0.12 },
  shoes: { name: 'Shoes', tiers: 3, price: [350, 700, 1050], speedUp: 0.12 },
  cart: { name: 'Cart', tiers: 2, price: [800, 1600] }, // slots 2 -> 3 -> 4
  elevator: { name: 'Elevator', tiers: 2, price: [600, 1200], rideCut: 0.2 },
  room: { name: 'Boarded-up room', tiers: 1, price: [1500, 2500, 3000, 3500] }, // nth room opened
  kitchen: { name: 'Kitchen', tiers: 2, price: [700, 1400], cookCut: 1.5 }, // seconds off per tier
  press: { name: 'Press', tiers: 2, price: [700, 1400], pressCut: 2 }, // the Grand's laundry press: seconds off per tier
  porter: { name: 'Porter', tiers: 1, price: [5000] }, // Hotels 4 and 5: carries luggage only
};

// The owner's suite (design doc): gold keys from expert scores furnish one
// showpiece room, item by item. Cosmetic. Costs total 49 of the 50 keys the
// campaign can award.
export const SUITE = [
  { id: 'bed', name: 'Bed', keys: 5 },
  { id: 'rug', name: 'Rug', keys: 3 },
  { id: 'lamps', name: 'Lamps', keys: 3 },
  { id: 'curtains', name: 'Curtains', keys: 3 },
  { id: 'armchair', name: 'Armchair', keys: 4 },
  { id: 'bookshelf', name: 'Bookshelf', keys: 4 },
  { id: 'plant', name: 'Houseplant', keys: 3 },
  { id: 'painting', name: 'Painting', keys: 3 },
  { id: 'records', name: 'Record player', keys: 4 },
  { id: 'desk', name: 'Writing desk', keys: 3 },
  { id: 'mirror', name: 'Mirror', keys: 3 },
  { id: 'wardrobe', name: 'Wardrobe', keys: 3 },
  { id: 'chandelier', name: 'Chandelier', keys: 5 },
  { id: 'catbed', name: 'Cat bed', keys: 3 },
];

// Music and hotel-sound versions for each hotel (the files are in audio/,
// see CREDITS.md), named for the Settings list where any of them can be
// switched off. Each hotel always keeps at least one of each playing.
export const TRACKS = {
  starlite: { music: ['Roadside guitar', 'Slide guitar and banjo', 'Diner organ'], amb: ['Crickets at dusk', 'Rain at night', 'Hot afternoon'] },
  marlow: { music: ['Lounge trumpet', 'Bossa nova', 'Smooth soul'], amb: ['Street outside', 'Rain on the windows', 'Busy morning'] },
  stillwater: { music: ['Fingerpicked folk', 'Cello and celesta', 'Harp and flute'], amb: ['Loons on the lake', 'Birds at dawn', 'Campfire and frogs'] },
  larch: { music: ['Mandolin folk', 'Fiddle and whistle', 'Alpine accordion'], amb: ['Fireplace', 'Wind in the pines', 'Snowy village'] },
  grand: { music: ['Hotel swing', 'Ballroom foxtrot', 'Lounge piano'], amb: ['Marble lobby', 'Fountain and chimes', 'Rainy foyer'] },
  boardwalk: { music: ['Surf guitar', 'Ukulele and steel drum', 'Boardwalk vibraphone'], amb: ['Waves and gulls', 'Busy boardwalk', 'Evening tide'] },
  canyon: { music: ['Desert twang', 'Harmonica road trip', 'Lap steel under the stars'], amb: ['Desert breeze', 'Highway motel', 'Desert night'] },
  castle: { music: ['Harpsichord minuet', 'Lute and recorder', 'Organ waltz'], amb: ['Great hall', 'Rain on the battlements', 'Crypt drips'] },
  treetop: { music: ['Woodland folk', 'Marimba and kalimba', 'Campfire banjo'], amb: ['Songbirds in the canopy', 'Wind in the cedars', 'Rain on the leaves'] },
  ice: { music: ['Music box waltz', 'Sleigh bells', 'Northern fiddle and harp'], amb: ['Wind over the bay', 'Warming hut stove', 'Arctic night'] },
  // Gala night (the Grand's shift 8) has its own music and party, not a hotel.
  gala: { music: ['String quartet', 'Big band'], amb: ['Gala party'] },
};
