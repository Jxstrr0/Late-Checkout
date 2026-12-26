// House art for Chapter 2's five hotels down the River Road. Same Crisp
// Gouache look as js/hotel-art.js (soft rounded shapes, no outlines, the
// muted storybook palette), and the same hooks: hotel-art.js hands each hook
// to this file for these keys.
//
//   The Marigold Belle            a paddle-wheel riverboat at its landing:
//                                 white cabin decks with gold trim that step
//                                 back like a wedding cake (open promenade
//                                 decks with railings in front of them), a
//                                 striped awning, a pilot house and two tall
//                                 black stacks, the red stern wheel turning.
//   The Prairie Rose Elevator Inn an old wooden grain elevator: a low annex
//                                 with a tin roof, the tall crib-built tower
//                                 with its head house, open prairie sky
//                                 beside the tower and wheat to the horizon.
//   Kettle Creek Hot Springs      a cedar lodge on cliff terraces: each top
//                                 floor steps back, steaming pools on the
//                                 terraces, the little bathhouse hut on the
//                                 floor-2 terrace, forested hills behind.
//   The Turntable Roundhouse Inn  a brick roundhouse under a barrel roof:
//                                 the rooms are old train cars on their
//                                 tracks, the signal box at the top.
//   The Bellwether                a grand railway hotel: cream stone, two
//                                 towers under copper roofs, a glass
//                                 skybridge between their top floors and
//                                 the city behind.
//
// The open parts of a floor (a deck, the sky beside the elevator tower, the
// terraces, the gap between the towers) come from the hotel's spans and gaps
// in config.js HOTELS. The renderer paints walls, a runner and a slab across
// every floor; here the walls skip the open parts and slabs() opens them up
// again (clears them so the sky shows, and paints the backdrop back in).
//
// Nothing here moves a door, a station or a guest. Bought styles still go on
// top (wallpaper covers the upper wall, the roof colour repaints the roofs).
// The still parts are painted once into the renderer's still picture; only
// the stern wheel, the windmill, the springs' steam, a signal lamp and a few
// birds are drawn each frame.

import { shade, mix } from './style-draw.js';
import { W, BUILDING, SHAFT, BOTTOM_BAR, H } from './layout.js';
import { HOTELS } from './config.js';
import { rr, box, disc, oval, poly, line, clipRect, rnd, halo, stones, conifer, ceilingShade } from './hotel-art.js';

const { x0: X0, x1: X1, top: TOP, ground: GROUND } = BUILDING;
export const RIVER = new Set(['riverboat', 'grain', 'springs', 'roundhouse', 'railway']);

const GOLD = '#d2ad5a';
const LIT = '#f2d48a'; // a lit window
const GLASS = '#bcd6dc';
// The Marigold Belle.
const HULL = '#f8f3e7';
const MAHOGANY = '#7d4a34';
const STACK = '#34302f';
// The Prairie Rose.
const BARN = '#a8443a';
const FIR = '#d6ac78';
const TIN = '#b9bcb8';
// Kettle Creek.
const CEDAR = '#b98656';
const CEDAR_DARK = '#8a5d3d';
const ROCK = ['#bdb6a9', '#aaa395', '#c8c1b4', '#b3ab9d'];
const POOL = '#93d0cc';
// The Turntable.
const BRICK = '#a9553f';
const IRON = '#4b5056';
const CARS = ['#4f6d5a', '#7d3d37', '#3f5a6e'];
// The Bellwether.
const STONE = '#e8dbc2';
const WALNUT = '#6e4a34';

// ------------------------------------------------------------ open parts

// The open stretches of a floor, as [x0, x1, kind]: a covered promenade
// ('deck'), open sky ('sky'), the bathhouse hut on its terrace ('hut') or
// the glass skybridge ('glass'). Read from config.js, so the art follows the
// rooms if they move.
function openOf(key, f) {
  const h = HOTELS[key];
  if (!h || !f) return [];
  const sp = h.spans?.[f];
  if (key === 'riverboat') return sp ? [[X0, sp[0], 'deck']] : [];
  if (key === 'grain') return (h.gaps?.[f] || []).map(([a, b]) => [a, b, 'sky']);
  if (key === 'springs') return sp ? [[X0, sp[0], f === 2 ? 'hut' : 'sky']] : [];
  if (key === 'railway') {
    if (f === 3) return (h.gaps?.[3] || []).map(([a, b]) => [a, b, 'sky']);
    if (f === 4 && Array.isArray(sp?.[0])) return [[sp[0][1], sp[1][0], 'glass']];
  }
  return [];
}
// [x0, x1] cut into pieces by the open stretches: [a, b, kind or null].
function piecesOf(x0, x1, open) {
  let parts = [[x0, x1, null]];
  for (const [a, b, kind] of open) {
    parts = parts.flatMap(([p, q, k]) => {
      if (k || b <= p || a >= q) return [[p, q, k]];
      const u = Math.max(p, a), v = Math.min(q, b);
      return [[p, u, null], [u, v, kind], [v, q, null]].filter(([s, e]) => e - s > 0.5);
    });
  }
  return parts;
}
// The open stretch of floor f that holds x, if any.
const openAt = (key, f, x) => openOf(key, f).find(([a, b]) => x > a && x < b) || null;

// Open sky the season's snow and petals may fall through (hotel-art.js
// openSky), for the two hotels with open air beside the rooms.
export function openGap(key) {
  const h = HOTELS[key];
  const y1 = TOP + (GROUND - TOP - 210) * 0.5 - 6; // floor 3's floor line, on a four-floor hotel
  if (key === 'grain') return { x0: h.gaps[4][0][0], x1: h.gaps[4][0][1], y0: TOP, y1 };
  if (key === 'springs') return { x0: X0, x1: h.spans[3][0], y0: TOP, y1 };
  return null;
}

// A bird gliding: two soft arcs.
function bird(ctx, x, y, s, colour = '#6f7370') {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y);
  ctx.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// A generic painted shaft: a face, lines across it, a lit and a shadowed
// edge, and a landing plate at every floor.
function shaftBase(ctx, L, face, light, dark, plate, step = 34) {
  const x = SHAFT.x0, w = SHAFT.x1 - SHAFT.x0, h = GROUND - TOP;
  box(ctx, x, TOP, w, h, face);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(50,36,26,0.16)');
  g.addColorStop(0.3, 'rgba(50,36,26,0)');
  g.addColorStop(1, 'rgba(50,36,26,0.14)');
  box(ctx, x, TOP, w, h, g);
  for (let y = TOP + step; y < GROUND; y += step) box(ctx, x, y, w, 1, shade(face, -0.08));
  box(ctx, x, TOP, 3, h, light);
  box(ctx, x + w - 3, TOP, 3, h, dark);
  for (let f = 0; f <= L.floors; f++) {
    const fy = L.floorY[f];
    rr(ctx, x - 2, fy - 3, w + 4, 5, 1.5, plate);
    box(ctx, x - 2, fy - 3, w + 4, 1, shade(plate, 0.22));
  }
}

// The usual wall shape every house uses: an upper wall (or the bought
// wallpaper), a wainscot, a rail between them and a soft shade under the
// ceiling. upper and lower paint the two parts.
function wallShape(ctx, x0, x1, y0, y1, base, f, paper, upper, lower, rail) {
  const w = x1 - x0, h = y1 - y0;
  const wh = Math.min(f === 0 ? 50 : 34, Math.round(h * (f === 0 ? 0.24 : 0.3)));
  const wy = y1 - wh;
  box(ctx, x0, y0, w, h, base);
  if (paper) box(ctx, x0, y0, w, wy - y0, paper);
  else upper(x0, x1, y0, wy);
  lower(x0, x1, wy, y1);
  if (rail) {
    box(ctx, x0, wy - 3, w, 3, rail);
    box(ctx, x0, wy - 3, w, 1, shade(rail, 0.22));
  }
  ceilingShade(ctx, x0, w, y0);
}

// ============================================================ backdrops

