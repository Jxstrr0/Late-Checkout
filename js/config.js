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
export const GUESTS = {
  tourist:      { patience: 12, tip: 1.0, requests: [1, 2], bags: 1, stay: [16, 24], size: [1, 2], weight: 3 },
  backpacker:   { patience: 18, tip: 0.6, requests: [0, 1], bags: 0, stay: [16, 24], size: [1, 1], weight: 2 },
  business:     { patience: 7,  tip: 1.5, requests: [1, 1], bags: 1, stay: [8, 12],  size: [1, 1], weight: 2 },
  family:       { patience: 10, tip: 1.3, requests: [2, 3], bags: 2, stay: [20, 28], size: [3, 4], weight: 2 },
  honeymooners: { patience: 14, tip: 1.6, requests: [2, 2], bags: 1, stay: [20, 28], size: [2, 2], weight: 1.5, honeymoon: true },
  retirees:     { patience: 16, tip: 1.0, requests: [1, 2], bags: 1, stay: [18, 26], size: [2, 2], weight: 2 },
  tourGroup:    { patience: 10, tip: 0.8, requests: [1, 1], bags: 1, stay: [14, 20], size: [1, 2], weight: 0.6, group: 4, noisy: true },
  lightSleeper: { patience: 9,  tip: 1.4, requests: [1, 1], bags: 1, stay: [14, 20], size: [1, 1], weight: 1.5, lightSleeper: true },
  critic:       { patience: 8,  tip: 1.0, requests: [2, 2], bags: 1, stay: [16, 24], size: [1, 1], weight: 1, critic: true, looksLike: 'tourist' },
  vip:          { patience: 5,  tip: 3.0, requests: [3, 3], bags: 1, stay: [16, 22], size: [1, 2], weight: 0.8, vip: true },
};
export const GUEST_KEYS = Object.keys(GUESTS);

// Which guests each hotel brings in (cumulative in the campaign).
export const HOTEL_GUESTS = [
  ['tourist', 'backpacker', 'business'],
  ['family', 'honeymooners'],
  ['retirees', 'tourGroup'],
  ['lightSleeper', 'critic'],
  ['vip'],
];

export const QUIRKS = {
  noiseDrain: 1.5, // waiting guests beside a noisy room lose hearts this much faster (tuning)
  lightSleeperDrain: 2, // light sleepers beside a noisy room: twice as fast (doc)
  honeymoonFloor: 4, // tip doubles if hearts never drop below this (doc)
  criticSwing: 0.1, // final hearts move the shift score up or down by up to 10% (doc)
};

// Items the cart can hold. Bags belong to one party; linen is generic.
export const LINEN = ['towel', 'pillow'];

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
  maxMult: 4,
};

export const POINTS = {
  room: 20,
  luggage: 30,
  request: 40,
  clean: 20,
  walkout: -100,
  tipBase: 100,
  fast: 10, // request delivered within fastWindow seconds
  fastWindow: 5,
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
  goalShare: 0.6,
  expertShare: 0.85,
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
  wedding: { name: 'Wedding party', note: 'Honeymooners plus a Tour group', mix: ['honeymooners', 'tourGroup'], weights: { honeymooners: 4 }, roomService: 2 },
  longWeekend: { name: 'Long weekend', note: '30% more parties', parties: 1.3 },
  blizzard: { name: 'Blizzard', note: 'Stays run long', stay: 1.8 },
  elevatorRepairs: { name: 'Elevator repairs', note: 'Rides take twice as long', lift: 2 },
  powerFlicker: { name: 'Power flicker', note: 'The kitchen stalls for 10 seconds', kitchenStall: 10 },
  laundryBacklog: { name: 'Laundry backlog', note: 'Cleaning takes twice as long', clean: 2 },
  criticInTown: { name: 'Critic in town', note: 'A Critic is coming, and their review counts double', critic: 2 },
  fullHouse: { name: 'Full house', note: 'Every room starts occupied and due to check out', fullHouse: true },
};

// Endless mode: arrivals keep coming, a little faster each wave, until the
// third walkout. Daily Shift: one shift a day from the date, the same for
// every player, so it runs on the hotel as it starts (no upgrades).
export const ENDLESS = { walkouts: 3, wave: 60, paceUp: 0.12, maxIntensity: 2.6 };
export const DAILY = { hotel: 'starlite', length: 180, openAll: true };

// Hotels. Rooms per guest floor are the renovated layout; boarded rooms
// start closed and open as an upgrade. Only the Starlite exists until stage 7.
export const HOTELS = {
  starlite: {
    name: 'Starlite Motel',
    roomsPerFloor: [3, 3],
    boarded: ['103', '203'],
    shifts: 10,
    length: [120, 180], // shift 1 to shift 10, seconds (the doc's 2 to 3 min)
    guests: 0, // index into HOTEL_GUESTS
    specials: { 5: 'convention', 8: 'fullHouse' },
  },
};

// Upgrades bought between shifts. Prices and effect sizes are tuning; the doc
// sets the kinds and tiers. Upgrades stay with their hotel; cash carries over.
export const UPGRADES = {
  star: { name: 'Room stars', tiers: 3, price: [300, 600, 900], drainCut: 0.1 }, // per room
  lobby: { name: 'Lobby', tiers: 3, price: [400, 800, 1200], drainCut: 0.12 },
  shoes: { name: 'Shoes', tiers: 3, price: [350, 700, 1050], speedUp: 0.12 },
  cart: { name: 'Cart', tiers: 2, price: [800, 1600] }, // slots 2 -> 3 -> 4
  elevator: { name: 'Elevator', tiers: 2, price: [600, 1200], rideCut: 0.2 },
  room: { name: 'Boarded-up room', tiers: 1, price: [1500, 2500] }, // nth room opened
};
