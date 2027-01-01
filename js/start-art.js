// The start screen's picture: the hotel being played, at dusk, filling the
// whole phone. Its windows are lit, the neon VACANCY sign hums, and the
// innkeeper waves a room key out front with Bo Berry sitting beside them.
//
// The picture is one SVG sized to the screen (drawStartArt is called again
// when the screen changes size). Everything is laid out from the bottom up,
// so the people always stand just above the buttons and the hotel shrinks
// to fit under the logo on short phones. On a wide screen (a computer) the
// sky and ground stretch sideways and the scene stays in the middle.

import { maggie } from './story.js';
import { drawBoSvg } from './bo.js';
import { supporter } from './supporter.js';
import { HOTELS } from './config.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
};
const FONT = 'Jost, "Century Gothic", sans-serif';
const INK = '#4e3d31';

// Each hotel's look from the outside. sky: top and horizon colours;
// hills: far and near; ground: the forecourt and its path; roof: the shape
// on top of the building (see roofs below); floors: how many rows of windows.
// back: the scenery behind (see backdrops below).
const LOOKS = {
  starlite: { wall: '#efdfc2', roof: '#c96f5a', floors: 2, roofKind: 'gable', back: 'desert', hills: ['#b98d82', '#a77c78'], ground: ['#6d5a52', '#8a7466'] },
  marlow: { wall: '#ecd9d0', roof: '#7d5f8f', floors: 3, roofKind: 'deco', back: 'city', hills: ['#8f7d9c', '#7f6e8e'], ground: ['#5f5560', '#7b7079'] },
  stillwater: { wall: '#ead7b8', roof: '#7d5439', floors: 3, roofKind: 'lodge', back: 'lake', hills: ['#7f8a8e', '#6a787a'], ground: ['#5d5a4c', '#7c7560'], logs: true },
  larch: { wall: '#e4ddcc', roof: '#5f7d6b', floors: 3, roofKind: 'chalet', back: 'peaks', hills: ['#a9a4c0', '#9890b0'], ground: ['#d9dbe6', '#eceef4'], snow: true },
  grand: { wall: '#f1e6d2', roof: '#4f86a0', floors: 4, roofKind: 'mansard', back: 'hills', hills: ['#a28aa3', '#8f7a95'], ground: ['#6a5c5a', '#857470'] },
  boardwalk: { wall: '#f4ecdc', roof: '#df7a64', floors: 3, roofKind: 'gable', back: 'sea', hills: ['#7f93ad', '#6f86a3'], ground: ['#d8bf98', '#e8d3ad'], sand: true },
  canyon: { wall: '#f2dcc0', roof: '#c8714f', floors: 2, roofKind: 'adobe', back: 'mesa', hills: ['#c47a5f', '#a9604d'], ground: ['#b78a68', '#cfa27c'], sand: true },
  castle: { wall: '#a7a2b4', roof: '#5c4f6e', floors: 3, roofKind: 'castle', back: 'crags', hills: ['#5f5574', '#4d4562'], ground: ['#4f4a52', '#69636c'], stone: true, sky: ['#2f2c52', '#7a6a98', '#c79a9a'] },
  treetop: { wall: '#d9b98c', roof: '#5e8a5a', floors: 4, roofKind: 'canopy', back: 'forest', hills: ['#6f8a78', '#58735f'], ground: ['#5d4e3e', '#7a6550'], logs: true, tree: true },
  ice: { wall: '#e4f0f6', roof: '#7fa8c8', floors: 4, roofKind: 'dome', back: 'bay', hills: ['#c7d6e2', '#e9f1f6'], ground: ['#dfe8ef', '#f4f8fb'], ice: true, sky: ['#1f2a46', '#3d4f7a', '#7f8fb8'] },
  // Chapter 2, down the River Road.
  riverboat: { wall: '#f3ecdc', roof: '#b9483e', floors: 4, roofKind: 'stacks', back: 'river', hills: ['#9fb39a', '#8aa18a'], ground: ['#8a7a66', '#a8957c'] },
  grain: { wall: '#b0473c', roof: '#8a3a32', floors: 4, roofKind: 'elevator', back: 'prairie', hills: ['#c9b46e', '#d8c27a'], ground: ['#9b8462', '#b59c76'], logs: true },
  springs: { wall: '#d8b58a', roof: '#5d7a62', floors: 4, roofKind: 'lodge', back: 'forest', hills: ['#7f9a86', '#688470'], ground: ['#6b6258', '#867b6e'], logs: true },
  roundhouse: { wall: '#a9553f', roof: '#5f6670', floors: 3, roofKind: 'barrel', back: 'yard', hills: ['#b9a98f', '#a8977c'], ground: ['#6f675c', '#8a8174'], stone: true },
  railway: { wall: '#e8dbc2', roof: '#6fa08e', floors: 4, roofKind: 'chateau', back: 'city', hills: ['#a3a9bb', '#8f96aa'], ground: ['#6a6670', '#86828c'], stone: true },
};
const lookOf = (k) => LOOKS[k] || LOOKS.starlite;
// How far each roof reaches above the walls (spires, flags and turrets
// included), and where its name board sits, in building units.
const ROOFS = {
  gable: { top: 66, board: -64 },
  deco: { top: 98, board: -80 },
  lodge: { top: 80, board: -62 },
  chalet: { top: 64, board: -60 },
  mansard: { top: 112, board: -88 },
  adobe: { top: 62, board: -62 },
  castle: { top: 114, board: -66 },
  canopy: { top: 92, board: -64 },
  dome: { top: 112, board: -64 },
  stacks: { top: 104, board: -62 },
  elevator: { top: 120, board: -62 },
  barrel: { top: 74, board: -66 },
  chateau: { top: 96, board: -62 },
};
// Motels get the neon VACANCY sign; the others a lamp post by the path.
const NEON = ['starlite', 'canyon', 'boardwalk'];

