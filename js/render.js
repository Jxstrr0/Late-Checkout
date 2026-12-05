// Canvas renderer in the Crisp Gouache style (art board B1): a muted
// storybook palette, soft rounded shapes with no outlines, crisp edges and a
// faint paper grain, all drawn in code. Draws from sim state only.

import { W, H, TOP_BAR, BOTTOM_BAR, BUILDING, SHAFT } from './layout.js';
import { COLOURS, RULES, ENDLESS, HOTELS } from './config.js';
import { heartsShown, roomById, partyById, itemNeeded, canRoom, guestOf, isNoisy, deskCallers, undoOffer } from './sim.js';
import { lookFor } from './style.js';
import { wallColours, paperPattern, drawFloorStrip, doorPath, doorDetail, doorDecor, drawLobbyPiece, drawWallArt, drawSign, drawStringLights, drawSeasonSky, drawSeasonRoof, drawSeasonGround, drawMaggie, drawCartBody } from './style-draw.js';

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
  towel: '#8fbcc4',
  pillow: '#fbf7ef',
  bin: '#8a8f86',
  car: '#e9e4d8',
};
const FONT = '"Fraunces", Georgia, "Times New Roman", serif';

// Each hotel's own colours: walls, roof, floors and carpet.
export const LOOKS = {
  starlite: { wall: '#efdfc2', wallBand: '#f4e9d6', lobbyWall: '#e9d3af', roof: '#c96f5a', slab: '#8c6b52', carpet: '#b5584b' },
  marlow: { wall: '#ecd9d0', wallBand: '#f4e7e1', lobbyWall: '#e2c7ba', roof: '#7d5f8f', slab: '#6f5a66', carpet: '#7a5f8a' },
  stillwater: { wall: '#ead7b8', wallBand: '#f2e4cc', lobbyWall: '#d9bb93', roof: '#7d5439', slab: '#7a5a3e', carpet: '#5f7d6b' },
  larch: { wall: '#e4ddcc', wallBand: '#efe9dc', lobbyWall: '#d7cbb1', roof: '#5f7d6b', slab: '#6b5a48', carpet: '#9b5b45' },
  grand: { wall: '#f1e6d2', wallBand: '#f8f0e2', lobbyWall: '#e8d6b6', roof: '#4f86a0', slab: '#7a6045', carpet: '#8a3f45' },
};

// A faint paper grain over the whole scene. It never changes, so it is a
// still picture laid on top of the canvas (a <div> with a tiled background)
// rather than something painted again every frame: filling the whole screen
// with it 60 times a second was the most expensive part of drawing.
function grainLayer(canvas) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 40;
  }
  g.putImageData(img, 0, 0);
  const layer = document.createElement('div');
  layer.id = 'grain';
  layer.setAttribute('aria-hidden', 'true');
  // pointer-events:none lets every tap fall through to the canvas below.
  layer.style.cssText = `position:fixed;inset:0;pointer-events:none;opacity:0.32;background-image:url(${c.toDataURL()})`;
  canvas.after(layer);
  return layer;
}

// The look before anything is bought (js/style.js): every group's default.
const DEFAULT_LOOK = lookFor({ hotels: {} }, 'starlite');

