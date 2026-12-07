// House art for Hotels 2 to 5. The Starlite is the plain introduction to the
// cutaway hotel; from the Marlow on, each hotel has its own building, drawn
// here in the same Crisp Gouache look (soft rounded shapes, no outlines, the
// muted storybook palette):
//
//   Hotel Marlow        a brick and brass Art Deco hotel downtown: a stepped
//                       crown, a water tower, a neon sign, a jazz lobby
//   Stillwater Lodge    a log lodge on a lake: a peaked gable, log walls, a
//                       fieldstone chimney that runs down as the lift shaft
//   Larch Ridge Resort  a snowy alpine chalet: wide eaves, dormers, carved
//                       wood, a glass lift looking out on the peaks
//   The Grand Tamarack  a grand hotel: a mansard roof and a domed tower,
//                       marble and gilt, a brass lift cage, a chandelier
//   The Sandpiper       a boardwalk hotel on the beach: a sun deck on top
//                       with two striped beach huts, a lighthouse that
//                       carries the lift, shiplap and seafoam inside
//
// Everything is cosmetic and nothing here moves a door, a station or a
// guest. Bought styles (js/style.js) still go on top: wall colours tint the
// logs and plaster, wallpaper covers the upper wall, roof colours repaint
// the house roof, and so on. Almost all of it is painted once into the
// renderer's still picture (render.js paintStill); only the few things that
// move (the airship, the gondola, the gulls, the sea and its sailboat, the
// lighthouse beam, the lift lamps and dial) are
// drawn each frame.

import { shade, mix } from './style-draw.js';
import { W, BUILDING, SHAFT, BOTTOM_BAR, H } from './layout.js';
import * as inland from './hotel-art-inland.js';
import * as north from './hotel-art-north.js';
import * as ice from './hotel-art-ice.js';
import * as river from './hotel-art-river.js';

// The file that draws a hotel past the boardwalk (inland, up north, the ice
// hotel, or Chapter 2's River Road), or null for the hotels drawn here. (Read when called, not when this file
// loads, because those files borrow this file's helpers.)
const far = (key) => (inland.INLAND.has(key) ? inland : north.NORTH.has(key) ? north : ice.ICE.has(key) ? ice : river.RIVER.has(key) ? river : null);

const { x0: X0, x1: X1, top: TOP, ground: GROUND } = BUILDING;
const CREAM = '#f6efe0';
const BRASS = '#d2ad5a';
const WARM = '#f2c46d'; // a lit window
const SNOW = '#fbfaf6';
const TIMBER = '#6b4f3a';
const CANOE = '#b5584b';
const LACQUER = '#4f4154'; // the Marlow's black lacquer trim
const BRICK = '#b98271'; // and its dusty brick
const NEON = '#f4a3b5';
const PALE_STONE = '#efe3d6';
const CORAL = '#df7a64'; // the Sandpiper's beach colours
const FOAM = '#8fc7bb';
const TRIM = '#fbf7ee';
const ROPE = '#c8a878';
const IRON = '#4f5961'; // the lighthouse's gallery and lantern frame
const HORIZON = TOP + 16; // the sea's far edge behind the Sandpiper's deck
const LANTERN = { x: SHAFT.cx, y: TOP - 24 }; // the lamp in its lighthouse

// Which hotels have house art, and the few numbers the renderer needs from
// each: where the chimney smokes, where the pennant flies, where the lobby's
// water stain sits (clear of the house's own wall pieces).
export const HOUSES = {
  marlow: { smoke: { x: 284, y: TOP - 40 }, stain: 282 },
  stillwater: { smoke: { x: 344, y: TOP - 56 }, stain: 282 },
  larch: { smoke: { x: 37, y: TOP - 50 }, stain: 282 },
  grand: { smoke: null, flag: { x: 34, y: TOP - 52 }, stain: 70 },
  boardwalk: { smoke: null, flag: { x: 22, y: TOP - 34 }, stain: 134 },
  // Past the boardwalk (js/hotel-art-inland.js).
  canyon: { smoke: { x: 35, y: TOP - 40 }, stain: 134 },
  castle: { smoke: null, flag: { x: X0 + 2, y: TOP - 54 }, stain: 134 },
  // Up north (js/hotel-art-north.js).
  treetop: { smoke: null, stain: 134 },
  // The ice hotel (js/hotel-art-ice.js).
  ice: { smoke: null, stain: 118 },
  // Chapter 2, down the River Road (js/hotel-art-river.js).
  riverboat: { smoke: { x: 338, y: TOP - 66 }, stain: 134 },
  grain: { smoke: null, stain: 134 },
  springs: { smoke: { x: 344, y: TOP - 52 }, stain: 134 },
  roundhouse: { smoke: { x: 84, y: TOP - 52 }, stain: 134 },
  railway: { smoke: null, flag: { x: 77, y: TOP - 80 }, stain: 134 },
};
export const houseOf = (key) => HOUSES[key] || null;

// ------------------------------------------------------------ helpers

function rr(ctx, x, y, w, h, r, fill) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function box(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function disc(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}
function oval(ctx, x, y, rx, ry, fill, a = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
  ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, pts, colour, width, cap = 'round') {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.lineCap = 'butt';
}
// The same scatter every time: a small hash of two numbers, 0 to 1.
const rnd = (i, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function clipRect(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
}

// A gull in flight, two soft arcs.
function gull(ctx, x, y, s, colour = '#8c8f8a') {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, y - 1.5 * s);
  ctx.quadraticCurveTo(x - 2.4 * s, y - 3.4 * s, x, y);
  ctx.quadraticCurveTo(x + 2.4 * s, y - 3.4 * s, x + 5 * s, y - 1.5 * s);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// A warm halo behind a lamp.
function halo(ctx, x, y, r) {
  disc(ctx, x, y, r, 'rgba(255,226,160,0.3)');
  disc(ctx, x, y, r * 0.62, 'rgba(255,236,190,0.38)');
}

// A conifer in soft tiers, each a little wider than the one above; `snow`
// lays a white shoulder on every tier.
function conifer(ctx, x, top, base, half, colour, snow) {
  const tiers = Math.max(3, Math.round((base - top) / 24));
  for (let i = 0; i < tiers; i++) {
    const y0 = top + ((base - top) * i) / tiers;
    const y1 = top + ((base - top) * Math.min(tiers, i + 1.3)) / tiers;
    const w = half * (0.34 + (0.66 * (i + 1)) / tiers);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y0 - 5);
    ctx.quadraticCurveTo(x + w * 0.45, y1 - 7, x + w, y1);
    ctx.quadraticCurveTo(x, y1 - 6, x - w, y1);
    ctx.quadraticCurveTo(x - w * 0.45, y1 - 7, x, y0 - 5);
    ctx.fill();
    if (snow) {
      ctx.fillStyle = SNOW;
      ctx.beginPath();
      ctx.moveTo(x, y0 - 5);
      ctx.quadraticCurveTo(x + w * 0.3, y0 + (y1 - y0) * 0.4, x + w * 0.62, y0 + (y1 - y0) * 0.62);
      ctx.quadraticCurveTo(x + w * 0.2, y0 + (y1 - y0) * 0.42, x, y0 + (y1 - y0) * 0.52);
      ctx.quadraticCurveTo(x - w * 0.2, y0 + (y1 - y0) * 0.42, x - w * 0.62, y0 + (y1 - y0) * 0.62);
      ctx.quadraticCurveTo(x - w * 0.3, y0 + (y1 - y0) * 0.4, x, y0 - 5);
      ctx.fill();
    }
  }
}

// A mountain with a snow cap.
function peak(ctx, ax, ay, base, half, rock, cap = 0.36) {
  const h = base - ay;
  poly(ctx, [[ax - half, base], [ax - half * 0.52, ay + h * 0.5], [ax - half * 0.34, ay + h * 0.4], [ax, ay], [ax + half * 0.26, ay + h * 0.3], [ax + half * 0.44, ay + h * 0.36], [ax + half, base]], rock);
  const c = h * cap;
  poly(ctx, [[ax, ay], [ax + half * 0.24, ay + c * 0.82], [ax + half * 0.12, ay + c * 0.7], [ax + half * 0.06, ay + c * 1.06], [ax - half * 0.06, ay + c * 0.78], [ax - half * 0.17, ay + c * 1.12], [ax - half * 0.29, ay + c * 0.9]], SNOW);
}

// Rounded field stones in a mortar bed, row on row.
function stones(ctx, x, y, w, h, seed, tones, mortar, rowH = 12) {
  clipRect(ctx, x, y, w, h);
  box(ctx, x, y, w, h, mortar);
  let row = 0;
  for (let yy = y + 1; yy < y + h; yy += rowH, row++) {
    let xx = x - rnd(row, seed) * 12;
    let i = 0;
    while (xx < x + w) {
      const sw = 11 + rnd(row * 31 + i, seed + 1) * 11;
      const sh = rowH - 2 - rnd(row * 17 + i, seed + 2) * 1.5;
      const tone = tones[Math.floor(rnd(row * 13 + i, seed + 3) * tones.length)];
      rr(ctx, xx + 1, yy + (rowH - 2 - sh), sw - 2, sh, 4.5, tone);
      // A paler top where the light catches the stone.
      if (rnd(row * 7 + i, seed + 4) > 0.45) rr(ctx, xx + 3, yy + (rowH - 2 - sh) + 1, sw - 7, 2, 1, 'rgba(255,250,240,0.2)');
      xx += sw;
      i++;
    }
  }
  ctx.restore();
}

// A log seen end-on: bark, pale wood, a growth ring.
function logEnd(ctx, x, y, r, wood) {
  disc(ctx, x, y, r, shade(wood, -0.3));
  disc(ctx, x, y, r - 1, shade(wood, 0.12));
  ctx.strokeStyle = shade(wood, -0.12);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.4, r - 2.2), 0, Math.PI * 2);
  ctx.stroke();
}

// A small heart, for the chalet's carved and painted trim.
function heart(ctx, x, y, s, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.3, y - s * 0.1, x, y + s * 0.9);
  ctx.fill();
}

// Brick in running bond, a few bricks a touch darker or paler.
function bricks(ctx, x, y, w, h, base, seed = 0, rowH = 6.5, bw = 14) {
  clipRect(ctx, x, y, w, h);
  box(ctx, x, y, w, h, shade(base, 0.2));
  let row = 0;
  for (let yy = y; yy < y + h; yy += rowH, row++) {
    let i = 0;
    for (let xx = x - (row % 2 ? bw / 2 : 0); xx < x + w; xx += bw, i++) {
      const r = rnd(row * 37 + i, seed);
      box(ctx, xx + 0.5, yy + 0.5, bw - 1, rowH - 1, r > 0.8 ? shade(base, -0.09) : r < 0.18 ? shade(base, 0.08) : base);
    }
  }
  ctx.restore();
}

// A half sunburst, the Marlow's Art Deco motif: a brass half disc with rays.
function sunFan(ctx, cx, cy, r, fill, ray) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = ray;
  ctx.lineWidth = Math.max(0.6, r * 0.11);
  ctx.beginPath();
  for (const a of [-1.15, -0.58, 0, 0.58, 1.15]) {
    ctx.moveTo(cx + Math.sin(a) * r * 0.3, cy - Math.cos(a) * r * 0.3);
    ctx.lineTo(cx + Math.sin(a) * r * 0.92, cy - Math.cos(a) * r * 0.92);
  }
  ctx.stroke();
}

// ------------------------------------------------------------ backdrop

// What stands behind the building: seen over the roof and down the thin
// strips of sky either side of it. It stands still, so it is painted into
// the renderer's still picture, before the roof and walls. houseSky and
// houseFront add the few things that move.
export function houseBackdrop(ctx, key) {
  if (far(key)) return far(key).backdrop(ctx, key);
  if (key === 'marlow') {
    // Downtown: pale towers over the roof and down both sides, a window
    // lit here and there.
    const tower = (x, top, w, tone, crown) => {
      box(ctx, x, top, w, GROUND - top, tone);
      if (crown === 'step') {
        box(ctx, x + 4, top - 5, w - 8, 5, tone);
        box(ctx, x + w / 2 - 4, top - 10, 8, 5, tone);
        box(ctx, x + w / 2 - 0.5, top - 19, 1, 9, tone);
      } else if (crown === 'spire') {
        poly(ctx, [[x + 3, top], [x + w / 2, top - 14], [x + w - 3, top]], tone);
        box(ctx, x + w / 2 - 0.5, top - 22, 1, 9, tone);
      }
      const visible = x < X0 || x + w > X1 ? GROUND - 24 : TOP;
      let i = 0;
      for (let yy = top + 6; yy < visible; yy += 9) {
        for (let xx = x + 3.5; xx < x + w - 5; xx += 6.5, i++) box(ctx, xx, yy, 3, 4.6, rnd(i, x) > 0.74 ? 'rgba(246,226,170,0.9)' : 'rgba(118,110,138,0.26)');
      }
    };
    tower(100, 84, 24, '#d9d6df');
    tower(74, 70, 28, '#cbc7d5', 'spire');
    tower(-12, 80, 34, '#d3cfdb', 'step');
    tower(270, 76, 30, '#d9d6df', 'step');
    tower(294, 88, 22, '#cbc7d5');
    tower(360, 66, 40, '#d3cfdb', 'step');
    // The sidewalk and the kerb either side, and a hydrant on the corner.
    for (const x of [0, X1]) {
      box(ctx, x, GROUND, 16, H - BOTTOM_BAR - GROUND, '#d2cbc9');
      box(ctx, x, GROUND, 16, 1.5, '#e4dedb');
      box(ctx, x, GROUND + 13, 16, 1.4, '#b7afae');
      box(ctx, x, GROUND + 14.4, 16, 6, '#8f8892');
      box(ctx, x + (x ? 10 : 5), GROUND + 1.5, 0.9, 11.5, '#bdb5b4');
    }
    rr(ctx, 379.4, GROUND - 11, 6.2, 11, 2, '#c2584b');
    disc(ctx, 382.5, GROUND - 11, 3.1, '#c2584b');
    box(ctx, 377.6, GROUND - 7.4, 9.8, 2.6, '#a8473d');
    rr(ctx, 381, GROUND - 15.4, 3, 2.6, 1, '#a8473d');
    box(ctx, 380.6, GROUND - 10.6, 1, 6, 'rgba(255,255,255,0.3)');
  } else if (key === 'stillwater') {
    // Far shore hills, then pines closing in on both sides.
    oval(ctx, 70, TOP + 6, 130, 36, '#d3dccf');
    oval(ctx, 318, TOP + 8, 150, 30, '#d3dccf');
    for (const [x, top, base, half] of [[78, 82, 150, 15], [44, 74, 160, 18], [306, 84, 150, 14], [388, 74, 190, 20]]) conifer(ctx, x, top, base, half, '#b7c9b8');
    for (const [x, top, base, half] of [[16, 62, 190, 22], [366, 60, 190, 20]]) conifer(ctx, x, top, base, half, '#9fb8a4');
    // Down the sides: trunks and boughs, nearer and darker toward the water.
    for (const side of [0, 1]) {
      const m = (x) => (side ? W - x : x);
      conifer(ctx, m(3), 150, 350, 21, '#a6bda9');
      conifer(ctx, m(10), 318, 520, 22, '#93ad9a');
      box(ctx, m(1) - 2, 500, 4, 200, '#8a7560');
      conifer(ctx, m(1), 470, 678, 24, '#84a08d');
    }
    // The lake at the foot, a dock on the left where guests come ashore,
    // reeds and a loon on the right.
    for (const x of [0, X1]) {
      box(ctx, x, GROUND - 22, 16, H - BOTTOM_BAR - GROUND + 22, '#a9c8cc');
      box(ctx, x, GROUND - 22, 16, 2, '#c6dcdc');
      box(ctx, x + 3, GROUND - 12, 8, 1, '#c6dcdc');
      box(ctx, x + 6, GROUND + 9, 9, 1, '#c6dcdc');
    }
    box(ctx, 2, GROUND, 3, 20, '#6f5540');
    box(ctx, 11, GROUND, 3, 20, '#6f5540');
    box(ctx, 0, GROUND - 1, 16, 5, '#a67c52');
    box(ctx, 0, GROUND - 1, 16, 1, '#c29a6c');
    for (const x of [5, 10]) box(ctx, x, GROUND - 1, 1, 5, '#8a6240');
    for (const [x, h] of [[378, 20], [381, 27], [385, 17]]) {
      box(ctx, x, GROUND - h + 4, 1.2, h, '#7f9d7c');
      rr(ctx, x - 1.1, GROUND - h, 3.4, 8, 1.7, '#7a5a3e');
    }
  } else if (key === 'larch') {
    // Snowy firs down both sides, and drifts at the foot (the range behind
    // the roof is in houseSky, so the gondola can pass in front of it).
    for (const side of [0, 1]) {
      const m = (x) => (side ? W - x : x);
      conifer(ctx, m(3), 132, 300, 19, '#93ad9d', true);
      conifer(ctx, m(11), 290, 470, 21, '#86a192', true);
      conifer(ctx, m(0), 452, 690, 24, '#789483', true);
    }
    oval(ctx, 6, GROUND + 2, 18, 13, SNOW);
    oval(ctx, W - 6, GROUND + 2, 18, 13, SNOW);
    box(ctx, 0, GROUND, 16, H - BOTTOM_BAR - GROUND, SNOW);
    box(ctx, X1, GROUND, 16, H - BOTTOM_BAR - GROUND, SNOW);
    oval(ctx, 9, GROUND + 14, 9, 2, '#e3eaec');
    oval(ctx, W - 8, GROUND + 12, 8, 2, '#e3eaec');
    // A pair of skis and their poles, left standing in the drift.
    for (const [x, c, lean] of [[380.5, '#b8463f', -0.05], [385, '#4f7d80', 0.04]]) {
      ctx.save();
      ctx.translate(x, GROUND + 6);
      ctx.rotate(lean);
      rr(ctx, -1.5, -62, 3, 62, 1.5, c);
      box(ctx, -1.5, -34, 3, 4, '#3b302b');
      ctx.restore();
    }
    box(ctx, 377, GROUND - 40, 0.9, 44, '#6f6156');
    disc(ctx, 377.4, GROUND - 2, 2.2, '#6f6156');
  } else if (key === 'grand') {
    // A long banner down the wall on the entrance side.
    box(ctx, 1, 300, 13, 2, '#4e4a52');
    poly(ctx, [[3, 302], [13, 302], [13, 372], [8, 365], [3, 372]], '#8a3f45');
    box(ctx, 3, 302, 10, 2.5, '#d6b45c');
    poly(ctx, [[8, 318], [11, 324], [8, 330], [5, 324]], '#d6b45c');
    poly(ctx, [[8, 340], [10.4, 344.5], [8, 349], [5.6, 344.5]], 'rgba(214,180,92,0.7)');
    // Street lamps on wrought iron posts either side of the hotel.
    for (const x of [8, W - 8]) {
      box(ctx, x - 1.2, GROUND - 96, 2.4, 96, '#4e4a52');
      rr(ctx, x - 3.5, GROUND - 8, 7, 8, 2, '#4e4a52');
      box(ctx, x - 5.5, GROUND - 97, 11, 1.6, '#4e4a52');
      for (const dx of [-5, 5]) {
        halo(ctx, x + dx, GROUND - 103, 8);
        disc(ctx, x + dx, GROUND - 103, 3.6, '#fbf1d8');
        box(ctx, x + dx - 2, GROUND - 99.5, 4, 1.4, '#4e4a52');
      }
      disc(ctx, x, GROUND - 99, 1.6, '#4e4a52');
    }
    // A red carpet out to the street between brass posts, and a clipped
    // bay tree in a tub at the far corner.
    box(ctx, 0, GROUND, 16, H - BOTTOM_BAR - GROUND, '#8a3f45');
    box(ctx, 0, GROUND, 16, 1.5, '#d6b45c');
    box(ctx, 0, GROUND + 17, 16, 1.5, '#d6b45c');
    box(ctx, X1, GROUND, 16, H - BOTTOM_BAR - GROUND, '#d9d2c2');
    box(ctx, X1, GROUND, 16, 2, '#ece6d8');
    rr(ctx, 378, GROUND - 13, 11, 13, 2, '#e9e1d2');
    box(ctx, 378, GROUND - 13, 11, 2, '#f6efe0');
    box(ctx, 383, GROUND - 26, 1.4, 14, '#7a5a3e');
    disc(ctx, 383.6, GROUND - 31, 7.2, '#7f9d83');
    disc(ctx, 381.6, GROUND - 33, 3, '#93ad95');
  } else if (key === 'boardwalk') {
    // The sea runs down both sides (houseSky paints it, so it can move).
    // At the foot, dunes with sea grass, and the boardwalk's planks out
    // past the corners; a surfboard leans by the door and a striped beach
    // umbrella stands in the sand on the far side.
    const sand = '#ead6ad';
    for (const x of [0, X1]) {
      oval(ctx, x + 8, GROUND - 4, 20, 26, sand);
      oval(ctx, x + 8, GROUND - 22, 13, 4, shade(sand, 0.08));
      for (let i = 0; i < 4; i++) {
        const gx = x + 2 + i * 4 + rnd(i, x) * 2, gh = 9 + rnd(i, x + 1) * 7;
        line(ctx, [[gx, GROUND - 18 + i], [gx - 2 + rnd(i, 3) * 4, GROUND - 18 + i - gh]], '#a3b48a', 1);
      }
      const plank = '#c4a57c';
      box(ctx, x, GROUND - 2, 16, H - BOTTOM_BAR - GROUND + 2, plank);
      box(ctx, x, GROUND - 2, 16, 1.2, shade(plank, 0.16));
      ctx.fillStyle = shade(plank, -0.16);
      for (let y = GROUND + 4; y < H - BOTTOM_BAR; y += 5.5) ctx.fillRect(x, y, 16, 0.9);
      ctx.fillRect(x + 7, GROUND - 1, 0.9, 5);
    }
    ctx.save();
    ctx.translate(7, GROUND - 2);
    ctx.rotate(-0.12);
    oval(ctx, 0, -29, 4.4, 29, '#e58a73');
    box(ctx, -0.5, -56, 1, 54, TRIM);
    ctx.restore();
    box(ctx, 384, GROUND - 52, 1.3, 52, '#9a7350');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(384.6, GROUND - 51, 19, 11, 0, Math.PI, 0);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 8; i++) box(ctx, 365 + i * 5, GROUND - 64, 5, 14, i % 2 ? TRIM : CORAL);
    ctx.restore();
    disc(ctx, 384.6, GROUND - 62.5, 1.4, '#9a7350');
  }
}