// Screen size -> picture size in scene units: always 390 wide on a phone,
// as tall as the screen allows; never shorter than 700 (a wide window gets
// a wider scene instead).
export function sceneSize(w, h) {
  let vw = 390, vh = (390 * h) / Math.max(1, w);
  if (vh < 700) { vh = 700; vw = (700 * w) / Math.max(1, h); }
  return { vw, vh };
}

// opts: motion (twinkles and waves), tint (the innkeeper's look, as the
// title picture takes it), w and h (the screen in CSS pixels), top (how far
// down the logo reaches, in CSS pixels, so the hotel stays below it), bottom
// (where the buttons start, in CSS pixels, so the people stand just above).
export function drawStartArt(svg, hotelKey = 'starlite', { motion = true, tint = {}, w = 390, h = 844, top = 210, bottom = h - 200 } = {}) {
  const L = lookOf(hotelKey);
  const { vw, vh } = sceneSize(w, h);
  const unit = vh / h; // scene units per CSS pixel
  svg.innerHTML = '';
  svg.setAttribute('viewBox', `0 0 ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  const ox = (vw - 390) / 2; // where the 390-wide phone scene starts
  // The picture is centred on the screen, so a CSS pixel y is at
  // (y - h / 2) * unit + vh / 2 in the scene (the same when nothing is cut).
  const toScene = (y) => (y - h / 2) * unit + vh / 2;
  const feet = Math.min(vh - 110, toScene(bottom) - 6); // the people stand just above the buttons
  const ground = feet - 96; // the hotel's front step
  const defs = el('defs', {}, svg);
  const g = el('g', {}, svg);
  dusk(defs, g, L, vw, ground, motion);

  // The hotel's size: as big as fits between the logo and the ground.
  const bodyH = { 2: 196, 3: 236, 4: 270 }[L.floors];
  const tall = bodyH + ROOFS[L.roofKind].top + 6; // roof and name board on top
  const room = ground - toScene(top) - 18;
  const s = Math.max(0.55, Math.min(1.12, room / tall)); // a little bigger when there is room
  const bw = 286 * s, bh = bodyH * s;
  const bx = vw / 2 - bw / 2, by = ground - bh;

  // A crescent moon in the upper right of the sky, clear of the roof.
  const my = Math.max(toScene(top) + 10, by - 70 * s - 40);
  el('path', { d: `M${ox + 330} ${my} a22 22 0 1 0 18 36 a18 18 0 1 1 -18 -36 Z`, fill: '#f6e7c4' }, g);

  backdrop(g, L, vw, ground, ox);
  // Ground: the forecourt and a lit path to the door.
  el('rect', { x: 0, y: ground - 6, width: vw, height: vh - ground + 6, fill: L.ground[0] }, g);
  el('path', { d: `M${vw / 2 - 26 * s} ${ground} L${vw / 2 + 26 * s} ${ground} L${vw / 2 + 130} ${vh} L${vw / 2 - 130} ${vh} Z`, fill: L.ground[1] }, g);
  el('rect', { x: 0, y: ground - 6, width: vw, height: 7, fill: '#00000022' }, g);

  // The building.
  const gb = el('g', { transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)}) scale(${s.toFixed(3)})` }, g);
  building(gb, L, HOTELS[hotelKey]?.name || 'Starlite Motel', bodyH);

  // The neon VACANCY sign on its pole, or a lamp post, left of the door.
  if (NEON.includes(hotelKey)) {
    const vx = ox + 56, vy = ground - 112;
    el('rect', { x: vx - 2.5, y: vy, width: 5, height: 118, fill: '#4a3a33' }, g);
    el('rect', { x: vx - 48, y: vy - 30, width: 96, height: 32, rx: 9, fill: '#3e302a' }, g);
    const neon = el('text', { x: vx, y: vy - 8, 'text-anchor': 'middle', 'font-family': FONT, 'font-weight': 800, 'font-size': 15, 'letter-spacing': 1.8, fill: '#ff9b8a', style: 'filter:drop-shadow(0 0 4px #ff7d6a)' }, g);
    neon.textContent = 'VACANCY';
    if (motion) el('animate', { attributeName: 'opacity', values: '1;1;0.35;1;1;0.5;1', keyTimes: '0;0.7;0.72;0.75;0.9;0.92;1', dur: '4s', repeatCount: 'indefinite' }, neon);
  } else {
    lampPost(g, ox + 30, ground);
  }

  // The innkeeper waving a room key, and Bo.
  const m = maggie(g, ox + 100, feet, 1.18, 'happy', tint);
  const arm = el('g', { transform: 'translate(13 -66) rotate(28)' }, m);
  el('rect', { x: -3, y: -26, width: 7, height: 28, rx: 3.5, fill: tint.top || '#c99a3c' }, arm);
  el('circle', { cx: 0.5, cy: -28, r: 5, fill: tint.skin || '#f0cfb0' }, arm);
  el('circle', { cx: 4, cy: -38, r: 4.5, fill: 'none', stroke: '#d6a441', 'stroke-width': 2 }, arm);
  el('rect', { x: 6, y: -40, width: 13, height: 4, rx: 2, fill: '#d6a441' }, arm);
  el('rect', { x: 12, y: -37, width: 9, height: 13, rx: 2.5, fill: '#d9342b' }, arm);
  if (motion) el('animateTransform', { attributeName: 'transform', type: 'rotate', values: '-10;16;-10', dur: '1.4s', repeatCount: 'indefinite', additive: 'sum' }, arm);
  drawBoSvg(el, g, ox + 292, feet - 2, 1.9, { motion, dir: -1, bandana: supporter.yes() });

  // A dark fade at the foot so the buttons read clearly.
  const fade = el('linearGradient', { id: 'stFade', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#0b2b36', 'stop-opacity': 0 }, fade);
  el('stop', { offset: 1, 'stop-color': '#0b2b36', 'stop-opacity': 0.88 }, fade);
  el('rect', { x: 0, y: feet - 50, width: vw, height: vh - feet + 50, fill: 'url(#stFade)' }, g);
  // And a soft one at the top, under the logo.
  const tf = el('linearGradient', { id: 'stTop', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#0b2b36', 'stop-opacity': 0.45 }, tf);
  el('stop', { offset: 1, 'stop-color': '#0b2b36', 'stop-opacity': 0 }, tf);
  el('rect', { x: 0, y: 0, width: vw, height: toScene(top) + 30, fill: 'url(#stTop)' }, g);
}

// The dusk sky and its stars, down to the ground.
function dusk(defs, g, L, vw, ground, motion) {
  // Sky: dusk, deepening upward.
  const sky = L.sky || ['#0f3d4c', '#2c7f86', '#f2b98a'];
  const sg = el('linearGradient', { id: 'stSky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  [[0, sky[0]], [0.5, sky[1]], [0.86, sky[2]], [1, '#ffdca3']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, sg));
  const glow = el('radialGradient', { id: 'stGlow' }, defs);
  el('stop', { offset: 0, 'stop-color': '#fbe3a6', 'stop-opacity': 0.85 }, glow);
  el('stop', { offset: 1, 'stop-color': '#fbe3a6', 'stop-opacity': 0 }, glow);
  el('rect', { x: 0, y: 0, width: vw, height: ground + 10, fill: 'url(#stSky)' }, g);
  // Stars scattered over the whole sky (a fixed pattern, so it never jumps).
  for (let i = 0; i < Math.round(vw / 18); i++) {
    const x = (i * 97.3) % vw, y = 18 + ((i * 53.7) % Math.max(60, ground * 0.55));
    const st = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 0.8 + (i % 3) * 0.35, fill: '#fbf6ea' }, g);
    if (motion) el('animate', { attributeName: 'opacity', values: '1;0.25;1', dur: `${2.3 + (i % 5) * 0.45}s`, repeatCount: 'indefinite' }, st);
  }
}

function lampPost(g, lx, ground) {
  const ly = ground - 96;
  el('circle', { cx: lx, cy: ly, r: 34, fill: 'url(#stGlow)' }, g);
  el('rect', { x: lx - 2.5, y: ly, width: 5, height: 104, fill: '#3e302a' }, g);
  el('rect', { x: lx - 7, y: ly + 98, width: 14, height: 6, rx: 2, fill: '#3e302a' }, g);
  el('path', { d: `M${lx - 9} ${ly - 4} L${lx + 9} ${ly - 4} L${lx + 6} ${ly - 22} L${lx - 6} ${ly - 22} Z`, fill: '#f7dc9a' }, g);
  el('path', { d: `M${lx - 11} ${ly - 22} L${lx + 11} ${ly - 22} L${lx} ${ly - 32} Z`, fill: '#3e302a' }, g);
  el('rect', { x: lx - 10, y: ly - 5, width: 20, height: 4, rx: 1.5, fill: '#3e302a' }, g);
}

// The same road without the hotel: the scenery either side of the game on a
// window wider than it is (js/stage.js). One still picture, as SVG text.
// street: how far down the picture the hotel's front step is, 0 to 1.
export function sceneryPicture(hotelKey, w, h, street) {
  const L = lookOf(hotelKey);
  const { vw, vh } = sceneSize(w, h);
  const ox = (vw - 390) / 2, ground = vh * street;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS);
  svg.setAttribute('viewBox', `0 0 ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  const defs = el('defs', {}, svg);
  const g = el('g', {}, svg);
  dusk(defs, g, L, vw, ground, false);
  const mx = Math.min(vw - 60, ox + 390 + (vw - ox - 390) * 0.55); // the moon, over the right-hand side
  el('path', { d: `M${mx} 92 a22 22 0 1 0 18 36 a18 18 0 1 1 -18 -36 Z`, fill: '#f6e7c4' }, g);
  // The lighthouse, water tower and so on are drawn to one side of the phone's
  // scene: moved over, so they stand clear of the hotel on its right.
  const landmark = L.back === 'prairie' ? 30 : 300;
  backdrop(g, L, vw, ground, ox + 390 - landmark + Math.max(0, Math.min(100, ox - 90)));
  el('rect', { x: 0, y: ground - 6, width: vw, height: vh - ground + 6, fill: L.ground[0] }, g);
  el('rect', { x: 0, y: ground - 6, width: vw, height: 7, fill: '#00000022' }, g);
  for (const x of [ox - 46, ox + 436]) lampPost(g, x, ground + 4);
  return new XMLSerializer().serializeToString(svg);
}

// The scenery between the sky and the ground.
function backdrop(g, L, vw, y, ox) {
  const [far, near] = L.hills;
  const wave = (dy, amp, fill) => el('path', { d: `M0 ${y - dy} Q${vw * 0.22} ${y - dy - amp} ${vw * 0.48} ${y - dy - amp * 0.35} T${vw} ${y - dy - amp * 0.5} V${y + 4} H0 Z`, fill }, g);
  switch (L.back) {
    case 'city': // a downtown skyline
      for (let i = 0, x = -10; x < vw; i++) {
        const w = 24 + ((i * 37) % 26), h = 40 + ((i * 53) % 90);
        el('rect', { x, y: y - h, width: w, height: h + 4, fill: i % 2 ? far : near }, g);
        for (let r = 0; r < h / 16 - 1; r++) if ((i + r) % 3 === 0) el('rect', { x: x + 6, y: y - h + 8 + r * 16, width: 4, height: 6, fill: '#f7dc9a', opacity: 0.7 }, g);
        x += w + 2;
      }
      break;
    case 'lake': // dark pines over still water
      wave(46, 30, far);
      el('rect', { x: 0, y: y - 30, width: vw, height: 34, fill: '#8ea3b0' }, g);
      for (let i = 0; i < 6; i++) el('rect', { x: (i * 71) % vw, y: y - 24 + (i % 3) * 7, width: 30, height: 2, rx: 1, fill: '#d9e3e6', opacity: 0.6 }, g);
      for (let x = 4; x < vw; x += 26) if ((x / 26) % 5 !== 2) pine(g, x, y - 30, 0.8 + ((x * 7) % 5) / 10, near);
      break;
    case 'peaks': // snowy mountains
      for (const [cx, h, c] of [[0.15, 190, far], [0.55, 240, far], [0.9, 170, far], [0.32, 130, near], [0.75, 140, near]]) {
        const x = vw * cx;
        el('path', { d: `M${x - h * 0.9} ${y + 2} L${x} ${y - h} L${x + h * 0.9} ${y + 2} Z`, fill: c }, g);
        el('path', { d: `M${x - h * 0.28} ${y - h * 0.69} L${x} ${y - h} L${x + h * 0.28} ${y - h * 0.69} L${x + h * 0.12} ${y - h * 0.74} L${x} ${y - h * 0.66} L${x - h * 0.12} ${y - h * 0.74} Z`, fill: '#f4f3f8' }, g);
      }
      for (let x = 6; x < vw; x += 34) pine(g, x, y - 2, 0.75, '#5f7d6b', true);
      break;
    case 'sea': // the ocean, with the lighthouse on the point
      el('rect', { x: 0, y: y - 44, width: vw, height: 48, fill: far }, g);
      for (let i = 0; i < 9; i++) el('rect', { x: (i * 53) % vw, y: y - 36 + (i % 4) * 8, width: 22, height: 2, rx: 1, fill: '#e8eef4', opacity: 0.55 }, g);
      el('path', { d: `M${ox + 300} ${y - 44} q30 -12 90 -6 V${y - 40} H${ox + 300} Z`, fill: '#6b7a73' }, g);
      el('path', { d: `M${ox + 344} ${y - 48} L${ox + 348} ${y - 110} L${ox + 360} ${y - 110} L${ox + 364} ${y - 48} Z`, fill: '#f4ecdc' }, g);
      el('rect', { x: ox + 345, y: y - 90, width: 18, height: 8, fill: '#df7a64' }, g);
      el('rect', { x: ox + 344, y: y - 70, width: 20, height: 8, fill: '#df7a64' }, g);
      el('circle', { cx: ox + 354, cy: y - 116, r: 7, fill: '#fbe3a6' }, g);
      el('circle', { cx: ox + 354, cy: y - 116, r: 30, fill: 'url(#stGlow)' }, g);
      break;
    case 'mesa': // flat-topped red rock
      el('path', { d: `M0 ${y} L0 ${y - 70} L${vw * 0.18} ${y - 74} L${vw * 0.24} ${y - 40} L${vw * 0.5} ${y - 36} L${vw * 0.56} ${y - 110} L${vw * 0.82} ${y - 112} L${vw * 0.88} ${y - 50} L${vw} ${y - 48} V${y + 4} Z`, fill: far }, g);
      el('path', { d: `M${vw * 0.56} ${y - 110} L${vw * 0.82} ${y - 112} L${vw * 0.83} ${y - 102} L${vw * 0.57} ${y - 100} Z`, fill: '#00000018' }, g);
      wave(10, 18, near);
      cactus(g, ox + 40, y - 4, 1);
      cactus(g, ox + 360, y - 4, 0.8);
      break;
    case 'forest': // tall cedars, near and far
      wave(30, 40, far);
      for (let x = -6; x < vw; x += 30) pine(g, x, y - 6, 1.6 + ((x * 7) % 5) / 8, far);
      for (let x = 8; x < vw; x += 44) if (Math.abs(x - vw / 2) > 120) pine(g, x, y + 2, 1.2 + ((x * 3) % 4) / 8, near);
      break;
    case 'bay': // the frozen bay under the northern lights, snowy spruce
      el('path', { d: `M0 ${y - 210} Q${vw * 0.3} ${y - 250} ${vw * 0.55} ${y - 220} T${vw} ${y - 236} L${vw} ${y - 200} Q${vw * 0.6} ${y - 186} ${vw * 0.3} ${y - 196} T0 ${y - 180} Z`, fill: '#7fd0a8', opacity: 0.45 }, g);
      el('path', { d: `M0 ${y - 250} Q${vw * 0.4} ${y - 290} ${vw * 0.7} ${y - 262} T${vw} ${y - 270} L${vw} ${y - 252} Q${vw * 0.5} ${y - 240} 0 ${y - 232} Z`, fill: '#a98fd6', opacity: 0.35 }, g);
      wave(26, 30, far);
      for (let x = 6; x < vw; x += 32) if (Math.abs(x - vw / 2) > 150) pine(g, x, y - 4, 0.9 + ((x * 7) % 5) / 10, '#5f7f8f', true);
      el('rect', { x: 0, y: y - 8, width: vw, height: 12, fill: near }, g);
      break;
    case 'crags': // dark hills, a bare tree and a few bats
      wave(60, 60, far);
      wave(18, 34, near);
      el('path', { d: `M${ox + 340} ${y - 18} l2 -46 m-1 18 l-14 -12 m14 4 l12 -14 m-12 -6 l-8 -10`, stroke: '#3a3348', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, g);
      for (const [bx, by] of [[ox + 60, y - 230], [ox + 92, y - 252], [ox + 260, y - 270]]) el('path', { d: `M${bx - 7} ${by} q3.5 -4 7 0 q3.5 -4 7 0 q-3.5 2 -7 4 q-3.5 -2 -7 -4 Z`, fill: '#2a2440' }, g);
      break;
    case 'river': // the far bank's hills and trees over the river
      wave(56, 40, far);
      for (let x = 4; x < vw; x += 22) el('circle', { cx: x, cy: y - 40, r: 10 + ((x * 7) % 5), fill: near }, g);
      el('rect', { x: 0, y: y - 36, width: vw, height: 40, fill: '#8fb3b4' }, g);
      for (let i = 0; i < 8; i++) el('rect', { x: (i * 61) % vw, y: y - 30 + (i % 4) * 7, width: 26, height: 2, rx: 1, fill: '#e3eeee', opacity: 0.6 }, g);
      break;
    case 'prairie': // wheat to the horizon, a shelterbelt and a windmill
      for (let x = 0; x < vw; x += 16) el('circle', { cx: x, cy: y - 44, r: 8 + ((x * 3) % 4), fill: '#7f8a6a' }, g);
      el('rect', { x: 0, y: y - 42, width: vw, height: 46, fill: far }, g);
      el('rect', { x: 0, y: y - 22, width: vw, height: 26, fill: near }, g);
      el('path', { d: `M${ox + 46} ${y - 40} L${ox + 50} ${y - 104} L${ox + 54} ${y - 40} Z`, fill: '#6f695e' }, g);
      el('circle', { cx: ox + 50, cy: y - 106, r: 14, fill: 'none', stroke: '#6f695e', 'stroke-width': 4, 'stroke-dasharray': '3 2' }, g);
      break;
    case 'yard': // the rail yard: low hills, a water tower, rails
      wave(34, 30, far);
      el('rect', { x: ox + 330, y: y - 70, width: 3, height: 70, fill: '#5d544c' }, g);
      el('rect', { x: ox + 357, y: y - 70, width: 3, height: 70, fill: '#5d544c' }, g);
      el('rect', { x: ox + 322, y: y - 118, width: 46, height: 50, rx: 4, fill: '#9b6e52' }, g);
      el('path', { d: `M${ox + 318} ${y - 116} L${ox + 345} ${y - 136} L${ox + 372} ${y - 116} Z`, fill: '#5d544c' }, g);
      for (const dy of [6, 14]) el('rect', { x: 0, y: y - dy, width: vw, height: 2, fill: '#8f949a' }, g);
      break;
    case 'desert': // rolling hills and a cactus or two (the Starlite's lobby window)
      wave(40, 50, far);
      wave(12, 34, near);
      cactus(g, ox + 26, y - 6, 0.9);
      cactus(g, ox + 372, y - 8, 0.7);
      break;
    default:
      wave(40, 50, far);
      wave(12, 34, near);
  }
}

function pine(g, x, base, k, fill, snow = false) {
  el('rect', { x: x - 1.5 * k, y: base - 8 * k, width: 3 * k, height: 8 * k, fill: '#4a3a33' }, g);
  el('path', { d: `M${x - 13 * k} ${base - 6 * k} L${x} ${base - 46 * k} L${x + 13 * k} ${base - 6 * k} Z`, fill }, g);
  if (snow) el('path', { d: `M${x - 5 * k} ${base - 32 * k} L${x} ${base - 46 * k} L${x + 5 * k} ${base - 32 * k} Z`, fill: '#f4f3f8' }, g);
}

function cactus(g, x, base, k) {
  const c = '#6f8f6a';
  el('rect', { x: x - 4 * k, y: base - 34 * k, width: 8 * k, height: 34 * k, rx: 4 * k, fill: c }, g);
  el('path', { d: `M${x - 4 * k} ${base - 16 * k} h-6 a3 3 0 0 1 -3 -3 v-8`, stroke: c, 'stroke-width': 5 * k, fill: 'none', 'stroke-linecap': 'round' }, g);
  el('path', { d: `M${x + 4 * k} ${base - 20 * k} h6 a3 3 0 0 0 3 -3 v-6`, stroke: c, 'stroke-width': 5 * k, fill: 'none', 'stroke-linecap': 'round' }, g);
}

// The building, drawn 286 wide with its front step at y = h (local units).
function building(g, L, name, h) {
  const w = 286;
  el('ellipse', { cx: w / 2, cy: h / 2, rx: w * 0.78, ry: h * 0.8, fill: 'url(#stGlow)', opacity: 0.32 }, g);
  roof(g, L, w);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: L.wall }, g);
  if (L.logs) for (let y = 12; y < h; y += 12) el('rect', { x: 0, y, width: w, height: 2, fill: '#b08a63', opacity: 0.45 }, g);
  if (L.stone) for (let y = 14, r = 0; y < h; y += 14, r++) for (let x = (r % 2) * 18; x < w; x += 36) el('rect', { x: x + 1, y: y - 13, width: 34, height: 12, rx: 2, fill: '#00000010' }, g);
  el('rect', { x: 0, y: 0, width: w, height: 10, fill: '#00000016' }, g);
  const rows = L.floors, fh = (h - 6) / rows;
  for (let r = 1; r < rows; r++) el('rect', { x: 0, y: fh * r - 2, width: w, height: 5, fill: '#8c6b52', opacity: 0.5 }, g);
  // Windows on every floor but the lobby, which gets the door.
  for (let r = 0; r < rows - 1; r++) {
    for (let i = 0; i < 5; i++) {
      const wx = 22 + i * 52, wy = 14 + r * fh;
      const lit = (i + r * 2) % 4 !== 2;
      const wh = Math.min(38, fh - 26);
      if (lit) el('circle', { cx: wx + 13, cy: wy + wh / 2, r: 30, fill: 'url(#stGlow)' }, g);
      el('rect', { x: wx, y: wy, width: 26, height: wh, rx: L.roofKind === 'castle' ? 13 : 6, fill: lit ? '#f7dc9a' : '#9eaab4' }, g);
      el('rect', { x: wx + 11.75, y: wy, width: 2.5, height: wh, fill: L.wall, opacity: 0.85 }, g);
      if (lit && (i + r) % 3 === 0) el('rect', { x: wx, y: wy, width: 26, height: 12, rx: 5, fill: '#e3b46e' }, g);
    }
  }
  // The treetop lodge: bark up both sides of the trunk, and the top two
  // floors split into two crowns with a rope bridge across the gap.
  if (L.tree) {
    for (const x of [-6, w - 4]) el('rect', { x, y: 0, width: 10, height: h, rx: 3, fill: '#80543a' }, g);
    const gx = w / 2 - 24, gy = -4, gh = fh * 2 + 2;
    el('rect', { x: gx, y: gy, width: 48, height: gh + 4, fill: '#8a76a0' }, g);
    for (const x of [gx - 4, gx + 46]) el('rect', { x, y: gy, width: 6, height: gh + 4, rx: 2, fill: '#80543a' }, g);
    el('path', { d: `M${gx} ${gh - 6} q24 8 48 0`, fill: 'none', stroke: '#c9a27a', 'stroke-width': 3 }, g);
    el('path', { d: `M${gx} ${gh - 24} q24 10 48 0`, fill: 'none', stroke: '#c9a27a', 'stroke-width': 1.6 }, g);
    for (let i = 1; i < 6; i++) el('rect', { x: gx + i * 8 - 0.6, y: gh - 22 + Math.sin((i / 6) * Math.PI) * 5, width: 1.2, height: 16, fill: '#c9a27a' }, g);
  }
  // The ice hotel: courses of clear ice blocks, an ice slide curling down
  // each side from the top floor.
  if (L.ice) {
    for (let y = 18, r = 0; y < h; y += 18, r++) {
      el('rect', { x: 0, y, width: w, height: 1.4, fill: '#a9c9dc', opacity: 0.7 }, g);
      for (let x = (r % 2) * 24 + 24; x < w; x += 48) el('rect', { x, y: y - 18, width: 1.4, height: 18, fill: '#a9c9dc', opacity: 0.6 }, g);
    }
    for (const [x, d] of [[-2, -1], [w + 2, 1]]) el('path', { d: `M${x} ${fh * 0.7} q${d * 14} 6 ${d * 14} 24 V${h - 18} q0 16 ${-d * 10} 18`, fill: 'none', stroke: '#cfe6f2', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
  }
  // Lobby: two big windows and the lit front door under an awning.
  const ly = (rows - 1) * fh + 12, lh = h - ly;
  for (const wx of [22, w - 82]) {
    el('circle', { cx: wx + 30, cy: ly + lh / 2, r: 40, fill: 'url(#stGlow)' }, g);
    el('rect', { x: wx, y: ly + 4, width: 60, height: lh - 22, rx: 7, fill: '#f7dc9a' }, g);
    el('rect', { x: wx + 28.75, y: ly + 4, width: 2.5, height: lh - 22, fill: L.wall, opacity: 0.85 }, g);
  }
  const dw = 52, dh = Math.min(64, lh - 4), dx = w / 2 - dw / 2, dy = h - dh;
  el('circle', { cx: w / 2, cy: dy + dh / 2, r: 50, fill: 'url(#stGlow)' }, g);
  el('rect', { x: dx, y: dy, width: dw, height: dh, rx: 6, fill: '#f9e0a0' }, g);
  el('rect', { x: dx + dw / 2 - 1.5, y: dy, width: 3, height: dh, fill: '#c9a46b' }, g);
  el('path', { d: `M${dx - 16} ${dy - 4} L${dx + dw + 16} ${dy - 4} L${dx + dw + 8} ${dy - 22} L${dx - 8} ${dy - 22} Z`, fill: L.roof }, g);
  for (let i = 0; i < 6; i++) el('rect', { x: dx - 12 + i * 14, y: dy - 6, width: 7, height: 6, fill: L.wall, opacity: 0.6 }, g);
  if (L.snow) el('path', { d: `M${dx - 17} ${dy - 22} q${(dw + 34) / 2} -8 ${dw + 34} 0 v3 h-${dw + 34} Z`, fill: '#f4f3f8' }, g);
  // The name board on the roof. A long name makes the board wider, then
  // the letters shrink to fit (as on the title picture).
  const bwid = Math.min(w - 20, Math.max(150, name.length * 9.6 + 24));
  const fs = Math.min(18, (18 * (bwid - 20)) / (name.length * 9.6));
  const by = ROOFS[L.roofKind].board;
  el('rect', { x: w / 2 - bwid / 2 + 30, y: by + 30, width: 4, height: 22, fill: '#8c6b52' }, g);
  el('rect', { x: w / 2 + bwid / 2 - 34, y: by + 30, width: 4, height: 22, fill: '#8c6b52' }, g);
  el('rect', { x: w / 2 - bwid / 2, y: by, width: bwid, height: 36, rx: 12, fill: '#f6efe0' }, g);
  const t = el('text', { x: w / 2, y: by + 23.5, 'text-anchor': 'middle', 'font-family': FONT, 'font-style': 'italic', 'font-weight': 700, 'font-size': fs.toFixed(1), fill: INK }, g);
  t.textContent = name;
}

// The roof: a different shape for each kind of building.
function roof(g, L, w) {
  const c = L.roof;
  switch (L.roofKind) {
    case 'deco': // Art Deco: a stepped crown with a spire
      el('rect', { x: -6, y: -14, width: w + 12, height: 16, fill: c }, g);
      el('rect', { x: 40, y: -34, width: w - 80, height: 22, fill: c }, g);
      el('rect', { x: 100, y: -52, width: w - 200, height: 20, fill: c }, g);
      el('rect', { x: w / 2 - 3, y: -96, width: 6, height: 46, fill: '#d6a441' }, g);
      for (let x = 8; x < w; x += 22) el('rect', { x, y: -11, width: 10, height: 4, fill: '#d6a441', opacity: 0.8 }, g);
      break;
    case 'lodge': // a steep log-lodge roof with a stone chimney
      el('rect', { x: w - 70, y: -78, width: 24, height: 60, fill: '#8f8a83' }, g);
      el('path', { d: `M-14 2 L${w / 2} -64 L${w + 14} 2 Z`, fill: c }, g);
      el('path', { d: `M-14 2 L${w / 2} -64 L${w + 14} 2`, fill: 'none', stroke: '#5a3a26', 'stroke-width': 4 }, g);
      break;
    case 'chalet': // an alpine chalet roof, deep eaves and a snow cap
      el('path', { d: `M-22 6 L${w / 2} -60 L${w + 22} 6 Z`, fill: c }, g);
      el('path', { d: `M-22 6 L${w / 2} -60 L${w + 22} 6 L${w + 10} 6 L${w / 2} -50 L-10 6 Z`, fill: '#f4f3f8' }, g);
      for (const x of [w * 0.18, w * 0.4, w * 0.62, w * 0.84]) el('path', { d: `M${x} 6 l2 10 l2 -10 Z`, fill: '#e8eef4' }, g);
      break;
    case 'mansard': // a grand mansard with dormers and a flag
      el('path', { d: `M-10 2 L14 -46 L${w - 14} -46 L${w + 10} 2 Z`, fill: c }, g);
      for (let x = 40; x < w - 40; x += 52) {
        el('rect', { x, y: -36, width: 22, height: 26, rx: 11, fill: '#f7dc9a' }, g);
        el('circle', { cx: x + 11, cy: -24, r: 24, fill: 'url(#stGlow)' }, g);
      }
      el('rect', { x: 10, y: -50, width: w - 20, height: 6, fill: '#d6a441' }, g);
      el('rect', { x: w / 2 - 1.5, y: -110, width: 3, height: 50, fill: INK }, g);
      el('path', { d: `M${w / 2 + 1.5} -110 l26 7 l-26 7 Z`, fill: '#c96f5a' }, g);
      break;
    case 'adobe': // a flat roof with a stepped parapet and roof beams
      el('path', { d: `M-4 2 V-18 H40 V-28 H${w - 40} V-18 H${w + 4} V2 Z`, fill: c }, g);
      for (let x = 20; x < w; x += 36) el('rect', { x, y: 4, width: 8, height: 5, rx: 2, fill: '#7d4a32' }, g);
      break;
    case 'canopy': // a great crown of leaves over a shake roof
      for (const [cx, cy, r, k] of [[-6, -26, 34, 0], [60, -52, 44, 1], [w / 2, -66, 48, 0], [w - 60, -54, 44, 1], [w + 6, -26, 34, 0]]) {
        el('circle', { cx, cy: cy + 4, r, fill: '#466b46' }, g);
        el('circle', { cx: cx - 4, cy, r: r * 0.86, fill: k ? '#6c9a63' : c }, g);
      }
      el('path', { d: `M-14 4 L10 -14 L${w - 10} -14 L${w + 14} 4 Z`, fill: '#80543a' }, g);
      break;
    case 'dome': // a low snow dome with an ice tower and a lantern on top
      el('path', { d: `M-10 4 Q${w / 2} -96 ${w + 10} 4 Z`, fill: '#f4f8fb' }, g);
      for (const k of [1, 2, 3]) el('path', { d: `M${-10 + k * 18} 2 Q${w / 2} ${-96 + k * 26} ${w + 10 - k * 18} 2`, fill: 'none', stroke: '#cddbe5', 'stroke-width': 1.4 }, g);
      el('rect', { x: w / 2 - 22, y: -84, width: 44, height: 86, fill: '#d8eaf3' }, g);
      el('rect', { x: w / 2 - 7, y: -70, width: 14, height: 20, rx: 7, fill: '#f7dc9a' }, g);
      el('path', { d: `M${w / 2 - 28} -82 L${w / 2} -112 L${w / 2 + 28} -82 Z`, fill: c }, g);
      el('circle', { cx: w / 2, cy: -114, r: 4, fill: '#fff1c4' }, g);
      el('circle', { cx: w / 2, cy: -114, r: 16, fill: 'url(#stGlow)' }, g);
      break;
    case 'castle': // battlements and two turrets with pointed roofs
      el('rect', { x: -4, y: -20, width: w + 8, height: 22, fill: L.wall }, g);
      for (let x = -4; x < w; x += 24) el('rect', { x, y: -32, width: 14, height: 14, fill: L.wall }, g);
      for (const tx of [-18, w - 26]) {
        el('rect', { x: tx, y: -56, width: 44, height: 70, fill: '#9893a7' }, g);
        el('path', { d: `M${tx - 6} -56 L${tx + 22} -112 L${tx + 50} -56 Z`, fill: c }, g);
        el('rect', { x: tx + 16, y: -40, width: 12, height: 18, rx: 6, fill: '#f7dc9a' }, g);
      }
      break;
    case 'stacks': { // a riverboat: the texas deck, a striped awning, the pilot house and two tall stacks
      el('rect', { x: -6, y: -12, width: w + 12, height: 14, fill: '#f8f3e7' }, g);
      el('rect', { x: -6, y: -12, width: w + 12, height: 3, fill: '#d2ad5a' }, g);
      el('rect', { x: -6, y: -24, width: w / 2 + 6, height: 12, fill: '#fbf6ea' }, g);
      for (let x = -6; x < w / 2; x += 18) el('rect', { x, y: -24, width: 9, height: 12, fill: c }, g);
      el('rect', { x: 18, y: -46, width: 50, height: 34, fill: '#f8f3e7' }, g);
      for (let i = 0; i < 3; i++) el('rect', { x: 23 + i * 15, y: -40, width: 11, height: 14, rx: 2, fill: '#f7dc9a' }, g);
      el('path', { d: 'M12 -45 L74 -45 L69 -54 L17 -54 Z', fill: c }, g);
      for (const sx of [w - 50, w - 26]) {
        el('rect', { x: sx - 7, y: -100, width: 14, height: 90, fill: '#34302f' }, g);
        el('rect', { x: sx - 8, y: -60, width: 16, height: 4, fill: '#d2ad5a' }, g);
        el('path', { d: `M${sx - 12} -100 L${sx - 8} -112 L${sx - 4} -102 L${sx} -114 L${sx + 4} -102 L${sx + 8} -112 L${sx + 12} -100 Z`, fill: '#34302f' }, g);
      }
      break;
    }
    case 'elevator': // a grain elevator: a low gable and the tall head house on top
      el('path', { d: `M-8 2 L${w / 2} -26 L${w + 8} 2 Z`, fill: c }, g);
      el('rect', { x: w - 84, y: -98, width: 64, height: 90, fill: L.wall }, g);
      el('path', { d: `M${w - 92} -96 L${w - 52} -122 L${w - 12} -96 Z`, fill: c }, g);
      el('rect', { x: w - 60, y: -86, width: 16, height: 18, rx: 2, fill: '#f7dc9a' }, g);
      el('circle', { cx: w - 52, cy: -44, r: 9, fill: '#f6efe2' }, g);
      el('circle', { cx: w - 52, cy: -44, r: 4, fill: '#e0cfa8' }, g);
      break;
    case 'barrel': // a roundhouse: a barrel roof, a row of clerestory windows, two smoke jacks
      el('rect', { x: 46, y: -58, width: 12, height: 36, fill: '#4a4643' }, g);
      el('rect', { x: w - 58, y: -58, width: 12, height: 36, fill: '#4a4643' }, g);
      el('path', { d: `M-10 4 Q${w / 2} -82 ${w + 10} 4 Z`, fill: c }, g);
      el('rect', { x: 80, y: -54, width: w - 160, height: 16, fill: '#d8c7ad' }, g);
      for (let x = 86; x < w - 90; x += 14) el('rect', { x, y: -50, width: 8, height: 9, rx: 2, fill: '#f7dc9a' }, g);
      break;
    case 'chateau': // a railway hotel: copper roofs on two towers, a glass skybridge between
      for (const [x0, x1] of [[-8, 122], [164, w + 8]]) {
        el('path', { d: `M${x0} 2 L${x0 + 26} -70 L${x1 - 26} -70 L${x1} 2 Z`, fill: c }, g);
        el('rect', { x: (x0 + x1) / 2 - 10, y: -46, width: 20, height: 26, rx: 10, fill: '#f7dc9a' }, g);
      }
      el('rect', { x: 122, y: -14, width: 42, height: 16, fill: '#bcd6dc' }, g);
      el('rect', { x: 56, y: -96, width: 3, height: 28, fill: INK }, g);
      el('path', { d: 'M59 -96 l20 6 l-20 6 Z', fill: '#8a2f3a' }, g);
      break;
    default: { // gable: the motel's tiled roof with a chimney
      el('rect', { x: w - 66, y: -62, width: 20, height: 34, fill: '#a5503f' }, g);
      el('path', { d: `M-12 0 L30 -40 L${w - 30} -40 L${w + 12} 0 Z`, fill: c }, g);
      for (let i = 0; i < 9; i++) el('path', { d: `M${10 + i * 31} -8 q15 -9 30 0`, fill: 'none', stroke: '#00000022', 'stroke-width': 2 }, g);
    }
  }
}
