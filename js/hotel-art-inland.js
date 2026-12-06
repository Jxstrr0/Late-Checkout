// House art for the two hotels past the boardwalk, where the Coast Road turns
// inland. Same Crisp Gouache look as js/hotel-art.js (soft rounded shapes, no
// outlines, the muted storybook palette), and the same hooks: hotel-art.js
// hands each hook to this file for these two keys.
//
//   The Red Mesa Motor Lodge  an adobe motor lodge in red rock country: a
//                             split level under a pueblo parapet, an open roof
//                             patio under a timber ramada that carries the
//                             name board, a water tank over the lift, canyon
//                             strata in the shaft, a neon MOTEL blade sign
//   Ravenmoor Castle Inn      a castle inn: battlements and a corner turret,
//                             a round stone tower for the lift, oak panelling
//                             upstairs, torches between the doors, and a
//                             vaulted crypt under the lobby, cobwebs and all
//
// Nothing here moves a door, a station or a guest. Bought styles still go on
// top (wallpaper covers the upper wall, roof colours repaint the roofs). The
// still parts are painted once into the renderer's still picture; only the
// hawk, the bats, the sign's chasing bulbs, the torch flames and a shy ghost
// are drawn each frame.

import { shade, mix } from './style-draw.js';
import { W, BUILDING, SHAFT, BOTTOM_BAR, H } from './layout.js';
import { rr, box, disc, oval, poly, line, clipRect, rnd, halo, stones, conifer, ceilingShade } from './hotel-art.js';

const { x0: X0, x1: X1, top: TOP, ground: GROUND } = BUILDING;
export const INLAND = new Set(['canyon', 'castle']);

// The Red Mesa's colours.
const ADOBE = '#e2b48c'; // the stucco outside
const VIGA = '#8a5a3a'; // round roof beams, their ends showing
const TURQ = '#3f9a9a';
const SAND = '#ecd3a8';
const PATIO = TOP + 50; // the roof patio's floor (the split level's last half floor)
// Ravenmoor's colours.
const STONE = ['#d4ced8', '#c9c2cf', '#dcd7df', '#c1bac7'];
const MORTAR = '#aba4b2';
const DARK = ['#8e8696', '#847c8c', '#968e9e', '#7c7484']; // the crypt
const DARK_MORTAR = '#6a6371';
const OAK = '#6a4c38';
const IRON = '#3f3a42';

// Positions the still picture records for the parts drawn each frame (the
// torches between Ravenmoor's doors, the Red Mesa's blade sign), so the
// per-frame flames and bulbs land on them.
const marks = { torches: [], sign: null, ground: GROUND };

// ------------------------------------------------------------ backdrop

const mesa = (ctx, x0, x1, top, base, tone) => {
  poly(ctx, [[x0, base], [x0 + 7, top + 4], [x0 + 12, top], [x1 - 12, top], [x1 - 7, top + 4], [x1, base]], tone);
  box(ctx, x0 + 12, top, x1 - x0 - 24, 1.4, shade(tone, 0.1));
  // Its rock in bands.
  ctx.fillStyle = shade(tone, -0.06);
  for (let y = top + 9, i = 0; y < base; y += 7 + rnd(i, x0) * 6, i++) ctx.fillRect(x0 + 6, y, x1 - x0 - 12, 1.2);
};

function saguaro(ctx, x, base, h, tone) {
  rr(ctx, x - 3.4, base - h, 6.8, h, 3.4, tone);
  rr(ctx, x - 11, base - h * 0.62, 5.4, h * 0.3, 2.7, tone);
  rr(ctx, x - 11, base - h * 0.4, 10, 5, 2.5, tone);
  rr(ctx, x + 5.6, base - h * 0.78, 5.4, h * 0.34, 2.7, tone);
  rr(ctx, x + 1, base - h * 0.5, 10, 5, 2.5, tone);
  ctx.fillStyle = shade(tone, -0.14);
  for (const dx of [-1.4, 1]) ctx.fillRect(x + dx, base - h + 3, 0.7, h - 5);
  disc(ctx, x, base - h + 1.5, 1.6, '#f3c3c7'); // a flower on top
}

export function backdrop(ctx, key) {
  if (key === 'canyon') {
    // Red rock country: far mesas in the haze, a butte and a lone spire
    // nearer, all seen over the roof and through the open roof patio; the
    // desert floor at the foot, a saguaro by the far corner.
    mesa(ctx, -20, 130, 82, 190, '#ecc8b2');
    mesa(ctx, 226, 420, 76, 190, '#ecc8b2');
    mesa(ctx, 54, 196, 100, 190, '#dca184');
    mesa(ctx, 240, 336, 94, 190, '#d4967a');
    rr(ctx, 205, 86, 13, 110, 4, '#cf8f72');
    box(ctx, 203, 85, 17, 4, '#c48469');
    box(ctx, 0, 150, W, GROUND - 150, SAND);
    box(ctx, 0, 150, W, 1, shade(SAND, 0.08));
    for (const x of [0, X1]) {
      box(ctx, x, GROUND, 16, H - BOTTOM_BAR - GROUND, '#e2c393');
      box(ctx, x, GROUND, 16, 1.2, shade('#e2c393', 0.12));
      for (let i = 0; i < 5; i++) disc(ctx, x + 2 + rnd(i, x + 4) * 12, GROUND + 4 + rnd(i, x + 5) * 12, 0.9, '#c9a878');
    }
    saguaro(ctx, 383, GROUND, 112, '#7f9a72');
    oval(ctx, 5, GROUND - 3, 6, 4, '#b98a6a');
    oval(ctx, 8, GROUND - 5, 3, 2, '#c99a7a');
    return;
  }
  // Ravenmoor: moorland hills under a pale sky, a ruined tower on the far
  // ridge, pines dark against the walls down both sides to the street.
  marks.torches = [];
  oval(ctx, 60, 128, 120, 36, '#b9b8cc');
  oval(ctx, 330, 124, 140, 32, '#b9b8cc');
  oval(ctx, 196, 138, 150, 30, '#a9a9c0');
  rr(ctx, 56, 86, 11, 28, 1, '#a3a2b9');
  for (let i = 0; i < 3; i++) box(ctx, 56 + i * 4, 83, 2.6, 4, '#a3a2b9');
  box(ctx, 60, 92, 2.4, 4, '#8f8ea6');
  for (const [x, top, half] of [[8, 330, 14], [382, 320, 15], [-2, 380, 12], [392, 372, 12]]) conifer(ctx, x, top, 526, half, '#6f7a74');
  for (const [x, top, half] of [[6, 420, 11], [386, 410, 11]]) conifer(ctx, x, top, 526, half, '#5d6862');
}

// ------------------------------------------------------------ moving parts

