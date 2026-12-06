// House art for the hotels up north, past Ravenmoor. Same Crisp Gouache look
// as js/hotel-art.js (soft rounded shapes, no outlines, the muted storybook
// palette), and the same hooks: hotel-art.js hands each hook to this file
// for these keys.
//
//   Cedar Hollow Treetop Lodge  a lodge built into one great forked cedar:
//                               the trunk holds the lobby and floors 1 and
//                               2, then forks into two crowns for floors 3
//                               and 4. A rope bridge joins the crowns on
//                               floor 3, a ladder climbs the left crown to
//                               401, and the lift rides a second trunk on
//                               the right on a rope and pulley. Plank walls
//                               inside, bark outside, leaves on top.
//
// Nothing here moves a door, a station or a guest. Bought styles still go on
// top (wallpaper covers the upper wall, roof colours repaint the shake
// roofs). The still parts are painted once into the renderer's still
// picture; only the songbirds and the fireflies are drawn each frame.

import { shade, mix } from './style-draw.js';
import { W, BUILDING, SHAFT, BOTTOM_BAR, H } from './layout.js';
import { HOTELS } from './config.js';
import { rr, box, disc, oval, poly, line, clipRect, rnd, halo, conifer, ceilingShade } from './hotel-art.js';

const { x0: X0, x1: X1, top: TOP, ground: GROUND } = BUILDING;
export const NORTH = new Set(['treetop']);

// Cedar Hollow's colours.
const BARK = '#80543a';
const BARK_DARK = '#63402c';
const BARK_LIGHT = '#9c6c4c';
const CEDAR = '#c99263'; // the planks inside
const LEAF = ['#5e8a5a', '#6c9a63', '#527a50', '#79a66c'];
const MOSS = '#86a061';
const ROPE = '#c9a27a';

// The open parts of a floor (the rope bridge's span on floor 3, the gap
// between the crowns on floor 4), read from the layout.
function holesOf(L, f) {
  const out = [...(L?.gaps?.[f] || [])];
  if (L?.bridge && L.bridge.f === f) out.push(L.bridge.at);
  return out;
}
// The stretches of [x0, x1] left once the holes are cut out.
function piecesOf(x0, x1, holes) {
  let parts = [[x0, x1]];
  for (const [a, b] of holes) {
    parts = parts.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > 0.5)));
  }
  return parts;
}
// The forest gap between the crowns: from the top of the building down to
// the rope bridge, the same for every floor that has a hole.
function forkOf(L) {
  if (!L?.bridge) return null;
  const [a, b] = L.bridge.at;
  return { a, b, y1: L.floorY[L.bridge.f] };
}

// A soft mound of leaves: overlapping round clumps, darker underneath, a
// few lit tips on top.
function leaves(ctx, cx, cy, rx, ry, seed, n = 9) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(i, seed);
    const x = cx + Math.cos(a) * rx * 0.62, y = cy + Math.sin(a) * ry * 0.55;
    disc(ctx, x, y + 2, ry * (0.5 + rnd(i, seed + 1) * 0.22), shade(LEAF[2], -0.06));
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(i, seed + 2);
    const x = cx + Math.cos(a) * rx * 0.55, y = cy + Math.sin(a) * ry * 0.45 - 2;
    disc(ctx, x, y, ry * (0.44 + rnd(i, seed + 3) * 0.2), LEAF[i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 3]);
  }
  oval(ctx, cx, cy - 2, rx * 0.6, ry * 0.5, LEAF[0]);
  for (let i = 0; i < 6; i++) disc(ctx, cx - rx * 0.5 + rnd(i, seed + 4) * rx, cy - ry * 0.55 + rnd(i, seed + 5) * ry * 0.4, 2.2 + rnd(i, seed + 6) * 2, shade(LEAF[3], 0.12));
}

// Bark: a base colour with soft vertical furrows and lit ridges.
function bark(ctx, x, y, w, h, seed, base = BARK) {
  box(ctx, x, y, w, h, base);
  for (let i = 0, xx = x + 1; xx < x + w; i++) {
    const fw = 0.9 + rnd(i, seed) * 1.4;
    box(ctx, xx, y, fw, h, shade(base, -0.16));
    box(ctx, xx + fw + 1.4, y, 0.9, h, shade(base, 0.12));
    xx += 4 + rnd(i, seed + 1) * 5;
  }
}

// ------------------------------------------------------------ backdrop