// The Larch gondola: one cabin crossing every 46 seconds on a cable that
// sags from the left (y 79) to the right (y 62), over a tower at each end.
// gondolaAt gives the cabin's grip for a time in seconds (0 parks it, for
// motion off); js/main.js uses it too, so the sounds keep time with it.
export const GONDOLA = { period: 46, pylons: [12, 366] };
const cableY = (x) => {
  const v = (x + 4) / (W + 8);
  return (1 - v) * (1 - v) * 79 + 2 * v * (1 - v) * 73 + v * v * 62;
};
export function gondolaAt(t = 0) {
  const u = t ? (t / GONDOLA.period) % 1 : 0.31;
  const x = -12 + (W + 24) * u;
  return { x, y: cableY(x), u };
}

// Drawn each frame in the sky, behind the still picture: the Larch range
// with a little red gondola riding a cable across it, and the gulls that
// wheel over the Grand. t is seconds, 0 with motion off.
export function houseSky(ctx, key, t = 0) {
  if (far(key)) return far(key).sky(ctx, key, t);
  if (key === 'marlow') {
    // An airship idling across downtown, behind the towers.
    const u = t ? (t / 90) % 1 : 0.36;
    const bx = -30 + (W + 60) * u, by = 67 + (t ? Math.sin(t * 0.5) * 1.2 : 0);
    poly(ctx, [[bx - 11, by], [bx - 19, by - 5.5], [bx - 15.5, by], [bx - 19, by + 5.5]], '#7d5f8f');
    oval(ctx, bx, by, 15.5, 5.6, '#f1e7dc');
    oval(ctx, bx, by + 2, 13.5, 3.2, 'rgba(125,95,143,0.2)');
    box(ctx, bx - 9, by - 0.6, 18, 1.2, '#c98a94');
    rr(ctx, bx - 4.5, by + 4.8, 9, 3, 1.4, '#7d5f8f');
  } else if (key === 'larch') {
    // Only the summits show over the roof, so only they are filled.
    clipRect(ctx, 0, 40, W, TOP - 36);
    peak(ctx, 216, 62, 150, 130, '#c2cfd0', 0.3);
    peak(ctx, 66, 54, 150, 120, '#aebfc3', 0.34);
    peak(ctx, 348, 57, 150, 104, '#aebfc3', 0.34);
    ctx.restore();
    ctx.strokeStyle = 'rgba(78,61,49,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4, 79);
    ctx.quadraticCurveTo(W / 2, 73, W + 4, 62);
    ctx.stroke();
    // Two slim towers carry the cable, one at each end where it clears the
    // roof; their feet hide behind it. The cabin's grip rolls over each one
    // with a soft clunk (js/audio.js, timed from gondolaAt).
    for (const px of GONDOLA.pylons) {
      const py = cableY(px);
      line(ctx, [[px - 1.2, py], [px - 4.2, py + 34]], '#6d5a4c', 1.3);
      line(ctx, [[px + 1.2, py], [px + 4.2, py + 34]], '#6d5a4c', 1.3);
      for (const k of [8, 17, 26]) line(ctx, [[px - 1.2 - k * 0.088, py + k - 6], [px + 1.2 + k * 0.088, py + k]], 'rgba(109,90,76,0.7)', 0.7, 'butt');
      box(ctx, px - 4.5, py - 1.2, 9, 1.4, '#4e3d31');
      disc(ctx, px - 2.6, py - 0.2, 1.1, '#4e3d31');
      disc(ctx, px + 2.6, py - 0.2, 1.1, '#4e3d31');
    }
    const { x: gx, y: gy } = gondolaAt(t);
    box(ctx, gx - 2.5, gy - 1, 5, 1.6, '#4e3d31');
    box(ctx, gx - 0.6, gy, 1.2, 5, '#4e3d31');
    rr(ctx, gx - 7, gy + 4.5, 14, 10.5, 3, '#b8463f');
    box(ctx, gx - 5.2, gy + 6.6, 10.4, 3.6, '#f3ead6');
    box(ctx, gx - 0.5, gy + 6.6, 1, 3.6, '#b8463f');
    box(ctx, gx - 7, gy + 12, 14, 1, '#96382f');
  } else if (key === 'grand') {
    const d = (k) => (t ? Math.sin(t * 0.45 + k) : 0);
    gull(ctx, 110 + d(0) * 9, 67 + d(1.6) * 2.5, 1);
    gull(ctx, 134 + d(2.1) * 7, 61 + d(0.4) * 2, 0.75);
    gull(ctx, 268 + d(4) * 8, 64 + d(3) * 2.5, 0.85);
  } else if (key === 'boardwalk') {
    // The sea behind the Sandpiper, seen through its open sun deck and down
    // both sides: a far island, glints drifting on the swell, a sailboat
    // crossing on the horizon every two minutes, and gulls over the roof
    // (one wheels low over the deck).
    oval(ctx, 82, HORIZON, 30, 5, '#b2c8b8');
    oval(ctx, 104, HORIZON, 14, 7.5, '#a5bfae');
    const sea = ctx.createLinearGradient(0, HORIZON, 0, GROUND);
    sea.addColorStop(0, '#a3cdcb');
    sea.addColorStop(0.3, '#8bbfc0');
    sea.addColorStop(1, '#6fa5ad');
    box(ctx, 0, HORIZON, W, GROUND - HORIZON, sea);
    box(ctx, 0, HORIZON, W, 1.3, 'rgba(255,255,255,0.6)');
    ctx.fillStyle = 'rgba(240,250,248,0.62)';
    for (let i = 0; i < 70; i++) {
      const drift = t ? t * (2 + rnd(i, 2) * 3) : 0;
      const x = (rnd(i, 1) * (W + 20) + drift) % (W + 20) - 10;
      const y = HORIZON + 5 + rnd(i, 3) * (GROUND - HORIZON - 40);
      ctx.fillRect(x, y, 2.5 + rnd(i, 4) * 5 * (0.4 + (y - HORIZON) / 500), 0.9);
    }
    const u = t ? (t / 120) % 1 : 0.42;
    const bx = -20 + (W + 40) * u, by = HORIZON + 0.5 + (t ? Math.sin(t * 1.4) * 0.4 : 0);
    poly(ctx, [[bx - 7, by - 2.4], [bx + 7.5, by - 2.4], [bx + 5, by + 0.8], [bx - 5, by + 0.8]], '#7a5a46');
    poly(ctx, [[bx + 0.6, by - 3.2], [bx + 0.6, by - 16], [bx + 7, by - 3.2]], '#fbf5e8');
    poly(ctx, [[bx - 0.6, by - 3.2], [bx - 0.6, by - 12.5], [bx - 6, by - 3.2]], '#e58a73');
    box(ctx, bx - 0.4, by - 17, 0.8, 14, '#7a5a46');
    const d = (k) => (t ? Math.sin(t * 0.45 + k) : 0);
    gull(ctx, 92 + d(0) * 10, 64 + d(1.6) * 2.5, 1);
    gull(ctx, 118 + d(2.1) * 7, 57 + d(0.4) * 2, 0.75);
    gull(ctx, 262 + d(4) * 9, 70 + d(3) * 2.5, 0.85);
    gull(ctx, 236 + d(5) * 22, 119 + d(2.4) * 2, 0.8, '#7d8582');
  }
}

// Drawn each frame over the still picture: a loon bobbing on the lake
// beside the Stillwater.
export function houseFront(ctx, key, t = 0) {
  if (far(key)) return far(key).front(ctx, key, t);
  if (key === 'marlow') {
    // Two pigeons on the parapet, one pecking, and the warning light on the
    // mast blinking over the lift's machine room.
    const pigeon = (x, dir, peck) => {
      const y = TOP - 23.5;
      poly(ctx, [[x - dir * 3, y - 3.4], [x - dir * 7.4, y - 2.2], [x - dir * 3, y - 1.2]], '#7f7a8c');
      oval(ctx, x, y - 3, 3.9, 2.8, '#8f8a9b');
      oval(ctx, x - dir * 0.6, y - 3, 2.4, 1.5, '#a5a0b0');
      disc(ctx, x + dir * 3.2, y - 5.6 + peck, 1.9, '#7b7688');
      box(ctx, x + dir * 4.4 - (dir < 0 ? 1.6 : 0), y - 5.6 + peck, 1.6, 0.9, '#d6a441');
      box(ctx, x - 0.9, y - 0.6, 0.8, 1.8, '#c98a94');
      box(ctx, x + 0.5, y - 0.6, 0.8, 1.8, '#c98a94');
    };
    const k = t ? Math.max(0, Math.sin(t * 2.6)) * Math.max(0, Math.sin(t * 0.43)) : 0;
    pigeon(96, 1, k * 3.2);
    pigeon(108, -1, t ? Math.max(0, Math.sin(t * 0.31 + 2)) * 0.8 : 0);
    const on = t ? t % 1.8 < 0.9 : true;
    if (on) disc(ctx, 366, TOP - 56, 4.4, 'rgba(232,99,90,0.28)');
    disc(ctx, 366, TOP - 56, 1.7, on ? '#e8635a' : '#8d5d5d');
    return;
  }
  if (key === 'larch') {
    // The lobby fire: three flames that lick and lean, and a warm glow on
    // the hearth and the floor in front (still, with motion off).
    const x = LARCH_FIRE.x, g = GROUND;
    const f = (k, a = 1) => (t ? 1 + Math.sin(t * (7 + k) + k * 2.1) * 0.18 * a + Math.sin(t * (13 + k * 3)) * 0.1 * a : 1);
    oval(ctx, x, g + 3, 26 * f(0, 0.4), 4, 'rgba(246,195,90,0.16)');
    disc(ctx, x, g - 10, 15 * f(1, 0.3), 'rgba(246,195,90,0.13)');
    const flame = (fx, h, w, c, lean) => {
      ctx.beginPath();
      ctx.moveTo(fx - w, g - 8);
      ctx.quadraticCurveTo(fx - w * 0.9, g - 8 - h * 0.6, fx + lean, g - 8 - h);
      ctx.quadraticCurveTo(fx + w * 0.9, g - 8 - h * 0.6, fx + w, g - 8);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    };
    const lean = (k) => (t ? Math.sin(t * (3 + k) + k) * 1.2 : 0);
    flame(x - 4.5, 9 * f(2), 3.4, '#e8894a', lean(1));
    flame(x + 4.5, 8 * f(3), 3.2, '#e8894a', lean(2));
    flame(x, 13 * f(4), 4.6, '#f2a347', lean(3));
    flame(x, 8.5 * f(5), 2.8, '#f6c35a', lean(4) * 0.6);
    flame(x, 4.5 * f(6), 1.5, '#fff3cf', 0);
    return;
  }
  if (key === 'boardwalk') {
    // The lighthouse lamp turns: its beam sweeps out across the sky and
    // back, and the lamp flares as it faces the street (pointing left and
    // still, with motion off).
    const lx = LANTERN.x, ly = LANTERN.y;
    const a = t ? t * 0.9 : 2.6;
    const c = Math.cos(a), face = Math.max(0, Math.sin(a));
    const len = 160 * Math.abs(c), dir = c < 0 ? -1 : 1;
    if (len > 8) {
      const g = ctx.createLinearGradient(lx, 0, lx + dir * len, 0);
      g.addColorStop(0, 'rgba(255,240,190,0.5)');
      g.addColorStop(1, 'rgba(255,240,190,0)');
      poly(ctx, [[lx, ly - 3], [lx + dir * len, ly - 4 - len * 0.13], [lx + dir * len, ly + 4 + len * 0.13], [lx, ly + 3]], g);
    }
    disc(ctx, lx, ly, 8 + face * 9, `rgba(255,236,170,${(0.22 + face * 0.4).toFixed(3)})`);
    disc(ctx, lx, ly, 3.8, '#fff6d2');
    return;
  }
  if (key !== 'stillwater') return;
  const bob = t ? Math.sin(t * 1.3) * 0.6 : 0;
  oval(ctx, 383, GROUND + 12 + bob, 5, 2.4, '#3f4a4a');
  rr(ctx, 385.5, GROUND + 6 + bob, 2.4, 6, 1.2, '#3f4a4a');
  disc(ctx, 387, GROUND + 6.5 + bob, 1.9, '#3f4a4a');
  box(ctx, 388.5, GROUND + 6 + bob, 2, 1, '#3f4a4a');
  box(ctx, 380.5, GROUND + 11 + bob, 4, 1, 'rgba(246,239,224,0.8)');
}

// Is (x, y) open sky around this house: beside the building, or above its
// roof line? The season's falling snow, petals and leaves are drawn over the
// still picture only where this says so, so they fall in front of the trees
// and the mountains but behind the building.
export function openSky(key) {
  const pts = roofLine(key);
  const gap = far(key)?.openGap?.(key); // a gap in the building open to the sky (the treetop's, the elevator's, the springs')
  return (x, y) => {
    if (x < X0 - 5 || x > X1 + 5) return true;
    if (gap && x > gap.x0 && x < gap.x1 && y > gap.y0 && y < gap.y1) return true;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      if (x >= ax && x <= bx) return y < ay + ((by - ay) * (x - ax)) / Math.max(1, bx - ax) - 3;
    }
    return y < TOP - 4;
  };
}

// ------------------------------------------------------------ roofs

// The roof's top edge from eave to eave, for the season styles: snow,
// blossom and leaves settle along it (style-draw.js drawSeasonRoof).
export function roofLine(key) {
  if (far(key)) return far(key).roofLine(key);
  if (key === 'marlow') {
    return [[X0 - 6, TOP - 22], [140, TOP - 22], [140, TOP - 34], [158, TOP - 34], [158, TOP - 42], [174, TOP - 42], [174, TOP - 49], [216, TOP - 49], [216, TOP - 42], [232, TOP - 42], [232, TOP - 34],
      [250, TOP - 34], [250, TOP - 22], [305, TOP - 22], [305, TOP - 30], [312, TOP - 30], [312, TOP - 38], [376, TOP - 38], [376, TOP - 30], [383, TOP - 30]];
  }
  if (key === 'stillwater') return [[X0 - 12, TOP], [X0 + 12, TOP - 22], [134, TOP - 22], [195, TOP - 54], [256, TOP - 22], [X1 - 12, TOP - 22], [X1 + 12, TOP]];
  if (key === 'larch') return [[X0 - 16, TOP - 3], [X0 + 26, TOP - 30], [X1 - 26, TOP - 30], [X1 + 16, TOP - 3]];
  if (key === 'grand') return [[X0 - 6, TOP], [X0 + 5, TOP - 30], [306, TOP - 30], [310, TOP - 43], [326, TOP - 54], [344, TOP - 57], [362, TOP - 54], [378, TOP - 43]];
  if (key === 'boardwalk') return [[X0 - 7, TOP - 5], [308, TOP - 5], [308, TOP - 9], [380, TOP - 9]];
  return null;
}

// Straight rows of wooden shakes or shingles inside the current clip.
function shakes(ctx, xa, xb, ya, yb, roof, rowH = 7) {
  let row = 0;
  for (let y = ya; y < yb; y += rowH, row++) {
    box(ctx, xa, y + rowH - 1.2, xb - xa, 1.2, shade(roof, -0.16));
    box(ctx, xa, y, xb - xa, 1, shade(roof, 0.1));
    ctx.fillStyle = shade(roof, -0.12);
    for (let x = xa + (row % 2) * 5 + rnd(row, 9) * 3; x < xb; x += 9 + rnd(x, row) * 3) ctx.fillRect(x, y + 1, 1, rowH - 2);
  }
}