// Each frame, behind the still picture: a red-tailed hawk circling over the
// mesas, or bats flitting over the battlements. t is seconds, 0 with motion
// off.
export function sky(ctx, key, t = 0) {
  if (key === 'canyon') {
    const hawk = (cx, cy, r, sp, ph, s) => {
      const a = t * sp + ph;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.28;
      const flap = t ? Math.sin(t * 2.2 + ph) * 0.8 : 0;
      ctx.fillStyle = '#7d5a48';
      ctx.beginPath();
      ctx.moveTo(x - 9 * s, y - 1.5 * s + flap);
      ctx.quadraticCurveTo(x - 4 * s, y - 3.4 * s, x, y);
      ctx.quadraticCurveTo(x + 4 * s, y - 3.4 * s, x + 9 * s, y - 1.5 * s + flap);
      ctx.quadraticCurveTo(x + 4 * s, y - 1.6 * s, x, y + 1.6 * s);
      ctx.quadraticCurveTo(x - 4 * s, y - 1.6 * s, x - 9 * s, y - 1.5 * s + flap);
      ctx.fill();
      poly(ctx, [[x - 1.4 * s, y + 1], [x + 1.4 * s, y + 1], [x, y + 4 * s]], '#a65d43');
    };
    hawk(262, 84, 30, 0.42, 0.6, 1);
    hawk(120, 78, 18, -0.3, 2.4, 0.7);
    return;
  }
  const bat = (x, y, s, ph) => {
    const f = t ? Math.sin(t * 13 + ph) : 0.4;
    ctx.fillStyle = '#4b4356';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 4 * s, y - (3 + f * 3) * s, x - 8 * s, y - f * 3 * s);
    ctx.quadraticCurveTo(x - 4.5 * s, y + 0.5 * s, x, y + 1.6 * s);
    ctx.quadraticCurveTo(x + 4.5 * s, y + 0.5 * s, x + 8 * s, y - f * 3 * s);
    ctx.quadraticCurveTo(x + 4 * s, y - (3 + f * 3) * s, x, y);
    ctx.fill();
    disc(ctx, x, y + 0.4 * s, 1.6 * s, '#4b4356');
  };
  const d = (k, sp = 0.6) => (t ? Math.sin(t * sp + k) : Math.sin(k));
  bat(104 + d(0) * 22, 82 + d(1.3, 1.7) * 5, 0.9, 0);
  bat(128 + d(2, 0.5) * 16, 76 + d(0.4, 1.4) * 4, 0.7, 1.7);
  bat(270 + d(4, 0.7) * 20, 86 + d(3, 1.9) * 5, 0.8, 3.1);
}

