// Drawing for styles (js/style.js): Maggie's outfits, wallpaper, doors and
// their decor, lobby pieces, wall art, signs, string lights and seasons, in
// the Crisp Gouache look of js/render.js (soft rounded shapes, no outlines,
// the muted storybook palette). Every function draws on the context it is
// given at logical scale, so the shop's thumbnails use the same art as the
// hotel. `t` is seconds for the little animations; pass 0 to hold still.

const SKIN_DEFAULT = '#f0cfb0';
const INK = '#4e3d31';
const CREAM = '#f6efe0';
const WOOD = '#9a6b4b';
const LEAF = '#6f9a76';
const PINE = '#4f7d5f';
const BERRY = '#c2453d';
const GOLD = '#d6a441';
const ROOM_COLOURS = ['#8d6a9f', '#cf8466', '#7fa287', '#7890ad'];

// ------------------------------------------------------------ helpers

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
}
function fillCircle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  circle(ctx, x, y, r);
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, a, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
  ctx.fill();
}

// Colour mixing: amt > 0 toward white, amt < 0 toward black.
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function shade(c, amt) {
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  return '#' + hex(c).map((v) => Math.round(v + (t - v) * p).toString(16).padStart(2, '0')).join('');
}
export function mix(a, b, u) {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join('');
}

// Small hash for scattering things the same way every frame.
const rand = (i, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ------------------------------------------------------------ walls

// The wall colours a look gives, or null for the hotel's own.
export function wallColours(look) {
  const c = look?.wall?.colour;
  if (!c) return null;
  return { wall: c, wallBand: shade(c, 0.45), lobbyWall: shade(c, -0.07) };
}

// Wallpaper: a small tile drawn at 3x and repeated. Cached per pattern and
// wall colour, so a frame only pays for one fill.
const PAPER_TILE = 24;
const paperCache = new Map();
export function paperPattern(ctx, id, wall) {
  if (!id || id === 'none' || typeof document === 'undefined') return null;
  const key = `${id}|${wall}`;
  if (paperCache.has(key)) return paperCache.get(key);
  const S = 3;
  const c = document.createElement('canvas');
  c.width = c.height = PAPER_TILE * S;
  const g = c.getContext('2d');
  g.scale(S, S);
  drawPaperTile(g, id, wall);
  const pat = ctx.createPattern(c, 'repeat');
  if (pat?.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scale(1 / S));
  paperCache.set(key, pat);
  return pat;
}

function drawPaperTile(g, id, wall) {
  const T = PAPER_TILE;
  const ink = shade(wall, -0.09);
  const soft = shade(wall, 0.35);
  g.fillStyle = ink;
  g.strokeStyle = ink;
  if (id === 'stripes') {
    g.fillRect(3, 0, 1.6, T);
    g.fillStyle = shade(wall, 0.2);
    g.fillRect(9, 0, 6, T);
    g.fillStyle = ink;
    g.fillRect(20, 0, 1.6, T);
  } else if (id === 'dots') {
    for (const [x, y] of [[6, 6], [18, 18]]) { circle(g, x, y, 2.2); g.fill(); }
    g.fillStyle = soft;
    for (const [x, y] of [[18, 6], [6, 18]]) { circle(g, x, y, 1.3); g.fill(); }
  } else if (id === 'diamonds') {
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(0, T / 2); g.lineTo(T / 2, 0); g.lineTo(T, T / 2); g.lineTo(T / 2, T); g.closePath();
    g.stroke();
    circle(g, T / 2, T / 2, 1.6);
    g.fill();
  } else if (id === 'scallops') {
    g.lineWidth = 1.2;
    for (const [x, y] of [[0, 8], [12, 8], [24, 8], [6, 20], [18, 20], [-6, 20], [30, 20]]) {
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI);
      g.stroke();
    }
  } else if (id === 'flowers') {
    const petal = mix(wall, '#cf8466', 0.32);
    const leaf = mix(wall, '#7fa287', 0.35);
    for (const [x, y, k] of [[6, 7, 0], [18, 19, 1]]) {
      g.fillStyle = leaf;
      ellipse(g, x + 3.5, y + 3.5, 2.6, 1.2, 0.8, leaf);
      g.fillStyle = petal;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + k;
        circle(g, x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.6);
        g.fill();
      }
      fillCircle(g, x, y, 1.1, soft);
    }
  } else if (id === 'wheat') {
    // The Prairie Rose's wheat sheaves: three stalks tied with a band.
    const stalk = mix(wall, '#c9a048', 0.42);
    for (const [x, y] of [[6, 18], [18, 6]]) {
      g.strokeStyle = stalk;
      g.lineWidth = 0.8;
      for (const a of [-0.32, 0, 0.32]) {
        g.beginPath();
        g.moveTo(x, y + 5);
        g.lineTo(x + Math.sin(a) * 8, y - 3);
        g.stroke();
        for (let i = 0; i < 3; i++) ellipse(g, x + Math.sin(a) * (8 - i * 1.6), y - 3 + i * 1.6, 1.3, 0.75, a + Math.PI / 2, stalk);
      }
      g.fillStyle = mix(wall, '#cf8466', 0.35);
      g.fillRect(x - 2, y + 1.4, 4, 1.2);
    }
  } else if (id === 'keys') {
    // Little gold keys, bow up and bow down by turns.
    const gold = mix(wall, '#c9962f', 0.5);
    g.strokeStyle = gold;
    g.fillStyle = gold;
    g.lineWidth = 1.2;
    for (const [x, y, d] of [[6, 7, 1], [18, 17, -1]]) {
      circle(g, x, y - 3 * d, 2.1);
      g.stroke();
      g.fillRect(x - 0.6, Math.min(y - d, y + 6 * d), 1.2, 7);
      for (const u of [3.2, 5.2]) g.fillRect(x, y + u * d - 0.5, 2.6, 1);
    }
  } else if (id === 'leaves') {
    const leaf = mix(wall, '#5f7d6b', 0.3);
    g.strokeStyle = leaf;
    g.fillStyle = leaf;
    g.lineWidth = 0.9;
    for (const [x, y, a] of [[6, 18, -0.6], [18, 8, 0.6]]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -7); g.stroke();
      for (let i = 0; i < 4; i++) {
        const yy = 4 - i * 3;
        ellipse(g, -2.4, yy, 2.4, 1, -0.5, leaf);
        ellipse(g, 2.4, yy, 2.4, 1, 0.5, leaf);
      }
      g.restore();
    }
  }
}

