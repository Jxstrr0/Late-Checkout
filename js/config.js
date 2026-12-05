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
  tourist: { patience: 12, tip: 1.0, bags: 1, stay: [12, 18] }, // stay: tuning
};

export const RULES = {
  hearts: 5,
  queueMax: 6,
  cartSlots: 2,
  cleanTime: 3,
  pickupTime: 0.35, // tuning
  deliverTime: 0.35, // tuning
  collectTime: 0.5, // tuning
  walkSpeed: 160, // px per second, tuning
  stairsTime: 1.0, // seconds per floor, tuning (the elevator replaces this in stage 2)
  guestSpeed: 110, // tuning
  lobbySlots: 4,
  maxMult: 4,
};

export const POINTS = {
  room: 20,
  luggage: 30,
  clean: 20,
  walkout: -100,
  tipBase: 100,
};

export const SHIFT = {
  arrivalWindow: 150, // seconds on the clock (2:30, inside the doc's 2 to 3 min)
  gap: [8, 12], // seconds between arrivals, tuning
  rush: [55, 85], // a mid-shift rush, tuning
  rushGap: [5, 7],
  goalShare: 0.6,
  expertShare: 0.85,
};
