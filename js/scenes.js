// SVG scenes for the menus: the Tamarack Coast map and the owner's suite.
// Flat shapes in the game's palette; they fill an <svg> element in place.

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};

// Hotel pins along the coast, south to north: motel, city, lake, mountain, grand.
const PINS = [
  { x: 56, y: 146 },
  { x: 112, y: 108 },
  { x: 170, y: 126 },
  { x: 212, y: 74 },
  { x: 256, y: 40 },
];
// Each hotel's roof colour (render.js LOOKS) and its wall.
const HOTEL_TINT = {
  starlite: { roof: '#c96f5a', wall: '#efdfc2' },
  marlow: { roof: '#7d5f8f', wall: '#ecd9d0' },
  stillwater: { roof: '#86563a', wall: '#e8cfa2' },
  larch: { roof: '#587868', wall: '#f2ecdf' },
  grand: { roof: '#4f86a0', wall: '#f4ead8' },
};
// The shoreline, north-east to south-west, and the land it bounds.
const COAST = 'M300 24 C272 40 262 72 238 90 C216 106 206 140 180 156 C152 172 122 154 98 168 C76 180 42 180 24 190';
const LAND = `M0 0 L300 0 L${COAST.slice(1)} L0 190 Z`;

// A gentle loop for an element: SMIL, so it runs without any script.
function drift(node, attr, values, dur, begin = '0s') {
  el('animateTransform', { attributeName: 'transform', type: attr, values, dur, begin, repeatCount: 'indefinite', additive: 'sum' }, node);
}