// The lobby floor strip: plain carpet, checker tiles or oak boards.
export function drawFloorStrip(ctx, carpet, x0, x1, y0, y1, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (carpet?.kind === 'check') {
    const s = 10;
    ctx.fillStyle = '#efe6d4';
    for (let x = x0, i = 0; x < x1; x += s, i++) for (let y = y0, j = 0; y < y1; y += s, j++) if ((i + j) % 2 === 0) ctx.fillRect(x, y, Math.min(s, x1 - x), Math.min(s, y1 - y));
  } else if (carpet?.kind === 'stones') {
    // Kettle Creek's river stones: rounded grey and tan pebbles set in grout.
    const tones = [shade(colour, 0.18), shade(colour, 0.08), mix(colour, '#b9a48c', 0.4), shade(colour, -0.06)];
    for (let y = y0 + 4, j = 0; y < y1 + 4; y += 7, j++) {
      for (let x = x0 + (j % 2) * 5, i = 0; x < x1; x += 10, i++) {
        ctx.fillStyle = tones[(i * 3 + j) % 4];
        ctx.beginPath();
        ctx.ellipse(x + 4, y, 4.2, 2.8, ((i + j) % 3 - 1) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(255,240,215,0.10)';
    ctx.fillRect(x0, y0, x1 - x0, 2);
  } else if (carpet?.kind === 'wood') {
    ctx.fillStyle = shade(colour, -0.14);
    for (let y = y0 + 6; y < y1; y += 7) ctx.fillRect(x0, y, x1 - x0, 1);
    for (let x = x0 + 20, i = 0; x < x1; x += 46, i++) ctx.fillRect(x + (i % 2) * 18, y0, 1, y1 - y0);
    ctx.fillStyle = 'rgba(255,240,215,0.12)';
    ctx.fillRect(x0, y0, x1 - x0, 2);
  } else {
    ctx.fillStyle = 'rgba(255,240,215,0.10)';
    ctx.fillRect(x0, y0, x1 - x0, 2);
  }
}

// ------------------------------------------------------------ doors

// The door's outline as a path (filled by the caller in the room colour).
export function doorPath(ctx, d, styleId) {
  const w = d.x1 - d.x0, h = d.y1 - d.y0;
  if (styleId === 'arch') {
    const r = Math.min(w / 2, h * 0.45);
    ctx.beginPath();
    ctx.moveTo(d.x0, d.y1);
    ctx.lineTo(d.x0, d.y0 + r);
    ctx.ellipse((d.x0 + d.x1) / 2, d.y0 + r, w / 2, r, 0, Math.PI, 0);
    ctx.lineTo(d.x1, d.y1);
    ctx.closePath();
  } else rr(ctx, d.x0, d.y0, w, h, 9);
}

// Inset panels, glass and handle for each door style.
export function doorDetail(ctx, d, styleId) {
  const w = d.x1 - d.x0, h = d.y1 - d.y0, cx = (d.x0 + d.x1) / 2;
  const shadow = 'rgba(40,20,10,0.09)';
  const glass = 'rgba(232,242,240,0.82)';
  ctx.fillStyle = shadow;
  if (styleId === 'arch') {
    const r = Math.min(w / 2, h * 0.45);
    const pw = w - 16, ir = Math.min(pw / 2, r - 6);
    ctx.beginPath();
    ctx.moveTo(d.x0 + 8, d.y0 + r + 6 + h * 0.12);
    ctx.lineTo(d.x0 + 8, d.y0 + 6 + ir);
    ctx.ellipse(cx, d.y0 + 6 + ir, pw / 2, ir, 0, Math.PI, 0);
    ctx.lineTo(d.x1 - 8, d.y0 + r + 6 + h * 0.12);
    ctx.closePath();
    ctx.fill();
    rr(ctx, d.x0 + 8, d.y0 + r + 12 + h * 0.12, pw, Math.max(6, h - r - 20 - h * 0.12), 5);
    ctx.fill();
  } else if (styleId === 'porthole') {
    const r = Math.max(5, Math.min(w * 0.2, h * 0.16));
    const py = d.y0 + 8 + r;
    fillCircle(ctx, cx, py, r + 3, 'rgba(40,20,10,0.14)');
    fillCircle(ctx, cx, py, r, glass);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(cx, py, r * 0.62, Math.PI * 1.1, Math.PI * 1.55);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.stroke();
    ctx.fillStyle = shadow;
    const top = py + r + 7;
    if (d.y1 - 8 - top > 6) { rr(ctx, d.x0 + 8, top, w - 16, d.y1 - 8 - top, 5); ctx.fill(); }
  } else if (styleId === 'slats') {
    rr(ctx, d.x0 + 7, d.y0 + 7, w - 14, h - 14, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,20,10,0.10)';
    for (let y = d.y0 + 12; y < d.y1 - 10; y += 6) ctx.fillRect(d.x0 + 10, y, w - 20, 2);
  } else if (styleId === 'transom') {
    const r = Math.min((w - 14) / 2, h * 0.2);
    const by = d.y0 + 6 + r;
    ctx.beginPath();
    ctx.moveTo(cx - r, by);
    ctx.arc(cx, by, r, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,10,0.22)';
    ctx.lineWidth = 1.4;
    for (const a of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(cx, by);
      ctx.lineTo(cx - Math.cos(a * Math.PI) * r, by - Math.sin(a * Math.PI) * r);
      ctx.stroke();
    }
    ctx.fillStyle = shadow;
    const ph = (d.y1 - by - 22) / 2;
    if (ph > 4) {
      rr(ctx, d.x0 + 8, by + 6, w - 16, ph, 5); ctx.fill();
      rr(ctx, d.x0 + 8, by + 14 + ph, w - 16, ph, 5); ctx.fill();
    }
  } else {
    const pw = w - 16, ph = (h - 24) / 2;
    rr(ctx, d.x0 + 8, d.y0 + 8, pw, ph, 5);
    ctx.fill();
    rr(ctx, d.x0 + 8, d.y0 + 16 + ph, pw, ph, 5);
    ctx.fill();
  }
  // Handle.
  fillCircle(ctx, d.x1 - 9, (d.y0 + d.y1) / 2 + 4, 3.5, CREAM);
}

// Decor around a door: mats, plants, bunting, wreaths, a pine garland.
export function doorDecor(ctx, d, id, t = 0) {
  if (!id || id === 'none') return;
  const w = d.x1 - d.x0, h = d.y1 - d.y0, cx = (d.x0 + d.x1) / 2;
  if (id === 'mat') {
    ctx.fillStyle = '#a8473d';
    rr(ctx, d.x0 - 4, d.y1 - 3, w + 8, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#e3b94f';
    ctx.fillRect(d.x0 + 2, d.y1 - 1.5, w - 4, 1.4);
  } else if (id === 'plant') {
    const px = d.x0 - 11, g = d.y1;
    const big = h > 70 ? 1 : 0.7;
    ctx.fillStyle = LEAF;
    for (const [dx, dy, a] of [[-4, -20, -0.5], [0, -25, 0], [4, -20, 0.5], [-2, -14, -0.9], [3, -15, 0.9]]) {
      ellipse(ctx, px + dx * big, g - 9 + (dy + 9) * big, 3.6 * big, 9 * big, a, a ? LEAF : '#7fa287');
    }
    ctx.fillStyle = '#cf8466';
    ctx.beginPath();
    ctx.moveTo(px - 6, g - 11);
    ctx.lineTo(px + 6, g - 11);
    ctx.lineTo(px + 4.5, g);
    ctx.lineTo(px - 4.5, g);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b5704f';
    ctx.fillRect(px - 6.5, g - 12, 13, 3);
  } else if (id === 'bunting') {
    const y = d.y0 - 2, x0 = d.x0 - 6, x1 = d.x1 + 6;
    ctx.strokeStyle = 'rgba(78,61,49,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo(cx, y + 10, x1, y);
    ctx.stroke();
    const n = 5;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const fx = x0 + (x1 - x0) * u;
      const fy = y + 10 * 2 * u * (1 - u) * 1;
      ctx.fillStyle = ROOM_COLOURS[i % 4];
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy);
      ctx.lineTo(fx + 4, fy);
      ctx.lineTo(fx, fy + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'wreath') {
    const r = h > 70 ? 8.5 : 6.5;
    const wy = d.y0 + 6 + r;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      fillCircle(ctx, cx + Math.cos(a) * r, wy + Math.sin(a) * r, r * 0.42, i % 2 ? PINE : '#5f8f68');
    }
    for (const a of [0.4, 1.9, 3.3, 4.6]) fillCircle(ctx, cx + Math.cos(a) * r, wy + Math.sin(a) * r, 1.4, BERRY);
    ctx.fillStyle = BERRY;
    ctx.beginPath();
    ctx.moveTo(cx, wy + r);
    ctx.lineTo(cx - 4.5, wy + r - 3);
    ctx.lineTo(cx - 4.5, wy + r + 3);
    ctx.closePath();
    ctx.moveTo(cx, wy + r);
    ctx.lineTo(cx + 4.5, wy + r - 3);
    ctx.lineTo(cx + 4.5, wy + r + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 1, wy + r, 2, 6);
  } else if (id === 'garland') {
    const y = d.y0 - 1;
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([d.x0 - 5 + (w + 10) * (i / 10), y + Math.sin((i / 10) * Math.PI) * 5]);
    for (const [x, yy] of pts) fillCircle(ctx, x, yy, 3.6, PINE);
    for (let i = 0; i < 4; i++) fillCircle(ctx, d.x0 - 5, y + 4 + i * 5, 3.2, PINE), fillCircle(ctx, d.x1 + 5, y + 4 + i * 5, 3.2, PINE);
    pts.forEach(([x, yy], i) => { if (i % 2) fillCircle(ctx, x, yy + 1, 1.5, i % 4 === 1 ? '#fbe9b7' : BERRY); });
    for (const x of [d.x0 - 5, d.x1 + 5]) {
      ctx.fillStyle = BERRY;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y - 3.5);
      ctx.lineTo(x - 5, y + 3.5);
      ctx.closePath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 5, y - 3.5);
      ctx.lineTo(x + 5, y + 3.5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ------------------------------------------------------------ lobby pieces

// One furnishing for the free floor under the linen closet. cx is its centre
// and g the floor line; it stays under 64 px tall.
export function drawLobbyPiece(ctx, id, cx, g, t = 0) {
  if (!id || id === 'none') return;
  ellipse(ctx, cx, g, 24, 3, 0, 'rgba(60,40,30,0.14)');
  if (id === 'fern') {
    for (const [dx, a, len, c] of [[-2, -1.0, 26, '#5f8f68'], [2, 1.0, 26, '#5f8f68'], [-1, -0.45, 32, LEAF], [1, 0.45, 32, LEAF], [0, 0, 36, '#7fa287']]) {
      ctx.save();
      ctx.translate(cx + dx, g - 18);
      ctx.rotate(a + Math.sin(t * 1.3 + dx) * 0.03);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(0, -len / 2, 5, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#cf8466';
    ctx.beginPath();
    ctx.moveTo(cx - 11, g - 19);
    ctx.lineTo(cx + 11, g - 19);
    ctx.lineTo(cx + 8, g);
    ctx.lineTo(cx - 8, g);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b5704f';
    rr(ctx, cx - 12, g - 21, 24, 5, 2);
    ctx.fill();
  } else if (id === 'armchair') {
    const v = '#8d6a9f', dv = '#775a88';
    ctx.fillStyle = INK;
    ctx.fillRect(cx - 17, g - 5, 3, 5);
    ctx.fillRect(cx + 14, g - 5, 3, 5);
    ctx.fillStyle = v;
    rr(ctx, cx - 16, g - 44, 32, 30, 11);
    ctx.fill();
    ctx.fillStyle = dv;
    rr(ctx, cx - 18, g - 20, 36, 14, 6);
    ctx.fill();
    ctx.fillStyle = v;
    rr(ctx, cx - 23, g - 30, 10, 24, 5);
    ctx.fill();
    rr(ctx, cx + 13, g - 30, 10, 24, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, cx - 12, g - 41, 9, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#e3b94f';
    rr(ctx, cx - 6, g - 30, 14, 10, 4);
    ctx.fill();
  } else if (id === 'cat') {
    ellipse(ctx, cx, g - 5, 20, 6, 0, '#7fa287');
    ellipse(ctx, cx, g - 7, 17, 4, 0, '#93b49a');
    const breathe = 1 + Math.sin(t * 2.2) * 0.04;
    const ginger = '#d4884a';
    ellipse(ctx, cx - 1, g - 13, 13 * breathe, 8 * breathe, 0, ginger);
    ctx.strokeStyle = ginger;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12, g - 10);
    ctx.quadraticCurveTo(cx - 6, g - 3, cx + 8, g - 6);
    ctx.stroke();
    ctx.lineCap = 'butt';
    fillCircle(ctx, cx + 10, g - 15, 6.5, ginger);
    ctx.fillStyle = ginger;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + 10 + s * 5.5, g - 18);
      ctx.lineTo(cx + 10 + s * 3.5, g - 25);
      ctx.lineTo(cx + 10 + s * 0.5, g - 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#b86f38';
    for (const dx of [-6, -1, 4]) ctx.fillRect(cx + dx, g - 20, 2, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + 10 + s * 2.6, g - 15, 1.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    fillCircle(ctx, cx + 10, g - 12.5, 1, '#e08a8a');
    if (t) {
      const z = (t * 0.6) % 1;
      ctx.globalAlpha = 1 - z;
      ctx.fillStyle = INK;
      ctx.font = `italic 700 ${8 + z * 4}px Jost, "Century Gothic", sans-serif`;
      ctx.fillText('z', cx + 16 + z * 6, g - 24 - z * 14);
      ctx.globalAlpha = 1;
    }
  } else if (id === 'tree') {
    ctx.fillStyle = '#7a5236';
    ctx.fillRect(cx - 3, g - 12, 6, 6);
    ctx.fillStyle = BERRY;
    rr(ctx, cx - 9, g - 8, 18, 8, 2);
    ctx.fill();
    const tiers = [[g - 10, 22, 18], [g - 24, 17, 17], [g - 37, 12, 16]];
    for (const [by, hw, th] of tiers) {
      ctx.fillStyle = PINE;
      ctx.beginPath();
      ctx.moveTo(cx - hw, by);
      ctx.quadraticCurveTo(cx, by + 4, cx + hw, by);
      ctx.lineTo(cx, by - th - 4);
      ctx.closePath();
      ctx.fill();
    }
    const balls = [[-12, -14, 0], [8, -16, 1], [-5, -28, 2], [7, -31, 3], [0, -42, 1], [14, -12, 2], [-15, -11, 3]];
    balls.forEach(([dx, dy, k], i) => {
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7);
      fillCircle(ctx, cx + dx, g + dy, 2.4, ROOM_COLOURS[k]);
      ctx.globalAlpha = tw;
      fillCircle(ctx, cx + dx * 0.6 + 3, g + dy - 4, 1.1, '#fbe9b7');
      ctx.globalAlpha = 1;
    });
    starShape(ctx, cx, g - 58, 5.5, '#e3b94f');
  } else if (id === 'clock') {
    ctx.fillStyle = '#7a5236';
    rr(ctx, cx - 11, g - 64, 22, 64, 5);
    ctx.fill();
    ctx.fillStyle = '#8c6046';
    rr(ctx, cx - 13, g - 64, 26, 8, 4);
    ctx.fill();
    fillCircle(ctx, cx, g - 47, 8, CREAM);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    const now = new Date();
    const hr = ((now.getHours() % 12) + now.getMinutes() / 60) / 12, mn = now.getMinutes() / 60;
    for (const [u, len] of [[hr, 4], [mn, 6]]) {
      ctx.beginPath();
      ctx.moveTo(cx, g - 47);
      ctx.lineTo(cx + Math.sin(u * Math.PI * 2) * len, g - 47 - Math.cos(u * Math.PI * 2) * len);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30,20,10,0.25)';
    rr(ctx, cx - 6, g - 35, 12, 26, 4);
    ctx.fill();
    const sw = Math.sin(t * Math.PI) * 0.35;
    ctx.save();
    ctx.translate(cx, g - 34);
    ctx.rotate(sw);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-0.7, 0, 1.4, 16);
    circle(ctx, 0, 18, 3.4);
    ctx.fill();
    ctx.restore();
  } else if (id === 'fishtank') {
    ctx.fillStyle = WOOD;
    rr(ctx, cx - 23, g - 26, 46, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#86593d';
    ctx.fillRect(cx - 19, g - 21, 17, 17);
    ctx.fillRect(cx + 2, g - 21, 17, 17);
    ctx.fillStyle = '#a9cfd0';
    rr(ctx, cx - 25, g - 58, 50, 32, 4);
    ctx.fill();
    ctx.fillStyle = '#8fc0c4';
    ctx.fillRect(cx - 25, g - 50, 50, 22);
    ctx.fillStyle = '#e8d9b5';
    ctx.fillRect(cx - 25, g - 31, 50, 5);
    ctx.fillStyle = LEAF;
    for (const dx of [-18, -14, 16]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, g - 37 + Math.sin(t * 1.5 + dx) * 0.6, 2, 8, Math.sin(t + dx) * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    const fish = (u, y, c, dir) => {
      const x = cx - 18 + 36 * u;
      ctx.fillStyle = c;
      ellipse(ctx, x, y, 4.5, 2.6, 0, c);
      ctx.beginPath();
      ctx.moveTo(x - dir * 4, y);
      ctx.lineTo(x - dir * 8, y - 3);
      ctx.lineTo(x - dir * 8, y + 3);
      ctx.closePath();
      ctx.fill();
    };
    const u1 = (Math.sin(t * 0.7) + 1) / 2, u2 = (Math.sin(t * 0.5 + 2) + 1) / 2;
    fish(u1, g - 44, '#e0894a', Math.cos(t * 0.7) >= 0 ? 1 : -1);
    fish(u2, g - 37, '#e3b94f', Math.cos(t * 0.5 + 2) >= 0 ? 1 : -1);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 3; i++) {
      const v = (t * 0.5 + i / 3) % 1;
      circle(ctx, cx + 10 + Math.sin(v * 9) * 1.5, g - 32 - v * 18, 1.2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(cx - 22, g - 56, 4, 26);
    ctx.fillStyle = '#5b4a3b';
    rr(ctx, cx - 26, g - 61, 52, 5, 2);
    ctx.fill();
  } else if (id === 'fountain') {
    // A two-tier marble fountain with a gold key on top; the water only
    // moves while the picture does (t).
    const marble = '#ece7dd', side = '#cfc8ba', water = '#9fcbd0';
    ctx.fillStyle = side;
    rr(ctx, cx - 22, g - 5, 44, 5, 2);
    ctx.fill();
    ctx.fillStyle = marble;
    ctx.beginPath();
    ctx.moveTo(cx - 25, g - 18);
    ctx.lineTo(cx + 25, g - 18);
    ctx.quadraticCurveTo(cx + 23, g - 5, cx + 14, g - 5);
    ctx.lineTo(cx - 14, g - 5);
    ctx.quadraticCurveTo(cx - 23, g - 5, cx - 25, g - 18);
    ctx.fill();
    ellipse(ctx, cx, g - 18, 25, 4, 0, side);
    ellipse(ctx, cx, g - 18, 22, 2.8, 0, water);
    ctx.fillStyle = marble;
    ctx.fillRect(cx - 3, g - 38, 6, 20);
    ellipse(ctx, cx, g - 38, 13, 5, 0, side);
    ellipse(ctx, cx, g - 40, 13, 3, 0, marble);
    ellipse(ctx, cx, g - 40, 10.5, 2, 0, water);
    ctx.strokeStyle = 'rgba(190,226,230,0.95)';
    ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 11, g - 40);
      ctx.quadraticCurveTo(cx + s * 17, g - 38, cx + s * 17, g - 19);
      ctx.stroke();
      const v = (t * 1.1 + (s > 0 ? 0.5 : 0)) % 1;
      fillCircle(ctx, cx + s * 17, g - 36 + v * 16, 1.3, '#f4fbfb');
      ellipse(ctx, cx + s * 17, g - 18, 2 + v * 2.5, 0.8 + v * 0.5, 0, 'rgba(255,255,255,0.55)');
    }
    ctx.strokeStyle = GOLD;
    ctx.fillStyle = GOLD;
    ctx.lineWidth = 2.4;
    circle(ctx, cx, g - 58, 4);
    ctx.stroke();
    ctx.fillRect(cx - 1.2, g - 54, 2.4, 13);
    ctx.fillRect(cx, g - 47, 5, 2);
    ctx.fillRect(cx, g - 43.5, 4, 2);
  } else if (id === 'piano') {
    const body = '#5b3f30';
    ctx.fillStyle = body;
    rr(ctx, cx - 28, g - 54, 56, 50, 4);
    ctx.fill();
    ctx.fillRect(cx - 26, g - 6, 4, 6);
    ctx.fillRect(cx + 22, g - 6, 4, 6);
    ctx.fillStyle = '#6e4d3b';
    rr(ctx, cx - 30, g - 57, 60, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(cx - 28, g - 31, 56, 6);
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(cx - 26, g - 29, 52, 7);
    ctx.fillStyle = INK;
    for (let i = 0; i < 12; i++) if (i % 7 !== 2 && i % 7 !== 6) ctx.fillRect(cx - 24 + i * 4.3, g - 29, 2.2, 4);
    ctx.fillStyle = CREAM;
    rr(ctx, cx - 10, g - 49, 20, 13, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(78,61,49,0.4)';
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 7, g - 46 + i * 3.5, 14, 0.8);
    ctx.fillStyle = '#cf8466';
    rr(ctx, cx + 14, g - 66, 8, 9, 3);
    ctx.fill();
    fillCircle(ctx, cx + 16, g - 69, 3, '#e9a0a8');
    fillCircle(ctx, cx + 20, g - 68, 2.6, '#e3b94f');
  } else if (id === 'umbrella') {
    // The Sandpiper's beach umbrella, furled a little and leaning in a
    // pail of sand, with a folded deckchair towel over the rim.
    ctx.fillStyle = '#b9a07a';
    rr(ctx, cx - 9, g - 13, 18, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#e8d6ae';
    ellipse(ctx, cx, g - 13, 9, 2.4, 0, '#e8d6ae');
    ctx.save();
    ctx.translate(cx, g - 12);
    ctx.rotate(-0.12 + Math.sin(t * 0.8) * 0.02);
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(-1, -58, 2, 58);
    // Canopy: alternating coral and cream panels.
    const panels = 6, r = 30, top = -58;
    for (let i = 0; i < panels; i++) {
      const a0 = Math.PI + (i / panels) * Math.PI, a1 = Math.PI + ((i + 1) / panels) * Math.PI;
      ctx.fillStyle = i % 2 ? '#f6efe0' : '#df7a64';
      ctx.beginPath();
      ctx.moveTo(0, top);
      ctx.lineTo(Math.cos(a0) * r, top + 16 + Math.sin(a0) * 4);
      ctx.quadraticCurveTo(Math.cos((a0 + a1) / 2) * r * 0.9, top + 20, Math.cos(a1) * r, top + 16 + Math.sin(a1) * 4);
      ctx.closePath();
      ctx.fill();
    }
    fillCircle(ctx, 0, top - 1.5, 2.2, '#df7a64');
    ctx.restore();
    ctx.fillStyle = '#4f9a96';
    rr(ctx, cx + 4, g - 16, 9, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(cx + 4, g - 13, 9, 1.4);
  } else if (id === 'wheel') {
    // The Marigold Belle's ship's wheel on its wooden stand, turning a
    // touch now and then.
    const wood = '#8a5a3a', dark = '#6b4430';
    ctx.fillStyle = dark;
    rr(ctx, cx - 4, g - 34, 8, 34, 2);
    ctx.fill();
    rr(ctx, cx - 14, g - 5, 28, 5, 2);
    ctx.fill();
    const wy = g - 40, a0 = Math.sin(t * 0.4) * 0.25;
    ctx.strokeStyle = wood;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, wy);
      ctx.lineTo(cx + Math.cos(a) * 21, wy + Math.sin(a) * 21);
      ctx.stroke();
    }
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(cx, wy, 14, 0, Math.PI * 2);
    ctx.stroke();
    fillCircle(ctx, cx, wy, 4.4, '#d6a441');
    fillCircle(ctx, cx, wy, 1.8, dark);
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * Math.PI * 2;
      fillCircle(ctx, cx + Math.cos(a) * 21, wy + Math.sin(a) * 21, 2.4, wood);
    }
  } else if (id === 'cactus') {
    // The Red Mesa's potted saguaro in a painted terracotta pot.
    ctx.fillStyle = '#c8714f';
    ctx.beginPath();
    ctx.moveTo(cx - 13, g - 20);
    ctx.lineTo(cx + 13, g - 20);
    ctx.lineTo(cx + 10, g);
    ctx.lineTo(cx - 10, g);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b5603f';
    rr(ctx, cx - 15, g - 23, 30, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#3f9a9a';
    for (let i = 0; i < 4; i++) {
      const x = cx - 8 + i * 5.4;
      ctx.beginPath();
      ctx.moveTo(x, g - 11);
      ctx.lineTo(x + 2.4, g - 13.5);
      ctx.lineTo(x + 4.8, g - 11);
      ctx.lineTo(x + 2.4, g - 8.5);
      ctx.closePath();
      ctx.fill();
    }
    const green = '#7f9a72', dark = '#6a8560';
    ctx.fillStyle = green;
    rr(ctx, cx - 5, g - 66, 10, 45, 5);
    ctx.fill();
    rr(ctx, cx - 17, g - 50, 7, 20, 3.5);
    ctx.fill();
    rr(ctx, cx - 17, g - 34, 14, 6, 3);
    ctx.fill();
    rr(ctx, cx + 10, g - 58, 7, 22, 3.5);
    ctx.fill();
    rr(ctx, cx + 3, g - 40, 14, 6, 3);
    ctx.fill();
    ctx.fillStyle = dark;
    for (const x of [cx - 2, cx + 1.5]) ctx.fillRect(x, g - 62, 0.9, 40);
    fillCircle(ctx, cx, g - 67, 2.6, '#e9a0a8');
    fillCircle(ctx, cx + 13.5, g - 59, 1.8, '#e3b94f');
  } else if (id === 'armour') {
    // Ravenmoor's suit of armour on a stand, a red plume, the visor down,
    // and a little glint that slides down the breastplate now and then.
    const steel = '#b9b6c4', dark = '#8e8a9c', light = '#dcdae4';
    ctx.fillStyle = '#5b4a3b';
    rr(ctx, cx - 14, g - 5, 28, 5, 2);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, cx - 8, g - 26, 6, 21, 2);
    ctx.fill();
    rr(ctx, cx + 2, g - 26, 6, 21, 2);
    ctx.fill();
    ctx.fillStyle = steel;
    rr(ctx, cx - 10, g - 9, 9, 4, 2);
    ctx.fill();
    rr(ctx, cx + 1, g - 9, 9, 4, 2);
    ctx.fill();
    rr(ctx, cx - 11, g - 32, 22, 8, 3);
    ctx.fill();
    rr(ctx, cx - 10, g - 54, 20, 24, 5);
    ctx.fill();
    ctx.fillStyle = dark;
    rr(ctx, cx - 17, g - 52, 7, 20, 3);
    ctx.fill();
    rr(ctx, cx + 10, g - 52, 7, 20, 3);
    ctx.fill();
    fillCircle(ctx, cx - 13.5, g - 53, 4.5, steel);
    fillCircle(ctx, cx + 13.5, g - 53, 4.5, steel);
    ctx.fillStyle = light;
    rr(ctx, cx - 6, g - 51, 4, 16, 2);
    ctx.fill();
    ctx.fillStyle = steel;
    rr(ctx, cx - 7.5, g - 70, 15, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#4e4a5a';
    ctx.fillRect(cx - 6, g - 64, 12, 1.6);
    ctx.fillRect(cx - 6, g - 61, 12, 1.2);
    ctx.fillStyle = '#b8463f';
    ctx.beginPath();
    ctx.moveTo(cx, g - 70);
    ctx.quadraticCurveTo(cx + 4, g - 82, cx + 13, g - 80);
    ctx.quadraticCurveTo(cx + 6, g - 76, cx + 3, g - 69);
    ctx.closePath();
    ctx.fill();
    // A halberd held at the side.
    ctx.fillStyle = '#7a5236';
    ctx.fillRect(cx + 18, g - 78, 1.8, 78);
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(cx + 19, g - 84);
    ctx.lineTo(cx + 21.5, g - 76);
    ctx.lineTo(cx + 16.5, g - 76);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 19.8, g - 74);
    ctx.quadraticCurveTo(cx + 28, g - 70, cx + 26, g - 62);
    ctx.lineTo(cx + 19.8, g - 66);
    ctx.closePath();
    ctx.fill();
    const v = (t * 0.25) % 1;
    if (v < 0.25) {
      ctx.globalAlpha = 1 - v * 4;
      fillCircle(ctx, cx + 4, g - 50 + v * 60, 1.6, '#ffffff');
      ctx.globalAlpha = 1;
    }
  }
}

function starShape(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

// ------------------------------------------------------------ wall art

// A framed piece centred on (cx, cy), w x h.
export function drawWallArt(ctx, id, cx, cy, w, h, t = 0) {
  if (!id || id === 'none') return;
  const x = cx - w / 2, y = cy - h / 2;
  if (id === 'clock') {
    const r = Math.min(w, h) / 2;
    fillCircle(ctx, cx + 1.5, cy + 2, r, 'rgba(60,40,30,0.13)');
    fillCircle(ctx, cx, cy, r, WOOD);
    fillCircle(ctx, cx, cy, r - 3, CREAM);
    ctx.fillStyle = INK;
    for (let i = 0; i < 12; i += 3) {
      const a = (i / 12) * Math.PI * 2;
      fillCircle(ctx, cx + Math.sin(a) * (r - 6), cy - Math.cos(a) * (r - 6), 1, INK);
    }
    const now = new Date();
    const hr = ((now.getHours() % 12) + now.getMinutes() / 60) / 12, mn = now.getMinutes() / 60;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    for (const [u, len, lw] of [[hr, r * 0.45, 2], [mn, r * 0.7, 1.4]]) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(u * Math.PI * 2) * len, cy - Math.cos(u * Math.PI * 2) * len);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    fillCircle(ctx, cx, cy, 1.6, BERRY);
    return;
  }
  if (id === 'mirror') {
    ctx.fillStyle = 'rgba(60,40,30,0.13)';
    ctx.beginPath();
    ctx.ellipse(cx + 1.5, cy + 2, w / 2.6, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, cx, cy, w / 2.6, h / 2, 0, GOLD);
    ellipse(ctx, cx, cy, w / 2.6 - 3, h / 2 - 3, 0, '#e3ecec');
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - w / 9, cy - h / 6);
    ctx.lineTo(cx - w / 18, cy - h / 3.2);
    ctx.stroke();
    fillCircle(ctx, cx, cy - h / 2 - 1, 2.4, GOLD);
    return;
  }
  ctx.fillStyle = 'rgba(60,40,30,0.13)';
  rr(ctx, x + 1.5, y + 2, w, h, 3);
  ctx.fill();
  const frame = { lake: GOLD, sunset: WOOD, flowers: '#f3ead8', catportrait: GOLD, goldkey: '#2f3a5c' }[id] || WOOD;
  ctx.fillStyle = frame;
  rr(ctx, x, y, w, h, 3);
  ctx.fill();
  const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();
  if (id === 'goldkey') {
    // The first key she ever earned, on cream velvet.
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(ix, iy, iw, ih);
    const k = Math.min(iw, ih) / 32;
    ctx.translate(cx, cy);
    ctx.scale(k, k);
    ctx.rotate(0.6);
    ctx.strokeStyle = GOLD;
    ctx.fillStyle = GOLD;
    ctx.lineWidth = 3;
    circle(ctx, 0, -7.5, 4.5);
    ctx.stroke();
    ctx.fillRect(-1.5, -3, 3, 15);
    ctx.fillRect(0, 5, 6, 2.4);
    ctx.fillRect(0, 9.4, 5, 2.4);
  } else if (id === 'lake') {
    ctx.fillStyle = '#cfe0e0';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = '#9fb39a';
    ctx.beginPath();
    ctx.moveTo(ix, iy + ih * 0.62);
    ctx.lineTo(ix + iw * 0.3, iy + ih * 0.25);
    ctx.lineTo(ix + iw * 0.5, iy + ih * 0.45);
    ctx.lineTo(ix + iw * 0.72, iy + ih * 0.18);
    ctx.lineTo(ix + iw, iy + ih * 0.6);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.lineTo(ix, iy + ih);
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.moveTo(ix + iw * 0.66, iy + ih * 0.27);
    ctx.lineTo(ix + iw * 0.72, iy + ih * 0.18);
    ctx.lineTo(ix + iw * 0.78, iy + ih * 0.27);
    ctx.fill();
    ctx.fillStyle = '#8fb5c0';
    ctx.fillRect(ix, iy + ih * 0.66, iw, ih);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(ix + iw * 0.2, iy + ih * 0.78, iw * 0.25, 1);
    ctx.fillRect(ix + iw * 0.55, iy + ih * 0.86, iw * 0.2, 1);
  } else if (id === 'sunset') {
    const bands = ['#f2d9a4', '#efb889', '#df9277', '#b97a8c'];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(ix, iy + (ih * i) / 4, iw, ih / 4 + 1); });
    fillCircle(ctx, ix + iw / 2, iy + ih * 0.7, ih * 0.3, '#fbe9b7');
    ctx.fillStyle = '#7d5f8f';
    ctx.fillRect(ix, iy + ih * 0.72, iw, ih);
    ctx.fillStyle = 'rgba(251,233,183,0.6)';
    ctx.fillRect(ix + iw * 0.38, iy + ih * 0.8, iw * 0.24, 1.2);
  } else if (id === 'flowers') {
    ctx.fillStyle = '#fbf7ef';
    ctx.fillRect(ix, iy, iw, ih);
    const blooms = [[0.28, '#e9a0a8', 0.5], [0.52, '#e3b94f', 0.35], [0.74, '#8d6a9f', 0.55]];
    for (const [u, c, top] of blooms) {
      const fx = ix + iw * u, fy = iy + ih * top;
      ctx.strokeStyle = '#7fa287';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 2, iy + ih * 0.75, ix + iw * 0.5, iy + ih - 2);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        fillCircle(ctx, fx + Math.cos(a) * 2.2, fy + Math.sin(a) * 2.2, 1.7, c);
      }
      fillCircle(ctx, fx, fy, 1, '#fbe9b7');
    }
  } else if (id === 'catportrait') {
    ctx.fillStyle = '#7d5f8f';
    ctx.fillRect(ix, iy, iw, ih);
    const fx = ix + iw / 2, fy = iy + ih * 0.6, r = Math.min(iw, ih) * 0.3;
    ellipse(ctx, fx, iy + ih + r * 0.4, r * 1.5, r * 1.1, 0, '#d4884a');
    fillCircle(ctx, fx, fy, r, '#d4884a');
    ctx.fillStyle = '#d4884a';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + s * r * 0.9, fy - r * 0.3);
      ctx.lineTo(fx + s * r * 0.75, fy - r * 1.35);
      ctx.lineTo(fx + s * r * 0.15, fy - r * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    fillCircle(ctx, fx - r * 0.38, fy - r * 0.05, r * 0.14, INK);
    fillCircle(ctx, fx + r * 0.38, fy - r * 0.05, r * 0.14, INK);
    fillCircle(ctx, fx, fy + r * 0.25, r * 0.1, '#e08a8a');
    ctx.fillStyle = GOLD;
    ctx.fillRect(fx - r * 0.5, fy + r * 0.85, r, r * 0.18);
  }
  ctx.restore();
}

// ------------------------------------------------------------ sign

// The hotel's sign on the roof, centred on cx with its bottom at y.
export function drawSign(ctx, id, label, cx, y, font, t = 0) {
  ctx.font = `italic 700 17px ${font}`;
  const sw = Math.max(160, ctx.measureText(label).width + 30);
  const x = cx - sw / 2, top = y - 27, h = 27;
  const write = (colour, glow) => {
    ctx.save();
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 8; }
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.font = `italic 700 17px ${font}`;
    ctx.fillText(label, cx, y - 7);
    ctx.restore();
  };
  if (id === 'wood') {
    ctx.fillStyle = '#6e4a36';
    ctx.fillRect(x + 14, y - 4, 4, 6);
    ctx.fillRect(x + sw - 18, y - 4, 4, 6);
    ctx.fillStyle = WOOD;
    rr(ctx, x, top, sw, h, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(60,35,20,0.18)';
    for (const dy of [7, 14, 21]) ctx.fillRect(x + 6, top + dy, sw - 12, 1);
    write('#fbf1dc');
  } else if (id === 'gold') {
    ctx.fillStyle = '#3f4a63';
    rr(ctx, x, top, sw, h, 8);
    ctx.fill();
    ctx.strokeStyle = '#e3b94f';
    ctx.lineWidth = 1.5;
    rr(ctx, x + 3, top + 3, sw - 6, h - 6, 6);
    ctx.stroke();
    write('#efcf73');
  } else if (id === 'marquee') {
    ctx.fillStyle = '#b8463f';
    rr(ctx, x - 4, top - 4, sw + 8, h + 8, 12);
    ctx.fill();
    ctx.fillStyle = CREAM;
    rr(ctx, x + 2, top + 2, sw - 4, h - 4, 8);
    ctx.fill();
    const n = Math.round(sw / 12);
    for (let i = 0; i <= n; i++) {
      const bx = x + (sw * i) / n;
      const on = Math.floor(t * 4 + i) % 3 !== 0 || !t;
      fillCircle(ctx, bx, top - 1, 2, on ? '#fbe9b7' : '#c9a37a');
      fillCircle(ctx, bx, y + 1, 2, on ? '#fbe9b7' : '#c9a37a');
    }
    write('#a8473d');
  } else if (id === 'neon') {
    ctx.fillStyle = '#3b302b';
    rr(ctx, x, top, sw, h, 10);
    ctx.fill();
    const flicker = t && Math.sin(t * 13) > 0.97 ? 0.55 : 1;
    ctx.globalAlpha = flicker;
    write('#ffd3e0', '#ff7fa8');
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = CREAM;
    rr(ctx, x, top, sw, h, 10);
    ctx.fill();
    write(INK);
  }
  return sw;
}

// ------------------------------------------------------------ lights

// A string of bulbs sagging between posts from (x0, y) to (x1, y).
export function drawStringLights(ctx, opt, x0, x1, y, t = 0, spacing = 46) {
  if (!opt?.colours) return;
  const spans = Math.max(1, Math.round((x1 - x0) / spacing));
  const sw = (x1 - x0) / spans, sag = 6;
  ctx.strokeStyle = 'rgba(78,61,49,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < spans; i++) {
    const a = x0 + i * sw;
    ctx.moveTo(a, y);
    ctx.quadraticCurveTo(a + sw / 2, y + sag * 2, a + sw, y);
  }
  ctx.stroke();
  let k = 0;
  for (let i = 0; i < spans; i++) {
    for (let j = 1; j <= 4; j++, k++) {
      const u = j / 5;
      const bx = x0 + i * sw + sw * u;
      const by = y + sag * 2 * 2 * u * (1 - u) + 3;
      const c = opt.colours[k % opt.colours.length];
      const tw = t ? 0.55 + 0.45 * Math.sin(t * 2.4 + k * 1.9) : 1;
      ctx.globalAlpha = 0.28 * tw;
      fillCircle(ctx, bx, by, 5, c);
      ctx.globalAlpha = 0.65 + 0.35 * tw;
      ellipse(ctx, bx, by, 2.2, 3, 0, c);
      ctx.globalAlpha = 1;
    }
  }
}

// ------------------------------------------------------------ seasons

// Falling snow, petals or leaves, behind the building (they show in the sky
// and down the sides), plus a branch in the corner for spring and autumn.
// `open(x, y)`, when given, says where a flake may show: a house with its
// own backdrop (js/hotel-art.js) draws the season over its still picture and
// keeps the flakes off the building this way.
export function drawSeasonSky(ctx, id, W, H, t = 0, open = null) {
  if (!id || id === 'none') return;
  const n = id === 'winter' ? 46 : 22;
  for (let i = 0; i < n; i++) {
    const sp = id === 'winter' ? 18 + rand(i, 1) * 16 : 22 + rand(i, 1) * 14;
    const y = (rand(i, 2) * H + t * sp) % H;
    const x = (rand(i, 3) * W + Math.sin(t * 0.8 + i) * 10 + t * (id === 'winter' ? 3 : 8)) % W;
    if (open && !open(x, y)) continue;
    if (id === 'winter') fillCircle(ctx, x, y, 1.3 + rand(i, 4) * 1.6, 'rgba(255,255,255,0.9)');
    else {
      const c = id === 'spring' ? (i % 2 ? '#f2b8c2' : '#f7d3d9') : ['#d6843e', '#c2563f', '#d6a441'][i % 3];
      ellipse(ctx, x, y, id === 'spring' ? 2.6 : 3.4, id === 'spring' ? 1.7 : 2, t * 2 + i, c);
    }
  }
  if (id === 'spring' || id === 'autumn') branch(ctx, id);
}

function branch(ctx, id) {
  ctx.strokeStyle = '#7a5236';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, 26);
  ctx.quadraticCurveTo(30, 34, 62, 22);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(26, 31);
  ctx.quadraticCurveTo(36, 44, 50, 46);
  ctx.moveTo(44, 27);
  ctx.quadraticCurveTo(54, 14, 66, 10);
  ctx.stroke();
  ctx.lineCap = 'butt';
  const spots = [[10, 26], [20, 33], [34, 30], [48, 26], [60, 22], [40, 42], [50, 46], [56, 16], [66, 10], [28, 36]];
  spots.forEach(([x, y], i) => {
    if (id === 'spring') {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + i;
        fillCircle(ctx, x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.2, i % 3 ? '#f5c7cf' : '#fbe0e4');
      }
      fillCircle(ctx, x, y, 1.2, '#d97a8c');
    } else ellipse(ctx, x, y, 4.2, 2.4, i * 0.9, ['#d6843e', '#c2563f', '#d6a441'][i % 3]);
  });
}

