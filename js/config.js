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
  // aloe almost as soon as they reach the room (firstRest seconds). firstRest
  // only counts when no bag is still to come as they reach the room: if one is,
  // the first ask follows the usual rest after it (on purpose, design-doc.md). The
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
  // (plunge), then they want cocoa.
  aurora:       { patience: 13, tip: 1.5, script: [{ item: 'throw', alt: 'pillow' }, 'wakeup'], bags: 1, stay: [18, 24], size: [2, 2], weight: 1.6, topFloor: true },
  sledders:     { patience: 12, tip: 1.3, script: [{ item: 'cocoa', alt: 'towel' }, { item: 'meal', alt: 'pillow' }], bags: 3, stay: [18, 24], size: [1, 2], weight: 1.8 },
  plungers:     { patience: 14, tip: 1.3, script: ['towel', { item: 'cocoa', alt: 'pillow' }], bags: 1, stay: [12, 18], size: [2, 2], weight: 2, plunge: true, firstRest: 1.5 },
  // Chapter 2, the River Road (December 2026). The Marigold Belle, a
  // paddle-wheel riverboat (Hotel 11): Canoe trippers want a life jacket
  // from the deck locker first, then room service. Showboat
  // players come as a troupe of three small parties at once, noisy like a
  // Tour group. Catfish anglers, always three, want a fishing rod, an early
  // wake-up call and room service.
  canoeists:    { patience: 11, tip: 1.3, script: [{ item: 'lifejacket', alt: 'towel' }, { item: 'meal', alt: 'pillow' }], bags: 1, stay: [14, 20], size: [2, 2], weight: 2, firstRest: 2 },
  showboat:     { patience: 10, tip: 1.1, script: ['towel', 'late'], bags: 2, stay: [16, 22], size: [1, 2], weight: 0.7, group: 3, noisy: true },
  catfish:      { patience: 14, tip: 1.3, script: [{ item: 'rod', alt: 'towel' }, { item: 'wakeup', alt: 'pillow' }, { item: 'meal', alt: 'towel' }], bags: 2, stay: [18, 24], size: [3, 3], weight: 1.6 },
  // The Prairie Rose Elevator Inn (Hotel 12). A Harvest crew is up before
  // dawn and wants pie; a Curling team is always four, with two bags of
  // brooms; Storm chasers take only a top-floor room, for the view, and want
  // a patchwork quilt from the pie safe.
  harvest:      { patience: 10, tip: 1.4, script: [{ item: 'wakeup', alt: 'pillow' }, { item: 'pie', alt: 'towel' }, { item: 'meal', alt: 'towel' }], bags: 1, stay: [16, 22], size: [3, 4], weight: 1.8 },
  curlers:      { patience: 12, tip: 1.3, script: ['towel', { item: 'coffee', alt: 'pillow' }, 'late'], bags: 2, stay: [18, 24], size: [4, 4], weight: 1.4 },
  stormChasers: { patience: 9,  tip: 1.5, script: [{ item: 'quilt', alt: 'pillow' }, { item: 'wakeup', alt: 'towel' }], bags: 1, stay: [12, 18], size: [2, 2], weight: 2, topFloor: true },
  // Kettle Creek Hot Springs (Hotel 13). Spa weekenders want a robe and
  // mint tea from the bathhouse, then a late checkout. Trail hikers want a
  // towel, a meal and an early start. A Yoga retreat comes as four quiet
  // parties at once, every one a light sleeper.
  spa:          { patience: 13, tip: 1.6, script: [{ item: 'robe', alt: 'towel' }, { item: 'tea', alt: 'pillow' }, 'late'], bags: 1, stay: [20, 26], size: [2, 2], weight: 2 },
  hikers:       { patience: 11, tip: 1.1, script: ['towel', { item: 'meal', alt: 'towel' }, { item: 'wakeup', alt: 'pillow' }], bags: 1, stay: [14, 20], size: [1, 2], weight: 1.8 },
  yoga:         { patience: 15, tip: 1.3, script: [{ item: 'tea', alt: 'pillow' }, { item: 'robe', alt: 'towel' }], bags: 1, stay: [18, 24], size: [1, 1], weight: 0.8, group: 4, lightSleeper: true },
  // The Turntable Roundhouse Inn (Hotel 14). Trainspotters want a timetable
  // from the signal box, a coffee and a wake-up call for the early train.
  // The Model railway club brings three bags of track. Night-train
  // travellers come in late, want a signal lantern first, and a
  // late checkout.
  trainspotters: { patience: 12, tip: 1.2, script: [{ item: 'timetable', alt: 'pillow' }, { item: 'coffee', alt: 'towel' }, { item: 'wakeup', alt: 'pillow' }], bags: 1, stay: [16, 22], size: [1, 2], weight: 2 },
  modelClub:    { patience: 11, tip: 1.3, script: [{ item: 'timetable', alt: 'towel' }, { item: 'meal', alt: 'towel' }], bags: 3, stay: [18, 24], size: [3, 4], weight: 1.4 },
  nightTrain:   { patience: 10, tip: 1.4, script: [{ item: 'lantern', alt: 'pillow' }, 'late'], bags: 1, stay: [12, 18], size: [1, 1], weight: 1.8, firstRest: 1.5 },
  // The Bellwether (Hotel 15). Commuters are in a hurry: a morning paper
  // from the porter's stand and a wake-up call. Theatre-goers want their
  // shoes shined, supper and a late checkout. Cup fans come four at a time,
  // noisy like a Tour group.
  commuters:    { patience: 7,  tip: 1.6, script: [{ item: 'paper', alt: 'pillow' }, { item: 'wakeup', alt: 'towel' }], bags: 1, stay: [8, 12], size: [1, 1], weight: 2.2 },
  theatre:      { patience: 12, tip: 1.5, script: [{ item: 'shine', alt: 'towel' }, { item: 'meal', alt: 'pillow' }, 'late'], bags: 1, stay: [18, 24], size: [2, 2], weight: 1.6 },
  cupFans:      { patience: 10, tip: 1.0, script: ['towel', { item: 'coffee', alt: 'towel' }], bags: 1, stay: [14, 20], size: [3, 4], weight: 1.4, noisy: true },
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
  ['canoeists', 'showboat', 'catfish'],
  ['harvest', 'curlers', 'stormChasers'],
  ['spa', 'hikers', 'yoga'],
  ['trainspotters', 'modelClub', 'nightTrain'],
  ['commuters', 'theatre', 'cupFans'],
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
  // Chapter 2 (December 2026). Delphine Rook, the rival, is the Bellwether's
  // guest of honour once the Cup Final is over.
  riverboat: { name: 'Captain Ruby Lafleur', who: 'who piloted the Marigold Belle up and down this river for forty-four years', look: 'retirees', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['rod', 'meal', 'late'], keepsake: 'cap' },
  grain: { name: 'Arnie Lund', who: 'who weighed every load of wheat at this elevator for forty-one years', look: 'retirees', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['pie', 'coffee', 'late'], topFloor: true, keepsake: 'wheat' },
  springs: { name: 'Opal Strand', who: 'who has soaked in Kettle Creek every morning for sixty years', look: 'retirees', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['robe', 'tea', 'late'], keepsake: 'stone' },
  roundhouse: { name: 'Ezra Okafor', who: 'who fired the night express out of this roundhouse for thirty-eight years', look: 'retirees', size: [1, 1], bags: 1, patience: 32, tip: 2.0, stay: [22, 28], script: ['lantern', 'meal', 'late'], keepsake: 'watch' },
  railway: { name: 'Delphine Rook', who: 'eleven-time winner of the Innkeepers\u2019 Cup, checking in as a guest for once', look: 'rook', size: [1, 1], bags: 1, patience: 30, tip: 2.0, stay: [22, 28], script: ['shine', 'paper', 'meal', 'late'], topFloor: true, critic: true, criticMul: 1, keepsake: 'rookpin' },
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
  cap: { name: "A captain's cap", hotel: 'riverboat' },
  wheat: { name: 'A jar of wheat from the last harvest', hotel: 'grain' },
  stone: { name: 'A smooth river stone', hotel: 'springs' },
  watch: { name: 'A railway pocket watch', hotel: 'roundhouse' },
  rookpin: { name: 'A brass rook pin', hotel: 'railway' },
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
  // Chapter 2. The Marigold Belle's deck locker, up on the top deck (its
  // supply chute drops either one down to the lobby).
  lifejacket: { station: 'locker', name: 'a life jacket' },
  rod: { station: 'locker', name: 'a fishing rod' },
  // The Prairie Rose's pie safe, in the tower.
  pie: { station: 'piesafe', name: 'a slice of pie' },
  quilt: { station: 'piesafe', name: 'a patchwork quilt' },
  // Kettle Creek's bathhouse, out on the floor-2 terrace.
  robe: { station: 'bathhouse', name: 'a fluffy robe' },
  tea: { station: 'bathhouse', name: 'a cup of mint tea' },
  // The Turntable's signal box, on the top floor by the lift.
  timetable: { station: 'signalbox', name: 'a railway timetable' },
  lantern: { station: 'signalbox', name: 'a signal lantern' },
  // The Bellwether's porter's stand, on the skybridge.
  paper: { station: 'porter', name: 'a morning paper' },
  shine: { station: 'porter', name: 'a shoe shine' },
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
// Chapter 2's upstairs stations, each picked up like linen (December 2026).
export const LOCKER = ['lifejacket', 'rod'];
export const PIESAFE = ['pie', 'quilt'];
export const BATHHOUSE = ['robe', 'tea'];
export const SIGNALBOX = ['timetable', 'lantern'];
export const PORTER = ['paper', 'shine'];
// Every upstairs station's items, by station (old and new), for code that
// handles them all alike.
export const UPSTAIRS_ITEMS = { shack: SHACK, cooler: COOLER, cupboard: CUPBOARD, canopy: CANOPY, hut: HUT, locker: LOCKER, piesafe: PIESAFE, bathhouse: BATHHOUSE, signalbox: SIGNALBOX, porter: PORTER };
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
  expertShare: 0.95, // the Daily and Holiday Shifts
  // Campaign shifts: first to last in a hotel, because upgrades pile up as it
  // goes and a strong player was earning nearly every key.
  campaignExpert: [0.95, 1.2],
  expertGap: 0.15, // the expert line always sits at least this share above the goal
  hardOffer: 3, // Experts in a row before the results card offers Hard mode, once
  // Hard mode (a switch in Settings, campaign shifts only): a steeper goal
  // ramp in every hotel, the Starlite too, and guests who lose hearts faster
  // (patience is multiplied by this). The goal robot plays the same impatient
  // guests, so the goal stays fair.
  hard: { goal: [0.75, 1.0], patience: 0.8 },
  estimateRuns: 3, // bot runs with different habits; the best one sets the goals
};