// Each frame, over the still picture.
export function front(ctx, key, t = 0) {
  if (key === 'canyon') {
    // The bulbs round the blade sign chase each other down to the arrow.
    const s = marks.sign;
    if (!s) return;
    const step = t ? Math.floor(t * 6) : 0;
    let i = 0;
    for (let y = s.y + 4; y < s.y + s.h - 4; y += 7, i++) {
      for (const x of [s.x + 1.6, s.x + s.w - 1.6]) {
        const on = !t || (i + step) % 3 !== 0;
        if (on) disc(ctx, x, y, 2.4, 'rgba(255,214,130,0.35)');
        disc(ctx, x, y, 1.05, on ? '#ffe7a8' : '#9c7f5a');
      }
    }
    const lit = !t || step % 4 !== 3;
    const ax = s.x + s.w / 2, ay = s.y + s.h + 3;
    if (lit) disc(ctx, ax, ay + 4, 8, 'rgba(240,130,110,0.28)');
    poly(ctx, [[ax - 6, ay], [ax + 6, ay], [ax, ay + 9]], lit ? '#f39a86' : '#9c6a60');
    return;
  }
  // Torch flames between the doors, licking and leaning.
  for (const [k, p] of marks.torches.entries()) {
    const f = (a) => (t ? 1 + Math.sin(t * (8 + a) + k * 1.7) * 0.16 + Math.sin(t * (15 + a) + k) * 0.08 : 1);
    const lean = t ? Math.sin(t * 4 + k * 2.3) * 1.1 : 0;
    disc(ctx, p.x, p.y - 4, 10 * f(0), 'rgba(246,190,96,0.16)');
    const flame = (h, w, c, l) => {
      ctx.beginPath();
      ctx.moveTo(p.x - w, p.y);
      ctx.quadraticCurveTo(p.x - w, p.y - h * 0.6, p.x + l, p.y - h);
      ctx.quadraticCurveTo(p.x + w, p.y - h * 0.6, p.x + w, p.y);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    };
    flame(9 * f(1), 3.2, '#e8894a', lean);
    flame(6.5 * f(2), 2.2, '#f6c35a', lean * 0.7);
    flame(3.4 * f(3), 1.1, '#fff3cf', 0);
  }
  // Now and then a small ghost peeks out of the turret's window and ducks
  // back in (never with motion off).
  if (!t) return;
  const u = (t % 23) / 23;
  const show = u < 0.2 ? Math.sin((u / 0.2) * Math.PI) : 0;
  if (show <= 0.01) return;
  const gx = SHAFT.cx + 1, gy = TOP - 16 - show * 8;
  ctx.globalAlpha = 0.85 * show;
  ctx.fillStyle = '#f7f5fb';
  ctx.beginPath();
  ctx.moveTo(gx - 6, gy + 9);
  ctx.lineTo(gx - 6, gy);
  ctx.arc(gx, gy, 6, Math.PI, 0);
  ctx.lineTo(gx + 6, gy + 9);
  for (let i = 0; i < 3; i++) ctx.quadraticCurveTo(gx + 4 - i * 4, gy + 6 + (i % 2) * 2, gx + 2 - i * 4, gy + 9);
  ctx.closePath();
  ctx.fill();
  disc(ctx, gx - 2.2, gy - 0.5, 1, '#4b4356');
  disc(ctx, gx + 2.2, gy - 0.5, 1, '#4b4356');
  oval(ctx, gx, gy + 3, 1.2, 1.5, '#4b4356');
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ roofs

export function roofLine(key) {
  if (key === 'canyon') return [[X0 - 6, TOP - 12], [46, TOP - 12], [46, TOP - 20], [96, TOP - 20], [96, TOP - 12], [150, TOP - 12], [150, TOP - 16], [316, TOP - 16], [316, TOP - 6], [X1 + 4, TOP - 6]];
  return [[X0 - 13, TOP - 26], [X0 + 2, TOP - 46], [X0 + 17, TOP - 26], [X0 + 17, TOP - 22], [SHAFT.x0 - 4, TOP - 22], [SHAFT.x0 - 4, TOP - 40], [SHAFT.x1 + 4, TOP - 40]];
}

// One merlon row (the square teeth along a castle's top).
function merlons(ctx, x0, x1, y, h, tone, step = 16, tooth = 10) {
  for (let x = x0; x + tooth <= x1 + 0.5; x += step) {
    box(ctx, x, y - h, tooth, h, tone);
    box(ctx, x, y - h, tooth, 1.2, shade(tone, 0.12));
    box(ctx, x + tooth - 1.4, y - h, 1.4, h, shade(tone, -0.1));
  }
}

export function roof(ctx, key, C) {
  if (key === 'canyon') {
    // Over the low half: a pueblo parapet with soft corners, a step in the
    // middle, terracotta coping, a row of viga ends under it and a round
    // kiva chimney. Over the patio: no roof, only the ramada's two posts and
    // its beam (the name board hangs on it), with string lights. Over the
    // lift: the water tank on its legs.
    rr(ctx, 46, TOP - 22, 50, 14, 5, ADOBE);
    rr(ctx, X0 - 6, TOP - 14, 156 - X0, 16, 4, ADOBE);
    rr(ctx, 46, TOP - 22, 50, 3, 1.5, C.roof);
    rr(ctx, X0 - 6, TOP - 14, 52 + 6 - X0 + 2, 3, 1.5, C.roof);
    rr(ctx, 94, TOP - 14, 56, 3, 1.5, C.roof);
    box(ctx, X0 - 6, TOP + 1, 156 - X0, 1.2, 'rgba(90,50,30,0.18)');
    for (let x = X0 + 4; x < 146; x += 15) {
      disc(ctx, x, TOP - 4, 2.8, VIGA);
      disc(ctx, x - 0.5, TOP - 4.5, 1.4, shade(VIGA, 0.25));
    }
    rr(ctx, 26, TOP - 36, 18, 26, 7, ADOBE);
    rr(ctx, 29, TOP - 37, 12, 4, 2, shade(ADOBE, -0.35));
    box(ctx, 42, TOP - 32, 1.6, 18, shade(ADOBE, -0.1));
    // The ramada.
    for (const px of [156, 308]) {
      rr(ctx, px - 2.5, TOP - 14, 5, PATIO - TOP + 12, 2, VIGA);
      box(ctx, px - 2.5, TOP - 14, 1.2, PATIO - TOP + 12, shade(VIGA, 0.2));
    }
    rr(ctx, 148, TOP - 17, 168, 7, 3, VIGA);
    box(ctx, 150, TOP - 16, 164, 1.2, shade(VIGA, 0.22));
    for (let x = 152; x < 316; x += 9) disc(ctx, x, TOP - 18.5, 1.6, shade(VIGA, -0.12));
    ctx.strokeStyle = 'rgba(80,60,40,0.55)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(158, TOP - 9);
    ctx.quadraticCurveTo(232, TOP + 16, 306, TOP - 9);
    ctx.stroke();
    const bulbs = ['#ffd27a', '#f39a86', '#8fd0c8', '#fff0c2'];
    for (let i = 0; i < 11; i++) {
      const v = (i + 0.5) / 11, bx = 158 + 148 * v, by = TOP - 9 + 2 * v * (1 - v) * 25 + 2;
      disc(ctx, bx, by, 3, 'rgba(255,228,160,0.3)');
      disc(ctx, bx, by, 1.5, bulbs[i % 4]);
    }
    // The water tank.
    const cx = SHAFT.cx;
    rr(ctx, SHAFT.x0 - 3, TOP - 7, SHAFT.x1 - SHAFT.x0 + 7, 8, 3, ADOBE);
    box(ctx, SHAFT.x0 - 3, TOP - 7, SHAFT.x1 - SHAFT.x0 + 7, 1.2, shade(ADOBE, 0.12));
    for (const dx of [-15, -5, 5, 15]) box(ctx, cx + dx - 1, TOP - 20, 2, 14, shade(VIGA, -0.1));
    line(ctx, [[cx - 15, TOP - 8], [cx + 15, TOP - 19]], shade(VIGA, -0.1), 0.9);
    line(ctx, [[cx + 15, TOP - 8], [cx - 15, TOP - 19]], shade(VIGA, -0.1), 0.9);
    rr(ctx, cx - 19, TOP - 46, 38, 27, 3, '#b07d55');
    ctx.fillStyle = shade('#b07d55', -0.12);
    for (let x = cx - 15; x < cx + 18; x += 5) ctx.fillRect(x, TOP - 45, 0.9, 25);
    for (const y of [TOP - 41, TOP - 25]) box(ctx, cx - 19, y, 38, 1.8, '#5d5048');
    box(ctx, cx - 19, TOP - 46, 3, 27, 'rgba(255,255,255,0.12)');
    poly(ctx, [[cx - 22, TOP - 45], [cx, TOP - 58], [cx + 22, TOP - 45]], C.roof);
    poly(ctx, [[cx - 22, TOP - 45], [cx, TOP - 58], [cx - 4, TOP - 45]], shade(C.roof, 0.12));
    disc(ctx, cx, TOP - 58, 1.8, '#5d5048');
    return;
  }
  // Ravenmoor: battlements on a parapet, a row of corbels under them, a
  // round corner turret with a slate cone (its pennant flies from the
  // tip), and the lift's tower rising over the rest, crenellated, with an
  // arrow slit a ghost likes to look out of.
  const tone = STONE[0];
  stones(ctx, X0 - 6, TOP - 12, SHAFT.x0 - X0 + 2, 14, 7, STONE, MORTAR, 7);
  box(ctx, X0 - 6, TOP - 12, SHAFT.x0 - X0 + 2, 1.2, shade(tone, 0.1));
  merlons(ctx, X0 + 22, SHAFT.x0 - 8, TOP - 12, 10, tone);
  ctx.fillStyle = shade(tone, -0.18);
  for (let x = X0; x < SHAFT.x0 - 4; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, TOP - 1);
    ctx.lineTo(x + 6, TOP - 1);
    ctx.lineTo(x + 4.5, TOP + 3);
    ctx.lineTo(x + 1.5, TOP + 3);
    ctx.fill();
  }
  // The corner turret.
  const tx = X0 + 2;
  rr(ctx, tx - 12, TOP - 28, 24, 40, 4, tone);
  const round = ctx.createLinearGradient(tx - 12, 0, tx + 12, 0);
  round.addColorStop(0, 'rgba(70,60,90,0.18)');
  round.addColorStop(0.4, 'rgba(70,60,90,0)');
  round.addColorStop(1, 'rgba(70,60,90,0.2)');
  rr(ctx, tx - 12, TOP - 28, 24, 40, 4, round);
  rr(ctx, tx - 1.6, TOP - 16, 3.2, 11, 1.6, IRON);
  poly(ctx, [[tx - 12, TOP + 12], [tx + 12, TOP + 12], [tx, TOP + 24]], tone);
  poly(ctx, [[tx - 15, TOP - 27], [tx, TOP - 46], [tx + 15, TOP - 27]], C.roof);
  poly(ctx, [[tx - 15, TOP - 27], [tx, TOP - 46], [tx - 3, TOP - 27]], shade(C.roof, 0.14));
  box(ctx, tx - 15, TOP - 28, 30, 2, shade(C.roof, -0.2));
  box(ctx, tx - 0.6, TOP - 58, 1.2, 13, IRON);
  // The lift's tower.
  const x0 = SHAFT.x0 - 4, w = SHAFT.x1 - SHAFT.x0 + 8;
  stones(ctx, x0, TOP - 30, w, 31, 11, STONE, MORTAR, 8);
  const r2 = ctx.createLinearGradient(x0, 0, x0 + w, 0);
  r2.addColorStop(0, 'rgba(70,60,90,0.16)');
  r2.addColorStop(0.35, 'rgba(70,60,90,0)');
  r2.addColorStop(1, 'rgba(70,60,90,0.18)');
  box(ctx, x0, TOP - 30, w, 31, r2);
  merlons(ctx, x0, x0 + w, TOP - 30, 10, tone, 13.6, 8);
  box(ctx, x0 - 2, TOP - 31, w + 4, 2.4, shade(tone, -0.12));
  rr(ctx, SHAFT.cx - 3.5, TOP - 26, 7, 16, 3.5, '#3a3442');
  box(ctx, SHAFT.cx - 6, TOP - 19.5, 12, 2.6, '#3a3442');
}