export function backdrop(ctx) {
  // Old-growth forest: far cedars in the mist, nearer ones darker, the
  // trunks of the big trees standing behind the lodge, and ferns on the
  // forest floor down both sides.
  for (const [x, top, half] of [[24, 34, 26], [96, 48, 22], [158, 30, 28], [222, 44, 24], [292, 38, 26], [366, 30, 28]]) conifer(ctx, x, top, GROUND, half, '#b4c6bc');
  for (const [x, top, w] of [[150, 90, 12], [176, 120, 9], [60, 110, 10], [330, 100, 12]]) {
    rr(ctx, x, top, w, GROUND - top, 3, '#ad9a8c');
    box(ctx, x + 2, top, 1, GROUND - top, '#9d8b7e');
  }
  for (const [x, top, half] of [[2, 140, 20], [388, 130, 20], [140, 116, 18], [190, 132, 16]]) conifer(ctx, x, top, GROUND, half, '#93ab9a');
  // Mist lying in the trees.
  const mist = ctx.createLinearGradient(0, 120, 0, 320);
  mist.addColorStop(0, 'rgba(236,240,232,0)');
  mist.addColorStop(0.6, 'rgba(236,240,232,0.35)');
  mist.addColorStop(1, 'rgba(236,240,232,0)');
  box(ctx, 0, 120, W, 200, mist);
  for (const [x, top, half] of [[4, 330, 14], [386, 320, 14], [-4, 400, 12], [394, 390, 12]]) conifer(ctx, x, top, GROUND, half, '#6d8a70');
  // The forest floor beside the trunk.
  for (const x of [0, X1]) {
    box(ctx, x, GROUND, 16, H - BOTTOM_BAR - GROUND, '#8a7258');
    box(ctx, x, GROUND, 16, 1.4, shade('#8a7258', 0.14));
    for (let i = 0; i < 5; i++) disc(ctx, x + 2 + rnd(i, x + 7) * 12, GROUND + 4 + rnd(i, x + 8) * 12, 1, '#a08a6c');
  }
}

// ------------------------------------------------------------ moving parts

// Each frame, behind the still picture: a pair of songbirds flitting over
// the canopy and through the gap between the crowns. t is seconds, 0 with
// motion off.
export function sky(ctx, key, t = 0) {
  const bird = (x, y, s, ph) => {
    const flap = t ? Math.sin(t * 11 + ph) * 2.2 : 1;
    ctx.strokeStyle = '#4f5961';
    ctx.lineWidth = 1.3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4.5 * s, y - flap * s);
    ctx.quadraticCurveTo(x - 2 * s, y - 1.2 * s, x, y);
    ctx.quadraticCurveTo(x + 2 * s, y - 1.2 * s, x + 4.5 * s, y - flap * s);
    ctx.stroke();
  };
  const d = (k, sp) => (t ? Math.sin(t * sp + k) : Math.sin(k));
  bird(160 + d(0, 0.5) * 22, 160 + d(1, 0.9) * 26, 1, 0);
  bird(150 + d(2, 0.4) * 18, 238 + d(0.4, 1.1) * 18, 0.85, 1.7);
  bird(60 + d(4, 0.3) * 30, 66 + d(3, 1.3) * 4, 0.8, 3.1);
}

// Each frame, over the still picture: a few fireflies drifting in the gap
// between the crowns and down the sides, blinking slowly.
export function front(ctx, key, t = 0) {
  for (let i = 0; i < 7; i++) {
    const inGap = i < 4;
    const x = inGap ? 136 + rnd(i, 11) * 52 + (t ? Math.sin(t * 0.7 + i * 2) * 6 : 0) : (i % 2 ? 380 : 8) + (t ? Math.sin(t * 0.6 + i) * 4 : 0);
    const y = inGap ? 130 + rnd(i, 12) * 160 + (t ? Math.sin(t * 0.5 + i) * 8 : 0) : 380 + rnd(i, 13) * 300 + (t ? Math.sin(t * 0.4 + i) * 10 : 0);
    const glow = t ? Math.max(0, Math.sin(t * 1.3 + i * 1.9)) : i % 2;
    if (glow < 0.05) continue;
    disc(ctx, x, y, 5 * glow, `rgba(246,232,140,${0.22 * glow})`);
    disc(ctx, x, y, 1.3, `rgba(255,246,190,${0.5 + 0.5 * glow})`);
  }
}

// The gap between the crowns, open to the sky: the season's snow and the
// special shifts' signs fall through it too, down to just above the rope
// bridge (floor 3's floor, the third of four equal floors down).
export function openGap() {
  const [x0, x1] = HOTELS.treetop.bridge.at;
  return { x0, x1, y0: TOP, y1: TOP + (BUILDING.ground - TOP - 210) * 0.5 - 6 };
}

