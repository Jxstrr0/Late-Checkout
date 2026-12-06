// House art for the Snowglass Ice Hotel, the last hotel up north. Same Crisp
// Gouache look as js/hotel-art.js (soft rounded shapes, no outlines, the
// muted storybook palette), and the same hooks: hotel-art.js hands each hook
// to this file for this key.
//
//   The Snowglass Ice Hotel  a round hall carved out of the frozen bay:
//                            walls of clear ice blocks inside, packed snow
//                            outside, a low snow dome on top and an ice
//                            tower up the middle that carries the lift.
//                            The top floor has an opening in each outer
//                            wall, and an ice slide runs from it down the
//                            outside of the wall to the street (the one-way
//                            `slide` links in config.js HOTELS.ice).
//
// Nothing here moves a door, a station or a guest. Bought styles still go on
// top (wallpaper covers the upper wall, the roof colour repaints the
// tower's cap and the dome's trim). The still parts are painted once into
// the renderer's still picture; only the northern lights and a few glints
// on the ice are drawn each frame.

import { shade, mix } from './style-draw.js';
import { W, BUILDING, BOTTOM_BAR, H } from './layout.js';
import { HOTELS } from './config.js';
import { rr, box, disc, oval, poly, line, rnd, halo, conifer } from './hotel-art.js';

const { x0: X0, x1: X1, top: TOP, ground: GROUND } = BUILDING;
export const ICE = new Set(['ice']);

// The Snowglass's colours.
const ICE_FACE = '#d8eaf3'; // a clear ice block, lit from inside
const ICE_DEEP = '#a9c9dc';
const ICE_EDGE = '#f3f9fc';
const SNOW = '#fbfcfd';
const SNOW_SHADE = '#dfe8ef';
const GLINT = '#ffffff';
const FUR = '#c8b49a'; // reindeer hides and the door's curtain
const LAMP = '#f6d48a';

// The centre lift, from config (the layout reads the same numbers).
const shaftOf = () => {
  const [x0, x1] = HOTELS.ice.shaft;
  return { x0, x1, cx: (x0 + x1) / 2 };
};
// Where the slides run: just outside each outer wall.
const CHUTE = { left: X0 - 8, right: X1 + 8, w: 12 };
// The dome's height above the eaves.
const DOME = 46;
const domeY = (x) => {
  const u = (x - (X0 - 10)) / (X1 - X0 + 20);
  return TOP + 2 - Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * DOME;
};

// Where an ice slide leaves the top floor, for the renderer: Maggie goes out
// through the wall, down the chute and back in at the street.
export function slideX(fromX) {
  return fromX < W / 2 ? CHUTE.left : CHUTE.right;
}

// ------------------------------------------------------------ backdrop

export function backdrop(ctx) {
  // The frozen bay at the top of the map: far white hills, a band of snowy
  // spruce, and the flat ice of the bay running out on both sides.
  ctx.fillStyle = '#e3ecf2';
  ctx.beginPath();
  ctx.moveTo(0, 98);
  ctx.quadraticCurveTo(70, 52, 150, 80);
  ctx.quadraticCurveTo(230, 104, 300, 66);
  ctx.quadraticCurveTo(350, 44, W, 72);
  ctx.lineTo(W, TOP + 40);
  ctx.lineTo(0, TOP + 40);
  ctx.closePath();
  ctx.fill();
  for (const [x, top, half] of [[10, 70, 14], [44, 84, 12], [118, 78, 13], [258, 80, 13], [330, 66, 14], [372, 78, 12]]) conifer(ctx, x, top, TOP + 30, half, '#9fb6c4', true);
  for (const [x, top, half] of [[-2, 104, 14], [28, 112, 12], [362, 108, 13], [392, 100, 14]]) conifer(ctx, x, top, TOP + 60, half, '#7f99a8', true);
  // The bay's ice down both sides, with a fishing hole and a far hut.
  for (const x of [0, X1]) {
    const w = x ? W - X1 : X0;
    box(ctx, x, TOP + 40, w, GROUND - TOP - 40, '#e9f1f6');
    for (let y = TOP + 70; y < GROUND; y += 80) box(ctx, x, y + rnd(y, x) * 20, w, 1, '#d6e3ec');
    box(ctx, x, GROUND, w, H - BOTTOM_BAR - GROUND, SNOW);
    box(ctx, x, GROUND, w, 1.4, SNOW_SHADE);
  }
}