// ------------------------------------------------------------ walls

// Is floor f under the street (a crypt floor)?
const below = (L, f) => !!L?.levels && L.levels[f] < 0;

export function wall(ctx, key, C, x0, x1, y0, y1, base, f, paper, L) {
  const w = x1 - x0, h = y1 - y0;
  if (key === 'canyon') {
    if (L?.split && f === L.floors) {
      // The roof patio is open to the sky: only a low adobe wall along its
      // back, a potted cactus and the Stargazers' telescope at the end.
      rr(ctx, x0, y1 - 15, w, 15, 3, ADOBE);
      rr(ctx, x0, y1 - 15, w, 2.6, 1.3, '#c8714f');
      box(ctx, x0, y1 - 4, w, 4, shade(ADOBE, -0.12));
      const tx = x1 - 22, ty = y1 - 26;
      line(ctx, [[tx, ty + 6], [tx - 6, y1 - 2]], '#5d5048', 1.2);
      line(ctx, [[tx, ty + 6], [tx + 6, y1 - 2]], '#5d5048', 1.2);
      line(ctx, [[tx, ty + 6], [tx + 1, y1 - 2]], '#5d5048', 1.2);
      ctx.save();
      ctx.translate(tx, ty + 5);
      ctx.rotate(-0.5);
      rr(ctx, -9, -2.6, 18, 5.2, 2.4, '#e9e3d6');
      box(ctx, 6, -3.2, 3.6, 6.4, '#5d5048');
      box(ctx, -9, -2.6, 2, 5.2, '#5d5048');
      ctx.restore();
      rr(ctx, x0 + 6, y1 - 12, 11, 10, 2, '#c8714f');
      rr(ctx, x0 + 8.6, y1 - 24, 6, 13, 3, '#7f9a72');
      rr(ctx, x0 + 4.4, y1 - 20, 4, 7, 2, '#7f9a72');
      return;
    }
    // Adobe plaster inside, softly mottled; a terracotta wash below with a
    // turquoise line and a band of little cream triangles on top of it;
    // round vigas across the ceiling, their ends in a row.
    box(ctx, x0, y0, w, h, base);
    const wh = Math.min(f === 0 ? 50 : 36, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    if (paper) box(ctx, x0, y0, w, wy - y0, paper);
    else {
      for (let i = 0; i < Math.round(w / 14); i++) {
        oval(ctx, x0 + rnd(i, y0) * w, y0 + 12 + rnd(i, y0 + 1) * (wy - y0 - 16), 6 + rnd(i, 3) * 8, 3 + rnd(i, 4) * 3, shade(base, rnd(i, 5) > 0.5 ? 0.03 : -0.025));
      }
    }
    const wash = mix(base, '#c8714f', 0.42);
    box(ctx, x0, wy, w, wh, wash);
    box(ctx, x0, wy - 1, w, 2.4, TURQ);
    ctx.fillStyle = '#f6e7cf';
    for (let x = x0 + 3; x < x1 - 6; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, wy + 9);
      ctx.lineTo(x + 3.5, wy + 3.4);
      ctx.lineTo(x + 7, wy + 9);
      ctx.fill();
    }
    box(ctx, x0, wy + 11, w, 1.2, shade(wash, -0.14));
    box(ctx, x0, y1 - (f === 0 ? 5 : 10), w, 5, shade(wash, -0.12));
    box(ctx, x0, y0, w, 5.5, shade(VIGA, 0.1));
    for (let x = x0 + 8; x < x1 - 4; x += 19) {
      disc(ctx, x, y0 + 6, 3.3, VIGA);
      disc(ctx, x - 0.6, y0 + 5.4, 1.6, shade(VIGA, 0.28));
    }
    ceilingShade(ctx, x0, w, y0 + 9);
    return;
  }
  // Ravenmoor.
  if (L) marks.ground = L.floorY[0];
  if (below(L, f)) {
    // The crypt: dark rough stone, vaults springing between the bays,
    // cobwebs in the corners, damp toward the floor.
    stones(ctx, x0, y0, w, h, 40 + f, DARK, DARK_MORTAR, 14);
    const bays = Math.max(1, Math.round(w / 100)), bw = w / bays;
    box(ctx, x0, y0, w, 12, shade(DARK_MORTAR, -0.12));
    for (let i = 0; i < bays; i++) {
      const cx = x0 + bw * (i + 0.5);
      ctx.fillStyle = 'rgba(40,32,48,0.28)';
      ctx.beginPath();
      ctx.moveTo(x0 + bw * i, y0);
      ctx.lineTo(x0 + bw * i, y0 + 28);
      ctx.quadraticCurveTo(x0 + bw * i + 2, y0 + 10, cx, y0 + 10);
      ctx.quadraticCurveTo(x0 + bw * (i + 1) - 2, y0 + 10, x0 + bw * (i + 1), y0 + 28);
      ctx.lineTo(x0 + bw * (i + 1), y0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,192,210,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0 + bw * i + 1, y0 + 30);
      ctx.quadraticCurveTo(x0 + bw * i + 3, y0 + 11, cx, y0 + 11);
      ctx.quadraticCurveTo(x0 + bw * (i + 1) - 3, y0 + 11, x0 + bw * (i + 1) - 1, y0 + 30);
      ctx.stroke();
    }
    const damp = ctx.createLinearGradient(0, y1 - 26, 0, y1);
    damp.addColorStop(0, 'rgba(40,50,48,0)');
    damp.addColorStop(1, 'rgba(40,50,48,0.22)');
    box(ctx, x0, y1 - 26, w, 26, damp);
    const web = (cx, cy, dir) => {
      ctx.strokeStyle = 'rgba(240,236,246,0.42)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let a = 0; a <= 4; a++) {
        const ang = (a / 4) * (Math.PI / 2);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + dir * Math.cos(ang) * 16, cy + Math.sin(ang) * 16);
      }
      for (const r of [5, 9.5, 14]) {
        for (let a = 0; a < 4; a++) {
          const a0 = (a / 4) * (Math.PI / 2), a1 = ((a + 1) / 4) * (Math.PI / 2);
          const p0 = [cx + dir * Math.cos(a0) * r, cy + Math.sin(a0) * r], p1 = [cx + dir * Math.cos(a1) * r, cy + Math.sin(a1) * r];
          ctx.moveTo(p0[0], p0[1]);
          ctx.quadraticCurveTo((p0[0] + p1[0]) / 2 - dir * 1.2, (p0[1] + p1[1]) / 2 - 1.2, p1[0], p1[1]);
        }
      }
      ctx.stroke();
    };
    web(x0 + 1, y0 + 12, 1);
    web(x1 - 1, y0 + 12, -1);
    return;
  }
  // Upstairs and the great hall: pale dressed stone, dark oak panelling to
  // the dado with a carved rail, an oak beam along the ceiling.
  if (paper) box(ctx, x0, y0, w, h, paper);
  else stones(ctx, x0, y0, w, h, 20 + f, STONE.map((s) => mix(s, base, 0.45)), mix(MORTAR, base, 0.35), 12);
  const wh = Math.min(f === 0 ? 52 : 38, Math.round(h * (f === 0 ? 0.25 : 0.3)));
  const wy = y1 - wh;
  box(ctx, x0, wy, w, wh, OAK);
  for (let x = x0 + 4; x < x1 - 14; x += 22) {
    rr(ctx, x, wy + 6, 18, wh - (f === 0 ? 13 : 18), 2, shade(OAK, 0.07));
    box(ctx, x, wy + 6, 18, 1, shade(OAK, 0.22));
    box(ctx, x + 17, wy + 6, 1, wh - (f === 0 ? 13 : 18), shade(OAK, -0.18));
  }
  box(ctx, x0, wy - 3, w, 4.5, shade(OAK, 0.12));
  box(ctx, x0, wy - 3, w, 1, shade(OAK, 0.32));
  box(ctx, x0, y0, w, 7, shade(OAK, -0.06));
  box(ctx, x0, y0 + 7, w, 1.2, shade(OAK, -0.25));
  ceilingShade(ctx, x0, w, y0 + 8.2);
}