// ------------------------------------------------------------ roofs

// The canopy's top edge, for the season styles (snow, blossom and leaves
// settle along it).
export function roofLine() {
  return [[X0 - 14, TOP - 14], [X0 + 6, TOP - 44], [72, TOP - 58], [124, TOP - 44], [146, TOP - 18], [178, TOP - 18], [196, TOP - 46], [258, TOP - 58], [312, TOP - 48], [344, TOP - 54], [X1 + 10, TOP - 20]];
}

export function roof(ctx, key, C) {
  // Each crown wears a low shake roof (in the roof colour) under a great
  // mound of leaves; the right-hand trunk rises over the lift to a
  // branch that carries the pulley wheel. The gap between the crowns stays
  // open to the sky.
  leaves(ctx, 40, TOP - 26, 44, 26, 3);
  leaves(ctx, 100, TOP - 30, 46, 30, 5);
  leaves(ctx, 72, TOP - 40, 40, 22, 7, 7);
  leaves(ctx, 222, TOP - 30, 44, 28, 9);
  leaves(ctx, 284, TOP - 32, 46, 30, 11);
  leaves(ctx, 258, TOP - 42, 40, 22, 13, 7);
  leaves(ctx, 350, TOP - 30, 34, 26, 15);
  // The right trunk's top and the pulley branch.
  bark(ctx, SHAFT.x0, TOP - 26, SHAFT.x1 - SHAFT.x0 + 4, 27, 21);
  rr(ctx, SHAFT.x0 - 10, TOP - 32, SHAFT.x1 - SHAFT.x0 + 22, 8, 4, BARK);
  box(ctx, SHAFT.x0 - 8, TOP - 31, SHAFT.x1 - SHAFT.x0 + 18, 1.4, shade(BARK, 0.18));
  const cx = SHAFT.cx;
  line(ctx, [[cx - 6, TOP - 24], [cx - 6, TOP - 12]], shade(BARK, -0.2), 2);
  line(ctx, [[cx + 6, TOP - 24], [cx + 6, TOP - 12]], shade(BARK, -0.2), 2);
  disc(ctx, cx, TOP - 14, 9, '#8f6a4a');
  disc(ctx, cx, TOP - 14, 6.4, '#b58a62');
  disc(ctx, cx, TOP - 14, 2, '#5d4636');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    line(ctx, [[cx, TOP - 14], [cx + Math.cos(a) * 6, TOP - 14 + Math.sin(a) * 6]], '#8f6a4a', 1.1);
  }
  // The shake roofs.
  for (const [a, b] of [[X0 - 8, 136], [188, SHAFT.x0 + 2]]) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a, TOP + 2);
    ctx.lineTo(a + 10, TOP - 12);
    ctx.lineTo(b - 10, TOP - 12);
    ctx.lineTo(b, TOP + 2);
    ctx.closePath();
    ctx.fillStyle = C.roof;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = shade(C.roof, -0.14);
    for (let row = 0, y = TOP - 12; y < TOP + 2; y += 5, row++) {
      box(ctx, a, y + 4, b - a, 1, shade(C.roof, -0.18));
      for (let x = a + (row % 2) * 4; x < b; x += 8) ctx.fillRect(x, y + 1, 1, 3.4);
    }
    ctx.restore();
    box(ctx, a, TOP, b - a, 2.4, shade(C.roof, -0.25));
  }
  // A few clumps of leaves over the eaves, so the roofs sit in the tree.
  for (const [x, y, r] of [[X0 - 4, TOP - 4, 9], [132, TOP - 6, 8], [192, TOP - 6, 8], [SHAFT.x0 + 4, TOP - 8, 9]]) {
    disc(ctx, x, y + 2, r, shade(LEAF[2], -0.05));
    disc(ctx, x + 2, y, r * 0.8, LEAF[1]);
  }
}

// ------------------------------------------------------------ walls

export function wall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L) {
  for (const [a, b] of piecesOf(x0, x1, f ? holesOf(L, f) : [])) planks(ctx, a, b, y0, y1, base, f, paper);
}