export function backdrop(ctx, key) {
  if (key === 'riverboat') {
    // The far bank of the river: soft hills, a row of round trees, and the
    // water down to the boat's waterline and past it.
    const shore = 286;
    ctx.fillStyle = '#cbd5c2';
    ctx.beginPath();
    ctx.moveTo(0, shore - 26);
    ctx.quadraticCurveTo(90, shore - 70, 190, shore - 38);
    ctx.quadraticCurveTo(290, shore - 10, W, shore - 56);
    ctx.lineTo(W, shore + 2);
    ctx.lineTo(0, shore + 2);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 17; i++) {
      const x = i * 25 + rnd(i, 3) * 10, r = 9 + rnd(i, 4) * 7;
      disc(ctx, x, shore - r * 0.55, r, i % 2 ? '#a2b592' : '#adbf9b');
    }
    box(ctx, 0, shore - 4, W, 6, '#95aa86');
    const g = ctx.createLinearGradient(0, shore, 0, GROUND);
    g.addColorStop(0, '#b2cdca');
    g.addColorStop(1, '#7ea5a9');
    box(ctx, 0, shore + 2, W, H - BOTTOM_BAR - shore - 2, g);
    for (let i = 0, y = shore + 10; y < H - BOTTOM_BAR; i++, y += 16 + rnd(i, 7) * 12) box(ctx, rnd(i, 8) * W * 0.85, y, 18 + rnd(i, 9) * 36, 1.2, 'rgba(255,255,255,0.4)');
  } else if (key === 'grain') {
    // Wheat to the horizon under the big sky: a shelterbelt of trees, a far
    // farm, and bands of field down to the road.
    const hz = 262;
    for (let i = 0; i < 22; i++) disc(ctx, i * 19 + rnd(i, 5) * 8, hz - 3 - rnd(i, 6) * 3, 6 + rnd(i, 7) * 4, i % 3 ? '#a7b28e' : '#9aa784');
    // The far farm: a red barn, a white house, a round steel bin.
    box(ctx, 52, hz - 13, 15, 12, '#b9675c');
    poly(ctx, [[50, hz - 13], [59.5, hz - 20], [69, hz - 13]], '#9b5248');
    box(ctx, 72, hz - 10, 10, 9, '#efe9dc');
    poly(ctx, [[71, hz - 10], [77, hz - 15], [83, hz - 10]], '#8c7f74');
    rr(ctx, 86, hz - 15, 8, 14, 1, '#c9cdcf');
    poly(ctx, [[85, hz - 15], [90, hz - 20], [95, hz - 15]], '#b3b8bb');
    // The farm windmill's tower in the field (its wheel turns each frame).
    const m = MILL;
    poly(ctx, [[m.x - 1.6, m.y], [m.x + 1.6, m.y], [m.x + 9, m.y + 56], [m.x - 9, m.y + 56]], '#8f897d');
    for (let y = m.y + 14; y < m.y + 56; y += 14) line(ctx, [[m.x - 1.6 - (y - m.y) * 0.13, y], [m.x + 1.6 + (y - m.y) * 0.13, y]], '#7a7468', 1);
    line(ctx, [[m.x - 9, m.y + 56], [m.x + 4, m.y + 20]], '#7a7468', 0.8);
    line(ctx, [[m.x + 9, m.y + 56], [m.x - 4, m.y + 20]], '#7a7468', 0.8);
    const bands = ['#e9d18f', '#dfc277', '#e7cb85', '#d8b66a', '#e4c67f'];
    for (let i = 0, y = hz; y < H - BOTTOM_BAR; i++) {
      const hh = 8 + i * 5;
      box(ctx, 0, y, W, hh, bands[i % bands.length]);
      box(ctx, 0, y, W, 1, 'rgba(255,248,220,0.5)');
      y += hh;
    }
  } else if (key === 'springs') {
    // Up in the hills: a far blue ridge, forested hills nearer, the creek
    // valley below.
    ctx.fillStyle = '#ccd6d4';
    ctx.beginPath();
    ctx.moveTo(0, 168);
    ctx.lineTo(60, 128);
    ctx.lineTo(118, 160);
    ctx.lineTo(196, 116);
    ctx.lineTo(270, 156);
    ctx.lineTo(330, 124);
    ctx.lineTo(W, 150);
    ctx.lineTo(W, 300);
    ctx.lineTo(0, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#adbfa8';
    ctx.beginPath();
    ctx.moveTo(0, 196);
    ctx.quadraticCurveTo(100, 160, 210, 196);
    ctx.quadraticCurveTo(300, 222, W, 184);
    ctx.lineTo(W, 330);
    ctx.lineTo(0, 330);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 14; i++) {
      const x = i * 30 + rnd(i, 11) * 14, top = 188 + rnd(i, 12) * 24;
      conifer(ctx, x, top, top + 34, 9, '#90a68c');
    }
    ctx.fillStyle = '#98ae92';
    ctx.beginPath();
    ctx.moveTo(0, 246);
    ctx.quadraticCurveTo(120, 226, 240, 254);
    ctx.quadraticCurveTo(320, 270, W, 248);
    ctx.lineTo(W, H - BOTTOM_BAR);
    ctx.lineTo(0, H - BOTTOM_BAR);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      const x = i * 34 + rnd(i, 13) * 12, top = 236 + rnd(i, 14) * 22;
      conifer(ctx, x, top, top + 44, 11, '#7d9579');
    }
    box(ctx, 0, GROUND - 40, W, H - BOTTOM_BAR - GROUND + 40, '#9fb391');
  } else if (key === 'roundhouse') {
    // The rail yard: low prairie hills, the yard's water tower peeking over
    // the roof at the left, gravel down both sides.
    ctx.fillStyle = '#d3c9b2';
    ctx.beginPath();
    ctx.moveTo(0, TOP + 4);
    ctx.quadraticCurveTo(120, TOP - 22, 230, TOP - 2);
    ctx.quadraticCurveTo(320, TOP + 10, W, TOP - 12);
    ctx.lineTo(W, TOP + 60);
    ctx.lineTo(0, TOP + 60);
    ctx.closePath();
    ctx.fill();
    // The water tower.
    for (const lx of [8, 34]) box(ctx, lx, TOP - 24, 2.4, 40, '#7a6a5c');
    line(ctx, [[9, TOP - 20], [36, TOP + 8]], '#7a6a5c', 1);
    line(ctx, [[36, TOP - 20], [9, TOP + 8]], '#7a6a5c', 1);
    rr(ctx, 2, TOP - 56, 40, 32, 3, '#9b6e52');
    for (let x = 6; x < 40; x += 6) box(ctx, x, TOP - 54, 1, 28, '#86593f');
    poly(ctx, [[0, TOP - 55], [22, TOP - 70], [44, TOP - 55]], '#5d544c');
    box(ctx, 0, TOP + 40, W, H - BOTTOM_BAR - TOP - 40, '#beb19c');
    for (let i = 0; i < 40; i++) disc(ctx, rnd(i, 21) * W, TOP + 50 + rnd(i, 22) * (GROUND - TOP - 40), 1, '#a99c88');
  } else if (key === 'railway') {
    // The city behind the station: two rows of buildings, a few lit
    // windows, a far bridge over the river.
    const far = [[0, 176, 30], [28, 150, 24], [50, 190, 36], [84, 160, 22], [104, 132, 26], [128, 178, 40], [166, 146, 22], [186, 186, 34], [218, 122, 22], [238, 168, 30], [266, 140, 26], [290, 182, 36], [324, 154, 28], [350, 170, 40]];
    for (const [x, y, w] of far) box(ctx, x, y, w, H - BOTTOM_BAR - y, '#ccd0da');
    box(ctx, 216, 112, 2, 12, '#ccd0da');
    const near = [[0, 236, 40], [38, 214, 30], [66, 250, 44], [108, 222, 34], [140, 206, 28], [166, 242, 38], [202, 218, 30], [230, 252, 40], [268, 228, 32], [298, 210, 30], [326, 244, 40], [364, 226, 30]];
    for (const [x, y, w] of near) {
      box(ctx, x, y, w, H - BOTTOM_BAR - y, '#b7bcc9');
      for (let wy = y + 8; wy < 330; wy += 12) for (let wx = x + 5; wx < x + w - 4; wx += 8) if (rnd(wx, wy) > 0.72) box(ctx, wx, wy, 3, 4, '#f0dca6');
    }
  }
}

// ============================================================ moving parts

// Each frame, behind the still picture (seen where the sky is open): a few
// birds over the river, the prairie, the hills and the city. t is seconds,
// 0 with motion off.
export function sky(ctx, key, t = 0) {
  if (key === 'roundhouse') return;
  const n = key === 'railway' ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const x = ((t * (7 + i * 2) + i * 150 + 40) % (W + 60)) - 30;
    const y = (key === 'springs' ? 150 : 140) + i * 34 + Math.sin(t * 0.8 + i * 2) * 4;
    bird(ctx, x, y, key === 'railway' ? 3.4 : 4.4);
  }
}

// Each frame, over the still picture.
export function front(ctx, key, t = 0) {
  if (key === 'riverboat') {
    // The red stern wheel turning at the boat's far end, past the lift.
    const cx = X1 + 22, cy = GROUND - 20, r = 28, a0 = t * 0.9;
    clipRect(ctx, X1 + 1, TOP, W - X1, H - BOTTOM_BAR - TOP);
    ctx.strokeStyle = '#8f3a32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 10; k++) {
      const a = a0 + (k / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      line(ctx, [[cx, cy], [cx + c * r, cy + s * r]], '#b9483e', 1.4);
      ctx.save();
      ctx.translate(cx + c * (r - 3), cy + s * (r - 3));
      ctx.rotate(a);
      box(ctx, -5, -2.4, 10, 4.8, '#c95a4c');
      ctx.restore();
    }
    disc(ctx, cx, cy, 4, '#8f3a32');
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const u = t ? (t * 0.8 + i / 3) % 1 : i / 3;
      disc(ctx, X1 + 4 + u * 12, GROUND + 4 - Math.sin(u * Math.PI) * 6, 1.6 * (1 - u) + 0.4, 'rgba(255,255,255,0.75)');
    }
  } else if (key === 'grain') {
    // The farm windmill's wheel turning in the open sky beside the tower.
    const { x: cx, y: cy } = MILL, a0 = t * 1.4;
    for (let k = 0; k < 12; k++) {
      const a = a0 + (k / 12) * Math.PI * 2;
      line(ctx, [[cx + Math.cos(a) * 3, cy + Math.sin(a) * 3], [cx + Math.cos(a) * 13, cy + Math.sin(a) * 13]], '#8a8478', 2.2);
    }
    disc(ctx, cx, cy, 2.6, '#6f695e');
    poly(ctx, [[cx + 2, cy - 1.6], [cx + 18, cy - 4], [cx + 18, cy + 2.4], [cx + 2, cy + 1.6]], '#8a8478');
  } else if (key === 'springs') {
    // Steam off the terrace pools.
    for (const [px, py] of poolsOf()) {
      for (let i = 0; i < 3; i++) {
        const u = t ? (t * 0.25 + i / 3) % 1 : (i + 0.5) / 3;
        const x = px + Math.sin(u * 6 + i * 2) * 5 + (i - 1) * 8, y = py - 6 - u * 46;
        oval(ctx, x, y, 5 + u * 7, 3 + u * 4, `rgba(255,255,255,${(0.4 * Math.sin(u * Math.PI)).toFixed(3)})`);
      }
    }
  } else if (key === 'roundhouse') {
    // The yard signal on its mast past the lift: its lamp turns green and
    // red, and back.
    const on = t ? Math.floor(t / 4) % 2 : 0;
    const y = TOP + 40;
    disc(ctx, X1 + 9, y, 5, on ? 'rgba(232,90,72,0.35)' : 'rgba(110,210,150,0.35)');
    disc(ctx, X1 + 9, y, 2.4, on ? '#f07b66' : '#8fe3b0');
  }
}

// ============================================================ roofs

// The roofs' top edge, for the season styles (snow, blossom and leaves
// settle along it).
export function roofLine(key) {
  if (key === 'riverboat') return [[X0 - 6, TOP - 10], [200, TOP - 10], [200, TOP - 9], [276, TOP - 9], [276, TOP - 42], [320, TOP - 42], [320, TOP - 9], [332, TOP - 9], [332, TOP - 58], [366, TOP - 58], [366, TOP - 9], [X1 + 8, TOP - 9]];
  if (key === 'grain') return [[140, TOP - 5], [252, TOP - 26], [313, TOP - 15], [313, TOP - 47], [342, TOP - 62], [371, TOP - 47], [371, TOP - 6], [X1 + 6, TOP - 5]];
  if (key === 'springs') return [[162, TOP - 1], [178, TOP - 26], [366, TOP - 26], [X1 + 8, TOP - 1]];
  if (key === 'roundhouse') {
    const pts = [];
    for (let x = X0 - 8; x <= X1 + 8; x += 26) pts.push([x, barrelY(x) - 2]);
    return pts;
  }
  if (key === 'railway') return [[10, TOP], [36, TOP - 58], [120, TOP - 58], [146, TOP], [184, TOP], [210, TOP - 56], [354, TOP - 56], [X1 + 6, TOP]];
  return null;
}
// The roundhouse's barrel roof, eave to eave.
const barrelY = (x) => {
  const u = Math.max(0, Math.min(1, (x - (X0 - 8)) / (X1 - X0 + 16)));
  return TOP + 1 - 4 * 31 * u * (1 - u);
};

export function roof(ctx, key, C) {
  if (key === 'riverboat') return riverRoof(ctx, C);
  if (key === 'grain') return grainRoof(ctx, C);
  if (key === 'springs') return springsRoof(ctx, C);
  if (key === 'roundhouse') return roundRoof(ctx, C);
  if (key === 'railway') return railRoof(ctx, C);
}

function riverRoof(ctx, C) {
  // The awning over the top deck: striped canvas on a thin frame.
  const ax0 = X0 - 6, ax1 = 200;
  ctx.save();
  poly(ctx, [[ax0, TOP + 2], [ax0 + 5, TOP - 10], [ax1, TOP - 10], [ax1, TOP + 2]], '#fbf6ea');
  ctx.clip();
  for (let x = ax0; x < ax1; x += 16) box(ctx, x, TOP - 12, 8, 16, C.roof);
  ctx.restore();
  box(ctx, ax0 + 4, TOP - 11, ax1 - ax0 - 4, 1.6, shade(C.roof, -0.25));
  // The texas deck's roof over the cabins and the lift, gold along its edge.
  const rx0 = 194, rx1 = X1 + 8;
  box(ctx, rx0, TOP - 9, rx1 - rx0, 10, HULL);
  box(ctx, rx0, TOP - 9, rx1 - rx0, 2, GOLD);
  box(ctx, rx0, TOP - 1, rx1 - rx0, 2, shade(HULL, -0.12));
  // The pilot house: white, big windows all round, a red cap and a gold ball.
  const px = 278, pw = 40, py = TOP - 36;
  box(ctx, px, py, pw, 28, HULL);
  for (let i = 0; i < 3; i++) rr(ctx, px + 4 + i * 12, py + 5, 9, 12, 2, GLASS);
  for (let i = 0; i < 3; i++) box(ctx, px + 5 + i * 12, py + 6, 2, 10, 'rgba(255,255,255,0.6)');
  box(ctx, px, py + 20, pw, 1.4, GOLD);
  poly(ctx, [[px - 5, py + 1], [px + pw + 5, py + 1], [px + pw + 1, py - 6], [px - 1, py - 6]], C.roof);
  box(ctx, px - 5, py, pw + 10, 1.4, shade(C.roof, -0.25));
  disc(ctx, px + pw / 2, py - 9, 2.6, GOLD);
  // Two tall black stacks with feathered crowns, braced together.
  for (const sx of [338, 360]) {
    box(ctx, sx - 5, TOP - 56, 10, 48, STACK);
    box(ctx, sx - 5, TOP - 56, 2.4, 48, shade(STACK, 0.2));
    box(ctx, sx - 6, TOP - 30, 12, 3, GOLD);
    box(ctx, sx - 8, TOP - 58, 16, 3, STACK);
    for (let k = -3; k <= 3; k++) poly(ctx, [[sx + k * 2.4 - 1.5, TOP - 57], [sx + k * 2.4 + 1.5, TOP - 57], [sx + k * 3.2, TOP - 65 + Math.abs(k) * 1.3]], STACK);
  }
  line(ctx, [[338, TOP - 44], [360, TOP - 44]], STACK, 1.4);
}