// The whole roof, painted once into the still picture. o.snow: the chalet
// wears its own snow unless a blossom or autumn season has been picked.
export function houseRoof(ctx, key, C, o = {}) {
  if (far(key)) return far(key).roof(ctx, key, C, o);
  const roof = C.roof;
  if (key === 'marlow') {
    const stone = PALE_STONE, iron = '#5a5560';
    // A wooden water tower on iron legs, behind the parapet.
    line(ctx, [[49, TOP - 20], [51, TOP - 35]], iron, 1.4, 'butt');
    line(ctx, [[67, TOP - 20], [65, TOP - 35]], iron, 1.4, 'butt');
    line(ctx, [[50, TOP - 23], [66, TOP - 33]], iron, 0.9, 'butt');
    line(ctx, [[66, TOP - 23], [50, TOP - 33]], iron, 0.9, 'butt');
    box(ctx, 45.5, TOP - 36.4, 25, 2, iron);
    const wood = '#a97f5e';
    rr(ctx, 47, TOP - 52, 22, 16, 1.5, wood);
    ctx.fillStyle = shade(wood, -0.15);
    for (let x = 50.6; x < 68; x += 3.7) ctx.fillRect(x, TOP - 52, 0.8, 16);
    box(ctx, 47, TOP - 52, 3, 16, 'rgba(255,240,220,0.18)');
    box(ctx, 46.4, TOP - 48, 23.2, 1.2, iron);
    box(ctx, 46.4, TOP - 41, 23.2, 1.2, iron);
    poly(ctx, [[45, TOP - 52], [58, TOP - 60], [71, TOP - 52]], shade(roof, -0.12));
    poly(ctx, [[45, TOP - 52], [58, TOP - 60], [58, TOP - 52]], shade(roof, 0.04));
    // A steel flue that steams.
    box(ctx, 281, TOP - 35, 6, 14, '#9b95a1');
    box(ctx, 281, TOP - 35, 1.6, 14, '#b5b0ba');
    rr(ctx, 279.4, TOP - 38, 9.2, 3.4, 1.6, '#77717e');
    // The lift's machine room: brick with stepped shoulders, three tall lit
    // windows, a mast for the warning light.
    bricks(ctx, 305, TOP - 28, 78, 29, BRICK, 12);
    bricks(ctx, 312, TOP - 36, 64, 9, BRICK, 11);
    for (const dx of [-10, 0, 10]) {
      const hh = dx ? 17 : 22;
      rr(ctx, 344 + dx - 4.2, TOP - 5 - hh - 1.4, 8.4, hh + 2.6, 2, stone);
      rr(ctx, 344 + dx - 3, TOP - 5 - hh, 6, hh, 1.2, WARM);
      box(ctx, 344 + dx - 3, TOP - 5 - hh * 0.55, 6, 0.9, stone);
    }
    disc(ctx, 343, TOP - 22, 1.3, 'rgba(255,255,255,0.4)');
    rr(ctx, 310, TOP - 39.6, 68, 4.4, 2, roof);
    box(ctx, 311, TOP - 39.6, 66, 1, shade(roof, 0.2));
    for (const x of [303, 375]) {
      rr(ctx, x, TOP - 31.6, 10, 4.2, 2, roof);
      box(ctx, x + 1, TOP - 31.6, 8, 1, shade(roof, 0.2));
    }
    box(ctx, 365.3, TOP - 55, 1.4, 16, iron);
    line(ctx, [[366, TOP - 46], [361, TOP - 40]], iron, 0.7, 'butt');
    line(ctx, [[366, TOP - 46], [371, TOP - 40]], iron, 0.7, 'butt');
    // The parapet: brick with stone lozenges, under a coping in the roof colour.
    bricks(ctx, X0 - 5, TOP - 20, 310 - X0, 21, BRICK, 3);
    for (let x = X0 + 24; x < 300; x += 46) {
      if (x > 104 && x < 286) continue;
      poly(ctx, [[x, TOP - 15.5], [x + 5, TOP - 10], [x, TOP - 4.5], [x - 5, TOP - 10]], stone);
      poly(ctx, [[x, TOP - 12.6], [x + 2.4, TOP - 10], [x, TOP - 7.4], [x - 2.4, TOP - 10]], BRASS);
    }
    rr(ctx, X0 - 8, TOP - 23.6, 316 - X0, 4.6, 2, roof);
    box(ctx, X0 - 7, TOP - 23.6, 314 - X0, 1, shade(roof, 0.2));
    // The crown behind the sign: three stone steps, brass fins and a spire.
    const steps = [[140, 110, 34, 14], [158, 74, 42, 8], [174, 42, 49, 7]];
    steps.forEach(([x, w, up, h], i) => {
      bricks(ctx, x, TOP - up, w, h + 0.5, BRICK, 30 + i);
      rr(ctx, x - 2, TOP - up - 2.6, w + 4, 3.6, 1.6, roof);
      box(ctx, x - 1, TOP - up - 2.6, w + 2, 1, shade(roof, 0.2));
    });
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(195, TOP - 33, 17, Math.PI, 0);
    ctx.fill();
    sunFan(ctx, 195, TOP - 33, 14.5, BRASS, shade(BRASS, -0.28));
    box(ctx, 194.2, TOP - 60, 1.6, 9, BRASS);
    disc(ctx, 195, TOP - 60.4, 1.9, BRASS);
    // A stone band and a brass line where the roof meets the wall.
    box(ctx, X0 - 7, TOP - 3, X1 - X0 + 14, 4, stone);
    box(ctx, X0 - 7, TOP - 3, X1 - X0 + 14, 1, '#fbf6ee');
    box(ctx, X0 - 7, TOP + 0.2, X1 - X0 + 14, 0.9, 'rgba(201,162,39,0.8)');
  } else if (key === 'stillwater') {
    // Two low wings under cedar shakes.
    const wing = [[X0 - 12, TOP], [X0 + 12, TOP - 22], [X1 - 12, TOP - 22], [X1 + 12, TOP]];
    poly(ctx, wing, roof);
    ctx.save();
    poly(ctx, wing);
    ctx.clip();
    shakes(ctx, X0 - 12, X1 + 12, TOP - 22, TOP, roof, 7.4);
    ctx.restore();
    box(ctx, X0 + 9, TOP - 24.5, X1 - X0 - 18, 4, shade(roof, -0.24));
    box(ctx, X0 + 11, TOP - 24.5, X1 - X0 - 22, 1, shade(roof, 0.12));
    box(ctx, X0 - 12, TOP - 3, X1 - X0 + 24, 4, shade(roof, -0.28));
    box(ctx, X0 - 12, TOP - 3, X1 - X0 + 24, 1, shade(roof, 0.06));
    // The fieldstone chimney, standing on the lift shaft below.
    stones(ctx, 329, TOP - 50, 30, 34, 5, ['#c9c0b2', '#bdb3a4', '#d3cbbe', '#b3a999'], '#a39887', 10.5);
    rr(ctx, 325.5, TOP - 54, 37, 6, 2, '#958a7a');
    box(ctx, 326, TOP - 54, 36, 1.2, '#b9af9f');
    rr(ctx, 336, TOP - 58, 16, 5, 1.5, '#7d7366');
    // The big gable over the entrance: a log face under heavy bargeboards.
    const gx0 = 92, gx1 = 298, cx = 195, ay = TOP - 54;
    const face = shade(C.lobbyWall, -0.03);
    const tri = [[gx0 + 10, TOP + 1], [cx, ay + 6], [gx1 - 10, TOP + 1]];
    poly(ctx, tri, face);
    ctx.save();
    poly(ctx, tri);
    ctx.clip();
    for (let y = ay + 6; y < TOP + 1; y += 8) {
      box(ctx, gx0, y, gx1 - gx0, 2, shade(face, 0.1));
      box(ctx, gx0, y + 6.8, gx1 - gx0, 1.2, shade(face, -0.18));
    }
    // A soft shadow under the bargeboards.
    line(ctx, [[gx0 + 4, TOP + 5], [cx, ay + 9], [gx1 - 4, TOP + 5]], 'rgba(60,40,28,0.14)', 7, 'butt');
    ctx.restore();
    // A round attic window, lamp lit.
    disc(ctx, cx, ay + 16.5, 6.6, shade(roof, -0.22));
    disc(ctx, cx, ay + 16.5, 5, WARM);
    box(ctx, cx - 0.55, ay + 11.5, 1.1, 10, shade(roof, -0.22));
    box(ctx, cx - 5, ay + 15.95, 10, 1.1, shade(roof, -0.22));
    disc(ctx, cx - 1.8, ay + 14.6, 1.3, 'rgba(255,255,255,0.45)');
    // Bargeboards, with a lit top edge, and the purlins poking through.
    line(ctx, [[gx0 - 2, TOP + 2], [cx, ay], [gx1 + 2, TOP + 2]], shade(roof, -0.2), 7.5, 'butt');
    line(ctx, [[gx0 - 2, TOP - 0.6], [cx, ay - 2.6], [gx1 + 2, TOP - 0.6]], roof, 3.2, 'butt');
    line(ctx, [[gx0 - 2, TOP - 2.3], [cx, ay - 4.3], [gx1 + 2, TOP - 2.3]], shade(roof, 0.16), 1, 'butt');
    for (const u of [0.26, 0.62]) {
      for (const sx of [-1, 1]) logEnd(ctx, cx + sx * (cx - gx0) * (1 - u), TOP + 2 - (TOP + 2 - ay) * u + 6.5, 3.2, '#b08a5e');
    }
    logEnd(ctx, cx, ay + 5.2, 3.2, '#b08a5e');
  } else if (key === 'larch') {
    const e = 16;
    // The chimney first, so the roof's edge crosses its foot.
    box(ctx, 30, TOP - 46, 14, 30, shade(C.wall, -0.06));
    box(ctx, 30, TOP - 46, 3, 30, shade(C.wall, -0.14));
    rr(ctx, 27.5, TOP - 50, 19, 5, 1.5, TIMBER);
    const body = [[X0 - e, TOP + 2], [X0 - e, TOP - 4], [X0 + 26, TOP - 30], [X1 - 26, TOP - 30], [X1 + e, TOP - 4], [X1 + e, TOP + 2]];
    poly(ctx, body, roof);
    ctx.save();
    poly(ctx, body);
    ctx.clip();
    shakes(ctx, X0 - e, X1 + e, TOP - 30, TOP + 2, roof, 6.4);
    if (o.snow) {
      // A thick quilt of snow, sagging toward the eaves.
      ctx.fillStyle = SNOW;
      ctx.beginPath();
      ctx.moveTo(X0 - e, TOP - 34);
      ctx.lineTo(X1 + e, TOP - 34);
      ctx.lineTo(X1 + e, TOP - 18);
      let i = 0;
      for (let x = X1 + e; x > X0 - e; x -= 26, i++) ctx.quadraticCurveTo(x - 13, TOP - 18 + 4 + (i % 3) * 3, x - 26, TOP - 19 - (i % 2) * 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6edef';
      for (let x = X0; x < X1; x += 52) ctx.fillRect(x + 8, TOP - 27 + ((x / 52) % 2) * 3, 20, 1.2);
    }
    ctx.restore();
    // Ridge, then the carved fascia: a dark board with a scalloped edge.
    rr(ctx, X0 + 22, TOP - 33, X1 - X0 - 44, 5, 2.5, o.snow ? SNOW : shade(roof, -0.22));
    box(ctx, X0 - e, TOP - 1, X1 - X0 + 2 * e, 4, TIMBER);
    box(ctx, X0 - e, TOP - 1, X1 - X0 + 2 * e, 1, shade(TIMBER, 0.2));
    ctx.fillStyle = TIMBER;
    for (let x = X0 - e + 4; x < X1 + e; x += 8) {
      ctx.beginPath();
      ctx.arc(x, TOP + 2.6, 3.6, 0, Math.PI);
      ctx.fill();
    }
    if (o.snow) rr(ctx, 26.5, TOP - 53.5, 21, 5, 2.5, SNOW);
    // Two dormers: a lit window between red shutters under a little gable.
    for (const cx of [76, 318]) {
      box(ctx, cx - 12, TOP - 27, 24, 21, C.wall);
      box(ctx, cx - 12, TOP - 9, 24, 3, shade(TIMBER, 0.1));
      rr(ctx, cx - 5.5, TOP - 24, 11, 13, 1.5, TIMBER);
      box(ctx, cx - 4.2, TOP - 22.8, 8.4, 10.6, WARM);
      box(ctx, cx - 0.5, TOP - 22.8, 1, 10.6, TIMBER);
      box(ctx, cx - 4.2, TOP - 18, 8.4, 1, TIMBER);
      for (const sx of [-10.4, 6.2]) {
        box(ctx, cx + sx, TOP - 24, 4.2, 13, '#b8544a');
        heart(ctx, cx + sx + 2.1, TOP - 18, 1.3, '#f3dcd2');
      }
      poly(ctx, [[cx - 17, TOP - 25], [cx, TOP - 41], [cx + 17, TOP - 25], [cx + 13, TOP - 25], [cx, TOP - 36.5], [cx - 13, TOP - 25]], shade(roof, -0.2));
      if (o.snow) {
        ctx.strokeStyle = SNOW;
        ctx.lineWidth = 4.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 15.5, TOP - 28);
        ctx.lineTo(cx, TOP - 42.5);
        ctx.lineTo(cx + 15.5, TOP - 28);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
    // A bell in a little turret on the ridge.
    const bx = 195;
    box(ctx, bx - 7, TOP - 44, 2, 12, TIMBER);
    box(ctx, bx + 5, TOP - 44, 2, 12, TIMBER);
    poly(ctx, [[bx - 2.6, TOP - 37.5], [bx - 1.6, TOP - 42], [bx + 1.6, TOP - 42], [bx + 2.6, TOP - 37.5]], BRASS);
    box(ctx, bx - 3.4, TOP - 37.8, 6.8, 1.3, shade(BRASS, -0.15));
    disc(ctx, bx, TOP - 35.6, 1.1, '#8a6d2c');
    poly(ctx, [[bx - 11, TOP - 43], [bx, TOP - 54], [bx + 11, TOP - 43]], shade(roof, -0.2));
    if (o.snow) poly(ctx, [[bx - 9.5, TOP - 45], [bx, TOP - 55.5], [bx + 9.5, TOP - 45], [bx + 5, TOP - 46.5], [bx, TOP - 44.5], [bx - 5, TOP - 46.5]], SNOW);
  } else if (key === 'grand') {
    const stone = '#efe6d4';
    // The lift tower: stone to a cornice, a lit arched window, a dome.
    box(ctx, 310, TOP - 40, 68, 41, stone);
    for (let i = 0; i < 4; i++) {
      box(ctx, 310, TOP - 38 + i * 10, i % 2 ? 6 : 9, 8, shade(stone, -0.08));
      box(ctx, 378 - (i % 2 ? 6 : 9), TOP - 38 + i * 10, i % 2 ? 6 : 9, 8, shade(stone, -0.08));
    }
    rr(ctx, 334.5, TOP - 35, 19, 31, 9.5, shade(stone, -0.16));
    rr(ctx, 336.5, TOP - 33, 15, 29, 7.5, WARM);
    box(ctx, 343.4, TOP - 33, 1.2, 29, shade(stone, -0.16));
    box(ctx, 336.5, TOP - 19, 15, 1.2, shade(stone, -0.16));
    disc(ctx, 340, TOP - 27, 1.6, 'rgba(255,255,255,0.4)');
    // The dome, ribbed in gold.
    const dome = () => {
      ctx.beginPath();
      ctx.moveTo(311, TOP - 43);
      ctx.bezierCurveTo(311, TOP - 55, 328, TOP - 58, 344, TOP - 58);
      ctx.bezierCurveTo(360, TOP - 58, 377, TOP - 55, 377, TOP - 43);
      ctx.closePath();
    };
    ctx.fillStyle = roof;
    dome();
    ctx.fill();
    ctx.save();
    dome();
    ctx.clip();
    oval(ctx, 331, TOP - 53, 17, 5, 'rgba(255,255,255,0.14)', -0.25);
    ctx.strokeStyle = 'rgba(214,180,92,0.75)';
    ctx.lineWidth = 1;
    for (const dx of [-22, -11, 0, 11, 22]) {
      ctx.beginPath();
      ctx.moveTo(344 + dx, TOP - 43);
      ctx.quadraticCurveTo(344 + dx * 0.7, TOP - 54, 344, TOP - 59);
      ctx.stroke();
    }
    ctx.restore();
    rr(ctx, 306, TOP - 45, 76, 5.5, 2, stone);
    box(ctx, 306, TOP - 45, 76, 1.2, '#fbf6ea');
    box(ctx, 307, TOP - 40.6, 74, 1.1, 'rgba(201,162,39,0.85)');
    disc(ctx, 344, TOP - 59.5, 2.4, '#d6b45c');
    // The mansard: a steep slate face, fish-scale tiles.
    const man = () => {
      ctx.beginPath();
      ctx.moveTo(X0 - 6, TOP);
      ctx.quadraticCurveTo(X0 + 3, TOP - 9, X0 + 5, TOP - 30);
      ctx.lineTo(310, TOP - 30);
      ctx.lineTo(310, TOP);
      ctx.closePath();
    };
    ctx.fillStyle = roof;
    man();
    ctx.fill();
    ctx.save();
    man();
    ctx.clip();
    for (let row = 0; row < 5; row++) {
      const y = TOP - 29 + row * 6.4;
      ctx.fillStyle = shade(roof, -0.13);
      for (let x = X0 - 8 + (row % 2) * 5; x < 314; x += 10) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = shade(roof, 0.12);
      for (let x = X0 - 8 + (row % 2) * 5; x < 314; x += 10) ctx.fillRect(x - 3, y + 4.6, 6, 0.8);
    }
    ctx.restore();
    // A stone pediment behind the sign, with a gold sunburst.
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(195, TOP - 29, 27, Math.PI, 0);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(195, TOP - 29, 22, Math.PI, 0);
    ctx.clip();
    box(ctx, 170, TOP - 54, 50, 26, '#f7f0df');
    for (let i = 0; i < 9; i++) {
      const a0 = Math.PI + (i / 9) * Math.PI, a1 = Math.PI + ((i + 0.52) / 9) * Math.PI;
      poly(ctx, [[195, TOP - 29], [195 + Math.cos(a0) * 24, TOP - 29 + Math.sin(a0) * 24], [195 + Math.cos(a1) * 24, TOP - 29 + Math.sin(a1) * 24]], '#dcbd68');
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(201,162,39,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(195, TOP - 29, 22.6, Math.PI, 0);
    ctx.stroke();
    // Iron cresting along the top, urns at the ends of the pediment.
    box(ctx, X0 + 3, TOP - 32.5, 308 - X0, 3.5, shade(roof, -0.3));
    box(ctx, X0 + 3, TOP - 32.5, 308 - X0, 1, shade(roof, 0.1));
    ctx.fillStyle = '#d6b45c';
    for (let x = X0 + 10; x < 304; x += 9) {
      if (x > 164 && x < 226) continue;
      ctx.fillRect(x - 0.5, TOP - 37.5, 1, 5);
      ctx.beginPath();
      ctx.arc(x, TOP - 38.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ux of [164, 226]) {
      rr(ctx, ux - 3.6, TOP - 41.5, 7.2, 7, 3, stone);
      box(ctx, ux - 2, TOP - 34.8, 4, 2.4, stone);
      box(ctx, ux - 4.2, TOP - 42.6, 8.4, 1.6, shade(stone, -0.1));
      disc(ctx, ux, TOP - 44.4, 1.7, '#d6b45c');
    }
    // A dormer on the mansard: an arched, lamp-lit window in stone.
    const dx = 64;
    rr(ctx, dx - 11, TOP - 28, 22, 27, 11, stone);
    box(ctx, dx - 11, TOP - 14, 22, 13, stone);
    rr(ctx, dx - 7.5, TOP - 24.5, 15, 22, 7.5, WARM);
    box(ctx, dx - 7.5, TOP - 12, 15, 9.5, WARM);
    box(ctx, dx - 0.6, TOP - 24.5, 1.2, 22, shade(stone, -0.2));
    box(ctx, dx - 7.5, TOP - 13.6, 15, 1.2, shade(stone, -0.2));
    disc(ctx, dx - 3.4, TOP - 19, 1.5, 'rgba(255,255,255,0.4)');
    // The cornice the roof stands on, with a row of dentils under it.
    box(ctx, X0 - 9, TOP - 4, X1 - X0 + 18, 5, stone);
    box(ctx, X0 - 9, TOP - 4, X1 - X0 + 18, 1.2, '#fbf6ea');
    box(ctx, X0 - 9, TOP + 0.2, X1 - X0 + 18, 1, 'rgba(201,162,39,0.8)');
    ctx.fillStyle = shade(stone, -0.14);
    for (let x = X0 - 7; x < X1 + 8; x += 6) ctx.fillRect(x, TOP + 1.2, 3, 2.6);
    // The flagpole's foot.
    box(ctx, 33.2, TOP - 52, 1.6, 22, '#e9e1d2');
    disc(ctx, 34, TOP - 52.6, 1.7, '#d6b45c');
  } else if (key === 'boardwalk') {
    // No roof over the sun deck: a white pergola beam carries the name
    // board, with bunting strung under it. The lighthouse rises at the
    // lift's end: an iron gallery, a glass lantern (houseFront turns its
    // lamp) and a dome in the roof colour, a pennant on the spike.
    const bunting = ['#e58a73', '#f3d58a', '#7fbcae', TRIM];
    ctx.strokeStyle = 'rgba(110,90,70,0.55)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(X0 + 2, TOP + 1);
    ctx.quadraticCurveTo(162, TOP + 13, 310, TOP + 1);
    ctx.stroke();
    for (let i = 0, x = X0 + 12; x < 302; x += 15, i++) {
      const v = (x - X0 - 2) / (310 - X0 - 2), y = TOP + 1 + 2 * v * (1 - v) * 12;
      poly(ctx, [[x - 3.6, y], [x + 3.6, y], [x, y + 6.5]], bunting[i % 4]);
    }
    box(ctx, 21.2, TOP - 40, 1.6, 36, shade(TRIM, -0.1));
    disc(ctx, 22, TOP - 40.4, 1.6, '#d6b45c');
    rr(ctx, X0 - 7, TOP - 6, 316 - X0, 6.5, 1.5, TRIM);
    box(ctx, X0 - 7, TOP + 0.5, 316 - X0, 1, 'rgba(60,40,28,0.16)');
    box(ctx, X0 - 6, TOP - 5.5, 314 - X0, 1, '#ffffff');
    for (let x = X0 + 4; x < 306; x += 22) {
      if (x > 108 && x < 282) continue;
      rr(ctx, x - 1.6, TOP - 10, 3.2, 5, 1, shade(TRIM, -0.06));
    }
    // The lighthouse head.
    const cx = SHAFT.cx;
    box(ctx, SHAFT.x0 - 1, TOP - 4, SHAFT.x1 - SHAFT.x0 + 5, 4, shade(TRIM, -0.05));
    box(ctx, SHAFT.x0 - 1, TOP - 4, SHAFT.x1 - SHAFT.x0 + 5, 1, '#ffffff');
    rr(ctx, cx - 19, TOP - 40, 38, 32, 2.5, IRON);
    box(ctx, cx - 16, TOP - 37, 32, 27, '#fbeec2');
    box(ctx, cx - 16, TOP - 37, 32, 6, 'rgba(255,255,255,0.4)');
    for (const dx of [-5.3, 5.3]) box(ctx, cx + dx - 0.6, TOP - 37, 1.2, 27, IRON);
    rr(ctx, cx - 7, TOP - 30, 14, 12, 2, '#e8c873');
    poly(ctx, [[cx - 14, TOP - 12], [cx - 9, TOP - 35], [cx - 6.5, TOP - 35], [cx - 11.5, TOP - 12]], 'rgba(255,255,255,0.35)');
    ctx.fillStyle = C.roof;
    ctx.beginPath();
    ctx.ellipse(cx, TOP - 40, 23, 15, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(C.roof, 0.18);
    ctx.beginPath();
    ctx.ellipse(cx - 7, TOP - 46, 6, 6.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    box(ctx, cx - 24, TOP - 41.4, 48, 2.4, shade(C.roof, -0.22));
    box(ctx, cx - 0.6, TOP - 68, 1.2, 14, IRON);
    disc(ctx, cx, TOP - 55.6, 3.1, IRON);
    // The gallery and its railing, in front of the lantern's foot.
    rr(ctx, SHAFT.x0 - 6, TOP - 10, SHAFT.x1 - SHAFT.x0 + 12, 6, 2, IRON);
    box(ctx, SHAFT.x0 - 5, TOP - 10, SHAFT.x1 - SHAFT.x0 + 10, 1, shade(IRON, 0.25));
    rr(ctx, SHAFT.x0 - 5, TOP - 22, SHAFT.x1 - SHAFT.x0 + 10, 2, 1, IRON);
    for (let x = SHAFT.x0 - 3; x <= SHAFT.x1 + 3; x += 6.5) box(ctx, x, TOP - 21, 1.2, 11, IRON);
    box(ctx, SHAFT.x0 - 5, TOP - 15.6, SHAFT.x1 - SHAFT.x0 + 10, 0.8, IRON);
  }
}

// ------------------------------------------------------------ walls

// A house wall for one floor (f 0 is the lobby): the hotel's own surface
// from ceiling to floor. `paper` is a bought wallpaper pattern or null; it
// covers the upper wall and the house keeps its own dado below.
export function houseWall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L) {
  if (far(key)) return far(key).wall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L);
  const w = x1 - x0, h = y1 - y0;
  if (key === 'marlow') {
    box(ctx, x0, y0, w, h, base);
    const wh = Math.min(48, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    box(ctx, x0, y0, w, wy - y0, paper || fanPaper(ctx, base) || base);
    // Lobby: brass sunbursts rising off the dado rail.
    if (f === 0) for (let x = x0 + 34; x < x1 - 20; x += 64) sunFan(ctx, x, wy - 2, 17, 'rgba(210,173,90,0.3)', 'rgba(170,132,52,0.55)');
    // A mauve dado in long panels, each with a brass line stepped in at the
    // corners, under a lacquer rail.
    const dado = mix(base, '#b7a0bd', 0.6);
    box(ctx, x0, wy, w, wh, dado);
    const n = Math.max(1, Math.round(w / 74));
    const pw = w / n, pt = wy + 6.5, pb = y1 - (f === 0 ? 10.5 : 15.5);
    ctx.strokeStyle = 'rgba(190,150,62,0.75)';
    ctx.lineWidth = 0.9;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * pw + 5, b = x0 + (i + 1) * pw - 5, c = 3.2;
      if (pb - pt < 8) break;
      rr(ctx, a - 1.5, pt - 1.5, b - a + 3, pb - pt + 3, 2, shade(dado, 0.07));
      ctx.beginPath();
      ctx.moveTo(a + c, pt);
      ctx.lineTo(b - c, pt);
      ctx.lineTo(b - c, pt + c);
      ctx.lineTo(b, pt + c);
      ctx.lineTo(b, pb - c);
      ctx.lineTo(b - c, pb - c);
      ctx.lineTo(b - c, pb);
      ctx.lineTo(a + c, pb);
      ctx.lineTo(a + c, pb - c);
      ctx.lineTo(a, pb - c);
      ctx.lineTo(a, pt + c);
      ctx.lineTo(a + c, pt + c);
      ctx.closePath();
      ctx.stroke();
    }
    box(ctx, x0, wy - 2.5, w, 4.5, LACQUER);
    box(ctx, x0, wy - 2.5, w, 1, 'rgba(210,173,90,0.9)');
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 6, shade(LACQUER, 0.12));
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 0.9, 'rgba(210,173,90,0.7)');
    // The cornice: a lacquer band, a brass line, then small stepped drops.
    box(ctx, x0, y0, w, 4.2, LACQUER);
    box(ctx, x0, y0 + 4.2, w, 1.1, BRASS);
    box(ctx, x0, y0 + 5.3, w, 2.6, shade(base, -0.08));
    ctx.fillStyle = shade(base, -0.13);
    for (let x = x0 + 12; x < x1 - 4; x += 24) {
      ctx.fillRect(x - 4, y0 + 7.9, 8, 1.6);
      ctx.fillRect(x - 2, y0 + 9.5, 4, 1.5);
    }
    ceilingShade(ctx, x0, w, y0 + 7.9);
    return;
  }
  if (key === 'stillwater') {
    const course = 11.5;
    const foot = f === 0 ? 46 : 0; // the lobby stands on field stone
    const logsFrom = paper ? y1 - foot - Math.round(h * (f === 0 ? 0.16 : 0.26) / course) * course : y0;
    box(ctx, x0, y0, w, h, base);
    if (paper) box(ctx, x0, y0, w, logsFrom - y0, paper);
    // Log courses: a lit top, a shaded belly and a dark seam between logs,
    // with a butt joint or a knot here and there.
    clipRect(ctx, x0, logsFrom, w, y1 - foot - logsFrom);
    let row = 0;
    for (let y = logsFrom; y < y1 - foot; y += course, row++) {
      box(ctx, x0, y + 1.2, w, 2.4, shade(base, 0.11));
      box(ctx, x0, y + course - 4, w, 2.6, shade(base, -0.055));
      box(ctx, x0, y + course - 1.2, w, 1.2, shade(base, -0.2));
      const k = row + f * 40;
      for (let j = 0; j < 2; j++) {
        const jx = x0 + 20 + rnd(k, j + 1) * (w - 40);
        box(ctx, jx, y, 1, course - 1.2, shade(base, -0.13));
      }
      if (rnd(k, 5) > 0.55) {
        const kx = x0 + 14 + rnd(k, 6) * (w - 28);
        oval(ctx, kx, y + course * 0.48, 3, 1.5, shade(base, -0.11));
        oval(ctx, kx, y + course * 0.48, 1.3, 0.7, shade(base, -0.22));
      }
    }
    ctx.restore();
    if (paper) {
      box(ctx, x0, logsFrom - 3, w, 4, shade(base, -0.24));
      box(ctx, x0, logsFrom - 3, w, 1, shade(base, 0.22));
    }
    if (foot) {
      stones(ctx, x0, y1 - foot, w, foot, 3, ['#cbc3b6', '#c0b7a8', '#d4cdc1', '#b8ae9f'], '#aaa091', 11.5);
      rr(ctx, x0 - 1, y1 - foot - 4, w + 2, 6, 3, shade(base, -0.26));
      box(ctx, x0, y1 - foot - 3.4, w, 1.2, shade(base, 0.04));
    } else {
      box(ctx, x0, y1 - 11, w, 6, shade(base, -0.3));
      box(ctx, x0, y1 - 11, w, 1, shade(base, -0.08));
    }
    ceilingShade(ctx, x0, w, y0 + 7);
    // Joist ends under the ceiling, the logs that carry the floor above.
    const jy = y0 + (y0 === TOP ? 8 : 12);
    for (let x = x0 + 13; x < x1 - 6; x += 24.8) logEnd(ctx, x, jy, 3.3, '#b08a5e');
    return;
  }
  if (key === 'larch') {
    box(ctx, x0, y0, w, h, base);
    const wh = Math.min(48, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    if (paper) box(ctx, x0, y0, w, wy - y0, paper);
    // A painted frieze under the ceiling: hearts and little flowers.
    const fy = y0 + (f === 0 ? 24 : 17);
    box(ctx, x0, fy - 5.5, w, 1, shade(base, -0.16));
    box(ctx, x0, fy + 5, w, 1, shade(base, -0.16));
    let i = 0;
    for (let x = x0 + 10; x < x1 - 4; x += 15, i++) {
      if (i % 2 === 0) heart(ctx, x, fy, 2.7, 'rgba(184,84,74,0.72)');
      else {
        for (const [dx, dy] of [[0, -2.4], [2.4, 0], [0, 2.4], [-2.4, 0]]) disc(ctx, x + dx, fy + dy, 1.25, 'rgba(95,125,107,0.75)');
        disc(ctx, x, fy, 0.9, 'rgba(214,164,65,0.9)');
      }
    }
    // The dado: pine boards, each with a heart cut through near the top.
    const pine = '#cba878';
    box(ctx, x0, wy, w, wh, pine);
    const bw = 12.4;
    i = 0;
    for (let x = x0; x < x1; x += bw, i++) {
      if (i % 2) box(ctx, x, wy, bw, wh, shade(pine, -0.045));
      box(ctx, x + bw - 1, wy + 2, 1, wh - 2, shade(pine, -0.2));
      box(ctx, x, wy + 2, 1, wh - 2, shade(pine, 0.12));
      if (wh > 24) heart(ctx, x + bw / 2, wy + 11, 2.5, shade(pine, -0.32));
    }
    rr(ctx, x0 - 1, wy - 3, w + 2, 6, 2, TIMBER);
    box(ctx, x0, wy - 2.6, w, 1, shade(TIMBER, 0.22));
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 6, shade(TIMBER, 0.06));
    // A dark beam where the wall meets the ceiling.
    box(ctx, x0, y0, w, 9.5, TIMBER);
    box(ctx, x0, y0 + 8.5, w, 1, shade(TIMBER, 0.2));
    ceilingShade(ctx, x0, w, y0 + 9.5);
    return;
  }
  if (key === 'grand') {
    box(ctx, x0, y0, w, h, base);
    const wh = Math.min(48, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    box(ctx, x0, y0, w, wy - y0, paper || damask(ctx, base) || base);
    // Lobby: tall gilt-edged wall panels behind the guests.
    if (f === 0) {
      ctx.strokeStyle = 'rgba(201,162,39,0.5)';
      ctx.lineWidth = 1;
      for (let x = x0 + 40; x < x1 - 30; x += 64) {
        rr(ctx, x, wy - 56, 54, 46, 5);
        ctx.stroke();
        rr(ctx, x + 4, wy - 52, 46, 38, 3, 'rgba(255,252,244,0.2)');
      }
    }
    // Marble dado in bevelled panels, veined, with a gold inlay.
    const marble = mix(base, '#e9e6e0', 0.55);
    box(ctx, x0, wy, w, wh, shade(marble, -0.05));
    const n = Math.max(1, Math.round(w / 48));
    const pw = w / n, ph = wh - (f === 0 ? 16 : 13);
    for (let i = 0; i < n; i++) {
      const px = x0 + i * pw + 5;
      rr(ctx, px, wy + 6, pw - 10, ph, 3, marble);
      ctx.save();
      rr(ctx, px, wy + 6, pw - 10, ph, 3);
      ctx.clip();
      ctx.strokeStyle = 'rgba(140,132,124,0.3)';
      ctx.lineWidth = 0.8;
      for (let v = 0; v < 2; v++) {
        const vx = px + rnd(i + f * 9, v) * (pw - 20);
        ctx.beginPath();
        ctx.moveTo(vx, wy + 6);
        ctx.bezierCurveTo(vx + 9, wy + 6 + ph * 0.3, vx - 4, wy + 6 + ph * 0.6, vx + 10, wy + 6 + ph);
        ctx.stroke();
      }
      ctx.restore();
      if (ph > 9) {
        ctx.strokeStyle = 'rgba(201,162,39,0.6)';
        ctx.lineWidth = 0.8;
        rr(ctx, px + 2.5, wy + 8.5, pw - 15, ph - 5, 2);
        ctx.stroke();
      }
    }
    box(ctx, x0, wy - 2, w, 4, shade(marble, -0.22));
    box(ctx, x0, wy - 2, w, 1, '#fbf6ea');
    box(ctx, x0, wy + 2, w, 1, 'rgba(201,162,39,0.7)');
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 6, '#8f8579');
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 1, '#b3aa9d');
    // A deep crown moulding with dentils and a gold line.
    box(ctx, x0, y0, w, 5, shade(base, -0.1));
    box(ctx, x0, y0 + 5, w, 1.6, '#fbf6ea');
    box(ctx, x0, y0 + 7, w, 4.4, shade(base, -0.06));
    ctx.fillStyle = shade(base, -0.17);
    for (let x = x0 + 2; x < x1 - 2; x += 6) ctx.fillRect(x, y0 + 7.6, 3, 3.2);
    box(ctx, x0, y0 + 11.4, w, 1.1, 'rgba(201,162,39,0.75)');
    ceilingShade(ctx, x0, w, y0 + 12.5);
    return;
  }
  if (key === 'boardwalk') {
    if (f > 0 && y0 === TOP) {
      // The sun deck is open to the sky (the sea behind it is houseSky's):
      // only a white railing runs along its back edge, a life ring hung on
      // it between the huts.
      const rt = y1 - 34;
      for (let x = x0 + 3; x < x1 - 2; x += 8) {
        box(ctx, x, rt + 2, 2.2, y1 - rt - 4, TRIM);
        box(ctx, x + 1.6, rt + 2, 0.6, y1 - rt - 4, 'rgba(90,110,110,0.2)');
      }
      rr(ctx, x0, rt - 1, w, 4, 1.5, TRIM);
      box(ctx, x0, rt + 2.4, w, 1, 'rgba(90,110,110,0.22)');
      box(ctx, x0, y1 - 12, w, 2.4, TRIM);
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 ? TRIM : CORAL;
        ctx.beginPath();
        ctx.arc(241, y1 - 21, 6.5, (i * Math.PI) / 2 + 0.2, ((i + 1) * Math.PI) / 2 + 0.2);
        ctx.stroke();
      }
      ctx.strokeStyle = ROPE;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(241, y1 - 21, 8.6, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    // A beach house inside: sandy shiplap boards above, seafoam beadboard
    // below under a white rail with a rope laid along it, a white crown
    // with a coral pinstripe.
    box(ctx, x0, y0, w, h, base);
    const wh = Math.min(48, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    if (paper) box(ctx, x0, y0, w, wy - y0, paper);
    else {
      ctx.fillStyle = shade(base, -0.065);
      for (let y = y0 + 17; y < wy - 3; y += 9) ctx.fillRect(x0, y, w, 1);
      ctx.fillStyle = shade(base, 0.05);
      for (let y = y0 + 18; y < wy - 3; y += 9) ctx.fillRect(x0, y, w, 1);
    }
    const foam = mix(base, FOAM, 0.55);
    box(ctx, x0, wy, w, wh, foam);
    ctx.fillStyle = shade(foam, -0.11);
    for (let x = x0 + 4; x < x1; x += 6) ctx.fillRect(x, wy + 3, 1, wh - 3);
    ctx.fillStyle = shade(foam, 0.1);
    for (let x = x0 + 5; x < x1; x += 6) ctx.fillRect(x, wy + 3, 0.7, wh - 3);
    box(ctx, x0, wy - 3, w, 5.5, TRIM);
    box(ctx, x0, wy + 2.5, w, 1, shade(foam, -0.22));
    box(ctx, x0, wy - 2, w, 2.4, ROPE);
    ctx.fillStyle = shade(ROPE, -0.2);
    for (let x = x0 + 1; x < x1; x += 3) ctx.fillRect(x, wy - 2, 1, 2.4);
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 6, shade(TRIM, -0.04));
    box(ctx, x0, y1 - (f === 0 ? 6 : 11), w, 1, '#ffffff');
    box(ctx, x0, y0, w, 6.5, TRIM);
    box(ctx, x0, y0 + 6.5, w, 1.2, 'rgba(223,122,100,0.8)');
    box(ctx, x0, y0 + 7.7, w, 1.6, shade(base, -0.08));
    ceilingShade(ctx, x0, w, y0 + 9.3);
  }
}

function ceilingShade(ctx, x0, w, y) {
  const sh = ctx.createLinearGradient(0, y, 0, y + 12);
  sh.addColorStop(0, 'rgba(60,40,28,0.09)');
  sh.addColorStop(1, 'rgba(60,40,28,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(x0, y, w, 12);
}

// The Marlow's own wallpaper: faint Art Deco fans, overlapping like scales.
const fanCache = new Map();
function fanPaper(ctx, wall) {
  if (typeof document === 'undefined') return null;
  if (fanCache.has(wall)) return fanCache.get(wall);
  const T = 22, S = 3;
  const c = document.createElement('canvas');
  c.width = T * S;
  c.height = T * S;
  const g = c.getContext('2d');
  g.scale(S, S);
  g.fillStyle = wall;
  g.fillRect(0, 0, T, T);
  const ink = shade(wall, -0.06);
  // Rows from the top down, each row half a fan across from the last, so
  // every fan covers the feet of the two above it.
  for (let row = -1; row <= 3; row++) {
    const y = row * (T / 2);
    for (let x = (row % 2 ? T / 2 : 0) - T; x <= T * 2; x += T) {
      disc(g, x, y, T / 2, wall);
      g.strokeStyle = ink;
      g.lineWidth = 0.8;
      for (const r of [T / 2 - 0.4, T / 2 - 4, T / 2 - 7.6]) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }
  const pat = ctx.createPattern(c, 'repeat');
  if (pat?.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scale(1 / S));
  fanCache.set(wall, pat);
  return pat;
}

// The Grand's own wallpaper: a faint damask, one tile repeated.
const damaskCache = new Map();
function damask(ctx, wall) {
  if (typeof document === 'undefined') return null;
  if (damaskCache.has(wall)) return damaskCache.get(wall);
  const T = 22, S = 3;
  const c = document.createElement('canvas');
  c.width = T * S;
  c.height = T * 1.5 * S;
  const g = c.getContext('2d');
  g.scale(S, S);
  g.fillStyle = wall;
  g.fillRect(0, 0, T, T * 1.5);
  const ink = shade(wall, -0.055);
  const motif = (x, y) => {
    // A lily shape: three petals over a small bar.
    oval(g, x, y - 2.5, 1.7, 4.4, ink);
    oval(g, x - 3.4, y - 0.4, 1.4, 3.3, ink, -0.6);
    oval(g, x + 3.4, y - 0.4, 1.4, 3.3, ink, 0.6);
    rr(g, x - 3.2, y + 2.6, 6.4, 1.5, 0.7, ink);
    oval(g, x, y + 6, 1.1, 2, ink);
  };
  motif(T / 2, 9);
  motif(0, 9 + T * 0.75);
  motif(T, 9 + T * 0.75);
  motif(T / 2, 9 + T * 1.5);
  motif(T / 2, 9 - T * 1.5);
  const pat = ctx.createPattern(c, 'repeat');
  if (pat?.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scale(1 / S));
  damaskCache.set(wall, pat);
  return pat;
}

// ------------------------------------------------------------ lift shaft

// The shaft behind the lift car, from the roof to the ground.
export function houseShaft(ctx, key, C, L) {
  if (far(key)) return far(key).shaft(ctx, key, C, L);
  const x = SHAFT.x0, w = SHAFT.x1 - SHAFT.x0, y = TOP, h = GROUND - TOP;
  if (key === 'marlow') {
    // The old brick core of the building, with a stepped stone head over
    // each landing and a stone plaque behind each call light.
    bricks(ctx, x, y, w + 3, h, BRICK, 5);
    box(ctx, x, y, 4, h, 'rgba(60,40,48,0.14)');
    for (let f = 0; f <= L.floors; f++) {
      const fy = L.floorY[f];
      box(ctx, x + 2, fy - 91, w - 4, 6.5, PALE_STONE);
      box(ctx, x + 9, fy - 95, w - 18, 4, PALE_STONE);
      box(ctx, x + 18, fy - 98, w - 36, 3, PALE_STONE);
      box(ctx, x + 2, fy - 91, 7, 1, '#fbf6ee');
      box(ctx, x + w - 9, fy - 91, 7, 1, '#fbf6ee');
      box(ctx, x + 18, fy - 98, w - 36, 1, '#fbf6ee');
      for (const jx of [x + 4, x + w - 8.5]) {
        box(ctx, jx, fy - 85, 4.5, 85, PALE_STONE);
        box(ctx, jx, fy - 85, 1, 85, '#fbf6ee');
        box(ctx, jx + 3.5, fy - 85, 1, 85, shade(PALE_STONE, -0.1));
      }
      for (const dx of [-5, 0, 5]) box(ctx, SHAFT.cx + dx - 0.6, fy - 96 + Math.abs(dx) * 0.5, 1.2, 9 - Math.abs(dx) * 0.5, BRASS);
      rr(ctx, SHAFT.cx - 9, L.floorTop[f] + 5, 35, 18, 5, PALE_STONE);
    }
    // The floor lamps over the lobby doors; liftDial() lights the car's floor.
    const lamps = lampsAt(L);
    rr(ctx, SHAFT.cx - 23, lamps[0].y - 6.5, 46, 13, 4, LACQUER);
    ctx.strokeStyle = 'rgba(210,173,90,0.9)';
    ctx.lineWidth = 0.9;
    rr(ctx, SHAFT.cx - 21.2, lamps[0].y - 4.7, 42.4, 9.4, 2.6);
    ctx.stroke();
    for (const l of lamps) disc(ctx, l.x, l.y, 2.5, '#8d7d70');
  } else if (key === 'stillwater') {
    // The chimney's field stone, all the way down.
    stones(ctx, x, y, w + 3, h, 5, ['#cdc5b8', '#c3baac', '#d5cec2', '#bab1a3'], '#aea494', 12.5);
    box(ctx, x, y, 4, h, 'rgba(70,60,48,0.12)');
    // A timber lintel over each landing.
    for (let f = 0; f <= L.floors; f++) {
      rr(ctx, x + 2, L.floorY[f] - 90, w - 4, 7, 3, '#9a7350');
      box(ctx, x + 4, L.floorY[f] - 89, w - 8, 1.2, '#b89268');
      for (const dx of [7, w - 7]) disc(ctx, x + dx, L.floorY[f] - 86.5, 1.2, '#6f5540');
    }
  } else if (key === 'larch') {
    // A glass lift: the view runs from the summits down to the village.
    clipRect(ctx, x, y, w, h);
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#cfe0e6');
    sky.addColorStop(0.55, '#e4ecea');
    sky.addColorStop(1, '#f3f1e6');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    peak(ctx, x + 14, y + 96, y + 330, 64, '#c2cfd0', 0.3);
    peak(ctx, x + 44, y + 46, y + 300, 58, '#aebfc3', 0.36);
    oval(ctx, x + 18, y + 32, 15, 4.5, 'rgba(255,255,255,0.8)');
    oval(ctx, x + 28, y + 28, 10, 4, 'rgba(255,255,255,0.8)');
    // The slope below: snow, firs thinning toward the tree line.
    ctx.fillStyle = '#f4f4ee';
    ctx.beginPath();
    ctx.moveTo(x, y + 262);
    ctx.quadraticCurveTo(x + 30, y + 246, x + w, y + 286);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.fill();
    const firs = [[8, 276, 10], [34, 284, 9], [52, 300, 11], [18, 316, 12], [44, 332, 12], [4, 350, 13], [30, 364, 13], [56, 372, 12], [14, 398, 14], [42, 408, 14]];
    firs.forEach(([fx, fy, fh], i) => conifer(ctx, x + fx, y + fy, y + fy + fh * 2.4, fh * 0.62, i % 2 ? '#86a192' : '#93ad9d', true));
    // The village in the valley: two chalets and a church, windows lit.
    const vy = y + 500;
    oval(ctx, x + 30, vy + 34, 46, 14, '#e6edef');
    for (const [hx, hw, hh, wall] of [[6, 22, 14, '#efe6d6'], [36, 20, 12, '#e9dcc8']]) {
      box(ctx, x + hx, vy + 20 - hh, hw, hh, wall);
      poly(ctx, [[x + hx - 3, vy + 20 - hh], [x + hx + hw / 2, vy + 10 - hh], [x + hx + hw + 3, vy + 20 - hh]], '#8a6a4f');
      poly(ctx, [[x + hx - 3, vy + 19 - hh], [x + hx + hw / 2, vy + 9 - hh], [x + hx + hw + 3, vy + 19 - hh], [x + hx + hw / 2, vy + 12.5 - hh]], SNOW);
      box(ctx, x + hx + 4, vy + 24 - hh, 3.4, 4, WARM);
      box(ctx, x + hx + hw - 8, vy + 24 - hh, 3.4, 4, WARM);
    }
    box(ctx, x + 27, vy - 12, 6, 22, '#efe6d6');
    poly(ctx, [[x + 26, vy - 12], [x + 30, vy - 25], [x + 34, vy - 12]], '#b8544a');
    box(ctx, x + 29.2, vy - 7, 1.6, 3.4, WARM);
    conifer(ctx, x + 54, vy - 6, vy + 22, 8, '#86a192', true);
    conifer(ctx, x + 2, vy + 30, vy + 70, 12, '#789483', true);
    conifer(ctx, x + 50, vy + 44, vy + 96, 15, '#789483', true);
    box(ctx, x, vy + 92, w, 140, '#f4f4ee');
    // The glass itself: a faint sheen and long reflections.
    box(ctx, x, y, w, h, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let gy = y + 30; gy < y + h; gy += 150) {
      poly(ctx, [[x + 10, gy + 70], [x + 30, gy], [x + 37, gy], [x + 17, gy + 70]], 'rgba(255,255,255,0.2)');
      poly(ctx, [[x + 30, gy + 92], [x + 42, gy + 50], [x + 45, gy + 50], [x + 33, gy + 92]], 'rgba(255,255,255,0.16)');
    }
    ctx.restore();
    // A timber frame around the glass, and a backing for each call light.
    box(ctx, x, y, 4, h, TIMBER);
    box(ctx, x + w - 1, y, 4, h, TIMBER);
    box(ctx, x + 4, y, 1, h, shade(TIMBER, 0.22));
    for (let gy = y + 51; gy < GROUND; gy += 50.25) box(ctx, x + 4, gy - 1.5, w - 5, 2.5, 'rgba(107,79,58,0.55)');
    for (let f = 0; f <= L.floors; f++) rr(ctx, SHAFT.cx - 9, L.floorTop[f] + 5, 35, 18, 5, TIMBER);
  } else if (key === 'grand') {
    // A brass cage: a dark well behind a diamond lattice.
    const well = '#4f7175';
    box(ctx, x, y, w + 4, h, well);
    clipRect(ctx, x, y, w, h);
    box(ctx, x, y, 7, h, 'rgba(20,34,36,0.2)');
    ctx.strokeStyle = 'rgba(222,190,118,0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = -h; d < w + h; d += 15) {
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + h, y + h);
      ctx.moveTo(x + d + h, y);
      ctx.lineTo(x + d, y + h);
    }
    ctx.stroke();
    ctx.restore();
    box(ctx, x, y, 3, h, BRASS);
    box(ctx, x + w - 3, y, 3, h, BRASS);
    box(ctx, x + w, y, 4, h, '#efe6d4');
    box(ctx, x + 0.6, y, 0.9, h, '#ecd596');
    // An arched brass doorway on every landing.
    for (let f = 0; f <= L.floors; f++) {
      const fy = L.floorY[f];
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 5, fy);
      ctx.lineTo(x + 5, fy - 74);
      ctx.quadraticCurveTo(x + 5, fy - 86, x + 17, fy - 86);
      ctx.lineTo(x + w - 17, fy - 86);
      ctx.quadraticCurveTo(x + w - 5, fy - 86, x + w - 5, fy - 74);
      ctx.lineTo(x + w - 5, fy);
      ctx.stroke();
    }
    // The floor dial over the lobby doors; liftDial() draws its needle.
    const d = dialAt(L);
    ctx.fillStyle = BRASS;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r + 2.4, Math.PI, 0);
    ctx.lineTo(d.x + d.r + 2.4, d.y + 3.5);
    ctx.lineTo(d.x - d.r - 2.4, d.y + 3.5);
    ctx.fill();
    ctx.fillStyle = '#fbf3dc';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, Math.PI, 0);
    ctx.fill();
    for (let f = 0; f <= L.floors; f++) {
      const a = Math.PI + (Math.PI * (f + 0.5)) / (L.floors + 1);
      disc(ctx, d.x + Math.cos(a) * (d.r - 3.2), d.y + Math.sin(a) * (d.r - 3.2), 1.1, '#8a6d2c');
    }
  } else if (key === 'boardwalk') {
    // The lighthouse: a round white tower, shaded at its edges, with a
    // band in the roof's coral at every landing (behind its call light)
    // and a seafoam arch round each landing door.
    box(ctx, x, y, w + 4, h, '#f6f0e4');
    const round = ctx.createLinearGradient(x, 0, x + w + 4, 0);
    round.addColorStop(0, 'rgba(80,90,96,0.16)');
    round.addColorStop(0.3, 'rgba(80,90,96,0)');
    round.addColorStop(0.7, 'rgba(255,255,255,0.18)');
    round.addColorStop(1, 'rgba(80,90,96,0.12)');
    box(ctx, x, y, w + 4, h, round);
    ctx.fillStyle = 'rgba(120,110,100,0.06)';
    for (let yy = y + 11; yy < y + h; yy += 11) ctx.fillRect(x, yy, w + 4, 1);
    for (let f = 0; f <= L.floors; f++) {
      const fy = L.floorY[f], band = L.floorTop[f] + 4;
      box(ctx, x, band, w + 4, 20, C.roof);
      box(ctx, x, band, w + 4, 1.2, shade(C.roof, 0.2));
      box(ctx, x, band + 18.8, w + 4, 1.2, shade(C.roof, -0.2));
      ctx.strokeStyle = shade(FOAM, -0.12);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 5, fy);
      ctx.lineTo(x + 5, fy - 48);
      ctx.arc(SHAFT.cx, fy - 48, SHAFT.cx - x - 5, Math.PI, 0);
      ctx.lineTo(x + w - 5, fy);
      ctx.stroke();
    }
  }
}