function pine(g, x, y, s = 1, fill = '#6f8f76') {
  el('path', { d: `M${x} ${y - 13 * s} L${x - 6 * s} ${y} L${x + 6 * s} ${y} Z`, fill }, g);
  el('rect', { x: x - 1, y, width: 2, height: 3 * s, fill: '#8c6b52' }, g);
}
function tree(g, x, y, r = 6) {
  el('ellipse', { cx: x + 1.5, cy: y + r * 0.9, rx: r * 0.9, ry: r * 0.3, fill: 'rgba(60,70,40,0.14)' }, g);
  el('circle', { cx: x, cy: y, r, fill: '#8fae86' }, g);
  el('circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.45, fill: '#a3bf98' }, g);
}

// A small hotel: a lit facade under its roof. state: open | locked.
// Also used on its own (the map list's row icons).
export function hotelIcon(g, key, x, y, s = 1, locked = false) {
  const t = HOTEL_TINT[key] || HOTEL_TINT.starlite;
  const roof = locked ? '#b9b2a4' : t.roof, wall = locked ? '#ddd6c8' : t.wall;
  const lit = locked ? '#cfc8ba' : '#f2cf74';
  const h = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, g);
  el('ellipse', { cx: 0, cy: 1, rx: 13, ry: 3, fill: 'rgba(60,50,30,0.18)' }, h);
  if (key === 'grand') {
    // A grand hotel: a mansard roof and a domed lift tower with a gold spike.
    const gold = locked ? '#cfc8ba' : '#d2ad5a';
    el('rect', { x: -12, y: -18, width: 24, height: 18, rx: 1.5, fill: wall }, h);
    el('path', { d: 'M-13.5 -18 L-11 -24.5 L5 -24.5 L5 -18 Z', fill: roof }, h);
    el('rect', { x: 5, y: -25, width: 8, height: 8, fill: wall }, h);
    el('path', { d: 'M4.2 -25 Q8.9 -35 13.6 -25 Z', fill: roof }, h);
    el('rect', { x: 8.5, y: -33.4, width: 0.9, height: 3.6, fill: gold }, h);
    el('rect', { x: -13.5, y: -18.7, width: 27.2, height: 1.3, rx: 0.6, fill: gold }, h);
    el('rect', { x: -5, y: -23, width: 2.4, height: 3, rx: 1.2, fill: lit }, h);
    el('rect', { x: 7.8, y: -23.4, width: 2.4, height: 3.6, rx: 1.2, fill: lit }, h);
    for (const wy of [-15, -9]) for (const wx of [-9, -4, 2, 7]) el('rect', { x: wx, y: wy, width: 2.6, height: 3.2, rx: 0.6, fill: lit }, h);
  } else if (key === 'stillwater') {
    // A log lodge: a low roof, a log gable in the middle and a stone chimney.
    el('rect', { x: 6.4, y: -24, width: 3.6, height: 8, rx: 0.6, fill: locked ? '#c4bdb0' : '#a39a8c' }, h);
    el('rect', { x: -10, y: -14, width: 20, height: 14, rx: 1.5, fill: wall }, h);
    el('path', { d: 'M-12 -14 L-8.5 -19 L8.5 -19 L12 -14 Z', fill: roof }, h);
    el('path', { d: 'M-7.5 -17 L0 -25.5 L7.5 -17 Z', fill: roof }, h);
    el('path', { d: 'M-4.6 -17 L0 -22.2 L4.6 -17 Z', fill: wall }, h);
    el('circle', { cx: 0, cy: -18.6, r: 1.1, fill: lit }, h);
    for (const wy of [-11, -6]) for (let wx = -7; wx < 7; wx += 5) el('rect', { x: wx, y: wy, width: 2.8, height: 3.2, rx: 0.6, fill: lit }, h);
  } else if (key === 'larch') {
    // An alpine chalet: a wide roof with snow on the ridge and a balcony.
    el('rect', { x: -10, y: -14, width: 20, height: 14, rx: 1.5, fill: wall }, h);
    el('path', { d: 'M-14.5 -12.5 L0 -25.5 L14.5 -12.5 Z', fill: roof }, h);
    el('path', { d: 'M-8.6 -13 L0 -20.8 L8.6 -13 Z', fill: wall }, h);
    el('path', { d: 'M-6.4 -19.8 L0 -25.5 L6.4 -19.8 Q4.6 -21.4 3 -20.2 Q1.4 -21.6 0 -20.2 Q-1.6 -21.6 -3 -20.2 Q-4.6 -21.4 -6.4 -19.8 Z', fill: locked ? '#e9e4da' : '#fbf9f4' }, h);
    el('rect', { x: -1.3, y: -17.6, width: 2.6, height: 3, rx: 0.6, fill: lit }, h);
    for (const wy of [-11.6, -5.6]) for (let wx = -7; wx < 7; wx += 5) el('rect', { x: wx, y: wy, width: 2.8, height: 3.2, rx: 0.6, fill: lit }, h);
    el('rect', { x: -11, y: -7.6, width: 22, height: 1.3, rx: 0.6, fill: locked ? '#a8a195' : '#6b4f3a' }, h);
  } else if (key === 'marlow') {
    // A downtown Art Deco hotel: a stepped crown with a brass spire, and a
    // water tower on the roof.
    const gold = locked ? '#cfc8ba' : '#d2ad5a';
    el('rect', { x: 3.6, y: -31.4, width: 4.4, height: 4, rx: 0.6, fill: locked ? '#c4bdb0' : '#a97f5e' }, h);
    el('path', { d: 'M3.2 -31.4 L5.8 -33.6 L8.4 -31.4 Z', fill: roof }, h);
    el('rect', { x: 4.1, y: -27.4, width: 0.7, height: 2.6, fill: locked ? '#b9b2a4' : '#5a5560' }, h);
    el('rect', { x: 6.8, y: -27.4, width: 0.7, height: 2.6, fill: locked ? '#b9b2a4' : '#5a5560' }, h);
    el('rect', { x: -8, y: -22, width: 16, height: 22, rx: 1.5, fill: wall }, h);
    el('rect', { x: -9, y: -25, width: 18, height: 4, rx: 1.5, fill: roof }, h);
    el('rect', { x: -6.4, y: -27.6, width: 8, height: 3, rx: 0.8, fill: roof }, h);
    el('rect', { x: -4.4, y: -29.8, width: 4, height: 2.6, rx: 0.6, fill: roof }, h);
    el('rect', { x: -2.8, y: -33.6, width: 0.8, height: 4, fill: gold }, h);
    el('rect', { x: -9, y: -21.6, width: 18, height: 0.9, fill: gold }, h);
    for (const wy of [-19, -13, -7]) for (const wx of [-5, 2]) el('rect', { x: wx, y: wy, width: 3, height: 3.4, rx: 0.6, fill: lit }, h);
  } else {
    // Low and wide: the motel.
    const w = key === 'starlite' ? 22 : 20, hh = key === 'starlite' ? 11 : 14;
    el('rect', { x: -w / 2, y: -hh, width: w, height: hh, rx: 1.5, fill: wall }, h);
    if (key === 'larch') el('path', { d: `M${-w / 2 - 2} ${-hh} L0 ${-hh - 11} L${w / 2 + 2} ${-hh} Z`, fill: roof }, h);
    else el('path', { d: `M${-w / 2 - 2} ${-hh} L${-w / 2 + 4} ${-hh - 6} L${w / 2 - 4} ${-hh - 6} L${w / 2 + 2} ${-hh} Z`, fill: roof }, h);
    const rows = key === 'starlite' ? [-8] : [-11, -6];
    for (const wy of rows) for (let wx = -w / 2 + 3; wx < w / 2 - 3; wx += 5) el('rect', { x: wx, y: wy, width: 2.8, height: 3.2, rx: 0.6, fill: lit }, h);
    if (key === 'starlite') el('rect', { x: w / 2 - 1, y: -hh - 9, width: 2, height: 9, fill: '#8c6b52' }, h);
  }
  return h;
}