function grainRoof(ctx, C) {
  // The tower's low gable in barn red, its boards lit along the top.
  const r = C.roof;
  ctx.save();
  poly(ctx, [[140, TOP + 2], [140, TOP - 5], [252, TOP - 26], [X1 + 6, TOP - 5], [X1 + 6, TOP + 2]], r);
  ctx.clip();
  for (let y = TOP - 26; y < TOP + 2; y += 5) box(ctx, 140, y, X1 - 134, 1, shade(r, -0.12));
  ctx.restore();
  line(ctx, [[140, TOP - 5], [252, TOP - 26], [X1 + 6, TOP - 5]], shade(r, 0.2), 2);
  // The head house on top, where the grain leg turns over: red boards, a
  // little window and a white painted rose under its own peak.
  const hx0 = 318, hx1 = 366, hy = TOP - 46, cx = (hx0 + hx1) / 2;
  box(ctx, hx0, hy, hx1 - hx0, TOP - 14 - hy, BARN);
  for (let x = hx0 + 6; x < hx1; x += 7) box(ctx, x, hy, 1, TOP - 14 - hy, shade(BARN, -0.12));
  box(ctx, hx0, hy, 2, TOP - 14 - hy, shade(BARN, 0.16));
  poly(ctx, [[hx0 - 5, hy + 1], [cx, hy - 16], [hx1 + 5, hy + 1]], shade(r, -0.08));
  box(ctx, hx0 - 5, hy, hx1 - hx0 + 10, 2, shade(r, -0.25));
  rr(ctx, cx - 5, hy + 5, 10, 10, 2, '#f3ead6');
  rr(ctx, cx - 3.5, hy + 6.5, 7, 7, 1.5, LIT);
  box(ctx, cx - 0.5, hy + 6.5, 1, 7, '#f3ead6');
  // The rose: five white petals and a stem.
  const ry = hy + 30;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    disc(ctx, cx + Math.cos(a) * 3.4, ry + Math.sin(a) * 3.4, 2.6, '#f6efe2');
  }
  disc(ctx, cx, ry, 2, '#e0cfa8');
  line(ctx, [[cx, ry + 5], [cx, ry + 12]], '#f6efe2', 1.4);
  oval(ctx, cx + 3, ry + 9, 2.6, 1.2, '#f6efe2', -0.5);
}

function springsRoof(ctx, C) {
  // A low cedar-shake roof with deep eaves over the top floor's rooms, and
  // a stone chimney at the end.
  const r = C.roof;
  const pts = [[162, TOP + 2], [178, TOP - 26], [366, TOP - 26], [X1 + 8, TOP + 2]];
  ctx.save();
  poly(ctx, pts, r);
  ctx.clip();
  for (let row = 0, y = TOP - 26; y < TOP + 2; y += 6, row++) {
    box(ctx, 160, y + 5, X1 - 150, 1, shade(r, -0.18));
    ctx.fillStyle = shade(r, -0.1);
    for (let x = 160 + (row % 2) * 5 + rnd(row, 31) * 4; x < X1 + 10; x += 9 + rnd(x, row) * 4) ctx.fillRect(x, y + 1, 1, 4);
  }
  ctx.restore();
  box(ctx, 176, TOP - 28, 192, 3, shade(r, -0.25));
  box(ctx, 160, TOP, X1 - 152, 3, shade(r, -0.28));
  stones(ctx, 336, TOP - 48, 16, 24, 7, ROCK, '#8f887c', 6);
  box(ctx, 333, TOP - 51, 22, 4, '#8f887c');
}

function roundRoof(ctx, C) {
  // A low barrel roof of standing-seam iron over the whole building, a
  // clerestory of little windows along its crown and two smoke jacks.
  const r = C.roof;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(X0 - 8, TOP + 2);
  for (let x = X0 - 8; x <= X1 + 8; x += 4) ctx.lineTo(x, barrelY(x));
  ctx.lineTo(X1 + 8, TOP + 2);
  ctx.closePath();
  ctx.fillStyle = r;
  ctx.fill();
  ctx.clip();
  for (let x = X0; x < X1 + 8; x += 12) box(ctx, x, TOP - 40, 1.2, 44, shade(r, -0.14));
  const g = ctx.createLinearGradient(0, TOP - 32, 0, TOP + 2);
  g.addColorStop(0, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0.08)');
  box(ctx, X0 - 8, TOP - 34, X1 - X0 + 16, 36, g);
  ctx.restore();
  box(ctx, X0 - 8, TOP - 1, X1 - X0 + 16, 3, shade(r, -0.28));
  // The clerestory.
  const cx0 = 128, cx1 = 262, cy = TOP - 44;
  box(ctx, cx0, cy, cx1 - cx0, 14, '#d8c7ad');
  for (let x = cx0 + 4; x < cx1 - 6; x += 11) rr(ctx, x, cy + 3, 7, 8, 1.5, LIT);
  box(ctx, cx0 - 4, cy - 4, cx1 - cx0 + 8, 4, shade(r, -0.22));
  // The smoke jacks.
  for (const sx of [84, 306]) {
    const y = barrelY(sx);
    box(ctx, sx - 5, TOP - 48, 10, y - (TOP - 48) + 2, '#4a4643');
    box(ctx, sx - 7, TOP - 51, 14, 4, '#3a3734');
    box(ctx, sx - 5, TOP - 48, 2, y - (TOP - 48), '#5f5a56');
  }
}

function railRoof(ctx, C) {
  // A steep copper roof over each tower, gone green, with standing seams, a
  // dormer and a finial; the glass skybridge between them.
  const r = C.roof;
  const roofOf = (x0, x1, h, dormers) => {
    ctx.save();
    poly(ctx, [[x0, TOP + 2], [x0 + 26, TOP - h], [x1 - 26, TOP - h], [x1, TOP + 2]], r);
    ctx.clip();
    for (let x = x0; x < x1; x += 7) box(ctx, x, TOP - h, 1, h + 2, shade(r, -0.1));
    box(ctx, x0, TOP - h, x1 - x0, 2, shade(r, 0.18));
    ctx.restore();
    box(ctx, x0 - 2, TOP - 2, x1 - x0 + 4, 4, STONE);
    box(ctx, x0 - 2, TOP + 1, x1 - x0 + 4, 1, shade(STONE, -0.15));
    for (const dx of dormers) {
      box(ctx, dx - 8, TOP - 30, 16, 20, STONE);
      poly(ctx, [[dx - 10, TOP - 29], [dx, TOP - 40], [dx + 10, TOP - 29]], shade(r, -0.1));
      rr(ctx, dx - 4.5, TOP - 26, 9, 13, 4.5, LIT);
      box(ctx, dx - 0.5, TOP - 26, 1, 13, STONE);
    }
  };
  roofOf(10, 146, 58, [78]);
  roofOf(184, X1 + 6, 56, [236, 300]);
  // The flagpole on the left tower (the pennant is the renderer's) and
  // finials on the right.
  box(ctx, 77, TOP - 86, 1.6, 30, '#4f4a44');
  disc(ctx, 77.8, TOP - 87, 1.8, GOLD);
  for (const fx of [216, 348]) {
    box(ctx, fx - 0.8, TOP - 68, 1.6, 12, IRON);
    disc(ctx, fx, TOP - 69, 2, GOLD);
  }
  // The skybridge's glass roof.
  box(ctx, 146, TOP - 6, 38, 7, 'rgba(188,214,220,0.8)');
  box(ctx, 146, TOP - 7, 38, 1.6, IRON);
  for (let x = 150; x < 184; x += 8) box(ctx, x, TOP - 6, 1, 7, IRON);
}

// ============================================================ walls

export function wall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L) {
  for (const [a, b, kind] of piecesOf(x0, x1, openOf(key, f))) {
    if (kind === 'hut') hutWall(ctx, a, b, y0, y1);
    else if (!kind) WALLS[key](ctx, a, b, y0, y1, base, f, paper, L);
    // Decks, sky and the glass skybridge are opened up by slabs().
  }
}

