// Canvas renderer in the Crisp Gouache style (art board B1): a muted
// storybook palette, soft rounded shapes with no outlines, crisp edges and a
// faint paper grain, all drawn in code. Draws from sim state only.

import { W, H, TOP_BAR, BOTTOM_BAR, cartSlots, BUILDING, SHAFT as RIGHT_SHAFT, levelOf, levelY } from './layout.js';
import { drawSpecialBack, drawSpecialFront } from './special-sky.js';
import { COLOURS, RULES, endlessLevel, HOTELS, HONOURS, COOLER, CUPBOARD, CANOPY, HUT, UPSTAIRS_ITEMS, RIVAL } from './config.js';
import { heartsShown, roomById, partyById, itemNeeded, canRoom, bigParty, guestOf, isNoisy, deskCallers, undoOffer, hurrying, guestsLeft } from './sim.js';
import { lookFor } from './style.js';
import { wallColours, paperPattern, drawFloorStrip, doorPath, doorDetail, doorDecor, drawLobbyPiece, drawWallArt, drawSign, drawStringLights, drawSeasonSky, drawSeasonRoof, drawSeasonGround, drawMaggie, drawCartBody } from './style-draw.js';
import { createBo, drawBoPortrait, BO_SPOT } from './bo.js';
import { supporter } from './supporter.js';
import { GUEST_LOOKS as LOOKS_1, HONOUR_LOOKS as HONOURS_1, KID_TYPES } from './guest-looks.js';
import { RIVER_LOOKS, RIVER_HONOUR_LOOKS } from './guest-looks-river.js';
// Chapter 1 and Chapter 2 guest looks in one table.
const GUEST_LOOKS = { ...LOOKS_1, ...RIVER_LOOKS };
const HONOUR_LOOKS = { ...HONOURS_1, ...RIVER_HONOUR_LOOKS };
import { slideX } from './hotel-art-ice.js';
import { fixupColours, fixupOverlay, fadedSign } from './hotel-art-river.js';
import { houseOf, houseBackdrop, houseSky, houseFront, openSky, houseRoof, roofLine, houseWall, houseShaft, houseSlabs, houseFloor, houseDoorFrame, houseLamp, houseEntrance, houseLobby, houseClockFace, clockPendulum, houseOutside, liftDial } from './hotel-art.js';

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
// The buttons, clock and scores drawn over the hotel wear the menus' colours
// (index.html :root), not the painted hotel's.
const U = { ink: '#17323b', cream: '#fffdf4', bar: '#0f4a55', barSoft: '#3f7680', mustard: '#ffc53d', heart: '#d9342b' };
const FONT = 'Jost, "Century Gothic", sans-serif';

// Each hotel's own colours: walls, roof, floors and carpet. The Starlite is
// the plain building; from the Marlow on, each hotel also has its own
// architecture (js/hotel-art.js): rose walls, brick and brass with plum,
// honey logs and forest green, white plaster and dark timber with alpine
// red, cream stone and gilt with wine red, sandy shiplap with coral and sea
// teal.
export const LOOKS = {
  starlite: { wall: '#efdfc2', wallBand: '#f4e9d6', lobbyWall: '#e9d3af', roof: '#c96f5a', slab: '#8c6b52', carpet: '#b5584b' },
  marlow: { wall: '#ecd9d0', wallBand: '#f4e7e1', lobbyWall: '#e2c7ba', roof: '#7d5f8f', slab: '#6f5a66', carpet: '#7a5f8a' },
  stillwater: { wall: '#ecd8b0', wallBand: '#f2e4cc', lobbyWall: '#e3c898', roof: '#86563a', slab: '#7a5a3e', carpet: '#567a66' },
  larch: { wall: '#f2ecdf', wallBand: '#f8f4ea', lobbyWall: '#ece4d2', roof: '#587868', slab: '#6b4f3a', carpet: '#a8473d' },
  grand: { wall: '#f4ead8', wallBand: '#f8f0e2', lobbyWall: '#efe0c6', roof: '#4f86a0', slab: '#7a6045', carpet: '#8a3f45' },
  boardwalk: { wall: '#f4ecdc', wallBand: '#f9f3e8', lobbyWall: '#efe3cc', roof: '#df7a64', slab: '#a08c74', carpet: '#4f9a96' },
  castle: { wall: '#e4dfe6', wallBand: '#efebf1', lobbyWall: '#d9d2de', roof: '#5c4f6e', slab: '#6e6a7e', carpet: '#7a3a4a' },
  canyon: { wall: '#f2dcc0', wallBand: '#f7e8d4', lobbyWall: '#ecd0ae', roof: '#c8714f', slab: '#8e5f42', carpet: '#3f8f94' },
  treetop: { wall: '#f0dcbc', wallBand: '#f6e8d0', lobbyWall: '#e9cda4', roof: '#5e8a5a', slab: '#7a5238', carpet: '#6f8f5c' },
  ice: { wall: '#dcebf3', wallBand: '#ecf5fa', lobbyWall: '#d3e6f0', roof: '#7fa8c8', slab: '#9db8c8', carpet: '#9a4f5c' },
  // Chapter 2 (js/hotel-art-river.js): white and gold with paddle-wheel red,
  // whitewash and fir with barn red, cedar and stone with moss, brick with
  // iron grey, cream stone with copper green.
  riverboat: { wall: '#f3ecdc', wallBand: '#f8f3e8', lobbyWall: '#efe4cc', roof: '#b9483e', slab: '#8a6a4e', carpet: '#3f6f8f' },
  grain: { wall: '#efdcbc', wallBand: '#f5e8d2', lobbyWall: '#e8cfa6', roof: '#9e3b32', slab: '#7a5a3e', carpet: '#c08a3e' },
  springs: { wall: '#efdcc4', wallBand: '#f5e8d6', lobbyWall: '#e6cdaa', roof: '#5d7a62', slab: '#7d6a58', carpet: '#4f8a8a' },
  roundhouse: { wall: '#eadbc8', wallBand: '#f2e6d6', lobbyWall: '#e2cdb4', roof: '#5f6670', slab: '#6a5a4c', carpet: '#7d3d37' },
  railway: { wall: '#efe5d2', wallBand: '#f6efe2', lobbyWall: '#e9dcc4', roof: '#6fa08e', slab: '#7a6450', carpet: '#8a2f3a' },
};

// Each hotel's interior: wallpaper, wainscot, picture frames and the
// little paintings that hang above the doors.
const STYLE = {
  starlite: { pattern: 'stars', wains: 'boards', frame: '#9a6b4b', art: ['sun', 'cactus', 'road', 'sea'], lamp: 'dome', prop: 'antenna' },
  marlow: { pattern: 'stripes', wains: 'panels', frame: '#b8862c', art: ['city', 'vase', 'portrait', 'moon'], lamp: 'drum', prop: 'tank' },
  stillwater: { pattern: 'planks', wains: 'boards', frame: '#8a6240', art: ['lake', 'pine', 'canoe', 'sun'], lamp: 'lantern', prop: 'vane' },
  larch: { pattern: 'planks', wains: 'panels', frame: '#4e3a2c', art: ['peak', 'pine', 'lake', 'moon'], lamp: 'lantern', prop: 'cupola' },
  grand: { pattern: 'diamonds', wains: 'panels', frame: '#c9a227', art: ['sea', 'lighthouse', 'portrait', 'vase'], lamp: 'bell', prop: 'flag', inlay: true },
  boardwalk: { pattern: 'planks', wains: 'boards', frame: '#7fa9a0', art: ['sea', 'sun', 'lighthouse', 'canoe'], lamp: 'lantern', prop: 'flag' },
  castle: { pattern: 'diamonds', wains: 'panels', frame: '#6e6a7e', art: ['portrait', 'moon', 'vase', 'peak'], lamp: 'bell', prop: 'vane' },
  canyon: { pattern: 'stripes', wains: 'boards', frame: '#a8603e', art: ['cactus', 'road', 'sun', 'moon'], lamp: 'dome', prop: 'antenna' },
  treetop: { pattern: 'planks', wains: 'boards', frame: '#8a5a3c', art: ['pine', 'lake', 'sun', 'moon'], lamp: 'lantern', prop: 'vane' },
  ice: { pattern: 'diamonds', wains: 'panels', frame: '#7fa8c8', art: ['peak', 'moon', 'pine', 'lake'], lamp: 'bell', prop: 'vane' },
  riverboat: { pattern: 'stripes', wains: 'panels', frame: '#c9a227', art: ['canoe', 'sun', 'lake', 'moon'], lamp: 'lantern', prop: 'flag' },
  grain: { pattern: 'planks', wains: 'boards', frame: '#8a5a3c', art: ['sun', 'road', 'pine', 'moon'], lamp: 'dome', prop: 'vane' },
  springs: { pattern: 'planks', wains: 'boards', frame: '#7a5a40', art: ['peak', 'pine', 'lake', 'moon'], lamp: 'lantern', prop: 'vane' },
  roundhouse: { pattern: 'stripes', wains: 'panels', frame: '#4b5056', art: ['road', 'city', 'moon', 'sun'], lamp: 'drum', prop: 'antenna' },
  railway: { pattern: 'diamonds', wains: 'panels', frame: '#c9a227', art: ['city', 'portrait', 'vase', 'lighthouse'], lamp: 'bell', prop: 'flag', inlay: true },
};

// The lift cables, against each house's own shaft (brick, stone, glass, a
// dark well, a white lighthouse).
const CABLE = { marlow: '#6a5560', stillwater: '#8f8577', larch: '#5b6a70', grand: '#d2ad5a', boardwalk: '#9c8669', canyon: '#7a5a44', castle: '#4f4a58', treetop: '#c9a27a', ice: '#7d9db4', riverboat: '#9c8669', grain: '#7a5a44', springs: '#6b5340', roundhouse: '#3c4046', railway: '#d2ad5a' };

// A split level (Hotel 7): each half floor reaches only across its own
// half, the low halves (odd floors) left of the steps, the high halves
// right of them. Elsewhere a floor reaches from the building's left wall to
// x1.
// The stretches of a floor's back wall and runner: one, or a wing either
// side of a centre lift (the ice hotel).
function wingsOf(L, f, x1) {
  const sh = L.shaft;
  if (sh && sh.x1 < BUILDING.x1 - 1) return [[BUILDING.x0, sh.x0], [sh.x1, BUILDING.x1]];
  return [halfOf(L, f, x1)];
}
function halfOf(L, f, x1) {
  if (!L.split || f === 0) return [BUILDING.x0, x1];
  return f % 2 ? [BUILDING.x0, L.split.at[0]] : [L.split.at[1], x1];
}
// The floors the lift opens onto, and their names on its brass plates: on a
// split level the high halves are named by their level, and the roof patio
// is R.
function liftStops(L) {
  return L.liftStops || Array.from({ length: L.floors + 1 }, (_, f) => f);
}
function stopLabel(L, f) {
  if (f === 0) return 'L';
  if (L.levels) return L.levels[f] < 0 ? `B${-L.levels[f]}` : String(L.levels[f]); // a crypt's floors are B1, B2
  if (!L.split) return String(f);
  return f === L.floors ? 'R' : String(f / 2);
}