// ------------------------------------------------------------ lift shaft

export function shaft(ctx, key, C, L) {
  const x = SHAFT.x0, w = SHAFT.x1 - SHAFT.x0, y = TOP, h = GROUND - TOP;
  const roundShade = (a, b) => {
    const g = ctx.createLinearGradient(x, 0, x + w + 4, 0);
    g.addColorStop(0, `rgba(70,50,40,${a})`);
    g.addColorStop(0.3, 'rgba(70,50,40,0)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.1)');
    g.addColorStop(1, `rgba(70,50,40,${b})`);
    box(ctx, x, y, w + 4, h, g);
  };
  if (key === 'canyon') {
    // A sandstone tower in the canyon's own bands of red and buff, with a
    // soft adobe arch round each landing door.
    const bands = ['#d99a77', '#e6b28d', '#cf8a69', '#ecc39f', '#d4926f', '#e0a682'];
    let i = 0;
    for (let yy = y; yy < y + h; i++) {
      const bh = 9 + rnd(i, 71) * 20;
      box(ctx, x, yy, w + 4, bh + 1, bands[i % bands.length]);
      box(ctx, x, yy, w + 4, 0.8, 'rgba(255,240,220,0.25)');
      yy += bh;
    }
    roundShade(0.16, 0.14);
    const stops = L.liftStops || Array.from({ length: L.floors + 1 }, (_, f) => f);
    for (const f of stops) {
      const fy = L.floorY[f];
      ctx.strokeStyle = '#f3dcc0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 5, fy);
      ctx.lineTo(x + 5, fy - 46);
      ctx.arc(SHAFT.cx, fy - 46, SHAFT.cx - x - 5, Math.PI, 0);
      ctx.lineTo(x + w - 5, fy);
      ctx.stroke();
    }
    return;
  }
  // Ravenmoor's lift climbs a round stone tower: pale above the street,
  // dark below it, with a pointed arch round each landing and an arrow
  // slit beside each.
  const g = L.floorY[0];
  stones(ctx, x, y, w + 4, g - y, 31, STONE, MORTAR, 12);
  stones(ctx, x, g, w + 4, GROUND - g, 32, DARK, DARK_MORTAR, 13);
  roundShade(0.2, 0.16);
  for (let f = 0; f <= L.floors; f++) {
    const fy = L.floorY[f];
    ctx.strokeStyle = below(L, f) ? '#a39bab' : '#ebe6ef';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 5, fy);
    ctx.lineTo(x + 5, fy - 44);
    ctx.quadraticCurveTo(x + 5, fy - 60, SHAFT.cx, fy - 68);
    ctx.quadraticCurveTo(x + w - 5, fy - 60, x + w - 5, fy - 44);
    ctx.lineTo(x + w - 5, fy);
    ctx.stroke();
    const sy = L.floorTop[f] + (f === 0 ? 50 : 24);
    rr(ctx, x + 6, sy, 3.6, 14, 1.8, '#3a3442');
    box(ctx, x + 4.4, sy + 5, 6.8, 2.4, '#3a3442');
  }
}

// ------------------------------------------------------------ floors

export function slabs(ctx, key, C, L) {
  for (let f = 1; f <= L.floors; f++) {
    const y = L.floorY[f];
    const [a, b] = L.split ? L.spans[f] : [X0, X1];
    const r1 = Math.min(b, SHAFT.x0);
    if (key === 'canyon') {
      if (L.split && f === L.floors) {
        // Saltillo tiles on the roof patio.
        const tile = '#cf8a62';
        box(ctx, a, y - 6, r1 - a, 6, tile);
        ctx.fillStyle = '#f0dcc0';
        for (let x = a + 11; x < r1; x += 12) ctx.fillRect(x, y - 6, 0.9, 6);
        box(ctx, a, y - 6, r1 - a, 0.9, shade(tile, 0.18));
        continue;
      }
      // Little cream diamonds woven along the turquoise runner.
      ctx.fillStyle = 'rgba(246,231,207,0.85)';
      for (let x = a + 12; x < r1 - 10; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, y - 3.5);
        ctx.lineTo(x + 2, y - 5);
        ctx.lineTo(x + 4, y - 3.5);
        ctx.lineTo(x + 2, y - 2);
        ctx.fill();
      }
    } else {
      // Gold borders on the runner upstairs; plain worn flags in the crypt.
      if (below(L, f)) {
        box(ctx, a + 6, y - 5, r1 - a - 12, 3, shade(C.slab, -0.05));
        ctx.fillStyle = shade(C.slab, -0.25);
        for (let x = a + 20; x < r1; x += 26) ctx.fillRect(x, y - 5, 0.9, 3);
        continue;
      }
      box(ctx, a + 6, y - 5, r1 - a - 12, 0.9, '#c9a85a');
      box(ctx, a + 6, y - 2.9, r1 - a - 12, 0.9, '#c9a85a');
    }
  }
}