// What the season leaves on the roof: a snow cap, blossom or fallen leaves
// along the ridge and eaves. The roof runs (x0, top) up to the ridge.
// A house roof with its own shape (js/hotel-art.js) passes its top edge as
// `line`, eave to eave, and the season settles along that instead.
export function drawSeasonRoof(ctx, id, x0, x1, top, ridge, line = null) {
  if (!id || id === 'none') return;
  if (line) return seasonOnLine(ctx, id, line, x0, x1, top);
  if (id === 'winter') {
    ctx.fillStyle = '#fbfaf6';
    ctx.beginPath();
    ctx.moveTo(x0 - 12, top + 1);
    ctx.lineTo(x0 + 32, ridge - 3);
    ctx.lineTo(x1 - 32, ridge - 3);
    ctx.lineTo(x1 + 12, top + 1);
    ctx.lineTo(x1 + 6, top + 1);
    ctx.lineTo(x1 - 36, ridge + 5);
    for (let x = x1 - 36; x > x0 + 36; x -= 14) ctx.quadraticCurveTo(x - 7, ridge + 11, x - 14, ridge + 5);
    ctx.lineTo(x0 + 36, ridge + 5);
    ctx.lineTo(x0 - 6, top + 1);
    ctx.closePath();
    ctx.fill();
    // Icicles under the eaves.
    ctx.fillStyle = 'rgba(235,244,248,0.95)';
    for (let x = x0 - 4; x < x1 + 6; x += 17) {
      const len = 4 + rand(x, 5) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 2, top);
      ctx.lineTo(x + 2, top);
      ctx.lineTo(x, top + len);
      ctx.closePath();
      ctx.fill();
    }
    // Drifts against the walls outside.
    return;
  }
  const n = 26;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    let x, y;
    if (u < 0.15) { const v = u / 0.15; x = x0 - 8 + (44) * v; y = top - 2 - 34 * v; }
    else if (u > 0.85) { const v = (u - 0.85) / 0.15; x = x1 - 34 + 44 * v; y = ridge - 2 + 34 * v; }
    else { x = x0 + 34 + (x1 - x0 - 68) * ((u - 0.15) / 0.7); y = ridge - 2; }
    if (id === 'spring') fillCircle(ctx, x, y, 2.2 + rand(i, 6) * 1.2, i % 3 ? '#f5c7cf' : '#fbe0e4');
    else ellipse(ctx, x, y, 3.4, 2, i, ['#d6843e', '#c2563f', '#d6a441'][i % 3]);
  }
}