// ------------------------------------------------------------ moving parts

// Each frame, behind the still picture: the northern lights over the dome,
// two soft curtains, green and violet, rippling slowly. t is seconds, 0
// with motion off.
export function sky(ctx, key, t = 0) {
  const curtain = (y, amp, colour, alpha, ph, sp) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, colour);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const x = (i / 24) * W, yy = y + Math.sin(i * 0.55 + ph + t * sp) * amp - 22;
      if (i) ctx.lineTo(x, yy);
      else ctx.moveTo(x, yy);
    }
    for (let i = 24; i >= 0; i--) {
      const x = (i / 24) * W, yy = y + Math.sin(i * 0.55 + ph + 0.8 + t * sp * 1.2) * amp * 0.7 + 22;
      ctx.lineTo(x, yy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  curtain(52, 9, '#7fd0a8', 0.45, 0, 0.35);
  curtain(34, 7, '#a98fd6', 0.32, 2, 0.28);
}

// Each frame, over the still picture: a few glints running down the slides
// and twinkling on the tower.
export function front(ctx, key, t = 0) {
  const top = TOP + (GROUND - TOP) * 0.15;
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? CHUTE.right : CHUTE.left;
    const u = t ? (t * 0.12 + i * 0.27) % 1 : 0.2 + i * 0.2;
    const y = top + (GROUND - 40 - top) * u;
    const a = Math.sin(u * Math.PI);
    disc(ctx, side, y, 3.4 * a, `rgba(255,255,255,${0.35 * a})`);
    disc(ctx, side, y, 1.1, `rgba(255,255,255,${0.8 * a})`);
  }
  const S = shaftOf();
  for (let i = 0; i < 3; i++) {
    const a = t ? Math.max(0, Math.sin(t * 1.1 + i * 2.1)) : i === 1 ? 1 : 0;
    if (a < 0.05) continue;
    const x = S.x0 + 8 + rnd(i, 61) * (S.x1 - S.x0 - 16), y = TOP - 40 - rnd(i, 62) * 30;
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * a})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 3.5 * a, y);
    ctx.lineTo(x + 3.5 * a, y);
    ctx.moveTo(x, y - 3.5 * a);
    ctx.lineTo(x, y + 3.5 * a);
    ctx.stroke();
  }
}

// ------------------------------------------------------------ roofs

// The dome's and the tower's top edge, for the season styles.
export function roofLine() {
  const S = shaftOf();
  const pts = [];
  for (let x = X0 - 10; x < S.x0 - 6; x += 22) pts.push([x, domeY(x) - 4]);
  pts.push([S.x0 - 6, TOP - 60], [S.cx, TOP - 96], [S.x1 + 6, TOP - 60]);
  for (let x = S.x1 + 16; x <= X1 + 10; x += 22) pts.push([x, domeY(x) - 4]);
  pts.push([X1 + 10, TOP + 2]);
  return pts;
}