// Under the lobby (or, at Ravenmoor, under the crypt), when no floor style
// has been bought.
export function floor(ctx, key, C, y0, y1) {
  const w = X1 - X0, h = y1 - y0;
  if (key === 'canyon') {
    // Saltillo tiles in cream grout.
    const tile = '#cf8a62';
    box(ctx, X0, y0, w, h, '#efdcc2');
    for (let row = 0, y = y0 + 1; y < y1; y += 10, row++) {
      for (let x = X0 + 1 - (row % 2) * 9; x < X1; x += 18) {
        rr(ctx, Math.max(X0, x), y, Math.min(17, X1 - x, x + 17 - X0), 9, 1.5, shade(tile, (rnd(row, x) - 0.5) * 0.12));
      }
    }
    box(ctx, X0, y0, w, 1.6, 'rgba(255,248,230,0.25)');
    return;
  }
  stones(ctx, X0, y0, w, h, 55, DARK, DARK_MORTAR, 10);
}

// ------------------------------------------------------------ doors

export function doorFrame(ctx, key, d, flat) {
  if (!flat) return false;
  const w = d.x1 - d.x0, h = d.y1 - d.y0, cx = (d.x0 + d.x1) / 2;
  if (key === 'canyon') {
    // A soft plaster surround and a viga lintel over it, beam ends showing.
    rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 4, 'rgba(90,50,30,0.12)');
    rr(ctx, d.x0 - 6, d.y0 - 5, w + 12, h + 5, 5, '#f6e6cf');
    box(ctx, d.x0 - 1.4, d.y0 - 1.4, w + 2.8, h + 1.4, 'rgba(90,50,30,0.2)');
    rr(ctx, d.x0 - 13, d.y0 - 12, w + 26, 6.5, 3, VIGA);
    box(ctx, d.x0 - 11, d.y0 - 11.4, w + 22, 1.2, shade(VIGA, 0.22));
    for (const ex of [d.x0 - 10, d.x1 + 10]) disc(ctx, ex, d.y0 - 8.8, 1.5, shade(VIGA, 0.3));
    return true;
  }
  // Dressed stone round the door under a pointed hood mould, with a
  // keystone; darker stone down in the crypt.
  const low = d.y1 > marks.ground + 1;
  const st = low ? '#a59dae' : '#e6e1ea';
  rr(ctx, d.x0 - 4, d.y0 - 3, w + 11, h + 3, 3, 'rgba(40,30,50,0.14)');
  box(ctx, d.x0 - 6, d.y0 - 4, w + 12, h + 4, st);
  ctx.fillStyle = shade(st, -0.12);
  for (let yy = d.y0 + 8; yy < d.y1 - 4; yy += 14) {
    ctx.fillRect(d.x0 - 6, yy, 6, 0.9);
    ctx.fillRect(d.x1, yy + 7, 6, 0.9);
  }
  box(ctx, d.x0 - 1.4, d.y0 - 1.4, w + 2.8, h + 1.4, 'rgba(40,30,50,0.22)');
  ctx.fillStyle = st;
  ctx.beginPath();
  ctx.moveTo(d.x0 - 9, d.y0 - 2);
  ctx.quadraticCurveTo(d.x0 - 6, d.y0 - 14, cx, d.y0 - 18);
  ctx.quadraticCurveTo(d.x1 + 6, d.y0 - 14, d.x1 + 9, d.y0 - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = shade(st, -0.16);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(d.x0 - 4, d.y0 - 3);
  ctx.quadraticCurveTo(d.x0 - 2, d.y0 - 11, cx, d.y0 - 14);
  ctx.quadraticCurveTo(d.x1 + 2, d.y0 - 11, d.x1 + 4, d.y0 - 3);
  ctx.stroke();
  poly(ctx, [[cx - 3, d.y0 - 18], [cx + 3, d.y0 - 18], [cx + 2, d.y0 - 11], [cx - 2, d.y0 - 11]], shade(st, -0.08));
  return true;
}

// ------------------------------------------------------------ lamps

export function lamp(ctx, key, x, y0, y1) {
  if (key === 'canyon') {
    // A punched-tin lantern on an iron bracket, stars of light round it.
    const ly = y0 + 30;
    halo(ctx, x, ly + 4, 14);
    line(ctx, [[x, y0 + 16], [x, ly - 6]], '#5d5048', 1.2);
    poly(ctx, [[x - 5, ly - 5], [x + 5, ly - 5], [x, ly - 10]], '#9c968a');
    rr(ctx, x - 4.5, ly - 5, 9, 13, 2, '#b8b1a2');
    ctx.fillStyle = '#ffe9b0';
    for (const [dx, dy] of [[-2, -2], [1.5, 0], [-1, 3], [2, 5], [-2.4, 6]]) ctx.fillRect(x + dx, ly + dy, 1, 1);
    rr(ctx, x - 5.5, ly + 8, 11, 2.2, 1, '#9c968a');
    return true;
  }
  // An iron torch bracket; the flame is drawn each frame (front).
  const ty = y0 + 30;
  halo(ctx, x, ty - 2, 16);
  rr(ctx, x - 2.5, ty + 10, 5, 5, 1.5, IRON);
  line(ctx, [[x, ty + 12], [x, ty + 2]], '#7a5a44', 2.4);
  poly(ctx, [[x - 3.6, ty], [x + 3.6, ty], [x + 2.4, ty + 4], [x - 2.4, ty + 4]], IRON);
  marks.torches.push({ x, y: ty });
  return true;
}

// ------------------------------------------------------------ entrance