// Cedar boards inside: honey planks with a soft grain above, a darker
// wainscot of upright half logs below, and a round branch along the ceiling
// that still puts out a sprig of leaves here and there.
function planks(ctx, x0, x1, y0, y1, base, f, paper) {
  const w = x1 - x0, h = y1 - y0;
  box(ctx, x0, y0, w, h, base);
  const wh = Math.min(f === 0 ? 50 : 36, Math.round(h * (f === 0 ? 0.24 : 0.3)));
  const wy = y1 - wh;
  if (paper) box(ctx, x0, y0, w, wy - y0, paper);
  else {
    const board = mix(base, CEDAR, 0.18);
    box(ctx, x0, y0, w, wy - y0, board);
    for (let y = y0 + 12, i = 0; y < wy - 2; y += 11, i++) {
      box(ctx, x0, y, w, 1, shade(board, -0.08));
      ctx.fillStyle = shade(board, -0.045);
      for (let k = 0; k < Math.round(w / 40); k++) ctx.fillRect(x0 + rnd(i * 7 + k, y0) * w, y + 4 + rnd(k, i) * 4, 10 + rnd(k, y) * 14, 0.8);
    }
  }
  const logs = mix(base, '#a86f45', 0.5);
  box(ctx, x0, wy, w, wh, logs);
  for (let x = x0 + 2; x < x1 - 2; x += 9) {
    box(ctx, x, wy + 2, 7, wh - 4, shade(logs, 0.05));
    box(ctx, x, wy + 2, 1.4, wh - 4, shade(logs, 0.18));
    box(ctx, x + 6, wy + 2, 1, wh - 4, shade(logs, -0.16));
  }
  box(ctx, x0, wy - 3, w, 4, shade(logs, -0.1));
  box(ctx, x0, wy - 3, w, 1, shade(logs, 0.16));
  // The ceiling branch.
  box(ctx, x0, y0, w, 6.5, BARK);
  box(ctx, x0, y0 + 1, w, 1.2, shade(BARK, 0.18));
  box(ctx, x0, y0 + 5.4, w, 1.1, shade(BARK, -0.2));
  for (let x = x0 + 24 + rnd(f, x0) * 20; x < x1 - 14; x += 70 + rnd(x, f) * 30) {
    line(ctx, [[x, y0 + 6], [x + 4, y0 + 11]], BARK_DARK, 1);
    oval(ctx, x + 6, y0 + 12, 3.6, 1.8, LEAF[1], 0.6);
    oval(ctx, x + 1.5, y0 + 12.5, 3.2, 1.6, LEAF[0], -0.5);
  }
  ceilingShade(ctx, x0, w, y0 + 6.5);
}

// ------------------------------------------------------------ lift shaft

export function shaft(ctx, key, C, L) {
  // The lift rides up a second cedar, on a rope over the pulley at the top:
  // bark all the way, a plank landing at each stop under a soft arch.
  const x = SHAFT.x0, w = SHAFT.x1 - SHAFT.x0 + 4, h = GROUND - TOP;
  bark(ctx, x, TOP, w, h, 33);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(50,30,20,0.24)');
  g.addColorStop(0.3, 'rgba(50,30,20,0)');
  g.addColorStop(0.7, 'rgba(255,240,220,0.08)');
  g.addColorStop(1, 'rgba(50,30,20,0.22)');
  box(ctx, x, TOP, w, h, g);
  // A hollow lit from inside, where the car runs.
  box(ctx, x + 6, TOP, w - 14, h, 'rgba(40,24,16,0.18)');
  for (let f = 0; f <= L.floors; f++) {
    const fy = L.floorY[f];
    ctx.strokeStyle = BARK_LIGHT;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 5, fy);
    ctx.lineTo(x + 5, fy - 44);
    ctx.arc(SHAFT.cx, fy - 44, SHAFT.cx - x - 5, Math.PI, 0);
    ctx.lineTo(x + w - 9, fy);
    ctx.stroke();
    rr(ctx, x - 2, fy - 3, w + 2, 5, 1.5, CEDAR);
    box(ctx, x - 2, fy - 3, w + 2, 1, shade(CEDAR, 0.2));
  }
}

// ------------------------------------------------------------ floors