export const CLOCK = { x: 172, dy: 22 }; // the lobby clock, from the lobby's ceiling
const dialAt = (L) => ({ x: SHAFT.cx, y: L.floorY[0] - 112, r: 15 });
// The Marlow's row of floor lamps, lobby first.
const lampsAt = (L) => Array.from({ length: L.floors + 1 }, (_, f) => ({ x: SHAFT.cx - 15 + (30 * f) / Math.max(1, L.floors), y: L.floorY[0] - 112 }));

// ------------------------------------------------------------ floors

// What a house adds along each floor once the plain slabs are down.
export function houseSlabs(ctx, key, C, L) {
  if (far(key)) return far(key).slabs(ctx, key, C, L);
  const w = X1 - X0;
  for (let f = 1; f <= L.floors; f++) {
    const y = L.floorY[f];
    if (key === 'marlow') {
      // A zigzag woven into the runner, and a brass line on the slab's edge.
      ctx.fillStyle = shade(C.carpet, 0.34);
      ctx.beginPath();
      for (let x = X0 + 8; x < SHAFT.x0 - 12; x += 6) {
        ctx.moveTo(x, y - 2.2);
        ctx.lineTo(x + 3, y - 4.6);
        ctx.lineTo(x + 6, y - 2.2);
      }
      ctx.fill();
      box(ctx, X0, y + 2.8, w, 1, 'rgba(210,173,90,0.85)');
    } else if (key === 'stillwater') {
      // A plaid runner: darker checks along the weave.
      ctx.fillStyle = shade(C.carpet, -0.22);
      for (let x = X0 + 6; x < SHAFT.x0 - 8; x += 12) ctx.fillRect(x, y - 5, 6, 3);
      ctx.fillStyle = shade(C.carpet, 0.3);
      for (let x = X0 + 9; x < SHAFT.x0 - 8; x += 12) ctx.fillRect(x, y - 5, 0.8, 3);
    } else if (key === 'larch') {
      // A carved valance under every floor, like the eaves outside.
      ctx.fillStyle = C.slab;
      for (let x = X0 + 4; x < SHAFT.x0; x += 8) {
        ctx.beginPath();
        ctx.arc(x, y + 6.6, 3.5, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(246,239,224,0.75)';
      for (let x = X0 + 10; x < SHAFT.x0 - 8; x += 8) ctx.fillRect(x, y - 3.9, 3, 0.9);
    } else if (key === 'grand') {
      // A gold line on the slab's edge and gold borders on the runner.
      box(ctx, X0, y + 3, w, 1, 'rgba(214,180,92,0.85)');
      box(ctx, X0 + 6, y - 5, SHAFT.x0 - X0 - 12, 0.9, '#d6b45c');
      box(ctx, X0 + 6, y - 2.9, SHAFT.x0 - X0 - 12, 0.9, '#d6b45c');
      ctx.fillStyle = shade(C.slab, -0.2);
      for (let x = X0 + 3; x < X1 - 2; x += 6) ctx.fillRect(x, y + 7, 3, 2.2);
    } else if (key === 'boardwalk') {
      if (f === L.deck) {
        // The sun deck's sun-bleached boards, over the runner.
        const wood = '#dcc6a0';
        box(ctx, X0, y - 6, SHAFT.x0 - X0, 5, wood);
        box(ctx, X0, y - 6, SHAFT.x0 - X0, 1, shade(wood, 0.18));
        ctx.fillStyle = shade(wood, -0.18);
        for (let x = X0 + 9; x < SHAFT.x0; x += 17) ctx.fillRect(x, y - 5, 0.9, 4);
        continue;
      }
      // A rope along the slab's edge, and a towel stripe on the runner.
      box(ctx, X0 + 6, y - 4.3, SHAFT.x0 - X0 - 12, 0.7, 'rgba(251,245,230,0.85)');
      box(ctx, X0 + 6, y - 3, SHAFT.x0 - X0 - 12, 0.7, 'rgba(251,245,230,0.85)');
      box(ctx, X0, y + 2.2, w, 1.8, ROPE);
      ctx.fillStyle = shade(ROPE, -0.2);
      for (let x = X0 + 1; x < X1; x += 3) ctx.fillRect(x, y + 2.2, 1, 1.8);
    }
  }
}

// The lobby's own floor (when no floor style has been bought).
export function houseFloor(ctx, key, C, y0, y1) {
  if (far(key)) return far(key).floor(ctx, key, C, y0, y1);
  const w = X1 - X0, h = y1 - y0;
  if (key === 'marlow') {
    // Terrazzo between brass strips, with a sunburst set in at the door.
    box(ctx, X0, y0, w, h, '#e8dcd6');
    const chips = ['#b98a9c', '#8d7896', '#d2ad5a', '#fbf6ee', '#9aa3a8', '#c7a8a0'];
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 300; i++) {
      rr(ctx, X0 + rnd(i, 31) * (w - 3), y0 + 2.5 + rnd(i, 32) * (h - 5), 1.2 + rnd(i, 33) * 1.8, 0.9 + rnd(i, 34) * 1, 0.6, chips[i % chips.length]);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(201,162,60,0.9)';
    for (let x = X0 + 70; x < X1; x += 48) ctx.fillRect(x, y0, 1, h);
    clipRect(ctx, X0, y0, 66, h);
    const cx = X0 + 30, cy = y1 + 3;
    for (let i = 0; i < 9; i++) {
      const a0 = Math.PI + (i / 9) * Math.PI, a1 = Math.PI + ((i + 1) / 9) * Math.PI;
      poly(ctx, [[cx, cy], [cx + Math.cos(a0) * 40, cy + Math.sin(a0) * 40], [cx + Math.cos(a1) * 40, cy + Math.sin(a1) * 40]], i % 2 ? '#efe3d6' : C.carpet);
    }
    ctx.fillStyle = BRASS;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, Math.PI, 0);
    ctx.fill();
    ctx.restore();
    box(ctx, X0, y0, w, 1.6, LACQUER);
    box(ctx, X0, y0 + 1.6, w, 0.9, 'rgba(201,162,60,0.9)');
  } else if (key === 'stillwater') {
    // Wide pine boards.
    const wood = '#b48a5c';
    box(ctx, X0, y0, w, h, wood);
    ctx.fillStyle = shade(wood, -0.16);
    for (let y = y0 + 6.5; y < y1; y += 6.8) ctx.fillRect(X0, y, w, 1);
    let i = 0;
    for (let x = X0 + 24; x < X1; x += 52, i++) for (let r = 0; r < 3; r++) ctx.fillRect(x + ((r + i) % 3) * 15, y0 + r * 6.8, 1, 6.8);
    box(ctx, X0, y0, w, 2, 'rgba(255,240,215,0.16)');
  } else if (key === 'larch') {
    // Slate flags, cool and square cut.
    box(ctx, X0, y0, w, h, '#8f979a');
    let row = 0;
    for (let y = y0; y < y1; y += 10, row++) {
      let x = X0 - rnd(row, 21) * 20, i = 0;
      while (x < X1) {
        const fw = 22 + rnd(row * 9 + i, 22) * 16;
        const a = Math.max(X0, x + 0.6), b = Math.min(X1, x + fw - 0.6);
        if (b > a) {
          box(ctx, a, y + 0.6, b - a, Math.min(8.8, y1 - y - 0.6), ['#b4bcbd', '#a9b2b4', '#bec5c4', '#a2abae'][Math.floor(rnd(row * 5 + i, 23) * 4)]);
          box(ctx, a, y + 0.6, b - a, 1, 'rgba(255,255,255,0.2)');
        }
        x += fw;
        i++;
      }
    }
    // A red runner in from the door.
    box(ctx, X0, y0, 62, 7, C.carpet);
    box(ctx, X0, y0 + 1.4, 62, 0.9, 'rgba(246,239,224,0.7)');
    box(ctx, X0, y0 + 4.8, 62, 0.9, 'rgba(246,239,224,0.7)');
  } else if (key === 'grand') {
    // Marble in a checker, with a gold line at the wall and a red carpet
    // in from the street.
    box(ctx, X0, y0, w, h, '#efe8da');
    const s = 10;
    ctx.fillStyle = '#5d5a60';
    for (let x = X0, i = 0; x < X1; x += s, i++) for (let y = y0, j = 0; y < y1; y += s, j++) if ((i + j) % 2 === 0) ctx.fillRect(x, y, Math.min(s, X1 - x), Math.min(s, y1 - y));
    box(ctx, X0, y0, w, 1.4, '#d6b45c');
    box(ctx, X0, y0, 58, h, C.carpet);
    box(ctx, X0, y0, 58, 1.5, '#d6b45c');
    box(ctx, X0, y1 - 3, 58, 1.5, '#d6b45c');
    box(ctx, X0 + 56.5, y0, 1.5, h, '#d6b45c');
  } else if (key === 'boardwalk') {
    // Wide driftwood boards, and sand tracked in at the door.
    const wood = '#ccb594';
    box(ctx, X0, y0, w, h, wood);
    ctx.fillStyle = shade(wood, -0.15);
    for (let y = y0 + 6.5; y < y1; y += 6.8) ctx.fillRect(X0, y, w, 1);
    let i = 0;
    for (let x = X0 + 30; x < X1; x += 58, i++) for (let r = 0; r < 3; r++) ctx.fillRect(x + ((r + i) % 3) * 17, y0 + r * 6.8, 1, 6.8);
    box(ctx, X0, y0, w, 2, 'rgba(255,248,230,0.2)');
    oval(ctx, X0 + 22, y0 + 4, 24, 3.4, 'rgba(234,214,173,0.85)');
    oval(ctx, X0 + 48, y0 + 6, 10, 2, 'rgba(234,214,173,0.6)');
  }
}

// ------------------------------------------------------------ doors

// The frame around a guest room door. `flat` is false for the arched door
// style, which keeps the renderer's plain frame in the house's wood (the
// function then returns false).
export function houseDoorFrame(ctx, key, d, flat) {
  if (far(key)) return far(key).doorFrame(ctx, key, d, flat);
  const w = d.x1 - d.x0, h = d.y1 - d.y0;
  if (key === 'marlow') {
    if (!flat) return false;
    // Black lacquer with a brass line round the door, a stepped head, and a
    // small brass sunburst over it.
    rr(ctx, d.x0 - 4, d.y0 - 3, w + 12, h + 3, 3, 'rgba(60,40,28,0.12)');
    box(ctx, d.x0 - 6.5, d.y0 - 3, w + 13, h + 3, LACQUER);
    box(ctx, d.x0 - 2.4, d.y0 - 2.4, w + 4.8, h + 2.4, BRASS);
    box(ctx, d.x0 - 1.2, d.y0 - 1.2, w + 2.4, h + 1.2, shade(LACQUER, -0.2));
    box(ctx, d.x0 - 10, d.y0 - 6.4, w + 20, 3.6, LACQUER);
    box(ctx, d.x0 - 7, d.y0 - 9.4, w + 14, 3.2, LACQUER);
    box(ctx, d.x0 - 10, d.y0 - 6.4, w + 20, 0.9, shade(LACQUER, 0.22));
    box(ctx, d.x0 - 7, d.y0 - 9.4, w + 14, 0.9, shade(LACQUER, 0.22));
    for (const px of [d.x0 - 5.6, d.x1 + 2.6]) {
      box(ctx, px, d.y0 + 3, 0.7, 13, BRASS);
      box(ctx, px + 1.2, d.y0 + 3, 0.7, 9, BRASS);
      box(ctx, px + 2.4, d.y0 + 3, 0.7, 5, BRASS);
    }
    box(ctx, d.x0 - 8, d.y1 - 8, 8, 8, shade(LACQUER, -0.2));
    box(ctx, d.x1, d.y1 - 8, 8, 8, shade(LACQUER, -0.2));
    box(ctx, d.x0 - 8, d.y1 - 8, 8, 0.9, BRASS);
    box(ctx, d.x1, d.y1 - 8, 8, 0.9, BRASS);
    sunFan(ctx, (d.x0 + d.x1) / 2 + 13, d.y0 - 9.4, 5.6, BRASS, shade(BRASS, -0.3));
    return true;
  }
  if (key === 'stillwater') {
    if (!flat) return false;
    const wood = '#b08a5e';
    // Log posts and a log lintel with its ends showing.
    rr(ctx, d.x0 - 4, d.y0 - 2, w + 11, h + 2, 4, 'rgba(60,40,28,0.12)');
    box(ctx, d.x0 - 1, d.y0 - 1, w + 2, h + 1, shade(wood, -0.2));
    for (const px of [d.x0 - 7, d.x1]) {
      rr(ctx, px, d.y0 - 2, 7, h + 2, 3, wood);
      box(ctx, px + 1.2, d.y0, 1.4, h - 2, shade(wood, 0.16));
      box(ctx, px + 5, d.y0, 1.2, h - 2, shade(wood, -0.14));
    }
    rr(ctx, d.x0 - 13, d.y0 - 9, w + 26, 9, 4.5, wood);
    box(ctx, d.x0 - 6, d.y0 - 7.6, w + 12, 1.4, shade(wood, 0.16));
    box(ctx, d.x0 - 8, d.y0 - 1.4, w + 16, 1.4, shade(wood, -0.16));
    logEnd(ctx, d.x0 - 9.5, d.y0 - 4.5, 4.2, wood);
    logEnd(ctx, d.x1 + 9.5, d.y0 - 4.5, 4.2, wood);
    return true;
  }
  if (key === 'larch') {
    if (!flat) return false;
    // Dark posts, a carved header with a painted heart, a stone step.
    rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 3, 'rgba(60,40,28,0.12)');
    box(ctx, d.x0 - 1, d.y0 - 2, w + 2, h + 2, shade(TIMBER, -0.12));
    box(ctx, d.x0 - 6, d.y0 - 2, 6, h + 2, TIMBER);
    box(ctx, d.x1, d.y0 - 2, 6, h + 2, TIMBER);
    box(ctx, d.x0 - 5, d.y0, 1, h, shade(TIMBER, 0.22));
    box(ctx, d.x1 + 1, d.y0, 1, h, shade(TIMBER, 0.22));
    poly(ctx, [[d.x0 - 10, d.y0 - 2], [d.x0 - 7, d.y0 - 8], [d.x1 + 7, d.y0 - 8], [d.x1 + 10, d.y0 - 2]], TIMBER);
    box(ctx, d.x0 - 7, d.y0 - 8, w + 14, 1, shade(TIMBER, 0.22));
    // Knee braces in the top corners outside the posts.
    poly(ctx, [[d.x0 - 6, d.y0 + 8], [d.x0 - 11, d.y0 - 2], [d.x0 - 6, d.y0 - 2]], TIMBER);
    poly(ctx, [[d.x1 + 6, d.y0 + 8], [d.x1 + 11, d.y0 - 2], [d.x1 + 6, d.y0 - 2]], TIMBER);
    heart(ctx, d.x1 - 6, d.y0 - 4.6, 2, '#d98a80');
    return true;
  }
  if (key === 'grand') {
    if (!flat) return false;
    // A gilt frame: stepped mouldings, rosettes in the corners, a keystone.
    const gilt = '#dcbd68', pale = '#efdca4';
    rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 6, 'rgba(60,40,28,0.12)');
    rr(ctx, d.x0 - 6, d.y0 - 6, w + 12, h + 6, 7, gilt);
    rr(ctx, d.x0 - 4.4, d.y0 - 4.4, w + 8.8, h + 4.4, 6, pale);
    rr(ctx, d.x0 - 2.6, d.y0 - 2.6, w + 5.2, h + 2.6, 6, gilt);
    box(ctx, d.x0 - 7.5, d.y1 - 9, 7.5, 9, shade(gilt, -0.12));
    box(ctx, d.x1, d.y1 - 9, 7.5, 9, shade(gilt, -0.12));
    box(ctx, d.x0 - 7.5, d.y1 - 9, 7.5, 1, pale);
    box(ctx, d.x1, d.y1 - 9, 7.5, 1, pale);
    for (const px of [d.x0 - 2.5, d.x1 + 2.5]) {
      disc(ctx, px, d.y0 - 2.5, 3.2, shade(gilt, -0.12));
      disc(ctx, px, d.y0 - 2.5, 1.5, pale);
    }
    const cx = (d.x0 + d.x1) / 2 + 12;
    poly(ctx, [[cx - 4.5, d.y0 - 8.5], [cx + 4.5, d.y0 - 8.5], [cx + 3, d.y0 - 1.5], [cx - 3, d.y0 - 1.5]], shade(gilt, -0.1));
    box(ctx, cx - 4.5, d.y0 - 8.5, 9, 1, pale);
    return true;
  }
  if (key === 'boardwalk') {
    if (d.y1 < TOP + 110) {
      // On the sun deck each room is a striped beach hut, in either door
      // style: the left one coral, the right one sea green, each under a
      // roof in the other's colour, a plain gable board for the number.
      const cx = (d.x0 + d.x1) / 2, hx0 = d.x0 - 11, hx1 = d.x1 + 11, eave = d.y0 - 18, apex = d.y0 - 36;
      const left = d.x0 < 240, stripe = left ? '#e58a73' : '#7fbcae', roof = left ? '#4f8f8c' : '#d46f5a';
      rr(ctx, hx0 + 3, eave + 2, hx1 - hx0, d.y1 - eave - 2, 2, 'rgba(60,40,28,0.13)');
      box(ctx, hx0, eave, hx1 - hx0, d.y1 - eave, '#fbf4e4');
      for (let x = hx0, i = 0; x < hx1; x += 6.4, i++) if (i % 2 === 0) box(ctx, x, d.y0 - 3, Math.min(6.4, hx1 - x), d.y1 - d.y0 + 3, stripe);
      box(ctx, hx0, d.y0 - 4, hx1 - hx0, 1.6, TRIM);
      box(ctx, hx0, eave, 1.4, d.y1 - eave, 'rgba(255,255,255,0.5)');
      box(ctx, hx1 - 1.6, eave, 1.6, d.y1 - eave, 'rgba(60,40,28,0.12)');
      rr(ctx, d.x0 - 3, d.y0 - 3, w + 6, h + 3, 2, TRIM);
      box(ctx, d.x0 - 1, d.y0 - 1, w + 2, h + 1, 'rgba(60,40,28,0.25)');
      poly(ctx, [[hx0 - 5, eave + 1.5], [cx, apex], [hx1 + 5, eave + 1.5]], roof);
      poly(ctx, [[hx0 - 5, eave + 1.5], [cx, apex], [cx, apex + 3.5], [hx0 - 1, eave + 1.5]], shade(roof, 0.14));
      box(ctx, hx0 - 1, eave + 1.5, hx1 - hx0 + 2, 1.4, 'rgba(60,40,28,0.16)');
      box(ctx, cx - 0.5, apex - 10, 1, 10, '#7a5a46');
      poly(ctx, [[cx + 0.5, apex - 10], [cx + 7, apex - 8], [cx + 0.5, apex - 6]], left ? '#7fbcae' : '#e58a73');
      rr(ctx, hx0 - 2, d.y1 - 3, hx1 - hx0 + 4, 3, 1, '#b99b74');
      return true;
    }
    if (!flat) return false;
    // White cottage trim with a little scallop shell over the door.
    rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 3, 'rgba(60,40,28,0.12)');
    box(ctx, d.x0 - 6, d.y0 - 4, w + 12, h + 4, TRIM);
    box(ctx, d.x0 - 6, d.y0 - 4, 1, h + 4, '#ffffff');
    box(ctx, d.x0 - 1.4, d.y0 - 1.4, w + 2.8, h + 1.4, 'rgba(60,40,28,0.2)');
    box(ctx, d.x0 - 9.5, d.y0 - 9.5, w + 19, 5.5, TRIM);
    box(ctx, d.x0 - 9.5, d.y0 - 4.6, w + 19, 1, 'rgba(60,40,28,0.14)');
    box(ctx, d.x0 - 9.5, d.y0 - 8, w + 19, 0.9, 'rgba(223,122,100,0.75)');
    box(ctx, d.x0 - 8, d.y1 - 9, 8, 9, shade(TRIM, -0.06));
    box(ctx, d.x1, d.y1 - 9, 8, 9, shade(TRIM, -0.06));
    sunFan(ctx, (d.x0 + d.x1) / 2 + 13, d.y0 - 9.5, 5.4, '#f0b8a2', '#d98b73');
    return true;
  }
  return false;
}