const WALLS = {
  riverboat(ctx, x0, x1, y0, y1, base, f, paper) {
    // White tongue-and-groove cabin walls, a mahogany wainscot with raised
    // panels, a gold rail and a gold pinstripe under the ceiling.
    wallShape(ctx, x0, x1, y0, y1, base, f, paper,
      (a, b, ya, yb) => {
        const face = mix(base, HULL, 0.55);
        box(ctx, a, ya, b - a, yb - ya, face);
        for (let x = a + 4; x < b; x += 8) box(ctx, x, ya, 1, yb - ya, shade(face, -0.05));
        box(ctx, a, ya + 6, b - a, 1, GOLD);
      },
      (a, b, ya, yb) => {
        const wood = mix(base, MAHOGANY, 0.72);
        box(ctx, a, ya, b - a, yb - ya, wood);
        for (let x = a + 5; x + 24 <= b - 3; x += 30) {
          rr(ctx, x, ya + 5, 24, yb - ya - 10, 2, shade(wood, 0.08));
          box(ctx, x, ya + 5, 24, 1, shade(wood, 0.22));
        }
      }, GOLD);
  },
  grain(ctx, x0, x1, y0, y1, base, f, paper) {
    // The annex: whitewashed board and batten over a beadboard wainscot. The
    // tower (floors 3 and up): bare fir planks laid flat, the way the bins
    // were cribbed, with a sage wainscot.
    const tower = f >= 3;
    wallShape(ctx, x0, x1, y0, y1, base, f, paper,
      (a, b, ya, yb) => {
        if (tower) {
          const face = mix(base, FIR, 0.5);
          box(ctx, a, ya, b - a, yb - ya, face);
          for (let y = ya + 4, i = 0; y < yb; y += 5, i++) {
            box(ctx, a, y, b - a, 1, shade(face, -0.07));
            if (i % 3 === 0) box(ctx, a + rnd(i, y) * (b - a - 30), y + 2, 14 + rnd(y, i) * 16, 0.8, shade(face, -0.05));
          }
        } else {
          const face = mix(base, '#f3ecdd', 0.5);
          box(ctx, a, ya, b - a, yb - ya, face);
          for (let x = a + 10; x < b; x += 14) {
            box(ctx, x, ya, 2.4, yb - ya, shade(face, 0.05));
            box(ctx, x + 2.4, ya, 0.8, yb - ya, shade(face, -0.08));
          }
        }
      },
      (a, b, ya, yb) => {
        const bead = mix(base, tower ? '#9aa889' : '#b7a383', 0.6);
        box(ctx, a, ya, b - a, yb - ya, bead);
        for (let x = a + 3; x < b; x += 5) box(ctx, x, ya + 3, 0.8, yb - ya - 3, shade(bead, -0.1));
      }, tower ? '#8a6a4a' : '#9b7b58');
  },
  springs(ctx, x0, x1, y0, y1, base, f, paper) {
    // Honey cedar boards above, a wainscot of river stones below.
    wallShape(ctx, x0, x1, y0, y1, base, f, paper,
      (a, b, ya, yb) => {
        const face = mix(base, CEDAR, 0.3);
        box(ctx, a, ya, b - a, yb - ya, face);
        for (let y = ya + 9, i = 0; y < yb; y += 9, i++) {
          box(ctx, a, y, b - a, 1, shade(face, -0.08));
          ctx.fillStyle = shade(face, -0.04);
          for (let k = 0; k < Math.round((b - a) / 50); k++) ctx.fillRect(a + rnd(i * 5 + k, ya) * (b - a), y + 3 + rnd(k, i) * 3, 10 + rnd(k, y) * 12, 0.8);
        }
      },
      (a, b, ya, yb) => stones(ctx, a, ya, b - a, yb - ya, f * 7 + Math.round(a), ROCK, '#8f887c', f === 0 ? 12 : 9),
      CEDAR_DARK);
  },
  roundhouse(ctx, x0, x1, y0, y1, base, f, paper, L) {
    // Old brick: whitewashed above, bare below, an iron girder along the
    // ceiling. On a guest floor each room is an old train car parked on
    // its track (the doorway is the car's door), and the signal box at the
    // top floor's end has a window on the yard.
    wallShape(ctx, x0, x1, y0, y1, base, f, paper,
      (a, b, ya, yb) => brickWall(ctx, a, b, ya, yb, mix(base, '#efe6d8', 0.4), shade(base, 0.06), f),
      (a, b, ya, yb) => brickWall(ctx, a, b, ya, yb, mix(base, BRICK, 0.75), mix(base, '#c9b6a2', 0.6), f + 9),
      '#6f6a64');
    box(ctx, x0, y0, x1 - x0, 7, IRON);
    box(ctx, x0, y0 + 1, x1 - x0, 1, shade(IRON, 0.25));
    for (let x = x0 + 6; x < x1; x += 10) disc(ctx, x, y0 + 4.6, 0.9, shade(IRON, 0.3));
    if (!f || !L) return;
    const box3 = HOTELS.roundhouse.upstairs?.timetable;
    if (box3 && f === box3.f && x1 > box3.x0) {
      // The signal box: green boards and a window with a semaphore beyond.
      const sx = Math.max(x0, box3.x0 - 2);
      box(ctx, sx, y0 + 7, x1 - sx, y1 - y0 - 7, '#6f8a6a');
      for (let x = sx + 5; x < x1; x += 6) box(ctx, x, y0 + 7, 1, y1 - y0 - 7, '#5f7a5b');
      rr(ctx, sx + 6, y0 + 16, x1 - sx - 12, 22, 3, '#e9dcc4');
      rr(ctx, sx + 8, y0 + 18, x1 - sx - 16, 18, 2, '#c6d8d8');
      box(ctx, sx + (x1 - sx) / 2 + 6, y0 + 20, 1.4, 16, IRON);
      box(ctx, sx + (x1 - sx) / 2 + 2, y0 + 22, 10, 2.6, '#c8473c');
    }
    L.rooms.filter((lr) => lr.f === f && lr.cell.x0 >= x0 - 1 && lr.cell.x1 <= x1 + 1).forEach((lr, i) => trainCar(ctx, lr, CARS[(i + f) % CARS.length]));
  },
  railway(ctx, x0, x1, y0, y1, base, f, paper) {
    // Grand hotel rooms: cream walls with moulded panels, walnut wainscot,
    // a gilt picture rail and a crown moulding.
    wallShape(ctx, x0, x1, y0, y1, base, f, paper,
      (a, b, ya, yb) => {
        const face = mix(base, '#f3ead8', 0.4);
        box(ctx, a, ya, b - a, yb - ya, face);
        for (let x = a + 8; x + 30 <= b - 4; x += 40) {
          ctx.strokeStyle = shade(face, -0.08);
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, ya + 14.5, 30, yb - ya - 24);
        }
      },
      (a, b, ya, yb) => {
        const wood = mix(base, WALNUT, 0.75);
        box(ctx, a, ya, b - a, yb - ya, wood);
        for (let x = a + 4; x + 18 <= b - 2; x += 22) {
          rr(ctx, x, ya + 5, 18, yb - ya - 10, 1.5, shade(wood, 0.07));
          box(ctx, x, ya + 5, 18, 1, shade(wood, 0.2));
        }
      }, GOLD);
    box(ctx, x0, y0, x1 - x0, 5, '#f6efe0');
    box(ctx, x0, y0 + 5, x1 - x0, 1.2, shade(STONE, -0.18));
  },
};

// Courses of brick inside [x0, x1] x [y0, y1].
function brickWall(ctx, x0, x1, y0, y1, colour, mortar, seed) {
  box(ctx, x0, y0, x1 - x0, y1 - y0, mortar);
  ctx.fillStyle = colour;
  for (let y = y0 + 1, row = 0; y < y1; y += 6, row++) {
    for (let x = x0 - (row % 2) * 8; x < x1; x += 16) {
      const a = Math.max(x0, x + 0.6), b = Math.min(x1, x + 15.4);
      if (b > a) ctx.fillRect(a, y, b - a, Math.min(5, y1 - y));
    }
  }
  ctx.fillStyle = shade(colour, -0.07);
  for (let i = 0; i < (x1 - x0) * (y1 - y0) / 700; i++) {
    const row = Math.floor(rnd(i, seed) * ((y1 - y0) / 6));
    const x = x0 + Math.floor(rnd(seed, i) * ((x1 - x0) / 16)) * 16 - (row % 2) * 8 + 0.6;
    if (x >= x0 && x + 15 <= x1) ctx.fillRect(x, y0 + 1 + row * 6, 14.8, 5);
  }
}

// An old passenger car behind a room's doorway: a rounded roof, a band of
// windows either side of the door, gold lining, wheels on the track.
function trainCar(ctx, lr, colour) {
  const { cell, door } = lr;
  const x0 = cell.x0 + 4, x1 = cell.x1 - 4, yb = door.y1 - 7, yt = door.y0 - 1; // under the room number
  if (x1 - x0 < 40) return;
  rr(ctx, x0 + 1.5, yt + 2, x1 - x0, yb - yt, 6, 'rgba(50,30,20,0.18)');
  rr(ctx, x0 - 2, yt - 5, x1 - x0 + 4, 8, 3, '#5a5048');
  box(ctx, x0, yt, x1 - x0, yb - yt, colour);
  box(ctx, x0, yt + 2, x1 - x0, 1.2, GOLD);
  box(ctx, x0, yb - 6, x1 - x0, 1.2, GOLD);
  box(ctx, x0, yt, 2, yb - yt, shade(colour, 0.16));
  for (let x = x0 + 6; x + 8 <= x1 - 4; x += 12) {
    if (x + 8 > door.x0 - 6 && x < door.x1 + 6) continue;
    rr(ctx, x, yt + 8, 8, 13, 2.5, LIT);
    box(ctx, x, yt + 14, 8, 1, shade(LIT, -0.2));
  }
  for (const wx of [x0 + 12, x0 + 24, x1 - 24, x1 - 12]) {
    disc(ctx, wx, yb + 2, 4.4, '#2f2c2b');
    disc(ctx, wx, yb + 2, 1.6, '#7a746c');
  }
  box(ctx, x0 + 6, yb - 1, 24, 3, '#3a3634');
  box(ctx, x1 - 30, yb - 1, 24, 3, '#3a3634');
}

// The bathhouse hut on the springs' floor-2 terrace: dark cedar boards seen
// from outside, a round window at the top.
function hutWall(ctx, x0, x1, y0, y1) {
  box(ctx, x0, y0, x1 - x0, y1 - y0, CEDAR_DARK);
  for (let x = x0 + 5; x < x1; x += 6) box(ctx, x, y0, 1, y1 - y0, shade(CEDAR_DARK, -0.12));
  box(ctx, x0, y0, 2, y1 - y0, shade(CEDAR_DARK, 0.16));
  box(ctx, x1 - 3, y0, 3, y1 - y0, CEDAR);
  disc(ctx, (x0 + x1) / 2, y0 + 12, 6, CEDAR);
  disc(ctx, (x0 + x1) / 2, y0 + 12, 4.4, LIT);
}

// ============================================================ lift shaft

export function shaft(ctx, key, C, L) {
  const x = SHAFT.x0, w = SHAFT.x1 - SHAFT.x0;
  if (key === 'riverboat') {
    // White boards, gold trim, a brass gate at each landing.
    shaftBase(ctx, L, '#efe7d6', '#fbf7ee', '#d8ccb6', GOLD, 9);
    for (let f = 0; f <= L.floors; f++) {
      const fy = L.floorY[f];
      for (let gx = x + 8; gx < x + w - 6; gx += 6) box(ctx, gx, fy - 30, 1, 27, 'rgba(178,140,60,0.5)');
      box(ctx, x + 6, fy - 31, w - 12, 1.6, GOLD);
    }
  } else if (key === 'grain') {
    // The tower's planks laid flat, and a cross brace at every floor.
    shaftBase(ctx, L, mix('#e2c79c', FIR, 0.5), '#ecd6b0', '#a98457', '#8a6a4a', 5);
    for (let f = 1; f <= L.floors; f++) {
      const y0 = L.floorTop[f - 1] + 4, y1 = L.floorY[f - 1] - 4;
      line(ctx, [[x + 6, y1], [x + w - 6, y0 + 20]], 'rgba(120,88,56,0.35)', 3);
    }
  } else if (key === 'springs') {
    // Upright cedar boards, and stones round the lobby's landing.
    shaftBase(ctx, L, mix('#d9b48a', CEDAR, 0.4), '#e8c9a2', CEDAR_DARK, CEDAR_DARK, 400);
    for (let gx = x + 7; gx < x + w; gx += 7) box(ctx, gx, TOP, 1, GROUND - TOP, 'rgba(120,80,50,0.18)');
  } else if (key === 'roundhouse') {
    // An iron lattice tower with a cross in every bay.
    shaftBase(ctx, L, '#c9c0b2', '#ddd4c6', '#9a9184', IRON, 400);
    for (let y = TOP; y < GROUND - 10; y += 44) {
      line(ctx, [[x + 4, y], [x + w - 4, y + 44]], 'rgba(75,80,86,0.55)', 1.6);
      line(ctx, [[x + w - 4, y], [x + 4, y + 44]], 'rgba(75,80,86,0.55)', 1.6);
      box(ctx, x, y, w, 2, 'rgba(75,80,86,0.6)');
    }
    box(ctx, x, TOP, 4, GROUND - TOP, IRON);
    box(ctx, x + w - 4, TOP, 4, GROUND - TOP, IRON);
  } else if (key === 'railway') {
    // A brass and black iron cage, a diamond lattice in every bay.
    shaftBase(ctx, L, '#3f3a3a', '#5a5352', '#2c2828', GOLD, 400);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, TOP, w - 8, GROUND - TOP);
    ctx.clip();
    ctx.strokeStyle = 'rgba(210,173,90,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = -20; k < 30; k++) {
      ctx.moveTo(x + k * 12, TOP);
      ctx.lineTo(x + k * 12 + 700, TOP + 700);
      ctx.moveTo(x + k * 12, TOP);
      ctx.lineTo(x + k * 12 - 700, TOP + 700);
    }
    ctx.stroke();
    ctx.restore();
    box(ctx, x, TOP, 3, GROUND - TOP, GOLD);
    box(ctx, x + w - 3, TOP, 3, GROUND - TOP, shade(GOLD, -0.25));
  }
}

