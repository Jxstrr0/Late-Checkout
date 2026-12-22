// Trophy rosettes for the trophy shelf, the results card and the little
// "Trophy earned" note: a scalloped rosette in the trophy's colour with two
// ribbon tails and a small drawing in the middle. Unearned trophies are a
// soft shadow of the same shape; a secret one shows a question mark.
// Drawn on a canvas in a 100 x 100 box, in the game's gouache palette.

const COLOURS = { plum: '#8d6a9f', terracotta: '#cf8466', sage: '#7fa287', blue: '#7890ad', gold: '#d6a441' };
const INK = '#4e3d31';
const CREAM = '#f6efe0';

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

// state: 'earned' | 'locked' | 'secret'
export function drawTrophy(canvas, trophy, state = 'earned') {
  const ctx = canvas.getContext('2d');
  const k = canvas.width / 100;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const on = state === 'earned';
  const base = on ? COLOURS[trophy.colour] || COLOURS.gold : '#e2d5c1';
  const tails = on ? shade(base, -0.18) : '#d8cab4';
  const inner = on ? CREAM : '#ece2d1';
  const ink = on ? shade(base, -0.42) : '#c7b69d';

  // Ribbon tails, notched at the ends.
  ctx.fillStyle = tails;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(50 + dir * 4, 58);
    ctx.lineTo(50 + dir * 18, 60);
    ctx.lineTo(50 + dir * 24, 95);
    ctx.lineTo(50 + dir * 16, 89);
    ctx.lineTo(50 + dir * 9, 96);
    ctx.closePath();
    ctx.fill();
  }
  // Scalloped rosette: a ring of bumps round a disc.
  if (on) {
    ctx.fillStyle = 'rgba(60,40,28,0.16)';
    scallop(ctx, 50, 45, 37);
    ctx.fill();
  }
  ctx.fillStyle = base;
  scallop(ctx, 50, 42, 37);
  ctx.fill();
  ctx.fillStyle = on ? shade(base, 0.22) : '#eadfcd';
  circle(ctx, 50, 42, 29);
  ctx.fill();
  ctx.fillStyle = inner;
  circle(ctx, 50, 42, 24);
  ctx.fill();
  // A small shine, top left.
  if (on) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(39, 27, 7, 3.5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(50, 42);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (state === 'secret') {
    ctx.font = '800 30px Jost, "Century Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 11);
  } else (GLYPHS[trophy.icon] || GLYPHS.star)(ctx, inner);
  ctx.restore();
}

function scallop(ctx, cx, cy, r) {
  const n = 14;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = ((i + 0.5) / n) * Math.PI * 2;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    else ctx.quadraticCurveTo(cx + Math.cos(b - Math.PI / n) * (r + 3), cy + Math.sin(b - Math.PI / n) * (r + 3), cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
  }
  ctx.closePath();
}
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}
function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.6, y - s * 0.9, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.3, y, x, y + s * 0.9);
  ctx.fill();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}
function key(ctx, x, y, s = 1) {
  ctx.lineWidth = 3.2 * s;
  circle(ctx, x - 7 * s, y, 5 * s);
  ctx.stroke();
  ctx.fillRect(x - 2 * s, y - 1.6 * s, 15 * s, 3.2 * s);
  ctx.fillRect(x + 8 * s, y, 3 * s, 5 * s);
  ctx.fillRect(x + 3 * s, y, 3 * s, 4 * s);
}
function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

