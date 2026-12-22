// The guests of honour's keepsakes (config.js HONOURS, KEEPSAKES), drawn in
// SVG for the owner's suite shelf and the closing comic panels. Each fits a
// box about 60 x 60 round (x, y), standing on y + 28.

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
};
const INK = '#4e3d31', CREAM = '#f6efe0', GOLD = '#d6a441', BRASS = '#c9a048', WOOD = '#9a6b4b';

// A little wooden frame with a cream mat.
function frame(g, w, h) {
  el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2, fill: WOOD }, g);
  el('rect', { x: -w / 2 + 4, y: -h / 2 + 4, width: w - 8, height: h - 8, fill: CREAM }, g);
}

const ART = {
  // The Starlite's old neon Vacancy sign, still humming.
  vacancy: (g) => {
    el('rect', { x: -28, y: -10, width: 56, height: 22, rx: 5, fill: '#3b2f3a' }, g);
    el('rect', { x: -26, y: -8, width: 52, height: 18, rx: 4, fill: 'none', stroke: '#e8708a', 'stroke-width': 1.4, opacity: 0.85 }, g);
    const t = el('text', { x: 0, y: 5, 'text-anchor': 'middle', 'font-size': 8.5, 'font-weight': 800, 'letter-spacing': 0.3, fill: '#ff9db2', 'font-family': 'Jost, "Century Gothic", sans-serif' }, g);
    t.textContent = 'VACANCY';
    el('rect', { x: -2, y: 12, width: 4, height: 14, fill: '#6f6a6a' }, g);
    el('rect', { x: -12, y: 25, width: 24, height: 4, rx: 2, fill: '#6f6a6a' }, g);
  },
  // Hotel Marlow's brass desk bell.
  bell: (g) => {
    el('ellipse', { cx: 0, cy: 25, rx: 20, ry: 4, fill: WOOD }, g);
    el('path', { d: 'M-16 22 Q-16 2 0 2 Q16 2 16 22 Z', fill: BRASS }, g);
    el('path', { d: 'M-9 18 Q-9 8 -2 6', fill: 'none', stroke: '#f3dc9a', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    el('rect', { x: -1.5, y: -4, width: 3, height: 7, fill: '#8f6f2a' }, g);
    el('circle', { cx: 0, cy: -5, r: 3.5, fill: BRASS }, g);
  },
  // A fishing fly, tied by Walt's grandkids, framed for the wall.
  fly: (g) => {
    frame(g, 44, 48);
    el('path', { d: 'M4 -12 Q10 -2 2 8 Q-2 12 -4 8', fill: 'none', stroke: '#7d7d7d', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M3 -10 L-10 -16 L-6 -6 Z', fill: '#c96f5a' }, g);
    el('path', { d: 'M3 -9 L-12 -8 L-3 -2 Z', fill: GOLD }, g);
    el('path', { d: 'M3 -8 L-8 2 L0 -2 Z', fill: '#7fa287' }, g);
    el('ellipse', { cx: 4, cy: -9, rx: 3.5, ry: 2.6, fill: INK }, g);
    el('rect', { x: -8, y: 16, width: 16, height: 3, rx: 1, fill: GOLD }, g);
  },
  // Greta's wooden skis, tips curled, leaning together.
  skis: (g) => {
    for (const [dx, rot, c] of [[-6, -10, '#b07a4f'], [6, 10, '#9a6b4b']]) {
      const s = el('g', { transform: `translate(${dx} 0) rotate(${rot})` }, g);
      el('path', { d: 'M-3.5 28 L-3.5 -20 Q-3.5 -30 3 -32 Q3.5 -27 3.5 -20 L3.5 28 Z', fill: c }, s);
      el('rect', { x: -3.5, y: 4, width: 7, height: 6, fill: '#5b4a3b' }, s);
      el('line', { x1: 0, y1: -18, x2: 0, y2: 26, stroke: 'rgba(255,240,220,0.35)', 'stroke-width': 1 }, s);
    }
  },
  // Cornelius Vane's review: five stars, framed.
  review: (g) => {
    frame(g, 50, 50);
    for (let i = 0; i < 5; i++) {
      const cx = -16 + i * 8, cy = -10;
      const pts = [];
      for (let k = 0; k < 10; k++) {
        const a = (k * Math.PI) / 5 - Math.PI / 2;
        const r = k % 2 ? 1.6 : 3.6;
        pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`);
      }
      el('polygon', { points: pts.join(' '), fill: GOLD }, g);
    }
    for (const [y, w] of [[-1, 30], [5, 26], [11, 28]]) el('rect', { x: -w / 2, y, width: w, height: 2, rx: 1, fill: '#b8ab98' }, g);
  },
  // Ida Wren's lifeguard whistle, on its red cord.
  whistle: (g) => {
    el('path', { d: 'M-4 6 C-26 4 -24 -26 -2 -24 C18 -22 16 2 2 4', fill: 'none', stroke: '#c8553d', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M-2 -24 C2 -26 6 -24 6 -20', fill: 'none', stroke: '#a8432f', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    el('rect', { x: -6, y: 4, width: 14, height: 5, rx: 1.5, fill: '#b9c2c6' }, g);
    el('circle', { cx: 10, cy: 14, r: 10, fill: '#cfd7da' }, g);
    el('rect', { x: -12, y: 8, width: 18, height: 10, rx: 2.5, fill: '#cfd7da' }, g);
    el('circle', { cx: 10, cy: 14, r: 4, fill: '#9aa4a8' }, g);
    el('path', { d: 'M2 9 Q8 6 14 8', fill: 'none', stroke: '#f4f7f8', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
    el('ellipse', { cx: 2, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
  },
  // June Castillo's sliver of meteorite, on a little card stand.
  meteorite: (g) => {
    el('path', { d: 'M-16 18 L16 18 L12 24 L-12 24 Z', fill: '#b98a56' }, g);
    el('path', { d: 'M-14 14 C-18 2 -10 -14 2 -16 C14 -17 20 -4 16 8 C13 16 -6 20 -14 14 Z', fill: '#5d5874' }, g);
    el('path', { d: 'M-8 4 C-6 -6 2 -10 8 -8', fill: 'none', stroke: '#8f8aa4', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    for (const [cx, cy, r] of [[6, 4, 2.2], [-4, 10, 1.6], [10, -4, 1.4]]) el('circle', { cx, cy, r, fill: '#3e3a52' }, g);
    el('circle', { cx: -2, cy: -6, r: 1.2, fill: '#d6d1e6' }, g);
    el('ellipse', { cx: 0, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
  },
  // Sir Percival's silver candlestick, still lit.
  candlestick: (g) => {
    el('ellipse', { cx: 0, cy: 22, rx: 14, ry: 4, fill: '#b9c2c6' }, g);
    el('path', { d: 'M-4 20 L-3 -2 L3 -2 L4 20 Z', fill: '#cfd7da' }, g);
    el('ellipse', { cx: 0, cy: 6, rx: 6, ry: 2.5, fill: '#b9c2c6' }, g);
    el('ellipse', { cx: 0, cy: -3, rx: 9, ry: 3, fill: '#cfd7da' }, g);
    el('rect', { x: -3.5, y: -22, width: 7, height: 19, rx: 1.5, fill: '#f4ecd8' }, g);
    el('path', { d: 'M0 -34 Q5 -27 0 -23 Q-5 -27 0 -34 Z', fill: '#e9a23b' }, g);
    el('ellipse', { cx: 0, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
  },
  // Hazel Fairweather's carved wooden owl, on a slice of cedar.
  owl: (g) => {
    el('ellipse', { cx: 0, cy: 22, rx: 15, ry: 4, fill: '#b98a56' }, g);
    el('path', { d: 'M-11 20 C-14 6 -12 -10 -8 -16 L-6 -24 L-2 -17 L2 -17 L6 -24 L8 -16 C12 -10 14 6 11 20 Z', fill: '#a8774f' }, g);
    el('path', { d: 'M-6 18 C-9 8 -8 0 -4 -2 M6 18 C9 8 8 0 4 -2', fill: 'none', stroke: '#7d5638', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
    for (const cx of [-4.5, 4.5]) {
      el('circle', { cx, cy: -8, r: 4.2, fill: '#e6cfa8' }, g);
      el('circle', { cx, cy: -8, r: 1.8, fill: '#3d2c22' }, g);
    }
    el('path', { d: 'M-1.5 -4 L1.5 -4 L0 -0.5 Z', fill: '#e9a23b' }, g);
    for (const y of [4, 9, 14]) el('path', { d: `M-3 ${y} q3 2 6 0`, fill: 'none', stroke: '#7d5638', 'stroke-width': 1.2 }, g);
    el('ellipse', { cx: 0, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
  },
  // Eli Northcott's snow globe of the Starlite, on a wooden base.
  globe: (g) => {
    el('path', { d: 'M-14 26 L-11 14 L11 14 L14 26 Z', fill: WOOD }, g);
    el('rect', { x: -12, y: 12, width: 24, height: 4, rx: 1.5, fill: '#7d5439' }, g);
    el('circle', { cx: 0, cy: -4, r: 17, fill: '#dcecf4' }, g);
    // The little Starlite inside: two floors, a red roof, a lit sign.
    el('rect', { x: -8, y: -6, width: 16, height: 14, fill: '#efdfc2' }, g);
    el('path', { d: 'M-10 -6 L0 -13 L10 -6 Z', fill: '#c96f5a' }, g);
    for (const [x, y] of [[-6, -3], [2, -3], [-6, 2], [2, 2]]) el('rect', { x, y, width: 4, height: 3, fill: '#f2d27a' }, g);
    el('rect', { x: 8, y: -9, width: 4, height: 7, rx: 1, fill: '#e07a8a' }, g);
    el('path', { d: 'M-16 8 Q0 12 16 8 L14 12 L-14 12 Z', fill: '#ffffff' }, g); // snow inside
    for (const [cx, cy] of [[-9, -14], [6, -16], [11, -6], [-12, -4], [-2, -18], [4, -9]]) el('circle', { cx, cy, r: 1.1, fill: '#ffffff' }, g);
    el('path', { d: 'M-11 -14 Q-6 -19 0 -19', fill: 'none', stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.8 }, g); // glint
    el('ellipse', { cx: 0, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
  },
  // Chapter 2. Captain Ruby's white captain's cap, gold braid on the peak.
  cap: (g) => {
    el('ellipse', { cx: 0, cy: 27, rx: 22, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
    el('path', { d: 'M-20 8 Q-22 -10 0 -12 Q22 -10 20 8 Z', fill: '#f8f6f0', stroke: '#d9d3c6', 'stroke-width': 1 }, g);
    el('rect', { x: -20, y: 6, width: 40, height: 9, rx: 2, fill: '#2f3d55' }, g);
    el('path', { d: 'M-18 15 Q0 30 24 18 L22 14 Q0 22 -18 13 Z', fill: '#2b2b33' }, g);
    el('path', { d: 'M-14 10 L14 10', stroke: GOLD, 'stroke-width': 1.6 }, g);
    el('circle', { cx: 0, cy: -1, r: 4.5, fill: GOLD }, g);
    el('path', { d: 'M0 -4 L0 2 M-2.5 0 Q0 3.5 2.5 0', fill: 'none', stroke: '#8a6a24', 'stroke-width': 1 }, g); // a little anchor
  },
  // Arnie's jar of wheat from the last harvest.
  wheat: (g) => {
    el('ellipse', { cx: 0, cy: 27, rx: 15, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
    el('rect', { x: -13, y: -6, width: 26, height: 33, rx: 5, fill: '#dfeef0', opacity: 0.75 }, g);
    for (let i = -3; i <= 3; i++) {
      el('path', { d: `M${i * 2.5} 25 L${i * 4} -16`, stroke: '#c9a048', 'stroke-width': 1.2 }, g);
      el('ellipse', { cx: i * 4, cy: -19, rx: 2.2, ry: 6, fill: '#e2bf62', transform: `rotate(${i * 6} ${i * 4} -19)` }, g);
    }
    el('rect', { x: -14, y: -10, width: 28, height: 6, rx: 2, fill: BRASS }, g);
    el('path', { d: 'M-10 12 L10 12 L10 20 L-10 20 Z', fill: CREAM }, g); // the label
    el('path', { d: 'M-6 16 L6 16', stroke: INK, 'stroke-width': 1 }, g);
  },
  // Opal's smooth river stone, grey with a white band.
  stone: (g) => {
    el('ellipse', { cx: 0, cy: 27, rx: 20, ry: 3, fill: 'rgba(78,61,49,0.18)' }, g);
    el('ellipse', { cx: 0, cy: 15, rx: 21, ry: 13, fill: '#8f9a9c' }, g);
    el('path', { d: 'M-20 12 Q0 4 21 14 L20 18 Q0 9 -20 16 Z', fill: '#e8ecea' }, g);
    el('ellipse', { cx: -7, cy: 8, rx: 7, ry: 3, fill: '#b3bdbe', opacity: 0.8 }, g);
  },
  // Ezra's railway pocket watch on its chain.
  watch: (g) => {
    el('ellipse', { cx: 0, cy: 27, rx: 18, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
    el('path', { d: 'M4 -12 Q22 -4 18 20 Q16 26 8 26', fill: 'none', stroke: BRASS, 'stroke-width': 1.6, 'stroke-dasharray': '2 1.5' }, g);
    el('rect', { x: -3, y: -16, width: 6, height: 6, rx: 1.5, fill: BRASS }, g);
    el('circle', { cx: 0, cy: 6, r: 16, fill: BRASS }, g);
    el('circle', { cx: 0, cy: 6, r: 13, fill: CREAM }, g);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      el('circle', { cx: Math.sin(a) * 10.5, cy: 6 - Math.cos(a) * 10.5, r: k % 3 ? 0.6 : 1.1, fill: INK }, g);
    }
    el('path', { d: 'M0 6 L0 -2 M0 6 L6 8', stroke: INK, 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
  },
  // Delphine Rook's brass rook pin, on a little green card.
  rookpin: (g) => {
    el('ellipse', { cx: 0, cy: 27, rx: 16, ry: 2.5, fill: 'rgba(78,61,49,0.15)' }, g);
    el('rect', { x: -15, y: -12, width: 30, height: 39, rx: 3, fill: '#2f7d5b' }, g);
    el('path', { d: 'M-7 -4 L-7 -9 L-4 -9 L-4 -6 L-1.5 -6 L-1.5 -9 L1.5 -9 L1.5 -6 L4 -6 L4 -9 L7 -9 L7 -4 L5 -2 L5 12 L8 15 L8 19 L-8 19 L-8 15 L-5 12 L-5 -2 Z', fill: BRASS, stroke: '#8a6a24', 'stroke-width': 0.8 }, g);
    el('path', { d: 'M-5 2 L5 2', stroke: '#8a6a24', 'stroke-width': 0.8 }, g);
  },
};

// Draw keepsake id at (x, y), scaled by s.
export function drawKeepsake(parent, id, x, y, s = 1) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, parent);
  (ART[id] || (() => {}))(g);
  return g;
}

// The suite's keepsake shelf: one place per hotel on a wall shelf, in hotel
// order, closer together and a little smaller once there are more than five.
// Past ten (Chapter 2's River Road) a second shelf goes up under the first,
// ten to a shelf, so the coast's keepsakes stay where they were. An empty
// place shows a faint outline of the shape to come.
export const SHELF_ROW = 10;
export function drawKeepsakeShelf(svg, ids, owned = {}) {
  svg.innerHTML = '';
  const rows = [];
  for (let i = 0; i < ids.length; i += SHELF_ROW) rows.push(ids.slice(i, i + SHELF_ROW));
  if (!rows.length) rows.push([]);
  const H = 76 + (rows.length - 1) * 64;
  svg.setAttribute('viewBox', `0 0 300 ${H}`);
  el('rect', { x: 0, y: 0, width: 300, height: H, rx: 8, fill: '#efe3cf' }, svg);
  // Every shelf spaces its places as the first one does, so a short second
  // shelf lines up under the first instead of spreading out.
  const gap = Math.min(60, 270 / Math.max(1, rows[0].length));
  const k = Math.min(0.9, gap / 66);
  rows.forEach((row, r) => {
    const top = r * 64;
    el('rect', { x: 8, y: top + 62, width: 284, height: 6, rx: 2, fill: WOOD }, svg);
    for (const x of [26, 274]) el('path', { d: `M${x - 4} ${top + 68} L${x + 4} ${top + 68} L${x} ${top + 74} Z`, fill: '#7d5439' }, svg);
    const x0 = 150 - (gap * (row.length - 1)) / 2;
    row.forEach((id, i) => {
      const x = x0 + i * gap;
      const y = top + 62 - 28 * k;
      if (owned[id]) drawKeepsake(svg, id, x, y, k);
      else {
        const ghost = drawKeepsake(svg, id, x, y, k);
        ghost.setAttribute('opacity', '0.13');
        ghost.setAttribute('style', 'filter: grayscale(1)');
      }
    });
  });
  return rows.length;
}