function seasonOnLine(ctx, id, line, x0, x1, top) {
  if (id === 'winter') {
    // A soft cap of snow following the roof's edge, thicker on the flats.
    ctx.strokeStyle = '#fbfaf6';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 2.5) : ctx.moveTo(x, y - 2.5)));
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#fbfaf6';
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = line[i], [bx, by] = line[i + 1];
      if (Math.abs(by - ay) > 4 || bx - ax < 30) continue;
      for (let x = ax + 8; x < bx - 6; x += 14) {
        ctx.beginPath();
        ctx.ellipse(x, ay + 1, 7, 3.2 + rand(x, 7) * 2, 0, 0, Math.PI);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(235,244,248,0.95)';
    for (let x = x0 - 4; x < x1 + 6; x += 17) {
      const len = 4 + rand(x, 5) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 2, top);
      ctx.lineTo(x + 2, top);
      ctx.lineTo(x, top + len);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  // Blossom or leaves scattered along the edge, evenly by length.
  const lens = [];
  let total = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    lens.push(l);
    total += l;
  }
  const n = 30;
  for (let i = 0; i < n; i++) {
    let d = (total * (i + 0.5)) / n, k = 0;
    while (k < lens.length - 1 && d > lens[k]) d -= lens[k++];
    const u = d / lens[k];
    const x = line[k][0] + (line[k + 1][0] - line[k][0]) * u;
    const y = line[k][1] + (line[k + 1][1] - line[k][1]) * u - 2;
    if (id === 'spring') fillCircle(ctx, x, y, 2.2 + rand(i, 6) * 1.2, i % 3 ? '#f5c7cf' : '#fbe0e4');
    else ellipse(ctx, x, y, 3.4, 2, i, ['#d6843e', '#c2563f', '#d6a441'][i % 3]);
  }
}