export function entrance(ctx, key, g) {
  const x = X0 + 2, w = 32, h = 86;
  rr(ctx, x + 2, g - h - 2, w + 2, h + 2, 4, 'rgba(60,40,28,0.12)');
  if (key === 'canyon') {
    // The motel office's glass door in a timber frame, a turquoise kick
    // plate, and OFFICE in neon over it.
    rr(ctx, x - 1, g - h - 3, w + 2, h + 3, 2, VIGA);
    box(ctx, x + 3, g - h + 1, w - 6, h - 16, '#cfe1dd');
    box(ctx, x + 3, g - h + 1, w - 6, 24, '#e7c4ae');
    box(ctx, x + 3, g - h + 25, w - 6, 1, 'rgba(255,255,255,0.6)');
    poly(ctx, [[x + 5, g - 22], [x + 14, g - h + 3], [x + 19, g - h + 3], [x + 10, g - 22]], 'rgba(255,255,255,0.3)');
    box(ctx, x + 2, g - h * 0.5, w - 4, 2.6, '#c9a85a');
    box(ctx, x + 2, g - 15, w - 4, 12, TURQ);
    box(ctx, x + 2, g - 15, w - 4, 1, shade(TURQ, 0.2));
    const sy = g - h - 19;
    rr(ctx, x - 4, sy, w + 8, 13, 3, '#3a3340');
    ctx.save();
    ctx.font = '700 8px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(143,208,200,0.95)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#c9f1ea';
    ctx.fillText('OFFICE', x + w / 2, sy + 7);
    ctx.restore();
    return;
  }
  // An arched oak door, iron-studded on strap hinges, under the teeth of a
  // raised portcullis.
  const top = g - h;
  ctx.fillStyle = '#c9c2cf';
  ctx.beginPath();
  ctx.moveTo(x - 3, g);
  ctx.lineTo(x - 3, top + 14);
  ctx.quadraticCurveTo(x - 3, top - 6, x + w / 2, top - 10);
  ctx.quadraticCurveTo(x + w + 3, top - 6, x + w + 3, top + 14);
  ctx.lineTo(x + w + 3, g);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = OAK;
  ctx.beginPath();
  ctx.moveTo(x + 1, g);
  ctx.lineTo(x + 1, top + 16);
  ctx.quadraticCurveTo(x + 1, top - 1, x + w / 2, top - 4);
  ctx.quadraticCurveTo(x + w - 1, top - 1, x + w - 1, top + 16);
  ctx.lineTo(x + w - 1, g);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(OAK, -0.2);
  for (let xx = x + 7; xx < x + w - 3; xx += 6) ctx.fillRect(xx, top + 2, 0.9, h - 2);
  for (const yy of [top + 22, g - 24]) {
    box(ctx, x + 1, yy, w - 2, 3, IRON);
    for (let xx = x + 4; xx < x + w - 2; xx += 6) disc(ctx, xx, yy + 1.5, 0.9, '#8a8490');
  }
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + w - 8, g - h / 2 + 2, 3, 0, Math.PI * 2);
  ctx.stroke();
  for (let xx = x - 1; xx <= x + w + 1; xx += 5) {
    box(ctx, xx - 0.8, top - 22, 1.6, 9, IRON);
    poly(ctx, [[xx - 1.6, top - 13], [xx + 1.6, top - 13], [xx, top - 9]], IRON);
  }
  box(ctx, x - 3, top - 22, w + 6, 1.6, IRON);
  box(ctx, x - 3, top - 17, w + 6, 1.2, IRON);
}

// ------------------------------------------------------------ lobby

export function lobby(ctx, key, C, L, o = {}) {
  const top = L.floorTop[0];
  if (key === 'canyon') {
    // A woven blanket hung from a dowel over the desk, stripes and a band
    // of diamonds, a fringe below; warm bulbs over it once the lobby is
    // done up. A string of dried red chillies by the kitchen pass.
    const bx = 30, bw = 74, by = top + 8, bh = 26;
    box(ctx, bx + 1.5, by + 1.5, bw, bh, 'rgba(60,40,28,0.12)');
    box(ctx, bx, by, bw, bh, '#efe0c4');
    for (const [dy, hh, c] of [[2, 3, '#c8714f'], [6, 1.5, '#3a3340'], [19, 1.5, '#3a3340'], [21, 3, '#c8714f']]) box(ctx, bx, by + dy, bw, hh, c);
    for (let x = bx + 4; x < bx + bw - 6; x += 11) {
      poly(ctx, [[x, by + 13], [x + 4.5, by + 8.5], [x + 9, by + 13], [x + 4.5, by + 17.5]], TURQ);
      poly(ctx, [[x + 2.4, by + 13], [x + 4.5, by + 11], [x + 6.6, by + 13], [x + 4.5, by + 15]], '#e3a35a');
    }
    ctx.fillStyle = '#d9c7a6';
    for (let x = bx + 1; x < bx + bw; x += 2.6) ctx.fillRect(x, by + bh, 0.8, 3.4);
    rr(ctx, bx - 5, by - 3, bw + 10, 3.2, 1.6, VIGA);
    if (o.lit) {
      ctx.strokeStyle = 'rgba(110,90,70,0.6)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(bx - 8, top + 4);
      ctx.quadraticCurveTo(bx + bw / 2, top + 13, bx + bw + 8, top + 4);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const v = (i + 0.5) / 7, px = bx - 8 + (bw + 16) * v, py = top + 4 + 2 * v * (1 - v) * 9 + 2;
        disc(ctx, px, py, 3.2, 'rgba(255,228,160,0.35)');
        disc(ctx, px, py, 1.5, '#fff0c2');
      }
    }
    const rx = 283, ry = top + 8;
    box(ctx, rx - 0.5, ry, 1, 28, '#9a7350');
    for (let i = 0; i < 9; i++) {
      const cy = ry + 5 + i * 3.1, dx = (i % 2 ? 1 : -1) * (3 - i * 0.18);
      oval(ctx, rx + dx, cy, 2.2, 3.6, i % 3 ? '#c2493d' : '#a83a32', dx * 0.12);
    }
    oval(ctx, rx, ry + 2, 3, 1.6, '#7f9a72');
    return;
  }
  // Ravenmoor's great hall: a raven shield on crossed swords over the desk,
  // and an iron candelabrum by the kitchen pass, lit once the lobby is done
  // up.
  const sx = 67, sy = top + 21;
  for (const a of [-0.7, 0.7]) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    box(ctx, -1, -19, 2, 32, '#d6d2dc');
    box(ctx, -4.5, 9, 9, 2, '#c9a85a');
    box(ctx, -1.2, 11, 2.4, 5, '#5a4636');
    ctx.restore();
  }
  ctx.fillStyle = C.carpet;
  ctx.beginPath();
  ctx.moveTo(sx - 11, sy - 12);
  ctx.lineTo(sx + 11, sy - 12);
  ctx.lineTo(sx + 11, sy);
  ctx.quadraticCurveTo(sx + 10, sy + 10, sx, sy + 15);
  ctx.quadraticCurveTo(sx - 10, sy + 10, sx - 11, sy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a85a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // The raven.
  oval(ctx, sx, sy + 1, 4.6, 3.2, '#2f2a36', -0.3);
  disc(ctx, sx + 3.8, sy - 2.6, 2.2, '#2f2a36');
  poly(ctx, [[sx + 5.6, sy - 3.2], [sx + 8.4, sy - 2.2], [sx + 5.6, sy - 1.6]], '#c9a85a');
  poly(ctx, [[sx - 3.6, sy + 1], [sx - 8.4, sy + 4.6], [sx - 2.4, sy + 3.4]], '#2f2a36');
  poly(ctx, [[sx - 2, sy - 1], [sx - 5, sy - 6.4], [sx + 2, sy - 1]], '#3d3746');
  const cx = 283, cy = top + 30;
  box(ctx, cx - 0.8, top + 6, 1.6, 24, IRON);
  ctx.strokeStyle = IRON;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 8);
  ctx.quadraticCurveTo(cx - 10, cy, cx, cy);
  ctx.quadraticCurveTo(cx + 10, cy, cx + 11, cy - 8);
  ctx.stroke();
  for (const dx of [-11, 0, 11]) {
    const py = dx ? cy - 8 : cy - 4;
    rr(ctx, cx + dx - 2.6, py - 1, 5.2, 2, 1, IRON);
    box(ctx, cx + dx - 1.3, py - 8, 2.6, 7, '#f6efe0');
    if (o.lit) {
      disc(ctx, cx + dx, py - 11, 4.6, 'rgba(255,226,160,0.4)');
      oval(ctx, cx + dx, py - 10.4, 1.3, 2.4, '#f6c35a');
      oval(ctx, cx + dx, py - 9.8, 0.6, 1.2, '#fff3cf');
    } else box(ctx, cx + dx - 0.3, py - 10, 0.6, 2, '#3a3442');
  }
}