// ------------------------------------------------------------ lamps

// What hangs or stands between two neighbouring doors. x is the line
// between their rooms, gap the clear wall between the two door frames.
// Returns false to let the renderer hang its usual lamp.
export function houseLamp(ctx, key, x, y0, y1, gap) {
  if (far(key)) return far(key).lamp(ctx, key, x, y0, y1, gap);
  if (key === 'marlow') {
    if (gap >= 70) return cityWindow(ctx, x, y0 + 24, 28, Math.min(50, y1 - y0 - 66));
    // A wall light: three steps of frosted glass opening upward on a brass
    // bracket, the light thrown up the wall.
    const sy = y0 + 36;
    disc(ctx, x, sy - 14, 17, 'rgba(255,226,160,0.26)');
    disc(ctx, x, sy - 10, 10, 'rgba(255,236,190,0.36)');
    rr(ctx, x - 1.8, sy, 3.6, 9, 1.8, BRASS);
    poly(ctx, [[x - 4, sy + 1], [x + 4, sy + 1], [x, sy + 6]], shade(BRASS, -0.12));
    rr(ctx, x - 4, sy - 3.4, 8, 4.4, 1, '#fbe6b6');
    rr(ctx, x - 7, sy - 7.2, 14, 4.4, 1, '#fdeec9');
    rr(ctx, x - 10, sy - 11, 20, 4.4, 1, '#fff6dc');
    box(ctx, x - 4, sy - 3.6, 8, 0.8, BRASS);
    box(ctx, x - 7, sy - 7.4, 14, 0.8, BRASS);
    box(ctx, x - 10, sy - 11.2, 20, 0.8, BRASS);
    return true;
  }
  if (key === 'larch') {
    if (gap >= 70) return chaletWindow(ctx, x, y0 + 26, 34, Math.min(46, y1 - y0 - 58));
    // A wrought iron ring of candles.
    const y = y0 + 9.5;
    halo(ctx, x, y + 14, 15);
    box(ctx, x - 0.5, y, 1, 9, '#3f3833');
    line(ctx, [[x - 9, y + 13], [x, y + 8], [x + 9, y + 13]], '#3f3833', 1, 'butt');
    rr(ctx, x - 10.5, y + 13, 21, 2.6, 1.3, '#3f3833');
    for (const dx of [-8, 0, 8]) {
      box(ctx, x + dx - 1, y + 8.6, 2, 4.6, '#fbf3dc');
      oval(ctx, x + dx, y + 6.4, 1.3, 2.3, '#f6c35a');
      oval(ctx, x + dx, y + 7, 0.6, 1.2, '#fff3cf');
    }
    return true;
  }
  if (key === 'grand') {
    // A fluted pilaster with a gilt capital, and a two-armed sconce on it.
    const stone = '#efe4cf';
    const top = y0 + 12.5, foot = y1 - Math.min(48, Math.round((y1 - y0) * 0.3)) - 2;
    box(ctx, x - 5, top, 10, foot - top, stone);
    box(ctx, x - 5, top, 1, foot - top, 'rgba(255,255,255,0.5)');
    ctx.fillStyle = shade(stone, -0.1);
    for (const dx of [-2.6, 0.2, 3]) ctx.fillRect(x + dx, top + 7, 0.9, foot - top - 9);
    rr(ctx, x - 7.5, top, 15, 5, 1.5, '#dcbd68');
    box(ctx, x - 7.5, top, 15, 1, '#efdca4');
    disc(ctx, x - 6.5, top + 5, 1.7, '#dcbd68');
    disc(ctx, x + 6.5, top + 5, 1.7, '#dcbd68');
    box(ctx, x - 6.5, foot - 3, 13, 3, shade(stone, -0.12));
    const sy = top + 22;
    halo(ctx, x - 8, sy - 6, 11);
    halo(ctx, x + 8, sy - 6, 11);
    ctx.strokeStyle = '#c9a85a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, sy + 4);
    ctx.quadraticCurveTo(x - 8, sy + 5, x - 8, sy - 1);
    ctx.moveTo(x, sy + 4);
    ctx.quadraticCurveTo(x + 8, sy + 5, x + 8, sy - 1);
    ctx.stroke();
    disc(ctx, x, sy + 3, 2.2, '#c9a85a');
    for (const dx of [-8, 8]) {
      box(ctx, x + dx - 2.2, sy - 1.6, 4.4, 1.4, '#c9a85a');
      rr(ctx, x + dx - 1.5, sy - 8, 3, 6.6, 1.5, '#fff6dc');
    }
    return true;
  }
  if (key === 'boardwalk') {
    // Nothing hangs over the open sun deck; indoors, a brass porthole
    // looks out on the sea.
    if (y0 === TOP) return true;
    const py = y0 + 28;
    disc(ctx, x + 1.2, py + 1.6, 11, 'rgba(60,40,28,0.12)');
    disc(ctx, x, py, 11, '#c9a85a');
    disc(ctx, x, py, 9.4, '#e3c987');
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, py, 8.2, 0, Math.PI * 2);
    ctx.clip();
    box(ctx, x - 9, py - 9, 18, 18, '#cfe3e4');
    box(ctx, x - 9, py + 1, 18, 8, '#86b8bb');
    box(ctx, x - 9, py + 1, 18, 0.9, 'rgba(255,255,255,0.7)');
    box(ctx, x - 5, py + 4.5, 5, 0.7, 'rgba(240,250,248,0.7)');
    poly(ctx, [[x - 6, py + 8], [x + 1, py - 9], [x + 4, py - 9], [x - 3, py + 8]], 'rgba(255,255,255,0.3)');
    ctx.restore();
    for (const a of [0.8, 2.4, 3.9, 5.5]) disc(ctx, x + Math.cos(a) * 10.2, py + Math.sin(a) * 10.2, 0.9, '#a88a48');
    return true;
  }
  return false;
}