// Mix a colour toward white (k > 0) or toward black (k < 0).
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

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
  let festive = false; // the Holiday Shift: guests in Santa hats
  // The hotel being drawn, and its house art if it has any (js/hotel-art.js:
  // every hotel after the Starlite has its own building).
  let hotelKey = 'starlite';
  let house = null;
  // The lift shaft being drawn: down the right-hand side, or up the middle
  // of the ice hotel (its layout's shaft). Set with the hotel each frame.
  let SHAFT = RIGHT_SHAFT;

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

  // A small shake of the whole picture on a big moment (js/feel.js).
  const SHAKE = 0.35; // seconds
  let jolt = { px: 0, at: 0 };
  function shake(px) { jolt = { px, at: performance.now() }; }
  function joltY() {
    const age = (performance.now() - jolt.at) / 1000;
    return motion() && age < SHAKE ? Math.sin(age * 60) * jolt.px * (1 - age / SHAKE) : 0;
  }

  const shakes = new Map(); // roomId -> when its door started shaking
  function takeEvents(s, events) {
    for (const e of events) {
      if (e.kind === 'pop') pops.push({ ...e, y: s.layout.floorY[e.f] - (e.f === 0 ? 96 : 118) - (e.lift || 0) * 22, age: 0 });
      if (e.kind === 'queueFull') flash = 0.4;
      if (e.kind === 'star') for (let i = 0; i < 14; i++) sparks.push({ x: e.x, y: s.layout.floorY[e.f] - 70, a: (i / 14) * Math.PI * 2, age: 0, colour: i % 2 ? GOLD : C.cream });
      if (e.kind === 'undo' && e.f != null) pops.push({ ...e, pts: 0, label: '\u21b6', colour: C.ink, y: s.layout.floorY[e.f] - 118, age: 0 });
      if (e.kind === 'critic') {
        const pct = Math.round(e.swing * 100);
        pops.push({ ...e, pts: 0, label: `\u2605 ${pct >= 0 ? '+' : ''}${pct}%`, colour: pct >= 0 ? C.money : C.heart, y: s.layout.floorY[e.f] - 140, age: -0.3 });
      }
      if (e.kind === 'tooSmall') {
        // A big party dropped on a small room: the door shakes and a "3+"
        // plaque flashes over it. No penalty.
        shakes.set(e.roomId, performance.now());
        pops.push({ ...e, pts: 0, label: `${RULES.bigParty}+`, colour: C.ink, y: s.layout.floorY[e.f] - 128, age: 0, big: true });
      }
      if (e.kind === 'roomTaken') shakes.set(e.roomId, performance.now()); // dropped on a room in use, dirty or shut
      if (e.kind === 'needBroom') {
        // A sandy room tapped with no broom on the way: the door shakes and
        // a broom flashes over it.
        shakes.set(e.roomId, performance.now());
        pops.push({ ...e, pts: 0, label: '', icon: 'broom', colour: C.ink, y: s.layout.floorY[e.f] - 128, age: 0, big: true });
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
    ctx.fillStyle = U.bar;
    ctx.fillRect(0, barTop, canvas.width, canvas.height - barTop);
    ctx.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy + k * joltY());
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    hotelKey = s.plan?.hotel || 'starlite';
    house = houseOf(hotelKey);
    SHAFT = s.layout.shaft || RIGHT_SHAFT;
    Object.assign(C, LOOKS[hotelKey] || LOOKS.starlite);
    look = lookOf(hotelKey) || DEFAULT_LOOK;
    fixupColours(hotelKey, look.fixup, C); // a Chapter 2 inn: shabby until fixed up, then its theme
    tt = motion() ? performance.now() / 1000 : 0;
    const walls = wallColours(look);
    if (walls) Object.assign(C, walls);
    if (look.roof.colour) C.roof = look.roof.colour;
    if (look.carpet.colour) C.carpet = look.carpet.colour;
    festive = !!s.plan?.holiday;
    drawSky(s);
    drawBuilding(s);
    for (const r of s.layout.rooms) {
      const since = shakes.get(r.id);
      const age = since != null ? (performance.now() - since) / 1000 : 9;
      if (age > 0.45) {
        if (since != null) shakes.delete(r.id);
        drawRoom(s, r, ui);
        continue;
      }
      ctx.save();
      ctx.translate((motion() ? Math.sin(age * 55) * 4 * (1 - age / 0.45) : 0), 0);
      drawRoom(s, r, ui);
      ctx.restore();
    }
    drawShortcuts(s); // behind the lobby's wall stations (the chute's pipe runs down past the toolbox)
    drawLobby(s);
    drawShack(s);
    drawCooler(s);
    drawCupboard(s);
    drawCanopy(s);
    drawHut(s);
    drawRiverStations(s);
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
    drawBo(s);
    drawBadges(s);
    const mark = ui.mark; // worked out on each read
    if (mark) drawMark(mark);
    drawRival(s);
    drawRings(dt);
    drawPops(dt);
    drawSparks(dt);
    drawFloaters(dt);
    bo.drawTag(ctx, boAt(s)); // his name, over the hearts
    if (ui.hint) drawHand(ui.hint);
    if (ui.renovate) drawRenovateHud(s, ui.renovate);
    else if (ui.hud !== false) {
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

  function drawSky(s) {
    ctx.fillStyle = '#f2d9a4';
    circle(326, 86, 26);
    ctx.fill();
    ctx.fillStyle = '#f4f2ec';
    rr(36, 80, 90, 18, 9);
    ctx.fill();
    rr(66, 72, 56, 18, 9);
    ctx.fill();
    // A house draws its own sky (a mountain range, gulls) here, and its
    // season over the still picture instead (see drawBuilding).
    if (house) houseSky(ctx, hotelKey, tt);
    else drawSeasonSky(ctx, look.season.id, W, H, tt);
    // A special shift's sign in the sky (js/special-sky.js).
    if (s?.plan?.special) drawSpecialBack(ctx, s.plan.special, tt);
  }

  // The roof, walls, lobby window, doorways and the paintings over the doors only
  // change with the hotel, its look, its rooms or the screen, but they are
  // hundreds of little shapes. They are painted once into a still picture
  // and copied in each frame. The shop's camera has a picture too, painted
  // again as it glides and kept once it rests. Never paint these straight onto
  // the canvas: some hotels cut their roof line out of the sky (clearRect),
  // and on the canvas that cuts through to black.
  let still = null, stillKey = '';
  const skyOf = {}; // per house: where the season's flakes may fall
  function drawStill(s) {
    const k = view.dpr * view.scale;
    const L = s.layout;
    const key = [s.plan?.hotel, lookVersion, look.paper.id, look.door.id, look.carpet.id, C.roof, C.wall, C.lobbyWall, C.carpet, (s.upgrades?.elevator || 0) >= 1, canvas.width, canvas.height, k, view.ox, view.oy,
      L.floors, L.floorTop.join(), L.floorY.join(), !!(s.stations?.has('desk') || s.stations?.has('coffee')),
      L.rooms.map((lr) => { const r = roomById(s, lr.id); return (r.state === 'boarded' ? 'b' : '') + (s.upgrades?.stars?.[r.id] || 0); }).join(),
      !!s.upgrades, house ? `${(s.upgrades?.lobby || 0) >= 1}${look.season.id}` : '', look.fixup ? `${look.fixup.theme}${look.fixup.step}` : ''].join('|');
    if (key !== stillKey) {
      stillKey = key;
      if (!still) still = document.createElement('canvas');
      still.width = canvas.width; // wipes it as well
      still.height = canvas.height;
      const c = still.getContext('2d');
      c.setTransform(k, 0, 0, k, view.dpr * view.ox, view.dpr * view.oy);
      const main = ctx;
      ctx = c;
      try { paintStill(s); } finally { ctx = main; }
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(still, 0, 0);
    ctx.restore();
  }

  function paintStill(s) {
    const L = s.layout;
    const { x0, x1, top, ground } = BUILDING;
    const st = STYLE[s.plan?.hotel] || STYLE.starlite;
    if (house) {
      houseBackdrop(ctx, hotelKey);
      houseRoof(ctx, hotelKey, C, { snow: look.season.id === 'none' || look.season.id === 'winter' });
    } else paintRoof(st);
    paintInside(s, st);
    if (look.fixup) fixupOverlay(ctx, hotelKey, C, s.layout, look.fixup.step);
  }

  // The plain roof of the first two hotels: soft rows of shingles, a brick
  // chimney and a prop on the ridge.
  function paintRoof(st) {
    const { x0, x1, top } = BUILDING;
    ctx.fillStyle = C.roof;
    ctx.beginPath();
    ctx.moveTo(x0 - 10, top);
    ctx.lineTo(x0 + 34, top - 34);
    ctx.lineTo(x1 - 34, top - 34);
    ctx.lineTo(x1 + 10, top);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shade(C.roof, -0.12);
    for (let row = 0; row < 4; row++) {
      const y = top - 30 + row * 9;
      for (let x = x0 - 10 + (row % 2) * 8; x < x1 + 12; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI);
        ctx.fill();
      }
    }
    // A sunlit lip on each tile.
    ctx.strokeStyle = shade(C.roof, 0.14);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let row = 0; row < 4; row++) {
      const y = top - 30 + row * 9;
      for (let x = x0 - 10 + (row % 2) * 8; x < x1 + 12; x += 16) {
        ctx.moveTo(x + 7.5 * Math.cos(0.75 * Math.PI), y + 7.5 * Math.sin(0.75 * Math.PI));
        ctx.arc(x, y, 7.5, 0.75 * Math.PI, 0.35 * Math.PI, true);
      }
    }
    ctx.stroke();
    ctx.restore();
    // Ridge cap and gutter.
    ctx.fillStyle = shade(C.roof, -0.2);
    rr(x0 + 30, top - 37, x1 - x0 - 60, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = shade(C.roof, 0.12);
    ctx.fillRect(x0 + 33, top - 36.5, x1 - x0 - 66, 1);
    ctx.fillStyle = shade(C.roof, -0.25);
    ctx.fillRect(x0 - 10, top - 3, x1 - x0 + 20, 4);
    ctx.fillStyle = shade(C.roof, 0.08);
    ctx.fillRect(x0 - 10, top - 3, x1 - x0 + 20, 1);
    // Brick chimney.
    ctx.fillStyle = shade(C.roof, -0.2);
    ctx.fillRect(x1 - 62, top - 46, 16, 22);
    ctx.fillStyle = shade(C.roof, -0.3);
    for (let i = 0; i < 5; i++) {
      const y = top - 41 + i * 4;
      ctx.fillRect(x1 - 62, y, 16, 1);
      ctx.fillRect(x1 - 62 + (i % 2 ? 4 : 9), y + 1, 1, 3);
    }
    ctx.fillStyle = shade(C.roof, -0.32);
    ctx.fillRect(x1 - 65, top - 49, 22, 5);
    ctx.fillStyle = shade(C.roof, -0.12);
    ctx.fillRect(x1 - 65, top - 49, 22, 1);
    roofProp(st.prop, x0 + 52, top - 35);
  }

  // Everything under the roof that stands still.
  function paintInside(s, st) {
    const L = s.layout;
    const { x0, x1, top } = BUILDING;
    const ground = L.floorY[0]; // the lobby's floor, on the street (mid-building over a crypt)
    const bottom = BUILDING.ground; // the building's foot
    // Guest floors, then the lobby: paint, wallpaper, the wavy band, a
    // wainscot and mouldings (or the house's own walls).
    const paper = paperPattern(ctx, look.paper.id, C.wall);
    const lobbyPaper = paperPattern(ctx, look.paper.id, C.lobbyWall);
    if (L.split) {
      // Behind the steps, and the solid half level under the first high half.
      const [a, b] = L.split.at;
      ctx.fillStyle = shade(C.wall, -0.1);
      ctx.fillRect(a, top, b - a, L.floorTop[0] - top);
      ctx.fillRect(b, L.floorY[2], SHAFT.x0 - b, L.floorTop[0] - L.floorY[2]);
    }
    if (house) {
      for (let f = 1; f <= L.floors; f++) {
        for (const [a, b] of wingsOf(L, f, SHAFT.x0)) houseWall(ctx, hotelKey, C, a, b, L.floorTop[f], L.floorY[f], C.wall, f, paper, L);
      }
      for (const [a, b] of wingsOf(L, 0, SHAFT.x0)) houseWall(ctx, hotelKey, C, a, b, L.floorTop[0], ground, C.lobbyWall, 0, lobbyPaper, L);
    } else {
      for (let f = 1; f <= L.floors; f++) {
        for (const [a, b] of wingsOf(L, f, SHAFT.x0)) {
          const below = levelOf(L, f) < 0; // a crypt floor: darker, and no wallpaper
          drawWall(a, b, L.floorTop[f], L.floorY[f], below ? shade(C.wall, -0.16) : C.wall, st, f, below ? null : paper, 40, 14);
        }
      }
      for (const [a, b] of wingsOf(L, 0, SHAFT.x0)) drawWall(a, b, L.floorTop[0], ground, C.lobbyWall, st, 0, lobbyPaper, 110, 18);
    }
    // Lobby window (the desk and coffee bar take that wall in later hotels).
    const backWall = s.stations?.has('desk') || s.stations?.has('coffee');
    if (house) houseLobby(ctx, hotelKey, C, L, { transom: backWall, lit: (s.upgrades?.lobby || 0) >= 1 || !s.upgrades });
    else if (backWall) {
      ctx.fillStyle = '#c7d8d6';
      rr(L.stations.towel.rect.x0, L.floorTop[0] + 16, 54, 20, 6); // over the linen closet
      ctx.fill();
    }
    if (!backWall) {
      const wy = L.floorTop[0] + 28;
      ctx.fillStyle = shade(C.lobbyWall, -0.2);
      rr(31, wy - 5, 114, 72, 13);
      ctx.fill();
      const sky = ctx.createLinearGradient(0, wy, 0, wy + 62);
      sky.addColorStop(0, '#bcd3d6');
      sky.addColorStop(1, '#e6dcc4');
      ctx.fillStyle = sky;
      rr(36, wy, 104, 62, 10);
      ctx.fill();
      drawView(s.plan?.hotel, 36, wy, 104, 62);
      ctx.fillStyle = C.cream;
      ctx.fillRect(86, wy, 5, 62);
      ctx.fillRect(36, wy + 29, 104, 5);
      ctx.fillStyle = shade(C.lobbyWall, -0.28);
      rr(28, wy + 62, 120, 6, 3);
      ctx.fill();
    }
    if (house) houseEntrance(ctx, hotelKey, ground);
    else entrance(st, ground);
    // Between neighbouring rooms: a ceiling lamp in the hotel's own style
    // (or what the house puts there: a window, a pilaster and its sconce).
    // Painted before the doorways, whose frames can reach into the gap.
    for (let f = 1; f <= L.floors; f++) {
      const row = L.rooms.filter((lr) => lr.f === f);
      const glow = Math.min(34, (L.floorY[f] - L.floorTop[f]) * 0.3);
      for (let i = 1; i < row.length; i++) {
        const x = row[i].cell.x0;
        if (house && houseLamp(ctx, hotelKey, x, L.floorTop[f], L.floorY[f], row[i].door.x0 - row[i - 1].door.x1)) continue;
        ceilingLamp(st.lamp, x, L.floorTop[f] + (hotelKey === 'stillwater' ? 15 : 10), glow);
      }
    }
    for (const lr of L.rooms) drawDoorway(s, lr, roomById(s, lr.id));
    // Elevator shaft: panelled walls, cables on their brackets, and a brass
    // floor plate by each call light. The car is drawn later.
    if (house) houseShaft(ctx, hotelKey, C, L);
    else {
      ctx.fillStyle = C.shaft;
      ctx.fillRect(SHAFT.x0, top, SHAFT.x1 - SHAFT.x0, bottom - top);
      ctx.fillStyle = 'rgba(70,80,76,0.045)';
      for (let y = top + 34; y < bottom; y += 34) ctx.fillRect(SHAFT.x0, y, SHAFT.x1 - SHAFT.x0, 1);
      ctx.fillStyle = 'rgba(70,80,76,0.12)';
      ctx.fillRect(SHAFT.x0, top, 4, bottom - top);
    }
    ctx.fillStyle = house ? CABLE[hotelKey] : C.shaftDark;
    ctx.fillRect(SHAFT.cx - 9, top, 2, bottom - top);
    ctx.fillRect(SHAFT.cx + 7, top, 2, bottom - top);
    ctx.fillStyle = shade(house ? CABLE[hotelKey] : C.shaftDark, -0.15);
    for (let y = top + 40; y < bottom; y += 102) {
      ctx.fillRect(SHAFT.cx - 11, y, 6, 3);
      ctx.fillRect(SHAFT.cx + 5, y, 6, 3);
    }
    for (const f of liftStops(L)) {
      const py = L.floorTop[f] + 14;
      ctx.fillStyle = 'rgba(60,40,28,0.15)';
      rr(SHAFT.cx + 10, py - 4.5, 13, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#d2ad5a';
      rr(SHAFT.cx + 10, py - 5.5, 13, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#e8cd8a';
      ctx.fillRect(SHAFT.cx + 12, py - 4.5, 9, 1);
      text(stopLabel(L, f), SHAFT.cx + 16.5, py + 3, 8, C.ink, 'center', '800');
    }
    // Elevator upgrades add brass trim to the shaft.
    const lift = s.upgrades?.elevator || 0;
    if (lift >= 1) {
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(SHAFT.x0, top, 3, bottom - top);
      ctx.fillRect(SHAFT.x1 - 3, top, 3, bottom - top);
    }
    // Floor slabs with a lit edge, a runner along each corridor, and the
    // lobby floor.
    // (A split level's half floors each have a slab only under their own half.)
    ctx.fillStyle = C.slab;
    for (let f = 1; f <= L.floors; f++) { const [a, b] = halfOf(L, f, x1); ctx.fillRect(a, L.floorY[f] - 2, b - a, 9); }
    ctx.fillStyle = shade(C.slab, 0.18);
    for (let f = 1; f <= L.floors; f++) { const [a, b] = halfOf(L, f, x1); ctx.fillRect(a, L.floorY[f] - 2, b - a, 2); }
    // Board joints along each slab and a shadowed underside.
    for (let f = 1; f <= L.floors; f++) {
      const y = L.floorY[f];
      const [a, b] = halfOf(L, f, x1);
      ctx.fillStyle = shade(C.slab, -0.16);
      for (let x = x0 + 14 + (f % 2) * 23; x < x1; x += 46) if (x > a && x < b) ctx.fillRect(x, y + 1, 1, 5);
      ctx.fillStyle = shade(C.slab, -0.22);
      ctx.fillRect(a, y + 6, b - a, 1);
    }
    ctx.fillStyle = shade(C.carpet, 0.05);
    for (let f = 1; f <= L.floors; f++) for (const [a, b] of wingsOf(L, f, SHAFT.x0)) ctx.fillRect(a + 6, L.floorY[f] - 5, b - a - 12, 3);
    // The runner's woven edge.
    ctx.fillStyle = shade(C.carpet, 0.3);
    for (let f = 1; f <= L.floors; f++) for (const [a, b] of wingsOf(L, f, SHAFT.x0)) ctx.fillRect(a + 6, L.floorY[f] - 5, b - a - 12, 0.8);
    if (L.split) splitSteps(L);
    if (house) houseSlabs(ctx, hotelKey, C, L);
    if (house && (look.carpet.id === 'hotel' || L.crypt)) houseFloor(ctx, hotelKey, C, bottom, H - BOTTOM_BAR);
    else drawFloorStrip(ctx, look.carpet, x0, x1, bottom, H - BOTTOM_BAR, C.carpet);
    // Over a crypt the lobby's floor is mid-building: a bought floor style
    // goes there, as a band along the street-level floor line, and the
    // crypt's foot keeps its stone.
    if (L.crypt && look.carpet.id !== 'hotel') drawFloorStrip(ctx, look.carpet, x0, SHAFT.x0, ground, ground + 8, C.carpet);
    if (L.crypt) cryptGround(L, ground);
    // A doormat inside the entrance.
    ctx.fillStyle = shade(C.carpet, -0.28);
    rr(x0 + 1, ground - 1, 34, 4, 2);
    ctx.fill();
    if (house) return houseOutside(ctx, hotelKey, C, L);
    // Corner boards, and a downpipe from the gutter.
    ctx.fillStyle = shade(C.slab, 0.12);
    ctx.fillRect(x0 - 3, top, 3, bottom - top);
    ctx.fillRect(x1, top, 3, bottom - top);
    ctx.fillStyle = shade(C.slab, 0.32);
    ctx.fillRect(x0 - 3, top, 1, bottom - top);
    ctx.fillRect(x1, top, 1, bottom - top);
    const pipe = '#a49c90';
    ctx.fillStyle = pipe;
    ctx.fillRect(x1 + 5, top, 4, ground - top - 6);
    rr(x1 + 5, ground - 9, 11, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#c3bcb0';
    ctx.fillRect(x1 + 5.5, top, 1, ground - top - 8);
    ctx.fillStyle = '#857d72';
    for (let y = top + 40; y < ground - 20; y += 90) ctx.fillRect(x1 + 3, y, 8, 2);
  }

  // Something on the ridge that says which hotel this is.
  function roofProp(kind, x, y) {
    if (kind === 'antenna') {
      ctx.strokeStyle = '#6f6156';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 21);
      for (const [dy, w] of [[19, 9], [15, 7], [11, 5]]) {
        ctx.moveTo(x - w, y - dy + 1.5);
        ctx.lineTo(x + w, y - dy - 1.5);
      }
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 7, y);
      ctx.stroke();
    } else if (kind === 'tank') {
      ctx.strokeStyle = '#5b4a3b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x - 5, y - 6);
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + 5, y - 6);
      ctx.moveTo(x - 5, y - 1);
      ctx.lineTo(x + 5, y - 5);
      ctx.stroke();
      ctx.fillStyle = '#9a7556';
      rr(x - 8, y - 18, 16, 12, 2);
      ctx.fill();
      ctx.fillStyle = '#7d5c43';
      ctx.fillRect(x - 8, y - 15, 16, 1.2);
      ctx.fillRect(x - 8, y - 10, 16, 1.2);
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 18);
      ctx.lineTo(x, y - 23);
      ctx.lineTo(x + 9, y - 18);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'vane') {
      ctx.strokeStyle = '#4e3d31';
      ctx.fillStyle = '#4e3d31';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 20);
      ctx.moveTo(x - 4, y - 8);
      ctx.lineTo(x + 4, y - 8);
      ctx.moveTo(x - 9, y - 15);
      ctx.lineTo(x + 7, y - 15);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 10, y - 15);
      ctx.lineTo(x + 6, y - 17.5);
      ctx.lineTo(x + 6, y - 12.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 18);
      ctx.lineTo(x - 6, y - 15);
      ctx.lineTo(x - 10, y - 12);
      ctx.lineTo(x - 8, y - 15);
      ctx.fill();
      circle(x, y - 20.5, 1.5);
      ctx.fill();
    } else if (kind === 'cupola') {
      ctx.fillStyle = shade(C.wall, -0.06);
      ctx.fillRect(x - 8, y - 12, 16, 12);
      ctx.fillStyle = '#f2c46d';
      rr(x - 3.5, y - 10, 7, 8, 3.5);
      ctx.fill();
      ctx.fillStyle = shade(C.wall, -0.3);
      ctx.fillRect(x - 0.5, y - 10, 1, 8);
      ctx.fillStyle = shade(C.roof, -0.18);
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x, y - 20);
      ctx.lineTo(x + 11, y - 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(x - 0.6, y - 24, 1.2, 4);
    } else if (kind === 'flag') {
      ctx.fillStyle = '#e9e1d2';
      ctx.fillRect(x - 0.8, y - 22, 1.6, 22);
      ctx.fillStyle = '#c9a227';
      circle(x, y - 22.5, 1.6);
      ctx.fill();
      ctx.fillStyle = shade(C.slab, -0.1);
      ctx.fillRect(x - 3, y - 2, 6, 2);
    }
  }

  // The street door at the left of the lobby: glass panes in a frame.
  function entrance(st, g) {
    const x = BUILDING.x0 + 2, w = 32, h = 86;
    const frame = shade(st.frame, 0.42);
    ctx.fillStyle = 'rgba(60,40,28,0.12)';
    rr(x + 2, g - h - 2, w + 2, h + 2, 4);
    ctx.fill();
    ctx.fillStyle = frame;
    rr(x, g - h, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = shade(st.frame, 0.15);
    ctx.lineWidth = 1;
    ctx.stroke();
    const glass = '#cddfdc';
    ctx.fillStyle = glass;
    rr(x + 3, g - h + 3, w - 6, 9, 2);
    ctx.fill();
    ctx.fillRect(x + 3, g - h + 15, 12, h - 30);
    ctx.fillRect(x + w - 15, g - h + 15, 12, h - 30);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (const px of [x + 3, x + w - 15]) {
      ctx.beginPath();
      ctx.moveTo(px + 2, g - h + 28);
      ctx.lineTo(px + 7, g - h + 20);
      ctx.lineTo(px + 9, g - h + 20);
      ctx.lineTo(px + 4, g - h + 28);
      ctx.fill();
    }
    ctx.fillStyle = shade(st.frame, 0.25);
    ctx.fillRect(x + 3, g - 14, w - 6, 11);
    ctx.fillStyle = '#d2ad5a';
    rr(x + 5, g - 44, 8, 2.4, 1.2);
    ctx.fill();
    rr(x + w - 13, g - 44, 8, 2.4, 1.2);
    ctx.fill();
  }

  // A small ceiling lamp with a warm halo, in the hotel's own style.
  function ceilingLamp(kind, x, y, glow) {
    const drop = kind === 'dome' ? 0 : glow > 24 ? 9 : 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.45, 1.45);
    x = 0;
    y = 0;
    const ly = drop / 1.45;
    ctx.fillStyle = 'rgba(255,226,160,0.35)';
    circle(0, ly + 4, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,190,0.4)';
    circle(0, ly + 4, 6.5);
    ctx.fill();
    if (drop) {
      ctx.fillStyle = '#7a6858';
      ctx.fillRect(-0.4, -2, 0.8, ly + 2);
    }
    ctx.fillStyle = '#c9a227';
    rr(-3, -3, 6, 2.5, 1);
    ctx.fill();
    if (kind === 'dome') {
      ctx.fillStyle = '#fbf1d8';
      ctx.beginPath();
      ctx.ellipse(x, y - 0.5, 6, 4.5, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(214,164,65,0.5)';
      ctx.fillRect(x - 6, y - 0.8, 12, 1);
    } else if (kind === 'drum') {
      ctx.fillStyle = '#f3e2c4';
      ctx.beginPath();
      ctx.moveTo(x - 3.5, ly);
      ctx.lineTo(x + 3.5, ly);
      ctx.lineTo(x + 5.5, ly + 6);
      ctx.lineTo(x - 5.5, ly + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b8862c';
      ctx.fillRect(x - 5.5, ly + 5, 11, 1.2);
    } else if (kind === 'lantern') {
      ctx.fillStyle = '#4e3d31';
      ctx.beginPath();
      ctx.moveTo(x - 4.5, ly + 1.5);
      ctx.lineTo(x, ly - 1.5);
      ctx.lineTo(x + 4.5, ly + 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c46d';
      ctx.fillRect(x - 3, ly + 1.5, 6, 6.5);
      ctx.fillStyle = '#4e3d31';
      ctx.fillRect(x - 3.5, ly + 1.5, 1, 6.5);
      ctx.fillRect(x + 2.5, ly + 1.5, 1, 6.5);
      ctx.fillRect(x - 4, ly + 8, 8, 1.4);
    } else {
      ctx.fillStyle = '#fbf3dc';
      ctx.beginPath();
      ctx.moveTo(x - 1.5, ly);
      ctx.quadraticCurveTo(x - 2.5, ly + 4, x - 5, ly + 6);
      ctx.lineTo(x + 5, ly + 6);
      ctx.quadraticCurveTo(x + 2.5, ly + 4, x + 1.5, ly);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(x - 5, ly + 5.5, 10, 1);
      circle(x, ly + 7.5, 1.2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBuilding(s) {
    const L = s.layout;
    const { x0, x1, top, ground } = BUILDING;
    drawStill(s);
    if (house) {
      houseFront(ctx, hotelKey, tt);
      if (look.season.id !== 'none') drawSeasonSky(ctx, look.season.id, W, H, tt, (skyOf[hotelKey] ||= openSky(hotelKey)));
    }
    if (s.plan?.special) drawSpecialFront(ctx, s.plan.special, tt, house ? (skyOf[hotelKey] ||= openSky(hotelKey)) : (x, y) => y < top - 40 || x < x0 - 4 || x > x1 + 4);
    // A lazy curl of chimney smoke (each house has its chimney elsewhere,
    // and the Grand has none).
    const smoke = house ? house.smoke : { x: x1 - 54, y: top - 52 };
    if (motion() && smoke) {
      const t = performance.now() / 1000;
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.35 + i / 3) % 1;
        ctx.globalAlpha = 0.5 * (1 - u);
        ctx.fillStyle = '#f4f2ec';
        circle(smoke.x + Math.sin(u * 5 + i) * 4 + u * 10, smoke.y - u * 26, 4 + u * 5);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // The Grand's pennant stirs on its pole.
    if (house?.flag) {
      const t = motion() ? performance.now() / 1000 : 0;
      const fx = house.flag.x + 1, fy = house.flag.y - 4;
      ctx.fillStyle = C.carpet;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 7, fy + 1 + Math.sin(t * 3) * 1.5, fx + 14, fy + 3.5 + Math.sin(t * 3 + 1) * 1.2);
      ctx.quadraticCurveTo(fx + 7, fy + 6 + Math.sin(t * 3 + 0.5) * 1.5, fx, fy + 8);
      ctx.closePath();
      ctx.fill();
    }
    drawSeasonRoof(ctx, look.season.id, x0, x1, top, top - 34, house ? roofLine(hotelKey) : null);
    if (house) liftDial(ctx, hotelKey, L, s.elevator.pos);
    const sign = HOTELS[s.plan?.hotel]?.name || 'Test Hotel';
    signWidth = drawSign(ctx, look.sign.id, sign, 195, top - 4, FONT, tt);
    if (look.fixup && look.fixup.step < 1) fadedSign(ctx, 195, top - 4, signWidth);
    drawLobbyDecor(s);

    // A call light per floor on the shaft.
    for (const f of liftStops(L)) {
      const here = Math.abs(s.elevator.pos - levelOf(L, f)) < 0.05;
      ctx.fillStyle = here ? C.mustard : C.cream;
      circle(SHAFT.cx, L.floorTop[f] + 14, 5);
      ctx.fill();
    }
    drawSeasonGround(ctx, look.season.id, x0, x1, L.floorY[0], W);
    // String lights along the eaves, over the top floor.
    drawStringLights(ctx, look.lights, x0 - 6, x1 + 6, top + 1, tt + 1.3);
  }

  // A crypt (the castle inn): the street runs past the lobby's floor, with
  // earth on either side of the building down to the crypt's foot.
  function cryptGround(L, ground) {
    const { x0, x1 } = BUILDING;
    ctx.fillStyle = '#6b5a4e';
    ctx.fillRect(0, ground, x0 - 3, BUILDING.ground - ground);
    ctx.fillRect(x1 + 3, ground, W - x1 - 3, BUILDING.ground - ground);
    ctx.fillStyle = '#5a4a40';
    for (let y = ground + 18; y < BUILDING.ground; y += 26) {
      ctx.fillRect(2, y, 8, 3);
      ctx.fillRect(x1 + 6, y + 9, 9, 3);
    }
    ctx.fillStyle = '#7d8f5c';
    ctx.fillRect(0, ground - 2, x0 - 3, 5);
    ctx.fillRect(x1 + 3, ground - 2, W - x1 - 3, 5);
  }

  // A split level's steps: a short flight between each pair of half floors,
  // in the gap between the low and the high halves.
  function splitSteps(L) {
    const [a, b] = L.split.at;
    for (let f = 1; f < L.floors; f++) {
      const lo = Math.max(L.floorY[f], L.floorY[f + 1]), hi = Math.min(L.floorY[f], L.floorY[f + 1]);
      const n = 4, rise = (lo - hi) / n, run = (b - a) / n;
      const leftLow = f % 2 === 1; // the low half is on the left, so the flight climbs to the right
      ctx.fillStyle = shade(C.slab, -0.08);
      for (let i = 0; i < n; i++) {
        const x = leftLow ? a + i * run : b - (i + 1) * run;
        ctx.fillRect(x, lo - (i + 1) * rise, run + 0.5, (i + 1) * rise + 7);
      }
      ctx.fillStyle = shade(C.slab, 0.18);
      for (let i = 0; i < n; i++) {
        const x = leftLow ? a + i * run : b - (i + 1) * run;
        ctx.fillRect(x, lo - (i + 1) * rise, run + 0.5, 1.5);
      }
    }
  }

  // A wall: paint and the chosen wallpaper above a wainscot with a rail, the
  // hotel's wavy band, a moulding under the ceiling.
  function drawWall(x0, x1, y0, y1, base, st, f, paper, bandAt, bandH) {
    const h = y1 - y0;
    ctx.fillStyle = base;
    ctx.fillRect(x0, y0, x1 - x0, h);
    const wh = Math.min(48, Math.round(h * (f === 0 ? 0.24 : 0.3)));
    const wy = y1 - wh;
    if (paper) {
      ctx.fillStyle = paper;
      ctx.fillRect(x0, y0, x1 - x0, wy - y0);
    }
    ctx.fillStyle = C.wallBand;
    wave(x0, x1, y0 + bandAt, bandH);
    // Wainscot.
    ctx.fillStyle = shade(base, -0.09);
    ctx.fillRect(x0, wy, x1 - x0, wh);
    if (st.wains === 'panels') {
      const n = Math.max(1, Math.round((x1 - x0) / 48));
      const pw = (x1 - x0) / n, ph = wh - 18;
      for (let i = 0; i < n; i++) {
        const px = x0 + i * pw + 6;
        ctx.fillStyle = shade(base, -0.13);
        rr(px, wy + 8, pw - 12, ph, 4);
        ctx.fill();
        ctx.fillStyle = shade(base, -0.2);
        ctx.fillRect(px + 3, wy + 8, pw - 18, 1);
        ctx.fillStyle = shade(base, 0.06);
        ctx.fillRect(px + 3, wy + 7 + ph, pw - 18, 1);
        if (st.inlay && ph > 9) {
          ctx.strokeStyle = 'rgba(201,162,39,0.5)';
          ctx.lineWidth = 0.8;
          rr(px + 3, wy + 11, pw - 18, ph - 6, 2);
          ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = shade(base, -0.11);
      for (let x = x0 + 9; x < x1; x += 22) ctx.fillRect(x + 1.2, wy, 9.8, wh);
      ctx.fillStyle = shade(base, -0.15);
      for (let x = x0 + 9; x < x1; x += 11) ctx.fillRect(x, wy + 4, 1.2, wh - 8);
    }
    ctx.fillStyle = shade(base, -0.24);
    ctx.fillRect(x0, wy - 2, x1 - x0, 4);
    ctx.fillStyle = shade(base, 0.25);
    ctx.fillRect(x0, wy - 2, x1 - x0, 1);
    // Baseboard (the corridor runner covers its foot).
    const bb = f === 0 ? 0 : 5;
    ctx.fillStyle = shade(base, -0.3);
    ctx.fillRect(x0, y1 - bb - 6, x1 - x0, 6);
    ctx.fillStyle = shade(base, 0.12);
    ctx.fillRect(x0, y1 - bb - 6, x1 - x0, 1);
    // Ceiling moulding (only the top floor's shows; a slab covers the rest),
    // then a cornice and a soft shadow under the floor above.
    ctx.fillStyle = shade(base, -0.14);
    ctx.fillRect(x0, y0, x1 - x0, 4);
    ctx.fillStyle = shade(base, 0.2);
    ctx.fillRect(x0, y0 + 4, x1 - x0, 1.5);
    ctx.fillStyle = shade(base, -0.12);
    ctx.fillRect(x0, y0 + 7, x1 - x0, 2);
    ctx.fillStyle = shade(base, 0.18);
    ctx.fillRect(x0, y0 + 9, x1 - x0, 1);
    const sh = ctx.createLinearGradient(0, y0 + 10, 0, y0 + 22);
    sh.addColorStop(0, 'rgba(60,40,28,0.09)');
    sh.addColorStop(1, 'rgba(60,40,28,0)');
    ctx.fillStyle = sh;
    ctx.fillRect(x0, y0 + 10, x1 - x0, 12);
  }

  // What the lobby window looks out on, for each hotel.
  function drawView(key, x, y, w, h) {
    ctx.save();
    rr(x, y, w, h, 10);
    ctx.clip();
    const g = y + h;
    if (key === 'stillwater' || key === 'larch') {
      ctx.fillStyle = '#9fb4b0';
      ctx.beginPath();
      ctx.moveTo(x, g - 18);
      ctx.lineTo(x + 26, g - 44);
      ctx.lineTo(x + 50, g - 20);
      ctx.lineTo(x + 74, g - 48);
      ctx.lineTo(x + w, g - 22);
      ctx.lineTo(x + w, g);
      ctx.lineTo(x, g);
      ctx.fill();
      if (key === 'larch') {
        ctx.fillStyle = '#f4f2ec';
        ctx.beginPath();
        ctx.moveTo(x + 66, g - 41);
        ctx.lineTo(x + 74, g - 48);
        ctx.lineTo(x + 82, g - 40);
        ctx.fill();
      }
      ctx.fillStyle = key === 'stillwater' ? '#8fb3bd' : '#9db38f';
      ctx.fillRect(x, g - 16, w, 16);
      ctx.fillStyle = '#6f8f76';
      for (const px of [8, 20, 92]) {
        ctx.beginPath();
        ctx.moveTo(x + px, g - 34);
        ctx.lineTo(x + px - 7, g - 12);
        ctx.lineTo(x + px + 7, g - 12);
        ctx.fill();
      }
    } else if (key === 'marlow') {
      ctx.fillStyle = '#a9a3b5';
      for (const [bx, bh, bw] of [[0, 30, 16], [18, 42, 14], [34, 24, 18], [56, 38, 12], [70, 28, 16], [88, 44, 16]]) ctx.fillRect(x + bx, g - bh, bw, bh);
      ctx.fillStyle = '#f2e4b8';
      for (const [bx, by] of [[22, 34], [58, 30], [92, 36], [4, 22], [74, 20]]) ctx.fillRect(x + bx, g - by, 3, 4);
    } else if (key === 'grand') {
      ctx.fillStyle = '#8fb3bd';
      ctx.fillRect(x, g - 24, w, 24);
      ctx.fillStyle = '#f4f2ec';
      for (let i = 0; i < 4; i++) rr(x + 6 + i * 26, g - 18 + (i % 2) * 6, 12, 2, 1), ctx.fill();
      ctx.fillStyle = '#f4f2ec';
      ctx.fillRect(x + 80, g - 46, 7, 22);
      ctx.fillStyle = '#c96f5a';
      ctx.fillRect(x + 80, g - 38, 7, 4);
      ctx.fillRect(x + 79, g - 50, 9, 5);
    } else {
      // Starlite: a road, a telephone pole and low hills.
      ctx.fillStyle = '#d9c39a';
      ctx.beginPath();
      ctx.ellipse(x + 30, g - 6, 50, 20, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#cdb18a';
      ctx.beginPath();
      ctx.ellipse(x + 86, g - 4, 40, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#8d877d';
      ctx.fillRect(x, g - 8, w, 8);
      ctx.fillStyle = '#efe3c8';
      for (let i = 0; i < 6; i++) ctx.fillRect(x + 4 + i * 20, g - 5, 9, 2);
      ctx.fillStyle = '#7a6858';
      ctx.fillRect(x + 66, g - 48, 2.5, 40);
      ctx.fillRect(x + 60, g - 44, 14, 2);
      ctx.fillStyle = '#7fa287';
      rr(x + 16, g - 30, 6, 22, 3);
      ctx.fill();
      rr(x + 10, g - 24, 5, 10, 2.5);
      ctx.fill();
      rr(x + 23, g - 26, 5, 9, 2.5);
      ctx.fill();
    }
    ctx.restore();
  }

  // A small painting in a frame. Crooked until the room is starred.
  function painting(kind, cx, cy, w, h, frameCol, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    if (tilt) ctx.rotate(tilt);
    ctx.fillStyle = 'rgba(60,40,28,0.12)';
    rr(-w / 2 + 2, -h / 2 + 3, w, h, 3);
    ctx.fill();
    ctx.fillStyle = frameCol;
    rr(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    const x = -w / 2 + 3.5, y = -h / 2 + 3.5, iw = w - 7, ih = h - 7;
    ctx.fillStyle = '#f3ead6';
    ctx.fillRect(x, y, iw, ih);
    ctx.beginPath();
    ctx.rect(x, y, iw, ih);
    ctx.clip();
    const gy = y + ih;
    if (kind === 'sun' || kind === 'road' || kind === 'cactus') {
      ctx.fillStyle = '#f1d3a6';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = '#e39d6f';
      circle(x + iw * 0.62, gy - ih * 0.35, ih * 0.28);
      ctx.fill();
      ctx.fillStyle = '#c98a63';
      ctx.beginPath();
      ctx.ellipse(x + iw * 0.3, gy, iw * 0.55, ih * 0.38, 0, Math.PI, 0);
      ctx.fill();
      if (kind === 'cactus') {
        ctx.fillStyle = '#6f8f76';
        rr(x + iw * 0.7, gy - ih * 0.62, 3.5, ih * 0.62, 1.7);
        ctx.fill();
        rr(x + iw * 0.7 - 4, gy - ih * 0.45, 3, ih * 0.22, 1.5);
        ctx.fill();
      }
      if (kind === 'road') {
        ctx.fillStyle = '#7a6858';
        ctx.beginPath();
        ctx.moveTo(x + iw * 0.45, gy - ih * 0.3);
        ctx.lineTo(x + iw * 0.55, gy - ih * 0.3);
        ctx.lineTo(x + iw * 0.8, gy);
        ctx.lineTo(x + iw * 0.2, gy);
        ctx.fill();
      }
    } else if (kind === 'sea' || kind === 'lighthouse' || kind === 'canoe' || kind === 'lake') {
      ctx.fillStyle = '#d7e3df';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = kind === 'lake' ? '#8fb3bd' : '#7fa3b0';
      ctx.fillRect(x, gy - ih * 0.4, iw, ih * 0.4);
      if (kind === 'lake') {
        ctx.fillStyle = '#6f8f76';
        for (const k of [0.2, 0.35, 0.8]) {
          ctx.beginPath();
          ctx.moveTo(x + iw * k, gy - ih * 0.85);
          ctx.lineTo(x + iw * k - 4, gy - ih * 0.38);
          ctx.lineTo(x + iw * k + 4, gy - ih * 0.38);
          ctx.fill();
        }
      } else if (kind === 'lighthouse') {
        ctx.fillStyle = '#f6efe0';
        ctx.fillRect(x + iw * 0.62, gy - ih * 0.85, 4, ih * 0.5);
        ctx.fillStyle = '#c96f5a';
        ctx.fillRect(x + iw * 0.62, gy - ih * 0.68, 4, 2.5);
      } else if (kind === 'canoe') {
        ctx.fillStyle = '#b5584b';
        ctx.beginPath();
        ctx.ellipse(x + iw * 0.5, gy - ih * 0.38, iw * 0.22, 2.4, 0, 0, Math.PI);
        ctx.fill();
      } else {
        ctx.fillStyle = '#f6efe0';
        ctx.beginPath();
        ctx.moveTo(x + iw * 0.45, gy - ih * 0.42);
        ctx.lineTo(x + iw * 0.45, gy - ih * 0.85);
        ctx.lineTo(x + iw * 0.65, gy - ih * 0.42);
        ctx.fill();
      }
    } else if (kind === 'peak' || kind === 'pine') {
      ctx.fillStyle = '#dfe6e0';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = '#93a8a4';
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + iw * 0.4, gy - ih * 0.75);
      ctx.lineTo(x + iw * 0.75, gy - ih * 0.3);
      ctx.lineTo(x + iw, gy - ih * 0.5);
      ctx.lineTo(x + iw, gy);
      ctx.fill();
      ctx.fillStyle = '#f6efe0';
      ctx.beginPath();
      ctx.moveTo(x + iw * 0.32, gy - ih * 0.6);
      ctx.lineTo(x + iw * 0.4, gy - ih * 0.75);
      ctx.lineTo(x + iw * 0.48, gy - ih * 0.62);
      ctx.fill();
      if (kind === 'pine') {
        ctx.fillStyle = '#5f7d6b';
        ctx.beginPath();
        ctx.moveTo(x + iw * 0.7, gy - ih * 0.8);
        ctx.lineTo(x + iw * 0.55, gy);
        ctx.lineTo(x + iw * 0.85, gy);
        ctx.fill();
      }
    } else if (kind === 'city' || kind === 'moon') {
      ctx.fillStyle = '#6f6a86';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = '#f2e4b8';
      circle(x + iw * 0.72, y + ih * 0.3, ih * 0.16);
      ctx.fill();
      if (kind === 'moon') {
        ctx.fillStyle = '#6f6a86';
        circle(x + iw * 0.76, y + ih * 0.26, ih * 0.14);
        ctx.fill();
        ctx.fillStyle = '#f2e4b8';
        for (const [a, b] of [[0.2, 0.3], [0.35, 0.6], [0.55, 0.2]]) ctx.fillRect(x + iw * a, y + ih * b, 1.5, 1.5);
      } else {
        ctx.fillStyle = '#4f4a63';
        for (const [a, bh, bw] of [[0, 0.5, 0.18], [0.2, 0.7, 0.14], [0.38, 0.45, 0.2], [0.62, 0.6, 0.16], [0.8, 0.4, 0.2]]) ctx.fillRect(x + iw * a, gy - ih * bh, iw * bw, ih * bh);
      }
    } else if (kind === 'vase') {
      ctx.fillStyle = '#efe1c6';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = '#7f9fb5';
      rr(x + iw * 0.4, gy - ih * 0.45, iw * 0.2, ih * 0.42, 3);
      ctx.fill();
      for (const [a, b, c] of [[0.35, 0.35, '#d9645a'], [0.5, 0.25, '#e8b4a0'], [0.64, 0.36, '#d9645a']]) {
        ctx.fillStyle = c;
        circle(x + iw * a, y + ih * b, ih * 0.11);
        ctx.fill();
      }
    } else {
      // Portrait: someone's distinguished grandmother.
      ctx.fillStyle = '#c9b48f';
      ctx.fillRect(x, y, iw, ih);
      ctx.fillStyle = '#7a5f8a';
      ctx.beginPath();
      ctx.ellipse(x + iw / 2, gy, iw * 0.3, ih * 0.32, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f0cfb0';
      circle(x + iw / 2, gy - ih * 0.5, ih * 0.17);
      ctx.fill();
      ctx.fillStyle = '#e6e1d8';
      circle(x + iw / 2, gy - ih * 0.66, ih * 0.13);
      ctx.fill();
    }
    ctx.restore();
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
    drawRose(s);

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
    if (supporter.yes()) drawSupporterPlaque(s);
  }

  // The Longlight Supporter plaque: a little brass plate with a purple star on
  // the lobby wall over the bin, in every hotel. Looks only.
  function drawSupporterPlaque(s) {
    const g = s.layout.floorY[0];
    const x = s.layout.stations.bin.x, y = g - 78, w = 24, h = 15;
    ctx.fillStyle = 'rgba(60,40,30,0.18)';
    rr(x - w / 2 + 1, y + 1.5, w, h, 2.5);
    ctx.fill();
    ctx.fillStyle = '#8a6a2c';
    rr(x - w / 2, y, w, h, 2.5);
    ctx.fill();
    ctx.fillStyle = '#d6b05a';
    rr(x - w / 2 + 1.5, y + 1.5, w - 3, h - 3, 1.8);
    ctx.fill();
    ctx.fillStyle = '#7b3fc4';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.2 : 5;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + h / 2 + 0.6 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6a2c';
    for (const dx of [-w / 2 + 3.5, w / 2 - 3.5]) { circle(x + dx, y + h / 2, 0.9); ctx.fill(); }
  }

  // ------------------------------------------------------------ easter eggs

  // A breakfast tray left outside room 101 (the first room on the first
  // floor), in every hotel, with a single rose in a bud vase; and a cherry
  // sticker on the elevator doors. Tapping either one answers with a
  // little burst.
  const rosePos = (s) => {
    const L = s.layout;
    const lr = L.rooms.filter((r) => r.door.y1 === L.floorY[1]).sort((a, b) => a.x - b.x)[0] || L.rooms[0];
    return { x: lr.door.x1 + 13, y: lr.door.y1 - 3 };
  };
  const cherryPos = (s) => {
    const w = SHAFT.x1 - SHAFT.x0 - 12;
    return { x: SHAFT.x0 + 6 + w - 12, y: carY(s) - 17 };
  };

  function drawRose(s) {
    const at = rosePos(s);
    ctx.save();
    ctx.translate(at.x, at.y);
    // The tray: a silver oval with a cup on its saucer.
    ctx.fillStyle = 'rgba(60,40,28,0.16)';
    ctx.beginPath();
    ctx.ellipse(1, 1.5, 12, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9b9b1';
    ctx.beginPath();
    ctx.ellipse(0, 0.6, 11.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dcdcd5';
    ctx.beginPath();
    ctx.ellipse(0, -0.4, 10.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6f2ea';
    ctx.beginPath();
    ctx.ellipse(5.5, -1, 3.6, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(3.3, -5.2, 4.4, 4.2, 1.6);
    ctx.fill();
    ctx.strokeStyle = '#f6f2ea';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(8, -3.2, 1.3, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.translate(-4, -0.8);
    ctx.scale(0.72, 0.72);
    const x = 0, y = 0;
    const sway = motion() ? Math.sin(performance.now() / 900) * 0.05 : 0;
    // Vase.
    ctx.fillStyle = 'rgba(190,214,218,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 14);
    ctx.lineTo(x + 3, y - 14);
    ctx.quadraticCurveTo(x + 2, y - 9, x + 5, y - 4);
    ctx.quadraticCurveTo(x + 6, y, x + 3, y);
    ctx.lineTo(x - 3, y);
    ctx.quadraticCurveTo(x - 6, y, x - 5, y - 4);
    ctx.quadraticCurveTo(x - 2, y - 9, x - 3, y - 14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(x - 3, y - 7, 1.4, 5);
    ctx.save();
    ctx.translate(x, y - 12);
    ctx.rotate(sway);
    // Stem and leaves.
    ctx.strokeStyle = '#5f7d6b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(1.5, -5, 0, -12);
    ctx.stroke();
    ctx.fillStyle = '#6f8f76';
    ctx.beginPath();
    ctx.ellipse(-3.2, -6, 3.4, 1.6, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(3.4, -9.5, 3.2, 1.5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Bloom: petals wrapped round a dark heart.
    ctx.fillStyle = '#c23f45';
    circle(0, -15, 4.6);
    ctx.fill();
    ctx.fillStyle = '#d9575b';
    ctx.beginPath();
    ctx.ellipse(-2.2, -14.2, 2.6, 3.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2.2, -14.2, 2.6, 3.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9e2b33';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, -16, 1.8, 0.3, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawCherry(x, y) {
    ctx.strokeStyle = '#5f7d6b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y + 1);
    ctx.quadraticCurveTo(x - 2, y - 6, x + 1, y - 8);
    ctx.moveTo(x + 3.5, y + 2);
    ctx.quadraticCurveTo(x + 3, y - 4, x + 1, y - 8);
    ctx.stroke();
    ctx.fillStyle = '#6f8f76';
    ctx.beginPath();
    ctx.ellipse(x + 4, y - 8, 3.2, 1.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    for (const [cx, cy] of [[x - 3.5, y + 3], [x + 3.5, y + 4]]) {
      ctx.fillStyle = '#b8323c';
      circle(cx, cy, 3.4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      circle(cx - 1.1, cy - 1.2, 1);
      ctx.fill();
    }
  }

  // Bo Berry, the hotel dog (js/bo.js), on his bed in the corner under the
  // linen closet. He is drawn after Maggie and the guests, so he is never
  // hidden behind them. He is the hotel's dog, so it is the guests he
  // minds: he lifts his head and wags for anyone coming in, or walking out
  // through the lobby.
  const bo = createBo();
  const boFloor = (s) => s.layout.floorY[0] + BO_SPOT.dy;
  const boX = (s) => s.layout.boX ?? BO_SPOT.x; // under the linen closet
  const boAt = (s) => ({ x: boX(s), g: boFloor(s), scale: BO_SPOT.scale, now: performance.now(), motion: motion(), font: FONT });
  function drawBo(s) {
    const comer = s.parties.find((p) => p.state === 'arriving' || (p.state === 'leaving' && p.f === 0 && !p.climb));
    bo.draw(ctx, {
      ...boAt(s),
      hotel: s.plan?.hotel || 'starlite',
      carpet: C.carpet,
      festive,
      bandana: supporter.yes(), // the Longlight Supporter kerchief
      watch: !!comer,
      watchSide: comer ? Math.sign(comer.x - boX(s)) : 0,
    });
  }

  function eggAt(s, p) {
    if (!s?.layout) return null;
    if (bo.hit(p, boFloor(s), boX(s))) return 'bo';
    const r = rosePos(s);
    if (Math.abs(p.x - r.x) < 10 && p.y > r.y - 26 && p.y < r.y + 4) return 'rose';
    const c = cherryPos(s);
    if (Math.hypot(p.x - c.x, p.y - c.y) < 13) return 'cherry';
    return null;
  }

  // A burst of hearts from the rose, of cherries from the sticker; the first
  // find ever also says so.
  function eggPop(s, kind, first) {
    if (kind === 'bo') {
      // A pat: his next reaction (js/bo.js) and a puff of hearts.
      const act = bo.pat(performance.now());
      const y0 = boFloor(s) - (act === 'belly' ? 22 : 36);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.42;
        floaters.push({ kind: 'rose', x: boX(s) - 4, y: y0, vx: Math.cos(a) * (34 + (i % 3) * 10), vy: Math.sin(a) * (50 + (i % 2) * 22), age: -0.12 - i * 0.05, spin: (i - 2.5) * 0.2 });
      }
      return;
    }
    const at = kind === 'rose' ? rosePos(s) : cherryPos(s);
    const y0 = kind === 'rose' ? at.y - 24 : at.y;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.32;
      floaters.push({ kind, x: at.x, y: y0, vx: Math.cos(a) * (40 + (i % 3) * 18), vy: Math.sin(a) * (70 + (i % 2) * 30), age: -i * 0.03, spin: (i - 4) * 0.3 });
    }
    if (first) pops.push({ x: Math.min(300, Math.max(90, at.x)), y: y0 - 26, pts: 0, age: -0.1, big: true, label: kind === 'rose' ? 'You found the rose ♥' : 'You found the cherry!', colour: '#b8323c' });
  }
  const floaters = [];
  function drawFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.age += dt;
      if (f.age < 0) continue;
      if (f.age > 1.3) { floaters.splice(i, 1); continue; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 60 * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, 2.4 * (1.3 - f.age));
      ctx.translate(f.x, f.y);
      ctx.rotate(f.spin * f.age);
      if (f.kind === 'rose') heart(-5, -5, 10, '#d9575b');
      else drawCherry(0, 0);
      ctx.restore();
    }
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
    if (st.has('baskets') && s.baskets) {
      // The welcome basket shelf: a wall shelf on brackets with the baskets
      // in stock, and a ring while the next one is made up.
      const R = S.baskets.rect, cx = (R.x0 + R.x1) / 2;
      ctx.fillStyle = 'rgba(78,61,49,0.12)';
      rr(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0, 8);
      ctx.fill();
      ctx.fillStyle = '#8a6a4a';
      rr(R.x0 + 1, R.y1 - 12, R.x1 - R.x0 - 2, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#6f553c';
      for (const bx of [R.x0 + 7, R.x1 - 11]) { ctx.fillRect(bx, R.y1 - 6, 4, 6); }
      const n = s.baskets.stock;
      for (let i = 0; i < RULES.basketShelf; i++) {
        const bx = cx - 21 + i * 22;
        if (i < n) item('basket', bx, R.y1 - 33, 20);
        else {
          ctx.strokeStyle = 'rgba(78,61,49,0.25)';
          ctx.setLineDash([2.5, 2.5]);
          ctx.lineWidth = 1.2;
          rr(bx + 2, R.y1 - 25, 16, 12, 4);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (n < RULES.basketShelf) ring(R.x1 - 4, R.y0 + 6, 6, s.baskets.timer / RULES.basketRestock, C.mustard);
      if (act?.kind === 'basket') ring(R.x0 + 4, R.y0 + 6, 7, act.t / act.total, C.money);
    }
    if (st.has('laundry') && S.press) drawPress(s, S.press.rect, act);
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

  // The laundry press (the Grand): a steam press on a cabinet, a ring while
  // a garment presses, and a little rail for finished garments in their
  // party's colour.
  function drawPress(s, R, act) {
    const L = s.laundry || { pressing: null, rail: [] };
    const cx = (R.x0 + R.x1) / 2, w = R.x1 - R.x0;
    ctx.fillStyle = '#8f7a63';
    rr(R.x0, R.y0, w, R.y1 - R.y0, 8);
    ctx.fill();
    // Cabinet and the press on top: a padded bed and a hinged lid.
    ctx.fillStyle = '#e9dcc4';
    rr(R.x0 + 4, R.y0 + 22, w - 8, R.y1 - R.y0 - 26, 5);
    ctx.fill();
    ctx.fillStyle = '#c9b48f';
    ctx.fillRect(R.x0 + 4, R.y0 + 34, w - 8, 2);
    ctx.fillStyle = '#5b4a3b';
    rr(R.x0 + 6, R.y0 + 15, w - 12, 7, 3);
    ctx.fill();
    const open = L.pressing ? 0 : 0.35;
    ctx.save();
    ctx.translate(R.x0 + 7, R.y0 + 15);
    ctx.rotate(-open);
    ctx.fillStyle = '#c9a85a';
    rr(0, -7, w - 14, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#5b4a3b';
    rr(w - 22, -11, 9, 4, 2);
    ctx.fill();
    ctx.restore();
    if (L.pressing) {
      if (motion()) {
        const t = performance.now() / 600;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 3; i++) {
          const k = (t + i / 3) % 1;
          circle(cx - 8 + i * 8, R.y0 + 6 - k * 10, 2.5 + k * 2);
          ctx.fill();
        }
      }
      ring(R.x1 - 4, R.y0 + 4, 7, L.pressing.t / L.pressing.total, C.mustard);
    }
    // Finished garments wait on hangers at the front of the cabinet.
    (L.rail || []).forEach((gm, i) => {
      const hx = R.x0 + 13 + i * 18, hy = R.y0 + 38;
      item('garment', hx - 8, hy, 16, gm.colour);
    });
    if (act?.kind === 'pressIn' || act?.kind === 'pressOut') ring(R.x0 + 4, R.y0 + 4, 7, act.t / act.total, C.money);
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

  // Sand tracked in by Surfers: a low drift in front of the door, with a
  // few grains and footprints. Drawn in the door's lower third so the
  // number, bubble and hearts stay clear.
  function drawSand(d) {
    const w = d.x1 - d.x0;
    ctx.fillStyle = 'rgba(222,190,128,0.92)';
    ctx.beginPath();
    ctx.moveTo(d.x0 - 10, d.y1);
    ctx.quadraticCurveTo(d.x0 + w * 0.2, d.y1 - 12, d.x0 + w * 0.5, d.y1 - 8);
    ctx.quadraticCurveTo(d.x0 + w * 0.8, d.y1 - 14, d.x1 + 12, d.y1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(178,140,82,0.85)';
    for (const [u, v, rad] of [[0.1, 5, 1.6], [0.3, 7, 1.2], [0.55, 4, 1.5], [0.75, 8, 1.1], [0.95, 3, 1.4]]) {
      circle(d.x0 + w * u, d.y1 - v, rad);
      ctx.fill();
    }
  }

  // The beach shack on the sun deck (the boardwalk): a striped awning over
  // three hooks, aloe, buckets and the broom, each its own tap target.
  function drawShack(s) {
    const S = s.layout.stations;
    if (!S.aloe || !s.stations?.has('shack')) return;
    const x0 = S.aloe.rect.x0 - 6, x1 = S.broom.rect.x1 + 6;
    const y1 = S.aloe.rect.y1 + 6, y0 = S.aloe.rect.y0 - 22;
    // The counter and its awning.
    ctx.fillStyle = '#e9c98a';
    rr(x0, y0 + 12, x1 - x0, y1 - y0 - 12, 5);
    ctx.fill();
    const n = 8, sw = (x1 - x0 + 8) / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#fbf5e6' : '#df7a64';
      ctx.beginPath();
      ctx.moveTo(x0 - 4 + i * sw, y0);
      ctx.lineTo(x0 - 4 + (i + 1) * sw, y0);
      ctx.lineTo(x0 - 4 + (i + 1) * sw, y0 + 12);
      ctx.quadraticCurveTo(x0 - 4 + (i + 0.5) * sw, y0 + 18, x0 - 4 + i * sw, y0 + 12);
      ctx.closePath();
      ctx.fill();
    }
    for (const k of ['aloe', 'bucket', 'broom']) {
      const R = S[k].rect;
      ctx.fillStyle = '#fbf5e6';
      rr(R.x0 + 2, R.y0 + 8, R.x1 - R.x0 - 4, R.y1 - R.y0 - 10, 6);
      ctx.fill();
      item(k, R.x0 + 8, R.y0 + 12, 28);
    }
  }

  // The patio cooler on the roof patio (the canyon motor lodge): a cooler
  // chest under a sun shade, the ice and the star blankets each their own
  // tap target.
  function drawCooler(s) {
    const S = s.layout.stations;
    if (!S.ice || !s.stations?.has('cooler')) return;
    const x0 = S.ice.rect.x0 - 6, x1 = S.blanket.rect.x1 + 6;
    const y1 = S.ice.rect.y1 + 6, y0 = S.ice.rect.y0 + 1;
    // A turquoise chest with a white lid (the ramada over the patio shades
    // it, and the name board hangs just above).
    ctx.fillStyle = 'rgba(90,50,30,0.14)';
    rr(x0 + 2, y0 + 3, x1 - x0, y1 - y0, 6);
    ctx.fill();
    ctx.fillStyle = '#3f8f94';
    rr(x0, y0, x1 - x0, y1 - y0, 6);
    ctx.fill();
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(x0 + 3, y0 + 2, x1 - x0 - 6, 3);
    ctx.fillStyle = '#2f7479';
    ctx.fillRect(x0, y1 - 6, x1 - x0, 2);
    for (const k of COOLER) {
      const R = S[k].rect;
      ctx.fillStyle = '#fbf5e6';
      rr(R.x0 + 2, R.y0 + 8, R.x1 - R.x0 - 4, R.y1 - R.y0 - 10, 6);
      ctx.fill();
      item(k, R.x0 + 8, R.y0 + 12, 28);
    }
  }

  // The crypt cupboard (the castle inn): an old oak cupboard on B1, its doors
  // open on the candles and the hot-water bottles, each its own tap target.
  function drawCupboard(s) {
    const S = s.layout.stations;
    if (!S.candle || !s.stations?.has('cupboard')) return;
    const x0 = S.candle.rect.x0 - 4, x1 = S.hotwater.rect.x1 + 1;
    const y1 = S.candle.rect.y1 + 6, y0 = S.candle.rect.y0 - 10;
    ctx.fillStyle = '#5e4636';
    rr(x0, y0, x1 - x0, y1 - y0, 5);
    ctx.fill();
    ctx.fillStyle = '#4a372b';
    ctx.fillRect(x0 - 3, y0 - 3, x1 - x0 + 6, 6);
    for (const k of CUPBOARD) {
      const R = S[k].rect;
      ctx.fillStyle = '#efe6d4';
      rr(R.x0 + 2, R.y0 + 8, R.x1 - R.x0 - 4, R.y1 - R.y0 - 10, 6);
      ctx.fill();
      item(k, R.x0 + 8, R.y0 + 12, 28);
    }
  }

  // The canopy post (the treetop lodge): a little roofed post standing in
  // the middle of the rope bridge, bug spray on the low shelf and binoculars
  // on the one above, each its own tap target.
  function drawCanopy(s) {
    const S = s.layout.stations;
    if (!S.bugspray || !s.stations?.has('canopy')) return;
    const lo = S.bugspray.rect, hi = S.binoculars.rect;
    const x0 = lo.x0 - 3, x1 = lo.x1 + 3, y0 = hi.y0 - 4, y1 = lo.y1 + 6;
    ctx.fillStyle = 'rgba(60,40,24,0.16)';
    rr(x0 + 2, y0 + 3, x1 - x0, y1 - y0, 4);
    ctx.fill();
    ctx.fillStyle = '#8a5f3e';
    rr(x0, y0, x1 - x0, y1 - y0, 4);
    ctx.fill();
    ctx.fillStyle = shade('#8a5f3e', 0.14);
    ctx.fillRect(x0 + 2, y0 + 2, 2, y1 - y0 - 4);
    // A mossy cap board over it (the floor above is close).
    ctx.fillStyle = '#5e7a4e';
    rr(x0 - 4, y0 - 3, x1 - x0 + 8, 6, 3);
    ctx.fill();
    ctx.fillStyle = shade('#5e7a4e', 0.15);
    ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, 1.2);
    for (const k of CANOPY) {
      const R = S[k].rect;
      ctx.fillStyle = '#f3e7cc';
      rr(R.x0 + 2, R.y0 + 3, R.x1 - R.x0 - 4, R.y1 - R.y0 - 5, 5);
      ctx.fill();
      item(k, R.x0 + 8, R.y0 + 6, 28);
    }
  }

  // The warming hut (the ice hotel): a little timber hut on the top floor
  // beside the lift, a wool throw on the low shelf and a mug of cocoa on the
  // one above, each its own tap target, snow on its roof.
  function drawHut(s) {
    const S = s.layout.stations;
    if (!S.throw || !s.stations?.has('hut')) return;
    const lo = S.throw.rect, hi = S.cocoa.rect;
    const x0 = lo.x0 - 3, x1 = lo.x1 + 3, y0 = hi.y0 - 2, y1 = lo.y1 + 6;
    ctx.fillStyle = 'rgba(40,50,70,0.16)';
    rr(x0 + 2, y0 + 3, x1 - x0, y1 - y0, 4);
    ctx.fill();
    ctx.fillStyle = '#9a6a48';
    rr(x0, y0, x1 - x0, y1 - y0, 4);
    ctx.fill();
    ctx.fillStyle = shade('#9a6a48', -0.14);
    for (let y = y0 + 9; y < y1 - 2; y += 9) ctx.fillRect(x0 + 1, y, x1 - x0 - 2, 1);
    // Its roof board, and the snow on it.
    ctx.fillStyle = '#6b4a34';
    rr(x0 - 4, y0 - 5, x1 - x0 + 8, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#fbfbf8';
    rr(x0 - 3, y0 - 8, x1 - x0 + 6, 4.4, 2.2);
    ctx.fill();
    for (const k of HUT) {
      const R = S[k].rect;
      ctx.fillStyle = '#f6ecd8';
      rr(R.x0 + 2, R.y0 + 3, R.x1 - R.x0 - 4, R.y1 - R.y0 - 5, 5);
      ctx.fill();
      item(k, R.x0 + 8, R.y0 + 6, 28);
    }
  }

  // Chapter 2's River Road stations, each two shelves on an upper floor
  // like the warming hut: the deck locker, pie safe, bathhouse, signal box
  // and porter's stand, each in its own wood or paint (grey-box until the
  // hotel's building art draws its own).
  const RIVER_STATIONS = {
    locker: { body: '#3f5f8f', cap: '#e8e1d0', shelf: '#f3ecdc' },
    piesafe: { body: '#b98d52', cap: '#8a5f3e', shelf: '#f6ecd8', punched: true },
    bathhouse: { body: '#a9714c', cap: '#6b4a34', shelf: '#f6ecd8', steam: true },
    signalbox: { body: '#5b3b2e', cap: '#b5584b', shelf: '#f3e7cc' },
    porter: { body: '#2f5a47', cap: '#b8862c', shelf: '#f3ecdc' },
  };
  function drawRiverStations(s) {
    const S = s.layout.stations;
    for (const [st, look] of Object.entries(RIVER_STATIONS)) {
      if (!s.stations?.has(st)) continue;
      const [lo, hi] = UPSTAIRS_ITEMS[st].map((k) => S[k]?.rect);
      if (!lo || !hi) continue;
      const x0 = Math.min(lo.x0, hi.x0) - 3, x1 = Math.max(lo.x1, hi.x1) + 3, y0 = Math.min(lo.y0, hi.y0) - 3, y1 = Math.max(lo.y1, hi.y1) + 6;
      ctx.fillStyle = 'rgba(40,30,24,0.16)';
      rr(x0 + 2, y0 + 3, x1 - x0, y1 - y0, 4);
      ctx.fill();
      ctx.fillStyle = look.body;
      rr(x0, y0, x1 - x0, y1 - y0, 4);
      ctx.fill();
      ctx.fillStyle = shade(look.body, 0.14);
      ctx.fillRect(x0 + 2, y0 + 2, 2, y1 - y0 - 4);
      if (look.punched) {
        // The pie safe's punched-tin doors.
        ctx.fillStyle = 'rgba(255,240,210,0.5)';
        for (let yy = y0 + 6; yy < y1 - 4; yy += 6) for (const xx of [x0 + 2.5, x1 - 3.5]) ctx.fillRect(xx, yy, 1.2, 1.2);
      }
      ctx.fillStyle = look.cap;
      rr(x0 - 4, y0 - 4, x1 - x0 + 8, 6, 3);
      ctx.fill();
      if (look.steam && motion()) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const dx of [0.3, 0.7]) {
          const sx = x0 + (x1 - x0) * dx, ph = Math.sin(tt * 2 + dx * 6) * 2;
          ctx.moveTo(sx, y0 - 5);
          ctx.quadraticCurveTo(sx + ph, y0 - 10, sx, y0 - 15);
        }
        ctx.stroke();
      }
      for (const k of UPSTAIRS_ITEMS[st]) {
        const R = S[k].rect;
        ctx.fillStyle = look.shelf;
        rr(R.x0 + 2, R.y0 + 3, R.x1 - R.x0 - 4, R.y1 - R.y0 - 5, 5);
        ctx.fill();
        item(k, R.x0 + 8, R.y0 + 6, 28);
      }
    }
  }

  // A green rook badge: Rook's mark on whatever she has meddled with.
  function rookBadge(x, y, r = 10) {
    ctx.fillStyle = '#2f7d5b';
    circle(x, y, r);
    ctx.fill();
    ctx.strokeStyle = '#e3b94f';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // A little chess rook.
    const k = r / 10;
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(x - 4 * k, y + 3 * k, 8 * k, 2.4 * k);
    ctx.fillRect(x - 2.6 * k, y - 2 * k, 5.2 * k, 5.2 * k);
    ctx.fillRect(x - 4 * k, y - 5 * k, 8 * k, 3 * k);
    ctx.fillStyle = '#2f7d5b';
    for (const dx of [-1.6, 1.6]) ctx.fillRect(x + (dx - 0.6) * k, y - 5 * k, 1.2 * k, 1.6 * k);
  }

  // Chapter 2's shortcuts: the supply chute's hatch and the mail tube's
  // brass mouth on the lobby's back wall, and the grain spout's trough and
  // the zip lines' cables wherever a hotel has them.
  function drawShortcuts(s) {
    const L = s.layout;
    for (const ln of L.links || []) {
      if (ln.x1 == null) continue;
      const ya = L.floorY[ln.f0], yb = L.floorY[ln.f1];
      if (ln.kind === 'spout') {
        ctx.strokeStyle = 'rgba(60,40,24,0.25)';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ln.x + 2, ya - 4);
        ctx.lineTo(ln.x1 + 2, yb - 2);
        ctx.stroke();
        ctx.strokeStyle = '#b98d52';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(ln.x, ya - 6);
        ctx.lineTo(ln.x1, yb - 4);
        ctx.stroke();
        ctx.strokeStyle = '#8a5f3e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ln.x, ya - 10);
        ctx.lineTo(ln.x1, yb - 8);
        ctx.stroke();
        ctx.lineCap = 'butt';
      } else if (ln.kind === 'zip') {
        ctx.strokeStyle = '#3a3340';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ln.x, ya - 76);
        ctx.lineTo(ln.x1, yb - 76);
        ctx.stroke();
        ctx.fillStyle = '#6b4a34';
        for (const [px, py] of [[ln.x, ya], [ln.x1, yb]]) ctx.fillRect(px - 2, py - 82, 4, 10);
      }
    }
    const S = L.stations;
    const C2 = s.chute, T = s.tube;
    if (S.chute && C2) {
      const R = S.chute.rect, w = R.x1 - R.x0;
      // The chute comes down the wall into a hatch with a tray.
      ctx.fillStyle = '#9aa3a8';
      ctx.fillRect(R.x0 + w * 0.3, L.floorTop[0], w * 0.4, R.y0 - L.floorTop[0]);
      ctx.fillStyle = '#7d868c';
      rr(R.x0, R.y0, w, R.y1 - R.y0, 6);
      ctx.fill();
      ctx.fillStyle = '#3a3f44';
      rr(R.x0 + 6, R.y0 + 6, w - 12, R.y1 - R.y0 - 18, 4);
      ctx.fill();
      ctx.fillStyle = '#b8862c';
      rr(R.x0 + 3, R.y1 - 10, w - 6, 7, 3);
      ctx.fill();
      // A down arrow on the hatch.
      ctx.fillStyle = '#e3b94f';
      ctx.beginPath();
      ctx.moveTo(R.x0 + w / 2 - 6, R.y0 + 14);
      ctx.lineTo(R.x0 + w / 2 + 6, R.y0 + 14);
      ctx.lineTo(R.x0 + w / 2, R.y0 + 22);
      ctx.closePath();
      ctx.fill();
    }
    if (S.tube && T) {
      const R = S.tube.rect, w = R.x1 - R.x0, cx = R.x0 + w / 2;
      // The brass pipe runs up through the ceiling.
      ctx.fillStyle = '#c99a4a';
      ctx.fillRect(cx - 5, L.floorTop[0], 10, R.y0 - L.floorTop[0] + 6);
      ctx.fillStyle = 'rgba(255,240,200,0.45)';
      ctx.fillRect(cx - 3, L.floorTop[0], 2, R.y0 - L.floorTop[0] + 6);
      ctx.fillStyle = '#b8862c';
      rr(R.x0 + 4, R.y0 + 4, w - 8, R.y1 - R.y0 - 8, 8);
      ctx.fill();
      ctx.fillStyle = '#4e3d31';
      circle(cx, R.y0 + (R.y1 - R.y0) / 2, 9);
      ctx.fill();
      ctx.strokeStyle = '#e3b94f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // A capsule on its way up, rising into the pipe.
      if (T.flight) {
        const u = Math.min(1, T.flight.t / Math.max(0.1, T.flight.total));
        const y = R.y0 + 10 - u * (R.y0 + 10 - L.floorTop[0]);
        if (y > L.floorTop[0] + 4) {
          ctx.fillStyle = '#e3b94f';
          rr(cx - 4, y - 8, 8, 14, 4);
          ctx.fill();
        }
      }
    }
  }

  // Rival shifts: Rook's coach waves at a one-heart party in the lobby (a
  // green ring runs down the seconds before they board it), and her truck
  // parks across the street door while it blocks arrivals.
  function drawRival(s) {
    // A jammed chute or tube wears her badge, wobbling, until it's cleared.
    for (const key of ['chute', 'tube']) {
      const st = s.layout.stations[key];
      if (st && s[key]?.jammed) rookBadge(st.rect.x0 + 22, st.rect.y0 - 8 + (motion() ? Math.sin(tt * 9) * 1.5 : 0), 11);
    }
    const R = s.rival;
    if (!R) return;
    for (const p of s.parties) {
      if (p.coachSince == null || p.state !== 'lobby') continue;
      const left = Math.max(0, 1 - (s.t - p.coachSince) / RIVAL.coachWait);
      const x = p.x + 4, y = s.layout.floorY[0] - 92;
      ctx.fillStyle = '#f6efe0';
      circle(x, y, 13);
      ctx.fill();
      ctx.strokeStyle = '#2f7d5b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      ctx.stroke();
      rookBadge(x, y, 9);
    }
    if (R.doorUntil > s.t) {
      const g = s.layout.floorY[0], x = BUILDING.x0 - 10;
      const bob = motion() ? Math.sin(tt * 18) * 0.6 : 0;
      ctx.fillStyle = 'rgba(40,30,24,0.2)';
      ctx.beginPath();
      ctx.ellipse(x + 30, g + 1, 34, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f7d5b';
      rr(x, g - 52 + bob, 58, 44, 7);
      ctx.fill();
      ctx.fillStyle = '#bfe0f2';
      rr(x + 36, g - 46 + bob, 18, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#e3b94f';
      ctx.fillRect(x + 2, g - 26 + bob, 54, 3);
      ctx.fillStyle = '#2d2622';
      for (const wx of [x + 12, x + 46]) {
        circle(wx, g - 6, 7);
        ctx.fill();
      }
      rookBadge(x + 18, g - 38 + bob, 9);
      const left = Math.ceil(R.doorUntil - s.t);
      text(`${left}`, x + 46, g - 58, 12, '#2f7d5b', 'center', '800');
    }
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

    // The doorway (frame and painting) is part of the still picture; it is
    // drawn again only over a drop highlight, which sits behind it.
    if (dragParty && canRoom(s, dragParty, r)) drawDoorway(s, lr, r);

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
    if (lr.large) {
      // A large room has double doors: two leaves, mirrored, with their
      // handles meeting at the seam (size reads without colour).
      const half = { ...d, x1: (d.x0 + d.x1) / 2 };
      doorDetail(ctx, half, look.door.id);
      ctx.save();
      ctx.translate(d.x0 + d.x1, 0);
      ctx.scale(-1, 1);
      doorDetail(ctx, half, look.door.id);
      ctx.restore();
      ctx.fillStyle = 'rgba(40,20,10,0.32)';
      ctx.fillRect(half.x1 - 0.8, d.y0 + 4, 1.6, d.y1 - d.y0 - 4);
    } else doorDetail(ctx, d, look.door.id);
    doorDecor(ctx, d, look.doorDecor.id, tt);
    if (opts.shapes) {
      // The colour's shape sits in the top panel, or lower down when the
      // door style or a wreath fills the top.
      const dh = d.y1 - d.y0;
      const low = ['arch', 'porthole', 'transom'].includes(look.door.id) || look.doorDecor.id === 'wreath';
      colourShape(r.colour, (d.x0 + d.x1) / 2, low ? d.y0 + dh * 0.62 : d.y0 + 8 + (dh - 24) / 4, 9, 'rgba(246,239,224,0.9)');
    }
    // A resting guest hangs a "sleeping" sign on the knob.
    if (p && p.state === 'resting' && d.y1 - d.y0 > 60) {
      const kx = d.x1 - 9, ky = (d.y0 + d.y1) / 2 + 4;
      ctx.save();
      ctx.translate(kx, ky + 2);
      ctx.rotate(motion() ? Math.sin(performance.now() / 700 + lr.x) * 0.06 : 0);
      ctx.fillStyle = C.cream;
      rr(-7, 4, 14, 24, 4);
      ctx.fill();
      ctx.fillStyle = col;
      circle(0, 9, 3);
      ctx.fill();
      ctx.fillStyle = C.cream;
      circle(0, 9, 1.8);
      ctx.fill();
      text('z', 0, 24, 10, C.ink, 'center', 'italic 800');
      ctx.restore();
    }

    // A welcome basket waiting by the door of a free room.
    if (r.basket) item('basket', d.x0 - 19, d.y1 - 17, 17);

    // Sand left by Surfers: a drift of it across the floor at the door.
    if (r.sandy) drawSand(d);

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
      if ((acting?.kind === 'clean' || acting?.kind === 'sweep') && acting.targetId === r.id) ring(bx, by, 12, acting.t / acting.total, C.money);
      if (r.sandy) item('broom', bx - 11, by - 11, 22); // sweep it first
      else if (!(acting?.kind === 'clean' && acting.targetId === r.id)) sparkle(bx, by, C.barSoft);
    } else if (p) {
      if (p.state === 'awaitBags' || (p.state === 'toRoom' && p.bagsLeft > 0)) {
        bubble(bx, by);
        bag(bx - 9, by - 10, p.colour, 18);
      } else if (p.state === 'request') {
        bubble(bx, by);
        // A garment to press shows in the party's colour, so the one on the
        // rail can be matched to its door; once pressed it sparkles.
        item(p.want, bx - 12, by - 12, 24, p.colour);
        if (p.garment === 'ready') star(bx + 13, by - 13, 6, GOLD);
      } else if (p.state === 'laundry') {
        // Out for pressing: a faded garment, and the press's progress
        // around the bubble while it is in.
        bubble(bx, by);
        ctx.save();
        ctx.globalAlpha = 0.4;
        item('pressing', bx - 12, by - 12, 24, p.colour);
        ctx.restore();
        const P = s.laundry?.pressing;
        if (P && P.garment.partyId === p.id) ring(bx, by, 12, P.t / P.total, C.mustard);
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
      if (p.star) star(mx, my - (isNoisy(s, r.id) || g.lightSleeper || g.vip ? 16 : 0), 7, GOLD);
      if (p.honour) rosette(mx, my - (isNoisy(s, r.id) || g.lightSleeper || g.vip ? 18 : 0), 1.05);
    }
  }

  // Around each door: a frame, a mat on the runner, and a painting above
  // when the floor is tall enough. Paintings hang crooked in unstarred rooms.
  function drawDoorway(s, lr, r) {
    const d = lr.door;
    const st = STYLE[s.plan?.hotel] || STYLE.starlite;
    // A soft shadow and a wooden frame in the door's own shape.
    const door = r.state === 'boarded' ? 'panel' : look.door.id;
    if (house && houseDoorFrame(ctx, hotelKey, d, door !== 'arch')) return;
    ctx.fillStyle = 'rgba(60,40,28,0.12)';
    doorPath(ctx, { x0: d.x0 - 4, y0: d.y0 - 3, x1: d.x1 + 7, y1: d.y1 }, door);
    ctx.fill();
    ctx.fillStyle = shade(st.frame, 0.42);
    doorPath(ctx, { x0: d.x0 - 5, y0: d.y0 - 5, x1: d.x1 + 5, y1: d.y1 }, door);
    ctx.fill();
    ctx.strokeStyle = shade(st.frame, 0.18);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = shade(st.frame, 0.6);
    doorPath(ctx, { x0: d.x0 - 3.5, y0: d.y0 - 3.5, x1: d.x1 + 3.5, y1: d.y1 }, door);
    ctx.fill();
    ctx.fillStyle = shade(st.frame, 0.42);
    doorPath(ctx, { x0: d.x0 - 2.5, y0: d.y0 - 2.5, x1: d.x1 + 2.5, y1: d.y1 }, door);
    ctx.fill();
    // Plinth blocks at the foot of the frame.
    ctx.fillStyle = shade(st.frame, 0.28);
    ctx.fillRect(d.x0 - 6, d.y1 - 11, 6, 11);
    ctx.fillRect(d.x1, d.y1 - 11, 6, 11);
    // Painting.
    const top = lr.cell.y0 + 10, room = d.y0 - 44 - top;
    if (room >= 24 && r.state !== 'boarded') {
      const h = Math.min(32, room), w = Math.round(h * 1.35);
      const i = s.layout.rooms.indexOf(lr);
      const stars = s.upgrades?.stars?.[r.id] || 0;
      const tilt = s.upgrades && stars === 0 ? (i % 2 ? 0.07 : -0.06) : 0;
      painting(st.art[i % st.art.length], lr.x, top + room / 2 + 2, w, h, st.frame, tilt);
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
      // A water stain (each house keeps it clear of its own wall pieces).
      const sx = (house?.stain ?? 118) - 118;
      ctx.fillStyle = 'rgba(140,107,82,0.16)';
      ctx.beginPath();
      ctx.ellipse(118 + sx, top + 12, 24, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(132 + sx, top + 19, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A wall clock that keeps the shift's own time (in a case of the
    // house's own from Hotel 2 on).
    if (!s.stations?.has('tools')) {
      let cx = L.clockX ?? 172, cy = top + 22, long = 6, short = 4; // over the toolbox
      if (house) {
        clockPendulum(ctx, hotelKey, cx, cy, tt);
        ({ x: cx, y: cy, long, short } = houseClockFace(hotelKey, cx, cy));
      } else {
        ctx.fillStyle = shade(C.lobbyWall, -0.3);
        circle(cx, cy, 11);
        ctx.fill();
        ctx.fillStyle = '#fbf6ea';
        circle(cx, cy, 8.5);
        ctx.fill();
      }
      const t = (s.clock || 0) / 10;
      ctx.strokeStyle = C.ink;
      ctx.lineCap = 'round';
      ctx.lineWidth = house ? 1.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(-t) * long, cy - Math.cos(-t) * long);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(-t / 12 + 1) * short, cy - Math.cos(-t / 12 + 1) * short);
      ctx.stroke();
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
    // The corner piece stands a little right of centre, leaving the front
    // of the corner to Bo Berry's bed (js/bo.js).
    const lx = L.stations.towel.x; // the linen closet's middle (223 in most lobbies)
    drawLobbyPiece(ctx, look.lobbyPiece.id, lx + 6, g, tt);
    if (tier >= 3) {
      ctx.fillStyle = C.slab;
      ctx.fillRect(lx - 1, top, 2, 14);
      ctx.fillStyle = '#fbe9b7';
      ctx.beginPath();
      ctx.moveTo(lx - 10, top + 22);
      ctx.lineTo(lx + 14, top + 22);
      ctx.lineTo(lx + 8, top + 12);
      ctx.lineTo(lx - 4, top + 12);
      ctx.fill();
    }
  }

  function posOf(s, m) {
    const L = s.layout;
    if (m.lift && m.lift.phase !== 'call') return { x: L.shaftX, y: levelY(L, s.elevator.pos), inCar: true };
    // A split level's few steps between half floors are in sight; the back
    // stairs aren't.
    if (m.climb?.via === 'steps') {
      const u = Math.min(1, m.climb.t / m.climb.total);
      const [a, b] = L.split.at;
      const up = m.climb.to > m.climb.from;
      const lowToHigh = m.climb.from % 2 === 1; // odd half floors are the low halves, left of the steps
      return { x: m.x + (u - 0.5) * (b - a) * 0.5 * (lowToHigh ? 1 : -1), y: L.floorY[m.climb.from] + (L.floorY[m.climb.to] - L.floorY[m.climb.from]) * u, up };
    }
    // A ladder (the treetop lodge) or an ice slide is in sight too: straight
    // up or down at the link's own x. A slide runs down the outside of the
    // wall, so she goes out to it at the start and back in at the foot.
    if (m.climb?.via === 'ladder' || m.climb?.via === 'slide') {
      const u = Math.min(1, m.climb.t / m.climb.total);
      let x = m.x;
      if (m.climb.via === 'slide') {
        const out = Math.min(1, u / 0.12, (1 - u) / 0.12);
        x = m.x + (slideX(m.x) - m.x) * Math.max(0, out);
      }
      return { x, y: L.floorY[m.climb.from] + (L.floorY[m.climb.to] - L.floorY[m.climb.from]) * u, up: m.climb.to > m.climb.from, onLink: m.climb.via };
    }
    // Chapter 2's rides (the grain spout, zip lines) carry her from one
    // spot to another, across as well as down.
    if (m.climb?.via === 'spout' || m.climb?.via === 'zip') {
      const u = Math.min(1, m.climb.t / m.climb.total);
      const x0 = m.climb.x0 ?? m.x, x1 = m.climb.x1 ?? m.x;
      return { x: x0 + (x1 - x0) * u, y: L.floorY[m.climb.from] + (L.floorY[m.climb.to] - L.floorY[m.climb.from]) * u, onLink: m.climb.via, facing: x1 < x0 ? -1 : 1 };
    }
    if (m.climb) return null; // guests take the back stairs, out of sight
    return { x: m.x, y: L.floorY[m.f] };
  }

  function carY(s) {
    return levelY(s.layout, s.elevator.pos);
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
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x0 + 3, y - h + 4, 3, h - 8);
    ctx.fillRect(x0 + dw + 3, y - h + 4, 3, h - 8);
    ctx.fillStyle = C.shaftDark;
    ctx.fillRect(x0 + dw - 1, y - h, 2, h);
    const c = cherryPos(s);
    drawCherry(c.x, c.y);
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
      drawParty(x, y, p, p.state === 'leaving' ? 0.55 : 1, false, s.t + p.id, heartsShown(p));
      if (p.state === 'lobby' || p.state === 'arriving') {
        hearts(x, y - 66, heartsShown(p), 0.5);
        if (bigParty(s, p)) sizePlaque(x - 22, y - 80);
      }
    }
  }

  // A party: one to four figures in the party colour, with a mark for the type
  // (the critic passes for a tourist until checkout).
  function drawParty(x, y, p, alpha, lifted, phase, mood) {
    // A guest of honour is drawn as their look, with a touch of their own
    // (Cornelius Vane is 'vane': sunglasses and a trilby).
    // (Ida Wren and Sir Percival have looks of their own: js/guest-looks.js.)
    const type = p.honour === 'grand' ? 'vane' : HONOUR_LOOKS[p.honour] || (p.star ? 'star' : p.honour ? p.type : guestOf(p).looksLike || p.type);
    const walking = ['arriving', 'toRoom', 'leaving'].includes(p.state) && !lifted;
    const n = p.size || 1;
    const kids = KID_TYPES.has(type) ? n - 2 : p.honour === 'stillwater' ? 2 : 0; // Walt Pedersen's two grandkids
    const spread = n > 1 ? 7 : 0;
    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = n - 1; i >= 0; i--) {
      const fx = x + (i - (n - 1) / 2) * spread * 1.4;
      const small = i >= n - kids;
      drawGuest(fx, y, p.colour, 1, lifted && i === 0, phase + i * 0.37, small ? 0.68 : 1, type, { seed: p.id * 7 + i, walking, mood, role: i });
    }
    ctx.restore();
    // Type marks drawn once per party.
    ctx.save();
    ctx.globalAlpha = alpha;
    const hx = x - ((n - 1) / 2) * spread * 1.4, hy = y - 48;
    if (type === 'honeymooners') heart(x, y - 66, 6, C.heart);
    if (type === 'vip') crown(hx, hy - 14);
    if (type === 'star') starTwinkles(x, y, phase, n);
    if (p.honour) rosette(hx + 9, y - 34, 1);
    ctx.restore();
  }

  // The gold rosette a guest of honour wears, and the one by their door.
  function rosette(x, y, k = 1) {
    ctx.fillStyle = C.heart;
    for (const dx of [-2.6, 2.6]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * k - 2 * k, y + 2 * k);
      ctx.lineTo(x + dx * k * 1.5 - 2 * k, y + 11 * k);
      ctx.lineTo(x + dx * k * 1.2, y + 8.5 * k);
      ctx.lineTo(x + dx * k * 1.5 + 2 * k, y + 11 * k);
      ctx.lineTo(x + dx * k + 2 * k, y + 2 * k);
      ctx.fill();
    }
    ctx.fillStyle = GOLD;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circle(x + Math.cos(a) * 4 * k, y + Math.sin(a) * 4 * k, 2.4 * k);
      ctx.fill();
    }
    ctx.fillStyle = '#f3dc9a';
    circle(x, y, 3 * k);
    ctx.fill();
  }

  // A big party in a hotel with large rooms carries a small "3+" plaque, the
  // same one a small door flashes when they are dropped on it.
  function sizePlaque(x, y) {
    ctx.fillStyle = C.cream;
    rr(x - 11, y - 8, 22, 15, 5);
    ctx.fill();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(`${RULES.bigParty}+`, x, y + 3.5, 10, C.ink, 'center', '800');
  }

  // A star guest: a few gold twinkles that come and go around them.
  const GOLD = '#d6a441';
  function starTwinkles(x, y, phase, n) {
    const w = 18 + (n - 1) * 6;
    const spots = [[-w, -58, 0], [w, -44, 1.3], [-w + 4, -22, 2.6], [w - 2, -74, 3.9]];
    for (const [dx, dy, off] of spots) {
      const k = motion() ? Math.max(0, Math.sin(phase * 2.2 + off)) : 0.7;
      if (k < 0.05) continue;
      star(x + dx, y + dy, 2 + 3.5 * k, GOLD);
    }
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
  // Skin and hair vary from guest to guest; the body keeps the party colour
  // because that is what the player matches to a door.
  const SKINS = ['#f3d3b6', '#e8b994', '#d29b74', '#a8704e', '#7d4f36', '#f6dcc6'];
  const HAIRS = ['#7a5236', '#3f2f26', '#b88a4a', '#a8552f', '#2d2622', '#5c4535'];
  // Kept unsigned (>>> 0 at the end): a negative result picked no skin or
  // hair at all, so about half the guests were drawn with a see-through head.
  const hash = (n) => { n = (n * 2654435761) >>> 0; n ^= n >>> 15; return n >>> 0; };

  function drawGuest(x, y, colourKey, alpha = 1, lifted = false, phase = 0, scale = 1, type = 'tourist', o = {}) {
    const col = COLOURS[colourKey] || C.barSoft;
    const seed = hash(o.seed ?? Math.floor(phase * 7));
    // The guests from hotels 6 to 8 add their clothes and kit from
    // js/guest-looks.js (lk), and may change skin (sunburn) or hair.
    const lk = GUEST_LOOKS[type];
    const ownSkin = SKINS[seed % SKINS.length];
    const skin = lk?.skin ? lk.skin(ownSkin) : ownSkin;
    const dark = seed % SKINS.length === 3 || seed % SKINS.length === 4;
    let hair = type === 'retirees' || type === 'stickler' ? '#dcd6cc' : dark ? ['#1f1a17', '#2d2622', '#4a3326'][(seed >> 4) % 3] : HAIRS[(seed >> 4) % HAIRS.length];
    if (lk?.hair) hair = lk.hair(hair, seed);
    const walking = !!o.walking && motion();
    const step = walking ? Math.sin(phase * 11) : 0;
    ctx.save();
    ctx.globalAlpha *= alpha * (lk?.alpha ?? 1);
    ctx.fillStyle = 'rgba(60,40,30,0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y + (lifted ? 18 : 1), (lk?.float ? 9 : 13) * scale, 3.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = walking ? -Math.abs(step) * 1.4 : motion() ? Math.sin(phase * 3) * 0.6 : 0;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // A floating guest (the castle ghost) hovers a little off the floor.
    if (lk?.float) ctx.translate(0, -7 + (motion() ? Math.sin(phase * 2) * 1.5 : 0));
    const P = lk && { hy: -52 + bob, bob, col, role: o.role || 0, kid: scale < 0.9, phase, motion: motion(), skin, ownSkin, hair, C, shade };
    // Legs and shoes, stepping when walking.
    const trousers = type === 'business' ? '#3f4652' : type === 'retirees' ? '#8c8478' : type === 'star' ? '#efe2c4' : type === 'anglers' ? '#6f6a4e' : type === 'galaCouple' ? '#2d2622' : type === 'stickler' ? '#5f5a63' : type === 'vane' ? '#3f3a36' : type === 'novelist' ? '#7a5a3e' : '#5c4535';
    for (const [lx, k] of lk?.tail ? [] : [[-8, 1], [2, -1]]) {
      const lift = Math.max(0, step * k) * 3;
      if (lk?.shorts) {
        // Bare legs under a pair of shorts.
        ctx.fillStyle = skin;
        rr(lx + 0.5, -15 - lift, 5, 15, 2);
        ctx.fill();
        ctx.fillStyle = lk.trousers;
        rr(lx - 0.5, -15 - lift, 7, 7, 2);
        ctx.fill();
      } else {
        ctx.fillStyle = lk?.trousers || trousers;
        rr(lx, -15 - lift, 6, 15, 2);
        ctx.fill();
      }
      if (lk?.pyjamas) {
        ctx.fillStyle = lk.pyjamas;
        ctx.fillRect(lx + 1.5, -15 - lift, 1, 13);
        ctx.fillRect(lx + 3.8, -15 - lift, 1, 13);
      }
      ctx.fillStyle = lk?.shoes === 'skin' ? skin : lk?.shoes || (type === 'business' || type === 'galaCouple' ? '#2d2622' : '#f4efe6');
      if (lk?.shorts && !lk.tail) {
        // Flip-flops or sandals: a thin sole and a strap.
        rr(lx - 1, -1.5 - lift, 8, 2, 1);
        ctx.fill();
        ctx.fillRect(lx + 2.2, -4 - lift, 1.6, 3);
      } else {
        rr(lx - 1, -3.5 - lift, 8, 4, 2);
        ctx.fill();
      }
    }
    if (type === 'backpacker') {
      ctx.fillStyle = '#8a6a4a';
      rr(-17, -38 + bob, 10, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#6f553c';
      rr(-17, -26 + bob, 10, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#c9b48f';
      rr(-16, -42 + bob, 8, 5, 2.5);
      ctx.fill();
    }
    lk?.back?.(ctx, P);
    // Arms behind the body, swinging opposite to the legs.
    const sleeve = lk?.sleeves || shade(col, -0.16);
    ctx.fillStyle = sleeve;
    for (const [ax, k] of [[-13, -1], [9, 1]]) {
      ctx.save();
      ctx.translate(ax + 2, -36 + bob);
      ctx.rotate(step * k * 0.35);
      rr(-2, 0, 4.5, 17, 2.2);
      ctx.fill();
      ctx.fillStyle = skin;
      circle(0.2, 17.5, 2.6);
      ctx.fill();
      ctx.fillStyle = sleeve;
      ctx.restore();
    }
    // Body (a star guest's is a long coat).
    ctx.fillStyle = col;
    if (type === 'star') rr(-13, -40 + bob, 26, 33, 10);
    else rr(-12, -40 + bob, 24, 29, 11);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,0.14)';
    rr(-9, -38 + bob, 8, 22, 4);
    ctx.fill();
    if (type === 'business') {
      ctx.fillStyle = '#f4efe6';
      ctx.beginPath();
      ctx.moveTo(-5, -40 + bob);
      ctx.lineTo(0, -33 + bob);
      ctx.lineTo(5, -40 + bob);
      ctx.fill();
      ctx.fillStyle = '#7a3f45';
      ctx.beginPath();
      ctx.moveTo(-1.6, -36 + bob);
      ctx.lineTo(1.6, -36 + bob);
      ctx.lineTo(2.4, -24 + bob);
      ctx.lineTo(0, -21 + bob);
      ctx.lineTo(-2.4, -24 + bob);
      ctx.fill();
      ctx.fillStyle = '#5c4535';
      rr(10, -20, 13, 10, 2);
      ctx.fill();
      ctx.fillStyle = '#3f2f26';
      rr(14, -23, 5, 3, 1.5);
      ctx.fill();
    } else if (type === 'tourist') {
      // A camera on a strap.
      ctx.strokeStyle = '#3f2f26';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, -39 + bob);
      ctx.lineTo(2, -27 + bob);
      ctx.moveTo(6, -39 + bob);
      ctx.lineTo(2, -27 + bob);
      ctx.stroke();
      ctx.fillStyle = '#3f3a36';
      rr(-3, -29 + bob, 10, 7, 2);
      ctx.fill();
      ctx.fillStyle = '#a9bfc3';
      circle(2, -25.5 + bob, 2);
      ctx.fill();
    } else if (type === 'retirees') {
      ctx.fillStyle = shade(col, 0.25);
      ctx.fillRect(-1, -39 + bob, 2, 26);
      for (const by of [-34, -28, -22]) { ctx.fillStyle = '#efe2c4'; circle(2.5, by + bob, 1); ctx.fill(); }
      if (o.role === 0) {
        ctx.strokeStyle = '#7a5236';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(13, -20);
        ctx.quadraticCurveTo(13, -25, 9, -24);
        ctx.stroke();
      }
    } else if (type === 'star') {
      // Gold buttons, a belt, and a cream fur collar.
      ctx.fillStyle = shade(col, -0.2);
      ctx.fillRect(-13, -23 + bob, 26, 3);
      ctx.fillStyle = GOLD;
      for (const by of [-33, -27, -16]) { circle(4, by + bob, 1.5); ctx.fill(); }
      rr(-2, -24 + bob, 5, 5, 1.2);
      ctx.fill();
      ctx.fillStyle = '#f6efe0';
      for (const [fx, fy, fr] of [[-9, -39, 4.6], [-4, -41, 4.8], [2, -41, 4.8], [8, -39, 4.6], [-11, -35, 3.6], [10, -35, 3.6]]) {
        circle(fx, fy + bob, fr);
        ctx.fill();
      }
      if (o.role === 0 && scale >= 0.9) {
        // A little cream dog at their feet, tail up (on the side away from
        // a business traveller's briefcase in the lobby queue).
        ctx.save();
        ctx.scale(-0.8, 0.8);
        ctx.fillStyle = '#efe6d6';
        ctx.beginPath();
        ctx.ellipse(-19, -6, 7, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        circle(-25, -11, 4.5);
        ctx.fill();
        rr(-23, -4, 2.4, 4, 1);
        ctx.fill();
        rr(-16, -4, 2.4, 4, 1);
        ctx.fill();
        ctx.strokeStyle = '#efe6d6';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13, -8);
        ctx.quadraticCurveTo(-10, -12, -12, -15);
        ctx.stroke();
        ctx.fillStyle = '#c9b8a0';
        ctx.beginPath();
        ctx.ellipse(-27.5, -10, 2, 3.4, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.ink;
        circle(-26.5, -12, 0.9);
        ctx.fill();
        circle(-29.4, -10.4, 1);
        ctx.fill();
        ctx.fillStyle = C.heart;
        ctx.fillRect(-23, -8.5, 4, 1.4);
        ctx.restore();
      }
    } else if (type === 'anglers') {
      // A fishing vest with pockets over the party colour, and for the first
      // of the three a rod over the shoulder with its line and float.
      ctx.fillStyle = '#9a8f62';
      rr(-12, -38 + bob, 8, 26, 4);
      ctx.fill();
      rr(4, -38 + bob, 8, 26, 4);
      ctx.fill();
      ctx.fillStyle = '#7f7550';
      for (const vx of [-11, 5]) { rr(vx, -27 + bob, 6, 5, 1.5); ctx.fill(); }
      if (o.role === 0) {
        ctx.strokeStyle = '#6b4a2e';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(10, -22 + bob);
        ctx.lineTo(24, -84 + bob);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(78,61,49,0.55)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(24, -84 + bob);
        ctx.quadraticCurveTo(31, -70 + bob, 29, -52 + bob);
        ctx.stroke();
        ctx.fillStyle = C.heart;
        circle(29, -50 + bob, 2.2);
        ctx.fill();
        ctx.fillStyle = C.cream;
        ctx.fillRect(27, -50 + bob, 4, 1.4);
      } else if (o.role === 2 && scale >= 0.9) {
        // A tackle box in hand.
        ctx.fillStyle = '#4f7a5a';
        rr(11, -16, 12, 9, 2);
        ctx.fill();
        ctx.fillStyle = '#3c5e45';
        ctx.fillRect(11, -13, 12, 1.6);
      }
    } else if (type === 'stickler') {
      // A buttoned cardigan edge and a clipboard with the list of
      // everything wrong with the room.
      ctx.fillStyle = shade(col, -0.22);
      ctx.fillRect(-1.2, -39 + bob, 2.4, 27);
      ctx.fillStyle = '#8a6a4a';
      rr(10, -27 + bob, 12, 15, 1.5);
      ctx.fill();
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(11.5, -25 + bob, 9, 12);
      ctx.fillStyle = '#b9b2a6';
      ctx.fillRect(14, -28 + bob, 4, 3);
      ctx.fillStyle = 'rgba(78,61,49,0.55)';
      for (const ly of [-22, -19.5, -17]) ctx.fillRect(12.5, ly + bob, 7, 0.9);
      ctx.fillStyle = C.heart;
      ctx.fillRect(12.5, -14.5 + bob, 4, 0.9);
    } else if (type === 'galaCouple') {
      if (o.role === 1) {
        // A floor-length gown in the party colour, with a sash and pearls.
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-11, -36 + bob);
        ctx.lineTo(11, -36 + bob);
        ctx.lineTo(15, -1);
        ctx.quadraticCurveTo(0, 2, -15, -1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shade(col, 0.22);
        ctx.fillRect(-12, -27 + bob, 24, 3);
        ctx.fillStyle = '#fbf6ea';
        for (const px of [-6, -3, 0, 3, 6]) { circle(px, -38 + Math.abs(px) * -0.15 + bob, 1.3); ctx.fill(); }
      } else {
        // A dinner jacket: white shirt front, black bow tie, a pocket square.
        ctx.fillStyle = '#fbf6ea';
        ctx.beginPath();
        ctx.moveTo(-5, -40 + bob);
        ctx.lineTo(0, -26 + bob);
        ctx.lineTo(5, -40 + bob);
        ctx.fill();
        ctx.fillStyle = '#2d2622';
        ctx.beginPath();
        ctx.moveTo(-5, -39 + bob);
        ctx.lineTo(0, -37 + bob);
        ctx.lineTo(5, -39 + bob);
        ctx.lineTo(5, -35 + bob);
        ctx.lineTo(0, -37 + bob);
        ctx.lineTo(-5, -35 + bob);
        ctx.closePath();
        ctx.fill();
        for (const by of [-31, -27]) { circle(0, by + bob, 0.9); ctx.fill(); }
        ctx.fillStyle = '#fbf6ea';
        ctx.fillRect(-10, -33 + bob, 4, 2.5);
      }
    } else if (type === 'novelist') {
      // A long striped scarf, one end down the front, and a notebook with
      // a pencil tucked in.
      const stripes = [C.mustard, '#b5523b'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = stripes[i % 2];
        ctx.fillRect(-7, -39 + i * 4 + bob, 5.5, 4);
      }
      ctx.fillStyle = C.mustard;
      rr(-11, -42 + bob, 22, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#b5523b';
      for (const fx of [-6.5, -4, -1.5]) ctx.fillRect(fx, -15 + bob, 1, 3);
      ctx.fillStyle = '#3f4652';
      rr(9, -25 + bob, 10, 13, 1.5);
      ctx.fill();
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(17.5, -24 + bob, 1.5, 11);
      ctx.strokeStyle = C.mustard;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(13, -28 + bob);
      ctx.lineTo(16, -16 + bob);
      ctx.stroke();
    } else if (type === 'tourGroup' && o.role === 0) {
      ctx.strokeStyle = '#7a6858';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(14, -18);
      ctx.lineTo(14, -70);
      ctx.stroke();
      ctx.fillStyle = C.carpet;
      ctx.beginPath();
      ctx.moveTo(14, -70);
      ctx.lineTo(28, -65);
      ctx.lineTo(14, -60);
      ctx.fill();
    }
    lk?.front?.(ctx, P);
    if (opts.shapes) colourShape(colourKey, 0, -18 + bob, 5, 'rgba(246,239,224,0.92)');
    // Head.
    const hy = -52 + bob;
    ctx.fillStyle = skin;
    circle(0, hy, 12);
    ctx.fill();
    lk?.face?.(ctx, P);
    // Hair: a few cuts, picked by the seed.
    ctx.fillStyle = hair;
    const cut = (seed >> 8) % 3;
    ctx.beginPath();
    ctx.arc(0, hy - 1, 12, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(0, hy - 6, -11.4, hy - 4);
    ctx.fill();
    if (cut === 1 && scale >= 0.9) {
      rr(-12.5, hy - 5, 4.5, 15, 2.2);
      ctx.fill();
      rr(8, hy - 5, 4.5, 15, 2.2);
      ctx.fill();
    } else if (cut === 2) {
      circle(-6, hy - 10, 4.2);
      ctx.fill();
      circle(1, hy - 12, 4.6);
      ctx.fill();
      circle(7, hy - 10, 4);
      ctx.fill();
    }
    // Face: eyes that blink now and then, rosy cheeks, and a mouth that
    // shows how the wait is going.
    const blink = motion() && ((phase * 0.9 + (seed % 7)) % 4.2) < 0.13;
    ctx.fillStyle = C.ink;
    if (blink) {
      ctx.fillRect(-6, hy + 0.6, 3.6, 1.2);
      ctx.fillRect(2.4, hy + 0.6, 3.6, 1.2);
    } else {
      circle(-4.2, hy + 1, 1.7);
      ctx.fill();
      circle(4.2, hy + 1, 1.7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      circle(-3.6, hy + 0.4, 0.6);
      ctx.fill();
      circle(4.8, hy + 0.4, 0.6);
      ctx.fill();
    }
    ctx.fillStyle = dark ? 'rgba(200,100,90,0.35)' : 'rgba(217,120,110,0.45)';
    circle(-7, hy + 5, 2.6);
    ctx.fill();
    circle(7, hy + 5, 2.6);
    ctx.fill();
    const mood = o.mood ?? 5;
    ctx.strokeStyle = dark ? '#2d1d16' : C.ink;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood >= 4) ctx.arc(0, hy + 4.5, 2.6, 0.2 * Math.PI, 0.8 * Math.PI);
    else if (mood >= 2) { ctx.moveTo(-2, hy + 7); ctx.lineTo(2, hy + 7); }
    else ctx.arc(0, hy + 9, 2.6, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
    if (type === 'retirees') {
      ctx.strokeStyle = '#6f5a48';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-4.2, hy + 1, 3, 0, Math.PI * 2);
      ctx.moveTo(7.2, hy + 1);
      ctx.arc(4.2, hy + 1, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (type === 'vip' || type === 'vane') {
      ctx.fillStyle = '#2d2622';
      rr(-8.5, hy - 1.5, 7, 4.5, 2);
      ctx.fill();
      rr(1.5, hy - 1.5, 7, 4.5, 2);
      ctx.fill();
      ctx.fillRect(-2, hy - 0.5, 4, 1.2);
    }
    if (type === 'stickler') {
      // Half-moon reading glasses low on the nose, on a chain round the neck.
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-4.2, hy + 2, 3, 0, Math.PI);
      ctx.moveTo(7.2, hy + 2);
      ctx.arc(4.2, hy + 2, 3, 0, Math.PI);
      ctx.moveTo(-1.2, hy + 2);
      ctx.lineTo(1.2, hy + 2);
      ctx.stroke();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-7.2, hy + 2);
      ctx.quadraticCurveTo(-11, hy + 12, 0, hy + 15);
      ctx.quadraticCurveTo(11, hy + 12, 7.2, hy + 2);
      ctx.stroke();
    }
    const kid = type === 'family' && scale < 0.9 && o.role % 2 === 1;
    if (festive && !kid && type !== 'percival') {
      // Christmas Eve: a Santa hat, its tip flopping to one side.
      const flop = o.role % 2 ? -1 : 1;
      ctx.fillStyle = '#c2453d';
      ctx.beginPath();
      ctx.moveTo(-11, hy - 6);
      ctx.quadraticCurveTo(-4, hy - 24, flop * 9, hy - 20);
      ctx.quadraticCurveTo(flop * 6, hy - 14, 11, hy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbf6ea';
      rr(-12.5, hy - 9, 25, 5.5, 2.75);
      ctx.fill();
      circle(flop * 9.5, hy - 20, 3.2);
      ctx.fill();
    } else if (lk?.head) {
      lk.head(ctx, P);
    } else if (type === 'tourist') {
      ctx.fillStyle = '#efe2c4';
      ctx.beginPath();
      ctx.ellipse(0, hy - 9, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      rr(-8, hy - 18, 16, 10, 4);
      ctx.fill();
      ctx.fillStyle = shade(col, 0.1);
      ctx.fillRect(-8, hy - 11, 16, 2.5);
    } else if (type === 'star') {
      // A wide, tipped sun hat with a gold band, and dark glasses.
      ctx.fillStyle = C.ink;
      rr(-8.5, hy - 1.5, 7, 4.5, 2.2);
      ctx.fill();
      rr(1.5, hy - 1.5, 7, 4.5, 2.2);
      ctx.fill();
      ctx.fillRect(-2, hy - 0.5, 4, 1.2);
      ctx.save();
      ctx.translate(0, hy - 9);
      ctx.rotate(-0.14);
      ctx.fillStyle = '#f6efe0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      rr(-8.5, -10, 17, 11, 5);
      ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.fillRect(-8.5, -3.5, 17, 3);
      ctx.restore();
    } else if (type === 'anglers') {
      // A floppy bucket hat with a fly hooked in the band.
      ctx.fillStyle = '#7d8a5a';
      ctx.beginPath();
      ctx.moveTo(-15, hy - 5);
      ctx.quadraticCurveTo(0, hy - 10, 15, hy - 5);
      ctx.lineTo(10, hy - 9);
      ctx.lineTo(-10, hy - 9);
      ctx.closePath();
      ctx.fill();
      rr(-9.5, hy - 19, 19, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#66724a';
      ctx.fillRect(-9.5, hy - 11.5, 19, 2.6);
      ctx.fillStyle = (o.role || 0) % 2 ? C.mustard : C.heart;
      circle(5.5, hy - 10.5, 1.8);
      ctx.fill();
    } else if (type === 'vane') {
      // A grey trilby with a black band.
      ctx.fillStyle = '#6f6a63';
      ctx.beginPath();
      ctx.ellipse(0, hy - 9, 15, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      rr(-8.5, hy - 19, 17, 11, 4);
      ctx.fill();
      ctx.fillStyle = '#2d2622';
      ctx.fillRect(-8.5, hy - 12, 17, 2.6);
    } else if (type === 'novelist') {
      // A soft beret, tipped to one side.
      ctx.save();
      ctx.translate(0, hy - 10);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#4a3a52';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-1, -7.5, 2, 3);
      ctx.restore();
    } else if (type === 'galaCouple' && o.role === 1) {
      // A jewelled comb in swept-up hair.
      ctx.fillStyle = hair;
      circle(5, hy - 12, 5.5);
      ctx.fill();
      ctx.fillStyle = GOLD;
      for (const [cx, cy] of [[-1, -13], [2, -15.5], [5.5, -16.5]]) { circle(cx, hy + cy, 1.5); ctx.fill(); }
    } else if (type === 'stickler') {
      // A neat grey bun.
      ctx.fillStyle = '#b9b2a6';
      circle(0, hy - 13, 4.6);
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
    } else if (type === 'honeymooners' && o.role === 0) {
      for (const [fx, c] of [[-7, '#e8b4a0'], [-2, '#f6efe0'], [3, '#e8b4a0'], [8, '#f6efe0']]) {
        ctx.fillStyle = c;
        circle(fx, hy - 10 + Math.abs(fx) * 0.15, 2.4);
        ctx.fill();
      }
    } else if (kid) {
      // A kid with a balloon.
      ctx.strokeStyle = '#7a6858';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, -24);
      ctx.quadraticCurveTo(16, -50, 13, -78);
      ctx.stroke();
      ctx.fillStyle = shade(col, 0.2);
      ctx.beginPath();
      ctx.ellipse(13, -86, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      circle(10.5, -89, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Maggie (sketch M1): auburn top bun, big round glasses, mustard cardigan
  // over a cream tee, rolled jeans, white sneakers, big head on a slim body.
  function drawOwner(s) {
    const o = s.owner;
    const pos = posOf(s, o) || { x: o.x, y: s.layout.floorY[o.f] };
    const { x, y } = pos;
    const walking = o.path.length > 0 && !o.lift;
    if (pos.onLink) {
      // On a ladder or a slide she goes without the cart (it waits for her).
      if (pos.onLink === 'zip') {
        // Hanging from the pulley on the cable over her head.
        ctx.strokeStyle = '#3a3340';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y - 74);
        ctx.lineTo(x, y - 60);
        ctx.stroke();
        ctx.fillStyle = '#b8862c';
        circle(x, y - 75, 3.5);
        ctx.fill();
      }
      drawMaggie(ctx, x, y, look, { facing: pos.facing ?? o.facing, bob: 0, step: pos.onLink === 'ladder' ? Math.sin(s.t * 12) * 1.5 : 0 });
      return;
    }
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

  // Endless: guests waiting on the street while the lobby is full, shown
  // above the street door as "+N" with the hearts of the one who has
  // waited longest, since they can walk off from out there.
  function drawStreetQueue(s) {
    const q = s.endless && s.waitingOutside;
    if (!q?.length) return;
    const left = Math.max(0, RULES.hearts - Math.max(...q.map((a) => a.lost || 0)));
    // Between the wall stations and the lobby guests' hearts.
    const x = BUILDING.x0 + 4, y = s.layout.floorY[0] - 104;
    ctx.fillStyle = 'rgba(60,40,28,0.82)';
    rr(x, y, 58, 25, 8);
    ctx.fill();
    text(`+${q.length}`, x + 29, y + 11, 11, C.cream, 'center', '800');
    hearts(x + 29, y + 18.5, Math.ceil(left), 0.42);
  }

  function drawBadges(s) {
    drawStreetQueue(s);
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
    if (s.stations?.has('laundry') && L.stations.press) spots.push({ x: L.stations.press.rect.x1 - 4, y: L.stations.press.rect.y0 + 4, target: { kind: 'press' } });
    spots.push({ x: s.owner.x, y: L.floorY[s.owner.f] - 92, target: { kind: 'gear' } });
    spots.push({ x: 195 + signWidth / 2 + 2, y: BUILDING.top - 24, target: { kind: 'outside' } });
    return spots;
  }

  function plusBadge(x, y, state) {
    const pulse = state === 'afford' && motion() ? 1 + 0.08 * Math.sin(performance.now() / 260) : 1;
    const r = 11 * pulse;
    ctx.fillStyle = 'rgba(8,38,48,0.22)';
    circle(x + 0.5, y + 1.5, r);
    ctx.fill();
    if (state === 'afford') {
      ctx.fillStyle = 'rgba(255,197,61,0.35)';
      circle(x, y, r + 4);
      ctx.fill();
    }
    ctx.fillStyle = state === 'afford' ? U.mustard : state === 'done' ? '#dfebe7' : U.cream;
    circle(x, y, r);
    ctx.fill();
    ctx.strokeStyle = state === 'done' ? U.barSoft : U.ink;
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
        ctx.strokeStyle = U.mustard;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(performance.now() / 300);
        rr(d.x0 - 6, d.y0 - 6, d.x1 - d.x0 + 12, d.y1 - d.y0 + 6, 13);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      return;
    }
    // Cash, gold keys and the Shop button.
    ctx.fillStyle = U.cream;
    rr(10, 12, 150, 40, 20);
    ctx.fill();
    text(`$${R.cash.toLocaleString('en-CA')}`, 85, 39, 20, U.ink, 'center', '800');
    ctx.fillStyle = U.cream;
    rr(166, 12, 92, 40, 20);
    ctx.fill();
    keyGlyph(190, 32, '#9a6a00');
    text(String(R.keys), 220, 39, 19, U.ink, 'center', '800');
    ctx.fillStyle = U.mustard;
    rr(264, 12, 116, 40, 20);
    ctx.fill();
    shopIcon(290, 32);
    text('Shop', 334, 39, 18, U.ink, 'center', '800');
    for (const sp of renoSpots(s)) plusBadge(sp.x, sp.y, R.badge(sp.target));
    ctx.fillStyle = U.bar;
    ctx.fillRect(0, H - BOTTOM_BAR, W, BOTTOM_BAR);
  }

  // A little shop awning.
  function shopIcon(x, y) {
    ctx.fillStyle = U.ink;
    rr(x - 9, y - 2, 18, 11, 2);
    ctx.fill();
    ctx.fillStyle = U.mustard;
    rr(x - 3, y + 2, 6, 7, 1);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? U.cream : U.heart;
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
  const bar = { tier: 0, bump: 0, shown: 0, shift: null, over: false };
  function drawTopBar(s, dt) {
    if (bar.shift !== s) Object.assign(bar, { shift: s, tier: s.goal && s.score >= s.goal ? (s.score >= s.expert ? 2 : 1) : 0, bump: 0, shown: s.score, over: s.clock <= 0 });
    // Pause.
    ctx.fillStyle = U.cream;
    circle(30, 32, 22);
    ctx.fill();
    ctx.fillStyle = U.ink;
    rr(22, 22, 6, 20, 2.5);
    ctx.fill();
    rr(32, 22, 6, 20, 2.5);
    ctx.fill();

    // Clock.
    ctx.fillStyle = U.cream;
    rr(58, 10, 92, 44, 22);
    ctx.fill();
    const late = !s.endless && s.clock < 15 && s.clock > 0;
    const total = s.plan?.length || 0;
    const left = s.endless ? 1 : total > 0 ? Math.max(0, Math.min(1, s.clock / total)) : 1;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#d5e4e0';
    ctx.beginPath();
    ctx.arc(80, 32, 11, 0, Math.PI * 2);
    ctx.stroke();
    if (left > 0.002) {
      ctx.strokeStyle = late ? U.heart : U.mustard;
      ctx.beginPath();
      ctx.arc(80, 32, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      ctx.stroke();
    }
    // Fast finish: a fast-forward mark in the clock face while time runs fast.
    if (hurrying(s)) fastMark(80, 32);
    const shown = s.endless ? Math.floor(s.clock) : Math.ceil(s.clock); // endless counts up
    const m = Math.floor(shown / 60), sec = shown % 60;
    const pulse = late && motion() ? 1 + 0.06 * Math.max(0, Math.sin(s.clock * Math.PI * 2)) : 1;
    ctx.save();
    ctx.translate(120, 33);
    ctx.scale(pulse, pulse);
    // The clock running out doesn't end the shift: the guests still here can
    // pay, or walk out. So 0:00 gives way to how many are left.
    const over = !s.endless && s.clock <= 0;
    const last = over ? guestsLeft(s) : 0;
    if (last) text(`${last} left`, 0, 6, 17, U.ink, 'center', '800');
    else text(`${m}:${String(sec).padStart(2, '0')}`, 0, 7, 20, late ? U.heart : U.ink, 'center', '800');
    ctx.restore();
    if (over && !bar.over && last) pops.push({ x: 195, y: 106, pts: 0, age: 0, hold: 2.3, label: 'See the last guests out!', colour: U.ink });
    bar.over = over;

    // Score: the number rolls toward the real score.
    bar.shown += (s.score - bar.shown) * Math.min(1, (dt || 1) * 10);
    if (Math.abs(s.score - bar.shown) < 1) bar.shown = s.score;
    const x0 = 158, x1 = 382;
    ctx.fillStyle = U.cream;
    rr(x0, 10, x1 - x0, 44, 22);
    ctx.fill();
    bar.bump = Math.max(0, bar.bump - (dt || 0) * 2.5);
    const swell = motion() ? 1 + 0.18 * Math.sin(bar.bump * Math.PI) : 1;
    ctx.save();
    ctx.translate(172, 29);
    ctx.scale(swell, swell);
    const v = Math.round(Math.max(bar.shown, -99999));
    text(`${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('en-CA')}`, 0, 0, 18, s.score < 0 ? U.heart : U.ink, 'left', '800');
    const scoreW = ctx.measureText(`$${Math.abs(v).toLocaleString('en-CA')}${v < 0 ? '−' : ''}`).width; // in the font just used
    ctx.restore();
    if (s.endless) {
      drawLives(s);
      return;
    }
    if (!s.goal) return;
    const tier = s.score >= s.expert ? 2 : s.score >= s.goal ? 1 : 0;
    if (tier > bar.tier) {
      bar.bump = 1;
      pops.push({ x: 270, y: 96, pts: 0, age: -0.05, big: true, label: tier === 2 ? 'Expert score!' : 'Goal reached!', colour: tier === 2 ? '#9a6a00' : C.money });
      const sx = markX(s, tier === 2 ? s.expert : s.goal);
      for (let i = 0; i < 12; i++) sparks.push({ x: sx, y: 41.5, a: (i / 12) * Math.PI * 2, age: 0, colour: tier === 2 ? U.mustard : C.money });
    }
    bar.tier = tier;
    if (s.rival) {
      // A rival shift: Rook's running total in her green, instead of the
      // next line (the flag and key on the track still show the goal).
      const ahead = s.score >= s.rival.score;
      text(`Rook $${Math.round(s.rival.score).toLocaleString('en-CA')}`, 368, 27, 11, ahead ? U.barSoft : '#2f7d5b', 'right', '800');
    } else {
      const next = tier === 0 ? `goal $${s.goal.toLocaleString('en-CA')}` : tier === 1 ? `expert $${s.expert.toLocaleString('en-CA')}` : 'expert ✓';
      // The goal's amount starts over its flag (clear of a long score), and
      // expert's ends over its key, so each number is beside its own mark.
      if (tier === 0) text(next, Math.max(markX(s, s.goal) - 9, 172 + scoreW + 8), 27, 11, U.barSoft, 'left', '700');
      else text(next, 368, 27, 11, tier === 2 ? '#9a6a00' : U.barSoft, 'right', '700');
    }
    drawScoreBar(s, 172, 196, 37, 9);
    // Her marker rides along the track under it.
    if (s.rival) {
      const rx = Math.min(368, markX(s, Math.max(0, s.rival.score)));
      ctx.fillStyle = '#2f7d5b';
      ctx.beginPath();
      ctx.moveTo(rx, 46);
      ctx.lineTo(rx - 4.5, 52.5);
      ctx.lineTo(rx + 4.5, 52.5);
      ctx.closePath();
      ctx.fill();
    }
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

  // Endless mode: the level's walkouts (five, three or two) end the run,
  // drawn as small doors that close one by one, under the level's name.
  function drawLives(s) {
    const n = s.endless.walkouts;
    const step = n > 3 ? 18 : 20;
    const x0 = 358 - (n - 1) * step;
    text(endlessLevel(s.endless.level).name, 371, 27, 11, U.barSoft, 'right', '700');
    text('walkouts', x0 - 6, 46, 11, U.barSoft, 'right', '700');
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step, y = 34;
      const open = i < s.endless.lives;
      ctx.fillStyle = open ? U.heart : '#c6dad5';
      rr(x, y, 13, 17, 3);
      ctx.fill();
      ctx.fillStyle = open ? U.cream : '#6d868c';
      circle(x + 10, y + 9, 1.4);
      ctx.fill();
      if (!open) {
        ctx.strokeStyle = U.ink;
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
    ctx.fillStyle = '#dbe9e5';
    rr(bx, by, bw, bh, bh / 2);
    ctx.fill();
    const fill = Math.max(0, Math.min(1, bar.shown / max));
    if (fill > 0) {
      ctx.fillStyle = s.score >= s.expert ? U.mustard : s.score >= s.goal ? C.money : '#63b3a6';
      rr(bx, by, Math.max(bh, bw * fill), bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      rr(bx + 3, by + 1.5, Math.max(0, bw * fill - 6), 2.5, 1.25);
      ctx.fill();
    }
    const cy = by + bh / 2;
    // Goal flag.
    const gx = bx + (bw * s.goal) / max, got = s.score >= s.goal;
    ctx.fillStyle = got ? C.money : U.cream;
    circle(gx, cy, 9);
    ctx.fill();
    ctx.strokeStyle = got ? C.money : '#a9c6c0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = got ? U.cream : U.ink;
    ctx.fillRect(gx - 3.5, cy - 5, 1.6, 10);
    ctx.beginPath();
    ctx.moveTo(gx - 2, cy - 5);
    ctx.lineTo(gx + 4.5, cy - 2.5);
    ctx.lineTo(gx - 2, cy);
    ctx.closePath();
    ctx.fill();
    // Expert key.
    const ex = bx + (bw * s.expert) / max, ok = s.score >= s.expert;
    ctx.fillStyle = ok ? U.mustard : U.cream;
    circle(ex, cy, 9);
    ctx.fill();
    ctx.strokeStyle = ok ? '#9a6a00' : '#a9c6c0';
    ctx.stroke();
    keyGlyph(ex, cy, ok ? U.ink : '#9a6a00');
  }

  // Two mustard chevrons on a cream disc, nudging forward with Motion on.
  function fastMark(x, y) {
    ctx.fillStyle = U.mustard;
    circle(x, y, 13.5);
    ctx.fill();
    const nudge = motion() ? ((performance.now() / 420) % 1) * 2 : 0;
    ctx.fillStyle = U.ink;
    for (const dx of [-6, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + dx + nudge, y - 6);
      ctx.lineTo(x + dx + 7 + nudge, y);
      ctx.lineTo(x + dx + nudge, y + 6);
      ctx.closePath();
      ctx.fill();
    }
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
    ctx.fillStyle = 'rgba(8,38,48,0.18)';
    circle(x, y + 2, r);
    ctx.fill();
    ctx.fillStyle = U.cream;
    circle(x, y, r);
    ctx.fill();
    ring(x, y, r - 3, left, U.mustard);
    // The undo arrow: a hook that comes back round, its head pointing left.
    ctx.strokeStyle = U.ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 5);
    ctx.lineTo(x + 1, y - 5);
    ctx.arc(x + 1, y + 2, 7, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x - 5, y + 9);
    ctx.stroke();
    ctx.fillStyle = U.ink;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 5);
    ctx.lineTo(x - 5, y - 11);
    ctx.lineTo(x - 5, y + 1);
    ctx.closePath();
    ctx.fill();
  }
  const undoAt = (p) => undoShown && (p.x - UNDO.x) ** 2 + (p.y - UNDO.y) ** 2 <= (UNDO.r + 4) ** 2;

  // What the mouse is over or the arrow keys are on (js/input.js): a yellow
  // outline round it, firmer for the keys.
  function drawMark({ x0, y0, x1, y1, keys }) {
    rr(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8, 9);
    if (keys) {
      ctx.strokeStyle = U.ink;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.strokeStyle = U.mustard;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // A small ring where a tap sent her off on a job, so every tap that
  // counts is seen to land.
  const rings = [];
  const RING = 0.35; // seconds
  function drawRings(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      const u = (r.age += dt) / RING;
      if (u >= 1) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - u;
      ctx.strokeStyle = U.cream;
      ctx.lineWidth = 5 * (1 - u) + 1;
      circle(r.x, r.y, 10 + 22 * (1 - (1 - u) ** 2));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawBottomBar(s, dt) {
    const y0 = H - BOTTOM_BAR;
    ctx.fillStyle = U.bar;
    ctx.fillRect(0, y0, W, BOTTOM_BAR);
    // Cart slots.
    lastSlots = s.rules.cartSlots;
    cartSlots(lastSlots).forEach((c, i) => {
      const b = s.owner.carry[i];
      const k = c.size / 62;
      ctx.fillStyle = b ? U.cream : U.barSoft;
      rr(c.x, c.y, c.size, c.size, 16 * k);
      ctx.fill();
      if (b) {
        item(b.kind, c.x + 15 * k, c.y + 12 * k, 32 * k, b.colour);
        if (b.kind === 'bag' && k === 1) text(b.roomId, c.x + 31, c.y + 58, 11, U.ink, 'center', '700');
        if (!itemNeeded(s, b)) {
          // Nobody needs it: it is waiting for the bin.
          ctx.strokeStyle = U.heart;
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
        ctx.strokeStyle = flash > 0 ? U.heart : U.barSoft;
        ctx.lineWidth = 2;
        circle(c.x, c.y, 15);
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = c.i === 0 ? U.mustard : U.cream;
      circle(c.x, c.y, 16);
      ctx.fill();
      const t = j.target;
      const colour = t.kind === 'room' ? COLOURS[roomById(s, t.id).colour] : t.kind === 'linen' ? C[t.item] : t.kind === 'bin' ? C.bin : C.slab;
      ctx.fillStyle = colour;
      circle(c.x, c.y - 16, 6);
      ctx.fill();
      text(String(c.i + 1), c.x, c.y + 6, 15, U.ink, 'center', '800');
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
      ctx.strokeStyle = U.ink;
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
      ctx.strokeStyle = U.mustard;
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
    ctx.fillStyle = U.cream;
    ctx.strokeStyle = U.ink;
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
      const end = 1.2 + (p.hold || 0); // hold: a sentence, up long enough to read, on a card of its own
      if (p.age > end) {
        pops.splice(i, 1);
        continue;
      }
      ctx.save();
      if (p.age < 0) { ctx.restore(); continue; }
      ctx.globalAlpha = Math.min(1, 2 * (end - p.age));
      const size = p.big || p.star ? 24 : p.hold ? 20 : p.tip ? 22 : p.chain ? 18 : 16;
      let label = p.label || (p.pts > 0 ? `+${p.pts}` : `${p.pts}`);
      if (p.chain) label = `x${p.chain} ${label}`;
      if (p.star) label = `\u2605 ${label}`;
      const colour = p.colour || (p.star ? '#9a6a00' : p.pts < 0 ? U.heart : p.chain ? U.ink : p.fast ? '#4f86a0' : C.money);
      const lift = motion() && !p.hold ? p.age * 30 : 0;
      const pop = motion() && p.age < 0.15 ? 0.7 + 2 * p.age : 1;
      // A sentence near an edge moves in until all of it is on the screen.
      ctx.font = `800 ${size}px ${FONT}`;
      const half = Math.min(W / 2, ctx.measureText(p.icon ? '' : label).width / 2 + 6);
      ctx.translate(Math.min(W - half, Math.max(half, p.x)), p.y - lift);
      ctx.scale(pop, pop);
      if (p.icon) {
        // An item sign (the broom a sandy room needs) on a cream disc.
        ctx.fillStyle = U.cream;
        circle(0, -8, 17);
        ctx.fill();
        item(p.icon, -12, -20, 24);
      } else {
        if (p.hold) {
          ctx.fillStyle = U.cream;
          rr(-134, -25, 268, 36, 18);
          ctx.fill();
        }
        text(label, 0, 0, size, colour, 'center', '800', U.cream);
      }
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
    if (EXTRA_ITEMS[kind]) return EXTRA_ITEMS[kind](x, y, size, colourKey);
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
      // A terracotta mug on a saucer, with steam: it reads on the cart and
      // on the cream bubble over a door (the Novelist's coffee).
      ctx.fillStyle = '#e9dcc4';
      rr(x + z * 0.05, y + z * 0.86, z * 0.8, z * 0.1, z * 0.05);
      ctx.fill();
      ctx.fillStyle = '#c9744f';
      rr(x + z * 0.15, y + z * 0.3, z * 0.55, z * 0.6, z * 0.1);
      ctx.fill();
      ctx.strokeStyle = '#c9744f';
      ctx.lineWidth = z * 0.09;
      ctx.beginPath();
      ctx.arc(x + z * 0.75, y + z * 0.58, z * 0.13, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#5c3a26';
      ctx.fillRect(x + z * 0.2, y + z * 0.34, z * 0.45, z * 0.1);
      ctx.strokeStyle = 'rgba(122,82,54,0.55)';
      ctx.lineWidth = Math.max(1, z * 0.06);
      ctx.beginPath();
      ctx.moveTo(x + z * 0.36, y + z * 0.22);
      ctx.quadraticCurveTo(x + z * 0.3, y + z * 0.1, x + z * 0.4, y);
      ctx.moveTo(x + z * 0.52, y + z * 0.22);
      ctx.quadraticCurveTo(x + z * 0.46, y + z * 0.1, x + z * 0.56, y);
      ctx.stroke();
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
  };
  // A garment on a hanger, in its party's colour (cart items pass the
  // colour on, like bags).
  // The boardwalk's beach shack: aloe for a sunburn, a sand bucket with
  // its spade, and the broom for a sandy room.
  EXTRA_ITEMS.aloe = (x, y, z) => {
    ctx.fillStyle = '#6f9a76';
    rr(x + z * 0.28, y + z * 0.3, z * 0.44, z * 0.64, z * 0.12);
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    rr(x + z * 0.36, y + z * 0.12, z * 0.28, z * 0.2, z * 0.05);
    ctx.fill();
    ctx.fillStyle = '#e9f1e4';
    rr(x + z * 0.33, y + z * 0.5, z * 0.34, z * 0.26, z * 0.06);
    ctx.fill();
    // A little aloe leaf on the label.
    ctx.fillStyle = '#4f7d5f';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.5, y + z * 0.74);
    ctx.quadraticCurveTo(x + z * 0.4, y + z * 0.6, x + z * 0.5, y + z * 0.52);
    ctx.quadraticCurveTo(x + z * 0.6, y + z * 0.6, x + z * 0.5, y + z * 0.74);
    ctx.fill();
  };
  EXTRA_ITEMS.bucket = (x, y, z) => {
    ctx.strokeStyle = '#4e3d31';
    ctx.lineWidth = z * 0.06;
    ctx.beginPath();
    ctx.arc(x + z * 0.46, y + z * 0.42, z * 0.3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#df7a64';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.12, y + z * 0.4);
    ctx.lineTo(x + z * 0.8, y + z * 0.4);
    ctx.lineTo(x + z * 0.7, y + z * 0.95);
    ctx.lineTo(x + z * 0.22, y + z * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(x + z * 0.15, y + z * 0.55, z * 0.62, z * 0.08);
    // The spade, leaning in.
    ctx.fillStyle = '#d6a441';
    ctx.save();
    ctx.translate(x + z * 0.82, y + z * 0.5);
    ctx.rotate(0.35);
    ctx.fillRect(-z * 0.03, -z * 0.45, z * 0.06, z * 0.45);
    rr(-z * 0.09, 0, z * 0.18, z * 0.2, z * 0.05);
    ctx.fill();
    ctx.restore();
  };
  EXTRA_ITEMS.broom = (x, y, z) => {
    ctx.save();
    ctx.translate(x + z * 0.5, y + z * 0.5);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#9a6b4b';
    ctx.fillRect(-z * 0.04, -z * 0.5, z * 0.08, z * 0.62);
    ctx.fillStyle = '#d9b26a';
    ctx.beginPath();
    ctx.moveTo(-z * 0.12, z * 0.1);
    ctx.lineTo(z * 0.12, z * 0.1);
    ctx.lineTo(z * 0.22, z * 0.5);
    ctx.lineTo(-z * 0.22, z * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b5893f';
    ctx.fillRect(-z * 0.13, z * 0.14, z * 0.26, z * 0.06);
    ctx.restore();
  };
  // The canyon motor lodge's patio cooler: a bucket of ice, and a star
  // blanket folded square.
  EXTRA_ITEMS.ice = (x, y, z) => {
    ctx.fillStyle = '#c9d6d8';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.2, y + z * 0.38);
    ctx.lineTo(x + z * 0.8, y + z * 0.38);
    ctx.lineTo(x + z * 0.72, y + z * 0.9);
    ctx.lineTo(x + z * 0.28, y + z * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9fb2b5';
    ctx.fillRect(x + z * 0.2, y + z * 0.38, z * 0.6, z * 0.07);
    // Cubes heaped over the rim.
    ctx.fillStyle = '#eef6f8';
    for (const [cx, cy] of [[0.32, 0.22], [0.5, 0.16], [0.66, 0.24], [0.42, 0.3], [0.58, 0.31]]) {
      rr(x + z * (cx - 0.09), y + z * (cy - 0.07), z * 0.18, z * 0.15, z * 0.04);
      ctx.fill();
    }
    ctx.fillStyle = '#bcd9e0';
    ctx.fillRect(x + z * 0.47, y + z * 0.12, z * 0.06, z * 0.03);
  };
  EXTRA_ITEMS.blanket = (x, y, z) => {
    ctx.fillStyle = '#3e4a78';
    rr(x + z * 0.12, y + z * 0.26, z * 0.76, z * 0.56, z * 0.08);
    ctx.fill();
    ctx.fillStyle = '#2f3a63';
    ctx.fillRect(x + z * 0.12, y + z * 0.5, z * 0.76, z * 0.06);
    ctx.fillStyle = '#f2d27a';
    for (const [cx, cy, r] of [[0.3, 0.36, 0.05], [0.56, 0.4, 0.035], [0.72, 0.68, 0.05], [0.4, 0.7, 0.035]]) {
      ctx.beginPath();
      ctx.arc(x + z * cx, y + z * cy, z * r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  // The castle inn's crypt cupboard: a candle in its holder, and a
  // hot-water bottle in a knitted cover.
  EXTRA_ITEMS.candle = (x, y, z) => {
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.ellipse(x + z * 0.5, y + z * 0.86, z * 0.3, z * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    rr(x + z * 0.4, y + z * 0.34, z * 0.2, z * 0.5, z * 0.04);
    ctx.fill();
    ctx.fillStyle = '#e9a23b';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.5, y + z * 0.08);
    ctx.quadraticCurveTo(x + z * 0.62, y + z * 0.24, x + z * 0.5, y + z * 0.32);
    ctx.quadraticCurveTo(x + z * 0.38, y + z * 0.24, x + z * 0.5, y + z * 0.08);
    ctx.fill();
  };
  EXTRA_ITEMS.hotwater = (x, y, z) => {
    ctx.fillStyle = '#b5523b';
    rr(x + z * 0.22, y + z * 0.26, z * 0.56, z * 0.64, z * 0.16);
    ctx.fill();
    ctx.fillStyle = '#8f3f2d';
    rr(x + z * 0.42, y + z * 0.1, z * 0.16, z * 0.2, z * 0.04);
    ctx.fill();
    ctx.fillStyle = '#e9c98a';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + z * 0.26, y + z * (0.42 + i * 0.14), z * 0.48, z * 0.04);
  };
  // The treetop lodge's canopy post: a can of bug spray with a leaf on its
  // label, and a pair of binoculars on their strap.
  EXTRA_ITEMS.bugspray = (x, y, z) => {
    ctx.fillStyle = '#5f8f6a';
    rr(x + z * 0.32, y + z * 0.3, z * 0.36, z * 0.6, z * 0.07);
    ctx.fill();
    ctx.fillStyle = '#d9d2c0';
    rr(x + z * 0.36, y + z * 0.16, z * 0.28, z * 0.16, z * 0.04);
    ctx.fill();
    ctx.fillStyle = '#3f3a36';
    ctx.fillRect(x + z * 0.44, y + z * 0.08, z * 0.12, z * 0.1);
    ctx.fillRect(x + z * 0.56, y + z * 0.1, z * 0.12, z * 0.04);
    ctx.fillStyle = '#f3ecd8';
    rr(x + z * 0.36, y + z * 0.46, z * 0.28, z * 0.26, z * 0.04);
    ctx.fill();
    ctx.fillStyle = '#5f8f6a';
    ctx.beginPath();
    ctx.ellipse(x + z * 0.5, y + z * 0.59, z * 0.08, z * 0.04, -0.6, 0, Math.PI * 2);
    ctx.fill();
  };
  EXTRA_ITEMS.binoculars = (x, y, z) => {
    ctx.strokeStyle = '#8a5f3e';
    ctx.lineWidth = Math.max(1, z * 0.05);
    ctx.beginPath();
    ctx.arc(x + z * 0.5, y + z * 0.36, z * 0.3, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#3f4a52';
    for (const cx of [0.32, 0.68]) {
      rr(x + z * (cx - 0.13), y + z * 0.34, z * 0.26, z * 0.5, z * 0.08);
      ctx.fill();
    }
    ctx.fillRect(x + z * 0.42, y + z * 0.44, z * 0.16, z * 0.14);
    ctx.fillStyle = '#9fc3d0';
    for (const cx of [0.32, 0.68]) {
      ctx.beginPath();
      ctx.ellipse(x + z * cx, y + z * 0.8, z * 0.09, z * 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  // The ice hotel's warming hut: a folded wool throw in plaid, and a mug of
  // hot cocoa with a marshmallow and steam.
  EXTRA_ITEMS.throw = (x, y, z) => {
    ctx.fillStyle = '#b5584b';
    rr(x + z * 0.12, y + z * 0.34, z * 0.76, z * 0.48, z * 0.1);
    ctx.fill();
    ctx.fillStyle = '#d98a6e';
    rr(x + z * 0.12, y + z * 0.34, z * 0.76, z * 0.16, z * 0.08);
    ctx.fill();
    ctx.fillStyle = 'rgba(246,236,216,0.7)';
    for (const fx of [0.32, 0.6]) ctx.fillRect(x + z * fx, y + z * 0.34, z * 0.05, z * 0.48);
    ctx.fillRect(x + z * 0.12, y + z * 0.64, z * 0.76, z * 0.04);
    ctx.fillStyle = '#f6ecd8';
    for (let i = 0; i < 5; i++) ctx.fillRect(x + z * (0.16 + i * 0.14), y + z * 0.82, z * 0.04, z * 0.08);
  };
  EXTRA_ITEMS.cocoa = (x, y, z) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1, z * 0.04);
    ctx.beginPath();
    for (const sx of [0.4, 0.56]) {
      ctx.moveTo(x + z * sx, y + z * 0.3);
      ctx.quadraticCurveTo(x + z * (sx - 0.06), y + z * 0.2, x + z * sx, y + z * 0.1);
    }
    ctx.stroke();
    ctx.fillStyle = '#5c7fa0';
    rr(x + z * 0.24, y + z * 0.36, z * 0.46, z * 0.5, z * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#5c7fa0';
    ctx.lineWidth = Math.max(1.2, z * 0.07);
    ctx.beginPath();
    ctx.arc(x + z * 0.72, y + z * 0.58, z * 0.1, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#7a4e34';
    ctx.fillRect(x + z * 0.28, y + z * 0.38, z * 0.38, z * 0.07);
    ctx.fillStyle = '#fbf6ea';
    rr(x + z * 0.4, y + z * 0.32, z * 0.14, z * 0.1, z * 0.03);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x + z * 0.3, y + z * 0.5, z * 0.05, z * 0.28);
  };
  // Chapter 2, the River Road. The Marigold Belle's deck locker: a bright
  // life jacket with its buckles, and a fishing rod with its reel.
  EXTRA_ITEMS.lifejacket = (x, y, z) => {
    ctx.fillStyle = '#e8743f';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.2, y + z * 0.18);
    ctx.lineTo(x + z * 0.4, y + z * 0.18);
    ctx.quadraticCurveTo(x + z * 0.5, y + z * 0.34, x + z * 0.6, y + z * 0.18);
    ctx.lineTo(x + z * 0.8, y + z * 0.18);
    ctx.lineTo(x + z * 0.86, y + z * 0.88);
    ctx.lineTo(x + z * 0.14, y + z * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(x + z * 0.15, y + z * 0.5, z * 0.7, z * 0.06);
    ctx.fillRect(x + z * 0.15, y + z * 0.68, z * 0.7, z * 0.06);
    ctx.fillStyle = '#3a3340';
    ctx.fillRect(x + z * 0.47, y + z * 0.34, z * 0.06, z * 0.54);
    ctx.fillStyle = '#e3b94f';
    for (const by of [0.5, 0.68]) ctx.fillRect(x + z * 0.44, y + z * by - z * 0.01, z * 0.12, z * 0.08);
  };
  EXTRA_ITEMS.rod = (x, y, z) => {
    ctx.strokeStyle = '#8a5f3e';
    ctx.lineWidth = Math.max(1.4, z * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.18, y + z * 0.9);
    ctx.lineTo(x + z * 0.86, y + z * 0.1);
    ctx.stroke();
    ctx.strokeStyle = '#3a3340';
    ctx.lineWidth = Math.max(1.6, z * 0.1);
    ctx.beginPath();
    ctx.moveTo(x + z * 0.16, y + z * 0.92);
    ctx.lineTo(x + z * 0.3, y + z * 0.76);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(78,61,49,0.6)';
    ctx.lineWidth = Math.max(0.8, z * 0.025);
    ctx.beginPath();
    ctx.moveTo(x + z * 0.86, y + z * 0.1);
    ctx.lineTo(x + z * 0.86, y + z * 0.62);
    ctx.stroke();
    ctx.fillStyle = '#c96f5a';
    circle(x + z * 0.86, y + z * 0.66, z * 0.05);
    ctx.fill();
    ctx.fillStyle = '#9aa3a8';
    circle(x + z * 0.36, y + z * 0.66, z * 0.1);
    ctx.fill();
    ctx.fillStyle = '#5c646a';
    circle(x + z * 0.36, y + z * 0.66, z * 0.04);
    ctx.fill();
  };
  // The Prairie Rose's pie safe: a slice of pie, and a patchwork quilt.
  EXTRA_ITEMS.pie = (x, y, z) => {
    ctx.fillStyle = '#e9dcc4';
    ctx.beginPath();
    ctx.ellipse(x + z * 0.5, y + z * 0.8, z * 0.44, z * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c7553f';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.12, y + z * 0.72);
    ctx.lineTo(x + z * 0.86, y + z * 0.72);
    ctx.lineTo(x + z * 0.86, y + z * 0.52);
    ctx.lineTo(x + z * 0.12, y + z * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2b26a';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.1, y + z * 0.5);
    ctx.lineTo(x + z * 0.88, y + z * 0.52);
    ctx.lineTo(x + z * 0.88, y + z * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + z * 0.84, y + z * 0.36, z * 0.06, z * 0.38);
    ctx.fillStyle = '#c99a50';
    for (const fx of [0.4, 0.6]) ctx.fillRect(x + z * fx, y + z * 0.46, z * 0.1, z * 0.025);
  };
  EXTRA_ITEMS.quilt = (x, y, z) => {
    const cols = ['#c96f5a', '#e3b94f', '#7f9ec0', '#f3e7cc'];
    const x0 = x + z * 0.14, y0 = y + z * 0.22, c = z * 0.24;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      ctx.fillStyle = cols[(i + j * 2) % 4];
      ctx.fillRect(x0 + i * c, y0 + j * c, c, c);
    }
    ctx.strokeStyle = 'rgba(78,61,49,0.45)';
    ctx.lineWidth = Math.max(0.8, z * 0.03);
    ctx.setLineDash([z * 0.05, z * 0.04]);
    ctx.strokeRect(x0 + z * 0.03, y0 + z * 0.03, c * 3 - z * 0.06, c * 3 - z * 0.06);
    ctx.setLineDash([]);
  };
  // Kettle Creek's bathhouse: a fluffy robe, and a pot of mint tea.
  EXTRA_ITEMS.robe = (x, y, z) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.32, y + z * 0.14);
    ctx.lineTo(x + z * 0.68, y + z * 0.14);
    ctx.lineTo(x + z * 0.94, y + z * 0.5);
    ctx.lineTo(x + z * 0.78, y + z * 0.58);
    ctx.lineTo(x + z * 0.74, y + z * 0.9);
    ctx.lineTo(x + z * 0.26, y + z * 0.9);
    ctx.lineTo(x + z * 0.22, y + z * 0.58);
    ctx.lineTo(x + z * 0.06, y + z * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9bfae';
    ctx.lineWidth = Math.max(0.8, z * 0.04);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + z * 0.36, y + z * 0.14);
    ctx.lineTo(x + z * 0.55, y + z * 0.56);
    ctx.lineTo(x + z * 0.64, y + z * 0.14);
    ctx.stroke();
    ctx.fillStyle = '#9cc3a8';
    ctx.fillRect(x + z * 0.24, y + z * 0.56, z * 0.52, z * 0.07);
  };
  EXTRA_ITEMS.tea = (x, y, z) => {
    ctx.fillStyle = '#6f9a7d';
    ctx.beginPath();
    ctx.ellipse(x + z * 0.46, y + z * 0.6, z * 0.3, z * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f9a7d';
    ctx.lineWidth = Math.max(1.2, z * 0.08);
    ctx.beginPath();
    ctx.moveTo(x + z * 0.72, y + z * 0.56);
    ctx.lineTo(x + z * 0.92, y + z * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + z * 0.16, y + z * 0.6, z * 0.12, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#4e7a5d';
    rr(x + z * 0.3, y + z * 0.3, z * 0.32, z * 0.08, z * 0.04);
    ctx.fill();
    circle(x + z * 0.46, y + z * 0.26, z * 0.05);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x + z * 0.28, y + z * 0.5, z * 0.05, z * 0.2);
  };
  // The Turntable's signal box: a printed timetable, and a red signal lantern.
  EXTRA_ITEMS.timetable = (x, y, z) => {
    ctx.fillStyle = '#f3e7cc';
    rr(x + z * 0.18, y + z * 0.1, z * 0.64, z * 0.8, z * 0.05);
    ctx.fill();
    ctx.fillStyle = '#3f5f8f';
    ctx.fillRect(x + z * 0.18, y + z * 0.1, z * 0.64, z * 0.16);
    ctx.fillStyle = 'rgba(58,51,64,0.55)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(x + z * 0.26, y + z * (0.34 + i * 0.1), z * 0.2, z * 0.04);
      ctx.fillRect(x + z * 0.54, y + z * (0.34 + i * 0.1), z * 0.2, z * 0.04);
    }
  };
  EXTRA_ITEMS.lantern = (x, y, z) => {
    ctx.strokeStyle = '#3a3340';
    ctx.lineWidth = Math.max(1, z * 0.05);
    ctx.beginPath();
    ctx.arc(x + z * 0.5, y + z * 0.22, z * 0.14, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#3a3340';
    rr(x + z * 0.26, y + z * 0.24, z * 0.48, z * 0.1, z * 0.03);
    ctx.fill();
    rr(x + z * 0.24, y + z * 0.78, z * 0.52, z * 0.1, z * 0.03);
    ctx.fill();
    ctx.fillStyle = '#d9533f';
    rr(x + z * 0.3, y + z * 0.34, z * 0.4, z * 0.44, z * 0.06);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,150,0.75)';
    circle(x + z * 0.5, y + z * 0.56, z * 0.1);
    ctx.fill();
    ctx.fillStyle = '#3a3340';
    ctx.fillRect(x + z * 0.3, y + z * 0.34, z * 0.05, z * 0.44);
    ctx.fillRect(x + z * 0.65, y + z * 0.34, z * 0.05, z * 0.44);
  };
  // The Bellwether's porter's stand: the morning paper, and a shoe shine.
  EXTRA_ITEMS.paper = (x, y, z) => {
    ctx.fillStyle = '#e6e1d4';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.12, y + z * 0.22);
    ctx.lineTo(x + z * 0.82, y + z * 0.16);
    ctx.lineTo(x + z * 0.88, y + z * 0.82);
    ctx.lineTo(x + z * 0.18, y + z * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3340';
    ctx.save();
    ctx.translate(x + z * 0.5, y + z * 0.52);
    ctx.rotate(-0.08);
    ctx.fillRect(-z * 0.3, -z * 0.26, z * 0.6, z * 0.1);
    ctx.fillStyle = 'rgba(58,51,64,0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-z * 0.3, -z * 0.08 + i * z * 0.09, z * 0.26, z * 0.04);
      ctx.fillRect(z * 0.04, -z * 0.08 + i * z * 0.09, z * 0.26, z * 0.04);
    }
    ctx.restore();
  };
  EXTRA_ITEMS.shine = (x, y, z) => {
    ctx.fillStyle = '#4a2f24';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.1, y + z * 0.78);
    ctx.lineTo(x + z * 0.1, y + z * 0.5);
    ctx.quadraticCurveTo(x + z * 0.12, y + z * 0.38, x + z * 0.3, y + z * 0.4);
    ctx.lineTo(x + z * 0.42, y + z * 0.5);
    ctx.quadraticCurveTo(x + z * 0.8, y + z * 0.54, x + z * 0.88, y + z * 0.68);
    ctx.lineTo(x + z * 0.88, y + z * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2d2622';
    ctx.fillRect(x + z * 0.08, y + z * 0.78, z * 0.82, z * 0.07);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x + z * 0.5, y + z * 0.56, z * 0.24, z * 0.04);
    ctx.fillStyle = '#f2cf74';
    for (const [sx, sy, r] of [[0.66, 0.24, 0.08], [0.82, 0.36, 0.05]]) {
      const cx = x + z * sx, cy = y + z * sy, k = z * r;
      ctx.beginPath();
      ctx.moveTo(cx, cy - k * 1.6);
      ctx.lineTo(cx + k * 0.4, cy - k * 0.4);
      ctx.lineTo(cx + k * 1.6, cy);
      ctx.lineTo(cx + k * 0.4, cy + k * 0.4);
      ctx.lineTo(cx, cy + k * 1.6);
      ctx.lineTo(cx - k * 0.4, cy + k * 0.4);
      ctx.lineTo(cx - k * 1.6, cy);
      ctx.lineTo(cx - k * 0.4, cy - k * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  };
  EXTRA_ITEMS.garment = (x, y, z, colourKey) => {
    const col = COLOURS[colourKey] || '#2d2622';
    ctx.strokeStyle = '#8a6a4a';
    ctx.lineWidth = Math.max(1, z * 0.07);
    ctx.beginPath();
    ctx.arc(x + z / 2, y + z * 0.12, z * 0.08, Math.PI, Math.PI * 2.4);
    ctx.moveTo(x + z / 2, y + z * 0.2);
    ctx.lineTo(x + z * 0.08, y + z * 0.36);
    ctx.lineTo(x + z * 0.92, y + z * 0.36);
    ctx.closePath();
    ctx.stroke();
    // An evening jacket: shoulders, lapels and a long hem.
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x + z * 0.12, y + z * 0.38);
    ctx.lineTo(x + z * 0.88, y + z * 0.38);
    ctx.lineTo(x + z * 0.8, y + z * 0.98);
    ctx.lineTo(x + z * 0.2, y + z * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,0.85)';
    ctx.beginPath();
    ctx.moveTo(x + z * 0.4, y + z * 0.38);
    ctx.lineTo(x + z * 0.5, y + z * 0.6);
    ctx.lineTo(x + z * 0.6, y + z * 0.38);
    ctx.fill();
    if (opts.shapes && COLOURS[colourKey]) colourShape(colourKey, x + z / 2, y + z * 0.78, z * 0.16, 'rgba(246,239,224,0.92)');
  };
  // In a bubble or the guest book, the laundry ask is the garment itself,
  // and the Stickler's repair is the toolbox.
  EXTRA_ITEMS.pressing = (x, y, z, colourKey) => EXTRA_ITEMS.garment(x, y, z, colourKey);
  EXTRA_ITEMS.repair = (x, y, z) => EXTRA_ITEMS.toolbox(x, y, z);
  Object.assign(EXTRA_ITEMS, {
    basket: (x, y, z) => {
      // A wicker welcome basket: fruit and a jar peeking out, a bow on the handle.
      ctx.strokeStyle = '#9a6f42';
      ctx.lineWidth = z * 0.08;
      ctx.beginPath();
      ctx.arc(x + z / 2, y + z * 0.5, z * 0.3, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.fillStyle = C.heart;
      circle(x + z * 0.38, y + z * 0.5, z * 0.12);
      ctx.fill();
      ctx.fillStyle = C.mustard;
      circle(x + z * 0.6, y + z * 0.48, z * 0.12);
      ctx.fill();
      ctx.fillStyle = '#7fa287';
      circle(x + z * 0.5, y + z * 0.44, z * 0.08);
      ctx.fill();
      ctx.fillStyle = '#c9944f';
      ctx.beginPath();
      ctx.moveTo(x + z * 0.08, y + z * 0.55);
      ctx.lineTo(x + z * 0.92, y + z * 0.55);
      ctx.lineTo(x + z * 0.8, y + z * 0.92);
      ctx.lineTo(x + z * 0.2, y + z * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8763f';
      ctx.fillRect(x + z * 0.14, y + z * 0.66, z * 0.72, z * 0.06);
      ctx.fillRect(x + z * 0.17, y + z * 0.79, z * 0.66, z * 0.06);
      ctx.fillStyle = C.heart;
      circle(x + z * 0.5, y + z * 0.22, z * 0.07);
      ctx.fill();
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
  });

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
  const PORTRAIT_SIZE = { family: 3, honeymooners: 2, retirees: 2, tourGroup: 2, anglers: 3, galaCouple: 2, sandcastle: 3, surfers: 2, roadTrippers: 2, stargazers: 2, ghostHunters: 2, knights: 3, birdwatchers: 2, scouts: 2, aurora: 2, plungers: 2 };
  function portrait(target, type, colourKey, locked) {
    const keep = ctx, keepFestive = festive;
    const w = target.width, h = target.height;
    ctx = target.getContext('2d');
    festive = false;
    try {
      Object.assign(C, LOOKS.starlite);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = h / 92;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const hk = type.startsWith('honour:') ? type.slice(7) : null;
      const p = hk ? { type: HONOURS[hk].look, honour: hk, colour: colourKey, size: HONOURS[hk].size[0] } : type === 'star' ? { type: 'tourist', star: true, colour: colourKey, size: 1 } : { type, colour: colourKey, size: PORTRAIT_SIZE[type] || 1 };
      if (type === 'bo') drawBoPortrait(ctx, w / k / 2, 84, 1.9, supporter.yes()); // the hotel dog's page
      else drawParty(w / k / 2, 84, p, 1, false, 0);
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
      festive = keepFestive;
      ctx = keep;
    }
  }

  // One step of a guest's script, drawn on a small canvas of its own (the
  // guest book and the brief card's guest sheet): the item on a cream tile,
  // like the bubble over a door. A "maybe" step gets a small "?" tag.
  function itemIcon(target, kind, maybe = false) {
    const keep = ctx;
    const w = target.width, h = target.height;
    ctx = target.getContext('2d');
    try {
      Object.assign(C, LOOKS.starlite);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const k = h / 40;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const cx = w / k / 2;
      ctx.globalAlpha = maybe ? 0.75 : 1;
      ctx.fillStyle = C.cream;
      rr(cx - 18, 2, 36, 36, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(78,61,49,0.18)';
      ctx.lineWidth = 1.2;
      if (maybe) ctx.setLineDash([3, 2.5]);
      ctx.stroke();
      ctx.setLineDash([]);
      item(kind, cx - 11, 9, 22, 'plum');
      ctx.globalAlpha = 1;
      if (maybe) {
        ctx.fillStyle = C.mustard;
        circle(cx + 15, 7, 6.5);
        ctx.fill();
        text('?', cx + 15, 10.5, 10, C.ink, 'center', '800');
      }
    } finally {
      ctx = keep;
    }
  }

  return {
    portrait, itemIcon,
    resize, draw, takeEvents, shake, toLogical, badgeSpots, chipSpots, cartSlotAt, undoAt, posOf, view, TOP_BAR, eggAt, eggPop,
    baseView: base, focus, renoSpots,
    tapRing(x, y) { if (motion()) rings.push({ x, y, age: 0 }); },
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
