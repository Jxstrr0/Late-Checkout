// Story: a few comic panels open the game and each hotel, following Maggie
// (or Milo, js/hero.js) from the Starlite Motel up the coast to the last open
// hotel (design doc, "Structure").
// Each panel is a small SVG scene plus one caption. Captions are written for
// Maggie, with {she} and {her} for her words; heroText (js/hero.js) swaps in
// the picked innkeeper's name and words before they are shown.

import { drawBoSvg } from './bo.js';
import { supporter } from './supporter.js';
import { drawKeepsake } from './keepsakes.js';
import { chapterKeys, HOTELS, HOTEL_KEYS, HONOURS } from './config.js';
import { shade } from './style-draw.js';

const COUNT = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
};
const P = { ink: '#4e3d31', cream: '#f6efe0', terra: '#c96f5a', sage: '#7fa287', blue: '#7890ad', plum: '#8d6a9f', mustard: '#d6a441', sky: '#c7d8d6', wall: '#efe3cf', wood: '#9a6b4b', skin: '#f0cfb0', hair: '#a8552f', jeans: '#5f7d9b' };

// Maggie (sketch M1): auburn top bun, big round glasses, mustard cardigan over
// a cream tee, rolled jeans, white sneakers, a big head on a slim body.
// tint = { top, tee, hair, hairdo, beard, glasses, skin }: the innkeeper's
// picked look (js/hero.js, the shop), if any. Milo is the same figure with
// his short hair and stubble. The comic panels pass no tint and get
// `panelTint`, the picked innkeeper's starting look (set by drawPanel).
let panelTint = {};
function maggie(g, x, y, s = 1, mood = 'calm', tint = {}) {
  tint = { ...panelTint, ...tint };
  const m = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, g);
  el('rect', { x: -9, y: -34, width: 7, height: 30, rx: 3, fill: P.jeans }, m);
  el('rect', { x: 2, y: -34, width: 7, height: 30, rx: 3, fill: P.jeans }, m);
  el('rect', { x: -10, y: -8, width: 9, height: 4, fill: '#dfe7ec' }, m);
  el('rect', { x: 1, y: -8, width: 9, height: 4, fill: '#dfe7ec' }, m);
  el('rect', { x: -12, y: -4, width: 11, height: 5, rx: 2, fill: '#fff' }, m);
  el('rect', { x: 1, y: -4, width: 11, height: 5, rx: 2, fill: '#fff' }, m);
  el('rect', { x: -13, y: -70, width: 26, height: 40, rx: 9, fill: tint.top || P.mustard }, m);
  el('rect', { x: -5, y: -70, width: 10, height: 34, rx: 3, fill: tint.tee || P.cream }, m);
  const hair = tint.hair || P.hair, hairdo = tint.hairdo || 'bun', beard = tint.beard || 'none';
  el('circle', { cx: 0, cy: -92, r: 21, fill: tint.skin || P.skin }, m);
  el('path', { d: 'M-21 -92 Q-22 -116 0 -116 Q22 -116 21 -92 Q14 -106 0 -106 Q-14 -106 -21 -92 Z', fill: hair }, m);
  shortHairSvg(m, hairdo, hair);
  if (beard === 'stubble') el('path', { d: 'M-18 -88 Q-17 -70 0 -69.5 Q17 -70 18 -88 Q10 -77 0 -77 Q-10 -77 -18 -88 Z', fill: P.ink, opacity: 0.16 }, m);
  if (beard === 'beard') el('path', { d: 'M-20.2 -87 Q-19 -67 0 -66.5 Q19 -67 20.2 -87 Q12 -79 0 -80 Q-12 -79 -20.2 -87 Z', fill: shade(hair, -0.12) }, m);
  if (beard === 'beard' || beard === 'moustache') el('path', { d: 'M0 -84 Q-6 -86.5 -10 -81 Q-5 -81.6 0 -81.2 Q5 -81.6 10 -81 Q6 -86.5 0 -84 Z', fill: shade(hair, -0.25) }, m);
  const glasses = tint.glasses || 'round';
  if (glasses !== 'square' && glasses !== 'none') for (const gx of [-8, 8]) el('circle', { cx: gx, cy: -92, r: 7, fill: 'none', stroke: P.ink, 'stroke-width': 2 }, m);
  if (glasses === 'square') for (const gx of [-8, 8]) el('rect', { x: gx - 7, y: -98, width: 14, height: 11.5, rx: 2.5, fill: 'none', stroke: P.ink, 'stroke-width': 2 }, m);
  if (glasses !== 'none') el('line', { x1: -1, y1: -92, x2: 1, y2: -92, stroke: P.ink, 'stroke-width': 2 }, m);
  for (const gx of [-8, 8]) el('circle', { cx: gx, cy: -92, r: 1.8, fill: P.ink }, m);
  const low = beard === 'beard' || beard === 'moustache' ? 2 : 0;
  const mouth = { calm: `M-5 ${-80 + low} Q0 ${-77 + low} 5 ${-80 + low}`, happy: `M-6 ${-81 + low} Q0 ${-74 + low} 6 ${-81 + low}`, tired: `M-5 ${-78 + low} Q0 ${-81 + low} 5 ${-78 + low}`, wow: `M-3 ${-79 + low} a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0` }[mood];
  el('path', { d: mouth, fill: mood === 'wow' ? P.ink : 'none', stroke: beard === 'beard' ? P.cream : P.ink, 'stroke-width': 2, 'stroke-linecap': 'round' }, m);
  return m;
}

// The top of the head: Maggie's bun, or the innkeeper's short hair (a
// tousled crop, a mop of curls or a swept-up quiff), as in js/style-draw.js.
function shortHairSvg(m, hairdo, hair) {
  if (hairdo === 'crop') {
    for (const [cx, cy, r] of [[-11, -110, 8.5], [0, -113, 9.5], [11, -110, 8]]) el('circle', { cx, cy, r, fill: hair }, m);
  } else if (hairdo === 'curls') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.08 + i * 0.14);
      el('circle', { cx: Math.cos(a) * 20, cy: -95 + Math.sin(a) * 20, r: 7.5, fill: i % 2 ? shade(hair, -0.08) : hair }, m);
    }
    for (const cx of [-7, 7]) el('circle', { cx, cy: -116, r: 7.5, fill: hair }, m);
  } else if (hairdo === 'swoop') {
    el('path', { d: 'M-17 -106 Q-9 -123 7 -123 Q22 -121 18 -108 Q6 -114 -17 -106 Z', fill: hair }, m);
  } else {
    el('circle', { cx: 0, cy: -120, r: 9, fill: hair }, m);
  }
}

function sky(g, colour = P.sky) {
  el('rect', { x: 0, y: 0, width: 300, height: 220, fill: colour }, g);
}
function ground(g, colour = '#cfd8b8', y = 180) {
  el('rect', { x: 0, y, width: 300, height: 220 - y, fill: colour }, g);
}
function building(g, x, y, w, h, colour, floors, sign, roof = P.terra) {
  el('rect', { x, y, width: w, height: h, fill: colour }, g);
  el('path', { d: `M${x - 8} ${y} L${x + 18} ${y - 18} L${x + w - 18} ${y - 18} L${x + w + 8} ${y} Z`, fill: roof }, g);
  const fh = h / floors;
  // Windows sit 10 down from each floor line; on a squat building (floors
  // under 28 tall) they shrink to fit rather than go negative and vanish.
  const roomy = fh - 22 >= 6, wy = roomy ? 10 : fh * 0.25, wh = roomy ? fh - 22 : fh * 0.5;
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < Math.max(2, Math.floor(w / 34)); i++) {
      el('rect', { x: x + 10 + i * 34, y: y + wy + f * fh, width: 18, height: wh, rx: 3, fill: f === floors - 1 && i === 0 ? P.mustard : '#e6eef0' }, g);
    }
  }
  if (sign) {
    el('rect', { x: x + w / 2 - 50, y: y - 15, width: 100, height: 13, rx: 5, fill: P.cream }, g);
    const t = el('text', { x: x + w / 2, y: y - 5, 'text-anchor': 'middle', 'font-size': 9, 'font-style': 'italic', 'font-weight': 700, fill: P.ink, 'font-family': 'Jost, "Century Gothic", sans-serif' }, g);
    t.textContent = sign;
  }
}
// A small cream name board, centred on cx with its baseline at y.
function nameBoard(g, cx, y, name, w = 100) {
  el('rect', { x: cx - w / 2, y: y - 10, width: w, height: 13, rx: 5, fill: P.cream }, g);
  const t = el('text', { x: cx, y, 'text-anchor': 'middle', 'font-size': 9, 'font-style': 'italic', 'font-weight': 700, fill: P.ink, 'font-family': 'Jost, "Century Gothic", sans-serif' }, g);
  t.textContent = name;
}
function suitcase(g, x, y, c = P.terra) {
  el('path', { d: `M${x + 6} ${y} q0 -7 7 -7 q7 0 7 7`, fill: 'none', stroke: P.ink, 'stroke-width': 2 }, g);
  el('rect', { x, y, width: 26, height: 22, rx: 4, fill: c }, g);
}