// A tall window on downtown: blinds half down, plum drapes tied back.
function cityWindow(ctx, cx, y, w, h) {
  const x = cx - w / 2, g = y + h;
  rr(ctx, x - 8, y - 6, w + 19, h + 13, 3, 'rgba(60,40,28,0.1)');
  box(ctx, x - 3, y - 3, w + 6, h + 6, LACQUER);
  box(ctx, x - 6, y - 6.4, w + 12, 3.4, LACQUER);
  box(ctx, x + 3, y - 9.4, w - 6, 3, LACQUER);
  box(ctx, x - 6, y - 6.4, w + 12, 0.9, shade(LACQUER, 0.22));
  clipRect(ctx, x, y, w, h);
  const sky = ctx.createLinearGradient(0, y, 0, g);
  sky.addColorStop(0, '#bfd6da');
  sky.addColorStop(1, '#efe2d6');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  box(ctx, x + 1, g - h * 0.5, 8, h, '#bdb8ca');
  box(ctx, x + 3.5, g - h * 0.5 - 4, 3, 4, '#bdb8ca');
  box(ctx, x + 10, g - h * 0.3, 9, h, '#d3cfdb');
  box(ctx, x + 18, g - h * 0.62, 8, h, '#c7c2d1');
  poly(ctx, [[x + 18, g - h * 0.62], [x + 22, g - h * 0.62 - 6], [x + 26, g - h * 0.62]], '#c7c2d1');
  let i = 0;
  for (let yy = g - h * 0.56; yy < g - 3; yy += 5) for (const dx of [3, 6, 20, 23]) if (rnd(i++, 41) > 0.45 && yy > g - h * (dx < 10 ? 0.46 : 0.58)) box(ctx, x + dx, yy, 1.6, 2.4, 'rgba(246,226,170,0.95)');
  for (let by = y; by < y + h * 0.34; by += 3) box(ctx, x, by, w, 2.1, 'rgba(250,244,232,0.9)');
  box(ctx, x, y + h * 0.34, w, 1.4, '#e3d8c6');
  ctx.restore();
  box(ctx, cx - 0.7, y, 1.4, h, LACQUER);
  box(ctx, x - 6.5, g + 3, w + 13, 3.2, LACQUER);
  box(ctx, x - 6.5, g + 3, w + 13, 0.9, BRASS);
  for (const s of [-1, 1]) {
    const ex = cx + s * (w / 2 + 3);
    const a = Math.min(ex, ex + s * 7), mid = y + h * 0.58;
    // A drape gathered at a brass tie two thirds of the way down.
    poly(ctx, [[a, y - 2], [a + 7, y - 2], [a + (s < 0 ? 7 : 5.4), mid], [a + (s < 0 ? 1.6 : 0), mid]], '#7a5f8a');
    poly(ctx, [[a + (s < 0 ? 1.6 : 0), mid], [a + (s < 0 ? 7 : 5.4), mid], [a + 7, g + 4], [a, g + 4]], '#7a5f8a');
    box(ctx, a + 2.4, y - 2, 1, h + 6, 'rgba(60,40,70,0.2)');
    box(ctx, a + 4.6, y - 2, 0.9, h + 6, 'rgba(255,255,255,0.14)');
    box(ctx, a + (s < 0 ? 1 : -0.4), mid - 1, 6.4, 2, BRASS);
  }
  return true;
}

// A chalet window: the range outside, red shutters with a heart cut in each,
// and a box of winter greens and berries on the sill.
function chaletWindow(ctx, cx, y, w, h) {
  const x = cx - w / 2;
  disc(ctx, cx, y + h / 2, w * 0.82, 'rgba(255,244,214,0.3)');
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 3, TIMBER);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#c4dbe3');
  sky.addColorStop(1, '#eef1e6');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  peak(ctx, x + w * 0.66, y + 5, y + h, w * 0.6, '#aebfc3', 0.38);
  peak(ctx, x + w * 0.2, y + h * 0.36, y + h, w * 0.5, '#c2cfd0', 0.32);
  oval(ctx, x + w / 2, y + h + 4, w * 0.8, 9, SNOW);
  conifer(ctx, x + 6, y + h * 0.5, y + h, 6, '#86a192', true);
  ctx.restore();
  box(ctx, cx - 0.8, y, 1.6, h, CREAM);
  box(ctx, x, y + h * 0.46, w, 1.6, CREAM);
  poly(ctx, [[x + 4, y + h * 0.4], [x + 10, y + 3], [x + 13, y + 3], [x + 7, y + h * 0.4]], 'rgba(255,255,255,0.3)');
  for (const sx of [x - 11, x + w + 3]) {
    rr(ctx, sx, y - 3, 8, h + 6, 1.5, '#b8544a');
    box(ctx, sx + 1, y - 1, 1, h + 2, 'rgba(255,255,255,0.18)');
    box(ctx, sx, y + h * 0.5, 8, 1, shade('#b8544a', -0.18));
    heart(ctx, sx + 4, y + h * 0.26, 2, '#f3dcd2');
    heart(ctx, sx + 4, y + h * 0.76, 2, '#f3dcd2');
  }
  rr(ctx, x - 5, y + h + 3, w + 10, 6.5, 2, '#8a6240');
  for (let i = 0; i < 7; i++) {
    const px = x - 2 + (i * (w + 4)) / 6;
    disc(ctx, px, y + h + 2, 3.2, i % 2 ? '#6f8f76' : '#7fa287');
  }
  for (let i = 0; i < 5; i++) disc(ctx, x + 2 + (i * (w - 4)) / 4, y + h + 1 - (i % 2) * 2, 1.4, '#c2453d');
  return true;
}

// ------------------------------------------------------------ lobby