export function roof(ctx, key, C) {
  const S = shaftOf();
  // The dome: a low half-round of snow blocks laid in courses, lit on top,
  // a band of blue ice along the eaves in the roof colour.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(X0 - 10, TOP + 3);
  for (let x = X0 - 10; x <= X1 + 10; x += 4) ctx.lineTo(x, domeY(x));
  ctx.lineTo(X1 + 10, TOP + 3);
  ctx.closePath();
  ctx.fillStyle = '#eef4f8';
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = '#c3d4e0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  ctx.clip();
  const shadeG = ctx.createLinearGradient(X0, 0, X1, 0);
  shadeG.addColorStop(0, 'rgba(120,150,175,0.16)');
  shadeG.addColorStop(0.45, 'rgba(120,150,175,0)');
  shadeG.addColorStop(1, 'rgba(120,150,175,0.2)');
  box(ctx, X0 - 10, TOP - DOME, X1 - X0 + 20, DOME + 4, shadeG);
  for (let row = 0, y = TOP - 4; y > TOP - DOME; y -= 9, row++) {
    box(ctx, X0 - 10, y + 8, X1 - X0 + 20, 1, '#cddbe5');
    ctx.fillStyle = '#cddbe5';
    for (let x = X0 - 10 + (row % 2) * 11; x < X1 + 10; x += 22) ctx.fillRect(x, y, 1, 8);
  }
  ctx.restore();
  box(ctx, X0 - 10, TOP - 3, X1 - X0 + 20, 5, C.roof);
  box(ctx, X0 - 10, TOP - 3, X1 - X0 + 20, 1.2, shade(C.roof, 0.25));
  for (let x = X0 - 6; x < X1 + 8; x += 9) poly(ctx, [[x, TOP + 2], [x + 3, TOP + 2], [x + 1.5, TOP + 6 + rnd(x, 3) * 5]], ICE_EDGE);
  // The ice tower over the lift: clear blocks, a lit window, a pointed cap
  // in the roof colour and a lantern on top.
  const tx = S.x0 - 4, tw = S.x1 - S.x0 + 8, ty = TOP - 60;
  box(ctx, tx, ty, tw, TOP - ty, ICE_FACE);
  for (let y = ty + 10, row = 0; y < TOP; y += 10, row++) {
    box(ctx, tx, y, tw, 1, ICE_DEEP);
    for (let x = tx + (row % 2) * 10 + 10; x < tx + tw; x += 20) box(ctx, x, y - 10, 1, 10, ICE_DEEP);
  }
  box(ctx, tx, ty, 2, TOP - ty, ICE_EDGE);
  box(ctx, tx + tw - 3, ty, 3, TOP - ty, shade(ICE_FACE, -0.1));
  rr(ctx, S.cx - 7, ty + 12, 14, 20, 7, '#f7dfa0');
  box(ctx, S.cx - 0.5, ty + 12, 1, 20, ICE_FACE);
  poly(ctx, [[tx - 5, ty + 1], [S.cx, TOP - 96], [tx + tw + 5, ty + 1]], C.roof);
  poly(ctx, [[tx - 5, ty + 1], [S.cx, TOP - 96], [S.cx - 3, ty + 1]], shade(C.roof, 0.14));
  box(ctx, tx - 5, ty - 1, tw + 10, 3, shade(C.roof, -0.2));
  halo(ctx, S.cx, TOP - 100, 8);
  disc(ctx, S.cx, TOP - 100, 3, '#fff1c4');
}

// ------------------------------------------------------------ walls

export function wall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L) {
  // Clear ice blocks above (lit from inside, a little deeper at the
  // joints), a bench of packed snow below with a carved frieze of little
  // snowflakes, and a soft frost along the ceiling.
  const w = x1 - x0, h = y1 - y0;
  const wh = Math.min(f === 0 ? 50 : 34, Math.round(h * (f === 0 ? 0.24 : 0.3)));
  const wy = y1 - wh;
  box(ctx, x0, y0, w, h, base);
  if (paper) box(ctx, x0, y0, w, wy - y0, paper);
  else {
    const face = mix(base, ICE_FACE, 0.5);
    box(ctx, x0, y0, w, wy - y0, face);
    for (let y = y0 + 4, row = 0; y < wy - 2; y += 17, row++) {
      box(ctx, x0, y, w, 1.2, shade(face, -0.1));
      box(ctx, x0, y + 1.2, w, 0.8, shade(face, 0.08));
      for (let x = x0 + (row % 2) * 17 + 6; x < x1 - 2; x += 34) {
        box(ctx, x, y, 1.2, Math.min(17, wy - y), shade(face, -0.08));
        // A faint cloud frozen in the block.
        if (rnd(x + row, f) > 0.55) oval(ctx, x + 14, y + 9, 6, 2.4, 'rgba(255,255,255,0.4)', 0.2);
      }
    }
  }
  const bench = mix(base, SNOW, 0.6);
  box(ctx, x0, wy, w, wh, bench);
  box(ctx, x0, wy, w, 3, shade(bench, -0.08));
  box(ctx, x0, wy + 3, w, 1, SNOW);
  for (let x = x0 + 14; x < x1 - 8; x += 28) {
    const cy = wy + wh / 2 + 1;
    ctx.strokeStyle = shade(bench, -0.12);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      ctx.moveTo(x - Math.cos(a) * 4, cy - Math.sin(a) * 4);
      ctx.lineTo(x + Math.cos(a) * 4, cy + Math.sin(a) * 4);
    }
    ctx.stroke();
  }
  // Frost along the ceiling.
  const fr = ctx.createLinearGradient(0, y0, 0, y0 + 14);
  fr.addColorStop(0, 'rgba(255,255,255,0.7)');
  fr.addColorStop(1, 'rgba(255,255,255,0)');
  box(ctx, x0, y0, w, 14, fr);
}