// ============================================================ floors

export function slabs(ctx, key, C, L) {
  // Open up the decks, the sky and the skybridge: clear what the renderer
  // painted across them and paint the backdrop back in. A floor's own slab
  // stays as a deck or a terrace unless the floor below is open sky too.
  for (let f = 1; f <= L.floors; f++) {
    for (const [a, b, kind] of openOf(key, f)) {
      if (kind === 'hut') continue;
      // Whole pixels, so neighbouring openings meet without a seam.
      const y0 = Math.round(f === L.floors ? TOP + (kind === 'deck' ? 2 : 0) : L.floorTop[f] + 7);
      for (const [p, q, below] of piecesOf(a, b, openOf(key, f - 1))) {
        const y1 = Math.round(kind === 'sky' && below === 'sky' ? L.floorY[f] + 7 : L.floorY[f] - 2);
        ctx.clearRect(p, y0, q - p, y1 - y0);
        clipRect(ctx, p, y0, q - p, y1 - y0);
        backdrop(ctx, key);
        ctx.restore();
      }
    }
  }
  EXTRAS[key]?.(ctx, C, L);
}

const EXTRAS = {
  riverboat(ctx, C, L) {
    // Each promenade deck: slender white posts with gingerbread brackets, a
    // lace valance (the awning's red scallops on top), a white railing with
    // balusters, a life ring, and a corner post where the cabins begin.
    for (let f = 1; f <= L.floors; f++) {
      for (const [a, b] of openOf('riverboat', f)) {
        const top = f === L.floors ? TOP + 2 : L.floorTop[f] + 7, fy = L.floorY[f] - 2;
        const posts = [];
        for (let x = a + 3; x < b - 10; x += 42) posts.push(x);
        posts.push(b - 4);
        for (const px of posts) {
          box(ctx, px - 1.6, top, 3.2, fy - top, HULL);
          box(ctx, px - 1.6, top, 1, fy - top, '#ffffff');
          for (const s of [-1, 1]) {
            ctx.strokeStyle = HULL;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(px, top + 12);
            ctx.quadraticCurveTo(px + s * 2, top + 2, px + s * 12, top + 1);
            ctx.stroke();
          }
        }
        if (f === L.floors) {
          for (let x = a - 4; x < b; x += 10) {
            ctx.fillStyle = Math.round((x - a) / 10) % 2 ? C.roof : '#fbf6ea';
            ctx.beginPath();
            ctx.arc(x + 5, top, 5, 0, Math.PI);
            ctx.fill();
          }
        } else {
          ctx.strokeStyle = HULL;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let x = a; x < b - 6; x += 8) {
            ctx.moveTo(x, top);
            ctx.arc(x + 4, top, 4, Math.PI, 0, true);
          }
          ctx.stroke();
        }
        const ry = fy - 24;
        box(ctx, a, ry, b - a, 3, HULL);
        box(ctx, a, ry, b - a, 1, '#ffffff');
        box(ctx, a, fy - 6, b - a, 2, HULL);
        for (let x = a + 4; x < b - 2; x += 5) box(ctx, x, ry + 3, 1.6, fy - 6 - ry - 3, 'rgba(248,243,231,0.92)');
        box(ctx, b - 3, top - 2, 5, fy - top + 2, HULL);
        box(ctx, b + 2, top - 2, 1, fy - top + 2, shade(HULL, -0.18));
        if (f < L.floors) {
          // A life ring hung on the rail.
          const lx = a + 22, ly = ry + 10;
          ctx.strokeStyle = '#d9584a';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.arc(lx, ly, 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fbf6ea';
          ctx.beginPath();
          for (let k = 0; k < 4; k++) ctx.arc(lx, ly, 6, (k / 2) * Math.PI, (k / 2) * Math.PI + 0.5);
          ctx.stroke();
        }
      }
    }
    // Gold scrollwork under each full cabin deck's edge, along the front.
    for (let f = 1; f < L.floors; f++) {
      const y = L.floorY[f] + 7;
      for (let x = X0 + 10; x < SHAFT.x0 - 8; x += 24) {
        if (openAt('riverboat', f, x) && openAt('riverboat', f + 1, x)) continue;
        ctx.strokeStyle = 'rgba(210,173,90,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + 6, y, 5, 0, Math.PI);
        ctx.stroke();
      }
    }
  },
  grain(ctx, C, L) {
    const g = HOTELS.grain.gaps?.[3]?.[0];
    if (!g) return;
    const [a, b] = g, ry = L.floorY[3];
    // The annex's tin roof, sloping up to the tower, ribbed.
    ctx.save();
    poly(ctx, [[a - 8, ry + 6], [a - 8, ry - 4], [b, ry - 20], [b, ry + 6]], TIN);
    ctx.clip();
    for (let x = a - 8; x < b; x += 6) box(ctx, x, ry - 22, 2, 30, shade(TIN, 0.12));
    for (let x = a - 5; x < b; x += 6) box(ctx, x, ry - 22, 1, 30, shade(TIN, -0.1));
    ctx.restore();
    line(ctx, [[a - 8, ry - 4], [b, ry - 20]], shade(TIN, 0.25), 1.6);
    box(ctx, a - 8, ry + 4, b - a + 8, 3, shade(TIN, -0.25));
    // The tower's outside face, red boards from the roof down to the annex.
    box(ctx, b - 6, TOP - 2, 7, ry - TOP - 18, BARN);
    box(ctx, b - 6, TOP - 2, 1.6, ry - TOP - 18, shade(BARN, 0.18));
    for (let y = TOP + 6; y < ry - 22; y += 8) box(ctx, b - 6, y, 7, 1, shade(BARN, -0.15));
    // A ladder up the tower's face, for the grain men.
    for (const lx of [b - 14, b - 9]) box(ctx, lx, TOP + 30, 1.4, ry - TOP - 52, '#7a6450');
    for (let y = TOP + 36; y < ry - 24; y += 7) box(ctx, b - 14, y, 6.4, 1.2, '#7a6450');
    // Hay bales on the annex roof's low end.
    for (const [hx, hy] of [[a + 10, ry - 10], [a + 26, ry - 12]]) {
      rr(ctx, hx, hy - 8, 14, 9, 2, '#d9bb6a');
      box(ctx, hx + 4, hy - 8, 1, 9, '#bfa052');
      box(ctx, hx + 9, hy - 8, 1, 9, '#bfa052');
    }
  },
  springs(ctx, C, L) {
    const h = HOTELS.springs;
    // The bathhouse hut's gable roof, poking up from its terrace, with a
    // little stone chimney.
    const hut = openOf('springs', 2)[0];
    if (hut) {
      const [a, b] = hut, y = L.floorTop[2];
      ctx.save();
      poly(ctx, [[a - 6, y + 3], [(a + b) / 2, y - 22], [b + 4, y + 3]], C.roof);
      ctx.clip();
      for (let yy = y - 22; yy < y + 3; yy += 5) box(ctx, a - 6, yy, b - a + 10, 1, shade(C.roof, -0.16));
      ctx.restore();
      stones(ctx, b - 16, y - 22, 8, 14, 3, ROCK, '#8f887c', 5);
    }
    // Each terrace on a room's roof: a stone edge, a log railing and a
    // steaming pool; the stone face where each floor steps back.
    for (const f of [3, 4]) {
      const sp = h.spans?.[f];
      if (!sp) continue;
      const y = L.floorY[f], top = f === L.floors ? TOP : L.floorTop[f] + 7;
      for (const [p, q, below] of piecesOf(X0, sp[0], openOf('springs', f - 1))) {
        if (below) continue;
        box(ctx, p, y - 2, q - p, 9, '#9d9688');
        box(ctx, p, y - 2, q - p, 2, '#bab3a6');
      }
      stones(ctx, sp[0] - 6, top, 7, y - top, f * 3, ROCK, '#8f887c', 8);
    }
    for (const [px, py, rx] of poolsOf()) {
      // A rock-rimmed pool sunk into the terrace, a boulder or two round it.
      oval(ctx, px, py - 2, rx + 5, 6, '#9d9688');
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k / 8) * Math.PI;
        disc(ctx, px + Math.cos(a) * (rx + 3), py - 2 + Math.sin(a) * 5, 2.6 + rnd(k, px) * 1.2, ROCK[k % 4]);
      }
      oval(ctx, px, py - 2, rx, 4, POOL);
      oval(ctx, px, py - 3.4, rx * 0.8, 1.6, shade(POOL, 0.12));
      oval(ctx, px - rx * 0.35, py - 3, rx * 0.3, 0.7, 'rgba(255,255,255,0.7)');
      disc(ctx, px + rx + 6, py - 6, 5, ROCK[1]);
      disc(ctx, px + rx + 9, py - 3, 3.6, ROCK[2]);
    }
  },
  roundhouse(ctx, C, L) {
    // Each floor's track: dark ties and two steel rails along the floor,
    // where the runner would be.
    for (let f = 1; f <= L.floors; f++) {
      const y = L.floorY[f] - 5;
      box(ctx, X0, y - 1, SHAFT.x0 - X0, 4, shade(C.slab, -0.1));
      for (let x = X0 + 3; x < SHAFT.x0; x += 7) box(ctx, x, y - 1, 4, 4, '#5a4636');
      box(ctx, X0, y, SHAFT.x0 - X0, 1.4, '#9aa0a6');
      box(ctx, X0, y + 2, SHAFT.x0 - X0, 1, '#7d838a');
    }
  },
  railway(ctx, C, L) {
    const h = HOTELS.railway;
    const g = openOf('railway', 4)[0];
    const gap = openOf('railway', 3)[0];
    if (g) {
      // The glass skybridge: a soft tint over the city, iron mullions and a
      // transom bar.
      const [a, b] = g, y0 = TOP, y1 = L.floorY[4] - 2;
      box(ctx, a, y0, b - a, y1 - y0, 'rgba(206,230,236,0.38)');
      for (let x = a; x <= b; x += (b - a) / 4) box(ctx, x - 0.8, y0, 1.6, y1 - y0, IRON);
      box(ctx, a, y0 + 26, b - a, 1.6, IRON);
      box(ctx, a, y1 - 22, b - a, 1.4, IRON);
      for (let k = 0; k < 3; k++) line(ctx, [[a + 6 + k * 14, y0 + 40], [a + 14 + k * 14, y0 + 30]], 'rgba(255,255,255,0.55)', 1.4);
    }
    if (gap) {
      // Under the skybridge, an iron arch; on the concourse roof, a stone
      // balustrade.
      const [a, b] = gap, by = L.floorY[4] + 7, fy = L.floorY[3] - 2;
      ctx.strokeStyle = IRON;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a, by + 14);
      ctx.quadraticCurveTo((a + b) / 2, by - 6, b, by + 14);
      ctx.stroke();
      for (let x = a + 8; x < b - 4; x += 8) box(ctx, x, by, 1, Math.max(1, 12 - Math.abs(x - (a + b) / 2) / 3), IRON);
      box(ctx, a, fy - 22, b - a, 4, STONE);
      box(ctx, a, fy - 4, b - a, 3, shade(STONE, -0.1));
      for (let x = a + 3; x < b - 2; x += 6) rr(ctx, x, fy - 18, 3.4, 14, 1.6, shade(STONE, -0.04));
    }
    // The ladder between the left tower's top two floors, through a hatch:
    // iron rails like the skybridge's, brass rungs.
    const lk = L.links?.find((k) => k.kind === 'ladder');
    if (lk) {
      const lx = lk.x, ya = L.floorY[lk.f1], yb = L.floorY[lk.f0];
      box(ctx, lx - 8, ya - 2, 16, 9, '#3a2c24');
      for (let y = ya + 6; y < yb - 4; y += 10) {
        rr(ctx, lx - 5, y, 10, 2.4, 1.2, GOLD);
        box(ctx, lx - 5, y + 1.6, 10, 0.8, shade(GOLD, -0.2));
      }
      for (const dx of [-5.5, 5.5]) {
        rr(ctx, lx + dx - 1.3, ya - 8, 2.6, yb - ya + 8, 1.2, IRON);
        box(ctx, lx + dx - 1.3, ya - 7, 0.8, yb - ya + 6, shade(IRON, 0.25));
      }
    }
    // Stone quoins up the towers' inner corners.
    const sp = h.spans?.[3];
    if (Array.isArray(sp?.[0])) {
      for (const qx of [sp[0][1] - 5, sp[1][0]]) {
        for (let y = TOP, i = 0; y < L.floorY[3]; y += 10, i++) box(ctx, qx - (i % 2 ? 1 : 0), y, i % 2 ? 6 : 5, 9, i % 2 ? STONE : shade(STONE, -0.08));
      }
    }
  },
};