// The street door at the left of the lobby.
export function houseEntrance(ctx, key, g) {
  if (far(key)) return far(key).entrance(ctx, key, g);
  const x = X0 + 2, w = 32, h = 86;
  rr(ctx, x + 2, g - h - 2, w + 2, h + 2, 4, 'rgba(60,40,28,0.12)');
  if (key === 'marlow') {
    // Glass double doors in black lacquer under a brass sunburst fanlight,
    // and the hotel's initial in a roundel above.
    const glass = '#cfe1dd';
    rr(ctx, x - 1, g - h - 3, w + 2, h + 3, 2.5, LACQUER);
    box(ctx, x + 3, g - h + 1, w - 6, 15, glass);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const a of [-1.2, -0.72, -0.24, 0.24, 0.72, 1.2]) {
      ctx.moveTo(x + 16, g - h + 16);
      ctx.lineTo(x + 16 + Math.sin(a) * 15, g - h + 16 - Math.cos(a) * 15);
    }
    ctx.stroke();
    clipRect(ctx, x + 3, g - h + 1, w - 6, 15);
    disc(ctx, x + 16, g - h + 16, 5.4, BRASS);
    ctx.restore();
    box(ctx, x + 2, g - h + 16, w - 4, 2.2, LACQUER);
    for (const lx of [x + 3, x + 16.9]) {
      rr(ctx, lx, g - h + 19.4, 12.1, h - 21.4, 1.2, glass);
      box(ctx, lx, g - 13, 12.1, 11, shade(BRASS, -0.08));
      box(ctx, lx, g - 13, 12.1, 1, '#ecd596');
      box(ctx, lx + 2, g - 9.6, 8.1, 0.8, 'rgba(120,90,30,0.4)');
      box(ctx, lx + 2, g - 6.6, 8.1, 0.8, 'rgba(120,90,30,0.4)');
    }
    poly(ctx, [[x + 5, g - 30], [x + 10.5, g - h + 24], [x + 12.5, g - h + 24], [x + 7, g - 30]], 'rgba(255,255,255,0.45)');
    poly(ctx, [[x + 19.5, g - 22], [x + 25, g - h + 34], [x + 26.4, g - h + 34], [x + 21, g - 22]], 'rgba(255,255,255,0.32)');
    box(ctx, x + 12.4, g - 58, 1.7, 24, BRASS);
    box(ctx, x + 17.9, g - 58, 1.7, 24, BRASS);
    box(ctx, x - 5, g - h - 6.4, w + 10, 3.6, LACQUER);
    box(ctx, x - 1.5, g - h - 9.4, w + 3, 3.2, LACQUER);
    box(ctx, x - 5, g - h - 6.4, w + 10, 0.9, BRASS);
    disc(ctx, x + 16, g - h - 19, 7.4, LACQUER);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(x + 16, g - h - 19, 5.9, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, [[x + 13, g - h - 16.2], [x + 13, g - h - 21.8], [x + 16, g - h - 18], [x + 19, g - h - 21.8], [x + 19, g - h - 16.2]], BRASS, 1.2);
  } else if (key === 'stillwater') {
    // A plank door between log posts: a four-pane window, iron straps.
    const wood = '#b08a5e', plank = '#a67450';
    rr(ctx, x - 1, g - h - 5, w + 2, h + 5, 4, wood);
    rr(ctx, x + 3, g - h + 2, w - 6, h - 2, 3, plank);
    ctx.fillStyle = shade(plank, -0.16);
    for (const px of [x + 9.5, x + 16, x + 22.5]) ctx.fillRect(px, g - h + 3, 1, h - 3);
    rr(ctx, x + 8, g - h + 9, 16, 20, 2, shade(plank, -0.3));
    box(ctx, x + 9.5, g - h + 10.5, 13, 17, '#f0d58c');
    box(ctx, x + 15.5, g - h + 10.5, 1.2, 17, shade(plank, -0.3));
    box(ctx, x + 9.5, g - h + 18.4, 13, 1.2, shade(plank, -0.3));
    for (const sy of [g - h + 36, g - 22]) {
      rr(ctx, x + 3, sy, 20, 3.2, 1.6, '#4e443c');
      disc(ctx, x + 23, sy + 1.6, 2.4, '#4e443c');
    }
    rr(ctx, x + w - 10.5, g - 50, 3.2, 12, 1.6, '#4e443c');
    rr(ctx, x - 6, g - h - 9, w + 12, 8, 4, wood);
    box(ctx, x - 1, g - h - 7.6, w + 2, 1.3, shade(wood, 0.16));
    logEnd(ctx, x - 2.5, g - h - 5, 3.8, wood);
    logEnd(ctx, x + w + 2.5, g - h - 5, 3.8, wood);
  } else if (key === 'larch') {
    // A stout timber door with a heart-shaped pane, a bell on a strap above.
    rr(ctx, x - 1, g - h - 4, w + 2, h + 4, 3, TIMBER);
    const plank = '#b9865a';
    rr(ctx, x + 3, g - h + 1, w - 6, h - 1, 3, plank);
    ctx.fillStyle = shade(plank, -0.16);
    for (const px of [x + 11.6, x + 20.2]) ctx.fillRect(px, g - h + 2, 1, h - 2);
    ctx.strokeStyle = shade(plank, -0.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 5, g - 34);
    ctx.lineTo(x + 16, g - 44);
    ctx.lineTo(x + 27, g - 34);
    ctx.moveTo(x + 5, g - 8);
    ctx.lineTo(x + 16, g - 18);
    ctx.lineTo(x + 27, g - 8);
    ctx.stroke();
    heart(ctx, x + 16, g - h + 19, 6.6, shade(plank, -0.3));
    heart(ctx, x + 16, g - h + 19, 5.2, '#f0d58c');
    rr(ctx, x + w - 10.5, g - 52, 3.2, 12, 1.6, '#3f3833');
    poly(ctx, [[x - 5, g - h - 3], [x - 2, g - h - 10], [x + w + 2, g - h - 10], [x + w + 5, g - h - 3]], TIMBER);
    box(ctx, x - 2, g - h - 10, w + 4, 1, shade(TIMBER, 0.22));
    heart(ctx, x + 16, g - h - 6, 2.3, '#d98a80');
    // The bell.
    box(ctx, x + 14.6, g - h - 34, 2.8, 9, '#8a5a3c');
    poly(ctx, [[x + 10.5, g - h - 14], [x + 12.5, g - h - 25.5], [x + 19.5, g - h - 25.5], [x + 21.5, g - h - 14]], BRASS);
    box(ctx, x + 12.5, g - h - 25.5, 7, 1.2, '#ecd596');
    box(ctx, x + 9.8, g - h - 15, 12.4, 1.8, shade(BRASS, -0.16));
    disc(ctx, x + 16, g - h - 12.2, 1.6, '#8a6d2c');
  } else if (key === 'grand') {
    // A revolving door in a brass drum under a half-round fanlight.
    const brass = '#d2ad5a', glass = '#cfe1dd';
    rr(ctx, x - 1, g - h - 3, w + 2, h + 3, 12, brass);
    rr(ctx, x + 2.5, g - h + 1, w - 5, h - 1, 9.5, glass);
    box(ctx, x + 2.5, g - h + 14, w - 5, 2.4, brass);
    // The fanlight's spokes.
    ctx.strokeStyle = brass;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const a of [-0.9, 0, 0.9]) {
      ctx.moveTo(x + 16, g - h + 14);
      ctx.lineTo(x + 16 + Math.sin(a) * 13, g - h + 14 - Math.cos(a) * 12);
    }
    ctx.stroke();
    // The drum: curved glass each side, the centre post, a wing edge on.
    box(ctx, x + 2.5, g - h + 16.4, 5, h - 28, 'rgba(120,150,150,0.28)');
    box(ctx, x + w - 7.5, g - h + 16.4, 5, h - 28, 'rgba(120,150,150,0.28)');
    box(ctx, x + 15, g - h + 16.4, 2, h - 28, brass);
    poly(ctx, [[x + 17, g - h + 18], [x + 26, g - h + 22], [x + 26, g - 14], [x + 17, g - 12]], 'rgba(255,255,255,0.3)');
    box(ctx, x + 18.5, g - 46, 6.5, 1.8, brass);
    box(ctx, x + 7.5, g - 46, 6.5, 1.8, brass);
    poly(ctx, [[x + 5, g - h + 44], [x + 10, g - h + 24], [x + 12, g - h + 24], [x + 7, g - h + 44]], 'rgba(255,255,255,0.45)');
    box(ctx, x + 2.5, g - 12, w - 5, 9, shade(brass, -0.1));
    box(ctx, x + 2.5, g - 12, w - 5, 1, '#ecd596');
  } else if (key === 'boardwalk') {
    // A white screen door onto the boardwalk, the beach through its mesh,
    // under a striped awning.
    rr(ctx, x - 1, g - h - 3, w + 2, h + 3, 2, TRIM);
    const view = (vy, vh) => {
      clipRect(ctx, x + 3.5, vy, w - 7, vh);
      box(ctx, x + 3.5, vy, w - 7, vh, '#cfe3e4');
      box(ctx, x + 3.5, g - h + 30, w - 7, 30, '#8bbfc0');
      box(ctx, x + 3.5, g - h + 30, w - 7, 1, 'rgba(255,255,255,0.7)');
      box(ctx, x + 3.5, g - h + 60, w - 7, 30, '#ead6ad');
      ctx.fillStyle = 'rgba(70,80,84,0.16)';
      for (let yy = vy; yy < vy + vh; yy += 2) ctx.fillRect(x + 3.5, yy, w - 7, 0.6);
      for (let xx = x + 3.5; xx < x + w - 3.5; xx += 2) ctx.fillRect(xx, vy, 0.6, vh);
      ctx.restore();
    };
    view(g - h + 1, 41);
    view(g - h + 47, h - 61);
    box(ctx, x + 2, g - h + 42, w - 4, 5, TRIM);
    for (const [cx, cy, sx, sy] of [[x + 3.5, g - h + 1, 1, 1], [x + w - 3.5, g - h + 1, -1, 1], [x + 3.5, g - h + 42, 1, -1], [x + w - 3.5, g - h + 42, -1, -1]]) {
      poly(ctx, [[cx, cy], [cx + sx * 6, cy], [cx, cy + sy * 6]], TRIM);
    }
    box(ctx, x + 2, g - 14, w - 4, 11, TRIM);
    box(ctx, x + 2, g - 14, w - 4, 1, 'rgba(60,40,28,0.14)');
    disc(ctx, x + w - 6.5, g - h + 44.5, 1.8, CORAL);
    const ay = g - h - 15;
    for (let i = 0; i < 5; i++) {
      const sx = x - 5 + i * ((w + 10) / 5), sw = (w + 10) / 5;
      ctx.fillStyle = i % 2 ? TRIM : CORAL;
      ctx.beginPath();
      ctx.moveTo(sx, ay);
      ctx.lineTo(sx + sw, ay);
      ctx.lineTo(sx + sw, ay + 9);
      ctx.quadraticCurveTo(sx + sw / 2, ay + 14, sx, ay + 9);
      ctx.closePath();
      ctx.fill();
    }
    box(ctx, x - 5, ay - 1.5, w + 10, 2, shade(CORAL, -0.2));
  }
}

// The pieces on the lobby's back wall that say which hotel this is: painted
// into the still picture, behind the stations. o: transom (the small window
// over the linen closet is showing), lit (the lobby has been renovated),
// art (a bought wall art hangs over the desk, so that spot is taken).
// The Larch's river-stone fireplace, set into the wainscot behind the
// lobby queue, between the second and third places in line (guests stand in
// front of it; the desk, Bo Berry's bed and the plant are well clear). The
// stone, mantel and logs are in the still picture; the flames and their glow
// flicker in houseFront. Its crackle in js/audio.js grows as the lobby fills.
export const LARCH_FIRE = { x: 89 };
function larchFireplace(ctx, g) {
  const x = LARCH_FIRE.x;
  // Chimney breast of rounded river stones, in rows, on a stone hearth.
  rr(ctx, x - 22, g - 41, 44, 41, 3, '#9d9285');
  const greys = ['#b3a99b', '#a89d8f', '#bfb5a6', '#968b7e'];
  let k = 0;
  for (let row = 0; row < 6; row++) {
    const y = g - 37 + row * 6.4;
    for (let sx = x - 19 + (row % 2) * 3.5; sx < x + 19; sx += 7) {
      oval(ctx, sx + 2.6, y, 3.2, 2.5, greys[k++ % greys.length]);
      oval(ctx, sx + 1.8, y - 0.9, 1.4, 0.7, 'rgba(255,255,255,0.18)');
    }
  }
  // The firebox: a dark arch with a warm back wall.
  const fb = (fill) => {
    ctx.beginPath();
    ctx.moveTo(x - 12, g - 2);
    ctx.lineTo(x - 12, g - 17);
    ctx.arc(x, g - 17, 12, Math.PI, 0);
    ctx.lineTo(x + 12, g - 2);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  ctx.strokeStyle = '#7d7266';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, g - 17, 13.2, Math.PI, 0);
  ctx.stroke();
  fb('#3b302b');
  const glow = ctx.createRadialGradient(x, g - 6, 1, x, g - 10, 14);
  glow.addColorStop(0, 'rgba(232,137,74,0.55)');
  glow.addColorStop(1, 'rgba(232,137,74,0)');
  fb(glow);
  // Two logs on the grate.
  rr(ctx, x - 9.5, g - 6.5, 19, 3.6, 1.8, '#7a5a3e');
  rr(ctx, x - 7, g - 9.2, 14, 3.2, 1.6, '#8a6240');
  logEnd(ctx, x - 9.5, g - 4.7, 1.9, '#8a6240');
  logEnd(ctx, x + 7, g - 7.6, 1.7, '#8a6240');
  box(ctx, x - 11, g - 3, 22, 1, '#2c2420');
  // Hearth slab and the timber mantel, with the house's painted heart.
  box(ctx, x - 25, g - 2.6, 50, 2.6, '#8f857a');
  box(ctx, x - 25, g - 2.6, 50, 0.8, 'rgba(255,255,255,0.2)');
  box(ctx, x - 26, g - 46, 52, 5, TIMBER);
  box(ctx, x - 26, g - 46, 52, 1, shade(TIMBER, 0.22));
  poly(ctx, [[x - 22, g - 41], [x - 18, g - 41], [x - 22, g - 37]], shade(TIMBER, -0.12));
  poly(ctx, [[x + 22, g - 41], [x + 18, g - 41], [x + 22, g - 37]], shade(TIMBER, -0.12));
  heart(ctx, x, g - 43.4, 1.6, '#d98a80');
  // On the mantel: a little pine bough and a candle at each end.
  for (const [dx, a] of [[-9, -0.25], [-4, 0.1], [3, -0.1], [8, 0.25]]) oval(ctx, x + dx, g - 47.2, 3.4, 1.3, '#6f8f76', a);
  for (const dx of [-21, 21]) {
    box(ctx, x + dx - 1, g - 51, 2, 5, '#fbf3dc');
    oval(ctx, x + dx, g - 52.4, 0.9, 1.6, '#f6c35a');
  }
}

export function houseLobby(ctx, key, C, L, o = {}) {
  const top = L.floorTop[0], g = GROUND;
  // A centre lift (the ice hotel) moves the linen closet and the clock to
  // the far side of it; the layout says where.
  const centre = L.clockX != null;
  if (o.transom) transomView(ctx, key, centre ? L.stations.towel.rect.x0 : 196, top + 16, 54, 20);
  houseClock(ctx, key, L.clockX ?? CLOCK.x, top + CLOCK.dy);
  if (far(key)) return far(key).lobby(ctx, key, C, L, o);
  if (key === 'marlow') {
    // A saxophone on the wall and a bar of music in neon beside it: lit once
    // the lobby has been done up, dark tubes before then.
    const cx = 114, cy = top + 22;
    oval(ctx, cx + 2, cy + 11, 14, 2.4, 'rgba(60,40,28,0.1)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.12);
    line(ctx, [[-5.5, -9.5], [-10, -12.4]], '#c9a85a', 1.6);
    rr(ctx, -14, -14.4, 5, 2.6, 1.2, LACQUER);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5, -9.5);
    ctx.lineTo(-1, 5);
    ctx.quadraticCurveTo(1.4, 10.6, 6.6, 8.4);
    ctx.lineTo(8.6, 3);
    ctx.stroke();
    ctx.lineCap = 'butt';
    poly(ctx, [[5.6, 3.6], [12.6, -2.6], [15.4, 1.4], [10.6, 6.2]], BRASS);
    oval(ctx, 14, -0.6, 3.2, 1.5, '#8a6d2c', 0.95);
    box(ctx, -4.6, -8.4, 1.2, 12, 'rgba(255,246,214,0.55)');
    for (const [kx, ky] of [[-2.2, -4.6], [-0.8, -0.2], [0.6, 4.2]]) disc(ctx, kx, ky, 1.25, '#f3dfa0');
    ctx.restore();
    const lit = !!o.lit, tube = lit ? NEON : '#cdbfc4';
    const nx = 142, ny = top + 23;
    if (lit) {
      disc(ctx, nx, ny - 2, 15, 'rgba(244,163,181,0.2)');
      disc(ctx, nx, ny - 2, 9, 'rgba(250,196,208,0.24)');
    }
    for (const [hx, hy] of [[-6, 5], [4, 3]]) {
      oval(ctx, nx + hx, ny + hy, 2.9, 2.1, tube, -0.4);
      box(ctx, nx + hx + 1.8, ny + hy - 12, 1.3, 12, tube);
    }
    poly(ctx, [[nx - 4.2, ny - 7], [nx + 7.1, ny - 9], [nx + 7.1, ny - 6.4], [nx - 4.2, ny - 4.4]], tube);
    if (lit) {
      box(ctx, nx - 3.6, ny - 6, 0.6, 9, 'rgba(255,255,255,0.6)');
      box(ctx, nx + 6.4, ny - 8, 0.6, 9, 'rgba(255,255,255,0.6)');
    }
  } else if (key === 'stillwater') {
    // A red canoe up on its pegs, and crossed paddles over the door.
    const cx = 126, cy = top + 22;
    box(ctx, cx - 20, cy + 3, 2.4, 6, '#8a6a4a');
    box(ctx, cx + 18, cy + 3, 2.4, 6, '#8a6a4a');
    ctx.fillStyle = 'rgba(60,40,28,0.12)';
    ctx.beginPath();
    ctx.moveTo(cx - 31, cy - 2);
    ctx.quadraticCurveTo(cx, cy + 14, cx + 33, cy - 2);
    ctx.fill();
    ctx.fillStyle = CANOE;
    ctx.beginPath();
    ctx.moveTo(cx - 33, cy - 5.5);
    ctx.quadraticCurveTo(cx - 30, cy - 3.6, cx - 24, cy - 3.6);
    ctx.lineTo(cx + 24, cy - 3.6);
    ctx.quadraticCurveTo(cx + 30, cy - 3.6, cx + 33, cy - 5.5);
    ctx.quadraticCurveTo(cx + 28, cy + 6.5, cx + 14, cy + 6.5);
    ctx.lineTo(cx - 14, cy + 6.5);
    ctx.quadraticCurveTo(cx - 28, cy + 6.5, cx - 33, cy - 5.5);
    ctx.fill();
    box(ctx, cx - 26, cy - 4.2, 52, 1.6, '#e9c9a0');
    box(ctx, cx - 22, cy + 1, 44, 1.1, 'rgba(246,239,224,0.55)');
    for (const dx of [-11, 0, 11]) box(ctx, cx + dx - 0.6, cy - 2.6, 1.2, 2.2, '#8a4238');
    paddles(ctx, X0 + 15, g - 119);
  } else if (key === 'larch') {
    larchFireplace(ctx, g);
    // Crossed skis and poles over the coffee bar.
    const cx = 124, cy = top + 21;
    for (const [a, c] of [[-0.42, '#b8463f'], [0.42, '#4f7d80']]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 2 + a);
      rr(ctx, -1.8, -27, 3.6, 54, 1.8, c);
      box(ctx, -1.8, -3, 3.6, 5, '#3b302b');
      box(ctx, -0.5, -25, 1, 16, 'rgba(255,255,255,0.3)');
      ctx.restore();
    }
    disc(ctx, cx, cy, 3.4, '#8a6240');
    disc(ctx, cx, cy, 1.5, BRASS);
  } else if (key === 'grand') {
    // A chandelier over the middle of the lobby: lit once the lobby has
    // been done up, dull and a crystal or two short before then.
    const cx = 124, y = top + 12.5;
    const lit = !!o.lit;
    const gold = lit ? '#d6b45c' : '#b3a57e';
    if (lit) {
      disc(ctx, cx, y + 13, 30, 'rgba(255,232,170,0.2)');
      disc(ctx, cx, y + 13, 19, 'rgba(255,240,200,0.26)');
    }
    box(ctx, cx - 0.7, y, 1.4, 7, gold);
    disc(ctx, cx, y + 7.5, 2.4, gold);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (const dx of [-21, -11, 11, 21]) {
      ctx.moveTo(cx, y + 9);
      ctx.quadraticCurveTo(cx + dx * 0.55, y + 20, cx + dx, y + 12.5);
    }
    ctx.stroke();
    for (const dx of [-21, -11, 0, 11, 21]) {
      const by = dx === 0 ? y + 12 : y + 11;
      box(ctx, cx + dx - 2.4, by, 4.8, 1.4, gold);
      rr(ctx, cx + dx - 1.4, by - 6, 2.8, 6, 1.4, lit ? '#fff6dc' : '#e6dcc6');
      if (lit) oval(ctx, cx + dx, by - 7.6, 1.2, 2, '#f6c35a');
    }
    // Crystal drops in two swags.
    const drops = [[-16, 17], [-10.5, 20.5], [-5, 22.5], [0, 23.4], [5, 22.5], [10.5, 20.5], [16, 17]];
    drops.forEach(([dx, dy], i) => {
      if (!lit && (i === 1 || i === 5)) return;
      poly(ctx, [[cx + dx, y + dy - 2.4], [cx + dx + 1.5, y + dy], [cx + dx, y + dy + 2.8], [cx + dx - 1.5, y + dy]], lit ? '#f4f8f6' : '#d9d6cc');
    });
    disc(ctx, cx, y + 27.4, 1.7, lit ? '#f4f8f6' : '#d9d6cc');
    // A small oval portrait in a gilt frame over the kitchen pass.
    const px = 283, py = top + 19;
    oval(ctx, px + 1, py + 1.5, 9.5, 11.5, 'rgba(60,40,28,0.12)');
    oval(ctx, px, py, 9.5, 11.5, '#dcbd68');
    oval(ctx, px, py, 7.6, 9.6, '#efdca4');
    oval(ctx, px, py, 6.6, 8.6, '#7a8f8c');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(px, py, 6.6, 8.6, 0, 0, Math.PI * 2);
    ctx.clip();
    oval(ctx, px, py + 9, 6.5, 6, '#7a3443');
    disc(ctx, px, py - 0.5, 3.2, '#f0cfb0');
    oval(ctx, px, py - 3, 3.6, 2.6, '#e6e1d8');
    ctx.restore();
  } else if (key === 'boardwalk') {
    // A surfboard on two pegs along the back wall, strung with warm bulbs
    // once the lobby has been done up, and a life ring by the kitchen pass.
    const sx = 67, sy = top + 23;
    for (const dx of [-24, 24]) rr(ctx, sx + dx - 2, sy + 2.5, 4, 5, 1.2, '#9a7350');
    oval(ctx, sx + 1.5, sy + 2, 42, 5.2, 'rgba(60,40,28,0.12)');
    oval(ctx, sx, sy, 42, 5.2, '#f3e4c4');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sx, sy, 42, 5.2, 0, 0, Math.PI * 2);
    ctx.clip();
    box(ctx, sx - 42, sy - 1, 84, 2, CORAL);
    box(ctx, sx - 42, sy - 5.2, 84, 2.2, 'rgba(255,255,255,0.35)');
    box(ctx, sx + 26, sy - 6, 3, 12, '#4f8f8c');
    ctx.restore();
    poly(ctx, [[sx - 38, sy + 3], [sx - 33, sy + 3], [sx - 37, sy + 8]], '#4f8f8c');
    if (o.lit) {
      ctx.strokeStyle = 'rgba(110,90,70,0.6)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(sx - 46, top + 11);
      ctx.quadraticCurveTo(sx, top + 22, sx + 46, top + 11);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const v = (i + 0.5) / 7, bx = sx - 46 + 92 * v, by = top + 11 + 2 * v * (1 - v) * 11 + 2;
        disc(ctx, bx, by, 3.4, 'rgba(255,228,160,0.35)');
        disc(ctx, bx, by, 1.6, '#fff0c2');
      }
    }
    const rx = 283, ry = top + 19;
    disc(ctx, rx + 1, ry + 1.5, 10.5, 'rgba(60,40,28,0.12)');
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 ? TRIM : CORAL;
      ctx.beginPath();
      ctx.arc(rx, ry, 7.6, (i * Math.PI) / 2 + 0.3, ((i + 1) * Math.PI) / 2 + 0.3);
      ctx.stroke();
    }
    ctx.strokeStyle = ROPE;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(rx, ry, 10.3, 0, Math.PI * 2);
    ctx.stroke();
    box(ctx, rx - 0.5, ry - 14, 1, 4, '#9a7350');
  }
}

