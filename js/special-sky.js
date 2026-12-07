// Special shifts in the sky: each hand-placed special shift (config.js
// SPECIALS) shows a small sign of itself above and beside the hotel, so a
// Fireworks night looks like one. Drawn each frame by render.js: back() in
// the sky behind the building, front() over it, only where the sky shows
// (open(x, y), the season's own test). t is seconds, 0 with motion off,
// which gives a still picture of the same thing. Scenery only: no rules.
//
// The sky shows above the roof (y about 50 to 110, under the top bar) and
// in the narrow strips down each side of the building.

const TAU = Math.PI * 2;
const W = 390;
// A steady pseudo-random number in [0, 1) for item i of a kind.
const rnd = (i, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function disc(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function tri(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}
// A string of little pennants from (x0, y0) to (x1, y1), sagging in the
// middle; colour(i) for each flag (or draw(i, x, y) for your own flag).
function bunting(ctx, x0, y0, x1, y1, sag, n, colour, t = 0, draw = null) {
  const at = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
  ctx.strokeStyle = 'rgba(78,61,49,0.55)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const [x, y] = at(i / 24);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const [x, y] = at((i + 0.5) / n);
    const sway = Math.sin(t * 2.4 + i) * 1.2;
    if (draw) draw(i, x, y, sway);
    else tri(ctx, [[x - 4, y], [x + 4, y], [x + sway, y + 9]], colour(i));
  }
}
const BACK = {
  // A little plane towing a striped banner across the sky.
  convention(ctx, t) {
    const u = ((t / 26) % 1 + 1) % 1;
    const x = -90 + (W + 180) * (t ? u : 0.62), y = 66 + Math.sin(t * 0.8) * 2;
    ctx.strokeStyle = 'rgba(78,61,49,0.5)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x - 22, y);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const bx = x - 70 + i * 8, wave = Math.sin(t * 5 + i) * 1.2;
      ctx.fillStyle = i % 2 ? '#f6efe0' : '#7890ad';
      ctx.fillRect(bx, y - 5 + wave, 8, 10);
    }
    ctx.fillStyle = '#c96f5a';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 3.6, 0, 0, TAU);
    ctx.fill();
    tri(ctx, [[x - 10, y - 1], [x - 14, y - 7], [x - 6, y - 1]], '#c96f5a');
    ctx.fillStyle = '#a95a48';
    ctx.fillRect(x - 3, y - 1, 6, 7);
    disc(ctx, x + 5, y - 1.2, 1.6, '#e6eef0');
  },
  // Two kites with ribbon tails for the long weekend.
  longWeekend(ctx, t) {
    for (const [i, kx, ky, c] of [[0, 40, 60, '#df7a64'], [1, 350, 58, '#7fa287']]) {
      const x = kx + Math.sin(t * 0.9 + i * 2) * 5, y = ky + Math.cos(t * 1.1 + i) * 3;
      ctx.strokeStyle = 'rgba(78,61,49,0.4)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y + 9);
      ctx.quadraticCurveTo(x + (i ? 10 : -10), y + 60, i ? W : 0, 240);
      ctx.stroke();
      tri(ctx, [[x, y - 11], [x + 9, y], [x, y + 11], [x - 9, y]], c);
      tri(ctx, [[x, y - 11], [x + 9, y], [x - 9, y]], 'rgba(255,255,255,0.25)');
      for (let k = 0; k < 4; k++) {
        const tx = x + Math.sin(t * 3 + k + i) * 3, ty = y + 12 + k * 5;
        tri(ctx, [[tx - 2, ty], [tx + 2, ty], [tx, ty + 3]], k % 2 ? '#f6efe0' : '#e3b94f');
      }
    }
  },
  // A grey snowy sky (the snow itself falls in front()).
  blizzard(ctx) {
    ctx.fillStyle = 'rgba(176,186,196,0.55)';
    ctx.fillRect(0, 0, W, 844);
  },
  // A tower crane behind the hotel, its hook swinging: the lift is being fixed.
  elevatorRepairs(ctx, t) {
    const mx = 362, top = 58, yellow = '#e3b94f', dark = '#b38a2c';
    ctx.fillStyle = yellow;
    ctx.fillRect(mx - 3, top, 6, 120);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let y = top; y < top + 120; y += 7) {
      ctx.moveTo(mx - 3, y);
      ctx.lineTo(mx + 3, y + 7);
    }
    ctx.stroke();
    ctx.fillStyle = yellow;
    ctx.fillRect(250, top, mx - 250 + 22, 4);
    ctx.fillStyle = '#7a7480';
    ctx.fillRect(mx + 8, top + 4, 12, 7);
    ctx.fillStyle = dark;
    ctx.fillRect(mx - 6, top - 6, 12, 6);
    const hx = 286 + Math.sin(t * 0.7) * 3, hy = top + 30;
    ctx.strokeStyle = 'rgba(60,50,40,0.7)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(286, top + 4);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = '#4e3d31';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx, hy + 3, 2.6, Math.PI * 1.1, Math.PI * 2.4);
    ctx.stroke();
    // A warning beacon on top, blinking.
    if (!t || Math.floor(t * 1.5) % 2 === 0) disc(ctx, mx, top - 8, 3, '#f08a3c');
    disc(ctx, mx, top - 8, 1.4, '#ffd08a');
  },
  // Storm clouds over the hotel, and now and then a flash of lightning.
  powerFlicker(ctx, t) {
    ctx.fillStyle = 'rgba(120,124,140,0.35)';
    ctx.fillRect(0, 0, W, 844);
    const flash = t && (t % 7) < 0.12;
    if (flash) {
      ctx.fillStyle = 'rgba(255,255,240,0.45)';
      ctx.fillRect(0, 0, W, 844);
    }
    for (let i = 0; i < 7; i++) {
      const x = ((i * 64 + t * 4) % (W + 80)) - 40, y = 60 + rnd(i) * 22;
      for (const [dx, dy, r] of [[0, 0, 14], [14, -5, 12], [27, 1, 13], [10, 6, 12]]) disc(ctx, x + dx, y + dy, r, flash ? '#c9c7d2' : '#8d8a9a');
    }
    if (flash || !t) {
      const x = 90 + (t ? (Math.floor(t / 7) * 97) % 210 : 120);
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 70);
      ctx.lineTo(x - 6, 86);
      ctx.lineTo(x + 2, 86);
      ctx.lineTo(x - 5, 104);
      ctx.stroke();
    }
  },
  // A washing line across the sky, full of sheets and towels.
  laundryBacklog(ctx, t) {
    const colours = ['#f6efe0', '#c7d8e6', '#f6efe0', '#e9c6c0', '#f6efe0', '#cfe0c8', '#f6efe0', '#e8d9b5'];
    bunting(ctx, -4, 58, W + 4, 54, 8, 11, null, t, (i, x, y, sway) => {
      const w = i % 3 === 1 ? 10 : 14, h = i % 3 === 1 ? 9 : 13;
      ctx.fillStyle = colours[i % colours.length];
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x + w / 2 + sway, y + h);
      ctx.quadraticCurveTo(x + sway, y + h + 1.5, x - w / 2 + sway, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b98a56';
      ctx.fillRect(x - w / 2 + 1, y - 1.5, 1.4, 3);
      ctx.fillRect(x + w / 2 - 2.4, y - 1.5, 1.4, 3);
    });
  },
  // Press cameras flashing round the hotel: the critic is in town.
  criticInTown(ctx, t) {
    for (let i = 0; i < 6; i++) {
      const cyc = t ? (t * 0.8 + rnd(i, 1) * 3.5) % 3.5 : (i === 0 ? 0.05 : 1);
      if (cyc > 0.25) continue;
      const side = i % 2, x = side ? 374 + rnd(i, 2) * 14 : 2 + rnd(i, 2) * 12, y = i < 2 ? 70 + rnd(i, 3) * 30 : 140 + rnd(i, 3) * 500;
      const k = 1 - cyc * 4;
      disc(ctx, x, y, 9 * k + 2, `rgba(255,252,230,${0.5 * k})`);
      disc(ctx, x, y, 2.4, '#fffdf2');
      ctx.strokeStyle = `rgba(255,252,230,${0.8 * k})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let a = 0; a < 4; a++) {
        const ang = a * Math.PI / 2 + Math.PI / 4;
        ctx.moveTo(x + Math.cos(ang) * 4, y + Math.sin(ang) * 4);
        ctx.lineTo(x + Math.cos(ang) * (8 + 6 * k), y + Math.sin(ang) * (8 + 6 * k));
      }
      ctx.stroke();
    }
  },
  // A flock of birds heading for the hotel: every room will be taken.
  fullHouse(ctx, t) {
    const u = t ? ((t / 18) % 1) : 0.4;
    for (let i = 0; i < 9; i++) {
      const x = -40 + (W + 80) * u + (i % 3) * 12 - Math.floor(i / 3) * 9 + (i % 2) * 4, y = 64 + Math.floor(i / 3) * 8 + (i % 3) * 3;
      const flap = Math.sin(t * 9 + i) * 2;
      ctx.strokeStyle = '#5b4a3b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - flap);
      ctx.quadraticCurveTo(x - 2, y - 2, x, y);
      ctx.quadraticCurveTo(x + 2, y - 2, x + 4, y - flap);
      ctx.stroke();
    }
  },
  // A blazing sun and heat haze over a hot sky.
  heatWave(ctx, t) {
    ctx.fillStyle = 'rgba(247,176,110,0.32)';
    ctx.fillRect(0, 0, W, 844);
    disc(ctx, 326, 86, 40, 'rgba(255,214,120,0.35)');
    disc(ctx, 326, 86, 28, '#f7cf6a');
    ctx.strokeStyle = 'rgba(255,240,210,0.55)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const x = 12 + i * 50 + rnd(i) * 20, y0 = 108 - ((t * 10 + i * 9) % 46);
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const y = y0 - k * 1.6;
        const xx = x + Math.sin(k * 0.9 + t * 3 + i) * 2;
        if (k) ctx.lineTo(xx, y);
        else ctx.moveTo(xx, y);
      }
      ctx.stroke();
    }
  },
  // Fireworks bursting over the roof.
  fireworks(ctx, t) {
    const colours = ['#e3b94f', '#df7a64', '#8fb5d6', '#e9a0a8', '#a8d5b0'];
    for (let i = 0; i < 4; i++) {
      const period = 2.6 + i * 0.4, ph = t ? ((t + i * 0.9) % period) / period : [0.35, 0.55, 0, 0.7][i];
      if (ph > 0.75) continue;
      const n = Math.floor(t / period + i * 0.9 / period);
      const x = 40 + ((n * 97 + i * 83) % 310), y = 62 + ((n * 31 + i * 17) % 34);
      const c = colours[(n + i) % colours.length];
      if (ph < 0.2) {
        // The rocket climbing.
        const k = ph / 0.2;
        disc(ctx, x, 120 - (120 - y) * k, 1.4, c);
        continue;
      }
      const k = (ph - 0.2) / 0.55, r = 5 + k * 22;
      ctx.globalAlpha = 1 - k * 0.9;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * TAU;
        disc(ctx, x + Math.cos(ang) * r, y + Math.sin(ang) * r + k * k * 4, 1.9, c);
      }
      disc(ctx, x, y, 2.2 * (1 - k), '#fff6d8');
      ctx.globalAlpha = 1;
    }
  },
  // Chequered rally pennants strung across the sky.
  carRally(ctx, t) {
    bunting(ctx, -4, 60, W + 4, 58, 9, 16, null, t, (i, x, y, sway) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x + sway, y + 11);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = i % 4 === 3 ? '#c8714f' : '#f6efe0';
      ctx.fillRect(x - 6, y, 12, 12);
      if (i % 4 !== 3) {
        ctx.fillStyle = '#3a3340';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if ((r + c) % 2) ctx.fillRect(x - 6 + c * 3, y + r * 3, 3, 3);
      }
      ctx.restore();
    });
  },
  // A dark sky full of shooting stars.
  meteorShower(ctx, t) {
    ctx.fillStyle = 'rgba(52,56,92,0.55)';
    ctx.fillRect(0, 0, W, 844);
    for (let i = 0; i < 18; i++) disc(ctx, rnd(i, 4) * W, 54 + rnd(i, 5) * 56, rnd(i, 6) > 0.7 ? 1.1 : 0.7, `rgba(255,250,230,${0.5 + 0.4 * Math.sin(t * 2 + i)})`);
    for (let i = 0; i < 4; i++) {
      const period = 1.8 + i * 0.5, ph = t ? ((t + i * 0.7) % period) / period : [0.3, 0.5, 2, 2][i];
      if (ph > 0.5) continue;
      const n = Math.floor((t + i * 0.7) / period);
      const x0 = 60 + ((n * 131 + i * 71) % 300), y0 = 54 + ((n * 23 + i * 13) % 20);
      const k = ph / 0.5, x = x0 - k * 60, y = y0 + k * 30;
      const g = ctx.createLinearGradient(x, y, x + 22, y - 11);
      g.addColorStop(0, `rgba(255,248,220,${1 - k})`);
      g.addColorStop(1, 'rgba(255,248,220,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 22, y - 11);
      ctx.stroke();
    }
  },
  // Little ghosts drifting round the battlements for the ghost tour.
  ghostTour(ctx, t) {
    for (let i = 0; i < 4; i++) {
      const side = i % 2, x = i < 2 ? 70 + i * 230 + Math.sin(t * 0.6 + i) * 18 : (side ? 382 : 8) + Math.sin(t * 0.8 + i) * 3;
      const y = i < 2 ? 76 + Math.sin(t * 1.3 + i) * 5 : 220 + i * 120 + Math.sin(t * 0.9 + i) * 10;
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = '#f4f2fa';
      ctx.beginPath();
      ctx.arc(x, y, 6, Math.PI, 0);
      ctx.lineTo(x + 6, y + 8);
      for (let k = 0; k < 3; k++) ctx.quadraticCurveTo(x + 4 - k * 4, y + 5 + (k % 2) * 6, x + 2 - k * 4, y + 8);
      ctx.lineTo(x - 6, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      disc(ctx, x - 2, y - 1, 0.9, '#4e4a5a');
      disc(ctx, x + 2, y - 1, 0.9, '#4e4a5a');
    }
  },
  // Heraldic pennants across the sky for the tournament.
  jousting(ctx, t) {
    const colours = ['#b8463f', '#e3b94f', '#5c6fa0', '#f6efe0'];
    bunting(ctx, -4, 58, W + 4, 62, 10, 14, (i) => colours[i % 4], t);
  },
  // A rosy dawn and little flocks of songbirds for the dawn chorus.
  dawnChorus(ctx, t) {
    const g = ctx.createLinearGradient(0, 50, 0, 340);
    g.addColorStop(0, 'rgba(246,196,160,0)');
    g.addColorStop(0.3, 'rgba(246,196,160,0.5)');
    g.addColorStop(1, 'rgba(246,196,160,0.15)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 50, W, 290);
    ctx.strokeStyle = '#4f5961';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    // Little flocks across the sky, some low enough to cross a treetop's
    // gaps and the strips beside the building.
    for (let i = 0; i < 16; i++) {
      const sp = 14 + rnd(i, 1) * 10;
      const x = ((rnd(i, 2) * (W + 60) + t * sp) % (W + 60)) - 30;
      const y = 58 + rnd(i, 3) * (i < 8 ? 44 : 260) + Math.sin(t * 1.4 + i) * 3;
      const flap = 2.5 + 2 * Math.sin(t * 9 + i * 2);
      ctx.beginPath();
      ctx.moveTo(x - 4, y - flap);
      ctx.quadraticCurveTo(x - 2, y - 1, x, y);
      ctx.quadraticCurveTo(x + 2, y - 1, x + 4, y - flap);
      ctx.stroke();
    }
  },
  // Blue and white festival pennants, and snowflake sparkles, for the ice
  // festival.
  iceFestival(ctx, t) {
    const colours = ['#7fa8c8', '#f6f8fa', '#b9a6d8', '#f6f8fa'];
    bunting(ctx, -4, 60, W + 4, 58, 9, 15, (i) => colours[i % 4], t);
    ctx.strokeStyle = 'rgba(250,252,255,0.9)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3);
      const x = rnd(i, 21) * W, y = 76 + rnd(i, 22) * 34, r = 2 + tw * 1.6;
      ctx.globalAlpha = 0.4 + 0.6 * tw;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI;
        ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  // The northern lights: a dark sky, and green and violet curtains of
  // light rippling across it.
  northernLights(ctx, t) {
    ctx.fillStyle = 'rgba(36,44,78,0.6)';
    ctx.fillRect(0, 0, W, 844);
    for (let i = 0; i < 16; i++) disc(ctx, rnd(i, 31) * W, 54 + rnd(i, 32) * 60, rnd(i, 33) > 0.7 ? 1 : 0.6, 'rgba(255,250,235,0.8)');
    for (const [k, c, y0, amp] of [[0, '120,214,170', 60, 10], [1, '170,150,220', 78, 8], [2, '120,214,170', 96, 6]]) {
      for (let x = -10; x < W + 10; x += 4) {
        const y = y0 + Math.sin(x / 46 + t * 0.6 + k * 1.7) * amp + Math.sin(x / 19 + t * 0.9 + k) * 3;
        const h = 22 + Math.sin(x / 31 + t * 0.8 + k * 2.3) * 10;
        const g = ctx.createLinearGradient(0, y - h, 0, y + 4);
        g.addColorStop(0, `rgba(${c},0)`);
        g.addColorStop(0.75, `rgba(${c},0.55)`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, y - h, 4.5, h + 4);
      }
    }
  },
  // Searchlights sweeping the sky for the gala, and a few sparkles.
  // Chapter 2, the River Road.
  // Signal flags strung across the sky for the canoe regatta.
  regatta(ctx, t) {
    const flags = [['#e3b94f', '#3f5f8f'], ['#f6efe0', '#c8514f'], ['#3f5f8f', '#f6efe0'], ['#c8514f', '#e3b94f']];
    bunting(ctx, -4, 58, W + 4, 62, 10, 14, null, t, (i, x, y, sway) => {
      const [a, b] = flags[i % 4];
      ctx.fillStyle = a;
      ctx.fillRect(x - 4 + sway * 0.3, y, 8, 9);
      ctx.fillStyle = b;
      if (i % 2) ctx.fillRect(x - 4 + sway * 0.3, y + 3, 8, 3);
      else ctx.fillRect(x - 1 + sway * 0.3, y, 2, 9);
    });
  },
  // A big orange harvest moon and drifting chaff.
  harvest(ctx, t) {
    ctx.fillStyle = 'rgba(232,170,96,0.22)';
    ctx.fillRect(0, 0, W, 844);
    disc(ctx, 64, 84, 30, 'rgba(240,170,90,0.3)');
    disc(ctx, 64, 84, 21, '#eda55c');
    disc(ctx, 58, 79, 3.5, 'rgba(200,120,60,0.35)');
    disc(ctx, 70, 90, 2.5, 'rgba(200,120,60,0.35)');
    ctx.fillStyle = 'rgba(244,214,140,0.8)';
    for (let i = 0; i < 26; i++) {
      const x = ((rnd(i, 1) * (W + 40) + t * (14 + rnd(i, 2) * 10)) % (W + 40)) - 20;
      const y = 56 + rnd(i, 3) * 56 + Math.sin(t + i) * 3;
      ctx.fillRect(x, y, 2.4, 0.9);
    }
  },
  // Dark clouds and a lightning flash now and then.
  thunderstorm(ctx, t) {
    ctx.fillStyle = 'rgba(64,70,88,0.5)';
    ctx.fillRect(0, 0, W, 844);
    for (let i = 0; i < 7; i++) {
      const x = ((i * 64 + t * 6) % (W + 80)) - 40;
      disc(ctx, x, 62 + (i % 2) * 6, 22, 'rgba(70,74,92,0.85)');
      disc(ctx, x + 18, 58 + (i % 3) * 4, 18, 'rgba(84,88,106,0.85)');
    }
    const ph = t ? (t % 5.3) / 5.3 : 0.02;
    if (ph < 0.04) {
      ctx.fillStyle = `rgba(255,252,235,${0.35 * (1 - ph / 0.04)})`;
      ctx.fillRect(0, 0, W, 844);
      const n = Math.floor(t / 5.3), x0 = 60 + ((n * 97) % 260);
      ctx.strokeStyle = '#fff8d8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, 70);
      ctx.lineTo(x0 - 8, 86);
      ctx.lineTo(x0 + 2, 88);
      ctx.lineTo(x0 - 6, 108);
      ctx.stroke();
    }
  },
  // Steam plumes rising off the springs.
  mudBath(ctx, t) {
    for (let i = 0; i < 10; i++) {
      const x = 14 + (i % 5) * 88 + (i > 4 ? 40 : 0), ph = ((t * 0.25 + rnd(i)) % 1 + 1) % 1;
      const y = 116 - ph * 60, r = 6 + ph * 14;
      disc(ctx, x + Math.sin(t + i) * 5, y, r, `rgba(250,246,240,${0.5 * (1 - ph)})`);
    }
  },
  // A pale icy sky with sun dogs either side of a low sun.
  coldSnap(ctx, t) {
    ctx.fillStyle = 'rgba(200,222,240,0.35)';
    ctx.fillRect(0, 0, W, 844);
    const x = 195, y = 92;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 30, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    disc(ctx, x, y, 10, '#fff6d8');
    for (const dx of [-30, 30]) disc(ctx, x + dx, y, 3.5 + Math.sin(t * 1.5) * 0.6, 'rgba(255,236,200,0.85)');
  },
  // Red, white and blue fair bunting and two drifting balloons.
  railwayFair(ctx, t) {
    const c = ['#c8514f', '#f6efe0', '#3f5f8f'];
    bunting(ctx, -4, 56, W + 4, 60, 9, 18, (i) => c[i % 3], t);
    for (const [i, col] of [[0, '#c8514f'], [1, '#e3b94f']]) {
      const x = 60 + i * 250 + Math.sin(t * 0.5 + i) * 6, y = 92 - ((t * 3 + i * 20) % 40);
      ctx.strokeStyle = 'rgba(78,61,49,0.5)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.lineTo(x + 1, y + 18);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, 5.5, 7, 0, 0, TAU);
      ctx.fill();
    }
  },
  // A night sky and the night train's smoke drifting over the roof.
  nightExpress(ctx, t) {
    ctx.fillStyle = 'rgba(44,48,82,0.55)';
    ctx.fillRect(0, 0, W, 844);
    for (let i = 0; i < 14; i++) disc(ctx, rnd(i, 7) * W, 52 + rnd(i, 8) * 50, 0.8, 'rgba(255,250,230,0.8)');
    disc(ctx, 336, 70, 9, '#f4ecd2');
    const head = t ? ((t * 40) % (W + 300)) - 60 : 240;
    for (let i = 0; i < 9; i++) {
      const x = head - i * 26, k = i / 9;
      disc(ctx, x, 100 - i * 3, 6 + i * 1.6, `rgba(196,196,210,${0.55 * (1 - k)})`);
    }
  },
  // The traffic helicopter crossing for the rush hour report.
  rushHour(ctx, t) {
    const u = t ? ((t / 20) % 1) : 0.35, x = W + 40 - (W + 80) * u, y = 70 + Math.sin(t * 1.3) * 3;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(x + 6, y - 1.5, 14, 2.5);
    ctx.fillStyle = '#bfe0f2';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 1, 4, 3, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a3340';
    ctx.lineWidth = 1;
    const w = 14 * Math.abs(Math.cos(t * 30));
    ctx.beginPath();
    ctx.moveTo(x - w, y - 7);
    ctx.lineTo(x + w, y - 7);
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y - 7);
    ctx.moveTo(x - 5, y + 6);
    ctx.lineTo(x + 5, y + 6);
    ctx.stroke();
  },
  // Searchlights sweeping the sky for the theatre's opening night.
  openingNight(ctx, t) {
    ctx.fillStyle = 'rgba(48,40,74,0.5)';
    ctx.fillRect(0, 0, W, 844);
    for (const [x, ph] of [[60, 0], [330, 1.8]]) {
      const a = -Math.PI / 2 + Math.sin(t * 0.6 + ph) * 0.5 + (t ? 0 : (ph ? 0.3 : -0.3));
      const g = ctx.createLinearGradient(x, 130, x + Math.cos(a) * 120, 130 + Math.sin(a) * 120);
      g.addColorStop(0, 'rgba(255,246,210,0.55)');
      g.addColorStop(1, 'rgba(255,246,210,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 130);
      ctx.lineTo(x + Math.cos(a - 0.08) * 140, 130 + Math.sin(a - 0.08) * 140);
      ctx.lineTo(x + Math.cos(a + 0.08) * 140, 130 + Math.sin(a + 0.08) * 140);
      ctx.closePath();
      ctx.fill();
    }
  },
  galaNight(ctx, t) {
    for (const [i, x] of [[0, 110], [1, 280]]) {
      const a = -Math.PI / 2 + Math.sin(t * 0.5 + i * 2.2) * 0.5 + (t ? 0 : (i ? 0.3 : -0.3));
      const len = 160, spread = 0.09;
      const g = ctx.createLinearGradient(x, 116, x + Math.cos(a) * len, 116 + Math.sin(a) * len);
      g.addColorStop(0, 'rgba(255,246,214,0.65)');
      g.addColorStop(1, 'rgba(255,246,214,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 116);
      ctx.lineTo(x + Math.cos(a - spread) * len, 116 + Math.sin(a - spread) * len);
      ctx.lineTo(x + Math.cos(a + spread) * len, 116 + Math.sin(a + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      const x = rnd(i, 7) * W, y = 56 + rnd(i, 8) * 50, r = 1 + tw * 1.6;
      ctx.fillStyle = `rgba(227,185,79,${0.4 + 0.6 * tw})`;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 2);
      ctx.lineTo(x + r * 0.5, y);
      ctx.lineTo(x, y + r * 2);
      ctx.lineTo(x - r * 0.5, y);
      ctx.closePath();
      ctx.fill();
    }
  },
};

const FRONT = {
  // Fog rolling low off the river.
  riverFog(ctx, t, open) {
    for (let i = 0; i < 40; i++) {
      const x = ((rnd(i, 2) * (W + 160) + t * (8 + rnd(i, 1) * 8)) % (W + 160)) - 80;
      const y = 500 + rnd(i, 3) * 340;
      if (!open(x, y)) continue;
      disc(ctx, x, y, 22 + rnd(i, 4) * 20, 'rgba(236,240,244,0.16)');
    }
  },
  // Rain slanting down in the thunderstorm.
  thunderstorm(ctx, t, open) {
    ctx.strokeStyle = 'rgba(200,214,232,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 140; i++) {
      const sp = 300 + rnd(i, 1) * 120;
      const x = ((rnd(i, 2) * (W + 60) + t * sp * 0.25) % (W + 60)) - 30;
      const y = (rnd(i, 3) * 844 + t * sp) % 844;
      if (!open(x, y)) continue;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2.5, y - 9);
    }
    ctx.stroke();
  },
  // Gold and emerald confetti for the Cup Final.
  cupFinal(ctx, t, open) {
    for (let i = 0; i < 90; i++) {
      const sp = 20 + rnd(i, 1) * 20;
      const y = (rnd(i, 3) * 844 + t * sp) % 844;
      const x = rnd(i, 2) * W + Math.sin(t * 2 + i) * 6;
      if (!open(x, y)) continue;
      ctx.fillStyle = i % 2 ? '#e3b94f' : '#2f7d5b';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 3 + i);
      ctx.fillRect(-2, -1, 4, 2.2);
      ctx.restore();
    }
  },
  // Heavy snow driving sideways in the wind.
  blizzard(ctx, t, open) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 260; i++) {
      const sp = 40 + rnd(i, 1) * 50;
      const x = ((rnd(i, 2) * (W + 120) + t * sp * 1.6) % (W + 120)) - 60;
      const y = ((rnd(i, 3) * 844 + t * sp) % 844);
      if (!open(x, y)) continue;
      ctx.globalAlpha = 0.5 + rnd(i, 4) * 0.5;
      ctx.fillRect(x, y, 3.2, 2.2);
    }
    ctx.globalAlpha = 1;
  },
  // Cedar needles and leaves blown sideways in the windstorm.
  windstorm(ctx, t, open) {
    for (let i = 0; i < 70; i++) {
      const sp = 90 + rnd(i, 1) * 80;
      const x = ((rnd(i, 2) * (W + 120) + t * sp) % (W + 120)) - 60;
      const y = (rnd(i, 3) * 844 + Math.sin(t * 2 + i) * 14 + t * 12) % 844;
      if (!open(x, y)) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 5 + i);
      ctx.fillStyle = i % 3 ? '#6f8f5c' : '#c99a5a';
      ctx.beginPath();
      ctx.ellipse(0, 0, i % 3 ? 3.4 : 2.6, 1.2, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },
  // Rose and cream petals drifting down for the wedding party.
  wedding(ctx, t, open) {
    for (let i = 0; i < 80; i++) {
      const sp = 14 + rnd(i, 1) * 14;
      const y = (rnd(i, 3) * 844 + t * sp) % 844;
      const x = rnd(i, 2) * W + Math.sin(t * 1.2 + i) * 8;
      if (!open(x, y)) continue;
      ctx.fillStyle = i % 3 ? '#e9a0a8' : '#fbf3e6';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 1.8, t * 2 + i, 0, TAU);
      ctx.fill();
    }
  },
};

// The special shifts with a sign in the sky.
export const SPECIAL_SKIES = [...new Set([...Object.keys(BACK), ...Object.keys(FRONT)])];

export function drawSpecialBack(ctx, id, t = 0) {
  if (BACK[id]) BACK[id](ctx, t);
}
export function drawSpecialFront(ctx, id, t = 0, open = () => true) {
  if (FRONT[id]) FRONT[id](ctx, t, open);
}