// ------------------------------------------------------------ lift shaft

export function shaft(ctx, key, C, L) {
  // The lift runs up a column of clear ice: big frosted panes, deeper at
  // the edges, an arch of carved ice over each landing.
  const S = L?.shaft || shaftOf();
  const x = S.x0, w = S.x1 - S.x0, h = GROUND - TOP;
  box(ctx, x, TOP, w, h, '#c6dfeb');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(70,110,140,0.22)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(70,110,140,0.22)');
  box(ctx, x, TOP, w, h, g);
  for (let y = TOP + 26; y < GROUND; y += 34) {
    box(ctx, x, y, w, 1, 'rgba(90,130,160,0.22)');
    box(ctx, x, y + 1, w, 0.8, 'rgba(255,255,255,0.4)');
  }
  for (let i = 0; i < 10; i++) oval(ctx, x + 8 + rnd(i, 71) * (w - 16), TOP + 30 + rnd(i, 72) * (h - 60), 7, 2.2, 'rgba(255,255,255,0.35)', 0.4);
  box(ctx, x, TOP, 3, h, ICE_EDGE);
  box(ctx, x + w - 3, TOP, 3, h, ICE_DEEP);
  for (let f = 0; f <= L.floors; f++) {
    const fy = L.floorY[f];
    ctx.strokeStyle = ICE_EDGE;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 5, fy);
    ctx.lineTo(x + 5, fy - 46);
    ctx.arc(S.cx, fy - 46, S.cx - x - 5, Math.PI, 0);
    ctx.lineTo(x + w - 5, fy);
    ctx.stroke();
    rr(ctx, x - 2, fy - 3, w + 4, 5, 1.5, ICE_DEEP);
    box(ctx, x - 2, fy - 3, w + 4, 1, ICE_EDGE);
  }
}

// ------------------------------------------------------------ floors