function paddles(ctx, cx, cy) {
  for (const a of [-0.34, 0.34]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    box(ctx, -0.9, -17, 1.8, 24, '#c29a6c');
    rr(ctx, -3.6, 5, 7.2, 15, 3.4, '#c29a6c');
    box(ctx, -3.6, 15, 7.2, 2.4, CANOE);
    rr(ctx, -2.6, -19.5, 5.2, 3.4, 1.6, '#a67c52');
    ctx.restore();
  }
}

// The little window over the linen closet, and what each hotel sees from it.
function transomView(ctx, key, x, y, w, h) {
  const frame = far(key) ? far(key).transomFrame(key) : key === 'grand' ? '#dcbd68' : key === 'larch' ? TIMBER : key === 'marlow' ? LACQUER : key === 'boardwalk' ? shade(FOAM, -0.15) : '#9a7350';
  rr(ctx, x - 2.5, y - 2.5, w + 5, h + 5, 7, frame);
  ctx.save();
  rr(ctx, x, y, w, h, 5);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#bfd6da');
  sky.addColorStop(1, '#ecebd9');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const g = y + h;
  if (key === 'marlow') {
    // Downtown: rooftops, a water tower, a few lit windows.
    box(ctx, x, g - 7, 13, 7, '#bdb8ca');
    box(ctx, x + 11, g - 14, 9, 14, '#d3cfdb');
    box(ctx, x + 22, g - 10, 10, 10, '#c7c2d1');
    poly(ctx, [[x + 22, g - 10], [x + 27, g - 15], [x + 32, g - 10]], '#c7c2d1');
    box(ctx, x + 34, g - 17, 8, 17, '#bdb8ca');
    box(ctx, x + 37.4, g - 21, 1.2, 4, '#bdb8ca');
    box(ctx, x + 44, g - 8, 12, 8, '#d3cfdb');
    box(ctx, x + 3.4, g - 11, 0.9, 4, '#8a7f8c');
    box(ctx, x + 7.6, g - 11, 0.9, 4, '#8a7f8c');
    rr(ctx, x + 2.4, g - 15.4, 7, 4.8, 1, '#a97f5e');
    for (const [wx, wy] of [[13, 11], [16.4, 7], [36, 13], [39, 9], [36, 5], [24, 6], [47, 5]]) box(ctx, x + wx, g - wy, 1.6, 2.2, 'rgba(246,226,170,0.95)');
  } else if (key === 'stillwater') {
    // The lake: the far shore's pines, a dock, a canoe out on the water.
    oval(ctx, x + 12, g - 6, 24, 7, '#a9bfae');
    oval(ctx, x + 48, g - 6, 18, 5, '#b7c9b8');
    for (const [px, ph] of [[5, 13], [11, 16], [17, 12], [45, 11], [50, 13]]) poly(ctx, [[x + px, g - 6 - ph], [x + px - 3.4, g - 6], [x + px + 3.4, g - 6]], '#86a18e');
    box(ctx, x, g - 6, w, 6, '#9cc0c6');
    box(ctx, x + 22, g - 4, 12, 0.8, '#cfe2e2');
    box(ctx, x + 6, g - 2, 9, 0.8, '#cfe2e2');
    ctx.fillStyle = CANOE;
    ctx.beginPath();
    ctx.ellipse(x + 34, g - 4.6, 5.5, 1.7, 0, 0, Math.PI);
    ctx.fill();
  } else if (key === 'larch') {
    peak(ctx, x + 14, y + 3, g + 4, 22, '#aebfc3', 0.4);
    peak(ctx, x + 38, y + 1, g + 6, 24, '#c2cfd0', 0.36);
    oval(ctx, x + w / 2, g + 3, w * 0.7, 6, SNOW);
    for (const px of [4, 49]) poly(ctx, [[x + px, g - 12], [x + px - 3.6, g - 1], [x + px + 3.6, g - 1]], '#86a192');
  } else if (far(key)) {
    far(key).transomView(ctx, key, x, y, w, h);
  } else if (key === 'boardwalk') {
    // The beach: the sea, the sand, a striped umbrella and a sail.
    box(ctx, x, g - 11, w, 6, '#8bbfc0');
    box(ctx, x, g - 11, w, 0.8, 'rgba(255,255,255,0.7)');
    box(ctx, x, g - 5, w, 5, '#ead6ad');
    box(ctx, x + 10, g - 8, 7, 0.8, '#d7e6e6');
    poly(ctx, [[x + 40, g - 11], [x + 40, g - 19], [x + 45, g - 11]], '#fbf5e8');
    box(ctx, x + 17.4, g - 15, 0.9, 12, '#9a7350');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + 17.8, g - 14.5, 9, 5, 0, Math.PI, 0);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 6; i++) box(ctx, x + 8.8 + i * 3, g - 20, 3, 6, i % 2 ? TRIM : CORAL);
    ctx.restore();
  } else {
    // The sea: a lighthouse on its point and a sail.
    box(ctx, x, g - 8, w, 8, '#8fb3bd');
    box(ctx, x + 8, g - 5, 10, 0.8, '#d7e6e6');
    box(ctx, x + 26, g - 3, 8, 0.8, '#d7e6e6');
    oval(ctx, x + 47, g - 7, 10, 3, '#b9b39f');
    box(ctx, x + 45, g - 19, 4, 12, '#f6efe0');
    box(ctx, x + 45, g - 15, 4, 2.4, '#c96f5a');
    box(ctx, x + 44.4, g - 21, 5.2, 2.4, '#4e4a52');
    poly(ctx, [[x + 18, g - 8], [x + 18, g - 17], [x + 24, g - 8]], '#f6efe0');
    box(ctx, x + 14.5, g - 8.4, 9, 1.6, '#9a6b4b');
  }
  ctx.restore();
  box(ctx, x + w / 2 - 0.8, y, 1.6, h, frame);
  poly(ctx, [[x + 5, y + h - 4], [x + 11, y + 3], [x + 14, y + 3], [x + 8, y + h - 4]], 'rgba(255,255,255,0.28)');
}

// The lobby clock's case, each hotel's own, painted into the still picture.
// The renderer draws the hands each frame (houseClockFace says where), and
// clockPendulum swings under the cuckoo clock.
export const houseClockFace = (key, cx, cy) =>
  key === 'marlow' ? { x: cx, y: cy + 1.5, long: 5.2, short: 3.4 } : key === 'stillwater' ? { x: cx, y: cy, long: 6.4, short: 4.2 } : key === 'larch' ? { x: cx, y: cy + 1.5, long: 4.6, short: 3 } : { x: cx, y: cy, long: 5.8, short: 3.8 };

export function clockPendulum(ctx, key, cx, cy, t = 0) {
  if (key !== 'larch') return;
  ctx.save();
  ctx.translate(cx, cy + 9);
  ctx.rotate(t ? Math.sin(t * 3.1) * 0.34 : 0.2);
  box(ctx, -0.5, 0, 1, 12, '#6f5540');
  disc(ctx, 0, 12.5, 2.4, BRASS);
  ctx.restore();
}

export function houseClock(ctx, key, cx, cy) {
  if (far(key)) return far(key).clock(ctx, key, cx, cy);
  if (key === 'marlow') {
    // A stepped lacquer clock, a little skyscraper with brass fins.
    rr(ctx, cx - 12.4, cy - 10.6, 26.4, 23.6, 2, 'rgba(60,40,28,0.12)');
    box(ctx, cx - 13.5, cy + 8.6, 27, 4.4, LACQUER);
    box(ctx, cx - 10.5, cy - 7, 21, 16, LACQUER);
    box(ctx, cx - 7.5, cy - 10.4, 15, 3.6, LACQUER);
    box(ctx, cx - 4.2, cy - 13.2, 8.4, 3, LACQUER);
    box(ctx, cx - 13.5, cy + 8.6, 27, 0.9, BRASS);
    box(ctx, cx - 4.2, cy - 13.2, 8.4, 0.9, BRASS);
    for (const dx of [-9.2, 8.5]) box(ctx, cx + dx, cy - 5, 0.7, 12, BRASS);
    disc(ctx, cx, cy + 1.5, 7.6, BRASS);
    disc(ctx, cx, cy + 1.5, 6.4, '#fbf6ea');
    return;
  }
  if (key === 'stillwater') {
    // A slice of log, bark and all.
    disc(ctx, cx + 0.8, cy + 1.4, 12.4, 'rgba(60,40,28,0.14)');
    disc(ctx, cx, cy, 12.4, '#7a5a3e');
    disc(ctx, cx, cy, 10.6, '#ecd9b4');
    ctx.strokeStyle = 'rgba(160,120,80,0.4)';
    ctx.lineWidth = 0.8;
    for (const r of [8.4, 5.6, 2.8]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (key === 'larch') {
    // A cuckoo clock: a little chalet over pine cone weights (its pendulum
    // swings, so it is drawn each frame).
    for (const dx of [-6.5, 6.5]) {
      box(ctx, cx + dx - 0.4, cy + 9, 0.8, 9 + (dx > 0 ? 3 : 0), '#6f5540');
      oval(ctx, cx + dx, cy + 20 + (dx > 0 ? 3 : 0), 1.8, 3, '#8a6240');
    }
    rr(ctx, cx - 10, cy - 8, 20, 19, 2.5, '#9a6b4b');
    poly(ctx, [[cx - 13.5, cy - 6.5], [cx, cy - 17], [cx + 13.5, cy - 6.5], [cx + 10, cy - 6.5], [cx, cy - 13], [cx - 10, cy - 6.5]], TIMBER);
    poly(ctx, [[cx - 9.5, cy - 7], [cx, cy - 13], [cx + 9.5, cy - 7]], '#8a5f43');
    rr(ctx, cx - 2.2, cy - 11.4, 4.4, 4, 1, '#3b302b');
    for (const dx of [-8.2, 8.2]) oval(ctx, cx + dx, cy + 9.4, 2.4, 1.5, '#6f8f76', dx > 0 ? 0.5 : -0.5);
    disc(ctx, cx, cy + 1.5, 7.3, TIMBER);
    disc(ctx, cx, cy + 1.5, 6.1, '#fbf6ea');
    return;
  }
  if (key === 'boardwalk') {
    // A ship's clock: a brass porthole in a ring of rope.
    disc(ctx, cx + 1, cy + 1.5, 13, 'rgba(60,40,28,0.12)');
    disc(ctx, cx, cy, 13, ROPE);
    ctx.strokeStyle = shade(ROPE, -0.22);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * 10.6, cy + Math.sin(a) * 10.6);
      ctx.lineTo(cx + Math.cos(a + 0.18) * 12.8, cy + Math.sin(a + 0.18) * 12.8);
    }
    ctx.stroke();
    disc(ctx, cx, cy, 10.4, '#c9a85a');
    disc(ctx, cx, cy, 8.8, '#fbf6ea');
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      disc(ctx, cx + Math.cos(a) * 7.2, cy + Math.sin(a) * 7.2, 0.8, '#7a8f8c');
    }
    return;
  }
  // The Grand: a gilt sunburst.
  ctx.fillStyle = '#dcbd68';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = i % 2 ? 12.5 : 15.5;
    poly(ctx, [[cx + Math.cos(a - 0.11) * 8, cy + Math.sin(a - 0.11) * 8], [cx + Math.cos(a) * r, cy + Math.sin(a) * r], [cx + Math.cos(a + 0.11) * 8, cy + Math.sin(a + 0.11) * 8]], '#dcbd68');
  }
  disc(ctx, cx, cy, 9.6, '#c9a85a');
  disc(ctx, cx, cy, 8, '#fbf6ea');
}

// ------------------------------------------------------------ outside

// The building's corners and what is fixed to them, outside the walls.
export function houseOutside(ctx, key, C, L) {
  if (far(key)) return far(key).outside(ctx, key, C, L);
  const h = GROUND - TOP;
  if (key === 'marlow') {
    // Brick piers at the corners, a stone band at each floor.
    const iron = '#5a5560';
    bricks(ctx, X0 - 5, TOP, 5, h, BRICK, 21);
    bricks(ctx, X1, TOP, 5, h, BRICK, 22);
    for (let f = 1; f <= L.floors; f++) {
      box(ctx, X0 - 6.5, L.floorY[f] - 2, 6.5, 6, PALE_STONE);
      box(ctx, X1, L.floorY[f] - 2, 6.5, 6, PALE_STONE);
    }
    // The neon blade sign on the entrance side.
    const sy = L.floorTop[Math.max(1, L.floors - 1)] + 12;
    box(ctx, 4, sy + 9, X0 - 9, 1.8, iron);
    box(ctx, 4, sy + 64, X0 - 9, 1.8, iron);
    rr(ctx, -4, sy - 5, 20, 86, 8, 'rgba(244,163,181,0.2)');
    rr(ctx, 0.6, sy, 12.2, 76, 3, LACQUER);
    ctx.strokeStyle = 'rgba(210,173,90,0.9)';
    ctx.lineWidth = 0.8;
    rr(ctx, 1.9, sy + 1.3, 9.6, 73.4, 2);
    ctx.stroke();
    ctx.save();
    ctx.font = '700 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(244,163,181,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#fbd0d9';
    [...'HOTEL'].forEach((ch, i) => ctx.fillText(ch, 6.7, sy + 11.5 + i * 13.4));
    ctx.restore();
    // The fire escape on the far side: an iron landing at each floor and a
    // ladder down from each.
    for (let f = 1; f <= L.floors; f++) {
      const y = L.floorY[f];
      const y2 = f > 1 ? L.floorY[f - 1] - 15 : y + 52;
      box(ctx, X1 + 7.4, y + 1, 0.9, y2 - y - 1, iron);
      box(ctx, X1 + 12.4, y + 1, 0.9, y2 - y - 1, iron);
      for (let ry = y + 6; ry < y2; ry += 5) box(ctx, X1 + 7.4, ry, 5.9, 0.8, iron);
      box(ctx, X1 + 5, y - 1, 12, 2, iron);
      box(ctx, X1 + 5, y - 15.4, 12, 1.2, iron);
      for (let x = X1 + 5.6; x < W; x += 3.3) box(ctx, x, y - 15, 0.8, 14, iron);
    }
  } else if (key === 'stillwater') {
    // Where the log walls cross at the corner, their ends show.
    box(ctx, X0 - 4, TOP, 4, h, shade(C.wall, -0.22));
    for (let y = TOP + 6; y < GROUND - 2; y += 11.5) logEnd(ctx, X0 - 3, y, 4.4, '#b08a5e');
  } else if (key === 'larch') {
    // Dark corner posts, and a balcony at every floor on the entrance side:
    // carved rails, a cap of snow.
    box(ctx, X0 - 4, TOP, 4, h, TIMBER);
    box(ctx, X0 - 4, TOP, 1, h, shade(TIMBER, 0.2));
    box(ctx, X1, TOP, 4, h, TIMBER);
    for (let f = 1; f <= L.floors; f++) {
      const y = L.floorY[f];
      box(ctx, 0, y - 1, X0 - 4, 5, TIMBER);
      const pine = '#cba878';
      for (let x = 0.5; x < X0 - 5; x += 4) {
        box(ctx, x, y - 19, 3.2, 18, pine);
        box(ctx, x + 2.4, y - 19, 0.8, 18, shade(pine, -0.2));
      }
      heart(ctx, 6, y - 10, 1.9, shade(pine, -0.4));
      rr(ctx, -2, y - 22.5, X0, 4, 2, TIMBER);
      rr(ctx, -3, y - 25.5, X0 - 1, 4.6, 2.3, SNOW);
      poly(ctx, [[X0 - 4, y + 4], [X0 - 4, y + 13], [X0 - 12, y + 4]], TIMBER);
    }
  } else if (key === 'grand') {
    // Dressed stone at the corner, long and short.
    const stone = '#efe6d4';
    box(ctx, X0 - 5, TOP, 5, h, stone);
    let i = 0;
    for (let y = TOP + 3; y < GROUND - 6; y += 13, i++) {
      rr(ctx, X0 - (i % 2 ? 5 : 8), y, i % 2 ? 5 : 8, 11, 1.5, shade(stone, -0.07));
      box(ctx, X0 - (i % 2 ? 5 : 8), y, i % 2 ? 5 : 8, 1, '#fbf6ea');
    }
    i = 0;
    for (let y = TOP + 3; y < GROUND - 6; y += 13, i++) {
      rr(ctx, X1 + 1, y, i % 2 ? 4 : 7, 11, 1.5, shade(stone, -0.07));
    }
  } else if (key === 'boardwalk') {
    // White corner boards (up past the deck as the pergola's post), a
    // coral band at each floor, and the lighthouse's round far side.
    box(ctx, X0 - 5, TOP - 1, 5, h + 1, TRIM);
    box(ctx, X0 - 5, TOP - 1, 1, h + 1, '#ffffff');
    box(ctx, X0 - 1, TOP - 1, 1, h + 1, 'rgba(60,40,28,0.12)');
    for (let f = 1; f <= L.floors; f++) box(ctx, X0 - 6.5, L.floorY[f] - 2, 6.5, 5, CORAL);
    box(ctx, X1, TOP, 4, h, '#e6ddce');
  }
}

// ------------------------------------------------------------ moving parts

// The needle on the Grand's lift dial follows the car from floor to floor.
export function liftDial(ctx, key, L, pos) {
  if (key === 'marlow') {
    // The lamp for the floor the car is at, or nearest to, glows.
    const l = lampsAt(L)[Math.round(Math.min(L.floors, Math.max(0, pos)))];
    disc(ctx, l.x, l.y, 5.6, 'rgba(255,226,160,0.42)');
    disc(ctx, l.x, l.y, 2.6, '#ffedb8');
    return;
  }
  if (key !== 'grand') return;
  const d = dialAt(L);
  const a = Math.PI + (Math.PI * (Math.min(L.floors, Math.max(0, pos)) + 0.5)) / (L.floors + 1);
  ctx.strokeStyle = '#7a3443';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(d.x, d.y - 0.5);
  ctx.lineTo(d.x + Math.cos(a) * (d.r - 5), d.y - 0.5 + Math.sin(a) * (d.r - 5));
  ctx.stroke();
  ctx.lineCap = 'butt';
  disc(ctx, d.x, d.y - 0.5, 2.2, '#8a6d2c');
}

// Shared with js/hotel-art-inland.js, which draws the hotels past the boardwalk.
export { rr, box, disc, oval, poly, line, clipRect, rnd, halo, stones, conifer, ceilingShade };