// The Prairie Rose's windmill, out in the field beside the tower.
const MILL = { x: 52, y: 226 };

// The springs' terrace pools: [x, y, radius] on each terrace a room's roof
// makes.
function poolsOf() {
  const h = HOTELS.springs, out = [];
  const y = (f) => TOP + ((GROUND - TOP - 210) * (4 - f)) / 4; // floor f's floor line, four floors
  const s3 = h.spans?.[3]?.[0], s2 = h.spans?.[2]?.[0], s4 = h.spans?.[4]?.[0];
  if (s3 && s4) out.push([(s3 + s4) / 2 - 8, y(4) + (GROUND - TOP - 210) / 4, (s4 - s3) / 2 - 16]);
  if (s2 && s3) out.push([(s2 + s3) / 2 - 6, y(3) + (GROUND - TOP - 210) / 4, (s3 - s2) / 2 - 12]);
  return out.filter(([, , r]) => r > 6);
}

// Under the lobby, when no floor style has been bought.
export function floor(ctx, key, C, y0, y1) {
  const w = X1 - X0, h = y1 - y0;
  if (key === 'riverboat') {
    // The main deck's planks, then the hull: a gold rub rail, white strakes
    // and the red boot-top at the waterline.
    box(ctx, X0, y0, w, h, '#b88d62');
    for (let x = X0; x < X1; x += 30) box(ctx, x, y0, 1, 7, '#9b734d');
    box(ctx, X0 - 6, y0 + 7, w + 12, 2, GOLD);
    box(ctx, X0 - 6, y0 + 9, w + 12, h - 9, HULL);
    box(ctx, X0 - 6, y0 + 14, w + 12, 1, '#e3dccd');
    box(ctx, X0 - 6, y1 - 4, w + 12, 4, '#b9483e');
  } else if (key === 'grain') {
    // Wide pine boards, worn pale down the middle.
    box(ctx, X0, y0, w, h, '#b88a5a');
    for (let y = y0 + 6; y < y1; y += 6) box(ctx, X0, y, w, 1, '#9a6f45');
    for (let x = X0 + 20; x < X1; x += 52) box(ctx, x, y0, 1, h, '#9a6f45');
    box(ctx, X0, y0, w, 1.6, 'rgba(255,240,210,0.25)');
  } else if (key === 'springs') {
    // Slate tiles.
    box(ctx, X0, y0, w, h, '#7d8584');
    for (let x = X0; x < X1; x += 20) box(ctx, x, y0, 1, h, '#6a7271');
    for (let y = y0 + 9; y < y1; y += 9) box(ctx, X0, y, w, 1, '#6a7271');
    box(ctx, X0, y0, w, 1.6, 'rgba(255,255,255,0.18)');
  } else if (key === 'roundhouse') {
    // Brick pavers with a pair of rails set in them.
    box(ctx, X0, y0, w, h, '#a55a46');
    for (let y = y0, row = 0; y < y1; y += 5, row++) {
      box(ctx, X0, y, w, 1, '#8a4636');
      for (let x = X0 + (row % 2) * 6; x < X1; x += 12) box(ctx, x, y, 1, 5, '#8a4636');
    }
    box(ctx, X0, y0 + 6, w, 2, '#9aa0a6');
    box(ctx, X0, y0 + 14, w, 2, '#9aa0a6');
  } else if (key === 'railway') {
    // Marble in cream and green squares.
    clipRect(ctx, X0, y0, w, h);
    box(ctx, X0, y0, w, h, '#efe6d4');
    for (let y = y0, row = 0; y < y1; y += 10, row++) for (let x = X0 + (row % 2) * 10; x < X1; x += 20) box(ctx, x, y, 10, 10, '#5f7f70');
    ctx.restore();
    box(ctx, X0, y0, w, 1.6, 'rgba(255,255,255,0.4)');
  }
}

// ------------------------------------------------------------ doors and lamps

// The usual doorway frames and ceiling lamps (render.js STYLE) suit all
// five.
export function doorFrame() {
  return false;
}
export function lamp() {
  return false;
}

// ------------------------------------------------------------ entrance

export function entrance(ctx, key, g) {
  const x = X0 + 2, w = 32, h = 86, top = g - h, cx = x + w / 2;
  if (key === 'riverboat') {
    // A white doorway with a gold fanlight and a mahogany door with a
    // porthole.
    rr(ctx, x - 4, top - 14, w + 8, h + 14, 4, HULL);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(cx, top, w / 2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = GLASS;
    ctx.beginPath();
    ctx.arc(cx, top, w / 2 - 2.4, Math.PI, 0);
    ctx.fill();
    for (let k = 1; k < 4; k++) line(ctx, [[cx, top], [cx - Math.cos((k / 4) * Math.PI) * (w / 2 - 2), top - Math.sin((k / 4) * Math.PI) * (w / 2 - 2)]], GOLD, 1);
    rr(ctx, x, top, w, h, 2, MAHOGANY);
    disc(ctx, cx, top + 22, 8, GOLD);
    disc(ctx, cx, top + 22, 6, GLASS);
    rr(ctx, x + 5, top + 40, w - 10, h - 48, 2, shade(MAHOGANY, 0.08));
    disc(ctx, x + w - 6, top + h / 2 + 4, 1.8, GOLD);
  } else if (key === 'grain') {
    // A red sliding barn door with white cross braces, on its track.
    box(ctx, x - 4, top - 6, w + 12, 3, '#5a4a3c');
    rr(ctx, x, top - 3, w, h + 3, 2, BARN);
    for (let xx = x + 5; xx < x + w; xx += 6) box(ctx, xx, top, 1, h, shade(BARN, -0.12));
    ctx.strokeStyle = '#f3ead6';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 2, top, w - 4, h - 2);
    for (const [ya, yb] of [[top, top + h / 2], [top + h / 2, g - 2]]) {
      line(ctx, [[x + 2, ya], [x + w - 2, yb]], '#f3ead6', 2);
      line(ctx, [[x + w - 2, ya], [x + 2, yb]], '#f3ead6', 2);
    }
    box(ctx, x + 2, top + h / 2 - 1, w - 4, 2.4, '#f3ead6');
    disc(ctx, x + 6, top - 4.5, 2, '#3f342c');
    disc(ctx, x + w - 6, top - 4.5, 2, '#3f342c');
  } else if (key === 'springs') {
    // A cedar door under a little shake canopy, a lantern beside it.
    rr(ctx, x - 3, top - 2, w + 6, h + 2, 3, CEDAR_DARK);
    rr(ctx, x, top, w, h, 2, CEDAR);
    for (let xx = x + 5; xx < x + w; xx += 5.5) box(ctx, xx, top, 1, h, shade(CEDAR, -0.1));
    rr(ctx, x + 7, top + 10, w - 14, 16, 3, LIT);
    disc(ctx, x + w - 6, top + h / 2 + 6, 1.8, '#3f342c');
    poly(ctx, [[x - 8, top - 2], [cx, top - 16], [x + w + 8, top - 2]], '#6d5a48');
    box(ctx, x - 8, top - 3, w + 16, 2.4, '#5a4a3c');
    halo(ctx, x + w + 5, top + 14, 9);
    rr(ctx, x + w + 2, top + 9, 6, 9, 2, LIT);
  } else if (key === 'roundhouse') {
    // A tall arched engine door: two wooden leaves and a glass fan.
    ctx.fillStyle = '#7a6a5c';
    ctx.beginPath();
    ctx.moveTo(x - 4, g);
    ctx.lineTo(x - 4, top + 8);
    ctx.arc(cx, top + 8, w / 2 + 4, Math.PI, 0);
    ctx.lineTo(x + w + 4, g);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = GLASS;
    ctx.beginPath();
    ctx.moveTo(x, top + 8);
    ctx.arc(cx, top + 8, w / 2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    for (let k = 1; k < 4; k++) line(ctx, [[cx, top + 8], [cx - Math.cos((k / 4) * Math.PI) * w / 2, top + 8 - Math.sin((k / 4) * Math.PI) * w / 2]], '#7a6a5c', 1);
    box(ctx, x, top + 8, w, h - 8, '#5f7a68');
    for (let xx = x + 4; xx < x + w; xx += 4) box(ctx, xx, top + 8, 1, h - 8, '#4f6a58');
    box(ctx, cx - 0.6, top + 8, 1.2, h - 8, '#3f5446');
    line(ctx, [[x + 2, g - 4], [cx - 2, top + 14]], '#4f6a58', 1.6);
    line(ctx, [[x + w - 2, g - 4], [cx + 2, top + 14]], '#4f6a58', 1.6);
  } else if (key === 'railway') {
    // A stone arch, a brass-framed glass door and a copper canopy over it.
    rr(ctx, x - 4, top - 10, w + 8, h + 10, 4, STONE);
    ctx.fillStyle = shade(STONE, -0.1);
    ctx.beginPath();
    ctx.arc(cx, top + 2, w / 2 + 1, Math.PI, 0);
    ctx.fill();
    rr(ctx, x, top + 2, w, h - 2, 2, GOLD);
    rr(ctx, x + 3, top + 5, w - 6, h - 8, 1.5, 'rgba(188,214,220,0.95)');
    box(ctx, cx - 0.8, top + 5, 1.6, h - 8, GOLD);
    box(ctx, x + 3, top + h / 2, w - 6, 1.6, GOLD);
    poly(ctx, [[x - 10, top - 4], [x + w + 10, top - 4], [x + w + 6, top - 14], [x - 6, top - 14]], '#6fa08e');
    box(ctx, x - 10, top - 5, w + 20, 2, shade('#6fa08e', -0.25));
  }
}

// ------------------------------------------------------------ lobby

// Over the desk: a piece for each hotel, and once the lobby is done up a
// row of lights along it.
export function lobby(ctx, key, C, L, o = {}) {
  const top = L.floorTop[0];
  const bx = 28, bw = 76, by = top + 6, bh = 30;
  if (key === 'riverboat') {
    // The Belle's old wheel, and a painting of her on the river.
    const cx = bx + 16, cy = by + 15;
    ctx.strokeStyle = MAHOGANY;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      line(ctx, [[cx, cy], [cx + Math.cos(a) * 14, cy + Math.sin(a) * 14]], MAHOGANY, 1.6);
      disc(ctx, cx + Math.cos(a) * 14.4, cy + Math.sin(a) * 14.4, 1.7, MAHOGANY);
    }
    disc(ctx, cx, cy, 3, GOLD);
    rr(ctx, bx + 36, by + 2, 40, 26, 2, GOLD);
    rr(ctx, bx + 39, by + 5, 34, 20, 1, '#bcd3d0');
    box(ctx, bx + 39, by + 18, 34, 7, '#86aeb0');
    box(ctx, bx + 46, by + 13, 18, 5, HULL);
    box(ctx, bx + 50, by + 10, 10, 3, HULL);
    for (const sx of [bx + 52, bx + 56]) box(ctx, sx, by + 6, 1.6, 5, STACK);
    disc(ctx, bx + 66, by + 16, 2.6, '#c95a4c');
  } else if (key === 'grain') {
    // The old grain-grade chalkboard, and a framed sheaf of wheat.
    rr(ctx, bx, by, 44, 28, 2, '#8a6a4a');
    rr(ctx, bx + 2.5, by + 2.5, 39, 23, 1, '#3f4a44');
    for (let i = 0; i < 4; i++) {
      box(ctx, bx + 6, by + 7 + i * 5, 16, 1, 'rgba(240,236,224,0.7)');
      box(ctx, bx + 28, by + 7 + i * 5, 9, 1, 'rgba(240,236,224,0.7)');
    }
    rr(ctx, bx + 52, by, 24, 30, 2, '#9b7b58');
    rr(ctx, bx + 55, by + 3, 18, 24, 1, '#efe4cc');
    for (let k = -2; k <= 2; k++) {
      line(ctx, [[bx + 64, by + 24], [bx + 64 + k * 3, by + 9]], '#c9a050', 1);
      oval(ctx, bx + 64 + k * 3.2, by + 8, 1.4, 3, '#d9b562', k * 0.2);
    }
    box(ctx, bx + 61, by + 18, 6, 1.6, '#b9483e');
  } else if (key === 'springs') {
    // The carved kettle sign, and rolled towels on a little shelf.
    oval(ctx, bx + 22, by + 15, 22, 13, CEDAR_DARK);
    oval(ctx, bx + 22, by + 15, 19.5, 10.5, CEDAR);
    rr(ctx, bx + 14, by + 12, 16, 11, 4, CEDAR_DARK);
    box(ctx, bx + 18, by + 9, 8, 3, CEDAR_DARK);
    line(ctx, [[bx + 30, by + 15], [bx + 35, by + 11]], CEDAR_DARK, 2);
    for (const dx of [-3, 2]) line(ctx, [[bx + 22 + dx, by + 7], [bx + 23 + dx, by + 3]], 'rgba(255,255,255,0.8)', 1.2);
    box(ctx, bx + 48, by + 24, 28, 3, CEDAR_DARK);
    for (let i = 0; i < 3; i++) {
      const tx = bx + 52 + i * 8;
      disc(ctx, tx, by + 19, 4, ['#f3ead6', '#93c4c0', '#f3ead6'][i]);
      disc(ctx, tx, by + 19, 1.6, 'rgba(0,0,0,0.08)');
    }
    disc(ctx, bx + 56, by + 11.5, 4, '#e8b9a0');
    disc(ctx, bx + 64, by + 11.5, 4, '#f3ead6');
  } else if (key === 'roundhouse') {
    // A brass engine plate with a little locomotive, and a railway lantern.
    oval(ctx, bx + 26, by + 15, 26, 14, '#b8862c');
    oval(ctx, bx + 26, by + 15, 23, 11.5, '#d2ad5a');
    const lx = bx + 12, ly = by + 19;
    box(ctx, lx, ly - 7, 20, 7, '#3a3634');
    box(ctx, lx + 14, ly - 12, 8, 12, '#3a3634');
    box(ctx, lx + 3, ly - 12, 3, 5, '#3a3634');
    for (const wx of [lx + 4, lx + 11, lx + 18]) disc(ctx, wx, ly + 1, 2.6, '#3a3634');
    box(ctx, bx + 60, by + 2, 2, 6, IRON);
    rr(ctx, bx + 55, by + 8, 12, 16, 3, '#c8473c');
    rr(ctx, bx + 57.5, by + 11, 7, 9, 2, LIT);
    box(ctx, bx + 54, by + 23, 14, 3, IRON);
  } else if (key === 'railway') {
    // The departure board: three rows of amber flaps, and a little clock.
    rr(ctx, bx, by, bw, 28, 3, '#2f2b2c');
    box(ctx, bx, by + 1, bw, 1.2, GOLD);
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 9; k++) {
        if (k === 5) continue;
        rr(ctx, bx + 5 + k * 7.6, by + 6 + r * 7, 5.6, 5, 0.8, rnd(k, r) > 0.25 ? '#e9b54f' : '#5a5250');
      }
    }
  }
  if (o.lit) {
    // Brass lamps along the shelf under it.
    for (let i = 0; i < 4; i++) {
      const px = bx + 8 + i * ((bw - 16) / 3), py = by + bh + 6;
      disc(ctx, px, py, 4.6, 'rgba(255,228,160,0.3)');
      rr(ctx, px - 2.4, py - 2.4, 4.8, 5, 2, '#fbe7b0');
      box(ctx, px - 3, py - 4, 6, 1.6, GOLD);
    }
  }
}