export function slabs(ctx, key, C, L) {
  const S = L.shaft || shaftOf();
  // Little icicles under each slab, between the doors.
  for (let f = 1; f <= L.floors; f++) {
    const y = L.floorY[f] + 7;
    for (const [a, b] of [[X0 + 4, S.x0 - 2], [S.x1 + 2, X1 - 4]]) {
      for (let x = a + 4 + rnd(f, a) * 8; x < b - 3; x += 9 + rnd(x, f) * 9) {
        const len = 3 + rnd(x, f + 1) * 6;
        poly(ctx, [[x - 1.6, y], [x + 1.6, y], [x, y + len]], 'rgba(236,246,252,0.95)');
        box(ctx, x - 0.6, y, 0.8, len * 0.6, GLINT);
      }
    }
  }
  // An ice candle on the wall each side of the lift, on every floor but the
  // top one, where the warming hut stands beside it.
  for (let f = 0; f < L.floors; f++) {
    const top = L.floorTop[f];
    for (const x of [S.x0 - 12, S.x1 + 12]) {
      if (f === 0 && x > S.x1) continue; // the toolbox hangs there in the lobby
      const ly = top + 24;
      halo(ctx, x, ly, 12);
      rr(ctx, x - 4, ly - 2, 8, 10, 2, 'rgba(225,240,248,0.9)');
      oval(ctx, x, ly + 1, 1.8, 3, '#ffd77a');
      box(ctx, x - 6, ly + 8, 12, 2.4, ICE_DEEP);
    }
  }
  // The openings in each outer wall on the top floor, where the slides
  // start.
  for (const k of L.links || []) {
    if (k.kind !== 'slide') continue;
    const y1 = L.floorY[k.f0], left = k.x < W / 2;
    const ox = left ? X0 : X1 - 12;
    ctx.fillStyle = '#5f7f99';
    ctx.beginPath();
    ctx.moveTo(ox, y1);
    ctx.lineTo(ox, y1 - 34);
    ctx.quadraticCurveTo(ox + 6, y1 - 46, ox + 12, y1 - 34);
    ctx.lineTo(ox + 12, y1);
    ctx.closePath();
    ctx.fill();
    // Night sky through the opening, and an arch of ice blocks around it.
    disc(ctx, ox + 6, y1 - 26, 1, '#fff');
    disc(ctx, ox + 4, y1 - 14, 0.8, '#fff');
    ctx.strokeStyle = ICE_EDGE;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ox - 1, y1);
    ctx.lineTo(ox - 1, y1 - 34);
    ctx.quadraticCurveTo(ox + 6, y1 - 48, ox + 13, y1 - 34);
    ctx.lineTo(ox + 13, y1);
    ctx.stroke();
    // A little sign: a slide going down.
    const sx = ox + 6, sy = y1 - 62;
    rr(ctx, sx - 7, sy, 14, 12, 3, '#5f7f99');
    line(ctx, left ? [[sx + 4, sy + 3], [sx - 4, sy + 9]] : [[sx - 4, sy + 3], [sx + 4, sy + 9]], '#f3f9fc', 1.6);
    poly(ctx, left ? [[sx - 5, sy + 9], [sx - 1, sy + 9.6], [sx - 4.4, sy + 5]] : [[sx + 5, sy + 9], [sx + 1, sy + 9.6], [sx + 4.4, sy + 5]], '#f3f9fc');
  }
}

// Under the lobby, when no floor style has been bought: big squares of
// packed snow with frosted joints, and a reindeer hide in the middle.
export function floor(ctx, key, C, y0, y1) {
  const w = X1 - X0;
  box(ctx, X0, y0, w, y1 - y0, '#e6eff5');
  for (let x = X0; x < X1; x += 24) box(ctx, x, y0, 1, y1 - y0, '#cfdde7');
  for (let y = y0 + 10; y < y1; y += 10) box(ctx, X0, y, w, 1, '#d6e2eb');
  box(ctx, X0, y0, w, 1.6, 'rgba(255,255,255,0.6)');
}

// ------------------------------------------------------------ doors

export function doorFrame(ctx, key, d, flat) {
  if (!flat) return false;
  // Two posts of clear ice and a lintel block with a snowflake carved in it.
  const w = d.x1 - d.x0, h = d.y1 - d.y0;
  rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 4, 'rgba(70,110,140,0.12)');
  for (const px of [d.x0 - 6, d.x1 + 1]) {
    rr(ctx, px, d.y0 - 4, 5, h + 4, 1.5, ICE_FACE);
    box(ctx, px, d.y0 - 4, 1.4, h + 4, ICE_EDGE);
    box(ctx, px + 4, d.y0 - 4, 1, h + 4, ICE_DEEP);
  }
  box(ctx, d.x0 - 1.4, d.y0 - 1.4, w + 2.8, h + 1.4, 'rgba(70,110,140,0.18)');
  rr(ctx, d.x0 - 10, d.y0 - 12, w + 20, 8, 2, ICE_FACE);
  box(ctx, d.x0 - 10, d.y0 - 12, w + 20, 1.4, ICE_EDGE);
  box(ctx, d.x0 - 10, d.y0 - 5, w + 20, 1, ICE_DEEP);
  const cx = (d.x0 + d.x1) / 2, cy = d.y0 - 8;
  ctx.strokeStyle = ICE_DEEP;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI;
    ctx.moveTo(cx - Math.cos(a) * 3, cy - Math.sin(a) * 3);
    ctx.lineTo(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3);
  }
  ctx.stroke();
  return true;
}