// Snow banked at the foot of the building, outside on both sides.
export function drawSeasonGround(ctx, id, x0, x1, ground, W) {
  if (id !== 'winter') return;
  ctx.fillStyle = '#fbfaf6';
  ellipse(ctx, x0 / 2, ground, x0 / 2 + 8, 9, 0, '#fbfaf6');
  ellipse(ctx, (x1 + W) / 2, ground, (W - x1) / 2 + 8, 9, 0, '#fbfaf6');
}

// ------------------------------------------------------------ Maggie

// Maggie in her outfit, standing on y at x. look = lookFor(...) (the Maggie
// groups are read). o: facing (-1 or 1), bob, step (the walk cycle).
export function drawMaggie(ctx, x, y, look, o = {}) {
  const facing = o.facing || 1, bob = o.bob || 0, step = o.step || 0;
  const top = look.top, legs = look.legs, shoes = look.shoes;
  const hair = look.hair.colour, hairdo = look.hairdo.id, hat = look.hat, glasses = look.glasses.id;
  // The innkeeper's skin and face hair (js/hero.js); Maggie has neither set.
  const SKIN = look.skin || SKIN_DEFAULT, beard = look.beard?.id || 'none';
  const by = y - 44 - bob, hy = y - 56 - bob;
  const fullHat = ['beanie', 'santa', 'sunhat', 'cowboy', 'conductor'].includes(hat.id);

  // Behind her: a ponytail or a bob's back hair.
  if (hairdo === 'pony') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    const px = x - facing * 11;
    ctx.moveTo(px, hy - 8);
    ctx.quadraticCurveTo(px - facing * 12, hy + 2, px - facing * 5, hy + 20 + Math.sin(step) * 0.6);
    ctx.quadraticCurveTo(px - facing * 1, hy + 8, px + facing * 3, hy - 4);
    ctx.closePath();
    ctx.fill();
  } else if (hairdo === 'bob') {
    ctx.fillStyle = hair;
    rr(ctx, x - 15.5, hy - 13, 31, 25, 11);
    ctx.fill();
  }

  // Ravenmoor's velvet cape hangs behind her, flaring a little as she walks.
  if (top.kind === 'cape') {
    ctx.fillStyle = shade(top.body, -0.2);
    ctx.beginPath();
    ctx.moveTo(x - 11, by + 2);
    ctx.quadraticCurveTo(x - 17 - Math.abs(step) * 0.6, by + 22, x - 15 - facing * 2, y - 8);
    ctx.lineTo(x + 15 - facing * 2, y - 8);
    ctx.quadraticCurveTo(x + 17 + Math.abs(step) * 0.6, by + 22, x + 11, by + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Legs: trousers with cuffs, or a skirt over tights.
  if (legs.kind === 'trousers') {
    ctx.fillStyle = legs.colour;
    ctx.fillRect(x - 7, y - 18 + step, 6, 13);
    ctx.fillRect(x + 1, y - 18 - step, 6, 13);
    ctx.fillStyle = legs.cuff;
    rr(ctx, x - 8, y - 7 + step, 8, 3, 1);
    ctx.fill();
    rr(ctx, x, y - 7 - step, 8, 3, 1);
    ctx.fill();
  } else {
    ctx.fillStyle = legs.cuff;
    ctx.fillRect(x - 6, y - 12 + step, 4, 9);
    ctx.fillRect(x + 2, y - 12 - step, 4, 9);
  }

  // Shoes.
  if (shoes.kind === 'boots') {
    ctx.fillStyle = shoes.colour;
    rr(ctx, x - 9, y - 7 + step * 0.4, 8, 7, 2);
    ctx.fill();
    rr(ctx, x + 1, y - 7 - step * 0.4, 8, 7, 2);
    ctx.fill();
  } else {
    ctx.fillStyle = shoes.colour;
    rr(ctx, x - 9, y - 4, 8, 4, 2);
    ctx.fill();
    rr(ctx, x + 1, y - 4, 8, 4, 2);
    ctx.fill();
  }
  ctx.fillStyle = shoes.sole;
  ctx.fillRect(x - 9, y - 1, 8, 1.5);
  ctx.fillRect(x + 1, y - 1, 8, 1.5);

  // The skirt sits over the top of the legs.
  if (legs.kind !== 'trousers') {
    ctx.fillStyle = legs.colour;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 21);
    ctx.lineTo(x + 10, y - 21);
    ctx.lineTo(x + 13, y - 10);
    ctx.quadraticCurveTo(x, y - 8, x - 13, y - 10);
    ctx.closePath();
    ctx.fill();
    if (legs.kind === 'tartan') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(40,30,40,0.35)';
      for (const dx of [-8, -1, 6]) ctx.fillRect(x + dx, y - 22, 2, 14);
      ctx.fillRect(x - 14, y - 17, 28, 2);
      ctx.fillStyle = 'rgba(227,185,79,0.6)';
      for (const dx of [-5, 2, 9]) ctx.fillRect(x + dx, y - 22, 0.8, 14);
      ctx.fillRect(x - 14, y - 13, 28, 0.8);
      ctx.restore();
    }
  }

  // Top.
  ctx.fillStyle = top.body;
  rr(ctx, x - 12, by, 24, 28, 10);
  ctx.fill();
  const clipBody = () => { ctx.save(); rr(ctx, x - 12, by, 24, 28, 10); ctx.clip(); };
  if (top.kind === 'cardigan' || top.kind === 'flannel' || top.kind === 'blazer') {
    if (top.kind === 'flannel') {
      clipBody();
      ctx.fillStyle = 'rgba(50,20,15,0.32)';
      for (const dx of [-10, -4, 4, 10]) ctx.fillRect(x + dx - 1, by, 2.4, 28);
      for (const dy of [5, 12, 19, 26]) ctx.fillRect(x - 12, by + dy, 24, 2.4);
      ctx.restore();
    }
    ctx.fillStyle = top.tee;
    ctx.fillRect(x - 3, by + 2, 6, 25);
    if (top.kind === 'blazer') {
      ctx.fillStyle = shade(top.body, -0.18);
      ctx.beginPath();
      ctx.moveTo(x - 3.5, by + 1); ctx.lineTo(x - 8, by + 4); ctx.lineTo(x - 3.5, by + 14); ctx.closePath();
      ctx.moveTo(x + 3.5, by + 1); ctx.lineTo(x + 8, by + 4); ctx.lineTo(x + 3.5, by + 14); ctx.closePath();
      ctx.fill();
      fillCircle(ctx, x + 5.5, by + 18, 1.2, top.seam);
      fillCircle(ctx, x + 5.5, by + 23, 1.2, top.seam);
      ctx.fillStyle = top.seam;
      ctx.fillRect(x - 10, by + 9, 4, 1.2);
    } else {
      ctx.fillStyle = top.seam;
      ctx.fillRect(x - 4.5, by + 2, 1.2, 25);
      ctx.fillRect(x + 3.3, by + 2, 1.2, 25);
      // Pocket with a pen, as on the character sheet.
      if (top.kind === 'cardigan') {
        ctx.fillStyle = shade(top.body, -0.07);
        rr(ctx, x - 10.5, by + 15, 5, 5, 1.5);
        ctx.fill();
        ctx.fillStyle = '#c9564c';
        ctx.fillRect(x - 9.2, by + 13.2, 1.3, 4);
      }
    }
  } else if (top.kind === 'cape') {
    // A velvet tunic with a gold-trimmed collar, the cape clasped at the
    // throat with a gold clasp.
    ctx.fillStyle = top.tee;
    ctx.fillRect(x - 3, by + 2, 6, 25);
    ctx.fillStyle = top.seam;
    ctx.fillRect(x - 11, by + 15, 22, 1.6);
    ctx.fillStyle = shade(top.body, -0.2);
    ctx.beginPath();
    ctx.moveTo(x - 11, by + 1); ctx.lineTo(x - 2, by + 1); ctx.lineTo(x - 9, by + 9); ctx.closePath();
    ctx.moveTo(x + 11, by + 1); ctx.lineTo(x + 2, by + 1); ctx.lineTo(x + 9, by + 9); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = top.seam;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 6, by + 2); ctx.lineTo(x + 6, by + 2);
    ctx.stroke();
    fillCircle(ctx, x, by + 2.5, 2.2, top.seam);
    fillCircle(ctx, x, by + 2.5, 0.9, '#b8463f');
  } else if (top.kind === 'stripes') {
    clipBody();
    ctx.fillStyle = top.seam;
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 12, by + 4 + i * 4.4, 24, 1.9);
    ctx.restore();
    ctx.fillStyle = shade(top.body, -0.05);
    rr(ctx, x - 5, by - 0.5, 10, 3, 1.5);
    ctx.fill();
  } else if (top.kind === 'apron') {
    ctx.fillStyle = top.seam;
    ctx.fillRect(x - 6, by, 1.4, 8);
    ctx.fillRect(x + 4.6, by, 1.4, 8);
    rr(ctx, x - 7, by + 7, 14, 21, 3);
    ctx.fill();
    ctx.save();
    rr(ctx, x - 7, by + 7, 14, 21, 3);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,250,240,0.45)';
    for (let gx = 0; gx < 4; gx++) ctx.fillRect(x - 7 + gx * 4, by + 7, 2, 21);
    for (let gy = 0; gy < 6; gy++) ctx.fillRect(x - 7, by + 7 + gy * 4, 14, 2);
    ctx.restore();
    ctx.fillStyle = shade(top.seam, -0.12);
    rr(ctx, x - 4, by + 15, 8, 5, 1.5);
    ctx.fill();
  } else if (top.kind === 'holiday') {
    clipBody();
    ctx.fillStyle = top.seam;
    ctx.fillRect(x - 12, by + 9, 24, 6);
    ctx.fillStyle = top.body;
    for (let i = -12; i < 12; i += 4) {
      ctx.beginPath();
      ctx.moveTo(x + i, by + 15);
      ctx.lineTo(x + i + 2, by + 11);
      ctx.lineTo(x + i + 4, by + 15);
      ctx.fill();
    }
    ctx.fillStyle = '#5f8f68';
    for (let i = -12; i < 12; i += 4) fillCircle(ctx, x + i + 2, by + 10, 0.9, '#5f8f68');
    ctx.fillStyle = top.seam;
    ctx.fillRect(x - 12, by + 25, 24, 3);
    for (const [dx, dy] of [[-6, 4], [6, 5], [0, 20], [-7, 20], [7, 21]]) fillCircle(ctx, x + dx, by + dy, 0.9, top.seam);
    ctx.restore();
    ctx.fillStyle = shade(top.body, -0.12);
    rr(ctx, x - 5, by - 0.5, 10, 3, 1.5);
    ctx.fill();
  }
  fillCircle(ctx, x - 12, by + 24, 3, SKIN);
  fillCircle(ctx, x + 12, by + 24, 3, SKIN);

  // Head: ears, face, hair, cheeks, eyes and glasses, a smile.
  fillCircle(ctx, x - 12.5, hy + 1, 2.6, SKIN);
  fillCircle(ctx, x + 12.5, hy + 1, 2.6, SKIN);
  fillCircle(ctx, x, hy, 13, SKIN);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(x, hy - 1, 13, Math.PI * 1.03, Math.PI * 1.97);
  ctx.quadraticCurveTo(x, hy - 7, x - 12.9, hy - 3);
  ctx.fill();
  if (hairdo === 'bob') {
    rr(ctx, x - 14.5, hy - 6, 5, 15, 2.5);
    ctx.fill();
    rr(ctx, x + 9.5, hy - 6, 5, 15, 2.5);
    ctx.fill();
  }
  if (!fullHat) {
    if (hairdo === 'bun') fillCircle(ctx, x, hy - 16, 6, hair);
    if (hairdo === 'buns') { fillCircle(ctx, x - 10, hy - 12, 5, hair); fillCircle(ctx, x + 10, hy - 12, 5, hair); }
  }
  if (hairdo === 'braid') {
    const sx = x + facing * 9;
    for (let i = 0; i < 5; i++) fillCircle(ctx, sx + facing * (i < 2 ? i : 2 - (i - 2) * 0.3), hy + 6 + i * 4.2, 2.9 - i * 0.18, i % 2 ? shade(hair, -0.1) : hair);
    fillCircle(ctx, sx + facing * 1.4, hy + 27, 1.5, '#e9a0a8');
  }
  if (!fullHat) drawShortHair(ctx, hairdo, x, hy, hair, facing);
  fillCircle(ctx, x - 7.5, hy + 5.5, 2.8, 'rgba(217,120,110,0.45)');
  fillCircle(ctx, x + 7.5, hy + 5.5, 2.8, 'rgba(217,120,110,0.45)');
  drawBeard(ctx, beard, x, hy, hair);
  const gx = facing * 0.8;
  const frame = '#7a5f50';
  if (glasses === 'round') {
    fillCircle(ctx, x - 5 + gx, hy + 1, 4.2, 'rgba(255,255,255,0.35)');
    fillCircle(ctx, x + 5 + gx, hy + 1, 4.2, 'rgba(255,255,255,0.35)');
    ctx.strokeStyle = frame;
    ctx.lineWidth = 1.4;
    circle(ctx, x - 5 + gx, hy + 1, 4.2);
    ctx.stroke();
    circle(ctx, x + 5 + gx, hy + 1, 4.2);
    ctx.stroke();
  } else if (glasses === 'square') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      rr(ctx, x + s * 5 + gx - 4.4, hy - 2.6, 8.8, 7.2, 1.6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(x - 0.6 + gx, hy); ctx.lineTo(x + 0.6 + gx, hy); ctx.stroke();
  } else if (glasses === 'cat') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeStyle = '#a8473d';
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      const cx = x + s * 5 + gx;
      ctx.beginPath();
      ctx.moveTo(cx - s * 3.8, hy - 1.2);
      ctx.quadraticCurveTo(cx, hy - 3.2, cx + s * 4.8, hy - 3.6);
      ctx.quadraticCurveTo(cx + s * 4.2, hy + 4.6, cx, hy + 4.6);
      ctx.quadraticCurveTo(cx - s * 4.4, hy + 4, cx - s * 3.8, hy - 1.2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (glasses === 'sunnies') {
    ctx.fillStyle = '#3f3a40';
    for (const s of [-1, 1]) { circle(ctx, x + s * 5 + gx, hy + 1, 4.4); ctx.fill(); }
    ctx.fillRect(x - 1 + gx, hy - 0.2, 2, 1.2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (const s of [-1, 1]) fillCircle(ctx, x + s * 5 + gx - 1.4, hy - 0.6, 1.1, 'rgba(255,255,255,0.45)');
  }
  if (glasses !== 'sunnies') {
    fillCircle(ctx, x - 5 + gx * 1.5, hy + 1.3, 1.3, INK);
    fillCircle(ctx, x + 5 + gx * 1.5, hy + 1.3, 1.3, INK);
  }
  // The smile (under a moustache it sits a little lower).
  ctx.strokeStyle = beard === 'beard' ? CREAM : beard === 'moustache' ? shade(hair, -0.35) : frame;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x + gx, hy + (beard === 'moustache' || beard === 'beard' ? 7 : 6), 2.6, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  drawHat(ctx, hat, x, hy, facing, hairdo, hair);
}

// Short hairstyles on top of the head (the innkeeper's, js/hero.js): a
// tousled crop, a mop of curls, or a swept-up quiff. Drawn over the hair cap.
function drawShortHair(ctx, hairdo, x, hy, hair, facing) {
  if (hairdo === 'crop') {
    // Three soft tufts along the top, leaning the way he faces.
    for (const [dx, r] of [[-7, 5.2], [0, 5.8], [7, 5]]) fillCircle(ctx, x + dx + facing * 0.8, hy - 11.5 + Math.abs(dx) * 0.12, r, hair);
    ctx.fillStyle = shade(hair, 0.12);
    ctx.fillRect(x - 3 + facing * 2, hy - 15, 5, 1.3);
  } else if (hairdo === 'curls') {
    // A ring of curls round the crown, darker ones tucked behind.
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.08 + i * 0.14);
      fillCircle(ctx, x + Math.cos(a) * 12, hy - 2 + Math.sin(a) * 12, 4.6, i % 2 ? shade(hair, -0.08) : hair);
    }
    fillCircle(ctx, x - 4, hy - 14, 4.4, hair);
    fillCircle(ctx, x + 4, hy - 14, 4.4, shade(hair, -0.08));
  } else if (hairdo === 'swoop') {
    // Short sides and a quiff swept up at the front.
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(x - facing * 11, hy - 6);
    ctx.quadraticCurveTo(x - facing * 6, hy - 19, x + facing * 5, hy - 19);
    ctx.quadraticCurveTo(x + facing * 15, hy - 18, x + facing * 11, hy - 8);
    ctx.quadraticCurveTo(x + facing * 4, hy - 13, x - facing * 11, hy - 6);
    ctx.fill();
    ctx.fillStyle = shade(hair, 0.15);
    ctx.fillRect(x + facing * 1 - 2, hy - 17, 6, 1.2);
  }
}

