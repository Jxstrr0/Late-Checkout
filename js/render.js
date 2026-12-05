// Canvas renderer. Grey-box stage: flat rounded shapes in the Crisp Gouache
// palette, no illustration yet (art is stage 7). Draws from sim state only.

import { W, H, TOP_BAR, BOTTOM_BAR, BUILDING, SHAFT } from './layout.js';
import { COLOURS, RULES } from './config.js';
import { heartsShown, roomById, partyById } from './sim.js';

const C = {
  sky: '#e3e7df',
  wall: '#efdfc2',
  wallBand: '#f4e9d6',
  lobbyWall: '#e9d3af',
  slab: '#8c6b52',
  carpet: '#b5584b',
  shaft: '#c9d0cb',
  shaftDark: '#aab5b0',
  roof: '#c96f5a',
  ink: '#4e3d31',
  cream: '#f6efe0',
  bar: '#5b4a3b',
  barSoft: '#7a6858',
  heart: '#d9645a',
  heartOff: '#e6d8c4',
  money: '#5f8f68',
  mustard: '#d6a441',
  skin: '#f0cfb0',
  hair: '#a8552f',
  jeans: '#5f7d9b',
  guestHair: '#7a5236',
  desk: '#9a6b4b',
};
const FONT = '"Fraunces", Georgia, "Times New Roman", serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };
  const pops = [];
  let flash = 0; // queue-full flash timer

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    view.dpr = dpr;
    view.scale = Math.min(cw / W, ch / H);
    view.ox = (cw - W * view.scale) / 2;
    view.oy = (ch - H * view.scale) / 2;
  }

  const toLogical = (cx, cy) => ({ x: (cx - view.ox) / view.scale, y: (cy - view.oy) / view.scale });

  function takeEvents(s, events) {
    for (const e of events) {
      if (e.kind === 'pop') pops.push({ ...e, y: s.layout.floorY[e.f] - (e.f === 0 ? 96 : 118), age: 0 });
      if (e.kind === 'queueFull') flash = 0.4;
    }
  }

  function draw(s, ui, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const k = view.dpr * view.scale;
    ctx.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    drawSky(s);
    drawBuilding(s);
    for (const r of s.layout.rooms) drawRoom(s, r, ui);
    drawLobby(s);
    drawParties(s, ui);
    drawOwner(s);
    drawBadges(s);
    drawPops(dt);
    drawTopBar(s);
    drawBottomBar(s, dt);
    if (ui.drag?.active) drawGuest(ui.drag.x, ui.drag.y - 14, partyById(s, ui.drag.partyId)?.colour, 1, true);
    ctx.restore();
  }

  // ------------------------------------------------------------ scenery

  function drawSky() {
    ctx.fillStyle = '#f2d9a4';
    circle(322, 118, 34);
    ctx.fill();
    ctx.fillStyle = '#f4f2ec';
    rr(36, 96, 96, 22, 11);
    ctx.fill();
    rr(70, 86, 60, 22, 11);
    ctx.fill();
  }

  function drawBuilding(s) {
    const L = s.layout;
    const { x0, x1, top, ground } = BUILDING;
    // Roof and sign.
    ctx.fillStyle = C.roof;
    ctx.beginPath();
    ctx.moveTo(x0 - 10, top);
    ctx.lineTo(x0 + 34, top - 34);
    ctx.lineTo(x1 - 34, top - 34);
    ctx.lineTo(x1 + 10, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.slab;
    ctx.fillRect(128, top - 46, 4, 14);
    ctx.fillRect(258, top - 46, 4, 14);
    ctx.fillStyle = C.cream;
    rr(110, top - 76, 170, 34, 12);
    ctx.fill();
    text('Starlite Motel', 195, top - 53, 19, C.ink, 'center', 'italic 700');

    // Guest floors.
    for (let f = 1; f <= L.floors; f++) {
      ctx.fillStyle = C.wall;
      ctx.fillRect(x0, L.floorTop[f], SHAFT.x0 - x0, L.floorY[f] - L.floorTop[f]);
      ctx.fillStyle = C.wallBand;
      wave(x0, SHAFT.x0, L.floorTop[f] + 34, 16);
    }
    // Lobby.
    ctx.fillStyle = C.lobbyWall;
    ctx.fillRect(x0, L.floorTop[0], SHAFT.x0 - x0, ground - L.floorTop[0]);
    ctx.fillStyle = C.wallBand;
    wave(x0, SHAFT.x0, L.floorTop[0] + 60, 18);
    // Lobby window.
    ctx.fillStyle = '#c7d8d6';
    rr(36, L.floorTop[0] + 40, 104, 74, 10);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.fillRect(86, L.floorTop[0] + 40, 5, 74);
    ctx.fillRect(36, L.floorTop[0] + 74, 104, 5);

    // Stair shaft (the elevator replaces it in stage 2).
    ctx.fillStyle = C.shaft;
    ctx.fillRect(SHAFT.x0, top, SHAFT.x1 - SHAFT.x0, ground - top);
    ctx.fillStyle = C.shaftDark;
    for (let f = 0; f < L.floors; f++) {
      const yb = L.floorY[f], yt = L.floorY[f + 1];
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        const y = yb - ((i + 1) * (yb - yt)) / steps;
        const x = SHAFT.x0 + 6 + (i * (SHAFT.x1 - SHAFT.x0 - 18)) / steps;
        ctx.fillRect(x, y, SHAFT.x1 - 6 - x, (yb - yt) / steps);
      }
    }
    // Floor slabs and lobby carpet.
    ctx.fillStyle = C.slab;
    for (let f = 1; f <= L.floors; f++) ctx.fillRect(x0, L.floorY[f] - 2, x1 - x0, 9);
    ctx.fillStyle = C.carpet;
    ctx.fillRect(x0, ground, x1 - x0, H - BOTTOM_BAR - ground);
  }

  function drawLobby(s) {
    const L = s.layout;
    const g = BUILDING.ground;
    // Front desk with bell (its jobs arrive with requests in stage 2).
    ctx.fillStyle = C.desk;
    rr(L.desk.x0 - 4, g - 46, L.desk.x1 - L.desk.x0 + 8, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#b8835e';
    rr(L.desk.x0 - 8, g - 52, L.desk.x1 - L.desk.x0 + 16, 9, 4);
    ctx.fill();
    ctx.fillStyle = C.mustard;
    ctx.beginPath();
    ctx.arc((L.desk.x0 + L.desk.x1) / 2, g - 52, 7, Math.PI, 0);
    ctx.fill();

    // Luggage rack.
    const R = L.rack;
    ctx.fillStyle = C.slab;
    ctx.fillRect(R.x0, R.y0 + 6, 4, R.y1 - R.y0 - 6);
    ctx.fillRect(R.x1 - 4, R.y0 + 6, 4, R.y1 - R.y0 - 6);
    ctx.fillRect(R.x0 - 2, R.y0 + 2, R.x1 - R.x0 + 4, 5);
    ctx.fillRect(R.x0, R.y1 - 30, R.x1 - R.x0, 4);
    const shown = s.rack.slice(0, 6);
    shown.forEach((b, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      bag(R.x0 + 11 + col * 19, R.y1 - 32 - row * 26 - 20, b.colour, 16, roomById(s, b.roomId)?.id);
    });
    if (s.rack.length > 6) text(`+${s.rack.length - 6}`, R.x1 + 4, R.y0 - 4, 12, C.ink, 'left', '700');
  }

  function drawRoom(s, lr, ui) {
    const r = roomById(s, lr.id);
    const d = lr.door;
    const col = COLOURS[r.colour];
    const p = r.partyId && partyById(s, r.partyId);
    const dragging = ui.drag?.active || ui.selected;
    const dragParty = dragging && partyById(s, ui.drag?.active ? ui.drag.partyId : ui.selected);

    // Drop highlight while rooming a party.
    if (dragParty && r.state === 'free') {
      const match = r.colour === dragParty.colour;
      const pulse = match ? 0.6 + 0.4 * Math.sin(performance.now() / 160) : 1;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = match ? col : C.cream;
      rr(d.x0 - 7, d.y0 - 7, d.x1 - d.x0 + 14, d.y1 - d.y0 + 7, 14);
      ctx.fill();
      ctx.restore();
      if (match) {
        ctx.fillStyle = C.cream;
        rr(d.x0 - 3, d.y0 - 3, d.x1 - d.x0 + 6, d.y1 - d.y0 + 3, 11);
        ctx.fill();
      }
    }

    // Door.
    ctx.fillStyle = col;
    rr(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,20,10,0.08)';
    const pw = d.x1 - d.x0 - 16, ph = (d.y1 - d.y0 - 24) / 2;
    rr(d.x0 + 8, d.y0 + 8, pw, ph, 5);
    ctx.fill();
    rr(d.x0 + 8, d.y0 + 16 + ph, pw, ph, 5);
    ctx.fill();
    ctx.fillStyle = C.cream;
    circle(d.x1 - 9, (d.y0 + d.y1) / 2 + 4, 3.5);
    ctx.fill();

    // Dirty room: dusty overlay.
    if (r.state === 'dirty') {
      ctx.fillStyle = 'rgba(92,74,59,0.35)';
      rr(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(246,239,224,0.55)';
      for (const [dx, dy, rad] of [[12, 30, 6], [40, 52, 8], [20, 80, 5], [46, 92, 4]]) {
        circle(d.x0 + dx * ((d.x1 - d.x0) / 64), d.y0 + dy * ((d.y1 - d.y0) / 112), rad);
        ctx.fill();
      }
    }

    // Room number and colour multiplier.
    text(r.id, d.x0 - 2, d.y0 - 10, 13, C.ink, 'left', '700');
    if (r.mult > 1) {
      ctx.fillStyle = C.cream;
      circle(d.x1 - 6, d.y0 + 4, 13);
      ctx.fill();
      text(`x${r.mult}`, d.x1 - 6, d.y0 + 9, 13, C.ink, 'center', '700');
    }

    // Status bubble (icons only).
    const bx = lr.x, by = d.y0 - 52;
    if (r.state === 'dirty') {
      bubble(bx, by);
      if (s.owner.action?.kind === 'clean' && s.owner.action.targetId === r.id) {
        ring(bx, by, 13, s.owner.action.t / s.owner.action.total, C.money);
      } else sparkle(bx, by, C.barSoft);
    } else if (p) {
      if (p.state === 'awaitBags' || (p.state === 'toRoom' && p.bagsLeft > 0)) {
        bubble(bx, by);
        bag(bx - 8, by - 9, p.colour, 16);
      } else if (p.state === 'checkout') {
        bubble(bx, by);
        text('$', bx, by + 8, 24, C.money, 'center', '800');
      } else if (p.state === 'resting') {
        ctx.save();
        ctx.globalAlpha = 0.55;
        text('z', bx - 5, by + 6, 15, C.ink, 'center', 'italic 700');
        text('z', bx + 6, by - 4, 11, C.ink, 'center', 'italic 700');
        ctx.restore();
      }
      if (['awaitBags', 'checkout', 'resting'].includes(p.state) || p.state === 'toRoom') {
        hearts(lr.x, by - 32, heartsShown(p), 0.85);
      }
    }
  }

  // ------------------------------------------------------------ people

  function posOf(s, m) {
    const L = s.layout;
    if (m.climb) {
      const u = Math.min(1, m.climb.t / m.climb.total);
      return { x: L.shaftX, y: L.floorY[m.climb.from] + (L.floorY[m.climb.to] - L.floorY[m.climb.from]) * u };
    }
    return { x: m.x, y: L.floorY[m.f] };
  }

  function drawParties(s, ui) {
    for (const p of s.parties) {
      if (ui.drag?.active && ui.drag.partyId === p.id) continue;
      const visible = ['arriving', 'lobby', 'toRoom', 'leaving'].includes(p.state);
      if (!visible) continue;
      const { x, y } = posOf(s, p);
      const walkedOut = p.state === 'leaving' && !p.paid;
      if (ui.selected === p.id) {
        ctx.fillStyle = C.cream;
        rr(x - 20, y - 60, 40, 62, 14);
        ctx.fill();
      }
      drawGuest(x, y, p.colour, p.state === 'leaving' ? 0.55 : 1, false, s.t + p.id);
      if (p.state === 'lobby' || p.state === 'arriving') hearts(x, y - 66, heartsShown(p), 0.6);
      void walkedOut;
    }
  }

  function drawGuest(x, y, colourKey, alpha = 1, lifted = false, phase = 0) {
    const col = COLOURS[colourKey] || C.barSoft;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (lifted) {
      ctx.fillStyle = 'rgba(60,40,30,0.15)';
      ctx.beginPath();
      ctx.ellipse(x, y + 18, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const bob = Math.sin(phase * 9) * 0.8;
    ctx.fillStyle = '#5c4535';
    ctx.fillRect(x - 7, y - 14, 5, 14);
    ctx.fillRect(x + 2, y - 14, 5, 14);
    ctx.fillStyle = col;
    rr(x - 11, y - 40 + bob, 22, 30, 10);
    ctx.fill();
    ctx.fillStyle = C.skin;
    circle(x, y - 48 + bob, 10);
    ctx.fill();
    ctx.fillStyle = C.guestHair;
    ctx.beginPath();
    ctx.arc(x, y - 50 + bob, 10, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawOwner(s) {
    const o = s.owner;
    const { x, y } = posOf(s, o);
    const walking = o.path.length > 0;
    const bob = walking ? Math.abs(Math.sin(s.t * 10)) * 1.5 : 0;
    // Legs and sneakers.
    ctx.fillStyle = C.jeans;
    ctx.fillRect(x - 7, y - 16, 6, 14);
    ctx.fillRect(x + 1, y - 16, 6, 14);
    ctx.fillStyle = C.cream;
    rr(x - 9, y - 4, 8, 5, 2);
    ctx.fill();
    rr(x + 1, y - 4, 8, 5, 2);
    ctx.fill();
    // Mustard cardigan over cream tee.
    ctx.fillStyle = C.mustard;
    rr(x - 12, y - 42 - bob, 24, 28, 10);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.fillRect(x - 3, y - 40 - bob, 6, 24);
    // Head, bun and glasses.
    const hy = y - 52 - bob;
    ctx.fillStyle = C.skin;
    circle(x, hy, 11);
    ctx.fill();
    ctx.fillStyle = C.hair;
    ctx.beginPath();
    ctx.arc(x, hy - 1, 11, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    circle(x, hy - 14, 5.5);
    ctx.fill();
    ctx.strokeStyle = '#6e5a4c';
    ctx.lineWidth = 1.5;
    circle(x - 4.5 + o.facing, hy + 1, 3.6);
    ctx.stroke();
    circle(x + 4.5 + o.facing, hy + 1, 3.6);
    ctx.stroke();
    // Carried bags.
    o.carry.forEach((b, i) => bag(x + o.facing * 13 - 7 + o.facing * i * 6, y - 26 - i * 13 - bob, b.colour, 14));
    // Work in progress.
    if (o.action && o.action.kind !== 'clean') ring(x, hy - 26, 8, o.action.t / o.action.total, C.money);
  }

  // ------------------------------------------------------------ queue badges

  function badgeSpots(s) {
    const L = s.layout;
    const counts = {};
    return s.queue.map((j, i) => {
      const key = j.target.kind === 'rack' ? 'rack' : j.target.id;
      const n = (counts[key] = (counts[key] || 0) + 1) - 1;
      let x, y;
      if (j.target.kind === 'rack') {
        x = L.rack.x - 12 + n * 26;
        y = L.rack.y0 - 26;
      } else {
        const lr = L.rooms.find((r) => r.id === j.target.id);
        x = lr.x - 12 + n * 26;
        y = lr.cell.y0 + 24;
      }
      return { x, y, i };
    });
  }

  function drawBadges(s) {
    for (const b of badgeSpots(s)) {
      ctx.fillStyle = b.i === 0 ? C.mustard : C.bar;
      circle(b.x, b.y, 13);
      ctx.fill();
      text(String(b.i + 1), b.x, b.y + 5, 14, b.i === 0 ? C.ink : C.cream, 'center', '800');
    }
  }

  // ------------------------------------------------------------ HUD

  function drawTopBar(s) {
    // Clock (tap to pause).
    ctx.fillStyle = C.cream;
    rr(10, 12, 104, 40, 20);
    ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.fillRect(24, 24, 4, 16);
    ctx.fillRect(32, 24, 4, 16);
    const m = Math.floor(Math.ceil(s.clock) / 60), sec = Math.ceil(s.clock) % 60;
    text(`${m}:${String(sec).padStart(2, '0')}`, 76, 40, 21, s.clock < 15 && s.clock > 0 ? C.heart : C.ink, 'center', '700');

    // Score bar with goal and expert markers.
    const bx = 122, bw = 132, by = 22, bh = 20;
    const max = s.expert * 1.15;
    ctx.fillStyle = C.cream;
    rr(bx, by, bw, bh, 10);
    ctx.fill();
    const fill = Math.max(0, Math.min(1, s.score / max));
    if (fill > 0) {
      ctx.fillStyle = s.score >= s.goal ? C.money : '#86a98d';
      rr(bx, by, Math.max(bh, bw * fill), bh, 10);
      ctx.fill();
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(bx + (bw * s.goal) / max - 2, by - 5, 4, bh + 10);
    ctx.fillStyle = C.mustard;
    ctx.fillRect(bx + (bw * s.expert) / max - 2, by - 5, 4, bh + 10);

    ctx.fillStyle = C.cream;
    rr(262, 12, 118, 40, 20);
    ctx.fill();
    text(`$${Math.max(s.score, -99999).toLocaleString('en-CA')}`, 321, 40, 21, s.score < 0 ? C.heart : C.ink, 'center', '700');
  }

  function chipSpots() {
    return Array.from({ length: RULES.queueMax }, (_, i) => ({ x: 172 + i * 36, y: H - BOTTOM_BAR / 2, i }));
  }

  function drawBottomBar(s, dt) {
    const y0 = H - BOTTOM_BAR;
    ctx.fillStyle = C.bar;
    ctx.fillRect(0, y0, W, BOTTOM_BAR);
    // Cart slots.
    for (let i = 0; i < RULES.cartSlots; i++) {
      const x = 16 + i * 70, y = y0 + 18;
      const b = s.owner.carry[i];
      ctx.fillStyle = b ? C.cream : C.barSoft;
      rr(x, y, 62, 62, 16);
      ctx.fill();
      if (b) {
        bag(x + 17, y + 14, b.colour, 28);
        text(b.roomId, x + 31, y + 58, 11, C.ink, 'center', '700');
      }
    }
    // Job queue chips.
    if (flash > 0) flash -= dt;
    for (const c of chipSpots()) {
      const j = s.queue[c.i];
      if (!j) {
        ctx.strokeStyle = flash > 0 ? C.heart : C.barSoft;
        ctx.lineWidth = 2;
        circle(c.x, c.y, 15);
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = c.i === 0 ? C.mustard : C.cream;
      circle(c.x, c.y, 16);
      ctx.fill();
      const colour = j.target.kind === 'rack' ? C.slab : COLOURS[roomById(s, j.target.id).colour];
      ctx.fillStyle = colour;
      circle(c.x, c.y - 16, 6);
      ctx.fill();
      text(String(c.i + 1), c.x, c.y + 6, 15, C.ink, 'center', '800');
    }
  }

  function drawPops(dt) {
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.age += dt;
      if (p.age > 1.2) {
        pops.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, 2 * (1.2 - p.age));
      const size = p.tip ? 22 : 16;
      const label = p.pts > 0 ? `+${p.pts}` : `${p.pts}`;
      text(label, p.x, p.y - p.age * 30, size, p.pts < 0 ? C.heart : C.money, 'center', '800', C.cream);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ primitives

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  function text(str, x, y, size, colour, align = 'left', weight = '700', halo) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    if (halo) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = halo;
      ctx.lineJoin = 'round';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = colour;
    ctx.fillText(str, x, y);
  }
  function wave(x0, x1, y, h) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 10, x0 + (x1 - x0) * 0.6, y + 12, x1, y - 2);
    ctx.lineTo(x1, y - 2 + h);
    ctx.bezierCurveTo(x0 + (x1 - x0) * 0.6, y + 12 + h, x0 + (x1 - x0) * 0.3, y - 10 + h, x0, y + h);
    ctx.closePath();
    ctx.fill();
  }
  function bubble(x, y) {
    ctx.fillStyle = C.cream;
    rr(x - 20, y - 18, 40, 34, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 14);
    ctx.lineTo(x, y + 24);
    ctx.lineTo(x + 6, y + 14);
    ctx.fill();
  }
  function bag(x, y, colourKey, size, label) {
    const col = COLOURS[colourKey] || C.barSoft;
    ctx.strokeStyle = C.slab;
    ctx.lineWidth = size / 9;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size * 0.18, size * 0.2, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = col;
    rr(x, y + size * 0.18, size, size * 0.82, size * 0.2);
    ctx.fill();
    void label;
  }
  function hearts(cx, y, n, scale = 1) {
    const s = 9 * scale, gap = 11 * scale;
    for (let i = 0; i < RULES.hearts; i++) {
      heart(cx + (i - 2) * gap * 1.15, y, s, i < n ? C.heart : C.heartOff);
    }
  }
  function heart(x, y, s, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.3, y, x - s * 0.6, y - s * 0.9, x, y - s * 0.25);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 0.9, x + s * 1.3, y, x, y + s * 0.9);
    ctx.fill();
  }
  function sparkle(x, y, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    const r1 = 11, r2 = 3.5;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 ? r2 : r1;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  function ring(x, y, r, u, colour) {
    ctx.strokeStyle = C.heartOff;
    ctx.lineWidth = 4;
    circle(x, y, r);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, u));
    ctx.stroke();
  }

  return { resize, draw, takeEvents, toLogical, badgeSpots, chipSpots, view, TOP_BAR };
}