export function slabs(ctx, key, C, L) {
  // Moss along the boards here and there.
  for (let f = 1; f <= L.floors; f++) {
    const y = L.floorY[f];
    for (let x = X0 + 30 + rnd(f, 3) * 30; x < SHAFT.x0 - 10; x += 90 + rnd(x, f) * 40) {
      oval(ctx, x, y + 6.5, 8, 2.2, MOSS);
      oval(ctx, x + 3, y + 7.5, 4, 1.6, shade(MOSS, 0.12));
    }
  }
  const fk = forkOf(L);
  if (!fk) return;
  const { a, b, y1 } = fk;
  // Open the gap between the crowns to the sky (the generic slabs and
  // lamps crossed it), then paint the forest back in behind it.
  ctx.clearRect(a, TOP, b - a, y1 - TOP + 1);
  // Mostly sky shows through, so the birds and the special shifts' signs
  // do: only a far cedar's trunk and the tops of the forest below.
  clipRect(ctx, a, TOP - 40, b - a, y1 - TOP + 41);
  rr(ctx, a + 30, TOP, 10, y1 - TOP, 3, '#ad9a8c');
  box(ctx, a + 32, TOP, 1, y1 - TOP, '#9d8b7e');
  for (const [x, top, half] of [[a + 6, y1 - 70, 16], [a + 40, y1 - 50, 18], [b - 4, y1 - 80, 16]]) conifer(ctx, x, top, y1 + 10, half, '#a9bdb4');
  const mist = ctx.createLinearGradient(0, y1 - 90, 0, y1);
  mist.addColorStop(0, 'rgba(236,240,232,0)');
  mist.addColorStop(1, 'rgba(236,240,232,0.5)');
  box(ctx, a, y1 - 90, b - a, 90, mist);
  ctx.restore();
  // The inside edges of the two crowns: bark, meeting in the fork under the
  // bridge.
  bark(ctx, a - 5, TOP, 6, y1 - TOP + 4, 41);
  bark(ctx, b - 1, TOP, 6, y1 - TOP + 4, 43);
  ctx.fillStyle = BARK;
  ctx.beginPath();
  ctx.moveTo(a - 5, y1 - 10);
  ctx.quadraticCurveTo((a + b) / 2, y1 + 22, b + 5, y1 - 10);
  ctx.lineTo(b + 5, y1 + 7);
  ctx.lineTo(a - 5, y1 + 7);
  ctx.closePath();
  ctx.fill();
  box(ctx, a - 5, y1 + 6, b - a + 10, 1, shade(BARK, -0.22));
  // Leaves hanging into the gap from the crowns.
  for (const [x, y, r, s] of [[a + 2, TOP + 6, 10, 1], [b - 2, TOP + 10, 11, 2], [a + 4, TOP + 104, 7, 3], [b - 3, TOP + 96, 8, 4]]) {
    disc(ctx, x, y + 2, r, shade(LEAF[2], -0.05));
    disc(ctx, x + (s % 2 ? 2 : -2), y, r * 0.78, LEAF[s % 4]);
  }
  // A string of lanterns across the top of the gap.
  const sy = TOP + 34;
  ctx.strokeStyle = 'rgba(90,70,50,0.7)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(a, sy);
  ctx.quadraticCurveTo((a + b) / 2, sy + 18, b, sy);
  ctx.stroke();
  for (let i = 1; i < 5; i++) {
    const v = i / 5, lx = a + (b - a) * v, ly = sy + 2 * v * (1 - v) * 18 + 3;
    disc(ctx, lx, ly, 4.4, 'rgba(255,226,160,0.35)');
    rr(ctx, lx - 2.2, ly - 2.6, 4.4, 5.6, 1.6, i % 2 ? '#f6c35a' : '#f2a35a');
  }
  // The rope bridge: a sagging deck of planks on two ropes, a rope rail on
  // each side with uprights tied to it.
  const sag = 3, deckY = (u) => y1 - 1 + Math.sin(u * Math.PI) * sag;
  const railY = (u) => y1 - 26 + Math.sin(u * Math.PI) * (sag + 4);
  for (let i = 0; i < 12; i++) {
    const u0 = i / 12, u1 = (i + 0.8) / 12;
    const xa = a + (b - a) * u0, xb = a + (b - a) * u1;
    rr(ctx, xa, deckY(u0) - 3, xb - xa, 5, 1, i % 2 ? '#b8875c' : '#a97a52');
    box(ctx, xa, deckY(u0) - 3, xb - xa, 1, '#cfa173');
  }
  const rope = (fy, wdt) => {
    ctx.strokeStyle = ROPE;
    ctx.lineWidth = wdt;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20, xx = a + (b - a) * u, yy = fy(u);
      if (i) ctx.lineTo(xx, yy);
      else ctx.moveTo(xx, yy);
    }
    ctx.stroke();
  };
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, xx = a + (b - a) * u;
    line(ctx, [[xx, railY(u)], [xx, deckY(u) - 2]], shade(ROPE, -0.15), 1);
  }
  rope((u) => deckY(u) + 2, 1.6);
  rope(railY, 1.8);
  // Its posts at each end, lashed to the crowns.
  for (const px of [a - 2, b + 2]) {
    rr(ctx, px - 2.5, y1 - 32, 5, 32, 2, BARK_DARK);
    for (const yy of [y1 - 27, y1 - 24]) box(ctx, px - 3, yy, 6, 1.2, ROPE);
  }
  // The ladder up the left crown to the top floor, through a hatch.
  const lk = L.links?.find((k) => k.kind === 'ladder');
  if (lk) {
    const lx = lk.x, ya = L.floorY[lk.f1], yb = L.floorY[lk.f0];
    box(ctx, lx - 8, ya - 2, 16, 9, '#3f2c20');
    for (const dx of [-6, 6]) {
      rr(ctx, lx + dx - 1.6, ya - 8, 3.2, yb - ya + 8, 1.4, '#9b6f4b');
      box(ctx, lx + dx - 1.6, ya - 8, 1, yb - ya + 8, '#b88a62');
    }
    for (let y = ya + 6; y < yb - 4; y += 10) {
      rr(ctx, lx - 6, y, 12, 2.6, 1.2, '#a97a52');
      box(ctx, lx - 6, y, 12, 0.8, '#c99a6c');
    }
  }
}