// Face hair: a shadow of stubble, a short full beard or a moustache, in a
// shade of the hair colour.
function drawBeard(ctx, beard, x, hy, hair) {
  if (beard === 'stubble') {
    ctx.fillStyle = 'rgba(78,61,49,0.16)';
    ctx.beginPath();
    ctx.moveTo(x - 11, hy + 2);
    ctx.quadraticCurveTo(x - 10, hy + 13, x, hy + 13.2);
    ctx.quadraticCurveTo(x + 10, hy + 13, x + 11, hy + 2);
    ctx.quadraticCurveTo(x + 6, hy + 9, x, hy + 9);
    ctx.quadraticCurveTo(x - 6, hy + 9, x - 11, hy + 2);
    ctx.fill();
  } else if (beard === 'beard') {
    ctx.fillStyle = shade(hair, -0.1);
    ctx.beginPath();
    ctx.moveTo(x - 12.4, hy + 3);
    ctx.quadraticCurveTo(x - 11.5, hy + 15, x, hy + 15.5);
    ctx.quadraticCurveTo(x + 11.5, hy + 15, x + 12.4, hy + 3);
    ctx.quadraticCurveTo(x + 7, hy + 8, x, hy + 7.5);
    ctx.quadraticCurveTo(x - 7, hy + 8, x - 12.4, hy + 3);
    ctx.fill();
  }
  if (beard === 'moustache' || beard === 'beard') {
    ctx.fillStyle = shade(hair, -0.18);
    ctx.beginPath();
    ctx.moveTo(x, hy + 5);
    ctx.quadraticCurveTo(x - 4, hy + 3.6, x - 6.2, hy + 6.6);
    ctx.quadraticCurveTo(x - 3, hy + 6.4, x, hy + 6.6);
    ctx.quadraticCurveTo(x + 3, hy + 6.4, x + 6.2, hy + 6.6);
    ctx.quadraticCurveTo(x + 4, hy + 3.6, x, hy + 5);
    ctx.fill();
  }
}