// The view from the little window over the linen closet (the frame and
// the sky are hotel-art.js's).
export const transomFrame = (key) => (key === 'canyon' ? VIGA : '#8a8494');
export function transomView(ctx, key, x, y, w, h) {
  const g = y + h;
  if (key === 'canyon') {
    mesa(ctx, x + 2, x + 30, g - 13, g, '#d4967a');
    rr(ctx, x + 38, g - 16, 6, 16, 2, '#cf8f72');
    box(ctx, x, g - 4, w, 4, SAND);
    rr(ctx, x + 47, g - 11, 2.4, 10, 1.2, '#7f9a72');
    rr(ctx, x + 44.6, g - 8, 2, 4, 1, '#7f9a72');
    return;
  }
  disc(ctx, x + 40, y + 6, 4, '#f6f2e0');
  oval(ctx, x + 14, g, 22, 8, '#9d9cb6');
  oval(ctx, x + 44, g + 1, 20, 6, '#8f8ea8');
  line(ctx, [[x + 12, g - 6], [x + 12, g - 14], [x + 9, g - 17]], '#4b4356', 1);
  line(ctx, [[x + 12, g - 11], [x + 15, g - 14]], '#4b4356', 0.8);
}

// The lobby clock's case. The renderer draws the hands at the default face.
export function clock(ctx, key, cx, cy) {
  if (key === 'canyon') {
    // A wagon wheel.
    disc(ctx, cx + 1, cy + 1.5, 14, 'rgba(60,40,28,0.12)');
    ctx.strokeStyle = VIGA;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 12.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * 8.6, cy + Math.sin(a) * 8.6);
      ctx.lineTo(cx + Math.cos(a) * 11.4, cy + Math.sin(a) * 11.4);
    }
    ctx.stroke();
    disc(ctx, cx, cy, 9, shade(VIGA, 0.15));
    disc(ctx, cx, cy, 7.8, '#fbf6ea');
    return;
  }
  // A gothic case: dark oak, pointed on top, a quatrefoil of brass round
  // the face.
  ctx.fillStyle = 'rgba(40,30,50,0.14)';
  ctx.fillRect(cx - 10, cy - 11, 22, 26);
  ctx.fillStyle = OAK;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 13);
  ctx.lineTo(cx - 11, cy - 4);
  ctx.quadraticCurveTo(cx - 10, cy - 13, cx, cy - 18);
  ctx.quadraticCurveTo(cx + 10, cy - 13, cx + 11, cy - 4);
  ctx.lineTo(cx + 11, cy + 13);
  ctx.closePath();
  ctx.fill();
  for (const [dx, dy] of [[0, -4.5], [4.5, 0], [0, 4.5], [-4.5, 0]]) disc(ctx, cx + dx, cy + dy, 5.4, '#c9a85a');
  disc(ctx, cx, cy, 8.2, '#c9a85a');
  disc(ctx, cx, cy, 7.2, '#fbf6ea');
  disc(ctx, cx, cy - 13, 1.4, '#c9a85a');
}

// ------------------------------------------------------------ outside

export function outside(ctx, key, C, L) {
  const h = GROUND - TOP;
  if (key === 'canyon') {
    // Soft adobe corners, a viga end at each floor, and the neon MOTEL blade
    // sign by the office door (its bulbs chase in front()).
    box(ctx, X0 - 5, TOP - 2, 5, h + 2, ADOBE);
    box(ctx, X0 - 5, TOP - 2, 1.4, h + 2, shade(ADOBE, 0.12));
    box(ctx, X0 - 1, TOP - 2, 1, h + 2, 'rgba(90,50,30,0.14)');
    box(ctx, X1, TOP, 4, h, shade(ADOBE, -0.1));
    for (let f = 1; f <= L.floors; f++) {
      if (L.split && f % 2 === 0) continue;
      const y = L.floorY[f] + 3;
      disc(ctx, X0 - 6, y, 2.6, VIGA);
      disc(ctx, X0 - 6.4, y - 0.4, 1.2, shade(VIGA, 0.28));
    }
    const sy = L.floorTop[0] + 16, sw = 13, sh = 74;
    box(ctx, 2, sy + 8, X0 - 7, 1.8, '#5d5048');
    box(ctx, 2, sy + sh - 10, X0 - 7, 1.8, '#5d5048');
    rr(ctx, -4, sy - 5, sw + 8, sh + 22, 8, 'rgba(240,130,110,0.18)');
    rr(ctx, 0.5, sy, sw, sh, 3, '#3f6f73');
    ctx.save();
    ctx.font = '700 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(243,154,134,0.95)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#ffd9cf';
    [...'MOTEL'].forEach((ch, i) => ctx.fillText(ch, 0.5 + sw / 2, sy + 9 + i * 13.6));
    ctx.restore();
    marks.sign = { x: 0.5, y: sy, w: sw, h: sh };
    return;
  }
  // Ravenmoor: a stone buttress up the corner, ivy climbing it from the
  // street, cobbles at the street on both sides, and the castle's rough
  // footings in the earth beside the crypt.
  const g = L.floorY[0];
  stones(ctx, X0 - 6, TOP, 6, g - TOP, 61, STONE, MORTAR, 13);
  stones(ctx, X0 - 7, g, 7, GROUND - g, 62, DARK, DARK_MORTAR, 15);
  stones(ctx, X1, TOP, 5, g - TOP, 63, STONE, MORTAR, 13);
  stones(ctx, X1, g, 6, GROUND - g, 64, DARK, DARK_MORTAR, 15);
  box(ctx, X0 - 1, TOP, 1, GROUND - TOP, 'rgba(40,30,50,0.15)');
  for (const x0 of [0, X1 + 5]) {
    box(ctx, x0, g - 2, x0 ? W - x0 : X0 - 6, 6, '#8d8794');
    for (let x = x0 + 1; x < (x0 ? W : X0 - 7); x += 4.6) rr(ctx, x, g - 2, 3.8, 3, 1.4, '#a7a1ad');
  }
  // Ivy from the street up the left corner.
  ctx.strokeStyle = '#5b6e52';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X0 - 3, g - 2);
  for (let y = g - 2; y > g - 170; y -= 12) ctx.quadraticCurveTo(X0 - 6 + (y % 24 ? 5 : -2), y - 6, X0 - 3, y - 12);
  ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const y = g - 6 - i * 7.4, x = X0 - 3 + (i % 2 ? 3.2 : -3.2) + rnd(i, 81) * 1.4;
    oval(ctx, x, y, 2.6, 2, i % 3 ? '#6f8a62' : '#7f9b70', (i % 2 ? 0.6 : -0.6));
  }
}