// ------------------------------------------------------------ lamps

// Between neighbouring rooms the lift stands (the ice candles beside it are
// painted with the slabs), so no ceiling lamp anywhere.
export function lamp() {
  return true;
}

// ------------------------------------------------------------ entrance

export function entrance(ctx, key, g) {
  // A round arch of ice blocks with a reindeer hide hung as the door, and
  // an ice lantern over it.
  const x = X0 + 2, w = 32, h = 86, top = g - h;
  ctx.fillStyle = ICE_FACE;
  ctx.beginPath();
  ctx.moveTo(x - 4, g);
  ctx.lineTo(x - 4, top + 14);
  ctx.quadraticCurveTo(x - 4, top - 6, x + w / 2, top - 8);
  ctx.quadraticCurveTo(x + w + 4, top - 6, x + w + 4, top + 14);
  ctx.lineTo(x + w + 4, g);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    line(ctx, [[x + w / 2 + Math.cos(a) * 15, top + 14 + Math.sin(a) * 19], [x + w / 2 + Math.cos(a) * 21, top + 14 + Math.sin(a) * 23]], ICE_DEEP, 1);
  }
  ctx.fillStyle = FUR;
  ctx.beginPath();
  ctx.moveTo(x + 1, g);
  ctx.lineTo(x + 1, top + 15);
  ctx.quadraticCurveTo(x + 1, top + 1, x + w / 2, top - 1);
  ctx.quadraticCurveTo(x + w - 1, top + 1, x + w - 1, top + 15);
  ctx.lineTo(x + w - 1, g);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(FUR, -0.14);
  for (let xx = x + 6; xx < x + w - 3; xx += 5) ctx.fillRect(xx, top + 4, 0.9, h - 6);
  for (let i = 0; i < 8; i++) disc(ctx, x + 6 + rnd(i, 81) * (w - 12), top + 10 + rnd(i, 82) * (h - 20), 1.4, shade(FUR, 0.18));
  box(ctx, x + w / 2 - 0.5, top + 8, 1, h - 8, shade(FUR, -0.28));
  const lx = x + w / 2, ly = top - 18;
  halo(ctx, lx, ly + 3, 12);
  rr(ctx, lx - 4, ly - 4, 8, 11, 2.4, 'rgba(225,240,248,0.95)');
  oval(ctx, lx, ly + 2, 1.8, 3, '#ffd77a');
}

// ------------------------------------------------------------ lobby

// The lobby clock and the little window sit by the stations on the far
// side of the lift (the layout's clockX and the linen closet), drawn by
// hotel-art.js. Here: a carved ice relief over the desk, a polar bear
// under the moon, and once the lobby is done up a row of ice candles along
// its shelf.
export function lobby(ctx, key, C, L, o = {}) {
  const top = L.floorTop[0];
  const bx = 28, bw = 76, by = top + 6, bh = 30;
  rr(ctx, bx + 1.5, by + 1.5, bw, bh, 4, 'rgba(70,110,140,0.14)');
  rr(ctx, bx, by, bw, bh, 4, ICE_FACE);
  box(ctx, bx + 2, by + 1, bw - 4, 1.4, ICE_EDGE);
  // The moon, then the bear walking.
  disc(ctx, bx + 60, by + 10, 5.4, shade(ICE_FACE, -0.16));
  disc(ctx, bx + 62, by + 9, 4.4, ICE_FACE);
  const bear = shade(ICE_FACE, -0.22);
  oval(ctx, bx + 32, by + 19, 15, 6.4, bear);
  disc(ctx, bx + 47, by + 15, 4.6, bear);
  oval(ctx, bx + 51, by + 16.4, 2.6, 1.8, bear);
  disc(ctx, bx + 45, by + 11, 1.4, bear);
  for (const lx of [21, 27, 37, 43]) rr(ctx, bx + lx - 1.8, by + 21, 3.6, 7, 1.4, bear);
  box(ctx, bx + 4, by + 27.5, bw - 8, 1, ICE_DEEP);
  if (o.lit) {
    for (let i = 0; i < 5; i++) {
      const px = bx + 6 + i * ((bw - 12) / 4), py = by + bh + 7;
      disc(ctx, px, py, 4.2, 'rgba(255,228,160,0.3)');
      rr(ctx, px - 2.4, py - 2, 4.8, 5.4, 1.2, 'rgba(232,244,250,0.9)');
      oval(ctx, px, py, 1, 1.8, '#ffd77a');
    }
  }
}