function drawHat(ctx, hat, x, hy, facing, hairdo, hair) {
  const c = hat.colour;
  if (hat.id === 'flower') {
    const fx = x + 9, fy = hy - 9;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      fillCircle(ctx, fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, 2.3, c);
    }
    fillCircle(ctx, fx, fy, 1.6, '#f3d27a');
  } else if (hat.id === 'bow') {
    // On the bun's front, or at the side of the head for other styles.
    const bx = hairdo === 'bun' ? x : x + 8, byy = hairdo === 'bun' ? hy - 12 : hy - 10;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(bx, byy); ctx.quadraticCurveTo(bx - 6, byy - 7, bx - 9, byy - 4); ctx.lineTo(bx - 9, byy + 4); ctx.quadraticCurveTo(bx - 6, byy + 6, bx, byy); ctx.closePath();
    ctx.moveTo(bx, byy); ctx.quadraticCurveTo(bx + 6, byy - 7, bx + 9, byy - 4); ctx.lineTo(bx + 9, byy + 4); ctx.quadraticCurveTo(bx + 6, byy + 6, bx, byy); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(bx - 7, byy - 2.5, 4, 1.2);
    ctx.fillRect(bx + 3, byy - 2.5, 4, 1.2);
    fillCircle(ctx, bx, byy, 2.4, shade(c, -0.18));
  } else if (hat.id === 'beret') {
    ellipse(ctx, x + facing * 2, hy - 11, 15, 6.5, -facing * 0.18, c);
    ellipse(ctx, x + facing * 1, hy - 10, 13, 3.5, -facing * 0.18, shade(c, -0.12));
    fillCircle(ctx, x + facing * 3, hy - 18, 1.8, shade(c, -0.12));
  } else if (hat.id === 'beanie') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, hy - 3, 13.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(c, -0.12);
    rr(ctx, x - 14.5, hy - 6, 29, 6, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = -12; i <= 12; i += 3) ctx.fillRect(x + i, hy - 6, 1, 6);
    fillCircle(ctx, x, hy - 18, 4.6, '#f6efe0');
  } else if (hat.id === 'santa') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 12.5, hy - 5);
    ctx.quadraticCurveTo(x - 6, hy - 22, x + facing * 6, hy - 22);
    ctx.quadraticCurveTo(x + facing * 16, hy - 21, x + facing * 18, hy - 12);
    ctx.lineTo(x + facing * 12.5, hy - 5);
    ctx.closePath();
    if (facing < 0) {
      ctx.beginPath();
      ctx.moveTo(x + 12.5, hy - 5);
      ctx.quadraticCurveTo(x + 6, hy - 22, x - 6, hy - 22);
      ctx.quadraticCurveTo(x - 16, hy - 21, x - 18, hy - 12);
      ctx.lineTo(x - 12.5, hy - 5);
      ctx.closePath();
    }
    ctx.fill();
    ctx.fillStyle = '#fbf7ef';
    rr(ctx, x - 14.5, hy - 8, 29, 6.5, 3.2);
    ctx.fill();
    fillCircle(ctx, x + facing * 18, hy - 11, 3.8, '#fbf7ef');
  } else if (hat.id === 'sunhat') {
    ellipse(ctx, x, hy - 7, 23, 4.8, 0, c);
    ctx.fillStyle = c;
    rr(ctx, x - 10, hy - 18, 20, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#cf8466';
    ctx.fillRect(x - 10, hy - 10, 20, 3);
    ctx.fillStyle = 'rgba(120,80,30,0.18)';
    for (let i = -18; i <= 18; i += 4) ctx.fillRect(x + i, hy - 9, 1, 3);
  } else if (hat.id === 'visor') {
    // The Sandpiper's lifeguard sun visor: a band and a long peak, with the
    // bun showing over it.
    ctx.fillStyle = c;
    rr(ctx, x - 13.5, hy - 10, 27, 5, 2.5);
    ctx.fill();
    ellipse(ctx, x + facing * 9, hy - 6.5, 11, 3.2, facing * 0.12, shade(c, -0.1));
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(x - 13.5, hy - 8.5, 27, 1);
  } else if (hat.id === 'cowboy') {
    // The Red Mesa's cowboy hat: a dented crown, a turned-up brim and a
    // turquoise band.
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 24, hy - 11);
    ctx.quadraticCurveTo(x - 20, hy - 5, x, hy - 5);
    ctx.quadraticCurveTo(x + 20, hy - 5, x + 24, hy - 11);
    ctx.quadraticCurveTo(x + 18, hy - 7, x, hy - 8);
    ctx.quadraticCurveTo(x - 18, hy - 7, x - 24, hy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 11, hy - 8);
    ctx.quadraticCurveTo(x - 12, hy - 22, x - 5, hy - 21);
    ctx.quadraticCurveTo(x, hy - 18, x + 5, hy - 21);
    ctx.quadraticCurveTo(x + 12, hy - 22, x + 11, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f9a9a';
    ctx.fillRect(x - 11, hy - 12, 22, 3);
    fillCircle(ctx, x + facing * 7, hy - 10.5, 1.4, '#e3b94f');
  } else if (hat.id === 'conductor') {
    // The Turntable's conductor's cap: a flat-topped navy crown, a black
    // peak, a gold band and a little badge.
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 13, hy - 6);
    ctx.lineTo(x - 14, hy - 17);
    ctx.quadraticCurveTo(x, hy - 21, x + 14, hy - 17);
    ctx.lineTo(x + 13, hy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d6a441';
    ctx.fillRect(x - 13, hy - 9.5, 26, 2.2);
    ellipse(ctx, x + facing * 7, hy - 5.5, 10, 2.8, facing * 0.1, '#1f1a17');
    fillCircle(ctx, x + facing * 2, hy - 13.5, 2.2, '#d6a441');
  } else if (hat.id === 'topper') {
    // A top hat with a gold band.
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 10, hy - 8);
    ctx.lineTo(x - 11.5, hy - 27);
    ctx.quadraticCurveTo(x, hy - 30, x + 11.5, hy - 27);
    ctx.lineTo(x + 10, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e3b94f';
    ctx.fillRect(x - 10.3, hy - 13, 20.6, 3.4);
    ellipse(ctx, x, hy - 8, 18, 3.4, 0, shade(c, -0.15));
  } else if (hat.id === 'crown') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 10, hy - 9);
    ctx.lineTo(x - 11, hy - 19);
    ctx.lineTo(x - 5, hy - 13);
    ctx.lineTo(x, hy - 21);
    ctx.lineTo(x + 5, hy - 13);
    ctx.lineTo(x + 11, hy - 19);
    ctx.lineTo(x + 10, hy - 9);
    ctx.closePath();
    ctx.fill();
    fillCircle(ctx, x, hy - 12, 1.6, '#c2453d');
    fillCircle(ctx, x - 6, hy - 11.5, 1.2, '#7890ad');
    fillCircle(ctx, x + 6, hy - 11.5, 1.2, '#7fa287');
  }
}

