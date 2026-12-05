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
  { x: 58, y: 118 },
  { x: 112, y: 86 },
  { x: 168, y: 104 },
  { x: 214, y: 56 },
  { x: 258, y: 30 },
];

export function drawCoast(svg, hotels) {
  svg.innerHTML = '';
  el('rect', { x: 0, y: 0, width: 300, height: 150, fill: '#a9c4c9' }, svg); // sea
  // The land, with a lake and a mountain ridge.
  el('path', { d: 'M0 150 L0 0 L300 0 L300 18 C270 30 262 56 236 70 C214 82 206 112 178 124 C150 136 120 120 96 132 C74 142 40 140 22 150 Z', fill: '#cfd8b8' }, svg);
  el('path', { d: 'M0 0 L300 0 L300 18 C270 30 262 56 236 70 C214 82 206 112 178 124 C150 136 120 120 96 132 C74 142 40 140 22 150', fill: 'none', stroke: '#f6efe0', 'stroke-width': 3 }, svg);
  el('ellipse', { cx: 150, cy: 92, rx: 20, ry: 10, fill: '#a9c4c9' }, svg);
  el('path', { d: 'M178 44 L198 18 L212 36 L226 14 L248 44 Z', fill: '#9fb39a' }, svg);
  el('path', { d: 'M195 22 L198 18 L201 22 Z M223 18 L226 14 L229 18 Z', fill: '#f6efe0' }, svg);
  // Trees.
  for (const [x, y] of [[30, 40], [44, 58], [80, 36], [130, 50], [150, 30], [96, 66], [262, 74]]) {
    el('circle', { cx: x, cy: y, r: 7, fill: '#8fae86' }, svg);
  }
  // The coast road joining the hotels.
  const road = PINS.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
  el('path', { d: road, fill: 'none', stroke: '#b9a58c', 'stroke-width': 3, 'stroke-dasharray': '5 5', 'stroke-linecap': 'round' }, svg);
  hotels.forEach((h, i) => {
    const p = PINS[i];
    const g = el('g', {}, svg);
    if (h.here) el('circle', { cx: p.x, cy: p.y, r: 16, fill: '#d6a441', opacity: 0.35 }, g);
    el('circle', { cx: p.x, cy: p.y, r: 11, fill: !h.open ? '#b9b2a4' : h.here ? '#d6a441' : '#c96f5a', stroke: '#f6efe0', 'stroke-width': 3 }, g);
    const t = el('text', { x: p.x, y: p.y + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: h.here ? '#4e3d31' : '#f6efe0', 'font-family': 'Fraunces, Georgia, serif' }, g);
    t.textContent = h.cleared ? '✓' : String(i + 1);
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