// The view from the little window over the linen closet (the frame and the
// sky are hotel-art.js's): the frozen bay under the lights.
export const transomFrame = () => ICE_DEEP;
export function transomView(ctx, key, x, y, w, h) {
  const g = y + h;
  box(ctx, x, y, w, h, 'rgba(40,52,84,0.75)');
  oval(ctx, x + w / 2, y + 7, w * 0.6, 3.4, 'rgba(127,208,168,0.6)', -0.1);
  box(ctx, x, g - 5, w, 5, '#e9f1f6');
  for (const [px, ph] of [[8, 12], [16, 9], [44, 11]]) poly(ctx, [[x + px, g - 5 - ph], [x + px - 4, g - 4], [x + px + 4, g - 4]], '#5f7f99');
  rr(ctx, x + 26, g - 10, 9, 6, 1, '#c96f5a');
}

// The lobby clock's case: a round block of clear ice, frost round the rim.
export function clock(ctx, key, cx, cy) {
  disc(ctx, cx + 1, cy + 1.5, 14, 'rgba(70,110,140,0.14)');
  disc(ctx, cx, cy, 13.4, ICE_DEEP);
  disc(ctx, cx, cy, 12, ICE_FACE);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 10.4, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
  disc(ctx, cx, cy, 8, '#fbf6ea');
}

// ------------------------------------------------------------ outside

export function outside(ctx, key, C, L) {
  // Packed snow up both outer walls, drifts at the foot, and the two ice
  // slides running down the outside from the top floor to the street.
  for (const [x, w] of [[X0 - 5, 5], [X1, 5]]) {
    box(ctx, x, TOP, w, GROUND - TOP, SNOW_SHADE);
    box(ctx, x + (x < W / 2 ? 0 : w - 1), TOP, 1, GROUND - TOP, SNOW);
  }
  for (const k of L.links || []) {
    if (k.kind !== 'slide') continue;
    const left = k.x < W / 2, cx = left ? CHUTE.left : CHUTE.right, dir = left ? -1 : 1;
    const y0 = L.floorY[k.f0] - 6, y1 = GROUND - 14;
    const wall = left ? X0 : X1;
    // Its struts, frozen to the wall.
    for (let y = y0 + 60; y < y1 - 20; y += 96) {
      line(ctx, [[wall, y - 8], [cx, y]], ICE_DEEP, 2.4);
      line(ctx, [[wall, y + 10], [cx, y]], ICE_DEEP, 1.6);
    }
    // The chute: out of the opening, straight down, then out onto the
    // street in a curl of snow.
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(wall - dir * 4, y0);
      ctx.quadraticCurveTo(cx, y0, cx, y0 + 18);
      ctx.lineTo(cx, y1);
      ctx.quadraticCurveTo(cx, GROUND - 2, wall - dir * 6, GROUND - 3);
    };
    ctx.lineCap = 'round';
    path();
    ctx.strokeStyle = 'rgba(120,160,190,0.55)';
    ctx.lineWidth = CHUTE.w + 2;
    ctx.stroke();
    path();
    ctx.strokeStyle = 'rgba(214,234,244,0.95)';
    ctx.lineWidth = CHUTE.w;
    ctx.stroke();
    path();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineCap = 'butt';
    // Its run-out: a drift of snow at the foot.
    oval(ctx, cx + dir * 2, GROUND + 1, 11, 4, SNOW);
  }
  // Drifts along the street, and icicles off the eaves.
  for (const [x, rx] of [[X0 + 50, 18], [X1 - 44, 16]]) oval(ctx, x, GROUND + 2, rx, 3, SNOW);
}