// Arrival curves (the doc's four). Each maps time through the shift (0 to 1)
// to an arrival intensity: 1 is the base gap, 2 is twice as many arrivals.
// The tour bus is a steady shift plus one coach of parties at once. The
// brief says "<name> arrivals", or `line` where that reads wrong.
export const CURVES = {
  steady: { name: 'Steady', intensity: () => 1 },
  twoRushes: { name: 'Two rushes', line: 'Two rushes of arrivals', intensity: (x) => 0.8 + 0.85 * bump(x, 0.28, 0.1) + 0.85 * bump(x, 0.7, 0.1) },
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
  // Chapter 2 (December 2026).
  regatta: { name: 'Paddle regatta', note: 'Canoe trippers all day, and every one wants a life jacket', weights: { canoeists: 22 } },
  riverFog: { name: 'Fog on the river', note: 'Fog rolls in and the lift crawls: rides take half as long again', lift: 1.5, goalEase: 0.9 },
  harvest: { name: 'Harvest', note: 'Harvest crews all day, and every one wants pie', weights: { harvest: 20 } },
  thunderstorm: { name: 'Prairie thunderstorm', note: 'Storm chasers roll in, and the power flickers', weights: { stormChasers: 16 }, kitchenStall: 10 },
  mudBath: { name: 'Mud bath day', note: 'Spa weekenders all day, and every one wants a robe', weights: { spa: 20 } },
  coldSnap: { name: 'Cold snap', note: 'The cold keeps everyone in by the pools: stays run long', stay: 1.6 },
  railwayFair: { name: 'Railway fair', note: 'Trainspotters all day, and every one wants a timetable', weights: { trainspotters: 20 } },
  nightExpress: { name: 'Night express', note: 'A train full of night-train travellers pulls in', weights: { nightTrain: 18 } },
  rushHour: { name: 'Rush hour', note: 'Commuters all morning, and every one wants the paper', weights: { commuters: 22 } },
  openingNight: { name: 'Opening night', note: 'Theatre-goers all night, and every party wants a late checkout', weights: { theatre: 10 }, extraLate: true },
  // The Bellwether's shift 9: the Innkeepers' Cup Final. A rival shift
  // where finishing ahead of Delphine Rook is the goal.
  cupFinal: { name: 'Cup Final', note: 'Finish ahead of Delphine Rook to win the Innkeepers\u2019 Cup' },
  christmasEve: { name: 'Christmas Eve', note: 'Families and newlyweds home for the holidays, and the snow keeps everyone in a little longer', weights: { family: 4, honeymooners: 3 }, stay: 1.2 },
};