// The view from the little window over the linen closet (the frame and the
// sky are hotel-art.js's).
export const transomFrame = (key) => ({ riverboat: GOLD, grain: '#9b7b58', springs: CEDAR_DARK, roundhouse: IRON, railway: GOLD }[key] || GOLD);
export function transomView(ctx, key, x, y, w, h) {
  const g = y + h;
  if (key === 'riverboat') {
    for (let i = 0; i < 7; i++) disc(ctx, x + i * 9, g - 9, 5, '#a9bc98');
    box(ctx, x, g - 7, w, 7, '#8fb3b4');
    box(ctx, x + 6, g - 4, 10, 0.8, 'rgba(255,255,255,0.6)');
    ctx.fillStyle = '#b5584b';
    ctx.beginPath();
    ctx.ellipse(x + 36, g - 5, 6, 1.6, 0, 0, Math.PI);
    ctx.fill();
  } else if (key === 'grain') {
    box(ctx, x, g - 8, w, 8, '#e3c47e');
    box(ctx, x, g - 8, w, 1, '#f1dca0');
    rr(ctx, x + 30, g - 13, 13, 7, 2, '#c94d3e');
    box(ctx, x + 40, g - 16, 2, 4, '#3a3634');
    disc(ctx, x + 33, g - 6, 2.4, '#3a3634');
    disc(ctx, x + 41, g - 6, 2.4, '#3a3634');
  } else if (key === 'springs') {
    poly(ctx, [[x, g - 6], [x + 18, g - 18], [x + 34, g - 8], [x + 46, g - 15], [x + w, g - 7], [x + w, g], [x, g]], '#98ae92');
    for (const px of [10, 40]) poly(ctx, [[x + px, g - 16], [x + px - 3.6, g - 4], [x + px + 3.6, g - 4]], '#7d9579');
    oval(ctx, x + 27, g - 3, 9, 2.4, POOL);
    oval(ctx, x + 27, g - 9, 5, 3, 'rgba(255,255,255,0.6)');
  } else if (key === 'roundhouse') {
    box(ctx, x, g - 5, w, 5, '#beb19c');
    box(ctx, x, g - 3, w, 1, '#7d838a');
    box(ctx, x + 14, g - 13, 20, 8, '#3a3634');
    box(ctx, x + 30, g - 17, 8, 12, '#3a3634');
    box(ctx, x + 18, g - 17, 3, 4, '#3a3634');
    oval(ctx, x + 19, g - 21, 4, 2.4, 'rgba(255,255,255,0.7)');
  } else if (key === 'railway') {
    for (const [bx, bh, bw] of [[0, 12, 9], [8, 17, 8], [16, 9, 10], [26, 19, 7], [33, 13, 9], [42, 16, 12]]) box(ctx, x + bx, g - bh, bw, bh, '#b7bcc9');
    for (const [wx, wy] of [[3, 7], [11, 12], [28, 14], [36, 8], [45, 11]]) box(ctx, x + wx, g - wy, 1.6, 2.2, '#f0dca6');
  }
}

