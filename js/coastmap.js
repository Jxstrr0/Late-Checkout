// The world map: the Coast Road. A tall map that scrolls, the Starlite at
// the bottom (south) and each later hotel further up, every one on its own
// patch of land with the sea along the right. Past the boardwalk the road
// turns inland, to the canyon and the castle. Fog at the top keeps room for
// more. It is drawn for however many hotels HOTEL_KEYS has.
// Chapter 2's River Road is a second tab drawn by the same code with
// { river: true }: a river down the right instead of the sea, the frozen bay
// at the foot (where the road comes in from the Snowglass) and the city in
// the fog at the top.

import { hotelIcon, HOTEL_TINT } from './scenes.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};
// A gentle loop for an element: SMIL, so it runs without any script.
const loop = (node, type, values, dur) => el('animateTransform', { attributeName: 'transform', type, values, dur, repeatCount: 'indefinite', additive: 'sum' }, node);

export const MAP_W = 390; // the map's width in its own units; it scales to the screen
const REGION = 330; // the height of each hotel's patch of land
const TOP = 300; // fog above the last hotel
const FOOT = 330; // room below the Starlite, so it can scroll clear of the dock
export const mapHeight = (n) => TOP + n * REGION + FOOT;

// Where each hotel sits: a zig-zag up the map.
const XS = [118, 236, 126, 226, 150, 214, 130, 230];
export function mapPins(n) {
  const H = mapHeight(n);
  return Array.from({ length: n }, (_, i) => ({ x: XS[i % XS.length], y: H - FOOT - 50 - i * REGION }));
}
// Where the road meets a hotel: the right of its forecourt, where the car parks.
const stopOf = (p) => ({ x: p.x + 46, y: p.y + 6 });

const shade = (g, x, y, rx, ry, o = 0.16) => el('ellipse', { cx: x, cy: y, rx, ry, fill: `rgba(70,55,35,${o})` }, g);
function pine(g, x, y, s = 1, snow = false) {
  shade(g, x + 2, y + 1, 7 * s, 2.4 * s, 0.14);
  el('rect', { x: x - 1.2 * s, y: y - 3 * s, width: 2.4 * s, height: 4 * s, fill: '#7d5a42' }, g);
  const tree = `M${x} ${y - 24 * s} L${x - 8 * s} ${y - 9 * s} L${x - 4 * s} ${y - 9 * s} L${x - 10 * s} ${y - 2 * s} L${x + 10 * s} ${y - 2 * s} L${x + 4 * s} ${y - 9 * s} L${x + 8 * s} ${y - 9 * s} Z`;
  el('path', { d: tree, fill: '#5f8a6c' }, g);
  el('path', { d: `M${x} ${y - 24 * s} L${x - 8 * s} ${y - 9 * s} L${x - 4 * s} ${y - 9 * s} L${x - 10 * s} ${y - 2 * s} L${x} ${y - 2 * s} Z`, fill: 'rgba(0,0,0,0.08)' }, g);
  if (snow) el('path', { d: `M${x} ${y - 24 * s} L${x - 4 * s} ${y - 16.5 * s} Q${x} ${y - 18 * s} ${x + 4 * s} ${y - 16.5 * s} Z`, fill: '#fbfaf6' }, g);
}
function tree(g, x, y, r = 8, c = '#86a97c') {
  shade(g, x + 2, y + r * 0.95, r, r * 0.32);
  el('rect', { x: x - 1.2, y: y + r * 0.4, width: 2.4, height: r * 0.6, fill: '#7d5a42' }, g);
  el('circle', { cx: x, cy: y, r, fill: c }, g);
  el('circle', { cx: x - r * 0.3, cy: y - r * 0.32, r: r * 0.5, fill: 'rgba(255,255,255,0.18)' }, g);
}
function cactus(g, x, y, s = 1) {
  shade(g, x + 2, y + 1, 6 * s, 2 * s);
  el('rect', { x: x - 2 * s, y: y - 16 * s, width: 4 * s, height: 16 * s, rx: 2 * s, fill: '#6f977c' }, g);
  el('path', { d: `M${x - 2 * s} ${y - 8 * s} h-3 a1.6 1.6 0 0 1 -1.6 -1.6 v-5`, fill: 'none', stroke: '#6f977c', 'stroke-width': 3 * s, 'stroke-linecap': 'round' }, g);
  el('path', { d: `M${x + 2 * s} ${y - 11 * s} h3 a1.6 1.6 0 0 0 1.6 -1.6 v-3`, fill: 'none', stroke: '#6f977c', 'stroke-width': 3 * s, 'stroke-linecap': 'round' }, g);
}
// The river through a River Road patch, bending one way or the other.
const label = (g, x, y, text, size, attrs = {}) => {
  const t = el('text', { x, y, 'font-size': size, 'font-family': 'Jost, "Century Gothic", sans-serif', fill: '#4e3d31', ...attrs }, g);
  t.textContent = text;
  return t;
};