// Under the lobby, when no floor style has been bought: wide cedar planks,
// a round slice of a log set in here and there.
export function floor(ctx, key, C, y0, y1) {
  const w = X1 - X0, h = y1 - y0;
  box(ctx, X0, y0, w, h, '#a8744c');
  for (let row = 0, y = y0; y < y1; y += 9, row++) {
    box(ctx, X0, y + 8, w, 1, '#8a5c3a');
    ctx.fillStyle = '#946240';
    for (let x = X0 + (row % 2) * 30 + rnd(row, 5) * 12; x < X1; x += 60) ctx.fillRect(x, y, 1, 8);
  }
  for (const [x, r] of [[70, 6], [210, 5], [300, 6]]) {
    if (y0 + 4 + r > y1) continue;
    disc(ctx, x, y0 + 4 + r, r, '#d9b58a');
    disc(ctx, x, y0 + 4 + r, r * 0.6, '#c99d70');
    disc(ctx, x, y0 + 4 + r, r * 0.25, '#b88a5e');
  }
  box(ctx, X0, y0, w, 1.6, 'rgba(255,240,220,0.22)');
}

// ------------------------------------------------------------ doors

export function doorFrame(ctx, key, d, flat) {
  if (!flat) return false;
  // Two half-log posts and a branch for a lintel, a sprig at each end.
  const w = d.x1 - d.x0, h = d.y1 - d.y0;
  rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 4, 'rgba(60,40,28,0.12)');
  for (const px of [d.x0 - 6, d.x1 + 1]) {
    rr(ctx, px, d.y0 - 4, 5, h + 4, 2, BARK_LIGHT);
    box(ctx, px + 1, d.y0 - 4, 1, h + 4, shade(BARK_LIGHT, 0.2));
  }
  box(ctx, d.x0 - 1.4, d.y0 - 1.4, w + 2.8, h + 1.4, 'rgba(60,40,28,0.2)');
  rr(ctx, d.x0 - 12, d.y0 - 10, w + 24, 6.4, 3.2, BARK);
  box(ctx, d.x0 - 10, d.y0 - 9.4, w + 20, 1.2, shade(BARK, 0.2));
  for (const [ex, dir] of [[d.x0 - 11, -1], [d.x1 + 11, 1]]) {
    oval(ctx, ex + dir * 3, d.y0 - 10, 3.6, 1.8, LEAF[1], dir * 0.5);
    oval(ctx, ex + dir * 1, d.y0 - 4.5, 3.2, 1.6, LEAF[0], -dir * 0.4);
  }
  return true;
}

// ------------------------------------------------------------ lamps

export function lamp(ctx, key, x, y0, y1) {
  // None in the open gap between the crowns.
  if (x > 122 && x < 202 && y1 < 320) return true;
  // A glass jar lantern on a twine from the ceiling branch, a leaf on its lid.
  const ly = y0 + 28;
  halo(ctx, x, ly + 4, 14);
  line(ctx, [[x, y0 + 6], [x, ly - 5]], '#8a6d52', 0.9);
  rr(ctx, x - 4.5, ly - 5, 9, 2.6, 1, '#8a6d52');
  rr(ctx, x - 4, ly - 2.6, 8, 11, 3, 'rgba(246,226,170,0.9)');
  oval(ctx, x, ly + 3, 2, 3, '#ffd77a');
  box(ctx, x - 3, ly - 1.6, 1, 8, 'rgba(255,255,255,0.5)');
  oval(ctx, x + 3, ly - 6, 2.6, 1.3, LEAF[1], -0.5);
  return true;
}