// A guest of honour for the closing panels: a simple figure in their
// colours. o = { body, hair, legs, hat, glasses, scale }.
function honoured(g, x, y, o = {}) {
  const m = el('g', { transform: `translate(${x} ${y}) scale(${o.scale || 1})` }, g);
  el('rect', { x: -8, y: -30, width: 6, height: 28, rx: 3, fill: o.legs || '#5c4535' }, m);
  el('rect', { x: 2, y: -30, width: 6, height: 28, rx: 3, fill: o.legs || '#5c4535' }, m);
  el('rect', { x: -12, y: -62, width: 24, height: 36, rx: 9, fill: o.body || P.plum }, m);
  el('circle', { cx: 0, cy: -80, r: 17, fill: o.skin || P.skin }, m);
  el('path', { d: 'M-17 -80 Q-18 -100 0 -100 Q18 -100 17 -80 Q11 -92 0 -92 Q-11 -92 -17 -80 Z', fill: o.hair || '#dcd6cc' }, m);
  if (o.glasses === 'dark') {
    for (const gx of [-6.5, 6.5]) el('rect', { x: gx - 5, y: -84, width: 10, height: 6, rx: 2.5, fill: P.ink }, m);
  } else if (o.glasses) {
    for (const gx of [-6, 6]) el('circle', { cx: gx, cy: -80, r: 5, fill: 'none', stroke: P.ink, 'stroke-width': 1.5 }, m);
  }
  if (!o.glasses || o.glasses !== 'dark') for (const gx of [-6, 6]) el('circle', { cx: gx, cy: -80, r: 1.5, fill: P.ink }, m);
  el('path', { d: 'M-4 -71 Q0 -67 4 -71', fill: 'none', stroke: P.ink, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, m);
  if (o.hat) el('path', { d: o.hat, fill: o.hatColour || P.ink }, m);
  // The gold rosette every guest of honour wears.
  el('circle', { cx: -6, cy: -52, r: 4, fill: P.mustard }, m);
  el('path', { d: 'M-8 -49 L-10 -42 L-6 -45 L-2 -42 L-4 -49 Z', fill: '#c96f5a' }, m);
  return m;
}

// Delphine Rook: emerald blazer, a black bob with one silver streak, the
// brass rook pin. mood 'watch' holds up her stopwatch.
function rook(g, x, y, s = 1, mood = 'calm') {
  const m = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, g);
  el('rect', { x: -8, y: -30, width: 6, height: 28, rx: 3, fill: '#2b2b33' }, m);
  el('rect', { x: 2, y: -30, width: 6, height: 28, rx: 3, fill: '#2b2b33' }, m);
  el('rect', { x: -13, y: -63, width: 26, height: 38, rx: 9, fill: '#2f7d5b' }, m);
  el('path', { d: 'M-4 -63 L0 -50 L4 -63 Z', fill: '#f6efe0' }, m); // the collar
  el('circle', { cx: -7, cy: -52, r: 2.6, fill: '#c9a048' }, m); // the rook pin
  el('circle', { cx: 0, cy: -80, r: 17, fill: '#e8c4a6' }, m);
  el('path', { d: 'M-19 -72 Q-21 -100 0 -100 Q21 -100 19 -72 L14 -72 Q14 -90 0 -90 Q-14 -90 -14 -72 Z', fill: '#1f1f26' }, m);
  el('path', { d: 'M6 -99 Q12 -92 13 -80', fill: 'none', stroke: '#d9dde2', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, m); // the silver streak
  for (const gx of [-6, 6]) el('circle', { cx: gx, cy: -80, r: 1.5, fill: P.ink }, m);
  el('path', { d: 'M-5 -72 Q0 -69 6 -73', fill: 'none', stroke: P.ink, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, m); // a sly half smile
  if (mood === 'watch') {
    el('rect', { x: 12, y: -64, width: 6, height: 16, rx: 3, fill: '#2f7d5b' }, m);
    el('circle', { cx: 16, cy: -70, r: 6, fill: '#c9a048' }, m);
    el('circle', { cx: 16, cy: -70, r: 4.2, fill: '#f6efe0' }, m);
  }
  return m;
}

const SCENES = {
  office: (g) => {
    sky(g, '#b9c1c4');
    for (let i = 0; i < 14; i++) el('line', { x1: 20 + i * 21, y1: 0, x2: 10 + i * 21, y2: 40, stroke: '#9aa5a9', 'stroke-width': 2 }, g); // rain
    el('rect', { x: 0, y: 40, width: 300, height: 180, fill: '#d6d9d2' }, g);
    for (const x of [20, 110, 200]) el('rect', { x, y: 56, width: 70, height: 50, fill: '#c3c8c2' }, g);
    el('rect', { x: 40, y: 150, width: 220, height: 10, fill: '#a8a29a' }, g);
    el('rect', { x: 150, y: 116, width: 52, height: 34, rx: 3, fill: '#5b4a3b' }, g);
    el('rect', { x: 154, y: 120, width: 44, height: 26, fill: '#9fb7c0' }, g);
    for (let i = 0; i < 5; i++) el('rect', { x: 70 + (i % 2) * 4, y: 140 - i * 6, width: 40, height: 6, fill: i % 2 ? '#fff' : '#efe9dc' }, g);
    maggie(g, 230, 212, 0.95, 'tired');
  },
  forSale: (g) => {
    sky(g, '#e6d3b0');
    el('circle', { cx: 240, cy: 50, r: 22, fill: '#f2c48a' }, g);
    ground(g, '#d9c9a2', 160);
    building(g, 40, 92, 150, 68, '#d8c6a8', 2, 'Starlite Motel', '#b07a62');
    for (const [x, y] of [[60, 104], [130, 136]]) el('rect', { x, y, width: 26, height: 10, fill: '#8c6b52', transform: `rotate(-8 ${x} ${y})` }, g);
    el('rect', { x: 206, y: 120, width: 6, height: 60, fill: P.wood }, g);
    el('rect', { x: 186, y: 104, width: 64, height: 30, rx: 4, fill: P.cream }, g);
    const t = el('text', { x: 218, y: 124, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: P.terra, 'font-family': 'Jost, "Century Gothic", sans-serif' }, g);
    t.textContent = 'FOR SALE';
    maggie(g, 262, 214, 0.8, 'wow');
  },
  arrive: (g) => {
    sky(g);
    ground(g);
    building(g, 30, 80, 200, 100, '#e9d7b8', 2, 'Starlite Motel');
    el('rect', { x: 0, y: 186, width: 300, height: 10, fill: '#b9a58c' }, g);
    suitcase(g, 236, 186);
    maggie(g, 268, 212, 0.85, 'happy');
  },
  city: (g) => {
    sky(g, '#d7dde0');
    for (const [x, h] of [[0, 90], [40, 120], [200, 130], [250, 100]]) el('rect', { x, y: 180 - h, width: 46, height: h, fill: '#b9c1c4' }, g);
    building(g, 92, 60, 104, 120, '#d9b9a6', 3, 'Hotel Marlow', '#8d6a9f');
    ground(g, '#c9c3b6', 180);
    suitcase(g, 214, 186, P.plum);
    maggie(g, 254, 212, 0.85, 'calm');
  },
  lake: (g) => {
    sky(g, '#d4e0dd');
    el('path', { d: 'M0 120 L60 70 L110 110 L170 60 L240 116 L300 90 L300 140 L0 140 Z', fill: '#9fb39a' }, g);
    el('rect', { x: 0, y: 140, width: 300, height: 40, fill: '#a9c4c9' }, g);
    building(g, 150, 96, 120, 64, '#c8a07c', 3, 'Stillwater Lodge', '#7d5439');
    ground(g, '#cfd8b8', 180);
    maggie(g, 70, 212, 0.85, 'happy');
    el('rect', { x: 92, y: 150, width: 18, height: 16, rx: 3, fill: P.cream }, g); // coffee cup
  },
  mountain: (g) => {
    sky(g, '#dfe6ea');
    el('path', { d: 'M0 150 L70 40 L120 110 L180 30 L260 130 L300 100 L300 180 L0 180 Z', fill: '#b5c2bd' }, g);
    el('path', { d: 'M58 60 L70 40 L82 60 Z M168 50 L180 30 L192 50 Z', fill: '#fff' }, g);
    building(g, 96, 84, 120, 96, '#b8a28a', 4, 'Larch Ridge Resort', '#5f7d6b');
    ground(g, '#eef2f2', 180);
    maggie(g, 252, 212, 0.85, 'calm');
    el('rect', { x: 228, y: 150, width: 12, height: 30, fill: '#3f5f6b' }, g); // the porter
    el('circle', { cx: 234, cy: 142, r: 7, fill: P.skin }, g);
    el('rect', { x: 227, y: 132, width: 14, height: 5, fill: '#c8553d' }, g);
  },
  grand: (g) => {
    sky(g, '#e9dfcf');
    building(g, 50, 50, 200, 130, '#efe3cf', 4, 'The Grand Tamarack', '#4f86a0');
    el('rect', { x: 130, y: 146, width: 40, height: 34, rx: 6, fill: P.terra }, g);
    ground(g, '#c9a98a', 180);
    for (const x of [40, 260]) el('circle', { cx: x, cy: 170, r: 12, fill: P.sage }, g);
    maggie(g, 100, 214, 0.85, 'wow');
  },
  boardwalk: (g) => {
    // The Sandpiper as it stands in the game: three floors of sandy shiplap,
    // the sun deck on top with the beach shack and two striped huts, and
    // the lighthouse that carries the lift.
    sky(g, '#d8e8ea');
    el('circle', { cx: 46, cy: 40, r: 16, fill: '#f7e3a6' }, g);
    for (const [x, y] of [[96, 30], [116, 22], [250, 36]]) el('path', { d: `M${x - 6} ${y} q3 -4 6 0 q3 -4 6 0`, fill: 'none', stroke: '#8c8f8a', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
    el('rect', { x: 0, y: 122, width: 300, height: 46, fill: '#8dbac0' }, g); // the sea
    el('rect', { x: 0, y: 122, width: 300, height: 1.5, fill: '#eef6f5' }, g);
    for (const x of [14, 230, 262]) el('path', { d: `M${x} 140 q6 -4 12 0 q6 4 12 0`, fill: 'none', stroke: '#e8f3f3', 'stroke-width': 2 }, g);
    // The hotel, its deck and its huts.
    el('rect', { x: 70, y: 98, width: 124, height: 70, fill: '#f4ecdc' }, g);
    for (let y = 104; y < 168; y += 6) el('rect', { x: 70, y, width: 124, height: 0.8, fill: '#e2d6bf' }, g);
    for (const y of [104, 126, 148]) for (const x of [80, 108, 136, 164]) el('rect', { x, y, width: 16, height: 14, rx: 7, fill: (x + y) % 3 ? '#f7dc9a' : '#cfe3e4', stroke: '#c9a85a', 'stroke-width': 1.2 }, g);
    el('rect', { x: 68, y: 96, width: 128, height: 4, fill: '#a08c74' }, g);
    for (let x = 72; x < 194; x += 6) el('rect', { x, y: 84, width: 1.6, height: 12, fill: '#fbf7ee' }, g);
    el('rect', { x: 70, y: 83, width: 124, height: 2.4, fill: '#fbf7ee' }, g);
    el('rect', { x: 74, y: 76, width: 40, height: 20, rx: 2, fill: '#e9c98a' }, g); // the beach shack
    for (let i = 0; i < 6; i++) el('path', { d: `M${72 + i * 7.33} 70 h7.33 v7 q-3.66 4 -7.33 0 Z`, fill: i % 2 ? '#fbf5e6' : '#df7a64' }, g);
    for (const [hx, body, roof] of [[124, '#e58a73', '#4f8f8c'], [154, '#7fbcae', '#d46f5a']]) {
      el('rect', { x: hx, y: 76, width: 22, height: 20, fill: '#fbf4e4' }, g);
      for (let i = 0; i < 4; i++) if (i % 2 === 0) el('rect', { x: hx + i * 5.5, y: 80, width: 5.5, height: 16, fill: body }, g);
      el('rect', { x: hx + 7, y: 82, width: 8, height: 14, rx: 2, fill: '#fbf7ee' }, g);
      el('path', { d: `M${hx - 3} 77 L${hx + 11} 64 L${hx + 25} 77 Z`, fill: roof }, g);
    }
    // The pergola beam and its name board.
    el('rect', { x: 66, y: 60, width: 130, height: 4, rx: 1.5, fill: '#fbf7ee' }, g);
    el('rect', { x: 68, y: 60, width: 3, height: 24, fill: '#fbf7ee' }, g);
    el('rect', { x: 82, y: 46, width: 100, height: 13, rx: 5, fill: P.cream }, g);
    const t = el('text', { x: 132, y: 56, 'text-anchor': 'middle', 'font-size': 9, 'font-style': 'italic', 'font-weight': 700, fill: P.ink, 'font-family': 'Jost, "Century Gothic", sans-serif' }, g);
    t.textContent = 'The Sandpiper';
    // The lighthouse.
    el('path', { d: 'M206 30 L120 14 L120 40 Z', fill: '#fff3c4', opacity: 0.45 }, g);
    el('rect', { x: 194, y: 42, width: 24, height: 126, fill: '#fbf7ee' }, g);
    for (const y of [56, 84, 112, 140]) el('rect', { x: 194, y, width: 24, height: 8, fill: '#df7a64' }, g);
    el('rect', { x: 199, y: 26, width: 14, height: 14, fill: '#f7dc9a', stroke: '#4f5961', 'stroke-width': 2 }, g);
    el('path', { d: 'M197 26 Q206 12 215 26 Z', fill: '#df7a64' }, g);
    el('rect', { x: 190, y: 39, width: 32, height: 4, rx: 1.5, fill: '#4f5961' }, g);
    // The beach and the boardwalk.
    ground(g, '#ecd9b0', 168);
    el('rect', { x: 0, y: 166, width: 300, height: 8, fill: '#c9a27a' }, g);
    for (let x = 12; x < 300; x += 22) el('rect', { x, y: 166, width: 1, height: 8, fill: '#a9845e' }, g);
    el('path', { d: 'M20 150 q18 -22 36 0 Z', fill: '#df7a64' }, g); // a beach umbrella
    el('path', { d: 'M32 141 q6 -12 12 0 Z', fill: '#fbf5e6' }, g);
    el('rect', { x: 37, y: 150, width: 2, height: 20, fill: '#8c6b52' }, g);
    suitcase(g, 222, 186, '#7fbcae');
    maggie(g, 266, 214, 0.8, 'happy');
  },
  canyon: (g) => {
    sky(g, '#f1d2b0');
    el('circle', { cx: 60, cy: 46, r: 16, fill: '#f7e3a6' }, g);
    // Red rock mesas behind the lodge.
    el('path', { d: 'M0 150 L0 96 L40 96 L52 110 L96 110 L104 150 Z', fill: '#c8714f' }, g);
    el('path', { d: 'M196 150 L206 88 L262 88 L270 104 L300 104 L300 150 Z', fill: '#b5603f' }, g);
    // The lodge in two halves, the right half up a step.
    el('rect', { x: 92, y: 112, width: 58, height: 60, fill: '#f2dcc0' }, g);
    el('rect', { x: 150, y: 100, width: 62, height: 72, fill: '#ecd0ae' }, g);
    el('rect', { x: 88, y: 106, width: 66, height: 7, fill: '#c8714f' }, g);
    el('rect', { x: 146, y: 94, width: 70, height: 7, fill: '#c8714f' }, g);
    for (const [x, y] of [[104, 124], [128, 124], [104, 148], [128, 148], [162, 112], [188, 112], [162, 138], [188, 138]]) el('rect', { x, y, width: 12, height: 14, rx: 2, fill: '#3f8f94' }, g);
    // The arrow sign on its pole.
    el('rect', { x: 236, y: 112, width: 3, height: 60, fill: '#8c6b52' }, g);
    el('path', { d: 'M214 104 L258 104 L268 112 L258 120 L214 120 Z', fill: '#e3a35a' }, g);
    // The name board on the high half's roof.
    el('rect', { x: 160, y: 84, width: 2, height: 10, fill: '#8c6b52' }, g);
    el('rect', { x: 200, y: 84, width: 2, height: 10, fill: '#8c6b52' }, g);
    nameBoard(g, 181, 86, 'Red Mesa Motor Lodge', 112);
    ground(g, '#e2b98c', 172);
    maggie(g, 60, 214, 0.8, 'happy');
  },
  castle: (g) => {
    sky(g, '#3c3f5c');
    el('circle', { cx: 236, cy: 44, r: 18, fill: '#f1ead2' }, g); // a full moon
    // The castle: a keep with battlements and a tall tower, one window lit.
    el('rect', { x: 70, y: 96, width: 120, height: 76, fill: '#9a98a6' }, g);
    for (let x = 70; x < 186; x += 16) el('rect', { x, y: 88, width: 10, height: 10, fill: '#9a98a6' }, g);
    el('rect', { x: 186, y: 64, width: 34, height: 108, fill: '#84829a' }, g);
    el('path', { d: 'M182 64 L203 30 L224 64 Z', fill: '#5c4f6e' }, g);
    for (const [x, y, lit] of [[90, 112, 0], [120, 112, 1], [150, 112, 0], [197, 84, 0]]) el('rect', { x, y, width: 12, height: 18, rx: 6, fill: lit ? '#f2d27a' : '#4f4a66' }, g);
    el('path', { d: 'M118 172 L118 150 Q130 138 142 150 L142 172 Z', fill: '#4a372b' }, g); // the great door
    nameBoard(g, 130, 140, 'Ravenmoor Castle Inn', 110); // over the great door
    ground(g, '#5a5468', 172);
    // A bat across the moon.
    el('path', { d: 'M226 50 q4 -5 8 0 q4 -5 8 0 q-4 1 -8 4 q-4 -3 -8 -4 Z', fill: '#2c2e44' }, g);
    maggie(g, 44, 214, 0.8, 'wow');
  },
  treetop: (g) => {
    sky(g, '#cfe0d8');
    // Old cedars behind, then the forked trunk with a cabin in each crown.
    for (const [x, h, c] of [[20, 120, '#5e7d5a'], [62, 150, '#4f6e4c'], [250, 140, '#4f6e4c'], [286, 110, '#5e7d5a']]) el('path', { d: `M${x} ${180 - h} L${x + 26} 180 L${x - 26} 180 Z`, fill: c }, g);
    el('path', { d: 'M140 180 L142 120 L112 70 L122 66 L150 108 L178 66 L188 70 L158 120 L160 180 Z', fill: '#8a5a3c' }, g);
    el('ellipse', { cx: 116, cy: 52, rx: 46, ry: 26, fill: '#5e8a5a' }, g);
    el('ellipse', { cx: 186, cy: 52, rx: 46, ry: 26, fill: '#5e8a5a' }, g);
    el('rect', { x: 96, y: 60, width: 40, height: 26, fill: '#d9b98c' }, g);
    el('rect', { x: 166, y: 60, width: 40, height: 26, fill: '#d9b98c' }, g);
    for (const x of [104, 122, 174, 192]) el('rect', { x, y: 66, width: 8, height: 10, rx: 2, fill: '#f2d27a' }, g);
    // The rope bridge between the crowns, sagging a little.
    el('path', { d: 'M136 84 Q151 94 166 84', fill: 'none', stroke: '#c9a27a', 'stroke-width': 3 }, g);
    for (let x = 140; x < 164; x += 5) el('line', { x1: x, y1: 86 + Math.sin((x - 136) / 30 * Math.PI) * 7, x2: x, y2: 80 + Math.sin((x - 136) / 30 * Math.PI) * 5, stroke: '#a9845e', 'stroke-width': 1 }, g);
    // The lobby cabin around the foot of the trunk.
    el('rect', { x: 110, y: 146, width: 80, height: 34, fill: '#d9b98c' }, g);
    el('path', { d: 'M104 146 L150 128 L196 146 Z', fill: '#5e8a5a' }, g);
    nameBoard(g, 150, 162, 'Cedar Hollow', 84);
    ground(g, '#a8bb98', 180);
    suitcase(g, 222, 186, '#5e8a5a');
    maggie(g, 44, 214, 0.8, 'wow');
  },
  ice: (g) => {
    sky(g, '#2a3352');
    // The northern lights over the frozen bay.
    el('path', { d: 'M0 46 Q60 20 120 44 T240 36 T300 40 L300 62 Q240 52 180 64 T60 58 T0 70 Z', fill: '#7fd0a8', opacity: 0.5 }, g);
    el('path', { d: 'M20 30 Q90 8 160 30 T300 22 L300 34 Q220 30 160 42 T20 42 Z', fill: '#a98fd6', opacity: 0.4 }, g);
    for (const [x, y] of [[30, 14], [78, 60], [140, 12], [212, 18], [270, 64], [256, 10]]) el('circle', { cx: x, cy: y, r: 1.4, fill: '#fff' }, g);
    // The ice hotel: a round hall of snow blocks with a tower up the middle.
    el('path', { d: 'M74 172 L74 112 Q150 72 226 112 L226 172 Z', fill: '#e4f0f6' }, g);
    for (let y = 124; y < 172; y += 12) el('line', { x1: 74, y1: y, x2: 226, y2: y, stroke: '#c3d8e4', 'stroke-width': 1 }, g);
    el('rect', { x: 136, y: 70, width: 28, height: 102, fill: '#cfe3ee' }, g);
    el('path', { d: 'M132 70 L150 48 L168 70 Z', fill: '#7fa8c8' }, g);
    for (const [x, y] of [[92, 128], [112, 128], [184, 128], [204, 128], [144, 84]]) el('rect', { x, y, width: 10, height: 12, rx: 5, fill: '#f2d27a' }, g);
    // The slides curling down the outer walls.
    el('path', { d: 'M78 112 Q58 140 66 172', fill: 'none', stroke: '#9cc4dc', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M222 112 Q242 140 234 172', fill: 'none', stroke: '#9cc4dc', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    nameBoard(g, 150, 156, 'The Snowglass', 84);
    ground(g, '#eef4f8', 172);
    suitcase(g, 250, 186, '#7fa8c8');
    maggie(g, 44, 214, 0.8, 'wow');
  },
  // Closing panels: a guest of honour leaves Maggie their keepsake.
  'honour-starlite': (g) => {
    sky(g, '#2f3d55');
    for (const [x, y] of [[30, 30], [80, 18], [150, 40], [250, 22], [280, 60]]) el('circle', { cx: x, cy: y, r: 1.6, fill: '#fff' }, g);
    ground(g, '#5d5a56', 180);
    building(g, 20, 96, 150, 84, '#d8c6a8', 2, 'Starlite Motel', '#b07a62');
    drawKeepsake(g, 'vacancy', 232, 62, 1.15);
    honoured(g, 196, 214, { body: '#7890ad', hair: '#e9e4dc', glasses: true, scale: 0.85 });
    maggie(g, 262, 214, 0.8, 'happy');
  },
  'honour-marlow': (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#ecd9d0' }, g);
    for (let x = 10; x < 300; x += 40) el('rect', { x, y: 0, width: 18, height: 130, fill: '#e3cbc0' }, g);
    el('rect', { x: 40, y: 140, width: 220, height: 50, rx: 6, fill: '#7d5f8f' }, g); // the front desk
    el('rect', { x: 34, y: 132, width: 232, height: 10, rx: 4, fill: '#5b4a3b' }, g);
    el('rect', { x: 0, y: 190, width: 300, height: 30, fill: '#9a6b4b' }, g);
    drawKeepsake(g, 'bell', 150, 104, 1.1);
    honoured(g, 80, 170, { body: '#3f4652', legs: '#3f4652', hair: '#cfc8bd', glasses: true, scale: 0.75 });
    maggie(g, 228, 172, 0.72, 'wow');
  },
  'honour-stillwater': (g) => {
    sky(g, '#f2d3a6');
    el('circle', { cx: 230, cy: 96, r: 26, fill: '#f6b77a' }, g);
    el('rect', { x: 0, y: 112, width: 300, height: 56, fill: '#a9c4c9' }, g);
    el('rect', { x: 0, y: 160, width: 140, height: 14, fill: '#9a6b4b' }, g); // the dock
    ground(g, '#cfd8b8', 174);
    drawKeepsake(g, 'fly', 210, 150, 1.1);
    honoured(g, 60, 212, { body: P.sage, hair: '#e9e4dc', scale: 0.85, hat: 'M-20 -90 Q0 -98 20 -90 L13 -96 L13 -106 Q0 -112 -13 -106 L-13 -96 Z', hatColour: '#7d8a5a' });
    honoured(g, 100, 212, { body: P.terra, hair: '#7a5236', scale: 0.55 });
    honoured(g, 126, 212, { body: P.blue, hair: '#b88a4a', scale: 0.5 });
    maggie(g, 262, 214, 0.8, 'happy');
  },
  'honour-larch': (g) => {
    sky(g, '#dfe6ea');
    for (let i = 0; i < 18; i++) el('circle', { cx: (i * 53) % 300, cy: (i * 37) % 170, r: 2, fill: '#fff' }, g); // snow
    el('rect', { x: 60, y: 60, width: 180, height: 120, fill: '#b8a28a' }, g);
    el('rect', { x: 128, y: 104, width: 44, height: 76, rx: 4, fill: '#5f7d6b' }, g); // a room door
    ground(g, '#eef2f2', 180);
    drawKeepsake(g, 'skis', 196, 150, 1.05);
    honoured(g, 86, 214, { body: '#9b8fc0', hair: '#f1ead9', scale: 0.82, hat: 'M-15 -92 Q0 -112 15 -92 Z', hatColour: '#c96f5a' });
    maggie(g, 262, 214, 0.8, 'wow');
  },
  'honour-grand': (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#efe3cf' }, g);
    el('rect', { x: 186, y: 40, width: 80, height: 64, rx: 4, fill: '#c7d8d6' }, g); // a window
    el('rect', { x: 0, y: 180, width: 300, height: 40, fill: '#c9a98a' }, g);
    el('rect', { x: 120, y: 84, width: 4, height: 96, fill: '#9a6b4b' }, g);
    drawKeepsake(g, 'review', 122, 70, 1.15);
    el('rect', { x: 30, y: 168, width: 36, height: 10, rx: 2, fill: P.cream }, g); // the post
    maggie(g, 230, 214, 0.85, 'wow');
  },
  'honour-boardwalk': (g) => {
    // Sundown on the beach: Ida beside her tall lifeguard chair, the
    // Sandpiper's lighthouse lit out on the point, her whistle in the sand.
    sky(g, '#f3c9a0');
    el('circle', { cx: 150, cy: 120, r: 30, fill: '#f6a873' }, g); // the sun going down
    el('rect', { x: 0, y: 120, width: 300, height: 52, fill: '#8db1b8' }, g);
    for (const x of [30, 120, 230]) el('path', { d: `M${x} 136 q10 -5 20 0 q10 5 20 0`, fill: 'none', stroke: '#f6dcc4', 'stroke-width': 2 }, g);
    for (const [x, y] of [[96, 46], [116, 38]]) el('path', { d: `M${x - 6} ${y} q3 -4 6 0 q3 -4 6 0`, fill: 'none', stroke: '#8a6f62', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
    // The lighthouse out on its point, its lamp just lit.
    el('path', { d: 'M226 124 q20 -8 44 0 Z', fill: '#c9a98a' }, g);
    el('path', { d: 'M249 92 L300 84 L300 100 Z', fill: '#fff3c4', opacity: 0.55 }, g);
    el('rect', { x: 244, y: 96, width: 10, height: 26, fill: '#fbf7ee' }, g);
    for (const y of [102, 112]) el('rect', { x: 244, y, width: 10, height: 4, fill: '#df7a64' }, g);
    el('rect', { x: 245.5, y: 88, width: 7, height: 8, fill: '#fff0c2' }, g);
    el('path', { d: 'M244 88 Q249 81 254 88 Z', fill: '#df7a64' }, g);
    ground(g, '#ecd9b0', 172);
    // Her chair: tall white legs, a ladder, a red seat with a back.
    el('path', { d: 'M30 176 L42 98 L46 98 L35 176 Z', fill: '#efe7d8' }, g);
    el('path', { d: 'M78 176 L66 98 L62 98 L73 176 Z', fill: '#efe7d8' }, g);
    for (const y of [118, 138, 158]) el('rect', { x: 38 - (y - 118) * 0.1, y, width: 32 + (y - 118) * 0.2, height: 3, fill: '#d9d2c4' }, g);
    el('rect', { x: 36, y: 94, width: 36, height: 6, rx: 2, fill: '#c8553d' }, g);
    el('rect', { x: 64, y: 74, width: 5, height: 22, rx: 2, fill: '#c8553d' }, g);
    el('circle', { cx: 54, cy: 124, r: 7, fill: 'none', stroke: '#df7a64', 'stroke-width': 3.4 }, g); // a life ring
    drawKeepsake(g, 'whistle', 150, 182, 1.1);
    honoured(g, 104, 214, { body: '#c8553d', hair: '#ece6dc', scale: 0.82, hat: 'M-19 -92 Q0 -100 19 -92 L12 -98 L12 -104 Q0 -110 -12 -104 L-12 -98 Z', hatColour: '#efe3c8' });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-canyon': (g) => {
    sky(g, '#2c3152');
    // A sky full of stars and one comet.
    for (let i = 0; i < 40; i++) el('circle', { cx: (i * 73) % 300, cy: (i * 37) % 120, r: i % 5 ? 0.9 : 1.6, fill: '#f4eedc' }, g);
    el('path', { d: 'M196 34 L262 14', stroke: '#f4eedc', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.6 }, g);
    el('circle', { cx: 196, cy: 34, r: 3, fill: '#fbf6e6' }, g);
    // The roof patio's rail, and the telescope on its legs.
    ground(g, '#8e5f42', 172);
    el('rect', { x: 0, y: 160, width: 300, height: 4, fill: '#c8714f' }, g);
    el('path', { d: 'M52 118 L92 102 L95 109 L55 125 Z', fill: '#cfd7da' }, g);
    for (const [x1, x2] of [[74, 62], [74, 86]]) el('line', { x1, y1: 114, x2, y2: 172, stroke: '#8c6b52', 'stroke-width': 2.5 }, g);
    drawKeepsake(g, 'meteorite', 150, 182, 1.1);
    honoured(g, 104, 214, { body: '#3e4a78', hair: '#ece6dc', scale: 0.82 });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-castle': (g) => {
    sky(g, '#2c2e44');
    el('rect', { x: 0, y: 0, width: 300, height: 172, fill: '#4f4a66' }, g); // a stone hall
    for (let y = 16; y < 172; y += 22) for (let x = (y / 22) % 2 ? 0 : 20; x < 300; x += 40) el('rect', { x, y, width: 38, height: 20, rx: 2, fill: '#5d5874' }, g);
    ground(g, '#6e6a7e', 172);
    drawKeepsake(g, 'candlestick', 150, 176, 1.2);
    // Sir Percival, see-through, raising his hat.
    const ghost = el('g', { opacity: 0.55 }, g);
    honoured(ghost, 96, 214, { body: '#dcd8e8', hair: '#f4f2fa', legs: '#cfcadd', scale: 0.82 });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-treetop': (g) => {
    sky(g, '#f3d9b4'); // first light
    el('circle', { cx: 232, cy: 70, r: 16, fill: '#f7e3a6' }, g);
    // Treetops below the lookout, and the lookout's rail.
    for (let x = -10; x < 320; x += 34) el('path', { d: `M${x} 172 L${x + 17} ${120 + (x * 7) % 22} L${x + 34} 172 Z`, fill: x % 68 ? '#4f6e4c' : '#5e7d5a' }, g);
    ground(g, '#8a5a3c', 172);
    el('rect', { x: 0, y: 156, width: 300, height: 4, fill: '#c9a27a' }, g);
    for (let x = 10; x < 300; x += 30) el('rect', { x, y: 156, width: 3, height: 16, fill: '#a9845e' }, g);
    // Two birds heading out.
    for (const [x, y] of [[60, 40], [80, 52]]) el('path', { d: `M${x} ${y} q5 -5 10 0 q5 -5 10 0`, fill: 'none', stroke: '#4f5961', 'stroke-width': 1.6 }, g);
    drawKeepsake(g, 'owl', 150, 178, 1.15);
    honoured(g, 104, 214, { body: '#6f7d4f', hair: '#ece6dc', scale: 0.82, glasses: true, hat: 'M-21 -90 Q0 -96 21 -90 L14 -94 L12 -104 Q0 -108 -12 -104 L-14 -94 Z', hatColour: '#8c6b52' });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-ice': (g) => {
    sky(g, '#1f2a46');
    el('path', { d: 'M0 30 Q75 6 150 30 T300 24 L300 52 Q225 40 150 56 T0 56 Z', fill: '#7fd0a8', opacity: 0.45 }, g);
    el('rect', { x: 0, y: 70, width: 300, height: 102, fill: '#cfe3ee' }, g); // the ice hall's wall
    for (let y = 82; y < 172; y += 18) for (let x = (y / 18) % 2 ? 0 : 24; x < 300; x += 48) el('rect', { x, y, width: 46, height: 16, rx: 2, fill: '#dcecf4' }, g);
    ground(g, '#eef4f8', 172);
    drawKeepsake(g, 'globe', 150, 176, 1.2);
    // Eli in his parka and toque, with a white beard.
    const eli = honoured(g, 104, 214, { body: '#c96f5a', hair: '#ece6dc', legs: '#4f5d6e', scale: 0.82, hat: 'M-17 -84 Q-18 -104 0 -104 Q18 -104 17 -84 Z M-3 -110 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0', hatColour: '#7fa8c8' });
    el('path', { d: 'M-13 -76 Q-12 -56 0 -56 Q12 -56 13 -76 Q8 -65 4 -65 L-4 -65 Q-8 -65 -13 -76 Z', fill: '#ece6dc' }, eli);
    maggie(g, 236, 214, 0.8, 'wow');
  },
  // Chapter 2, the River Road (December 2026).
  riverboat: (g) => {
    sky(g, '#cfe0dc');
    // The river, the landing, and the paddle-wheeler tied up at it.
    el('rect', { x: 0, y: 140, width: 300, height: 80, fill: '#8fb8c8' }, g);
    for (const [x, y] of [[30, 160], [120, 196], [250, 170]]) el('path', { d: `M${x} ${y} q6 -3 12 0 q6 3 12 0`, fill: 'none', stroke: '#d8eaee', 'stroke-width': 1.4 }, g);
    el('path', { d: 'M60 150 L250 150 L236 172 L74 172 Z', fill: '#f4ecdc' }, g); // the hull
    el('rect', { x: 76, y: 120, width: 160, height: 30, fill: '#f6efe0' }, g); // main deck
    el('rect', { x: 96, y: 98, width: 120, height: 22, fill: '#efe3cf' }, g); // upper deck
    for (let x = 84; x < 232; x += 18) el('rect', { x, y: 126, width: 10, height: 14, rx: 4, fill: '#e6eef0' }, g);
    for (let x = 104; x < 212; x += 18) el('rect', { x, y: 102, width: 10, height: 12, rx: 4, fill: '#e6eef0' }, g);
    for (const x of [130, 150]) el('rect', { x, y: 66, width: 8, height: 32, fill: '#4e3d31' }, g); // the stacks
    el('rect', { x: 92, y: 96, width: 128, height: 3, fill: '#d6a441' }, g);
    // The big red wheel at the stern.
    el('circle', { cx: 252, cy: 140, r: 22, fill: 'none', stroke: '#c94b3d', 'stroke-width': 4 }, g);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; el('line', { x1: 252 - Math.cos(a) * 22, y1: 140 - Math.sin(a) * 22, x2: 252 + Math.cos(a) * 22, y2: 140 + Math.sin(a) * 22, stroke: '#c94b3d', 'stroke-width': 2.5 }, g); }
    nameBoard(g, 156, 92, 'The Marigold Belle', 96);
    rook(g, 221, 120, 0.42, 'watch'); // already aboard (clear of the name board), with a stopwatch
    el('rect', { x: 0, y: 176, width: 92, height: 44, fill: '#9a6b4b' }, g); // the landing
    suitcase(g, 56, 184, '#c94b3d');
    maggie(g, 26, 214, 0.75, 'wow');
  },
  grain: (g) => {
    sky(g, '#f3e2b8');
    el('circle', { cx: 60, cy: 50, r: 18, fill: '#f7d27a' }, g);
    ground(g, '#e2c46e', 150);
    for (let y = 156; y < 220; y += 10) el('line', { x1: 0, y1: y, x2: 300, y2: y + 4, stroke: '#d4b25a', 'stroke-width': 1.2 }, g);
    // The tall wooden elevator, its head house on top, and the spout down the outside.
    el('rect', { x: 128, y: 44, width: 56, height: 128, fill: '#b5584b' }, g);
    el('rect', { x: 140, y: 22, width: 32, height: 24, fill: '#b5584b' }, g);
    el('path', { d: 'M136 22 L156 8 L176 22 Z', fill: '#7d3a32' }, g);
    for (let y = 56; y < 166; y += 22) for (const x of [136, 164]) el('rect', { x, y, width: 12, height: 12, rx: 3, fill: y === 56 && x === 136 ? '#d6a441' : '#e6eef0' }, g);
    el('path', { d: 'M184 50 Q230 110 246 172', fill: 'none', stroke: '#8f8a80', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    nameBoard(g, 156, 178, 'The Prairie Rose', 92);
    suitcase(g, 250, 186, '#b5584b');
    maggie(g, 44, 214, 0.8, 'wow');
  },
  springs: (g) => {
    sky(g, '#d9e3dc');
    // Hills, the cliff with its terraces, steaming pools below and the zip line.
    el('path', { d: 'M0 120 Q60 70 120 104 T240 84 T300 96 L300 220 L0 220 Z', fill: '#a9bb9a' }, g);
    el('path', { d: 'M150 172 L150 60 L250 60 L272 172 Z', fill: '#b9a48c' }, g);
    for (const [y, x0] of [[60, 156], [98, 164], [136, 172]]) {
      el('rect', { x: x0, y: y + 4, width: 76, height: 26, fill: '#e9dcc6' }, g);
      el('rect', { x: x0 - 4, y, width: 84, height: 5, fill: '#7d6048' }, g);
      for (let x = x0 + 8; x < x0 + 70; x += 22) el('rect', { x, y: y + 10, width: 12, height: 14, rx: 4, fill: '#e6eef0' }, g);
    }
    el('line', { x1: 160, y1: 62, x2: 60, y2: 150, stroke: '#4e3d31', 'stroke-width': 1.4 }, g);
    for (const [x, rx] of [[64, 40], [112, 26]]) el('ellipse', { cx: x, cy: 176, rx, ry: 9, fill: '#a8d8de' }, g);
    for (const x of [52, 74, 110]) el('path', { d: `M${x} 168 q-5 -10 0 -18 q5 -8 0 -16`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2, opacity: 0.7, 'stroke-linecap': 'round' }, g);
    nameBoard(g, 210, 56, 'Kettle Creek', 80);
    suitcase(g, 252, 186, '#6f8f7a');
    maggie(g, 26, 214, 0.75, 'wow');
  },
  roundhouse: (g) => {
    sky(g, '#dfd6c8');
    ground(g, '#b9ad98', 160);
    // The brick roundhouse, its arched engine stalls turned into rooms.
    el('path', { d: 'M40 160 L40 92 Q150 64 260 92 L260 160 Z', fill: '#a8553f' }, g);
    el('path', { d: 'M32 92 Q150 58 268 92 L268 84 Q150 50 32 84 Z', fill: '#5c4535' }, g);
    for (let i = 0; i < 5; i++) {
      const x = 52 + i * 42;
      el('path', { d: `M${x} 160 L${x} 118 Q${x + 16} 102 ${x + 32} 118 L${x + 32} 160 Z`, fill: '#4f4038' }, g);
      el('rect', { x: x + 3, y: 130, width: 26, height: 22, rx: 3, fill: i % 2 ? '#2f7d5b' : '#8c3b30' }, g); // a train car in its stall
      for (const wx of [x + 9, x + 19]) el('rect', { x: wx, y: 134, width: 6, height: 7, rx: 1.5, fill: '#f2d27a' }, g);
    }
    // The turntable in front.
    el('ellipse', { cx: 150, cy: 188, rx: 70, ry: 14, fill: '#8f8a80' }, g);
    el('ellipse', { cx: 150, cy: 188, rx: 62, ry: 11, fill: '#a39d92' }, g);
    el('line', { x1: 92, y1: 188, x2: 208, y2: 188, stroke: '#5c4535', 'stroke-width': 3 }, g);
    nameBoard(g, 150, 86, 'The Turntable', 82);
    suitcase(g, 252, 190, '#2f7d5b');
    maggie(g, 30, 214, 0.75, 'wow');
  },
  railway: (g) => {
    sky(g, '#e9d8c8');
    // The city behind, and the Bellwether: two copper-roofed towers and a bridge.
    for (const [x, w, h] of [[0, 30, 70], [26, 24, 96], [250, 28, 84], [274, 26, 60]]) el('rect', { x, y: 172 - h, width: w, height: h, fill: '#cdb8c4' }, g);
    for (const x of [70, 170]) {
      el('rect', { x, y: 64, width: 60, height: 108, fill: '#efe3cf' }, g);
      el('path', { d: `M${x - 4} 64 L${x + 30} 32 L${x + 64} 64 Z`, fill: '#5fa58c' }, g);
      for (let y = 74; y < 160; y += 20) for (const wx of [x + 8, x + 26, x + 44]) el('rect', { x: wx, y, width: 9, height: 12, rx: 3, fill: '#e6eef0' }, g);
    }
    el('rect', { x: 130, y: 90, width: 40, height: 8, fill: '#c9a048' }, g); // the skybridge
    el('rect', { x: 120, y: 132, width: 60, height: 40, fill: '#e2d3bc' }, g);
    nameBoard(g, 150, 128, 'The Bellwether', 84);
    ground(g, '#b8aa98', 172);
    rook(g, 252, 214, 0.75);
    maggie(g, 44, 214, 0.8, 'wow');
  },
  'honour-riverboat': (g) => {
    sky(g, '#e9c9a4'); // sunset on the river
    el('circle', { cx: 230, cy: 96, r: 20, fill: '#f4b26b' }, g);
    el('rect', { x: 0, y: 110, width: 300, height: 62, fill: '#8fb8c8' }, g);
    el('rect', { x: 0, y: 150, width: 300, height: 6, fill: '#c94b3d' }, g); // the deck rail
    for (let x = 10; x < 300; x += 26) el('rect', { x, y: 150, width: 3, height: 22, fill: '#f6efe0' }, g);
    ground(g, '#b88c62', 172);
    drawKeepsake(g, 'cap', 150, 178, 1.1);
    honoured(g, 104, 214, { body: '#2f3d55', hair: '#ece6dc', scale: 0.82, hat: 'M-19 -92 Q0 -104 19 -92 L18 -88 L-18 -88 Z M-18 -88 L-22 -84 L-6 -86 Z', hatColour: '#f8f6f0' });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-grain': (g) => {
    sky(g, '#f3e2b8');
    ground(g, '#e2c46e', 140);
    for (let x = 0; x < 300; x += 12) el('path', { d: `M${x} 172 L${x + 4} 140`, stroke: '#c9a048', 'stroke-width': 1.4 }, g);
    ground(g, '#9a6b4b', 172);
    drawKeepsake(g, 'wheat', 150, 176, 1.15);
    honoured(g, 104, 214, { body: '#5f7d9b', hair: '#ece6dc', legs: '#4e5d6e', scale: 0.82, hat: 'M-20 -88 Q0 -96 20 -88 L14 -92 L12 -102 Q0 -106 -12 -102 L-14 -92 Z', hatColour: '#b5584b' });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-springs': (g) => {
    sky(g, '#d9e3dc');
    el('ellipse', { cx: 150, cy: 160, rx: 170, ry: 26, fill: '#a8d8de' }, g);
    for (const x of [40, 90, 210, 260]) el('path', { d: `M${x} 150 q-6 -12 0 -22 q6 -10 0 -20`, fill: 'none', stroke: '#ffffff', 'stroke-width': 2.4, opacity: 0.6, 'stroke-linecap': 'round' }, g);
    ground(g, '#b9a48c', 172);
    drawKeepsake(g, 'stone', 150, 178, 1.1);
    honoured(g, 104, 214, { body: '#f6efe0', hair: '#ece6dc', legs: '#d9cdb8', scale: 0.82 }); // in a white robe
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-roundhouse': (g) => {
    sky(g, '#2f3348');
    for (let i = 0; i < 24; i++) el('circle', { cx: (i * 71) % 300, cy: (i * 29) % 90, r: 1, fill: '#f4eedc' }, g);
    el('rect', { x: 0, y: 96, width: 300, height: 76, fill: '#8c3b30' }, g); // a train car's side
    for (let x = 16; x < 300; x += 46) el('rect', { x, y: 108, width: 30, height: 26, rx: 4, fill: '#f2d27a' }, g);
    ground(g, '#5c4535', 172);
    drawKeepsake(g, 'watch', 150, 176, 1.15);
    honoured(g, 104, 214, { body: '#4f5961', hair: '#3a2f2a', skin: '#8a5a3c', legs: '#3e3a3a', scale: 0.82, hat: 'M-18 -90 Q0 -104 18 -90 L20 -86 L-20 -86 Z', hatColour: '#4f6e8c' });
    maggie(g, 236, 214, 0.8, 'wow');
  },
  'honour-railway': (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#efe3cf' }, g); // the Bellwether's lobby
    for (const x of [40, 260]) el('rect', { x: x - 8, y: 0, width: 16, height: 180, fill: '#e2d3bc' }, g);
    el('path', { d: 'M110 30 L190 30 L180 46 L120 46 Z', fill: '#c9a048' }, g); // a chandelier
    for (const x of [124, 150, 176]) el('circle', { cx: x, cy: 50, r: 3, fill: '#f7e3a6' }, g);
    ground(g, '#5fa58c', 172);
    el('rect', { x: 0, y: 172, width: 300, height: 4, fill: '#c9a048' }, g);
    drawKeepsake(g, 'rookpin', 150, 176, 1.1);
    rook(g, 104, 214, 0.82);
    maggie(g, 236, 214, 0.8, 'wow');
  },
  // After the Chapter 1 ending: a letter on the Snowglass desk, sealed in
  // green wax with a rook.
  letter: (g) => {
    sky(g, '#1f2a46');
    el('rect', { x: 0, y: 40, width: 300, height: 140, fill: '#cfe3ee' }, g);
    for (let y = 52; y < 180; y += 18) for (let x = (y / 18) % 2 ? 0 : 24; x < 300; x += 48) el('rect', { x, y, width: 46, height: 16, rx: 2, fill: '#dcecf4' }, g);
    el('rect', { x: 0, y: 150, width: 300, height: 70, fill: '#9a6b4b' }, g); // the desk
    el('rect', { x: 0, y: 150, width: 300, height: 6, fill: '#b98a62' }, g);
    // The envelope.
    const env = el('g', { transform: 'translate(150 170) rotate(-6)' }, g);
    el('rect', { x: -62, y: -36, width: 124, height: 72, rx: 4, fill: '#f6efe0' }, env);
    el('path', { d: 'M-62 -36 L0 6 L62 -36', fill: 'none', stroke: '#d9cdb8', 'stroke-width': 2 }, env);
    el('circle', { cx: 0, cy: 6, r: 13, fill: '#2f7d5b' }, env);
    el('path', { d: 'M-5 0 L-5 -4 L-3 -4 L-3 -2 L-1 -2 L-1 -4 L1 -4 L1 -2 L3 -2 L3 -4 L5 -4 L5 0 L3 2 L3 9 L5 11 L5 13 L-5 13 L-5 11 L-3 9 L-3 2 Z', fill: '#bfe3cf' }, env);
    for (const [w, y] of [[60, 22], [44, 28]]) el('rect', { x: -48, y, width: w, height: 2, rx: 1, fill: '#b8aa98' }, env); // the address, in ink
    // Far down the window, a green motor coach drives off.
    el('rect', { x: 238, y: 118, width: 34, height: 14, rx: 4, fill: '#2f7d5b' }, g);
    for (const x of [246, 264]) el('circle', { cx: x, cy: 133, r: 3, fill: '#3e342d' }, g);
  },
  // The Cup Final won: Rook hands Maggie the Innkeepers' Cup (Bo looks on).
  cup: (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#efe3cf' }, g);
    for (let i = 0; i < 30; i++) el('rect', { x: (i * 53) % 300, y: (i * 31) % 120, width: 4, height: 7, rx: 1, fill: ['#d6a441', '#2f7d5b', '#c96f5a', '#7890ad'][i % 4], transform: `rotate(${(i * 37) % 90} ${(i * 53) % 300} ${(i * 31) % 120})` }, g);
    ground(g, '#5fa58c', 180);
    // The Cup, held between them.
    const cup = el('g', { transform: 'translate(150 120)' }, g);
    el('path', { d: 'M-18 -26 L18 -26 Q18 2 0 6 Q-18 2 -18 -26 Z', fill: '#d6a441' }, cup);
    for (const k of [-1, 1]) el('path', { d: `M${18 * k} -20 q${10 * k} 0 ${10 * k} 9 q0 9 ${-12 * k} 9`, fill: 'none', stroke: '#d6a441', 'stroke-width': 3 }, cup);
    el('rect', { x: -4, y: 6, width: 8, height: 10, fill: '#c9a048' }, cup);
    el('rect', { x: -14, y: 16, width: 28, height: 6, rx: 2, fill: '#9a6b4b' }, cup);
    rook(g, 100, 214, 0.82);
    maggie(g, 206, 214, 0.82, 'wow');
    drawBoSvg(el, g, 254, 200, 0.7, { motion: false, bandana: supporter.yes() });
  },
  // Chapter 2's ending: back at the Starlite, a brass rook pin behind the desk.
  'ending-2': (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#efe3cf' }, g);
    el('rect', { x: 0, y: 150, width: 300, height: 70, fill: '#9a6b4b' }, g); // the desk
    el('rect', { x: 0, y: 150, width: 300, height: 6, fill: '#b98a62' }, g);
    // The keepsake board behind the desk, the pin in pride of place.
    el('rect', { x: 40, y: 30, width: 150, height: 100, rx: 4, fill: '#c9a98a' }, g);
    el('rect', { x: 46, y: 36, width: 138, height: 88, rx: 3, fill: '#e2d3bc' }, g);
    drawKeepsake(g, 'rookpin', 115, 70, 0.9);
    for (const [x, y, id] of [[66, 108, 'vacancy'], [164, 108, 'globe']]) drawKeepsake(g, id, x, y, 0.4);
    el('circle', { cx: 222, cy: 136, r: 7, fill: '#d6a441' }, g); // the desk bell
    maggie(g, 236, 212, 0.9, 'happy');
  },
  ending: (g) => {
    el('rect', { x: 0, y: 0, width: 300, height: 220, fill: '#efe3cf' }, g);
    el('rect', { x: 186, y: 34, width: 80, height: 70, rx: 4, fill: '#2f3d55' }, g);
    for (const [x, y] of [[200, 50], [240, 60], [220, 84], [252, 44]]) el('circle', { cx: x, cy: y, r: 1.6, fill: '#fff' }, g);
    el('rect', { x: 0, y: 180, width: 300, height: 40, fill: '#c9a98a' }, g);
    el('ellipse', { cx: 140, cy: 196, rx: 90, ry: 12, fill: P.terra }, g);
    el('rect', { x: 60, y: 136, width: 120, height: 44, rx: 8, fill: P.cream }, g);
    el('rect', { x: 96, y: 132, width: 84, height: 30, rx: 8, fill: P.plum }, g);
    maggie(g, 230, 212, 0.9, 'happy');
  },
};

export const STORY = {
  intro: [
    { scene: 'office', text: 'Maggie Hale, 28. Seven years of spreadsheets, and not one of them ever said thank you.' },
    { scene: 'forSale', text: 'One rainy Tuesday {she} cashes out {her} savings and buys a roadside motel {she} has seen exactly once.' },
    { scene: 'arrive', text: 'The Starlite Motel. Two floors, a wheezing elevator and nobody else on staff. How hard can it be?' },
  ],
  marlow: [{ scene: 'city', text: 'Word travels down the coast. The owner of the Hotel Marlow is retiring, and he wants someone who likes guests.' }],
  stillwater: [{ scene: 'lake', text: 'Stillwater Lodge sits on a lake so calm it feels rude to be busy. The coffee bar helps with that.' }],
  larch: [{ scene: 'mountain', text: 'Up at Larch Ridge the taps freeze, the TVs sulk and the guests can tell. Maggie hires a porter. Just the one.' }],
  grand: [{ scene: 'grand', text: 'The Grand Tamarack. Chandeliers, VIPs and a critic who never takes their sunglasses off. Deep breath.' }],
  boardwalk: [{ scene: 'boardwalk', text: 'North of the Grand, the coast road ends at a boardwalk. The Sandpiper keeps its beach shack on the roof, and the guests bring the beach in with them.' }],
  canyon: [{ scene: 'canyon', text: 'Past the boardwalk the road turns inland, into red rock. The Red Mesa Motor Lodge is built in halves, half a level apart, and its guests come for the sky.' }],
  castle: [{ scene: 'castle', text: 'The road ends at Ravenmoor, a castle with an inn in it and a crypt under that. The guests swear the place is haunted. The guests are right.' }],
  treetop: [{ scene: 'treetop', text: 'The road did not end at Ravenmoor after all. It climbs north into the old cedars, where Cedar Hollow hangs its rooms in one great forked tree. Mind the rope bridge.' }],
  ice: [{ scene: 'ice', text: 'At the very top of the map the road runs out onto a frozen bay. The Snowglass is carved fresh from the ice every winter, with a lift up the middle and slides down the sides.' }],
  // Closing panels, one per hotel, the first time its guest of honour
  // leaves a keepsake (captions approved by Kelbo, 5 December 2026).
  'honour-starlite': [{ scene: 'honour-starlite', text: 'Dolores Finch sold Maggie the Starlite. After one night back, she leaves the old neon Vacancy sign with a note: Keep it lit.' }],
  'honour-marlow': [{ scene: 'honour-marlow', text: 'Abel Marlow rings the brass desk bell one last time, then slides it across the counter. It only works for people who come running, he says.' }],
  'honour-stillwater': [{ scene: 'honour-stillwater', text: 'Walt Pedersen has fished Stillwater every summer since 1974. This year the grandkids tied the fly. He leaves it framed, for Maggie.' }],
  'honour-larch': [{ scene: 'honour-larch', text: 'Greta Lindqvist won her gold on wooden skis. She leaves them by Maggie’s door: Warmest room on the mountain, eventually.' }],
  'honour-grand': [{ scene: 'honour-grand', text: 'Cornelius Vane never once took off the sunglasses. A week later the review arrives, framed: five stars, and one line. I would check in again.' }],
  'honour-boardwalk': [{ scene: 'honour-boardwalk', text: 'Ida Wren has watched this beach for forty summers. Tonight somebody watched out for her. She leaves her whistle on the desk: Your shift now, Maggie.' }],
  'honour-canyon': [{ scene: 'honour-canyon', text: 'June Castillo spotted her first comet from this roof in 1971. Tonight she shows Maggie where to look. She leaves a sliver of meteorite on the desk: Keep looking up.' }],
  'honour-castle': [{ scene: 'honour-castle', text: 'For three hundred years Sir Percival haunted every room in the castle. Tonight he finally got one of his own. He leaves a silver candlestick on the desk: Leave a light on.' }],
  'honour-treetop': [{ scene: 'honour-treetop', text: 'Hazel Fairweather kept the fire lookout above these trees for fifty years. Tonight she finally sleeps up in one. She leaves a carved wooden owl on the desk: Somebody has to stay up.' }],
  'honour-ice': [{ scene: 'honour-ice', text: 'Eli Northcott has carved this hotel out of the frozen bay every winter for thirty years. Tonight he finally gets to stay in it. He leaves a snow globe of the Starlite on the desk: Every road leads home, Maggie.' }],
  // Chapter 1's ending, after its last hotel: the count of Coast Road hotels
  // leads the caption.
  ending: [{ scene: 'ending', text: `${COUNT[chapterKeys(1).length] || chapterKeys(1).length} hotels later, Maggie finally has a room of {her} own. Checkout is whenever {she} says it is.` }],
  // Chapter 2, the River Road (captions approved by Kelbo, December 2026).
  riverboat: [{ scene: 'riverboat', text: 'Past the frozen bay the ice breaks up and the river runs south. The first Cup stop is the Marigold Belle, a paddle-wheeler tied up at the landing. Delphine Rook is already aboard, with a stopwatch.' }],
  grain: [{ scene: 'grain', text: 'South of the river bend the land goes flat and gold. The second Cup stop is an old wooden grain elevator, turned into an inn with a spout you can slide down. Rook says the view is the only thing it has going for it.' }],
  springs: [{ scene: 'springs', text: 'The road climbs into the hills, where the creek runs warm. Kettle Creek\u2019s rooms step up the cliff above the steaming pools, and the quickest way down is the zip line. Rook has already booked the best robe.' }],
  roundhouse: [{ scene: 'roundhouse', text: 'Down on the flats sits an old railway roundhouse, its engine stalls turned into rooms in vintage train cars. A brass mail tube runs up through every floor. Rook calls it a museum. The guests call it home.' }],
  railway: [{ scene: 'railway', text: 'The River Road ends in the city, at the Bellwether: a grand railway hotel with two copper-roofed towers. Maggie runs one, Rook runs the other, and the Cup goes to whoever runs it best.' }],
  'honour-riverboat': [{ scene: 'honour-riverboat', text: 'Captain Ruby Lafleur piloted the Marigold Belle up and down this river for forty-four years. Tonight she sleeps aboard as a passenger. She leaves her captain\u2019s cap on the desk: Steady as she goes.' }],
  'honour-grain': [{ scene: 'honour-grain', text: 'Arnie Lund weighed every load of wheat at this elevator for forty-one years. Tonight he sleeps at the top of it. He leaves a jar of wheat on the desk: A good year, this one.' }],
  'honour-springs': [{ scene: 'honour-springs', text: 'Opal Strand has soaked in Kettle Creek every morning for sixty years, rain or snow. Tonight she gets the room over the pools. She leaves a smooth river stone on the desk: You sit down too, sometime.' }],
  'honour-roundhouse': [{ scene: 'honour-roundhouse', text: 'Ezra Okafor fired the night express out of this roundhouse for thirty-eight years. Tonight he sleeps in a train car that isn\u2019t moving. He leaves his pocket watch on the desk: Right on time, Maggie.' }],
  'honour-railway': [{ scene: 'honour-railway', text: 'For eleven years Delphine Rook never lost the Cup. Tonight she is just a guest. She leaves her brass rook pin on the desk: Same time next year, Maggie.' }],
  letter: [{ scene: 'letter', text: 'A letter waits on the Snowglass desk, sealed in green wax with a rook. Ten hotels? Charming. The Innkeepers\u2019 Cup starts at the thaw: five inns down the River Road, and the best innkeeper takes each one. I have won it eleven years running. D. Rook.' }],
  cup: [{ scene: 'cup', text: 'The judges count twice. Then Delphine Rook shakes Maggie\u2019s hand and hands over the Innkeepers\u2019 Cup. Next year, she says. Bring the dog.' }],
  'ending-2': [{ scene: 'ending-2', text: 'Fifteen hotels and one Cup later, Maggie hangs a brass rook pin behind the Starlite\u2019s desk. Checkout is still whenever {she} says it is.' }],
};

// tint: the innkeeper in the panels (see maggie() above).
export function drawPanel(svg, panel, tint = {}) {
  panelTint = tint;
  svg.innerHTML = '';
  const g = el('g', {}, svg);
  SCENES[panel.scene](g);
}

// The title card's picture: the hotel being played at dusk, its windows lit
// and a neon VACANCY sign humming, with Maggie out front waving a room key.
const FACADES = {
  starlite: { wall: '#efdfc2', roof: '#c96f5a', name: 'Starlite Motel' },
  marlow: { wall: '#ecd9d0', roof: '#7d5f8f', name: 'Hotel Marlow' },
  stillwater: { wall: '#ead7b8', roof: '#7d5439', name: 'Stillwater Lodge' },
  larch: { wall: '#e4ddcc', roof: '#5f7d6b', name: 'Larch Ridge' },
  grand: { wall: '#f1e6d2', roof: '#4f86a0', name: 'The Grand Tamarack' },
  boardwalk: { wall: '#f4ecdc', roof: '#df7a64', name: 'The Sandpiper' },
  canyon: { wall: '#f2dcc0', roof: '#c8714f', name: 'Red Mesa Motor Lodge' },
  castle: { wall: '#a7a2b4', roof: '#5c4f6e', name: 'Ravenmoor Castle Inn' },
  treetop: { wall: '#d9b98c', roof: '#5e8a5a', name: 'Cedar Hollow Treetop Lodge' },
  ice: { wall: '#e4f0f6', roof: '#7fa8c8', name: 'The Snowglass Ice Hotel' },
  riverboat: { wall: '#f3ecdc', roof: '#b9483e', name: 'The Marigold Belle' },
  grain: { wall: '#b0473c', roof: '#8a3a32', name: 'The Prairie Rose Elevator Inn' },
  springs: { wall: '#d8b58a', roof: '#5d7a62', name: 'Kettle Creek Hot Springs' },
  roundhouse: { wall: '#a9553f', roof: '#5f6670', name: 'The Turntable Roundhouse Inn' },
  railway: { wall: '#e8dbc2', roof: '#6fa08e', name: 'The Bellwether' },
};

export function drawTitleArt(svg, hotelKey = 'starlite', motion = true, tint = {}) {
  svg.innerHTML = '';
  const f = FACADES[hotelKey] || FACADES.starlite;
  const defs = el('defs', {}, svg);
  const grad = el('linearGradient', { id: 'dusk', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0', 'stop-color': '#6f6d96' }, grad);
  el('stop', { offset: '0.62', 'stop-color': '#d9a98f' }, grad);
  el('stop', { offset: '1', 'stop-color': '#efc9a4' }, grad);
  const glow = el('radialGradient', { id: 'glow' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fbe9b7', 'stop-opacity': '0.9' }, glow);
  el('stop', { offset: '1', 'stop-color': '#fbe9b7', 'stop-opacity': '0' }, glow);
  const g = el('g', {}, svg);
  el('rect', { x: 0, y: 0, width: 300, height: 190, fill: 'url(#dusk)' }, g);
  // Stars and a crescent moon.
  for (const [x, y, r] of [[22, 18, 1.4], [58, 34, 1], [96, 14, 1.2], [238, 22, 1.3], [270, 48, 1], [204, 10, 1], [140, 28, 0.9]]) {
    const st = el('circle', { cx: x, cy: y, r, fill: '#fbf6ea' }, g);
    if (motion) el('animate', { attributeName: 'opacity', values: '1;0.3;1', dur: `${2.5 + (x % 7) / 3}s`, repeatCount: 'indefinite' }, st);
  }
  el('path', { d: 'M30 14 a16 16 0 1 0 14 26 a13 13 0 1 1 -14 -26 Z', fill: '#f6e7c4' }, g);
  // Hills.
  el('path', { d: 'M0 150 Q60 118 130 140 T300 128 V190 H0 Z', fill: '#b58f7d' }, g);
  el('path', { d: 'M0 166 Q90 146 170 160 T300 154 V190 H0 Z', fill: '#9c7f72' }, g);
  // The hotel.
  const hx = 128, hy = 72, hw = 150, hh = 98;
  el('path', { d: `M${hx - 8} ${hy} L${hx + 20} ${hy - 22} L${hx + hw - 20} ${hy - 22} L${hx + hw + 8} ${hy} Z`, fill: f.roof }, g);
  el('rect', { x: hx, y: hy, width: hw, height: hh, fill: f.wall }, g);
  el('rect', { x: hx, y: hy + hh / 2 - 2, width: hw, height: 4, fill: '#8c6b52', opacity: 0.6 }, g);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 4; i++) {
      const wx = hx + 14 + i * 34, wy = hy + 12 + row * 49;
      const lit = (i + row) % 3 !== 1;
      if (lit) el('circle', { cx: wx + 9, cy: wy + 12, r: 18, fill: 'url(#glow)' }, g);
      el('rect', { x: wx, y: wy, width: 18, height: 24, rx: 4, fill: lit ? '#f7dc9a' : '#a9b4b8' }, g);
      el('rect', { x: wx + 8, y: wy, width: 2, height: 24, fill: f.wall, opacity: 0.8 }, g);
    }
  }
  // Name board on the roof, with the year it all began in small letters.
  // A long name widens the board, up to the roof's ridge, and past that the
  // letters shrink to fit (Red Mesa Motor Lodge, Ravenmoor Castle Inn).
  const board = el('rect', { x: hx + 26, y: hy - 33, width: hw - 52, height: 25, rx: 8, fill: '#f6efe0' }, g);
  const t = el('text', { x: hx + hw / 2, y: hy - 20.5, 'text-anchor': 'middle', 'font-family': 'Jost, "Century Gothic", sans-serif', 'font-style': 'italic', 'font-weight': 700, 'font-size': 11, fill: P.ink }, g);
  t.textContent = f.name;
  // The text's real width when the picture is on screen; an estimate when
  // it isn't laid out yet (about 0.55 of the size per letter, in italics).
  let len = 0;
  try { len = t.getComputedTextLength(); } catch { len = 0; }
  if (!len) len = f.name.length * 11 * 0.55;
  const boardW = Math.min(hw - 40, Math.max(hw - 52, len + 14));
  board.setAttribute('x', hx + (hw - boardW) / 2);
  board.setAttribute('width', boardW);
  if (len > boardW - 10) t.setAttribute('font-size', (11 * (boardW - 10) / len).toFixed(2));
  const est = el('text', { x: hx + hw / 2, y: hy - 12, 'text-anchor': 'middle', 'font-family': 'Jost, "Century Gothic", sans-serif', 'font-weight': 700, 'font-size': 6.5, 'letter-spacing': 0.6, fill: '#b5584b' }, g);
  est.textContent = '❤ est. 2019';
  // Neon VACANCY sign on a pole, flickering now and then.
  el('rect', { x: 104, y: 96, width: 3, height: 74, fill: '#5b4a3b' }, g);
  el('rect', { x: 72, y: 82, width: 68, height: 20, rx: 6, fill: '#4e3d31' }, g);
  const neon = el('text', { x: 106, y: 96.5, 'text-anchor': 'middle', 'font-family': 'Jost, "Century Gothic", sans-serif', 'font-weight': 800, 'font-size': 11, 'letter-spacing': 1.2, fill: '#ff9b8a' }, g);
  neon.textContent = 'VACANCY';
  if (motion) el('animate', { attributeName: 'opacity', values: '1;1;0.35;1;1;0.5;1', keyTimes: '0;0.7;0.72;0.75;0.9;0.92;1', dur: '4s', repeatCount: 'indefinite' }, neon);
  // Maggie, waving a room key.
  const m = maggie(g, 50, 182, 0.74, 'happy', tint);
  const arm = el('g', { transform: 'translate(13 -66) rotate(28)' }, m);
  el('rect', { x: -3, y: -26, width: 7, height: 28, rx: 3.5, fill: '#c99a3c' }, arm);
  el('circle', { cx: 0.5, cy: -28, r: 5, fill: tint.skin || P.skin }, arm);
  el('circle', { cx: 4, cy: -38, r: 4.5, fill: 'none', stroke: '#d6a441', 'stroke-width': 2 }, arm);
  el('rect', { x: 6, y: -40, width: 13, height: 4, rx: 2, fill: '#d6a441' }, arm);
  el('rect', { x: 12, y: -37, width: 9, height: 13, rx: 2.5, fill: '#c96f5a' }, arm);
  if (motion) el('animateTransform', { attributeName: 'transform', type: 'rotate', values: '-10;16;-10', dur: '1.4s', repeatCount: 'indefinite', additive: 'sum' }, arm);
  // Bo Berry, the hotel dog (js/bo.js), sitting out in front of his hotel.
  drawBoSvg(el, g, 203, 181, 1.12, { motion, bandana: supporter.yes() });
}

// Maggie's face on the results card: thrilled, pleased or worn out.
// The closing comics a save has earned and not seen yet, in order: the Cup,
// a keepsake's, then the end of a chapter after its last hotel. Worked out
// from the save, so closing the game on the results card doesn't lose them.
export function storiesDue(save) {
  const wonCup = (k) => Object.entries(HOTELS[k].specials || {}).some(([n, sp]) => sp === 'cupFinal' && save.ribbons?.[k]?.[n]);
  const cleared = (ch) => !!save.hotels[chapterKeys(ch).at(-1)]?.cleared;
  const due = [
    HOTEL_KEYS.some(wonCup) && 'cup',
    ...HOTEL_KEYS.map((k) => save.keepsakes?.[HONOURS[k]?.keepsake] && `honour-${k}`),
    cleared(1) && 'ending',
    cleared(2) && 'ending-2',
  ];
  return due.filter((key) => key && STORY[key] && !save.seen?.[`story-${key}`]);
}

export function drawMaggieBadge(svg, mood = 'happy', tint = {}) {
  svg.innerHTML = '';
  const g = el('g', {}, svg);
  maggie(g, 60, 178, 1.15, mood, tint);
  if (mood === 'wow') {
    for (const [x, y, r] of [[22, 30, 3], [98, 26, 2.5], [104, 52, 2]]) el('path', { d: `M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6} Z`, fill: '#d6a441' }, g);
  }
  if (mood === 'tired') el('path', { d: 'M92 40 q4 6 0 10 q-4 -4 0 -10 Z', fill: '#8fbcc4' }, g);
}

// The start screen (js/start-art.js) draws the innkeeper too.
export { maggie };