// Each hotel's patch: its ground colour and the scenery around its pin p.
// A hotel with no entry gets plain grass, so a new hotel always draws.
// m = { motion, shoreX } for pieces that move or meet the sea.
const REGIONS = {
  starlite: {
    ground: '#e6d6ad',
    scenery(g, p) {
      el('ellipse', { cx: p.x + 10, cy: p.y + 10, rx: 150, ry: 70, fill: '#ead9a8', opacity: 0.8 }, g);
      for (const [dx, dy, s] of [[-80, 40, 1.2], [-64, -60, 0.9], [96, 60, 1], [70, -70, 0.8], [-110, -10, 0.9]]) cactus(g, p.x + dx, p.y + dy, s);
      for (const [dx, dy, r] of [[-40, 74, 6], [40, -84, 5], [110, 10, 5]]) el('ellipse', { cx: p.x + dx, cy: p.y + dy, rx: r * 1.6, ry: r, fill: '#cbb886' }, g);
      // The tall roadside sign with its star.
      const sg = el('g', { transform: `translate(${p.x - 70} ${p.y - 14})` }, g);
      el('rect', { x: -1.2, y: -44, width: 2.4, height: 44, fill: '#8c6b52' }, sg);
      el('rect', { x: -18, y: -58, width: 36, height: 16, rx: 3, fill: '#c96f5a' }, sg);
      label(sg, 0, -46.5, 'Starlite', 7.5, { 'text-anchor': 'middle', 'font-weight': 800, 'font-style': 'italic', fill: '#f6efe0' });
      el('path', { d: 'M0 -70 L2.4 -64 L8.6 -64 L3.6 -60.4 L5.4 -54.4 L0 -58 L-5.4 -54.4 L-3.6 -60.4 L-8.6 -64 L-2.4 -64 Z', fill: '#f2cf74' }, sg);
    },
  },
  marlow: {
    ground: '#d3d6b4',
    scenery(g, p) {
      // Downtown: a pale street grid with brick and stone blocks.
      for (const dy of [-56, 20, 80]) el('rect', { x: p.x - 170, y: p.y + dy, width: 340, height: 5, rx: 2.5, fill: '#e3dcc6' }, g);
      for (const dx of [-140, -70, 60, 128]) el('rect', { x: p.x + dx, y: p.y - 120, width: 5, height: 220, rx: 2.5, fill: '#e3dcc6' }, g);
      const blocks = [[-120, -40, 16, 26, '#d9c3b8'], [-100, -46, 14, 32, '#cdb8c4'], [-82, -36, 18, 22, '#e2d2bd'], [56, -48, 14, 34, '#c9bfcf'], [74, -40, 18, 26, '#dccbb6'], [96, -30, 14, 18, '#d1c0b2'], [-136, 52, 16, 20, '#d8c8b0'], [110, 56, 16, 22, '#cfc2cf']];
      for (const [dx, dy, w, h, c] of blocks) {
        const bx = p.x + dx, by = p.y + dy;
        shade(g, bx + w / 2 + 3, by + h, w * 0.7, 3);
        el('rect', { x: bx, y: by, width: w, height: h, rx: 1.4, fill: c }, g);
        el('rect', { x: bx - 1, y: by - 2, width: w + 2, height: 3, rx: 1, fill: 'rgba(80,60,70,0.25)' }, g);
        for (let yy = by + 4; yy < by + h - 4; yy += 6) for (let xx = bx + 3; xx < bx + w - 3; xx += 5) el('rect', { x: xx, y: yy, width: 2.4, height: 2.8, fill: (xx + yy) % 3 ? '#f2e4b8' : '#b9b0a8' }, g);
      }
      for (const [dx, dy] of [[-60, 62], [30, 70], [-30, -84]]) tree(g, p.x + dx, p.y + dy, 6, '#8fae86');
    },
  },
  stillwater: {
    ground: '#bccfa6',
    scenery(g, p, m) {
      // The lake, with a jetty, a canoe and ripples.
      const lx = p.x + 120, ly = p.y - 30;
      el('ellipse', { cx: lx, cy: ly, rx: 70, ry: 34, fill: '#9fc0c4' }, g);
      el('ellipse', { cx: lx, cy: ly, rx: 70, ry: 34, fill: 'none', stroke: '#e6dcbc', 'stroke-width': 4 }, g);
      el('path', { d: `M${lx - 40} ${ly - 6} q5 -3 10 0 M${lx + 6} ${ly + 10} q5 -3 10 0 M${lx + 30} ${ly - 14} q5 -3 10 0`, fill: 'none', stroke: '#e8f1ef', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, g);
      el('rect', { x: lx - 62, y: ly - 2, width: 24, height: 4, fill: '#9a6b4b' }, g);
      const canoe = el('g', { transform: `translate(${lx + 16} ${ly + 4})` }, g);
      el('path', { d: 'M-10 0 Q0 5 10 0 Q0 2 -10 0 Z', fill: '#c96f5a' }, canoe);
      if (m.motion) loop(canoe, 'translate', '0 0; 6 -2; 0 0', '9s');
      for (const [dx, dy, s] of [[-80, -70, 1.1], [-96, -40, 0.9], [-70, 40, 1], [-110, 20, 1.2], [60, 50, 0.9], [40, -88, 1], [-30, -96, 0.8], [96, 64, 1.1]]) pine(g, p.x + dx, p.y + dy, s);
    },
  },
  larch: {
    ground: '#dfe6e2',
    scenery(g, p, m) {
      // Snowy peaks behind, and a gondola on its cable.
      const P = (dx, dy) => `${p.x + dx} ${p.y + dy}`;
      el('path', { d: `M${P(-200, -40)} L${P(-130, -150)} L${P(-80, -96)} L${P(-20, -190)} L${P(50, -110)} L${P(90, -150)} L${P(200, -30)} Z`, fill: '#a9b9b4' }, g);
      el('path', { d: `M${P(-200, -40)} L${P(-130, -150)} L${P(-110, -118)} L${P(-150, -40)} Z M${P(-20, -190)} L${P(-4, -165)} L${P(-50, -60)} L${P(-80, -96)} Z`, fill: '#97aaa4' }, g);
      for (const [cx, cy] of [[-130, -150], [-20, -190], [90, -150]]) {
        el('path', { d: `M${P(cx - 12, cy + 18)} L${P(cx, cy)} L${P(cx + 13, cy + 20)} L${P(cx + 6, cy + 16)} L${P(cx, cy + 22)} L${P(cx - 6, cy + 16)} Z`, fill: '#fbfaf6' }, g);
      }
      el('line', { x1: p.x + 30, y1: p.y - 20, x2: p.x - 20, y2: p.y - 180, stroke: '#5a5560', 'stroke-width': 0.8 }, g);
      const gon = el('g', { transform: `translate(${p.x + 10} ${p.y - 84})` }, g);
      el('line', { x1: 0, y1: 0, x2: 0, y2: 5, stroke: '#5a5560', 'stroke-width': 0.8 }, gon);
      el('rect', { x: -4, y: 5, width: 8, height: 7, rx: 1.5, fill: '#c96f5a' }, gon);
      el('rect', { x: -2.6, y: 6.4, width: 5.2, height: 2.6, fill: '#f2cf74' }, gon);
      if (m.motion) loop(gon, 'translate', '12 38; -22 -70; 12 38', '18s');
      for (const [dx, dy, s] of [[-90, 20, 1.1], [-110, 50, 0.9], [80, 30, 1], [110, 60, 1.2], [-60, 70, 0.9], [60, -40, 0.9], [-130, -20, 1]]) pine(g, p.x + dx, p.y + dy, s, true);
    },
  },
  grand: {
    ground: '#c6d6a8',
    scenery(g, p, m) {
      // A lawn with clipped hedges, a fountain, and a lighthouse on the point.
      el('ellipse', { cx: p.x, cy: p.y + 22, rx: 70, ry: 26, fill: '#b5cd96' }, g);
      for (let i = -3; i <= 3; i++) if (i) el('circle', { cx: p.x + i * 18, cy: p.y + 36, r: 4.6, fill: '#6f9a6c' }, g);
      const f = el('g', { transform: `translate(${p.x - 90} ${p.y + 30})` }, g);
      el('ellipse', { cx: 0, cy: 0, rx: 14, ry: 6, fill: '#e7e0d2' }, f);
      el('ellipse', { cx: 0, cy: -1, rx: 10, ry: 4, fill: '#9fc0c4' }, f);
      el('rect', { x: -1.2, y: -10, width: 2.4, height: 9, fill: '#e7e0d2' }, f);
      for (const [dx, dy] of [[-70, -60], [80, -50], [-110, -10], [96, 70], [-40, 80]]) tree(g, p.x + dx, p.y + dy, 7, '#7f9f78');
      const lx = m.shoreX(p.y - 40) + 6;
      el('path', { d: `M${lx - 30} ${p.y - 20} Q${lx + 10} ${p.y - 70} ${lx + 30} ${p.y - 40} Q${lx + 10} ${p.y - 10} ${lx - 30} ${p.y - 20} Z`, fill: '#c6d6a8' }, g);
      const lh = el('g', { transform: `translate(${lx + 16} ${p.y - 40})` }, g);
      if (m.motion) loop(el('path', { d: 'M0 -26 L-60 -40 L-60 -12 Z', fill: '#fbe9b7', opacity: 0.4 }, lh), 'rotate', '0 0 -26; 360 0 -26', '8s');
      el('path', { d: 'M-5 0 L-3.4 -22 L3.4 -22 L5 0 Z', fill: '#f6efe0' }, lh);
      el('rect', { x: -4.2, y: -14, width: 8.4, height: 3.6, fill: '#c96f5a' }, lh);
      el('rect', { x: -4, y: -30, width: 8, height: 7, rx: 1.6, fill: '#f2cf74' }, lh);
      el('path', { d: 'M-5 -30 L0 -35 L5 -30 Z', fill: '#c96f5a' }, lh);
    },
  },
  boardwalk: {
    ground: '#ecdcb4',
    scenery(g, p, m) {
      // The beach, umbrellas, and the pier with its Ferris wheel.
      el('ellipse', { cx: p.x + 40, cy: p.y + 20, rx: 160, ry: 70, fill: '#f0e2bb' }, g);
      for (const [dx, dy, c] of [[-80, 40, '#c96f5a'], [-50, 60, '#7cb4c4'], [-110, 70, '#d6a441'], [60, 64, '#8d6a9f']]) {
        el('line', { x1: p.x + dx, y1: p.y + dy, x2: p.x + dx, y2: p.y + dy - 12, stroke: '#8c6b52', 'stroke-width': 1 }, g);
        el('path', { d: `M${p.x + dx - 9} ${p.y + dy - 11} Q${p.x + dx} ${p.y + dy - 20} ${p.x + dx + 9} ${p.y + dy - 11} Z`, fill: c }, g);
        el('rect', { x: p.x + dx + 3, y: p.y + dy - 2, width: 8, height: 3, rx: 1, fill: '#fbf7ef' }, g);
      }
      const px = m.shoreX(p.y) - 6;
      el('rect', { x: px, y: p.y - 30, width: 80, height: 12, fill: '#b8916c' }, g);
      for (let x = px + 4; x < px + 80; x += 6) el('rect', { x, y: p.y - 30, width: 0.8, height: 12, fill: '#9a7656' }, g);
      const wheel = el('g', { transform: `translate(${px + 58} ${p.y - 52})` }, g);
      el('path', { d: 'M-12 22 L0 0 L12 22', fill: 'none', stroke: '#8c6b52', 'stroke-width': 1.6 }, wheel);
      const spin = el('g', {}, wheel);
      el('circle', { cx: 0, cy: 0, r: 18, fill: 'none', stroke: '#f6efe0', 'stroke-width': 1.6 }, spin);
      for (let a = 0; a < 8; a++) {
        const ax = Math.cos((a * Math.PI) / 4) * 18, ay = Math.sin((a * Math.PI) / 4) * 18;
        el('line', { x1: 0, y1: 0, x2: ax, y2: ay, stroke: '#f6efe0', 'stroke-width': 0.8 }, spin);
        el('circle', { cx: ax, cy: ay, r: 2.6, fill: ['#c96f5a', '#7cb4c4', '#d6a441', '#8d6a9f'][a % 4] }, spin);
      }
      if (m.motion) loop(spin, 'rotate', '0; 360', '24s');
    },
  },
  canyon: {
    ground: '#e8c9a0',
    scenery(g, p) {
      // Red rock country: mesas, an arch, a dry wash and tumbleweeds.
      el('path', { d: `M${p.x - 190} ${p.y - 40} q60 -30 120 4 t130 -10 t150 20`, fill: 'none', stroke: '#f0d9b4', 'stroke-width': 9, 'stroke-linecap': 'round' }, g);
      for (const [dx, dy, w, h] of [[-150, -110, 70, 34], [70, -120, 90, 40], [-170, 30, 56, 26], [110, 40, 60, 28]]) {
        const x0 = p.x + dx, y0 = p.y + dy;
        shade(g, x0 + w / 2 + 6, y0 + h, w * 0.55, 6);
        el('path', { d: `M${x0} ${y0 + h} L${x0 + 8} ${y0 + 4} L${x0 + w - 8} ${y0 + 4} L${x0 + w} ${y0 + h} Z`, fill: '#c8714f' }, g);
        el('rect', { x: x0 + 6, y: y0, width: w - 12, height: 6, rx: 2, fill: '#d98a62' }, g);
        for (let k = 1; k < 3; k++) el('rect', { x: x0 + 4 + k, y: y0 + 6 + k * 8, width: w - 8 - 2 * k, height: 1.2, fill: 'rgba(120,50,30,0.25)' }, g);
      }
      const ax = p.x - 80, ay = p.y - 60;
      el('path', { d: `M${ax - 22} ${ay + 18} L${ax - 18} ${ay - 12} Q${ax} ${ay - 26} ${ax + 18} ${ay - 12} L${ax + 22} ${ay + 18} L${ax + 12} ${ay + 18} L${ax + 10} ${ay - 2} Q${ax} ${ay - 12} ${ax - 10} ${ay - 2} L${ax - 12} ${ay + 18} Z`, fill: '#cf7b56' }, g);
      for (const [dx, dy] of [[60, 70], [-60, 66], [130, -40]]) el('circle', { cx: p.x + dx, cy: p.y + dy, r: 4, fill: 'none', stroke: '#b69a6c', 'stroke-width': 1.2, 'stroke-dasharray': '2 1.5' }, g);
    },
  },
  treetop: {
    ground: '#a8bb98',
    scenery(g, p, m) {
      // Old-growth forest: tall cedars thick on both sides, a creek, a fire
      // lookout on its stilts, and birds over the canopy.
      el('path', { d: `M${p.x - 200} ${p.y + 70} q70 -30 140 0 t140 -10 t150 18`, fill: 'none', stroke: '#9cc3c4', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
      for (const [dx, dy, s] of [[-160, -110, 1.5], [-130, -80, 1.8], [-170, -30, 1.4], [-120, 40, 1.6], [-150, 80, 1.3], [110, -120, 1.6], [150, -90, 1.4], [130, -40, 1.7], [160, 30, 1.3], [100, 70, 1.5], [-80, -130, 1.2], [60, -140, 1.3]]) pine(g, p.x + dx, p.y + dy, s);
      const lx = p.x - 70, ly = p.y - 50;
      for (const dx of [-7, 7]) el('line', { x1: lx + dx, y1: ly, x2: lx + dx * 0.4, y2: ly - 34, stroke: '#7d5a42', 'stroke-width': 1.6 }, g);
      el('path', { d: `M${lx - 6} ${ly - 12} L${lx + 6} ${ly - 24} M${lx + 6} ${ly - 12} L${lx - 6} ${ly - 24}`, stroke: '#7d5a42', 'stroke-width': 1 }, g);
      el('rect', { x: lx - 8, y: ly - 44, width: 16, height: 10, rx: 1.5, fill: '#e8d7b4' }, g);
      el('rect', { x: lx - 6, y: ly - 42, width: 12, height: 5, fill: '#9cc3c4' }, g);
      el('path', { d: `M${lx - 10} ${ly - 44} L${lx} ${ly - 51} L${lx + 10} ${ly - 44} Z`, fill: '#8a5a3a' }, g);
      const birds = el('g', { fill: 'none', stroke: '#4e3d31', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, g);
      for (const [dx, dy] of [[40, -150], [58, -142], [76, -156]]) el('path', { d: `M${p.x + dx} ${p.y + dy} q3 -3 6 0 q3 -3 6 0` }, birds);
      if (m.motion) loop(birds, 'translate', '0 0; 10 -3; 0 0', '6s');
    },
  },
  ice: {
    ground: '#e9eef0',
    scenery(g, p, m) {
      // The end of the road: a frozen bay, snowy spruce, an ice-fishing hut
      // and a dog sled's tracks, with the northern lights over it all.
      const sky = el('g', { opacity: 0.75 }, g);
      el('path', { d: `M${p.x - 180} ${p.y - 120} q60 -40 120 -10 t120 -16 t130 6`, fill: 'none', stroke: '#9ad6b8', 'stroke-width': 9, 'stroke-linecap': 'round' }, sky);
      el('path', { d: `M${p.x - 160} ${p.y - 100} q70 -30 130 -4 t130 -14`, fill: 'none', stroke: '#b9a6d8', 'stroke-width': 5, 'stroke-linecap': 'round' }, sky);
      if (m.motion) loop(sky, 'translate', '0 0; 6 -3; 0 0', '8s');
      el('ellipse', { cx: p.x + 40, cy: p.y + 60, rx: 150, ry: 36, fill: '#cfe2ec' }, g);
      for (let k = 0; k < 5; k++) el('line', { x1: p.x - 40 + k * 30, y1: p.y + 56 + (k % 2) * 8, x2: p.x - 22 + k * 30, y2: p.y + 54 + (k % 2) * 8, stroke: '#eef6fa', 'stroke-width': 1.4 }, g);
      for (const [dx, dy, s] of [[-150, -60, 1.3], [-120, -20, 1.5], [-170, 20, 1.2], [140, -40, 1.4], [120, 10, 1.2], [160, -90, 1.1]]) {
        pine(g, p.x + dx, p.y + dy, s);
        el('path', { d: `M${p.x + dx - 4 * s} ${p.y + dy - 18 * s} L${p.x + dx} ${p.y + dy - 26 * s} L${p.x + dx + 4 * s} ${p.y + dy - 18 * s} Z`, fill: '#fbfbf8' }, g);
      }
      const hx = p.x + 110, hy = p.y + 64;
      el('rect', { x: hx - 7, y: hy - 9, width: 14, height: 9, fill: '#b5584b' }, g);
      el('path', { d: `M${hx - 9} ${hy - 9} L${hx} ${hy - 15} L${hx + 9} ${hy - 9} Z`, fill: '#fbfbf8' }, g);
      el('path', { d: `M${p.x - 90} ${p.y + 84} q40 -10 90 0 t100 -6`, fill: 'none', stroke: '#c9d6dc', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, g);
    },
  },
  castle: {
    ground: '#b9bcb0',
    scenery(g, p, m) {
      // A misty hill: a big moon, bats, bare trees and a crooked fence.
      el('circle', { cx: p.x + 110, cy: p.y - 120, r: 26, fill: '#f4efd8' }, g);
      el('circle', { cx: p.x + 120, cy: p.y - 126, r: 5, fill: '#e6dfc4' }, g);
      el('ellipse', { cx: p.x, cy: p.y - 6, rx: 120, ry: 44, fill: '#a9ad9f' }, g);
      for (const [dx, dy, s] of [[-110, -30, 1.2], [96, 20, 1], [-70, 60, 0.9], [130, -60, 0.8]]) {
        const tx = p.x + dx, ty = p.y + dy;
        el('path', { d: `M${tx} ${ty} L${tx} ${ty - 22 * s} M${tx} ${ty - 12 * s} L${tx - 8 * s} ${ty - 20 * s} M${tx} ${ty - 16 * s} L${tx + 7 * s} ${ty - 24 * s} M${tx - 5 * s} ${ty - 17 * s} L${tx - 9 * s} ${ty - 15 * s}`, stroke: '#5c5248', 'stroke-width': 2 * s, 'stroke-linecap': 'round', fill: 'none' }, g);
      }
      for (let k = 0; k < 7; k++) el('rect', { x: p.x - 60 + k * 10, y: p.y + 52 + (k % 2) * 2, width: 2, height: 9, fill: '#7d7268', transform: `rotate(${(k % 3) * 5 - 5} ${p.x - 59 + k * 10} ${p.y + 60})` }, g);
      const bats = el('g', { fill: '#4e3d4e' }, g);
      for (const [dx, dy] of [[70, -140], [96, -100], [140, -150]]) el('path', { d: `M${p.x + dx} ${p.y + dy} q3 -4 6 0 q3 -4 6 0 q-3 1 -6 4 q-3 -3 -6 -4 Z` }, bats);
      const mist = el('g', { fill: '#eef0ea', opacity: 0.55 }, g);
      for (const [dx, dy, w] of [[-100, 70, 90], [40, 80, 110], [-30, -70, 80]]) el('rect', { x: p.x + dx, y: p.y + dy, width: w, height: 10, rx: 5 }, mist);
      if (m.motion) {
        loop(bats, 'translate', '0 0; 6 -4; 0 0', '5s');
        loop(mist, 'translate', '0 0; 14 0; 0 0', '12s');
      }
    },
  },
  // Chapter 2's River Road (its own map tab, with one river down its right).
  riverboat: { ground: '#cfd8b8', scenery(g, p) { for (const [dx, dy] of [[-120, -60], [110, 70], [-90, 80]]) tree(g, p.x + dx, p.y + dy, 7, '#8fae86'); } },
  grain: { ground: '#e8d49a', scenery(g, p) { for (let k = 0; k < 6; k++) el('rect', { x: p.x - 150 + k * 14, y: p.y - 100, width: 9, height: 120, fill: k % 2 ? '#e2c77c' : '#d9b866' }, g); } },
  springs: { ground: '#c9d3bf', scenery(g, p) { for (const [dx, dy] of [[-100, -50], [90, 60]]) { el('ellipse', { cx: p.x + dx, cy: p.y + dy, rx: 18, ry: 8, fill: '#bfe0e6' }, g); } for (const [dx, dy] of [[-130, 40], [120, -70], [70, 90]]) pine(g, p.x + dx, p.y + dy, 1); } },
  roundhouse: { ground: '#d6cbb5', scenery(g, p) { el('path', { d: `M${p.x - 170} ${p.y + 70} L${p.x + 170} ${p.y + 50}`, stroke: '#7d6a58', 'stroke-width': 3, 'stroke-dasharray': '2 4', fill: 'none' }, g); } },
  railway: { ground: '#d8cfc0', scenery(g, p) { for (const dx of [-140, -110, 100, 130]) el('rect', { x: p.x + dx, y: p.y - 90, width: 16, height: 30, rx: 1.4, fill: '#cdb8c4' }, g); } },
};

// The River Road's river: down the right of the map, wobbling a little.
const riverX = (y) => 336 + 14 * Math.sin(y / 110) + 8 * Math.sin(y / 43);
function drawRiver(svg, H, motion) {
  let d = '';
  for (let y = 0; y <= H; y += 20) d += `${y ? 'L' : 'M'}${riverX(y).toFixed(1)} ${y} `;
  el('path', { d, fill: 'none', stroke: '#c9b98f', 'stroke-width': 58 }, svg); // the banks
  el('path', { d, fill: 'none', stroke: '#8fb8c8', 'stroke-width': 46 }, svg);
  const ripples = el('g', { fill: 'none', stroke: '#d8eaee', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.85 }, svg);
  for (let y = 50; y < H; y += 70) el('path', { d: `M${riverX(y) - 8 + (y % 3) * 4} ${y} q3 -3 6 0 q3 3 6 0` }, ripples);
  if (motion) loop(ripples, 'translate', '0 0; 0 6; 0 0', '6s');
  // A canoe drifting downstream.
  const canoe = el('g', { transform: `translate(${riverX(H * 0.55)} ${H * 0.55})` }, svg);
  el('path', { d: 'M-3 -10 Q0 -14 3 -10 L3 10 Q0 14 -3 10 Z', fill: '#c96f5a' }, canoe);
  el('circle', { cx: 0, cy: 0, r: 2.4, fill: '#4e3d31' }, canoe);
  if (motion) loop(canoe, 'translate', '0 0; 0 30; 0 0', '14s');
  // The frozen bay at the foot of the map, where the road comes in from the Snowglass.
  el('path', { d: `M0 ${H - 120} Q${MAP_W / 2} ${H - 160} ${MAP_W} ${H - 120} L${MAP_W} ${H} L0 ${H} Z`, fill: '#e4f0f6' }, svg);
  for (const [x, y, w] of [[40, H - 80, 60], [180, H - 60, 90], [300, H - 96, 50]]) el('rect', { x, y, width: w, height: 4, rx: 2, fill: '#cfe3ee' }, svg);
  label(svg, 120, H - 26, 'From the Snowglass', 12, { 'text-anchor': 'middle', 'font-style': 'italic', 'font-weight': 700, fill: '#7f98a8' });
}
// The city at the top of the River Road, faint in the fog.
function drawCity(svg) {
  const g = el('g', { fill: '#cdb8c4', opacity: 0.7 }, svg);
  for (const [x, w, h] of [[40, 30, 90], [74, 22, 130], [100, 34, 70], [250, 28, 110], [282, 36, 80], [320, 22, 120]]) el('rect', { x, y: TOP - 60 - h, width: w, height: h }, g);
  for (const x of [160, 200]) {
    el('rect', { x, y: TOP - 200, width: 30, height: 140 }, g);
    el('path', { d: `M${x - 3} ${TOP - 200} L${x + 15} ${TOP - 224} L${x + 33} ${TOP - 200} Z`, fill: '#9fc7b8' }, g);
  }
}

// Whether a hotel has its own patch on the map (the tests check every hotel).
export const hasRegion = (k) => !!REGIONS[k];

// Maggie's station wagon, luggage on the roof. Faces right; `body` flips.
export function drawWagon(parent) {
  const g = el('g', { class: 'wagon' }, parent);
  const body = el('g', {}, g);
  el('ellipse', { cx: 0, cy: 7, rx: 16, ry: 3.4, fill: 'rgba(40,30,20,0.25)' }, body);
  el('rect', { x: -15, y: -6, width: 30, height: 10, rx: 3.5, fill: '#5f8fa0' }, body);
  el('path', { d: 'M-12 -6 L-9 -14 L8 -14 L13 -6 Z', fill: '#5f8fa0' }, body);
  el('path', { d: 'M-9.5 -7 L-7.6 -12.4 L-1 -12.4 L-1 -7 Z M1 -7 L1 -12.4 L7 -12.4 L10.6 -7 Z', fill: '#cfe3e6' }, body);
  el('rect', { x: -15, y: -1, width: 30, height: 2, fill: '#9a6b4b' }, body);
  el('rect', { x: -8, y: -19, width: 9, height: 5, rx: 1, fill: '#c96f5a' }, body);
  el('rect', { x: 1.5, y: -18, width: 6, height: 4, rx: 1, fill: '#d6a441' }, body);
  for (const wx of [-8, 8]) {
    el('circle', { cx: wx, cy: 4, r: 3.6, fill: '#3e342d' }, body);
    el('circle', { cx: wx, cy: 4, r: 1.4, fill: '#cfc8ba' }, body);
  }
  el('rect', { x: 13, y: -4, width: 2.4, height: 2.4, rx: 0.6, fill: '#f2cf74' }, body);
  return { g, body };
}

// Draws the map into svg. hotels = [{ key, name, open, here, cleared, status,
// pips }] in HOTEL_KEYS order; pips = ten of '', 'done', 'gold' or 'next'.
// reveal = the index of a hotel that just opened: its stretch of road paves
// itself and the hotel pops up. Returns what the road trip needs.
// river: draw the River Road (Chapter 2) instead; first: how many hotels
// come before these (their numbers start after it).
export function drawCoastRoad(svg, hotels, { motion = true, reveal = -1, river = false, first = 0 } = {}) {
  svg.innerHTML = '';
  const n = hotels.length, H = mapHeight(n), W = MAP_W, pins = mapPins(n), stops = pins.map(stopOf);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = el('defs', {}, svg);
  const sea = el('linearGradient', { id: 'cmSea', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#a7c7cb' }, sea);
  el('stop', { offset: 1, 'stop-color': '#7fa6b0' }, sea);
  const fog = el('linearGradient', { id: 'cmFog', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#f4efe4', 'stop-opacity': 1 }, fog);
  el('stop', { offset: 0.7, 'stop-color': '#f4efe4', 'stop-opacity': 0.85 }, fog);
  el('stop', { offset: 1, 'stop-color': '#f4efe4', 'stop-opacity': 0 }, fog);

  // Ground: each region's colour rises over the one south of it, with a wavy edge.
  hotels.forEach((h, i) => {
    const ground = REGIONS[h.key]?.ground || '#d3d6b4';
    if (!i) return el('rect', { x: 0, y: 0, width: W, height: H, fill: ground }, svg);
    const top = pins[i].y + REGION / 2 + 10;
    let d = `M0 0 L${W} 0 L${W} ${top}`;
    for (let x = W; x >= 0; x -= 10) d += ` L${x} ${(top + 9 * Math.sin(x / 31 + i * 2) + 5 * Math.sin(x / 13 + i)).toFixed(1)}`;
    el('path', { d: d + ' Z', fill: ground }, svg);
  });

  // The River Road: the frozen bay at the foot, and the river down the right.
  if (river) drawRiver(svg, H, motion);
  // The shore: gentle bays along the right. North of the boardwalk (if more
  // hotels follow it) the coast swings away east and the road heads inland.
  const bw = hotels.findIndex((h) => h.key === 'boardwalk');
  const yInland = bw >= 0 && bw < n - 1 ? pins[bw].y - 170 : -Infinity;
  const shoreX = (y) => 318 + 16 * Math.sin(y / 120) + 10 * Math.sin(y / 47) + (y < yInland ? (yInland - y) * 0.9 : 0);
  if (!river) {
    let shore = '';
    for (let y = 0; y <= H; y += 20) shore += `${y ? 'L' : 'M'}${shoreX(y).toFixed(1)} ${y} `;
    el('path', { d: `M${W} 0 ${shore.replace('M', 'L')} L${W} ${H} Z`, fill: 'url(#cmSea)' }, svg);
    el('path', { d: shore, fill: 'none', stroke: '#eadcb8', 'stroke-width': 10 }, svg);
    el('path', { d: shore, fill: 'none', stroke: '#eef5f2', 'stroke-width': 2, transform: 'translate(8 0)', opacity: 0.7, 'stroke-dasharray': '14 8' }, svg);
    const waves = el('g', { fill: 'none', stroke: '#e8f1ef', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.8 }, svg);
    for (let y = 60; y < H; y += 90) if (shoreX(y) < 340) el('path', { d: `M${356 + (y % 3) * 6} ${y} q3 -3 6 0 q3 3 6 0` }, waves);
    if (motion) loop(waves, 'translate', '0 0; 4 1; 0 0', '7s');
    const boat = el('g', { transform: `translate(364 ${H - FOOT - 320})` }, svg);
    el('path', { d: 'M-8 0 L8 0 L5 4 L-5 4 Z', fill: '#9a6b4b' }, boat);
    el('path', { d: 'M0 -1 L0 -15 L8 -2 Z', fill: '#f6efe0' }, boat);
    if (motion) loop(boat, 'rotate', '-4; 4; -4', '4s');
  }

  // Scenery, softened for hotels not open yet.
  const m = { motion, shoreX: river ? riverX : shoreX };
  hotels.forEach((h, i) => REGIONS[h.key]?.scenery(el('g', { opacity: h.open ? 1 : 0.55 }, svg), pins[i], m));

  // The road: one curve per stretch between hotels. Open stretches are paved;
  // past the last open hotel it fades to a dotted track.
  const legs = [`M${stops[0].x + 30} ${H} Q${stops[0].x + 20} ${stops[0].y + 60} ${stops[0].x} ${stops[0].y}`];
  for (let i = 1; i < n; i++) {
    const a = stops[i - 1], b = stops[i];
    legs.push(`M${a.x} ${a.y} C${a.x + 30} ${a.y - 130} ${b.x + 30} ${b.y + 110} ${b.x} ${b.y}`);
  }
  const lastOpen = Math.max(0, ...hotels.map((h, i) => (h.open ? i : 0)));
  const track = el('g', {}, svg);
  el('path', { d: legs.slice(lastOpen + (reveal > 0 && reveal === lastOpen && motion ? 0 : 1)).join(' '), fill: 'none', stroke: '#cbb995', 'stroke-width': 4, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round', opacity: 0.9 }, track);
  const paved = (d, parent) => {
    const r = el('g', {}, parent);
    el('path', { d, fill: 'none', stroke: 'rgba(90,70,50,0.14)', 'stroke-width': 16, 'stroke-linecap': 'round', transform: 'translate(2 3)' }, r);
    el('path', { d, fill: 'none', stroke: '#8f8a80', 'stroke-width': 14, 'stroke-linecap': 'round' }, r);
    el('path', { d, fill: 'none', stroke: '#a39d92', 'stroke-width': 11, 'stroke-linecap': 'round' }, r);
    el('path', { d, fill: 'none', stroke: '#f2e2a6', 'stroke-width': 1.4, 'stroke-dasharray': '6 6' }, r);
    return r;
  };
  const showNew = reveal > 0 && reveal === lastOpen && motion;
  paved(legs.slice(0, showNew ? lastOpen : lastOpen + 1).join(' '), svg);
  if (showNew) {
    // The new stretch paves itself: a mask whose stroke draws along the leg.
    const mask = el('mask', { id: 'cmPave', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);
    const draw = el('path', { d: legs[lastOpen], fill: 'none', stroke: '#fff', 'stroke-width': 22, 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '100 100', 'stroke-dashoffset': 100 }, mask);
    el('animate', { attributeName: 'stroke-dashoffset', from: 100, to: 0, begin: '0.5s', dur: '1.6s', fill: 'freeze', calcMode: 'spline', keySplines: '0.4 0 0.2 1', keyTimes: '0;1' }, draw);
    paved(legs[lastOpen], svg).setAttribute('mask', 'url(#cmPave)');
  }
  // Hidden copies of each stretch, for the wagon to drive along.
  const legPaths = legs.map((d) => el('path', { d, fill: 'none', stroke: 'none' }, svg));

  // The hotels: a forecourt, the building, and a name plate.
  hotels.forEach((h, i) => {
    const p = pins[i];
    const g = el('g', { class: 'maphotel' }, svg);
    el('ellipse', { cx: p.x, cy: p.y + 6, rx: 52, ry: 14, fill: h.open ? '#e9dfc9' : '#ddd7ca' }, g);
    if (h.here) {
      const ring = el('ellipse', { cx: p.x, cy: p.y + 6, rx: 56, ry: 16, fill: 'none', stroke: '#d6a441', 'stroke-width': 3 }, g);
      if (motion) el('animate', { attributeName: 'opacity', values: '1;0.35;1', dur: '1.8s', repeatCount: 'indefinite' }, ring);
    }
    // The building sits in its own group at the pin, so it can pop up.
    const at = el('g', { transform: `translate(${p.x} ${p.y + 4})` }, g);
    const pop = el('g', {}, at);
    hotelIcon(pop, h.key, 0, 0, 3.1, !h.open);
    if (showNew && i === reveal) {
      pop.setAttribute('transform', 'scale(0)');
      el('animateTransform', { attributeName: 'transform', type: 'scale', values: '0; 1.15; 1', keyTimes: '0; 0.7; 1', begin: '1.9s', dur: '0.5s', fill: 'freeze' }, pop);
      const burst = el('g', { opacity: 0 }, at);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        el('circle', { cx: Math.cos(a) * 52, cy: -40 + Math.sin(a) * 40, r: 3, fill: k % 2 ? '#d6a441' : '#f2cf74' }, burst);
      }
      el('animate', { attributeName: 'opacity', values: '0; 1; 0', begin: '2.1s', dur: '0.9s', fill: 'freeze' }, burst);
      el('animateTransform', { attributeName: 'transform', type: 'scale', values: '0.6; 1.2', begin: '2.1s', dur: '0.9s', fill: 'freeze' }, burst);
    }
    // The name plate: a number chip, the name, a status line and ten pips.
    const plate = el('g', { transform: `translate(${p.x} ${p.y + 32})` }, g);
    const name = label(plate, 0, 14.5, h.name, 12, { 'font-weight': 700, fill: h.open ? '#4e3d31' : '#8f8578' });
    const nameW = name.getComputedTextLength?.() || h.name.length * 6.6;
    const pw = Math.max(132, Math.ceil(nameW) + 46);
    const ph = h.pips ? 44 : 32;
    el('rect', { x: -pw / 2 + 2, y: 2, width: pw, height: ph, rx: 15, fill: 'rgba(70,50,30,0.18)' }, plate);
    const card = el('rect', { x: -pw / 2, y: 0, width: pw, height: ph, rx: 15, fill: h.open ? '#f6efe0' : '#ebe5d9' }, plate);
    plate.insertBefore(card.previousSibling, name);
    plate.insertBefore(card, name);
    name.setAttribute('x', -pw / 2 + 34);
    el('circle', { cx: -pw / 2 + 17, cy: 16, r: 11, fill: !h.open ? '#b9b2a4' : h.here ? '#d6a441' : '#c96f5a' }, plate);
    label(plate, -pw / 2 + 17, 20, String(first + i + 1), 11.5, { 'text-anchor': 'middle', 'font-weight': 800, fill: h.here ? '#4e3d31' : '#f6efe0' });
    label(plate, -pw / 2 + 34, 27, h.status || '', 9, { fill: h.open ? '#6f5d4d' : '#9a9083' });
    if (h.pips) {
      h.pips.forEach((st, k) => {
        const cx = -pw / 2 + 37 + k * 8.4;
        if (st === 'next') el('circle', { cx, cy: 35.5, r: 2.6, fill: 'none', stroke: '#d6a441', 'stroke-width': 1.3 }, plate);
        else el('circle', { cx, cy: 35.5, r: 3, fill: st === 'gold' ? '#d6a441' : st === 'done' ? '#c96f5a' : '#e2d6c1' }, plate);
      });
    }
    if (h.cleared) {
      const st = el('g', { transform: `translate(${pw / 2 - 4} 2)` }, plate);
      el('circle', { cx: 0, cy: 0, r: 9, fill: '#d6a441', stroke: '#f6efe0', 'stroke-width': 2 }, st);
      el('path', { d: 'M0 -5 L1.5 -1.6 L5 -1.6 L2.2 0.8 L3.2 4.4 L0 2.3 L-3.2 4.4 L-2.2 0.8 L-5 -1.6 L-1.5 -1.6 Z', fill: '#f6efe0' }, st);
    }
    if (!h.open) {
      const lk = el('g', { transform: `translate(${p.x + 40} ${p.y - 60})` }, g);
      el('circle', { cx: 0, cy: 0, r: 11, fill: '#8c8377', stroke: '#f6efe0', 'stroke-width': 2 }, lk);
      el('path', { d: 'M-3.4 -1 v-2.6 a3.4 3.4 0 0 1 6.8 0 v2.6', fill: 'none', stroke: '#f6efe0', 'stroke-width': 1.8 }, lk);
      el('rect', { x: -5, y: -1.2, width: 10, height: 7, rx: 1.5, fill: '#f6efe0' }, lk);
    }
  });

  // More hotels to come past the last one: fog and drifting clouds over the far north.
  el('rect', { x: 0, y: 0, width: W, height: TOP + 40, fill: 'url(#cmFog)' }, svg);
  const cl = el('g', { fill: '#fbf7ef' }, svg);
  for (const [x, y, s] of [[70, 120, 1.6], [230, 70, 2], [330, 170, 1.4], [150, 220, 1.2]]) {
    const c = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, cl);
    el('rect', { x: -18, y: -4, width: 36, height: 9, rx: 4.5 }, c);
    el('rect', { x: -9, y: -10, width: 18, height: 9, rx: 4.5 }, c);
    if (motion) loop(c, 'translate', '0 0; 10 0; 0 0', `${20 + x / 20}s`);
  }
  if (river) drawCity(svg, motion);
  label(svg, W / 2, TOP - 40, river ? 'The city, and the Innkeepers\u2019 Cup' : 'The road goes on, down the River Road', 14, { 'text-anchor': 'middle', 'font-style': 'italic', 'font-weight': 700, fill: '#9a8a78' });

  // Maggie's wagon, parked at the hotel being played. If that hotel is on
  // the other tab, it waits where the road comes in: at the foot of the
  // River Road, or at the top of the Coast Road.
  const here = hotels.findIndex((h) => h.here);
  const wagon = drawWagon(svg);
  const park = here >= 0 ? stops[here] : river ? { x: stops[0].x + 30, y: H - 30 } : stops[n - 1];
  wagon.g.setAttribute('transform', `translate(${park.x} ${park.y})`);
  // Restart the SVG's clock, so the paving and the pop play from now (it has
  // been running since the page loaded).
  svg.setCurrentTime?.(0);
  return { W, H, pins, stops, legPaths, wagon, colourOf: (k) => (HOTEL_TINT[k] || HOTEL_TINT.starlite).roof };
}