// ------------------------------------------------------------ entrance

export function entrance(ctx, key, g) {
  // A round-topped plank door set into the trunk, iron straps, a rope pull
  // and a lantern on a hook over it.
  const x = X0 + 2, w = 32, h = 86, top = g - h;
  ctx.fillStyle = BARK_DARK;
  ctx.beginPath();
  ctx.moveTo(x - 3, g);
  ctx.lineTo(x - 3, top + 14);
  ctx.quadraticCurveTo(x - 3, top - 4, x + w / 2, top - 6);
  ctx.quadraticCurveTo(x + w + 3, top - 4, x + w + 3, top + 14);
  ctx.lineTo(x + w + 3, g);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a7774f';
  ctx.beginPath();
  ctx.moveTo(x + 1, g);
  ctx.lineTo(x + 1, top + 15);
  ctx.quadraticCurveTo(x + 1, top + 1, x + w / 2, top - 1);
  ctx.quadraticCurveTo(x + w - 1, top + 1, x + w - 1, top + 15);
  ctx.lineTo(x + w - 1, g);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f6440';
  for (let xx = x + 7; xx < x + w - 3; xx += 6) ctx.fillRect(xx, top + 2, 0.9, h - 2);
  for (const yy of [top + 22, g - 22]) box(ctx, x + 1, yy, w - 2, 2.6, '#4b3a30');
  line(ctx, [[x + w - 8, g - h / 2 - 4], [x + w - 8, g - h / 2 + 8]], ROPE, 1.6);
  disc(ctx, x + w - 8, g - h / 2 + 9, 1.8, ROPE);
  const lx = x + w / 2, ly = top - 16;
  halo(ctx, lx, ly + 3, 12);
  line(ctx, [[lx, top - 6], [lx, ly - 4]], '#4b3a30', 1.2);
  rr(ctx, lx - 3.5, ly - 4, 7, 10, 2.4, '#f6d07a');
  box(ctx, lx - 4.5, ly - 5, 9, 2, '#4b3a30');
}

// ------------------------------------------------------------ lobby

export function lobby(ctx, key, C, L, o = {}) {
  const top = L.floorTop[0];
  // A birdwatcher's chart pinned over the desk: three birds of the forest
  // on a cream card, their names in little lines; acorn-cap lights over it
  // once the lobby is done up. A fern in a hanging basket by the kitchen.
  const bx = 32, bw = 70, by = top + 8, bh = 28;
  box(ctx, bx + 1.5, by + 1.5, bw, bh, 'rgba(60,40,28,0.12)');
  box(ctx, bx, by, bw, bh, '#f4ead6');
  box(ctx, bx, by, bw, 3, '#8a6d52');
  for (const [i, c, cc] of [[0, '#c96f5a', '#e9b07a'], [1, '#5c7fa0', '#f1e3c4'], [2, '#a08a5a', '#d9c39a']]) {
    const cx = bx + 12 + i * 23, cy = by + 13;
    oval(ctx, cx, cy, 6, 4.2, c);
    disc(ctx, cx + 5, cy - 3, 3, c);
    oval(ctx, cx - 1, cy + 1, 3.6, 2.4, cc);
    poly(ctx, [[cx + 7.6, cy - 3.4], [cx + 10, cy - 2.6], [cx + 7.6, cy - 2]], '#e9a23b');
    poly(ctx, [[cx - 5, cy], [cx - 10, cy - 2], [cx - 9, cy + 2]], c);
    disc(ctx, cx + 5.6, cy - 3.6, 0.8, '#2f2a26');
    box(ctx, cx - 6, by + 21, 12, 1, '#b5a58c');
    box(ctx, cx - 4, by + 24, 8, 1, '#b5a58c');
  }
  disc(ctx, bx + 3, by + 5, 1.2, '#c96f5a');
  disc(ctx, bx + bw - 3, by + 5, 1.2, '#c96f5a');
  if (o.lit) {
    ctx.strokeStyle = 'rgba(110,90,70,0.6)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(bx - 8, top + 4);
    ctx.quadraticCurveTo(bx + bw / 2, top + 12, bx + bw + 8, top + 4);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const v = (i + 0.5) / 6, px = bx - 8 + (bw + 16) * v, py = top + 4 + 2 * v * (1 - v) * 8 + 2;
      disc(ctx, px, py + 1, 3.2, 'rgba(255,228,160,0.35)');
      oval(ctx, px, py + 1.4, 1.6, 2, '#fff0c2');
      oval(ctx, px, py - 0.6, 2, 1.1, '#8a6240');
    }
  }
  const fx = 283, fy = top + 22;
  line(ctx, [[fx, top + 6], [fx - 6, fy - 2]], '#8a6d52', 0.8);
  line(ctx, [[fx, top + 6], [fx + 6, fy - 2]], '#8a6d52', 0.8);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.9;
    oval(ctx, fx + Math.cos(a) * 9, fy + Math.sin(a) * 5 + 4, 8, 2, i % 2 ? LEAF[1] : LEAF[3], a);
  }
  rr(ctx, fx - 7, fy - 2, 14, 8, 3, '#b58a62');
  box(ctx, fx - 7, fy, 14, 1, '#8a6240');
}

