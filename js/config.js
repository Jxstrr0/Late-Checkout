// Tunable numbers for the game. Values come from the design doc where it
// gives them; the rest are stage 1 starting points, marked "tuning".

export const COLOURS = {
  plum: '#8d6a9f',
  terracotta: '#cf8466',
  sage: '#7fa287',
  blue: '#7890ad',
};
export const COLOUR_KEYS = ['plum', 'terracotta', 'sage', 'blue'];

// Guest types. Stage 1 uses Tourists only; the other nine arrive in stage 4.
// patience = seconds of waiting it takes to lose one heart.
export const GUESTS = {
  // stay = total seconds resting, split around the requests (tuning).
  tourist: { patience: 12, tip: 1.0, bags: 1, requests: [1, 2], stay: [16, 24] },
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
  arrivalWindow: 150, // seconds on the clock (2:30, inside the doc's 2 to 3 min)
  gap: [13, 18], // seconds between arrivals, tuning
  rush: [55, 85], // a mid-shift rush, tuning
  rushGap: [8, 10],
  goalShare: 0.6,
  expertShare: 0.85,
};
