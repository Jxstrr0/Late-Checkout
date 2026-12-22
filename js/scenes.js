// SVG scenes for the menus: the hotel icons (the map's buildings and the
// list rows) and the owner's suite. The map itself is js/coastmap.js.
// Flat shapes in the game's palette; they fill an <svg> element in place.

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
};

// Each hotel's roof colour (render.js LOOKS) and its wall.
export const HOTEL_TINT = {
  starlite: { roof: '#c96f5a', wall: '#efdfc2' },
  marlow: { roof: '#7d5f8f', wall: '#ecd9d0' },
  stillwater: { roof: '#86563a', wall: '#e8cfa2' },
  larch: { roof: '#587868', wall: '#f2ecdf' },
  grand: { roof: '#4f86a0', wall: '#f4ead8' },
  // Hotels 6 to 10: the Sandpiper, the Red Mesa, Ravenmoor, Cedar Hollow and the Snowglass.
  boardwalk: { roof: '#df7a64', wall: '#f4ecdc' },
  canyon: { roof: '#c8714f', wall: '#e6b48a' },
  castle: { roof: '#5c4f6e', wall: '#a7a2b4' },
  // Hotels 9 and 10: Cedar Hollow and the Snowglass.
  treetop: { roof: '#5e8a5a', wall: '#d9b98c' },
  ice: { roof: '#7fa8c8', wall: '#e4f0f6' },
  // Chapter 2, down the River Road: the Marigold Belle, the Prairie Rose,
  // Kettle Creek, the Turntable and the Bellwether.
  riverboat: { roof: '#b9483e', wall: '#f3ecdc' },
  grain: { roof: '#8a3a32', wall: '#b0473c' },
  springs: { roof: '#5d7a62', wall: '#d8b58a' },
  roundhouse: { roof: '#5f6670', wall: '#a9553f' },
  railway: { roof: '#6fa08e', wall: '#e8dbc2' },
};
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
  } else if (key === 'boardwalk') {
    // The Sandpiper: sandy shiplap under an open sun deck with two striped
    // beach huts, and a white lighthouse with coral bands carrying the lift.
    const trim = locked ? '#e9e4da' : '#fbf7ee', coral = locked ? '#c8c1b4' : '#df7a64', sea = locked ? '#c4bdb0' : '#7fbcae';
    el('rect', { x: -13, y: -15, width: 20, height: 15, rx: 1.2, fill: wall }, h);
    for (let yy = -13; yy < 0; yy += 2.6) el('rect', { x: -13, y: yy, width: 20, height: 0.5, fill: 'rgba(120,100,80,0.16)' }, h);
    el('rect', { x: -13.6, y: -15.8, width: 21.2, height: 1.2, rx: 0.5, fill: trim }, h);
    for (const [hx, body, top] of [[-10.5, coral, sea], [-3.5, sea, coral]]) {
      el('rect', { x: hx, y: -20, width: 5, height: 4.4, fill: body }, h);
      el('rect', { x: hx + 1.7, y: -18.6, width: 1.6, height: 3, fill: trim }, h);
      el('path', { d: `M${hx - 0.8} -20 L${hx + 2.5} -23 L${hx + 5.8} -20 Z`, fill: top }, h);
    }
    for (const wy of [-11.6, -6.6]) for (const wx of [-10.5, -5.5, -0.5]) el('rect', { x: wx, y: wy, width: 2.6, height: 3.2, rx: 0.6, fill: lit }, h);
    for (let i = 0; i < 4; i++) el('rect', { x: -13 + i * 2.6, y: -3.6, width: 2.6, height: 1.4, fill: i % 2 ? trim : coral }, h);
    el('rect', { x: 7, y: -24, width: 6.6, height: 24, rx: 0.8, fill: trim }, h);
    for (const by of [-21, -13, -5]) el('rect', { x: 7, y: by, width: 6.6, height: 2.2, fill: coral }, h);
    el('rect', { x: 6.2, y: -25.2, width: 8.2, height: 1.2, rx: 0.5, fill: locked ? '#b9b2a4' : '#4f5961' }, h);
    el('rect', { x: 8.3, y: -28.6, width: 4, height: 3.4, rx: 0.5, fill: lit }, h);
    el('path', { d: 'M7.6 -28.6 Q10.3 -33 13 -28.6 Z', fill: coral }, h);
  } else if (key === 'canyon') {
    // A desert canyon motor lodge: adobe walls, roof beams and an arrow sign.
    const beam = locked ? '#b9b2a4' : '#8a5a3a';
    el('path', { d: 'M-14 0 L-14 -12 Q-14 -13.5 -12.5 -13.5 L-2 -13.5 L-2 -18 Q-2 -19.5 -0.5 -19.5 L8 -19.5 Q9.5 -19.5 9.5 -18 L9.5 -13.5 L12.5 -13.5 Q14 -13.5 14 -12 L14 0 Z', fill: wall }, h);
    for (const vx of [-11, -7, -3.5]) el('rect', { x: vx, y: -12.8, width: 1.6, height: 1.2, fill: beam }, h);
    for (const vx of [0, 4, 7.5]) el('rect', { x: vx, y: -18.8, width: 1.6, height: 1.2, fill: beam }, h);
    el('rect', { x: -14, y: -4.6, width: 28, height: 1.2, fill: locked ? '#c8c1b4' : '#c98a5e' }, h);
    for (const wx of [-11, -6.5, 5, 9.5]) el('rect', { x: wx, y: -10, width: 2.6, height: 3.4, rx: 1.3, fill: lit }, h);
    el('rect', { x: 1, y: -16.5, width: 2.6, height: 3, rx: 1.3, fill: lit }, h);
    el('path', { d: 'M-1.8 0 L-1.8 -6 A1.8 1.8 0 0 1 1.8 -6 L1.8 0 Z', fill: locked ? '#c8c1b4' : '#7a8f9a' }, h);
    el('rect', { x: -19, y: -28, width: 1, height: 28, fill: locked ? '#b9b2a4' : '#8c6b52' }, h);
    el('path', { d: 'M-24 -30 L-14 -30 L-11 -27 L-14 -24 L-24 -24 Z', fill: roof }, h);
  } else if (key === 'treetop') {
    // A treetop lodge: a cedar's trunk with two little cabins up in it, a
    // rope bridge between, and a green crown over the top.
    const bark = locked ? '#bdb5a6' : '#8a5f3e', leaf = locked ? '#c9c2b4' : '#5e8a5a';
    el('rect', { x: -3, y: -20, width: 6, height: 20, fill: bark }, h);
    el('path', { d: 'M-12 -22 Q-14 -33 0 -36 Q14 -33 12 -22 Z', fill: leaf }, h);
    el('rect', { x: -14, y: -16, width: 10, height: 8, rx: 1, fill: wall }, h);
    el('rect', { x: 4, y: -21, width: 10, height: 8, rx: 1, fill: wall }, h);
    el('path', { d: 'M-15 -16 L-9 -20 L-3 -16 Z', fill: roof }, h);
    el('path', { d: 'M3 -21 L9 -25 L15 -21 Z', fill: roof }, h);
    el('rect', { x: -11, y: -14, width: 3, height: 3, rx: 0.6, fill: lit }, h);
    el('rect', { x: 9, y: -19, width: 3, height: 3, rx: 0.6, fill: lit }, h);
    el('path', { d: 'M-4 -9 Q0 -7 4 -13', fill: 'none', stroke: locked ? '#bdb5a6' : '#6b4a2e', 'stroke-width': 0.9 }, h);
    el('path', { d: 'M-3 0 Q0 -3 3 0 Z', fill: bark }, h);
  } else if (key === 'ice') {
    // An ice hotel: a round dome of ice blocks with a tall lantern up the
    // middle, a warm doorway, and a ribbon of northern lights over it.
    const ice = locked ? '#d6d0c4' : '#e4f0f6', line = locked ? '#c3bcae' : '#b6d0de';
    if (!locked) el('path', { d: 'M-18 -30 Q-6 -38 4 -31 Q12 -26 20 -33', fill: 'none', stroke: '#9ad6b8', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.8 }, h);
    el('path', { d: 'M-15 0 L-15 -10 Q-15 -24 0 -24 Q15 -24 15 -10 L15 0 Z', fill: ice }, h);
    for (const y of [-6, -12, -18]) el('line', { x1: -15, y1: y, x2: 15, y2: y, stroke: line, 'stroke-width': 0.6 }, h);
    el('rect', { x: -3, y: -29, width: 6, height: 29, rx: 1.5, fill: locked ? '#cfc8ba' : '#cfe2ec' }, h);
    el('rect', { x: -1.6, y: -27, width: 3.2, height: 4, rx: 1, fill: lit }, h);
    el('path', { d: 'M-10 0 L-10 -5 A3 3 0 0 1 -4 -5 L-4 0 Z', fill: lit }, h);
    el('path', { d: 'M4 0 L4 -5 A3 3 0 0 1 10 -5 L10 0 Z', fill: locked ? '#c8c1b4' : '#9fc3d6' }, h);
  } else if (key === 'riverboat') {
    // A paddle-wheel riverboat: white decks stepping back, two black stacks,
    // the red wheel at the stern.
    const dark = locked ? '#bdb5a6' : '#34302f';
    el('rect', { x: -14, y: -9, width: 26, height: 9, rx: 1.5, fill: wall }, h);
    el('rect', { x: -8, y: -16, width: 18, height: 7, rx: 1, fill: wall }, h);
    el('rect', { x: -1, y: -21, width: 9, height: 5, rx: 1, fill: wall }, h);
    for (const sx of [3, 7]) el('rect', { x: sx - 1, y: -30, width: 2, height: 10, fill: dark }, h);
    el('rect', { x: -14, y: -2, width: 26, height: 2, fill: roof }, h);
    el('circle', { cx: 13, cy: -5, r: 5, fill: 'none', stroke: roof, 'stroke-width': 1.6 }, h);
    for (const wx of [-11, -6, -1, 4]) el('rect', { x: wx, y: -7, width: 2.6, height: 2.6, rx: 0.6, fill: lit }, h);
    el('rect', { x: -5, y: -14, width: 2.4, height: 2.4, rx: 0.6, fill: lit }, h);
  } else if (key === 'grain') {
    // A grain elevator: a low annex and the tall red tower with its head
    // house.
    el('rect', { x: -14, y: -9, width: 12, height: 9, fill: wall }, h);
    el('path', { d: 'M-15 -9 L-2 -12 L-2 -9 Z', fill: locked ? '#c9c2b4' : '#b9bcb8' }, h);
    el('rect', { x: -3, y: -26, width: 14, height: 26, fill: wall }, h);
    el('rect', { x: 1, y: -33, width: 7, height: 7, fill: wall }, h);
    el('path', { d: 'M0 -33 L4.5 -37 L9 -33 Z', fill: roof }, h);
    el('path', { d: 'M-4 -26 L4 -29 L12 -26 Z', fill: roof }, h);
    el('circle', { cx: 4, cy: -18, r: 2, fill: locked ? '#d6d0c4' : '#f6efe2' }, h);
    el('rect', { x: 2.6, y: -31.6, width: 2.6, height: 2.6, rx: 0.5, fill: lit }, h);
    el('rect', { x: -10, y: -6, width: 2.6, height: 3, rx: 0.6, fill: lit }, h);
  } else if (key === 'springs') {
    // A cedar lodge stepping up a hill, a steaming pool at its foot.
    el('path', { d: 'M-16 0 L-6 -20 L4 -26 L16 -18 L16 0 Z', fill: locked ? '#cfc8ba' : '#9fb391' }, h);
    el('rect', { x: -8, y: -10, width: 22, height: 10, fill: wall }, h);
    el('rect', { x: 0, y: -18, width: 14, height: 8, fill: wall }, h);
    el('path', { d: 'M-10 -10 L3 -14 L16 -10 Z', fill: roof }, h);
    el('path', { d: 'M-2 -18 L7 -22 L16 -18 Z', fill: roof }, h);
    for (const wx of [-5, 1, 7]) el('rect', { x: wx, y: -7, width: 2.6, height: 3, rx: 0.6, fill: lit }, h);
    el('rect', { x: 5, y: -16, width: 2.6, height: 3, rx: 0.6, fill: lit }, h);
    el('ellipse', { cx: -12, cy: -1, rx: 4, ry: 1.4, fill: locked ? '#d6d0c4' : '#93d0cc' }, h);
    if (!locked) el('path', { d: 'M-13 -4 q-2 -3 0 -6 M-10 -4 q2 -3 0 -6', fill: 'none', stroke: '#ffffff', 'stroke-width': 0.9, opacity: 0.8 }, h);
  } else if (key === 'roundhouse') {
    // A brick roundhouse: a barrel roof, arched engine doors, a smoke jack.
    el('rect', { x: -12, y: -26, width: 3, height: 8, fill: locked ? '#c4bdb0' : '#4a4643' }, h);
    el('path', { d: 'M-15 0 L-15 -12 Q0 -26 15 -12 L15 0 Z', fill: wall }, h);
    el('path', { d: 'M-16 -12 Q0 -27 16 -12 L16 -10 Q0 -24 -16 -10 Z', fill: roof }, h);
    for (const dx of [-10, -3.5, 3]) el('path', { d: `M${dx} 0 L${dx} -6 A3.2 3.2 0 0 1 ${dx + 6.4} -6 L${dx + 6.4} 0 Z`, fill: locked ? '#c8c1b4' : '#3f3a36' }, h);
    el('path', { d: 'M9.6 0 L9.6 -6 A2.4 2.4 0 0 1 14.4 -6 L14.4 0 Z', fill: lit }, h);
    el('rect', { x: -16, y: 0, width: 32, height: 1, fill: locked ? '#c3bcae' : '#8f949a' }, h);
  } else if (key === 'railway') {
    // A grand railway hotel: two stone towers under copper roofs, a glass
    // skybridge between, and a pennant.
    for (const tx of [-14, 4]) {
      el('rect', { x: tx, y: -22, width: 10, height: 22, fill: wall }, h);
      el('path', { d: `M${tx - 1} -22 L${tx + 2} -30 L${tx + 8} -30 L${tx + 11} -22 Z`, fill: roof }, h);
      el('rect', { x: tx + 3.5, y: -18, width: 3, height: 3.4, rx: 0.6, fill: lit }, h);
      el('rect', { x: tx + 3.5, y: -11, width: 3, height: 3.4, rx: 0.6, fill: lit }, h);
    }
    el('rect', { x: -4, y: -22, width: 8, height: 4, fill: locked ? '#d6d0c4' : '#bcd6dc' }, h);
    el('rect', { x: -4, y: -10, width: 8, height: 10, fill: wall }, h);
    el('rect', { x: -9.4, y: -36, width: 0.7, height: 6, fill: '#4e3d31' }, h);
    el('path', { d: 'M-8.7 -36 L-5.6 -35 L-8.7 -34 Z', fill: locked ? '#cfc8ba' : '#8a2f3a' }, h);
    el('path', { d: 'M-2 0 L-2 -5 A2 2 0 0 1 2 -5 L2 0 Z', fill: lit }, h);
  } else if (key === 'castle') {
    // A haunted castle inn: two turrets with pointed roofs, one window aglow.
    const dim = locked ? '#cfc8ba' : '#6c6680', ghost = locked ? '#cfc8ba' : '#e8f0c8';
    el('rect', { x: -9, y: -16, width: 18, height: 16, fill: wall }, h);
    for (let bx = -9; bx < 9; bx += 4) el('rect', { x: bx, y: -18, width: 2.4, height: 2.2, fill: wall }, h);
    for (const tx of [-12, 12]) {
      el('rect', { x: tx - 3.5, y: -22, width: 7, height: 22, fill: wall }, h);
      el('path', { d: `M${tx - 4.6} -22 L${tx} -32 L${tx + 4.6} -22 Z`, fill: roof }, h);
      el('rect', { x: tx - 1, y: -17, width: 2, height: 3.4, rx: 1, fill: tx < 0 ? ghost : dim }, h);
    }
    el('rect', { x: 11.6, y: -36, width: 0.7, height: 4, fill: '#4e3d31' }, h);
    el('path', { d: 'M12.3 -36 L15.4 -35 L12.3 -34 Z', fill: locked ? '#cfc8ba' : '#8d6a9f' }, h);
    el('path', { d: 'M-2.4 0 L-2.4 -6 A2.4 2.4 0 0 1 2.4 -6 L2.4 0 Z', fill: '#4e3d31' }, h);
    el('rect', { x: -6, y: -12, width: 2.4, height: 3.6, rx: 1.2, fill: lit }, h);
    el('rect', { x: 3.6, y: -12, width: 2.4, height: 3.6, rx: 1.2, fill: dim }, h);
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
    const t = el('text', { x: 150, y: 96, 'text-anchor': 'middle', 'font-size': 13, fill: '#7a6858', 'font-family': 'Jost, "Century Gothic", sans-serif' }, svg);
    t.textContent = 'An empty room, waiting to be furnished';
  }
  const g = el('g', {}, svg);
  for (const id of ORDER) if (owned.includes(id)) FURNITURE[id](g);
}