// Each drawing fits in about 32 x 32 round the centre. bg is the disc colour
// (for cut-outs).
const GLYPHS = {
  moon: (c, bg) => {
    circle(c, 0, 0, 13);
    c.fill();
    c.fillStyle = bg;
    circle(c, 7, -5, 11);
    c.fill();
    c.fillStyle = c.strokeStyle;
    star(c, 9, 6, 3.5);
  },
  door: (c, bg) => {
    rr(c, -9, -15, 18, 30, 4);
    c.fill();
    c.fillStyle = bg;
    circle(c, 4.5, 1, 2);
    c.fill();
    rr(c, -5, -11, 10, 8, 2);
    c.fill();
  },
  heart: (c) => heart(c, 0, -2, 14),
  hearts: (c) => {
    heart(c, -6, -4, 9);
    heart(c, 7, 2, 9);
  },
  chain: (c) => {
    c.lineWidth = 3.4;
    for (const x of [-10, 0, 10]) {
      c.beginPath();
      c.ellipse(x, 0, 6.5, 4.5, 0, 0, Math.PI * 2);
      c.stroke();
    }
  },
  match: (c, bg) => {
    rr(c, -15, -13, 13, 26, 3);
    c.fill();
    c.font = '800 15px Jost, "Century Gothic", sans-serif';
    c.textAlign = 'center';
    c.fillText('×4', 8, 6);
    c.fillStyle = bg;
    circle(c, -5.5, 1, 1.6);
    c.fill();
  },
  bolt: (c) => poly(c, [[3, -16], [-9, 2], [-1, 2], [-4, 16], [9, -3], [1, -3]]),
  key: (c) => key(c, 0, 0, 1.1),
  keys: (c) => {
    key(c, 0, -6, 0.85);
    key(c, 0, 7, 0.85);
  },
  motel: (c, bg) => {
    poly(c, [[-16, -2], [0, -12], [16, -2]]);
    c.fillRect(-13, -2, 26, 15);
    c.fillStyle = bg;
    c.fillRect(-9, 3, 5, 10);
    c.fillRect(-1, 3, 4, 4);
    c.fillRect(6, 3, 4, 4);
    c.fillStyle = c.strokeStyle;
    star(c, 11, -14, 4);
  },
  tower: (c, bg) => {
    c.fillRect(-9, -15, 18, 30);
    c.fillStyle = bg;
    for (let y = -11; y < 10; y += 6) for (const x of [-5, 1]) c.fillRect(x, y, 4, 3.5);
  },
  lodge: (c, bg) => {
    poly(c, [[-14, 6], [0, -14], [14, 6]]);
    c.fillStyle = bg;
    poly(c, [[-4, 6], [0, -2], [4, 6]]);
    c.fillStyle = c.strokeStyle;
    c.lineWidth = 2.4;
    for (const [y, w] of [[11, 14], [15, 9]]) {
      c.beginPath();
      c.moveTo(-w, y);
      c.quadraticCurveTo(-w / 2, y - 2, 0, y);
      c.quadraticCurveTo(w / 2, y + 2, w, y);
      c.stroke();
    }
  },
  peak: (c, bg) => {
    poly(c, [[-16, 12], [-4, -12], [8, 12]]);
    poly(c, [[0, 12], [8, -2], [16, 12]]);
    c.fillStyle = bg;
    poly(c, [[-8.5, -3], [-4, -12], [0.5, -3], [-2, -5], [-4, -2], [-6, -5]]);
  },
  dome: (c, bg) => {
    c.beginPath();
    c.arc(0, -4, 9, Math.PI, 0);
    c.fill();
    c.fillRect(-1.2, -17, 2.4, 5);
    c.fillRect(-15, -4, 30, 3);
    c.fillRect(-15, 11, 30, 4);
    for (const x of [-12, -6, 0, 6, 12]) c.fillRect(x - 1.6, -1, 3.2, 12);
    c.fillStyle = bg;
    c.fillRect(-15, -1, 30, 0.01);
  },
  // The Sandpiper's lighthouse: a striped tower, its lamp room and a beam.
  lighthouse: (c, bg) => {
    poly(c, [[-6, 15], [-4, -8], [4, -8], [6, 15]]);
    c.fillRect(-7, -10, 14, 2.6);
    c.fillRect(-3.5, -16, 7, 6);
    poly(c, [[-4.5, -16], [0, -20], [4.5, -16]]);
    c.fillStyle = bg;
    poly(c, [[-5.2, 4], [-4.8, -1], [4.8, -1], [5.2, 4]]);
    c.fillRect(-2, -15, 4, 4);
    c.fillStyle = c.strokeStyle;
    poly(c, [[4, -14], [16, -18], [16, -10]]);
    poly(c, [[-4, -14], [-16, -18], [-16, -10]]);
  },
  // The Red Mesa: a flat-topped mesa under a big star.
  mesa: (c, bg) => {
    poly(c, [[-17, 13], [-11, -3], [-11, -6], [7, -6], [7, -3], [13, 13]]);
    c.fillStyle = bg;
    c.fillRect(-9, 1, 14, 1.6);
    c.fillRect(-12, 7, 22, 1.6);
    c.fillStyle = c.strokeStyle;
    star(c, 11, -14, 5);
  },
  // Ravenmoor: a keep with battlements and a tall turret, its window lit.
  castle: (c, bg) => {
    c.fillRect(-14, -4, 18, 18);
    for (const x of [-14, -8, -2]) c.fillRect(x, -8, 4, 4);
    c.fillRect(5, -10, 10, 24);
    poly(c, [[4, -10], [10, -19], [16, -10]]);
    c.fillStyle = bg;
    c.beginPath();
    c.arc(-5, 14, 4, Math.PI, 0);
    c.fill();
    c.fillRect(-9, 14, 8, 0.01);
    c.fillRect(8.6, -4, 2.8, 4.5);
  },
  // Cedar Hollow: a cedar forking into two leafy crowns, a rope bridge
  // slung between them.
  forked: (c, bg) => {
    poly(c, [[-4, 15], [-3, 4], [-11, -3], [-8, -6], [0, 1], [8, -6], [11, -3], [3, 4], [4, 15]]);
    for (const [x, y, r] of [[-11, -9, 6], [-15, -4, 4.5], [-7, -13, 4.5], [11, -9, 6], [15, -4, 4.5], [7, -13, 4.5]]) {
      circle(c, x, y, r);
      c.fill();
    }
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(-7, -4);
    c.quadraticCurveTo(0, 0, 7, -4);
    c.lineTo(7, -2.6);
    c.quadraticCurveTo(0, 1.4, -7, -2.6);
    c.closePath();
    c.fill();
  },
  // The Snowglass: a snowflake.
  snowflake: (c) => {
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI + Math.PI / 2;
      c.moveTo(-Math.cos(a) * 15, -Math.sin(a) * 15);
      c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 9, y = Math.sin(a) * 9;
      for (const d of [-0.7, 0.7]) {
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a + d) * 5, y + Math.sin(a + d) * 5);
      }
    }
    c.stroke();
  },
  // Chapter 2: the Innkeepers' Cup, a rival ribbon, and a row of three.
  cup: (c, bg) => {
    c.beginPath();
    c.moveTo(-11, -14);
    c.lineTo(11, -14);
    c.quadraticCurveTo(11, 3, 0, 4);
    c.quadraticCurveTo(-11, 3, -11, -14);
    c.fill();
    c.fillRect(-2, 3, 4, 7);
    rr(c, -8, 9, 16, 5, 1.5);
    c.fill();
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(-11, -8, 4.5, Math.PI * 0.5, Math.PI * 1.5);
    c.moveTo(11, -12.5);
    c.arc(11, -8, 4.5, -Math.PI * 0.5, Math.PI * 0.5);
    c.stroke();
    c.fillStyle = bg;
    star(c, 0, -6, 4.5);
  },
  ribbon: (c, bg) => {
    poly(c, [[-7, 0], [-12, 16], [-6, 12], [-2, 16], [0, 2]]);
    poly(c, [[7, 0], [12, 16], [6, 12], [2, 16], [0, 2]]);
    circle(c, 0, -5, 11);
    c.fill();
    c.fillStyle = bg;
    circle(c, 0, -5, 6);
    c.fill();
  },
  ribbons: (c, bg) => {
    for (const x of [-10, 0, 10]) {
      const y = x ? 0 : -3;
      poly(c, [[x - 3, y + 2], [x - 5, y + 14], [x, y + 11], [x + 5, y + 14], [x + 3, y + 2]]);
      circle(c, x, y - 4, 5.5);
      c.fill();
    }
    c.fillStyle = bg;
    for (const x of [-10, 0, 10]) {
      circle(c, x, (x ? 0 : -3) - 4, 2.4);
      c.fill();
    }
  },
  crown: (c) => poly(c, [[-14, 9], [-14, -8], [-7, -1], [0, -12], [7, -1], [14, -8], [14, 9]]),
  book: (c, bg) => {
    poly(c, [[-15, -10], [-1, -7], [-1, 13], [-15, 10]]);
    poly(c, [[15, -10], [1, -7], [1, 13], [15, 10]]);
    c.strokeStyle = bg;
    c.lineWidth = 1.4;
    for (const y of [-3, 1, 5]) {
      c.beginPath();
      c.moveTo(-12, y - 2);
      c.lineTo(-4, y);
      c.moveTo(12, y - 2);
      c.lineTo(4, y);
      c.stroke();
    }
  },
  bell: (c) => {
    c.beginPath();
    c.arc(0, 6, 12, Math.PI, 0);
    c.fill();
    c.fillRect(-15, 6, 30, 4);
    c.fillRect(-1.5, -10, 3, 5);
    circle(c, 0, -10, 3);
    c.fill();
  },
  quill: (c, bg) => {
    c.save();
    c.rotate(0.6);
    c.beginPath();
    c.ellipse(0, -3, 6.5, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = bg;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(0, 10);
    c.stroke();
    c.restore();
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(6, 9);
    c.lineTo(10, 15);
    c.stroke();
    star(c, -10, 10, 4);
  },
  star: (c) => star(c, 0, 1, 16),
  stars: (c) => {
    star(c, -3, 3, 13);
    star(c, 11, -9, 5.5);
    star(c, 12, 9, 4);
  },
  calendar: (c, bg) => {
    rr(c, -14, -11, 28, 25, 4);
    c.fill();
    c.fillStyle = bg;
    c.fillRect(-11, -3, 22, 14);
    c.fillStyle = c.strokeStyle;
    c.fillRect(-8, -15, 3, 7);
    c.fillRect(5, -15, 3, 7);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-5, 4);
    c.lineTo(-1, 8);
    c.lineTo(6, 0);
    c.stroke();
  },
  owl: (c, bg) => {
    c.beginPath();
    c.ellipse(0, 3, 12, 13, 0, 0, Math.PI * 2);
    c.fill();
    poly(c, [[-11, -6], [-10, -15], [-4, -9]]);
    poly(c, [[11, -6], [10, -15], [4, -9]]);
    c.fillStyle = bg;
    circle(c, -5, -2, 4.5);
    c.fill();
    circle(c, 5, -2, 4.5);
    c.fill();
    c.fillStyle = c.strokeStyle;
    circle(c, -5, -2, 2);
    c.fill();
    circle(c, 5, -2, 2);
    c.fill();
  },
  coin: (c, bg) => {
    circle(c, 0, 0, 14);
    c.fill();
    c.fillStyle = bg;
    c.font = '800 19px Jost, "Century Gothic", sans-serif';
    c.textAlign = 'center';
    c.fillText('$', 0, 7);
  },
  lamp: (c) => {
    poly(c, [[-11, -2], [-6, -15], [6, -15], [11, -2]]);
    c.fillRect(-1.5, -2, 3, 13);
    rr(c, -8, 10, 16, 4, 2);
    c.fill();
  },
  house: (c, bg) => {
    poly(c, [[-15, -1], [0, -14], [15, -1]]);
    c.fillRect(-11, -1, 22, 15);
    c.fillStyle = bg;
    heart(c, 0, 5, 6);
  },
  frame: (c, bg) => {
    // A picture frame with a star in it: the guests of honour's keepsakes.
    rr(c, -14, -13, 28, 26, 3);
    c.fill();
    c.fillStyle = bg;
    c.fillRect(-9, -8, 18, 16);
    c.fillStyle = c.strokeStyle;
    star(c, 0, 0.5, 7);
  },
  doors: (c, bg) => {
    // Five doors in a row, one a hotel, rising like the campaign: endless in
    // every hotel.
    for (let i = 0; i < 5; i++) {
      const h = 14 + i * 2.5, x = -15.5 + i * 6.5;
      rr(c, x, 13 - h, 5, h, 1.5);
      c.fill();
    }
    c.fillStyle = bg;
    for (let i = 0; i < 5; i++) {
      circle(c, -12 + i * 6.5, 6, 0.9);
      c.fill();
    }
  },
  hourglass: (c, bg) => {
    // An hourglass, sand still running: five minutes in Peak week.
    c.fillRect(-11, -16, 22, 3.5);
    c.fillRect(-11, 12.5, 22, 3.5);
    poly(c, [[-9, -12.5], [9, -12.5], [9, -10], [1.8, 0], [9, 10], [9, 12.5], [-9, 12.5], [-9, 10], [-1.8, 0], [-9, -10]]);
    c.fillStyle = bg;
    poly(c, [[-5.5, -10], [5.5, -10], [0.8, -2], [-0.8, -2]]);
    poly(c, [[-0.6, 1], [0.6, 1], [0.6, 6], [5.5, 10.5], [-5.5, 10.5], [-0.6, 6]]);
  },
  hanger: (c) => {
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(0, -10, 4, Math.PI, Math.PI * 2.3);
    c.lineTo(0, -4);
    c.lineTo(-15, 8);
    c.lineTo(15, 8);
    c.closePath();
    c.stroke();
  },
  snow: (c) => {
    c.lineWidth = 2.6;
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -15);
      c.moveTo(0, -9);
      c.lineTo(-4, -13);
      c.moveTo(0, -9);
      c.lineTo(4, -13);
      c.stroke();
      c.restore();
    }
  },
  rose: (c, bg) => {
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(2, 8, -1, 16);
    c.stroke();
    c.beginPath();
    c.ellipse(5, 9, 5, 2.4, -0.5, 0, Math.PI * 2);
    c.fill();
    circle(c, 0, -5, 9);
    c.fill();
    c.strokeStyle = bg;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, -5, 4.5, 0.3, Math.PI * 1.7);
    c.stroke();
  },
};
export const GLYPH_NAMES = Object.keys(GLYPHS);