// The lobby clock's case.
export function clock(ctx, key, cx, cy) {
  if (key === 'riverboat') {
    disc(ctx, cx + 1, cy + 1.5, 13.6, 'rgba(60,40,28,0.14)');
    disc(ctx, cx, cy, 13, GOLD);
    disc(ctx, cx, cy, 11, shade(GOLD, -0.18));
    for (let k = 0; k < 8; k++) disc(ctx, cx + Math.cos((k / 8) * Math.PI * 2) * 12, cy + Math.sin((k / 8) * Math.PI * 2) * 12, 0.9, shade(GOLD, 0.3));
  } else if (key === 'grain') {
    rr(ctx, cx - 12, cy - 12, 24, 30, 4, '#9b7b58');
    disc(ctx, cx, cy, 12, '#9b7b58');
  } else if (key === 'springs') {
    disc(ctx, cx + 1, cy + 1.5, 13.6, 'rgba(60,40,28,0.14)');
    disc(ctx, cx, cy, 13, '#c9a27a');
    ctx.strokeStyle = '#b08460';
    ctx.lineWidth = 0.8;
    for (const r of [11.4, 10]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = CEDAR_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 12.6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (key === 'roundhouse') {
    disc(ctx, cx + 1, cy + 1.5, 13.6, 'rgba(60,40,28,0.14)');
    disc(ctx, cx, cy, 13, '#2f2c2b');
    box(ctx, cx - 1, cy - 19, 2, 6, IRON);
  } else if (key === 'railway') {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      line(ctx, [[cx + Math.cos(a) * 12, cy + Math.sin(a) * 12], [cx + Math.cos(a) * 16, cy + Math.sin(a) * 16]], GOLD, 1.6);
    }
    disc(ctx, cx, cy, 12.4, GOLD);
  }
  disc(ctx, cx, cy, 8.6, '#fbf6ea');
}

// ------------------------------------------------------------ outside

export function outside(ctx, key, C, L) {
  // Corner boards up the outer walls, wherever a closed floor meets them.
  const corner = (colour, light) => {
    for (let f = 0; f <= L.floors; f++) {
      const y0 = L.floorTop[f], y1 = f ? L.floorY[f] + 7 : GROUND;
      if (!openAt(key, f, X0 + 2) || openAt(key, f, X0 + 2)[2] === 'hut') {
        box(ctx, X0 - 3, y0, 3, y1 - y0, colour);
        box(ctx, X0 - 3, y0, 1, y1 - y0, light);
      }
    }
    box(ctx, X1, TOP, 3, GROUND - TOP, colour);
    box(ctx, X1 + 2, TOP, 1, GROUND - TOP, shade(colour, -0.2));
  };
  if (key === 'riverboat') {
    corner(HULL, '#ffffff');
    // The gangplank from the landing up to the door, a rope rail along it,
    // and a bollard on the landing.
    poly(ctx, [[0, GROUND + 6], [X0 + 2, GROUND - 1], [X0 + 2, GROUND + 2], [0, GROUND + 10]], '#a98058');
    line(ctx, [[0, GROUND - 14], [X0 + 2, GROUND - 22]], '#c8a878', 1.2);
    box(ctx, 2, GROUND - 14, 1.6, 20, '#8a6a4a');
    // The stern wheel's red housing past the lift (the wheel turns each
    // frame).
    ctx.strokeStyle = '#8f3a32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(X1 + 22, GROUND - 20, 32, Math.PI * 1.02, Math.PI * 1.5);
    ctx.stroke();
  } else if (key === 'grain') {
    corner(BARN, shade(BARN, 0.2));
    // A pair of hay bales by the right wall.
    for (const [hx, hy] of [[X1 + 4, GROUND - 2]]) rr(ctx, hx, hy - 10, 12, 10, 2, '#d9bb6a');
  } else if (key === 'springs') {
    corner('#a39c8f', '#c2bbae');
    oval(ctx, 8, GROUND + 3, 10, 3, POOL);
  } else if (key === 'roundhouse') {
    corner(shade(BRICK, -0.1), shade(BRICK, 0.15));
    // The yard signal's mast past the lift (its lamp changes each frame),
    // and rails running out of the building onto the gravel.
    box(ctx, X1 + 8, TOP + 34, 2, GROUND - TOP - 34, IRON);
    rr(ctx, X1 + 4, TOP + 34, 10, 14, 3, '#2f2c2b');
    box(ctx, 0, GROUND - 3, X0, 1.6, '#9aa0a6');
    box(ctx, X1 + 3, GROUND - 3, W - X1, 1.6, '#9aa0a6');
  } else if (key === 'railway') {
    corner(STONE, '#f6efe0');
    // A lamp post on the street.
    box(ctx, X1 + 8, GROUND - 60, 2, 60, IRON);
    halo(ctx, X1 + 9, GROUND - 64, 9);
    rr(ctx, X1 + 5, GROUND - 70, 8, 9, 2, LIT);
  }
}

// ============================================================ fix-up

// Each River Road inn opens shabby and is restored in three steps as its
// rival shifts are cleared (style.js fixupOf): 1 the sign and roof, 2 the
// walls and windows, 3 the doors, lobby and outside. Each part comes back in
// the theme picked on the first night (config.js FIXUPS). Bought styles
// still go on top: the renderer applies them after this.
const THEMES = {
  showboat: { roof: '#b9483e', wall: '#f6ead8', lobbyWall: '#f0e0c6', carpet: '#7d2f3a' },
  riverblue: { roof: '#3f6f9f', wall: '#eef0ec', lobbyWall: '#e2e8e4', carpet: '#2f5f7f' },
  barn: { roof: '#9e3b32', wall: '#efdcbc', lobbyWall: '#e8cfa6', carpet: '#8a3a32' },
  wheatgold: { roof: '#c4943c', wall: '#f4e6c4', lobbyWall: '#efd9a8', carpet: '#c08a3e' },
  cedar: { roof: '#7a5a40', wall: '#efdcc4', lobbyWall: '#e6cdaa', carpet: '#6b5a48' },
  moss: { roof: '#5d7a62', wall: '#e9e4cc', lobbyWall: '#dcd8b8', carpet: '#a8643f' },
  engine: { roof: '#3a3a3e', wall: '#e6dccb', lobbyWall: '#ddd0bc', carpet: '#3a3634' },
  pullman: { roof: '#4f6d5a', wall: '#eadbc8', lobbyWall: '#e2cdb4', carpet: '#3f5a48' },
  copper: { roof: '#6fa08e', wall: '#efe5d2', lobbyWall: '#e9dcc4', carpet: '#8a2f3a' },
  midnight: { roof: '#34405f', wall: '#ece4d2', lobbyWall: '#e2d8c2', carpet: '#2a2f4a' },
};
export const themeColours = (id) => THEMES[id] || null;

// Into the renderer's colours: the theme's, or a faded, dusty version of
// the house's own until that part is fixed.
export function fixupColours(key, fx, C) {
  if (!fx || !RIVER.has(key)) return;
  const th = THEMES[fx.theme] || {};
  const dull = (c, k) => mix(c, '#b3ab9c', k);
  C.roof = fx.step >= 1 ? th.roof || C.roof : dull(C.roof, 0.5);
  if (fx.step >= 2) {
    if (th.wall) {
      C.wall = th.wall;
      C.wallBand = mix(th.wall, '#ffffff', 0.3);
    }
  } else {
    C.wall = dull(C.wall, 0.3);
    C.wallBand = dull(C.wallBand, 0.3);
  }
  if (fx.step >= 3) {
    if (th.lobbyWall) C.lobbyWall = th.lobbyWall;
    if (th.carpet) C.carpet = th.carpet;
  } else {
    C.lobbyWall = dull(C.lobbyWall, 0.3);
    C.carpet = dull(C.carpet, 0.45);
  }
}

// A rough board nailed across (x0, y) to (x1, y + tilt).
function plank(ctx, x0, y, x1, tilt = 0, h = 5) {
  ctx.save();
  ctx.translate(x0, y);
  ctx.rotate(Math.atan2(tilt, x1 - x0));
  const len = Math.hypot(x1 - x0, tilt);
  rr(ctx, -2, -h / 2 + 1, len + 4, h, 1, 'rgba(60,40,28,0.2)');
  rr(ctx, -2, -h / 2, len + 4, h, 1, '#a88760');
  box(ctx, -2, -h / 2, len + 4, 1, '#c2a27a');
  disc(ctx, 1, 0, 0.9, '#5a4a3c');
  disc(ctx, len - 1, 0, 0.9, '#5a4a3c');
  ctx.restore();
}
// A cobweb in a top corner (dir 1: the left corner, -1: the right).
function cobweb(ctx, x, y, dir = 1, r = 14) {
  ctx.strokeStyle = 'rgba(250,250,245,0.55)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let k = 0; k <= 4; k++) {
    const a = (k / 4) * (Math.PI / 2);
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * Math.cos(a) * r, y + Math.sin(a) * r);
  }
  for (const f of [0.4, 0.7, 1]) {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * (Math.PI / 2), b = ((k + 1) / 4) * (Math.PI / 2);
      ctx.moveTo(x + dir * Math.cos(a) * r * f, y + Math.sin(a) * r * f);
      ctx.quadraticCurveTo(x + dir * Math.cos((a + b) / 2) * r * f * 0.8, y + Math.sin((a + b) / 2) * r * f * 0.8, x + dir * Math.cos(b) * r * f, y + Math.sin(b) * r * f);
    }
  }
  ctx.stroke();
}
// A damp stain with a curl of peeling paint.
function stain(ctx, x, y, s, seed) {
  oval(ctx, x, y, 12 * s, 6 * s, 'rgba(130,100,72,0.16)', 0.2 * (rnd(seed, 1) - 0.5));
  oval(ctx, x + 6 * s, y + 5 * s, 6 * s, 4 * s, 'rgba(130,100,72,0.12)');
  poly(ctx, [[x - 4 * s, y - 2 * s], [x + 3 * s, y - 4 * s], [x + 1 * s, y + 3 * s]], 'rgba(255,250,240,0.55)');
}

// The windows each house boards up until step 2, as [x, y, w, h].
function windowsOf(key, L) {
  const top = L.floorTop[0];
  const out = [[196, top + 16, 54, 20]]; // the little window over the linen closet
  if (key === 'riverboat') out.push([282, TOP - 31, 32, 12]);
  if (key === 'grain') out.push([336, TOP - 41, 12, 12]);
  if (key === 'springs') out.push([HOTELS.springs.spans[2][0] / 2 + X0 / 2 - 6, L.floorTop[2] + 6, 12, 12]);
  if (key === 'roundhouse') out.push([128, TOP - 41, 134, 8]);
  if (key === 'railway') for (const dx of [78, 236, 300]) out.push([dx - 5, TOP - 26, 10, 13]);
  return out;
}

// Over the still picture: what is still shabby at this step.
export function fixupOverlay(ctx, key, C, L, step) {
  if (!RIVER.has(key) || step >= 3) return;
  if (step < 1) {
    // The roof: tarps and patches along it, a few shingles gone.
    const pts = roofLine(key) || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      if (bx - ax < 30 || Math.abs(by - ay) > 30) continue;
      const u = 0.3 + rnd(i, 51) * 0.4, x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
      ctx.save();
      ctx.translate(x, y + 5);
      ctx.rotate(Math.atan2(by - ay, bx - ax) + (rnd(i, 52) - 0.5) * 0.2);
      if (i % 2) rr(ctx, -9, -2, 18, 9, 1.5, '#6f8fa8');
      else rr(ctx, -7, -2, 14, 8, 1, '#9b8a72');
      box(ctx, -5, 0, 1.4, 1.4, '#3f342c');
      ctx.restore();
    }
  }
  if (step < 2) {
    // Walls: damp stains and peeling paint between the rooms, cobwebs in
    // the corners; the windows boarded over.
    for (let f = 1; f <= L.floors; f++) {
      const row = L.rooms.filter((lr) => lr.f === f);
      row.forEach((lr, i) => {
        const x = i ? lr.cell.x0 : lr.cell.x0 + 14;
        if (rnd(f * 7 + i, 53) < 0.6) stain(ctx, x + 10, L.floorTop[f] + 30 + rnd(i, f) * 12, 0.9, f * 7 + i);
      });
      if (row.length) cobweb(ctx, row[0].cell.x0 + 1, L.floorTop[f] + 7, 1, 12);
      cobweb(ctx, SHAFT.x0 - 1, L.floorTop[f] + 7, -1, 10);
    }
    for (const [x, y, w, h] of windowsOf(key, L)) {
      plank(ctx, x - 3, y + h * 0.3, x + w + 3, 2, Math.min(5, h * 0.4));
      if (h > 10) plank(ctx, x - 3, y + h * 0.75, x + w + 3, -1.5, Math.min(5, h * 0.4));
    }
  }
  // The doors, the lobby and the outside: a plank across the street door,
  // dust and a crack in the lobby, cobwebs, weeds at the foot of the walls.
  const g = GROUND, top = L.floorTop[0];
  plank(ctx, X0 - 2, g - 66, X0 + 38, 6);
  ctx.strokeStyle = 'rgba(110,90,70,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(250, top + 40);
  for (let k = 1; k <= 5; k++) ctx.lineTo(250 + (k % 2 ? 5 : -3), top + 40 + k * 9);
  ctx.stroke();
  const dust = ctx.createLinearGradient(0, g - 60, 0, g);
  dust.addColorStop(0, 'rgba(150,130,104,0)');
  dust.addColorStop(1, 'rgba(150,130,104,0.18)');
  box(ctx, X0, g - 60, SHAFT.x0 - X0, 60, dust);
  cobweb(ctx, X0 + 1, top + 1, 1, 16);
  for (const x of [X0 - 10, X0 - 4, X1 + 4, X1 + 10]) {
    for (let k = -1; k <= 1; k++) line(ctx, [[x, g + 2], [x + k * 3, g - 6 - rnd(x, k) * 5]], '#7f9466', 1.4);
  }
}

// Over the name board before step 1: faded paint, a crack and rust.
export function fadedSign(ctx, cx, y, sw) {
  const w = sw || 160, x = cx - w / 2, top = y - 27;
  rr(ctx, x, top, w, 27, 6, 'rgba(206,196,178,0.55)');
  line(ctx, [[x + w * 0.62, top + 1], [x + w * 0.6, top + 10], [x + w * 0.65, top + 17], [x + w * 0.63, top + 26]], 'rgba(90,70,52,0.45)', 1);
  for (const [dx, dy] of [[8, 6], [w - 10, 20]]) disc(ctx, x + dx, top + dy, 2.4, 'rgba(150,96,60,0.35)');
}