// The service cart's body in its colour (wicker gets a weave).
export function drawCartBody(ctx, cart, x, y, w, h) {
  ctx.fillStyle = cart.colour;
  rr(ctx, x, y, w, h, 2);
  ctx.fill();
  if (cart.kind === 'wicker') {
    ctx.fillStyle = 'rgba(90,60,30,0.3)';
    for (let i = 2; i < w; i += 4) ctx.fillRect(x + i, y, 1, h);
  } else if (cart.kind === 'shiny') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x + 2, y + 1, w - 4, 1);
  }
}

// A top-to-bottom fade for anything painted every frame: kept as a thin
// picture and stretched over the box, which costs several times less than a
// fresh gradient. Unsmoothed on purpose: smoothing a big stretch is slow, and
// 256 rows are finer than the eye can see. stops: [[at, colour], ...], one
// constant list per fade (the list itself is the key).
const fades = new Map();
export function drawFade(ctx, stops, x, y, w, h) {
  let c = fades.get(stops);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d');
    const fade = g.createLinearGradient(0, 0, 0, c.height);
    for (const [at, colour] of stops) fade.addColorStop(at, colour);
    g.fillStyle = fade;
    g.fillRect(0, 0, c.width, c.height);
    fades.set(stops, c);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x, y, w, h);
  ctx.imageSmoothingEnabled = true;
}