// The view from the little window over the linen closet (the frame and the
// sky are hotel-art.js's): cedars and a bird on a branch.
export const transomFrame = () => BARK_LIGHT;
export function transomView(ctx, key, x, y, w, h) {
  const g = y + h;
  for (const [px, ph, c] of [[6, 18, '#93ab9a'], [16, 14, '#7f9a85'], [40, 18, '#93ab9a'], [50, 13, '#7f9a85']]) poly(ctx, [[x + px, g - ph], [x + px - 5, g], [x + px + 5, g]], c);
  line(ctx, [[x + 22, g - 9], [x + 36, g - 11]], BARK, 1.4);
  oval(ctx, x + 30, g - 13, 2.6, 2, '#c96f5a');
  disc(ctx, x + 32, g - 15, 1.6, '#c96f5a');
}

// The lobby clock's case: a slice of cedar, rings and all. The renderer
// draws the hands at the default face.
export function clock(ctx, key, cx, cy) {
  disc(ctx, cx + 1, cy + 1.5, 14, 'rgba(60,40,28,0.12)');
  disc(ctx, cx, cy, 13.4, BARK);
  disc(ctx, cx, cy, 11.6, '#e2c294');
  ctx.strokeStyle = 'rgba(160,110,70,0.45)';
  ctx.lineWidth = 0.7;
  for (const r of [10, 8.6]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  disc(ctx, cx, cy, 7.8, '#fbf6ea');
}

// ------------------------------------------------------------ outside

export function outside(ctx, key, C, L) {
  // Bark up both sides of the trunk, roots flaring into the forest floor,
  // moss on the north side, and a ring of mushrooms by the door.
  bark(ctx, X0 - 6, TOP - 2, 6, GROUND - TOP + 2, 51);
  bark(ctx, X1, TOP, 5, GROUND - TOP, 53);
  box(ctx, X0 - 1, TOP, 1, GROUND - TOP, 'rgba(50,30,20,0.18)');
  for (let i = 0; i < 9; i++) {
    const y = TOP + 40 + i * 64 + rnd(i, 55) * 20;
    oval(ctx, X0 - 4, y, 2.6, 6 + rnd(i, 56) * 5, MOSS);
  }
  const root = (x, dir) => {
    ctx.fillStyle = BARK;
    ctx.beginPath();
    ctx.moveTo(x, GROUND - 46);
    ctx.quadraticCurveTo(x + dir * 2, GROUND - 10, x + dir * 15, GROUND + 2);
    ctx.lineTo(x, GROUND + 2);
    ctx.closePath();
    ctx.fill();
    box(ctx, x + dir * 4, GROUND - 1, dir * 8, 1, shade(BARK, -0.2));
  };
  root(X0 - 6, -1);
  root(X1 + 5, 1);
  for (const [x, y, r, c] of [[5, GROUND - 4, 3.4, '#c96f5a'], [10, GROUND - 3, 2.4, '#e2b48c'], [381, GROUND - 4, 3, '#c96f5a']]) {
    box(ctx, x - 0.8, y, 1.6, 4, '#f4ead6');
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y + 0.5, r, Math.PI, 0);
    ctx.fill();
    disc(ctx, x - r * 0.3, y - r * 0.3, 0.6, '#fbf3e6');
  }
  // Ferns at the foot.
  for (const [x, dir] of [[2, 1], [386, -1]]) {
    for (let i = 0; i < 4; i++) oval(ctx, x + dir * (3 + i * 2), GROUND - 8 - i * 2, 6, 1.6, i % 2 ? LEAF[1] : LEAF[3], dir * (-0.6 - i * 0.2));
  }
}