export function createRenderer(canvas) {
  // The scene covers the whole canvas, so it needs no see-through pixels:
  // alpha:false lets the browser skip blending it with the page behind.
  let ctx = canvas.getContext('2d', { alpha: false }); // swapped briefly by portrait()
  // Styles: main.js hands over a function from hotel key to look. lookVersion
  // goes up whenever the look may have changed (for anything cached).
  let lookOf = () => DEFAULT_LOOK;
  let lookVersion = 0;
  let look = DEFAULT_LOOK;
  let tt = 0; // seconds, for the styles' small animations (0 with motion off)
  let signWidth = 160;
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };
  const grain = grainLayer(canvas);
  const pops = [];
  // Comfort settings: motion (off = no bounces, pulses or wobbles), larger
  // text (small labels drawn bigger), and colour shapes (each guest colour
  // also has a shape, on doors, guests and bags, for colour-blind players).
  const opts = { motion: true, bigText: false, shapes: false };
  const motion = () => opts.motion;
  let flash = 0; // queue-full flash timer

  // The camera: `base` fits the whole 390 x 844 screen; while the shop sheet
  // is open, focus() eases the view onto one part of the hotel (a logical
  // rect) shown in the space above the sheet. `view` is the live camera and
  // toLogical reads it, so taps land where things are drawn.
  const base = { scale: 1, ox: 0, oy: 0 };
  let focusOn = null;
  let lastDraw = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
    // Setting a canvas's size wipes it, even to the same size, so only do
    // it when the size really changed.
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    view.dpr = dpr;
    base.scale = Math.min(cw / W, ch / H);
    base.ox = (cw - W * base.scale) / 2;
    base.oy = (ch - H * base.scale) / 2;
    if (!focusOn) Object.assign(view, base);
    // The grain tile is 160 game pixels wide and starts at the scene's corner.
    grain.style.backgroundSize = `${160 * base.scale}px`;
    grain.style.backgroundPosition = `${base.ox}px ${base.oy}px`;
  }
  function cameraTarget() {
    if (!focusOn) return base;
    // Zoom within the game's own column (on a wide window it stays centred).
    const cw = W * base.scale;
    const { x, y, w, h, top, height, align } = focusOn;
    const sc = Math.min(cw / w, height / h, base.scale * 3);
    // A short rect sits on the bottom of the space when asked (the lobby
    // shows the floor above it rather than empty street below).
    const oy = align === 'bottom' ? top + height - 8 - (y + h) * sc : top + height / 2 - (y + h / 2) * sc;
    return { scale: sc, ox: base.ox + cw / 2 - (x + w / 2) * sc, oy };
  }
  // focus({ x, y, w, h }, { top, height }) in logical / CSS px; null = whole screen.
  function focus(rect, area) {
    focusOn = rect ? { ...rect, ...area } : null;
  }
  function moveCamera() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - (lastDraw || now)) / 1000);
    lastDraw = now;
    const tgt = cameraTarget();
    const k = motion() ? 1 - Math.exp(-dt * 9) : 1;
    for (const key of ['scale', 'ox', 'oy']) {
      view[key] += (tgt[key] - view[key]) * k;
      if (Math.abs(tgt[key] - view[key]) < 0.01) view[key] = tgt[key];
    }
  }

  const toLogical = (cx, cy) => ({ x: (cx - view.ox) / view.scale, y: (cy - view.oy) / view.scale });

  function takeEvents(s, events) {
    for (const e of events) {
      if (e.kind === 'pop') pops.push({ ...e, y: s.layout.floorY[e.f] - (e.f === 0 ? 96 : 118) - (e.lift || 0) * 22, age: 0 });
      if (e.kind === 'queueFull') flash = 0.4;
      if (e.kind === 'undo' && e.f != null) pops.push({ ...e, pts: 0, label: '\u21b6', colour: C.ink, y: s.layout.floorY[e.f] - 118, age: 0 });
      if (e.kind === 'critic') {
        const pct = Math.round(e.swing * 100);
        pops.push({ ...e, pts: 0, label: `\u2605 ${pct >= 0 ? '+' : ''}${pct}%`, colour: pct >= 0 ? C.money : C.heart, y: s.layout.floorY[e.f] - 140, age: -0.3 });
      }
      if (e.kind === 'delight') pops.push({ ...e, pts: 0, label: '+1 \u2665 floor', colour: C.heart, y: s.layout.floorY[e.f] - 140, age: 0 });
    }
  }

  function draw(s, ui, dt) {
    moveCamera();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (focusOn || view.scale !== base.scale) {
      // Zoomed: keep the picture inside the game's column.
      ctx.beginPath();
      ctx.rect(view.dpr * base.ox, view.dpr * base.oy, view.dpr * W * base.scale, view.dpr * H * base.scale);
      ctx.clip();
    }
    const k = view.dpr * view.scale;
    // When the screen isn't exactly the game's shape there are spare strips
    // beside or below the scene. Run the bottom bar's colour through them so
    // the bar reaches the edges of the screen instead of stopping short.
    const barTop = Math.floor(view.dpr * (view.oy + (H - BOTTOM_BAR) * view.scale));
    ctx.fillStyle = C.bar;
    ctx.fillRect(0, barTop, canvas.width, canvas.height - barTop);
    ctx.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    Object.assign(C, LOOKS[s.plan?.hotel] || LOOKS.starlite);
    look = lookOf(s.plan?.hotel || 'starlite') || DEFAULT_LOOK;
    tt = motion() ? performance.now() / 1000 : 0;
    const walls = wallColours(look);
    if (walls) Object.assign(C, walls);
    if (look.roof.colour) C.roof = look.roof.colour;
    if (look.carpet.colour) C.carpet = look.carpet.colour;
    drawSky(s);
    drawBuilding(s);
    for (const r of s.layout.rooms) drawRoom(s, r, ui);
    drawLobby(s);
    drawCar(s, false);
    drawParties(s, ui);
    const inCar = s.owner.lift && s.owner.lift.phase !== 'call';
    if (!inCar) drawCar(s, true);
    drawPorter(s);
    if (!inCar) drawOwner(s);
    else if (s.owner.lift.phase === 'ride') drawCar(s, true); // doors shut: she is out of sight
    else {
      // Stepping in or out, her cart is wider than the car: trim her to the
      // car's width so it doesn't poke out through the side of the building.
      ctx.save();
      ctx.beginPath();
      ctx.rect(SHAFT.x0 + 6, 0, SHAFT.x1 - SHAFT.x0 - 12, H);
      ctx.clip();
      drawOwner(s);
      ctx.restore();
    }
    drawBadges(s);
    drawPops(dt);
    drawSparks(dt);
    if (ui.hint) drawHand(ui.hint);
    if (ui.renovate) drawRenovateHud(s, ui.renovate);
    else {
      drawTopBar(s, dt);
      drawBottomBar(s, dt);
      drawUndo(s);
    }
    if (ui.drag?.active) {
      const dp = partyById(s, ui.drag.partyId);
      if (dp) drawParty(ui.drag.x, ui.drag.y - 14, dp, 1, true, 0);
    }
    ctx.restore();
    ctx.restore(); // the column clip
  }

  // ------------------------------------------------------------ scenery

  function drawSky() {
    ctx.fillStyle = '#f2d9a4';
    circle(326, 86, 26);
    ctx.fill();
    ctx.fillStyle = '#f4f2ec';
    rr(36, 80, 90, 18, 9);
    ctx.fill();
    rr(66, 72, 56, 18, 9);
    ctx.fill();
    drawSeasonSky(ctx, look.season.id, W, H, tt);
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
    drawSeasonRoof(ctx, look.season.id, x0, x1, top, top - 34);
    const sign = HOTELS[s.plan?.hotel]?.name || 'Test Hotel';
    signWidth = drawSign(ctx, look.sign.id, sign, 195, top - 4, FONT, tt);

    // Guest floors.
    const paper = paperPattern(ctx, look.paper.id, C.wall);
    for (let f = 1; f <= L.floors; f++) {
      ctx.fillStyle = C.wall;
      ctx.fillRect(x0, L.floorTop[f], SHAFT.x0 - x0, L.floorY[f] - L.floorTop[f]);
      if (paper) {
        ctx.fillStyle = paper;
        ctx.fillRect(x0, L.floorTop[f], SHAFT.x0 - x0, L.floorY[f] - L.floorTop[f]);
      }
      ctx.fillStyle = C.wallBand;
      wave(x0, SHAFT.x0, L.floorTop[f] + 40, 14);
    }
    // Lobby.
    ctx.fillStyle = C.lobbyWall;
    ctx.fillRect(x0, L.floorTop[0], SHAFT.x0 - x0, ground - L.floorTop[0]);
    const lobbyPaper = paperPattern(ctx, look.paper.id, C.lobbyWall);
    if (lobbyPaper) {
      ctx.fillStyle = lobbyPaper;
      ctx.fillRect(x0, L.floorTop[0], SHAFT.x0 - x0, ground - L.floorTop[0]);
    }
    ctx.fillStyle = C.wallBand;
    wave(x0, SHAFT.x0, L.floorTop[0] + 110, 18);
    drawLobbyDecor(s);
    // Lobby window (the desk and coffee bar take that wall in later hotels).
    if (s.stations?.has('desk') || s.stations?.has('coffee')) {
      ctx.fillStyle = '#c7d8d6';
      rr(196, L.floorTop[0] + 16, 54, 20, 6);
      ctx.fill();
    } else {
    ctx.fillStyle = '#c7d8d6';
    rr(36, L.floorTop[0] + 28, 104, 62, 10);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.fillRect(86, L.floorTop[0] + 28, 5, 62);
    ctx.fillRect(36, L.floorTop[0] + 57, 104, 5);
    }

    // Elevator shaft: cables, a call light per floor; the car is drawn later.
    ctx.fillStyle = C.shaft;
    ctx.fillRect(SHAFT.x0, top, SHAFT.x1 - SHAFT.x0, ground - top);
    ctx.fillStyle = C.shaftDark;
    ctx.fillRect(SHAFT.cx - 9, top, 2, ground - top);
    ctx.fillRect(SHAFT.cx + 7, top, 2, ground - top);
    // Elevator upgrades add brass trim to the shaft.
    const lift = s.upgrades?.elevator || 0;
    if (lift >= 1) {
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(SHAFT.x0, top, 3, ground - top);
      ctx.fillRect(SHAFT.x1 - 3, top, 3, ground - top);
    }
    for (let f = 0; f <= L.floors; f++) {
      const here = Math.abs(s.elevator.pos - f) < 0.05;
      ctx.fillStyle = here ? C.mustard : C.cream;
      circle(SHAFT.cx, L.floorTop[f] + 14, 5);
      ctx.fill();
    }
    // Floor slabs and lobby carpet.
    ctx.fillStyle = C.slab;
    for (let f = 1; f <= L.floors; f++) ctx.fillRect(x0, L.floorY[f] - 2, x1 - x0, 9);
    drawFloorStrip(ctx, look.carpet, x0, x1, ground, H - BOTTOM_BAR, C.carpet);
    drawSeasonGround(ctx, look.season.id, x0, x1, ground, W);
    // String lights along the eaves, over the top floor.
    drawStringLights(ctx, look.lights, x0 - 6, x1 + 6, top + 1, tt + 1.3);
  }

  function drawLobby(s) {
    const L = s.layout;
    const S = L.stations;
    // Discard bin.
    const B = S.bin.rect;
    ctx.fillStyle = C.bin;
    rr(B.x0 + 2, B.y0 + 6, B.x1 - B.x0 - 4, B.y1 - B.y0 - 6, 5);
    ctx.fill();
    ctx.fillStyle = '#6f746b';
    rr(B.x0, B.y0, B.x1 - B.x0, 8, 4);
    ctx.fill();
    ctx.fillRect(B.x0 + 9, B.y0 - 3, B.x1 - B.x0 - 18, 4);

    // Linen closet: towels above, pillows below.
    const T = S.towel.rect, P = S.pillow.rect;
    ctx.fillStyle = C.desk;
    rr(T.x0 - 4, T.y0 - 4, T.x1 - T.x0 + 8, P.y1 - T.y0 + 8, 8);
    ctx.fill();
    for (const [R, kind] of [[T, 'towel'], [P, 'pillow']]) {
      ctx.fillStyle = '#c99a72';
      rr(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0, 6);
      ctx.fill();
      item(kind, (R.x0 + R.x1) / 2 - 11, (R.y0 + R.y1) / 2 - 11, 22);
    }

    // Luggage rack.
    const R = S.rack.rect;
    ctx.fillStyle = C.slab;
    ctx.fillRect(R.x0, R.y0 + 6, 4, R.y1 - R.y0 - 6);
    ctx.fillRect(R.x1 - 4, R.y0 + 6, 4, R.y1 - R.y0 - 6);
    ctx.fillRect(R.x0 - 2, R.y0 + 2, R.x1 - R.x0 + 4, 5);
    ctx.fillRect(R.x0, R.y1 - 30, R.x1 - R.x0, 4);
    s.rack.slice(0, 4).forEach((b, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      bag(R.x0 + 7 + col * 20, R.y1 - 32 - row * 26 - 20, b.colour, 16);
    });
    if (s.rack.length > 4) text(`+${s.rack.length - 4}`, R.x1 - 2, R.y0 - 4, 12, C.ink, 'right', '700');
    drawExtraStations(s);
  }

  // Front desk, coffee bar, maintenance closet and kitchen pass, on the back wall.
  function drawExtraStations(s) {
    const S = s.layout.stations;
    const st = s.stations || new Set();
    const act = s.owner.action;
    const box = (R, colour) => {
      ctx.fillStyle = colour;
      rr(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0, 8);
      ctx.fill();
    };
    if (st.has('desk')) {
      const R = S.desk.rect, cx = (R.x0 + R.x1) / 2;
      box(R, C.desk);
      ctx.fillStyle = '#c99a72';
      rr(R.x0 + 4, R.y0 + 4, R.x1 - R.x0 - 8, R.y1 - R.y0 - 8, 6);
      ctx.fill();
      phone(cx, (R.y0 + R.y1) / 2 + 2, 26);
      const calls = deskCallers(s).length;
      if (calls) {
        const wob = motion() ? Math.sin(performance.now() / 70) * 2 : 0;
        ctx.fillStyle = C.heart;
        circle(R.x1 - 2 + wob, R.y0 + 2, 10);
        ctx.fill();
        text(String(calls), R.x1 - 2 + wob, R.y0 + 7, 13, C.cream, 'center', '800');
      }
      if (act?.kind === 'call') ring(cx, R.y0 - 2, 10, act.t / act.total, C.money);
    }
    if (st.has('coffee')) {
      const R = S.coffee.rect, cx = (R.x0 + R.x1) / 2;
      box(R, '#7d8f8a');
      ctx.fillStyle = '#5d6b67';
      rr(cx - 12, R.y0 + 6, 24, 14, 4);
      ctx.fill();
      item('coffee', cx - 11, R.y0 + 22, 22);
    }
    if (st.has('maintenance')) {
      const R = S.tools.rect, cx = (R.x0 + R.x1) / 2;
      box(R, '#8a7d6a');
      item('toolbox', cx - 13, (R.y0 + R.y1) / 2 - 13, 26);
    }
    if (st.has('kitchen')) {
      const R = S.kitchen.rect, cx = (R.x0 + R.x1) / 2;
      const k = s.kitchen;
      box(R, '#b5b9b0');
      ctx.fillStyle = '#e8e3d6';
      rr(R.x0 + 4, R.y0 + 4, R.x1 - R.x0 - 8, 24, 5);
      ctx.fill();
      // The pass: finished meals wait here.
      for (let i = 0; i < k.pass; i++) item('meal', R.x0 + 4 + i * 22, R.y0 + 4, 20);
      // The stove below: a ring while a meal cooks, dark during a power flicker.
      const stalled = k.stallAt != null && s.t >= k.stallAt && k.stallLeft > 0;
      ctx.fillStyle = stalled ? '#4e3d31' : '#6f746b';
      rr(R.x0 + 8, R.y1 - 30, R.x1 - R.x0 - 16, 24, 5);
      ctx.fill();
      if (k.cooking && !stalled) ring(cx, R.y1 - 18, 9, k.cooking.t / k.cooking.total, C.mustard);
      if (stalled) text('⚡', cx, R.y1 - 11, 16, C.mustard, 'center', '700');
      if (act?.kind === 'waitPass' || act?.kind === 'plate' || act?.kind === 'order') ring(R.x1 + 2, R.y0, 8, act.kind === 'waitPass' ? 0.5 : act.t / act.total, C.money);
    }
  }

  // The porter: a uniformed helper who carries bags on the back stairs.
  function drawPorter(s) {
    const P = s.porter;
    if (!P) return;
    const pos = posOf(s, P);
    if (!pos) return;
    const { x, y } = pos;
    ctx.fillStyle = '#3f5f6b';
    rr(x - 8, y - 40, 16, 26, 5);
    ctx.fill();
    ctx.fillRect(x - 6, y - 14, 5, 14);
    ctx.fillRect(x + 1, y - 14, 5, 14);
    ctx.fillStyle = C.skin;
    circle(x, y - 48, 8);
    ctx.fill();
    ctx.fillStyle = '#c8553d';
    rr(x - 8, y - 58, 16, 6, 2);
    ctx.fill();
    if (P.bag) bag(x + P.facing * 8 - 6, y - 26, P.bag.colour, 14);
  }

  function drawRoom(s, lr, ui) {
    const r = roomById(s, lr.id);
    const d = lr.door;
    const col = COLOURS[r.colour];
    const p = r.partyId && partyById(s, r.partyId);
    const dragging = ui.drag?.active || ui.selected;
    const dragParty = dragging && partyById(s, ui.drag?.active ? ui.drag.partyId : ui.selected);

    // Drop highlight while rooming a party.
    if (dragParty && canRoom(s, dragParty, r)) {
      const match = r.colour === dragParty.colour;
      const pulse = match && motion() ? 0.6 + 0.4 * Math.sin(performance.now() / 160) : 1;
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

    if (r.state === 'boarded') {
      // Boarded up until the room is bought back.
      ctx.fillStyle = '#b9a58c';
      rr(d.x0, d.y0, d.x1 - d.x0, d.y1 - d.y0, 9);
      ctx.fill();
      ctx.fillStyle = '#8c6b52';
      for (const [dy, tilt] of [[0.25, -0.12], [0.55, 0.1], [0.8, -0.06]]) {
        ctx.save();
        ctx.translate((d.x0 + d.x1) / 2, d.y0 + (d.y1 - d.y0) * dy);
        ctx.rotate(tilt);
        ctx.fillRect(-(d.x1 - d.x0) / 2 - 5, -6, d.x1 - d.x0 + 10, 12);
        ctx.restore();
      }
      text(r.id, d.x0 - 2, d.y0 - 7, 13, C.ink, 'left', '700');
      return;
    }

    // Door, in the hotel's door style (js/style-draw.js), and its decor.
    ctx.fillStyle = col;
    doorPath(ctx, d, look.door.id);
    ctx.fill();
    doorDetail(ctx, d, look.door.id);
    doorDecor(ctx, d, look.doorDecor.id, tt);
    if (opts.shapes) {
      // The colour's shape sits in the top panel, or lower down when the
      // door style or a wreath fills the top.
      const dh = d.y1 - d.y0;
      const low = ['arch', 'porthole', 'transom'].includes(look.door.id) || look.doorDecor.id === 'wreath';
      colourShape(r.colour, (d.x0 + d.x1) / 2, low ? d.y0 + dh * 0.62 : d.y0 + 8 + (dh - 24) / 4, 9, 'rgba(246,239,224,0.9)');
    }

    // Dirty room: dusty overlay.
    if (r.state === 'dirty') {
      ctx.fillStyle = 'rgba(92,74,59,0.35)';
      doorPath(ctx, d, look.door.id);
      ctx.fill();
      ctx.fillStyle = 'rgba(246,239,224,0.55)';
      for (const [dx, dy, rad] of [[12, 30, 6], [40, 52, 8], [20, 80, 5], [46, 92, 4]]) {
        circle(d.x0 + dx * ((d.x1 - d.x0) / 64), d.y0 + dy * ((d.y1 - d.y0) / 112), rad);
        ctx.fill();
      }
    }

    // Room stars along the bottom of the door, and each star repairs the
    // room's look: no stars means a peeling door and a crooked number; two
    // add a brass kick plate; three, a warm wall lamp.
    const stars = s.upgrades?.stars?.[r.id] || 0;
    if (stars === 0) {
      ctx.fillStyle = 'rgba(246,239,224,0.35)';
      ctx.beginPath();
      ctx.moveTo(d.x1, d.y0 + 14);
      ctx.lineTo(d.x1 - 12, d.y0 + 20);
      ctx.lineTo(d.x1 - 4, d.y0 + 30);
      ctx.lineTo(d.x1, d.y0 + 26);
      ctx.fill();
    }
    if (stars >= 2) {
      ctx.fillStyle = 'rgba(214,164,65,0.75)';
      rr(d.x0 + 4, d.y1 - 18, d.x1 - d.x0 - 8, 14, 4);
      ctx.fill();
    }
    if (stars >= 3) {
      const lx = d.x1 + 12, ly = d.y0 + 4;
      ctx.fillStyle = 'rgba(251,233,183,0.45)';
      circle(lx, ly, 11);
      ctx.fill();
      ctx.fillStyle = '#fbe9b7';
      rr(lx - 4, ly - 6, 8, 10, 3);
      ctx.fill();
    }
    for (let i = 0; i < stars; i++) star(lr.x + (i - (stars - 1) / 2) * 13, d.y1 - 11, 5, C.cream);

    // Room number (crooked until the room has a star) and colour multiplier.
    if (stars === 0 && s.upgrades) {
      ctx.save();
      ctx.translate(d.x0 - 2, d.y0 - 7);
      ctx.rotate(0.12);
      text(r.id, 0, 0, 13, C.ink, 'left', '700');
      ctx.restore();
    } else text(r.id, d.x0 - 2, d.y0 - 7, 13, C.ink, 'left', '700');
    if (r.mult > 1) {
      ctx.fillStyle = C.cream;
      circle(d.x0 + 4, d.y0 + 6, 13);
      ctx.fill();
      text(`x${r.mult}`, d.x0 + 4, d.y0 + 11, 13, C.ink, 'center', '700');
    }

    // A breakdown: its icon on a red tag in the middle of the door.
    if (r.broken) {
      const cx = lr.x, cy = d.y0 + (d.y1 - d.y0) * 0.45;
      ctx.fillStyle = C.heart;
      circle(cx, cy, 14);
      ctx.fill();
      item(r.broken, cx - 10, cy - 10, 20);
      if (s.owner.action?.kind === 'fix' && s.owner.action.targetId === r.id) ring(cx, cy, 17, s.owner.action.t / s.owner.action.total, C.money);
    }

    // Status bubble on the door's top corner (icons only); hearts above the door.
    const bx = d.x1 - 2, by = d.y0 + 4;
    const acting = s.owner.action;
    if (r.state === 'dirty') {
      bubble(bx, by);
      if (acting?.kind === 'clean' && acting.targetId === r.id) ring(bx, by, 12, acting.t / acting.total, C.money);
      else sparkle(bx, by, C.barSoft);
    } else if (p) {
      if (p.state === 'awaitBags' || (p.state === 'toRoom' && p.bagsLeft > 0)) {
        bubble(bx, by);
        bag(bx - 9, by - 10, p.colour, 18);
      } else if (p.state === 'request') {
        bubble(bx, by);
        item(p.want, bx - 12, by - 12, 24);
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
      hearts(lr.x, d.y0 - 27, heartsShown(p), 0.85);
      if (p.state === 'request' && p.want && ['wakeup', 'late'].includes(p.want)) phone(d.x0 - 14, d.y1 - 14, 16);
      // Who is inside matters to the neighbours: noise, a light sleeper, a VIP.
      const g = guestOf(p);
      const mx = d.x1 + 13, my = d.y1 - 16;
      if (isNoisy(s, r.id)) noise(mx, my);
      else if (g.lightSleeper) { ctx.fillStyle = '#9b8fc0'; rr(mx - 9, my - 3, 18, 6, 3); ctx.fill(); }
      else if (g.vip) crown(mx, my);
    }
  }

  function noise(x, y) {
    ctx.strokeStyle = C.carpet;
    ctx.lineWidth = 2;
    for (const r of [5, 9, 13]) {
      ctx.beginPath();
      ctx.arc(x - 8, y, r, -0.6, 0.6);
      ctx.stroke();
    }
  }

  // ------------------------------------------------------------ people

  // The hotel visibly improves as it is renovated. Lobby tiers add a rug, a
  // plant and a pendant lamp; an unrenovated lobby has a water stain.
  function drawLobbyDecor(s) {
    const L = s.layout;
    const g = L.floorY[0], top = L.floorTop[0];
    const tier = s.upgrades?.lobby || 0;
    if (tier === 0) {
      ctx.fillStyle = 'rgba(140,107,82,0.16)';
      ctx.beginPath();
      ctx.ellipse(250, top + 14, 26, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(262, top + 24, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tier >= 1) {
      ctx.fillStyle = C.carpet;
      ctx.globalAlpha = 0.55;
      rr(24, g - 6, 140, 8, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (tier >= 2) {
      ctx.fillStyle = '#c96f5a';
      ctx.beginPath();
      ctx.moveTo(146, g);
      ctx.lineTo(142, g - 16);
      ctx.lineTo(160, g - 16);
      ctx.lineTo(156, g);
      ctx.fill();
      ctx.fillStyle = '#7fa287';
      for (const [dx, dy, a] of [[-6, -26, -0.4], [0, -32, 0], [6, -26, 0.4]]) {
        ctx.beginPath();
        ctx.ellipse(151 + dx, g - 4 + dy + 10, 5, 11, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Styles: wall art (above the desk once the back wall has stations,
    // else beside the window) and a piece in the free corner under the
    // linen closet.
    const backWall = s.stations?.has('desk') || s.stations?.has('coffee') || s.stations?.has('maintenance');
    if (backWall) drawWallArt(ctx, look.art.id, 70, top + 21, 34, 26, tt);
    else drawWallArt(ctx, look.art.id, 168, top + 54, 30, 36, tt);
    drawLobbyPiece(ctx, look.lobbyPiece.id, 223, g, tt);
    if (tier >= 3) {
      ctx.fillStyle = C.slab;
      ctx.fillRect(196 + 26, top, 2, 14);
      ctx.fillStyle = '#fbe9b7';
      ctx.beginPath();
      ctx.moveTo(213, top + 22);
      ctx.lineTo(237, top + 22);
      ctx.lineTo(231, top + 12);
      ctx.lineTo(219, top + 12);
      ctx.fill();
    }
  }

  function posOf(s, m) {
    const L = s.layout;
    const lerpFloor = (pos) => {
      const f0 = Math.floor(pos), u = pos - f0;
      return f0 >= L.floors ? L.floorY[L.floors] : L.floorY[f0] + (L.floorY[f0 + 1] - L.floorY[f0]) * u;
    };
    if (m.lift && m.lift.phase !== 'call') return { x: L.shaftX, y: lerpFloor(s.elevator.pos), inCar: true };
    if (m.climb) return null; // guests take the back stairs, out of sight
    return { x: m.x, y: L.floorY[m.f] };
  }

  function carY(s) {
    const L = s.layout;
    const pos = s.elevator.pos, f0 = Math.floor(pos), u = pos - f0;
    return f0 >= L.floors ? L.floorY[L.floors] : L.floorY[f0] + (L.floorY[f0 + 1] - L.floorY[f0]) * u;
  }

  function drawCar(s, front) {
    const y = carY(s);
    const w = SHAFT.x1 - SHAFT.x0 - 12, h = 78;
    const x0 = SHAFT.x0 + 6;
    if (!front) {
      ctx.fillStyle = (s.upgrades?.elevator || 0) >= 2 ? '#efe0b8' : C.car;
      rr(x0, y - h, w, h, 6);
      ctx.fill();
      ctx.fillStyle = C.shaftDark;
      ctx.fillRect(x0, y - h - 4, w, 5);
      return;
    }
    // Closed doors. While she boards or steps out they are left off (open).
    const dw = w / 2;
    ctx.fillStyle = look.lift.colour;
    ctx.fillRect(x0, y - h, dw, h);
    ctx.fillRect(x0 + w - dw, y - h, dw, h);
    ctx.fillStyle = C.shaftDark;
    ctx.fillRect(x0 + dw - 1, y - h, 2, h);
  }

  function drawParties(s, ui) {
    for (const p of s.parties) {
      if (ui.drag?.active && ui.drag.partyId === p.id) continue;
      const visible = ['arriving', 'lobby', 'toRoom', 'leaving'].includes(p.state);
      if (!visible) continue;
      const pos = posOf(s, p);
      if (!pos) continue;
      const { x, y } = pos;
      if (ui.selected === p.id) {
        ctx.fillStyle = C.cream;
        rr(x - 20, y - 60, 40, 62, 14);
        ctx.fill();
      }
      drawParty(x, y, p, p.state === 'leaving' ? 0.55 : 1, false, s.t + p.id);
      if (p.state === 'lobby' || p.state === 'arriving') hearts(x, y - 66, heartsShown(p), 0.5);
    }
  }

  // A party: one to four figures in the party colour, with a mark for the type
  // (the critic passes for a tourist until checkout).
  function drawParty(x, y, p, alpha, lifted, phase) {
    const type = guestOf(p).looksLike || p.type;
    const n = p.size || 1;
    const kids = type === 'family' ? n - 2 : 0;
    const spread = n > 1 ? 7 : 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = n - 1; i >= 0; i--) {
      const fx = x + (i - (n - 1) / 2) * spread * 1.4;
      const small = i >= n - kids;
      drawGuest(fx, y, p.colour, 1, lifted && i === 0, phase + i, small ? 0.68 : 1, type);
    }
    ctx.restore();
    // Type marks drawn once per party.
    ctx.save();
    ctx.globalAlpha = alpha;
    const hx = x - ((n - 1) / 2) * spread * 1.4, hy = y - 48;
    if (type === 'honeymooners') heart(x, y - 66, 6, C.heart);
    if (type === 'vip') crown(hx, hy - 14);
    ctx.restore();
  }

  function crown(x, y) {
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4);
    ctx.lineTo(x - 8, y - 4);
    ctx.lineTo(x - 4, y);
    ctx.lineTo(x, y - 6);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x + 8, y - 4);
    ctx.lineTo(x + 8, y + 4);
    ctx.closePath();
    ctx.fill();
  }

  // A guest: big round head, hair cap, dot eyes, rosy cheeks, a soft body in
  // the party colour, and a mark for the type.
  function drawGuest(x, y, colourKey, alpha = 1, lifted = false, phase = 0, scale = 1, type = 'tourist') {
    const col = COLOURS[colourKey] || C.barSoft;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(60,40,30,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + (lifted ? 18 : 1), 13 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = motion() ? Math.sin(phase * 9) * 0.8 : 0;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#5c4535';
    rr(-8, -15, 6, 15, 2);
    ctx.fill();
    rr(2, -15, 6, 15, 2);
    ctx.fill();
    if (type === 'backpacker') {
      ctx.fillStyle = '#8a6a4a';
      rr(-17, -38 + bob, 10, 22, 4);
      ctx.fill();
    }
    ctx.fillStyle = col;
    rr(-12, -40 + bob, 24, 29, 11);
    ctx.fill();
    if (type === 'business') {
      ctx.fillStyle = '#3f4652';
      ctx.fillRect(-2, -38 + bob, 4, 15);
      ctx.fillStyle = '#5c4535';
      rr(11, -19, 12, 9, 2);
      ctx.fill();
    }
    if (opts.shapes) colourShape(colourKey, 0, -18 + bob, 5, 'rgba(246,239,224,0.92)');
    const hy = -52 + bob;
    ctx.fillStyle = C.skin;
    circle(0, hy, 12);
    ctx.fill();
    ctx.fillStyle = type === 'retirees' ? '#d9d4cc' : C.guestHair;
    ctx.beginPath();
    ctx.arc(0, hy - 1, 12, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(0, hy - 6, -11.4, hy - 4);
    ctx.fill();
    ctx.fillStyle = C.ink;
    circle(-4.2, hy + 1, 1.6);
    ctx.fill();
    circle(4.2, hy + 1, 1.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(217,120,110,0.45)';
    circle(-7, hy + 5, 2.6);
    ctx.fill();
    circle(7, hy + 5, 2.6);
    ctx.fill();
    if (type === 'tourist') {
      ctx.fillStyle = '#efe2c4';
      ctx.beginPath();
      ctx.ellipse(0, hy - 9, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      rr(-8, hy - 18, 16, 10, 4);
      ctx.fill();
    } else if (type === 'tourGroup') {
      ctx.fillStyle = C.carpet;
      ctx.beginPath();
      ctx.arc(0, hy - 4, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(0, hy - 6, 14, 3);
    } else if (type === 'lightSleeper') {
      ctx.fillStyle = '#9b8fc0';
      rr(-11, hy - 6, 22, 5, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Maggie (sketch M1): auburn top bun, big round glasses, mustard cardigan
  // over a cream tee, rolled jeans, white sneakers, big head on a slim body.
  function drawOwner(s) {
    const o = s.owner;
    const { x, y } = posOf(s, o);
    const walking = o.path.length > 0 && !o.lift;
    const bob = walking ? Math.abs(Math.sin(s.t * 10)) * 1.5 : 0;
    const step = walking ? Math.sin(s.t * 10) * 1.5 : 0;
    ctx.fillStyle = 'rgba(60,40,30,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 14, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Maggie herself, in the outfit picked in the shop (js/style-draw.js).
    drawMaggie(ctx, x, y, look, { facing: o.facing, bob, step });
    const hy = y - 56 - bob;
    // Service cart in front of her.
    const cx = x + o.facing * 24;
    ctx.fillStyle = C.slab;
    ctx.fillRect(Math.min(x + o.facing * 10, cx), y - 30, Math.abs(cx - x - o.facing * 10), 3);
    drawCartBody(ctx, look.cart, cx - 14, y - 13, 28, 5);
    ctx.fillStyle = C.ink;
    circle(cx - 8, y - 3, 3);
    ctx.fill();
    circle(cx + 8, y - 3, 3);
    ctx.fill();
    o.carry.forEach((it, i) => item(it.kind, cx - 13 + i * 13, y - 26 - (i % 2) * 2, 13, it.colour));
    // Work in progress.
    if (o.action && o.action.kind !== 'clean' && o.action.total < Infinity) ring(x, hy - 30, 8, o.action.t / o.action.total, C.money);
  }

  // ------------------------------------------------------------ queue badges

  function badgeSpots(s) {
    const L = s.layout;
    const counts = {};
    return s.queue.map((j, i) => {
      const t = j.target;
      const key = t.kind === 'room' ? t.id : t.kind === 'linen' ? t.item : t.kind;
      const n = (counts[key] = (counts[key] || 0) + 1) - 1;
      let x, y;
      if (t.kind === 'room') {
        const lr = L.rooms.find((r) => r.id === t.id);
        x = lr.door.x0 - 15;
        y = lr.door.y0 + 36 + n * 27;
      } else if (t.kind === 'linen') {
        const R = L.stations[t.item].rect;
        x = R.x0 - 16 - n * 26;
        y = (R.y0 + R.y1) / 2;
      } else if (t.kind === 'party') {
        const p = partyById(s, t.id);
        x = (p ? p.x : 100) + 14;
        y = L.floorY[0] - 92;
      } else {
        const st = L.stations[t.kind];
        x = st.x + n * 26;
        y = st.rect.y0 - 22;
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

  // Renovation view: cash, keys and the Shop button on top, and a small
  // round "+" on everything that can be bought or styled: gold when an
  // upgrade there is affordable, cream when there is more to buy, a soft
  // tick when its upgrades are all bought (it still opens the styles).
  // While the shop sheet is open the HUD steps aside and the picked room
  // gets a glow.
  function renoSpots(s) {
    const L = s.layout;
    const g = L.floorY[0], top = L.floorTop[0];
    const spots = [];
    for (const lr of L.rooms) {
      const r = roomById(s, lr.id);
      spots.push({ x: lr.door.x1 - 2, y: lr.door.y0 + 3, target: r.state === 'boarded' ? { kind: 'room', id: lr.id } : { kind: 'star', id: lr.id } });
    }
    spots.push({ x: 30, y: top + 18, target: { kind: 'lobby' } });
    spots.push({ x: SHAFT.cx, y: top + 40, target: { kind: 'elevator' } });
    if (s.stations?.has('kitchen')) spots.push({ x: L.stations.kitchen.rect.x1 - 4, y: L.stations.kitchen.rect.y0 + 4, target: { kind: 'kitchen' } });
    spots.push({ x: s.owner.x, y: L.floorY[s.owner.f] - 92, target: { kind: 'gear' } });
    spots.push({ x: 195 + signWidth / 2 + 2, y: BUILDING.top - 24, target: { kind: 'outside' } });
    return spots;
  }

  function plusBadge(x, y, state) {
    const pulse = state === 'afford' && motion() ? 1 + 0.08 * Math.sin(performance.now() / 260) : 1;
    const r = 11 * pulse;
    ctx.fillStyle = 'rgba(60,40,30,0.22)';
    circle(x + 0.5, y + 1.5, r);
    ctx.fill();
    if (state === 'afford') {
      ctx.fillStyle = 'rgba(214,164,65,0.35)';
      circle(x, y, r + 4);
      ctx.fill();
    }
    ctx.fillStyle = state === 'afford' ? C.mustard : state === 'done' ? '#ece2d0' : C.cream;
    circle(x, y, r);
    ctx.fill();
    ctx.strokeStyle = state === 'done' ? C.barSoft : C.ink;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (state === 'done') {
      ctx.moveTo(x - 4.5, y + 0.5);
      ctx.lineTo(x - 1.2, y + 3.8);
      ctx.lineTo(x + 4.8, y - 3.5);
    } else {
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawRenovateHud(s, R) {
    const L = s.layout;
    if (R.sheet) {
      // The thing being shopped for glows.
      const t = R.sheet;
      const lr = (t.kind === 'star' || t.kind === 'room') && L.rooms.find((r) => r.id === t.id);
      if (lr) {
        const d = lr.door;
        ctx.strokeStyle = C.mustard;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(performance.now() / 300);
        rr(d.x0 - 6, d.y0 - 6, d.x1 - d.x0 + 12, d.y1 - d.y0 + 6, 13);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      return;
    }
    // Cash, gold keys and the Shop button.
    ctx.fillStyle = C.cream;
    rr(10, 12, 150, 40, 20);
    ctx.fill();
    text(`$${R.cash.toLocaleString('en-CA')}`, 85, 39, 20, C.ink, 'center', '800');
    ctx.fillStyle = C.cream;
    rr(166, 12, 92, 40, 20);
    ctx.fill();
    keyGlyph(190, 32, '#b8862c');
    text(String(R.keys), 220, 39, 19, C.ink, 'center', '800');
    ctx.fillStyle = C.mustard;
    rr(264, 12, 116, 40, 20);
    ctx.fill();
    shopIcon(290, 32);
    text('Shop', 334, 39, 18, C.ink, 'center', '800');
    for (const sp of renoSpots(s)) plusBadge(sp.x, sp.y, R.badge(sp.target));
    ctx.fillStyle = C.bar;
    ctx.fillRect(0, H - BOTTOM_BAR, W, BOTTOM_BAR);
  }

  // A little shop awning.
  function shopIcon(x, y) {
    ctx.fillStyle = C.ink;
    rr(x - 9, y - 2, 18, 11, 2);
    ctx.fill();
    ctx.fillStyle = C.mustard;
    rr(x - 3, y + 2, 6, 7, 1);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? C.cream : C.heart;
      ctx.beginPath();
      ctx.moveTo(x - 11 + i * 5.5, y - 3);
      ctx.lineTo(x - 11 + (i + 1) * 5.5, y - 3);
      ctx.lineTo(x - 11 + (i + 1) * 5.5, y - 9);
      ctx.lineTo(x - 11 + i * 5.5 + 1.5, y - 9);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 11 + i * 5.5 + 2.75, y - 3, 2.75, 0, Math.PI);
      ctx.fill();
    }
  }

  // Top bar: a pause button, the clock with a ring that drains, and the
  // score with a track that fills toward a goal flag and an expert key.
  const bar = { tier: 0, bump: 0, shown: 0, shift: null };
  function drawTopBar(s, dt) {
    if (bar.shift !== s) Object.assign(bar, { shift: s, tier: s.goal && s.score >= s.goal ? (s.score >= s.expert ? 2 : 1) : 0, bump: 0, shown: s.score });
    // Pause.
    ctx.fillStyle = C.cream;
    circle(30, 32, 22);
    ctx.fill();
    ctx.fillStyle = C.ink;
    rr(22, 22, 6, 20, 2.5);
    ctx.fill();
    rr(32, 22, 6, 20, 2.5);
    ctx.fill();

    // Clock.
    ctx.fillStyle = C.cream;
    rr(58, 10, 92, 44, 22);
    ctx.fill();
    const late = !s.endless && s.clock < 15 && s.clock > 0;
    const total = s.plan?.length || 0;
    const left = s.endless ? 1 : total > 0 ? Math.max(0, Math.min(1, s.clock / total)) : 1;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e6d8c4';
    ctx.beginPath();
    ctx.arc(80, 32, 11, 0, Math.PI * 2);
    ctx.stroke();
    if (left > 0.002) {
      ctx.strokeStyle = late ? C.heart : C.mustard;
      ctx.beginPath();
      ctx.arc(80, 32, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      ctx.stroke();
    }
    const shown = s.endless ? Math.floor(s.clock) : Math.ceil(s.clock); // endless counts up
    const m = Math.floor(shown / 60), sec = shown % 60;
    const pulse = late && motion() ? 1 + 0.06 * Math.max(0, Math.sin(s.clock * Math.PI * 2)) : 1;
    ctx.save();
    ctx.translate(120, 33);
    ctx.scale(pulse, pulse);
    text(`${m}:${String(sec).padStart(2, '0')}`, 0, 7, 20, late ? C.heart : C.ink, 'center', '800');
    ctx.restore();

    // Score: the number rolls toward the real score.
    bar.shown += (s.score - bar.shown) * Math.min(1, (dt || 1) * 10);
    if (Math.abs(s.score - bar.shown) < 1) bar.shown = s.score;
    const x0 = 158, x1 = 382;
    ctx.fillStyle = C.cream;
    rr(x0, 10, x1 - x0, 44, 22);
    ctx.fill();
    bar.bump = Math.max(0, bar.bump - (dt || 0) * 2.5);
    const swell = motion() ? 1 + 0.18 * Math.sin(bar.bump * Math.PI) : 1;
    ctx.save();
    ctx.translate(172, 29);
    ctx.scale(swell, swell);
    const v = Math.round(Math.max(bar.shown, -99999));
    text(`${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('en-CA')}`, 0, 0, 18, s.score < 0 ? C.heart : C.ink, 'left', '800');
    ctx.restore();
    if (s.endless) {
      drawLives(s);
      return;
    }
    if (!s.goal) return;
    const tier = s.score >= s.expert ? 2 : s.score >= s.goal ? 1 : 0;
    if (tier > bar.tier) {
      bar.bump = 1;
      pops.push({ x: 270, y: 96, pts: 0, age: -0.05, big: true, label: tier === 2 ? 'Expert score!' : 'Goal reached!', colour: tier === 2 ? '#b8862c' : C.money });
      const sx = markX(s, tier === 2 ? s.expert : s.goal);
      for (let i = 0; i < 12; i++) sparks.push({ x: sx, y: 41.5, a: (i / 12) * Math.PI * 2, age: 0, colour: tier === 2 ? C.mustard : C.money });
    }
    bar.tier = tier;
    const next = tier === 0 ? `goal $${s.goal.toLocaleString('en-CA')}` : tier === 1 ? `expert $${s.expert.toLocaleString('en-CA')}` : 'expert ✓';
    text(next, 368, 27, 11, tier === 2 ? '#b8862c' : C.barSoft, 'right', '700');
    drawScoreBar(s, 172, 196, 37, 9);
  }

  const sparks = [];
  function drawSparks(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age > 0.6) { sparks.splice(i, 1); continue; }
      const r = 8 + p.age * 44;
      ctx.globalAlpha = 1 - p.age / 0.6;
      ctx.fillStyle = p.colour;
      circle(p.x + Math.cos(p.a) * r, p.y + Math.sin(p.a) * r, 2.8 * (1 - p.age));
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  const markX = (s, v) => 172 + (196 * v) / (s.expert * 1.12);

  // Endless mode: three walkouts end the shift, drawn as small doors that
  // close one by one.
  function drawLives(s) {
    const n = ENDLESS.walkouts;
    text('walkouts', 262, 46, 11, C.barSoft, 'left', '700');
    for (let i = 0; i < n; i++) {
      const x = 318 + i * 20, y = 34;
      const open = i < s.endless.lives;
      ctx.fillStyle = open ? C.heart : '#d8cab4';
      rr(x, y, 13, 17, 3);
      ctx.fill();
      ctx.fillStyle = open ? C.cream : '#b9a990';
      circle(x + 10, y + 9, 1.4);
      ctx.fill();
      if (!open) {
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 3);
        ctx.lineTo(x + 11, y + 14);
        ctx.moveTo(x + 11, y + 3);
        ctx.lineTo(x + 2, y + 14);
        ctx.stroke();
      }
    }
  }

  // The score track, with a flag at the goal and a key at expert that
  // light up when they are passed.
  function drawScoreBar(s, bx, bw, by, bh) {
    const max = s.expert * 1.12;
    ctx.fillStyle = '#e9dcc6';
    rr(bx, by, bw, bh, bh / 2);
    ctx.fill();
    const fill = Math.max(0, Math.min(1, bar.shown / max));
    if (fill > 0) {
      ctx.fillStyle = s.score >= s.expert ? C.mustard : s.score >= s.goal ? C.money : '#93b39a';
      rr(bx, by, Math.max(bh, bw * fill), bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      rr(bx + 3, by + 1.5, Math.max(0, bw * fill - 6), 2.5, 1.25);
      ctx.fill();
    }
    const cy = by + bh / 2;
    // Goal flag.
    const gx = bx + (bw * s.goal) / max, got = s.score >= s.goal;
    ctx.fillStyle = got ? C.money : C.cream;
    circle(gx, cy, 9);
    ctx.fill();
    ctx.strokeStyle = got ? C.money : '#cdbfa9';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = got ? C.cream : C.ink;
    ctx.fillRect(gx - 3.5, cy - 5, 1.6, 10);
    ctx.beginPath();
    ctx.moveTo(gx - 2, cy - 5);
    ctx.lineTo(gx + 4.5, cy - 2.5);
    ctx.lineTo(gx - 2, cy);
    ctx.closePath();
    ctx.fill();
    // Expert key.
    const ex = bx + (bw * s.expert) / max, ok = s.score >= s.expert;
    ctx.fillStyle = ok ? C.mustard : C.cream;
    circle(ex, cy, 9);
    ctx.fill();
    ctx.strokeStyle = ok ? '#b8862c' : '#cdbfa9';
    ctx.stroke();
    keyGlyph(ex, cy, ok ? C.ink : '#b8862c');
  }

  function keyGlyph(x, y, colour) {
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x - 2.5, y, 2.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(x, y - 0.9, 5.5, 1.8);
    ctx.fillRect(x + 3.5, y, 1.6, 3);
  }

  // Cart slots: two big tiles, or a 2 x 2 grid of 44 px tiles once upgraded.
  function cartSlots(n) {
    const y0 = H - BOTTOM_BAR;
    if (n <= 2) return Array.from({ length: n }, (_, i) => ({ x: 16 + i * 70, y: y0 + 18, size: 62 }));
    return Array.from({ length: n }, (_, i) => ({ x: 16 + (i % 2) * 50, y: y0 + 4 + Math.floor(i / 2) * 48, size: 44 }));
  }

  let lastSlots = 2;
  function cartSlotAt(p) {
    const i = cartSlots(lastSlots).findIndex((c) => p.x >= c.x && p.x <= c.x + c.size && p.y >= c.y && p.y <= c.y + c.size);
    return i < 0 ? null : i;
  }

  function chipSpots() {
    return Array.from({ length: RULES.queueMax }, (_, i) => ({ x: 172 + i * 36, y: H - BOTTOM_BAR / 2, i }));
  }

  // Undo: a round button under the score for a few seconds after a rooming
  // or a bin drop, its ring running down with the time left.
  const UNDO = { x: 352, y: 98, r: 22 };
  let undoShown = false;
  function drawUndo(s) {
    const u = undoOffer(s);
    undoShown = !!u;
    if (!u) return;
    const left = 1 - (s.t - u.at) / RULES.undoWindow;
    const { x, y, r } = UNDO;
    ctx.fillStyle = 'rgba(60,40,28,0.18)';
    circle(x, y + 2, r);
    ctx.fill();
    ctx.fillStyle = C.cream;
    circle(x, y, r);
    ctx.fill();
    ring(x, y, r - 3, left, C.mustard);
    // The undo arrow: a hook that comes back round, its head pointing left.
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 5);
    ctx.lineTo(x + 1, y - 5);
    ctx.arc(x + 1, y + 2, 7, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x - 5, y + 9);
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 5);
    ctx.lineTo(x - 5, y - 11);
    ctx.lineTo(x - 5, y + 1);
    ctx.closePath();
    ctx.fill();
  }
  const undoAt = (p) => undoShown && (p.x - UNDO.x) ** 2 + (p.y - UNDO.y) ** 2 <= (UNDO.r + 4) ** 2;

  function drawBottomBar(s, dt) {
    const y0 = H - BOTTOM_BAR;
    ctx.fillStyle = C.bar;
    ctx.fillRect(0, y0, W, BOTTOM_BAR);
    // Cart slots.
    lastSlots = s.rules.cartSlots;
    cartSlots(lastSlots).forEach((c, i) => {
      const b = s.owner.carry[i];
      const k = c.size / 62;
      ctx.fillStyle = b ? C.cream : C.barSoft;
      rr(c.x, c.y, c.size, c.size, 16 * k);
      ctx.fill();
      if (b) {
        item(b.kind, c.x + 15 * k, c.y + 12 * k, 32 * k, b.colour);
        if (b.kind === 'bag' && k === 1) text(b.roomId, c.x + 31, c.y + 58, 11, C.ink, 'center', '700');
        if (!itemNeeded(s, b)) {
          // Nobody needs it: it is waiting for the bin.
          ctx.strokeStyle = C.heart;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(c.x + c.size - 18, c.y + 8);
          ctx.lineTo(c.x + c.size - 6, c.y + 20);
          ctx.moveTo(c.x + c.size - 6, c.y + 8);
          ctx.lineTo(c.x + c.size - 18, c.y + 20);
          ctx.stroke();
        }
      }
    });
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
      const t = j.target;
      const colour = t.kind === 'room' ? COLOURS[roomById(s, t.id).colour] : t.kind === 'linen' ? C[t.item] : t.kind === 'bin' ? C.bin : C.slab;
      ctx.fillStyle = colour;
      circle(c.x, c.y - 16, 6);
      ctx.fill();
      text(String(c.i + 1), c.x, c.y + 6, 15, C.ink, 'center', '800');
    }
  }

  // Tutorial hint: a hand that taps a target, or drags from one place to another.
  function drawHand(h) {
    // With Motion off the hand holds still: at the start of a drag, or on the target.
    const t = motion() ? (performance.now() / 1000) % 1.8 : 0.25;
    let x, y, press;
    if (h.kind === 'drag') {
      const u = Math.min(1, Math.max(0, (t - 0.3) / 1.1));
      const e = u * u * (3 - 2 * u);
      x = h.from.x + (h.to.x - h.from.x) * e;
      y = h.from.y + (h.to.y - h.from.y) * e;
      press = t > 0.2 && t < 1.5;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(h.from.x, h.from.y);
      ctx.lineTo(h.to.x, h.to.y);
      ctx.stroke();
      ctx.restore();
    } else {
      ({ x, y } = h.at);
      press = t % 0.9 < 0.3;
      ctx.save();
      ctx.globalAlpha = motion() ? 0.5 * (1 - (t % 0.9) / 0.9) : 0;
      ctx.strokeStyle = C.mustard;
      ctx.lineWidth = 4;
      circle(x, y, 14 + 22 * ((t % 0.9) / 0.9));
      ctx.stroke();
      ctx.restore();
    }
    // A simple pointing hand, fingertip at (x, y).
    const k = press ? 0.92 : 1;
    ctx.save();
    ctx.translate(x, y + (press ? 2 : 8));
    ctx.scale(k, k);
    ctx.fillStyle = C.cream;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(0, -6, 5, 0);
    ctx.lineTo(5, 18);
    ctx.quadraticCurveTo(16, 14, 18, 24);
    ctx.lineTo(18, 38);
    ctx.quadraticCurveTo(10, 50, -4, 46);
    ctx.quadraticCurveTo(-14, 40, -16, 26);
    ctx.quadraticCurveTo(-12, 20, -5, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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
      if (p.age < 0) { ctx.restore(); continue; }
      ctx.globalAlpha = Math.min(1, 2 * (1.2 - p.age));
      const size = p.big ? 24 : p.tip ? 22 : p.chain ? 18 : 16;
      let label = p.label || (p.pts > 0 ? `+${p.pts}` : `${p.pts}`);
      if (p.chain) label = `x${p.chain} ${label}`;
      const colour = p.colour || (p.pts < 0 ? C.heart : p.chain ? C.ink : p.fast ? '#4f86a0' : C.money);
      const lift = motion() ? p.age * 30 : 0;
      const pop = motion() && p.age < 0.15 ? 0.7 + 2 * p.age : 1;
      ctx.translate(p.x, p.y - lift);
      ctx.scale(pop, pop);
      text(label, 0, 0, size, colour, 'center', '800', C.cream);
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
    if (opts.bigText && size < 18) size = Math.round(size * 1.25);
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
  // Colour shapes: plum diamond, terracotta triangle, sage circle, blue square.
  function colourShape(key, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (key === 'plum') {
      ctx.moveTo(x, y - r * 1.15);
      ctx.lineTo(x + r * 0.9, y);
      ctx.lineTo(x, y + r * 1.15);
      ctx.lineTo(x - r * 0.9, y);
    } else if (key === 'terracotta') {
      ctx.moveTo(x, y - r * 1.05);
      ctx.lineTo(x + r * 1.05, y + r * 0.8);
      ctx.lineTo(x - r * 1.05, y + r * 0.8);
    } else if (key === 'sage') ctx.arc(x, y, r * 0.95, 0, Math.PI * 2);
    else ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    ctx.closePath();
    ctx.fill();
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
    if (opts.shapes && COLOURS[colourKey]) colourShape(colourKey, x + size / 2, y + size * 0.6, size * 0.22, 'rgba(246,239,224,0.92)');
    void label;
  }
  // Cart items: bags in their party's colour, towels and pillows.
  function item(kind, x, y, size, colourKey) {
    if (kind === 'bag') return bag(x, y, colourKey, size);
    if (EXTRA_ITEMS[kind]) return EXTRA_ITEMS[kind](x, y, size);
    if (kind === 'towel') {
      ctx.fillStyle = C.towel;
      rr(x, y + size * 0.15, size, size * 0.32, size * 0.12);
      ctx.fill();
      rr(x, y + size * 0.52, size, size * 0.32, size * 0.12);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.fillRect(x + size * 0.68, y + size * 0.15, size * 0.1, size * 0.69);
      return;
    }
    // Pillow: a puffy cushion with pinched corners and a centre tuft.
    const t = y + size * 0.2, b = y + size * 0.8, m = (t + b) / 2, r = x + size;
    ctx.fillStyle = C.pillow;
    ctx.strokeStyle = C.barSoft;
    ctx.lineWidth = Math.max(1, size / 14);
    ctx.beginPath();
    ctx.moveTo(x, t);
    ctx.quadraticCurveTo(x + size / 2, t + size * 0.12, r, t);
    ctx.quadraticCurveTo(r - size * 0.12, m, r, b);
    ctx.quadraticCurveTo(x + size / 2, b - size * 0.12, x, b);
    ctx.quadraticCurveTo(x + size * 0.12, m, x, t);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.barSoft;
    circle(x + size / 2, m, Math.max(1, size / 16));
    ctx.fill();
  }

  // Icons for the later hotels' items, requests and breakdowns (grey-box).
  const EXTRA_ITEMS = {
    meal: (x, y, z) => {
      // A cloche on a plate.
      ctx.fillStyle = '#c9ccc4';
      ctx.beginPath();
      ctx.arc(x + z / 2, y + z * 0.72, z * 0.42, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = C.barSoft;
      ctx.fillRect(x, y + z * 0.72, z, z * 0.1);
      circle(x + z / 2, y + z * 0.26, z * 0.07);
      ctx.fill();
    },
    coffee: (x, y, z) => {
      ctx.fillStyle = C.cream;
      rr(x + z * 0.15, y + z * 0.3, z * 0.55, z * 0.6, z * 0.1);
      ctx.fill();
      ctx.strokeStyle = C.cream;
      ctx.lineWidth = z * 0.09;
      ctx.beginPath();
      ctx.arc(x + z * 0.75, y + z * 0.58, z * 0.13, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#7a5236';
      ctx.fillRect(x + z * 0.2, y + z * 0.34, z * 0.45, z * 0.12);
    },
    toolbox: (x, y, z) => {
      ctx.fillStyle = '#c8553d';
      rr(x, y + z * 0.35, z, z * 0.55, z * 0.08);
      ctx.fill();
      ctx.strokeStyle = '#4e3d31';
      ctx.lineWidth = z * 0.08;
      ctx.strokeRect(x + z * 0.33, y + z * 0.16, z * 0.34, z * 0.2);
      ctx.fillStyle = '#4e3d31';
      ctx.fillRect(x, y + z * 0.55, z, z * 0.06);
    },
    wakeup: (x, y, z) => {
      // Alarm clock.
      ctx.fillStyle = C.mustard;
      circle(x + z * 0.28, y + z * 0.22, z * 0.13);
      circle(x + z * 0.72, y + z * 0.22, z * 0.13);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = z * 0.07;
      circle(x + z / 2, y + z * 0.56, z * 0.34);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + z / 2, y + z * 0.56);
      ctx.lineTo(x + z / 2, y + z * 0.36);
      ctx.moveTo(x + z / 2, y + z * 0.56);
      ctx.lineTo(x + z * 0.64, y + z * 0.64);
      ctx.stroke();
    },
    late: (x, y, z) => {
      // A moon over a clock: stay a little longer.
      ctx.fillStyle = '#9b8fc0';
      circle(x + z / 2, y + z / 2, z * 0.4);
      ctx.fill();
      ctx.fillStyle = C.cream;
      circle(x + z * 0.66, y + z * 0.4, z * 0.32);
      ctx.fill();
      text('+', x + z * 0.36, y + z * 0.66, z * 0.5, C.ink, 'center', '800');
    },
    tap: (x, y, z) => {
      ctx.fillStyle = '#8fbcc4';
      ctx.beginPath();
      ctx.moveTo(x + z / 2, y + z * 0.08);
      ctx.quadraticCurveTo(x + z * 0.9, y + z * 0.6, x + z / 2, y + z * 0.92);
      ctx.quadraticCurveTo(x + z * 0.1, y + z * 0.6, x + z / 2, y + z * 0.08);
      ctx.fill();
    },
    tv: (x, y, z) => {
      ctx.fillStyle = C.cream;
      rr(x + z * 0.06, y + z * 0.2, z * 0.88, z * 0.6, z * 0.1);
      ctx.fill();
      ctx.fillStyle = '#5b4a3b';
      rr(x + z * 0.16, y + z * 0.3, z * 0.68, z * 0.4, z * 0.06);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.fillRect(x + z * 0.36, y + z * 0.82, z * 0.28, z * 0.08);
    },
    heat: (x, y, z) => {
      // Thermometer.
      ctx.fillStyle = C.cream;
      rr(x + z * 0.4, y + z * 0.08, z * 0.2, z * 0.6, z * 0.1);
      ctx.fill();
      circle(x + z / 2, y + z * 0.74, z * 0.18);
      ctx.fill();
      ctx.fillStyle = '#7890ad';
      circle(x + z / 2, y + z * 0.74, z * 0.11);
      ctx.fill();
    },
  };

  // A desk phone, for calls to the front desk.
  function phone(cx, cy, z) {
    ctx.fillStyle = C.ink;
    rr(cx - z * 0.45, cy - z * 0.05, z * 0.9, z * 0.4, z * 0.12);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy - z * 0.12, z * 0.5, z * 0.16, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = C.cream;
    circle(cx, cy + z * 0.15, z * 0.1);
    ctx.fill();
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
  function star(x, y, r, colour) {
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

  // A guest drawn on a small canvas of its own, for the guest book. Locked
  // guests are a plain silhouette.
  const PORTRAIT_SIZE = { family: 3, honeymooners: 2, retirees: 2, tourGroup: 2 };
  function portrait(target, type, colourKey, locked) {
    const keep = ctx;
    const w = target.width, h = target.height;
    ctx = target.getContext('2d');
    try {
      Object.assign(C, LOOKS.starlite);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = h / 92;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const p = { type, colour: colourKey, size: PORTRAIT_SIZE[type] || 1 };
      drawParty(w / k / 2, 84, p, 1, false, 0);
      if (locked) {
        // Recolour everything just drawn into one soft shadow.
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = 'rgba(78,61,49,0.2)';
        ctx.fillRect(0, 0, w / k, h / k);
        ctx.globalCompositeOperation = 'source-over';
        return;
      }
      if (type === 'critic') {
        // Their secret: the sunglasses they wear for the review.
        ctx.fillStyle = C.ink;
        rr(w / k / 2 - 9, 84 - 54, 8, 5, 2);
        ctx.fill();
        rr(w / k / 2 + 1, 84 - 54, 8, 5, 2);
        ctx.fill();
      }
    } finally {
      ctx = keep;
    }
  }

  return {
    portrait,
    resize, draw, takeEvents, toLogical, badgeSpots, chipSpots, cartSlotAt, undoAt, posOf, view, TOP_BAR,
    baseView: base, focus, renoSpots,
    // Styles: fn(hotelKey) -> look (js/style.js lookFor). Call again whenever
    // the look changes; lookVersion counts the calls.
    setLook(fn) { lookOf = fn || (() => DEFAULT_LOOK); lookVersion++; },
    get lookVersion() { return lookVersion; },
    get motion() { return opts.motion; },
    set motion(v) { opts.motion = v !== false; },
    get bigText() { return opts.bigText; },
    set bigText(v) { opts.bigText = !!v; },
    get shapes() { return opts.shapes; },
    set shapes(v) { opts.shapes = !!v; },
  };
}