export function drawCoast(svg, hotels, motion = true, onPick = null) {
  svg.innerHTML = '';
  svg.setAttribute('viewBox', '0 0 300 190');
  const defs = el('defs', {}, svg);
  const sea = el('linearGradient', { id: 'coastSea', x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#b9d2d4' }, sea);
  el('stop', { offset: 1, 'stop-color': '#8fb2ba' }, sea);
  const land = el('linearGradient', { id: 'coastLand', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#c7d3ad' }, land);
  el('stop', { offset: 1, 'stop-color': '#d6dcba' }, land);

  // Sea, with a foam line, drifting wave marks and a sailboat.
  el('rect', { x: 0, y: 0, width: 300, height: 190, fill: 'url(#coastSea)' }, svg);
  el('path', { d: COAST, fill: 'none', stroke: '#e3eeec', 'stroke-width': 11, opacity: 0.55, transform: 'translate(5 6)' }, svg);
  const waves = el('g', { fill: 'none', stroke: '#e8f1ef', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: 0.8 }, svg);
  for (const [x, y] of [[262, 112], [236, 150], [282, 164], [206, 178], [278, 70], [150, 184]]) {
    el('path', { d: `M${x} ${y} q3 -3 6 0 q3 3 6 0`, }, waves);
  }
  if (motion) drift(waves, 'translate', '0 0; 4 1; 0 0', '7s');
  const boat = el('g', { transform: 'translate(250 132)' }, svg);
  el('path', { d: 'M-8 0 L8 0 L5 4 L-5 4 Z', fill: '#9a6b4b' }, boat);
  el('path', { d: 'M0 -1 L0 -14 L8 -2 Z', fill: '#f6efe0' }, boat);
  el('path', { d: 'M-1 -2 L-1 -11 L-6 -2 Z', fill: '#e9a07e' }, boat);
  if (motion) {
    drift(boat, 'rotate', '-4; 4; -4', '4s');
    drift(boat, 'translate', '0 0; -14 3; 0 0', '30s');
  }

  // Land: a sandy beach along the coast, soft hills, regions for each hotel.
  el('path', { d: LAND, fill: 'url(#coastLand)' }, svg);
  el('path', { d: COAST, fill: 'none', stroke: '#eadcb8', 'stroke-width': 7 }, svg);
  el('path', { d: COAST, fill: 'none', stroke: '#f6efe0', 'stroke-width': 1.6, transform: 'translate(3 3)', 'stroke-dasharray': '10 6' }, svg);
  for (const [cx, cy, rx, ry] of [[40, 40, 60, 26], [150, 20, 70, 22], [96, 70, 46, 16], [20, 110, 40, 18]]) {
    el('ellipse', { cx, cy, rx, ry, fill: '#bccb9f', opacity: 0.7 }, svg);
  }
  // Fields and a barn inland.
  const fields = el('g', { transform: 'translate(20 104) rotate(-8)' }, svg);
  el('rect', { x: 0, y: 0, width: 46, height: 22, rx: 3, fill: '#d9d19c' }, fields);
  for (let y = 3; y < 22; y += 4) el('rect', { x: 2, y, width: 42, height: 1.4, rx: 0.7, fill: '#c6bd84' }, fields);
  el('rect', { x: 48, y: 2, width: 28, height: 20, rx: 3, fill: '#b9c995' }, fields);
  el('rect', { x: 58, y: -6, width: 10, height: 8, fill: '#b5584b' }, fields);
  el('path', { d: 'M57 -6 L63 -11 L69 -6 Z', fill: '#8c4a40' }, fields);
  // Starlite: desert scrub and cacti.
  el('ellipse', { cx: 44, cy: 160, rx: 34, ry: 15, fill: '#e2cfa0' }, svg);
  for (const [x, y] of [[26, 158], [72, 166]]) {
    el('rect', { x: x - 1.5, y: y - 9, width: 3, height: 9, rx: 1.5, fill: '#7fa287' }, svg);
    el('rect', { x: x - 5, y: y - 6, width: 2.4, height: 4, rx: 1.2, fill: '#7fa287' }, svg);
    el('rect', { x: x + 2.6, y: y - 7, width: 2.4, height: 4, rx: 1.2, fill: '#7fa287' }, svg);
  }
  // Marlow: a little town of rooftops.
  for (const [x, y, w, h, c] of [[82, 96, 8, 10, '#d9c3b8'], [92, 92, 7, 14, '#cdb8c4'], [130, 98, 9, 9, '#d8c8b0'], [140, 94, 6, 13, '#c9bfcf']]) {
    el('rect', { x, y, width: w, height: h, rx: 1, fill: c }, svg);
    el('rect', { x: x + 2, y: y + 3, width: 2, height: 2, fill: '#f2e4b8' }, svg);
  }
  // Stillwater: the lake with a jetty and a ripple.
  el('ellipse', { cx: 150, cy: 138, rx: 20, ry: 9, fill: '#a3c2c6' }, svg);
  el('path', { d: 'M140 137 q4 -2 8 0 M152 141 q4 -2 8 0', fill: 'none', stroke: '#e8f1ef', 'stroke-width': 1, 'stroke-linecap': 'round' }, svg);
  el('rect', { x: 158, y: 130, width: 2, height: 7, fill: '#9a6b4b' }, svg);
  // Larch Ridge: mountains with snow.
  el('path', { d: 'M168 66 L188 36 L200 52 L214 28 L232 54 L246 66 Z', fill: '#a3b3a0' }, svg);
  el('path', { d: 'M168 66 L188 36 L194 46 L184 66 Z', fill: '#93a690' }, svg);
  el('path', { d: 'M184 42 L188 36 L192 42 L189 41 Z M210 34 L214 28 L219 35 L215 33 Z', fill: '#f6efe0' }, svg);
  // The Grand: clipped hedges and a lighthouse on the point.
  for (const [x, y] of [[236, 46], [276, 46], [240, 30]]) el('circle', { cx: x, cy: y, r: 3.5, fill: '#7f9f78' }, svg);
  const lh = el('g', { transform: 'translate(285 35)' }, svg);
  if (motion) {
    const beam = el('path', { d: 'M0 -14 L-30 -22 L-30 -6 Z', fill: '#fbe9b7', opacity: 0.45 }, lh);
    drift(beam, 'rotate', '0 0 -14; 360 0 -14', '8s');
  }
  el('path', { d: 'M-3 0 L-2 -12 L2 -12 L3 0 Z', fill: '#f6efe0' }, lh);
  el('rect', { x: -2.5, y: -8, width: 5, height: 2.4, fill: '#c96f5a' }, lh);
  el('rect', { x: -2.5, y: -16, width: 5, height: 4, rx: 1, fill: '#f2cf74' }, lh);
  el('path', { d: 'M-3 -16 L0 -19 L3 -16 Z', fill: '#c96f5a' }, lh);

  // Trees and pines, kept off the road.
  for (const [x, y, r] of [[96, 22, 6], [36, 50, 7], [78, 36, 6], [120, 44, 7], [140, 26, 6], [70, 72, 6], [24, 76, 5], [100, 140, 5], [124, 70, 5], [52, 92, 4], [162, 46, 5], [86, 126, 4]]) tree(svg, x, y, r);
  for (const [x, y, s] of [[176, 116, 0.9], [186, 112, 1], [134, 130, 0.8], [194, 84, 0.9], [230, 76, 1], [242, 82, 0.8], [160, 64, 0.8]]) pine(svg, x, y, s);

  // The coast road: a sandy band with a dashed centre line. Past the last
  // open hotel it fades to a faint track.
  const lastOpen = Math.max(0, ...hotels.map((h, i) => (h.open ? i : 0)));
  const seg = (a, b) => PINS.slice(a, b + 1).map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  if (lastOpen < PINS.length - 1) {
    el('path', { d: seg(lastOpen, PINS.length - 1), fill: 'none', stroke: '#c9b894', 'stroke-width': 3, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round', opacity: 0.8 }, svg);
  }
  if (lastOpen > 0) {
    el('path', { d: seg(0, lastOpen), fill: 'none', stroke: '#dccaa6', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    el('path', { d: seg(0, lastOpen), fill: 'none', stroke: '#f6efe0', 'stroke-width': 1.3, 'stroke-dasharray': '4 4', 'stroke-linecap': 'round' }, svg);
  }

  // Clouds drifting over.
  const clouds = el('g', { fill: '#fbf7ef', opacity: 0.8 }, svg);
  for (const [x, y, s] of [[60, 14, 1], [190, 100, 0.8]]) {
    const c = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, clouds);
    el('rect', { x: -16, y: -4, width: 32, height: 8, rx: 4 }, c);
    el('rect', { x: -8, y: -9, width: 16, height: 8, rx: 4 }, c);
    if (motion) drift(c, 'translate', '0 0; 18 0; 0 0', `${26 + x / 10}s`);
  }

  // Compass.
  const cp = el('g', { transform: 'translate(18 176)', opacity: 0.75 }, svg);
  el('circle', { cx: 0, cy: 0, r: 8, fill: '#f6efe0' }, cp);
  el('path', { d: 'M0 -6 L2 0 L0 6 L-2 0 Z', fill: '#c96f5a' }, cp);
  el('path', { d: 'M0 0 L2 0 L0 6 L-2 0 Z', fill: '#8c6b52' }, cp);

  // Hotels: each a little building on the road; locked ones greyed with a
  // padlock, cleared ones with a gold star, the current one with a bobbing
  // marker.
  hotels.forEach((h, i) => {
    const p = PINS[i];
    const g = el('g', { class: h.open ? 'mappin' : '' }, svg);
    if (h.open && onPick) {
      g.style.cursor = 'pointer';
      g.addEventListener('click', () => onPick(h.key));
    }
    el('circle', { cx: p.x, cy: p.y - 8, r: 18, fill: 'transparent' }, g); // a roomier tap target
    if (h.here) el('ellipse', { cx: p.x, cy: p.y + 1, rx: 18, ry: 6, fill: '#d6a441', opacity: 0.35 }, g);
    hotelIcon(g, h.key, p.x, p.y, 1, !h.open);
    // Number chip.
    el('circle', { cx: p.x - 13, cy: p.y + 2, r: 5.5, fill: !h.open ? '#b9b2a4' : h.here ? '#d6a441' : '#c96f5a', stroke: '#f6efe0', 'stroke-width': 1.5 }, g);
    const t = el('text', { x: p.x - 13, y: p.y + 4.6, 'text-anchor': 'middle', 'font-size': 7, 'font-weight': 800, fill: h.here ? '#4e3d31' : '#f6efe0', 'font-family': 'Fraunces, Georgia, serif' }, g);
    t.textContent = String(i + 1);
    if (!h.open) {
      const lk = el('g', { transform: `translate(${p.x + 10} ${p.y - 16})` }, g);
      el('circle', { cx: 0, cy: 0, r: 5.5, fill: '#8c8377' }, lk);
      el('path', { d: 'M-1.8 -0.5 v-1.4 a1.8 1.8 0 0 1 3.6 0 v1.4', fill: 'none', stroke: '#f6efe0', 'stroke-width': 1 }, lk);
      el('rect', { x: -2.6, y: -0.6, width: 5.2, height: 3.6, rx: 0.8, fill: '#f6efe0' }, lk);
    } else if (h.cleared) {
      const st = el('g', { transform: `translate(${p.x + 11} ${p.y - 18})` }, g);
      el('circle', { cx: 0, cy: 0, r: 5.5, fill: '#d6a441', stroke: '#f6efe0', 'stroke-width': 1.2 }, st);
      el('path', { d: 'M0 -3.2 L0.9 -1 L3.2 -1 L1.4 0.5 L2 2.8 L0 1.5 L-2 2.8 L-1.4 0.5 L-3.2 -1 L-0.9 -1 Z', fill: '#f6efe0' }, st);
    }
    if (h.here) {
      const mk = el('g', { transform: `translate(${p.x} ${p.y - 34})` }, g);
      el('path', { d: 'M0 9 C-3 4 -6 1 -6 -2 a6 6 0 0 1 12 0 C6 1 3 4 0 9 Z', fill: '#d6a441', stroke: '#f6efe0', 'stroke-width': 1.4 }, mk);
      el('circle', { cx: 0, cy: -2, r: 2.2, fill: '#f6efe0' }, mk);
      if (motion) drift(mk, 'translate', '0 0; 0 -3; 0 0', '1.6s');
    }
  });
}

// The owner's suite: an empty room that fills up item by item.
const FURNITURE = {
  curtains: (g) => {
    el('rect', { x: 196, y: 30, width: 70, height: 56, rx: 4, fill: '#cfe0e0' }, g);
    el('path', { d: 'M190 26 Q200 60 192 92 L206 92 Q212 60 206 26 Z M272 26 Q262 60 270 92 L256 92 Q250 60 256 26 Z', fill: '#c96f5a' }, g);
  },
  painting: (g) => {
    el('rect', { x: 34, y: 34, width: 52, height: 38, rx: 3, fill: '#d6a441' }, g);
    el('rect', { x: 39, y: 39, width: 42, height: 28, fill: '#a9c4c9' }, g);
    el('path', { d: 'M39 67 L54 50 L64 60 L71 54 L81 67 Z', fill: '#7fa287' }, g);
  },
  mirror: (g) => {
    el('ellipse', { cx: 120, cy: 56, rx: 14, ry: 20, fill: '#d6a441' }, g);
    el('ellipse', { cx: 120, cy: 56, rx: 10, ry: 16, fill: '#e7eef0' }, g);
  },
  chandelier: (g) => {
    el('line', { x1: 150, y1: 0, x2: 150, y2: 18, stroke: '#4e3d31', 'stroke-width': 2 }, g);
    el('path', { d: 'M132 22 Q150 34 168 22 L164 28 Q150 38 136 28 Z', fill: '#d6a441' }, g);
    for (const x of [134, 150, 166]) el('circle', { cx: x, cy: 20, r: 3, fill: '#fbe9b7' }, g);
  },
  wardrobe: (g) => {
    el('rect', { x: 14, y: 82, width: 46, height: 88, rx: 4, fill: '#9a6b4b' }, g);
    el('line', { x1: 37, y1: 86, x2: 37, y2: 166, stroke: '#7d5439', 'stroke-width': 2 }, g);
  },
  bookshelf: (g) => {
    el('rect', { x: 66, y: 96, width: 40, height: 74, rx: 3, fill: '#8a6a4f' }, g);
    for (const y of [104, 126, 148]) {
      ['#c96f5a', '#7890ad', '#7fa287', '#d6a441', '#8d6a9f'].forEach((c, i) => el('rect', { x: 70 + i * 7, y, width: 6, height: 18, fill: c }, g));
    }
  },
  desk: (g) => {
    el('rect', { x: 206, y: 128, width: 58, height: 8, rx: 2, fill: '#9a6b4b' }, g);
    el('rect', { x: 210, y: 136, width: 6, height: 34, fill: '#9a6b4b' }, g);
    el('rect', { x: 254, y: 136, width: 6, height: 34, fill: '#9a6b4b' }, g);
  },
  records: (g) => {
    el('rect', { x: 212, y: 116, width: 26, height: 12, rx: 2, fill: '#5b4a3b' }, g);
    el('circle', { cx: 225, cy: 118, r: 5, fill: '#2f2620' }, g);
  },
  lamps: (g) => {
    for (const x of [254, 120]) {
      el('path', { d: `M${x - 9} 104 L${x + 9} 104 L${x + 5} 92 L${x - 5} 92 Z`, fill: '#fbe9b7' }, g);
      el('rect', { x: x - 1.5, y: 104, width: 3, height: 14, fill: '#4e3d31' }, g);
    }
  },
  rug: (g) => el('ellipse', { cx: 150, cy: 178, rx: 72, ry: 12, fill: '#c96f5a', opacity: 0.85 }, g),
  bed: (g) => {
    el('rect', { x: 112, y: 128, width: 92, height: 38, rx: 6, fill: '#f6efe0' }, g);
    el('rect', { x: 108, y: 112, width: 10, height: 58, rx: 3, fill: '#9a6b4b' }, g);
    el('rect', { x: 140, y: 126, width: 64, height: 26, rx: 6, fill: '#8d6a9f' }, g);
    el('rect', { x: 120, y: 120, width: 18, height: 12, rx: 5, fill: '#fbf7ef' }, g);
  },
  armchair: (g) => {
    el('rect', { x: 268, y: 136, width: 26, height: 30, rx: 8, fill: '#7fa287' }, g);
    el('rect', { x: 264, y: 146, width: 34, height: 12, rx: 5, fill: '#6f9277' }, g);
  },
  plant: (g) => {
    el('path', { d: 'M86 168 L82 154 L100 154 L96 168 Z', fill: '#c96f5a' }, g);
    for (const [dx, dy] of [[-8, -10], [0, -16], [8, -10]]) el('ellipse', { cx: 91 + dx, cy: 148 + dy, rx: 6, ry: 10, fill: '#7fa287' }, g);
  },
  catbed: (g) => {
    el('ellipse', { cx: 236, cy: 174, rx: 16, ry: 6, fill: '#d6a441' }, g);
    el('ellipse', { cx: 236, cy: 170, rx: 9, ry: 5, fill: '#a8552f' }, g);
  },
};
// Back to front, so the bed sits over the rug and the lamp on the desk.
const ORDER = ['curtains', 'painting', 'mirror', 'chandelier', 'wardrobe', 'bookshelf', 'desk', 'records', 'rug', 'bed', 'lamps', 'armchair', 'plant', 'catbed'];

export function drawSuite(svg, owned) {
  svg.innerHTML = '';
  el('rect', { x: 0, y: 0, width: 300, height: 170, fill: '#efe3cf' }, svg); // wall
  el('rect', { x: 0, y: 108, width: 300, height: 4, fill: '#e2d2b8' }, svg); // dado rail
  el('rect', { x: 0, y: 170, width: 300, height: 30, fill: '#c9a98a' }, svg); // floor
  if (!owned.length) {
    const t = el('text', { x: 150, y: 96, 'text-anchor': 'middle', 'font-size': 13, fill: '#7a6858', 'font-family': 'Fraunces, Georgia, serif' }, svg);
    t.textContent = 'An empty room, waiting to be furnished';
  }
  const g = el('g', {}, svg);
  for (const id of ORDER) if (owned.includes(id)) FURNITURE[id](g);
}