// Endless mode: every hotel has a board, opened by clearing its shift 10, in
// three difficulties. Arrivals keep coming, faster each 60 s wave, up to a
// top intensity where the pace holds, until a set number of walkouts ends
// the run. Tuned (Kelbo, 5 Dec 2026: tightened, then loosened a touch) so
// a decent player in a renovated hotel lasts about 7, 3.5 and 2.5 minutes;
// test/balance.js reports it.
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
// Daily Shift: one shift a day from the date, in a hotel the date picks
// (dailyPlan, js/generator.js). The same for every player, so it runs with
// every room open and no other upgrades.
export const DAILY = { length: 180 };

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
// Chapter 2's goal ramp: steeper than the coast's (SHIFT.campaignGoal), as
// players reach the River Road with ten hotels behind them (tuned with
// tools/campaign-check.js, December 2026).
const CH2_GOAL = [0.58, 0.88];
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
  // Chapter 2, the River Road (December 2026): five hotels down the river
  // from the Snowglass, each a stop on the Innkeepers' Cup. chapter: 2 makes
  // their shifts 3, 6 and 9 rival shifts (RIVAL). Each has a one-way
  // shortcut of its own: a supply chute (items down), a grain spout and a
  // zip line (Maggie down, links with x1 = where the ride ends), a mail tube
  // (items up). Opened to players in December 2026.
  //
  // Hotel 11: the Marigold Belle, a paddle-wheel riverboat. Decks step back
  // like a wedding cake: three cabin decks and a wheelhouse suite on top,
  // where the deck locker (life jackets, fishing rods) stands. Its supply
  // chute drops either item down to a hatch in the lobby: tap the hatch and
  // the one most wanted arrives after chute.time seconds.
  riverboat: {
    chapter: 2,
    goal: CH2_GOAL,
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '201', '401'],
    weights: { family: 1.2, anglers: 1, canoeists: 3.6, showboat: 1.1, catfish: 2.6 }, // its own three guests turn up often
    name: 'The Marigold Belle',
    kind: 'paddle-wheel riverboat',
    roomsPerFloor: [3, 3, 2, 1],
    boarded: ['103', '302'],
    shifts: 10,
    length: [240, 300],
    guests: 10,
    stations: { locker: 1 },
    specials: { 5: 'regatta', 8: 'riverFog' },
    press: true,
    porter: true,
    spans: { 3: [100, 314], 4: [196, 314] }, // the decks step back
    upstairs: { lifejacket: { f: 4, x0: 120, row: 0 }, rod: { f: 4, x0: 120, row: 1 } }, // the deck locker, two shelves
    chute: { x0: 151, time: 3, items: ['lifejacket', 'rod'] }, // the lobby hatch, over the bin
  },
  // Hotel 12: the Prairie Rose Elevator Inn, an old wooden grain elevator.
  // Two wide annex floors, then the tower: one big room a floor, with the
  // pie safe (pie, patchwork quilts) inside it on floor 3. From the top
  // room the grain spout slides Maggie down the outside to the street door.
  grain: {
    chapter: 2,
    goal: CH2_GOAL,
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '201', '301', '401'],
    weights: { family: 1.2, anglers: 1, harvest: 2.8, curlers: 2, stormChasers: 3.4 },
    name: 'The Prairie Rose Elevator Inn',
    kind: 'grain elevator inn',
    roomsPerFloor: [3, 3, 1, 1],
    boarded: ['103', '202'],
    shifts: 10,
    length: [240, 300],
    guests: 11,
    stations: { piesafe: 1 },
    specials: { 5: 'harvest', 8: 'thunderstorm' },
    press: true,
    porter: true,
    spans: { 3: [194, 314], 4: [194, 314] }, // the tower's rooms
    gaps: { 3: [[16, 148]], 4: [[16, 148]] }, // open sky beside the tower
    links: [{ f0: 4, f1: 0, x: 152, x1: 26, time: 1.6, kind: 'spout', oneWay: true }], // the grain spout, down the outside
    upstairs: { pie: { f: 3, x0: 150, row: 0 }, quilt: { f: 3, x0: 150, row: 1 } }, // the pie safe, two shelves
  },
  // Hotel 13: Kettle Creek Hot Springs. Each floor steps back up the cliff
  // above the steaming pools; the bathhouse (robes, mint tea) stands out on
  // the floor-2 terrace, and a zip line runs from the top terrace down to it.
  springs: {
    chapter: 2,
    goal: CH2_GOAL,
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '201', '401'],
    weights: { family: 1.2, anglers: 1, spa: 3.6, hikers: 2.6, yoga: 1 },
    name: 'Kettle Creek Hot Springs',
    kind: 'hot springs lodge',
    roomsPerFloor: [3, 2, 2, 1],
    boarded: ['103', '302'],
    shifts: 10,
    length: [240, 300],
    guests: 12,
    stations: { bathhouse: 1 },
    specials: { 5: 'mudBath', 8: 'coldSnap' },
    press: true,
    porter: true,
    spans: { 2: [70, 314], 3: [110, 314], 4: [170, 314] }, // terraces up the cliff
    gaps: { 3: [[16, 108]], 4: [[16, 168]] }, // open air over the terraces below
    links: [{ f0: 4, f1: 2, x: 174, x1: 70, time: 1.3, kind: 'zip', oneWay: true }], // the zip line, top terrace to the bathhouse
    upstairs: { robe: { f: 2, x0: 20, row: 0 }, tea: { f: 2, x0: 20, row: 1 } }, // the bathhouse, two shelves
  },
  // Hotel 14: the Turntable Roundhouse Inn. Three floors of rooms in old
  // train cars, taller than usual; the signal box (timetables, lanterns) is
  // on the top floor by the lift. A brass mail tube runs from the lobby up
  // every floor: load a cart item a guest upstairs is waiting for, and it
  // shoots up and serves them after tube.time seconds, one at a time.
  roundhouse: {
    chapter: 2,
    goal: CH2_GOAL,
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '301', '302'],
    weights: { family: 1.2, anglers: 1, trainspotters: 3.4, modelClub: 2, nightTrain: 3 },
    name: 'The Turntable Roundhouse Inn',
    kind: 'railway roundhouse inn',
    roomsPerFloor: [3, 3, 2],
    boarded: ['103', '203'],
    shifts: 10,
    length: [240, 300],
    guests: 13,
    stations: { signalbox: 1 },
    specials: { 5: 'railwayFair', 8: 'nightExpress' },
    press: true,
    porter: true,
    spans: { 3: [16, 266] }, // the signal box takes the top floor's end by the lift
    upstairs: { timetable: { f: 3, x0: 268, row: 0 }, lantern: { f: 3, x0: 268, row: 1 } },
    tube: { x0: 151, time: 4 }, // the mail tube's lobby mouth, over the bin
  },
  // Hotel 15, the end of the River Road and the Cup Final: the Bellwether, a
  // grand railway hotel. Two floors of concourse, then two towers with a
  // skybridge between their top floors, where the porter's stand (morning
  // papers, shoe shines) is. A zip line crosses the gap between the towers
  // on floor 3, left to right, and the mail tube runs up from the lobby. The
  // left tower's floor 3 has no other way in, so a ladder comes down to it
  // from floor 4.
  railway: {
    chapter: 2,
    goal: CH2_GOAL,
    pace: 2.4,
    fast: { bonus: 60, window: 7 },
    large: ['101', '201', '301', '402'],
    weights: { family: 1.2, anglers: 1, commuters: 3.4, theatre: 2.6, cupFans: 1.6 },
    name: 'The Bellwether',
    kind: 'grand railway hotel',
    roomsPerFloor: [3, 3, 2, 2],
    boarded: ['103', '203', '301'],
    shifts: 10,
    length: [240, 300],
    guests: 14,
    stations: { porter: 1 },
    specials: { 5: 'rushHour', 8: 'openingNight', 9: 'cupFinal' },
    press: true,
    porter: true,
    spans: { 3: [[16, 140], [190, 314]], 4: [[16, 140], [190, 314]] }, // a room in each tower
    gaps: { 3: [[140, 190]] }, // open air between the towers (the skybridge is floor 4)
    links: [
      { f0: 3, f1: 3, x: 132, x1: 198, time: 0.9, kind: 'zip', oneWay: true }, // the zip line across the gap
      { f0: 3, f1: 4, x: 128, time: 1.2, kind: 'ladder' }, // the way back up, beside 301
    ],
    upstairs: { paper: { f: 4, x0: 143, row: 0 }, shine: { f: 4, x0: 143, row: 1 } }, // the porter's stand, on the skybridge
    tube: { x0: 151, time: 4 },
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
// Chapters: hotels 1 to 10 are the Coast Road (Chapter 1), the River Road
// hotels are Chapter 2. Each chapter ends at its own last hotel.
export const chapterOf = (k) => HOTELS[k]?.chapter || 1;
export const chapterKeys = (n) => HOTEL_KEYS.filter((k) => chapterOf(k) === n);

// Stations beyond the core seven's lobby, rack, cart, elevator, linen and bin.
export const EXTRA_STATIONS = ['desk', 'kitchen', 'coffee', 'maintenance', 'baskets', 'laundry'];
// Stations that live upstairs (the boardwalk's beach shack), so only a
// hotel with room for them opens them.
export const UPSTAIRS_STATIONS = ['shack', 'cooler', 'cupboard', 'canopy', 'hut', 'locker', 'piesafe', 'bathhouse', 'signalbox', 'porter'];

// The rival (Chapter 2, December 2026): Delphine Rook, eleven-time winner of
// the Innkeepers' Cup. In a chapter 2 hotel her shifts are 3, 6 and 9:
// - her score climbs steadily to `share` of the way from the goal to the
//   expert line (the Cup Final: to the goal), finishing at `finish` x the
//   shift's length; beat it for a ribbon (the normal goal still clears);
// - her green coach waits at the street: a party in the lobby down to
//   `coachAt` hearts that isn't roomed within `coachWait` seconds boards it
//   (a walkout that adds `poach` to her score);
// - she pulls a trick at each of `trickAt` (shares of the shift), the
//   hotel's own from `tricks`: jam (the chute or tube jams until Maggie
//   frees it, a short hold), truck (her truck blocks the street door for
//   `truck` seconds), cold (the hot taps of up to `cold` occupied rooms run
//   cold: a breakdown, fixed with the toolbox).
export const RIVAL = {
  shifts: [3, 6, 9],
  share: 0.35, // her line: this far from the goal up to the mark below
  mark: 0.95, // as shares of the best estimate, and never less than markGap above the goal
  markGap: 0.15,
  finish: 1.08,
  coachAt: 1,
  coachWait: 5,
  poach: 120,
  trickAt: [0.35, 0.7],
  tricks: { riverboat: ['jam'], grain: ['truck'], springs: ['cold'], roundhouse: ['jam'], railway: ['truck', 'cold', 'jam'] },
  truck: 10,
  cold: 2,
  unjam: 1.2,
};
// Rook's line on the brief card of each of her shifts (3, 6, 9), warming up
// from smug to friendly along the River Road (approved by Kelbo, Dec 2026).
export const RIVAL_LINES = {
  riverboat: { 3: 'Try to keep up.', 6: 'Not bad for a motel keeper.', 9: 'Fine. Again.' },
  grain: { 3: 'Mind the spout. It sticks.', 6: 'You\u2019ve been practising.', 9: 'My grandmother ran this one.' },
  springs: { 3: 'I\u2019ll be in the hot pool when you lose.', 6: 'You don\u2019t sleep, do you?', 9: 'Save me a robe.' },
  roundhouse: { 3: 'All aboard, if you\u2019re coming.', 6: 'Right on time, Hale.', 9: 'Same again at the Bellwether?' },
  railway: { 3: 'Welcome to the Bellwether.', 6: 'Nervous? I\u2019m not.', 9: 'May the best innkeeper win. I mean it.' },
};
// The fix-up story: each River Road inn opens shabby, the player picks one of
// two themes on the first night, and it is restored at shifts 3, 6 and 10.
// Cosmetic only. save.fixup[hotel] holds the theme's id.
export const FIXUPS = {
  riverboat: [{ id: 'showboat', name: 'Showboat red' }, { id: 'riverblue', name: 'River blue' }],
  grain: [{ id: 'barn', name: 'Barn red' }, { id: 'wheatgold', name: 'Wheat gold' }],
  springs: [{ id: 'cedar', name: 'Cedar and stone' }, { id: 'moss', name: 'Moss and copper' }],
  roundhouse: [{ id: 'engine', name: 'Engine black' }, { id: 'pullman', name: 'Pullman green' }],
  railway: [{ id: 'copper', name: 'Copper and cream' }, { id: 'midnight', name: 'Midnight and gold' }],
};
export const FIXUP_STEPS = [3, 6, 10];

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
  // Chapter 2, the River Road.
  riverboat: { music: ['Riverboat banjo', 'Steamboat calliope', 'Lazy river blues'], amb: ['Paddle wheel', 'Night on the river', 'Rain on the deck'] },
  grain: { music: ['Prairie folk', 'Wide open prairie', 'Old-time kitchen party'], amb: ['Prairie wind', 'Inside the elevator', 'Distant thunder'] },
  springs: { music: ['Spa calm', 'Handpan and marimba', 'Harp and cello'], amb: ['Bubbling creek', 'Cedar bathhouse', 'Evening in the hills'] },
  roundhouse: { music: ['Ragtime piano', 'Rolling train rhythm', 'Train blues'], amb: ['Quiet rail yard', 'Brick roundhouse', 'Night rain on the yard'] },
  railway: { music: ['Big band swing', 'Art Deco strings', 'Late night piano'], amb: ['Station concourse', 'City street', 'Quiet lounge'] },
  // Gala night (the Grand's shift 8) has its own music and party, not a hotel.
  gala: { music: ['String quartet', 'Big band'], amb: ['Gala party'] },
  // So does the Cup Final (the Bellwether's shift 9): Delphine Rook's theme
  // over the crowd at the Cup.
  rook: { music: ["Rook's theme"], amb: ['Cup Final crowd'] },
};

// How the big moments feel (js/feel.js). Shakes are in game pixels, buzzes in
// milliseconds (on, off, on; Android only), duck is seconds the music dips.
export const FEEL = {
  endHold: 1.1, // seconds the hotel stays on screen before the results card
  lastSeconds: 10, // a soft tick for each of these
  moments: {
    match: { buzz: 18 },
    goal: { sound: 'goal', shake: 4, buzz: [30, 50, 60], duck: 1.4 },
    expert: { sound: 'expert', shake: 6, buzz: [30, 40, 30, 40, 90], duck: 2 },
    star: { shake: 3, buzz: [20, 40, 40], duck: 0.8 },
    walkout: { shake: 6, buzz: 140, duck: 0.8 },
    poached: { shake: 4, buzz: 100, duck: 0.8 },
    roomTaken: { buzz: 25 },
    tooSmall: { buzz: 25 },
    end: { buzz: 40, duck: 1.6 },
  },
};
