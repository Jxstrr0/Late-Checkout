// Where everything sits, in logical pixels on a 390 x 844 portrait screen.
// The sim uses x positions and floors for walking; the renderer draws from it.

export const W = 390;
export const H = 844;

export const TOP_BAR = 64;
export const BOTTOM_BAR = 100;
export const BUILDING = { x0: 16, x1: 374, top: 112, ground: 724 };
export const SHAFT = { x0: 314, x1: 374, cx: 344 };
// Cart slots in the bottom bar: two big tiles, or a 2 x 2 grid of 44 px tiles once upgraded.
export function cartSlots(n) {
  const y0 = H - BOTTOM_BAR;
  if (n <= 2) return Array.from({ length: n }, (_, i) => ({ x: 16 + i * 70, y: y0 + 18, size: 62 }));
  return Array.from({ length: n }, (_, i) => ({ x: 16 + (i % 2) * 50, y: y0 + 4 + Math.floor(i / 2) * 48, size: 44 }));
}
export const LOBBY_H = 210;

// large = ids of large rooms (Hotels 3 to 5, for parties of three or
// more): their tiles are wider than an equal share (LARGE_TILE) and their
// doors are double doors, as wide as a door gets.
export const LARGE_TILE = 1.25;
// press (the Grand): the back wall makes room for the laundry press by
// moving the desk and coffee bar left over the street door, every station
// 44 px wide.
//
// extra (Hotel 6 on, a layout of its own): spans = { floor: [x0, x1] }
// gives a floor's rooms only part of its width; upstairs = { item: { f, x0 } }
// puts a pick-up spot (44 px wide, like the back-wall stations) on a guest
// floor instead of in the lobby; deck = the floor that is an open-air deck.
// gaps = { floor: [[x0, x1], ...] } are stretches nobody can walk across
// (Hotel 7's canyon); links = [{ f0, f1, x, time, kind }] join two floors
// at x besides the lift (a ladder, a spiral stair, a secret passage). The
// sim's planPath finds the quickest way through them.
//
// split (Hotel 7, the split-level motor lodge) = { at: [x0, x1], step }:
// every level is two half floors, the low half left of x0 and the high
// half right of x1, half a level up, joined by a few steps between x0 and
// x1. Sim floors count half levels (odd = low half, even = high half, the
// last a roof patio), so roomsPerFloor alternates; each room is a full
// level tall and is numbered by its level (101 low, 102 and 103 high).
// The lift opens only onto the high halves and the patio.
//
// crypt (Hotel 8, the castle inn) = how many guest floors lie under the
// lobby: the first that many of roomsPerFloor, B1 (just under the lobby)
// first. The lobby sits on the street in the middle of the building, the
// tower floors above it. levels[f] is each floor's height in floors from
// the lobby (B1 = -1), which is what the lift travels by; the crypt's
// rooms are B11, B12, ... and B21, ...
//
// spans[f] may also be a list of stretches, [[x0, x1], ...] (Hotel 9's two
// crowns): the floor's rooms are shared out between them in order, as
// evenly as they go. bridge (Hotel 9, the treetop lodge) = { f, at: [x0,
// x1], slow }: a rope bridge on floor f between x0 and x1, walkable but
// slow (walkers take `slow` times as long to cross); layout.slow keeps it
// by floor for the sim. An upstairs pick-up spot with row 1 sits on a
// shelf above row 0's, both on the same x (a post with two shelves).
//
// shaft (Hotel 10, the ice hotel) = [x0, x1]: the lift runs up the middle
// of the building instead of down the right-hand side. Every floor is then
// two wings, left and right of the lift, unless spans says otherwise, and
// the lobby's stations are shared out either side of it (centreLobby):
// desk, coffee and press on the left over the street door and the queue;
// tools, linen, kitchen, baskets, rack and bin on the right, with the hotel
// dog's bed under the linen closet (boX). layout.shaft is the lift's x0,
// x1 and cx for the renderer; links may be oneWay (an ice slide only goes
// down).
//
// Chapter 2: a link may end somewhere else across the floor, x1 (a grain
// spout or a zip line rides down and across; the same floor too, over a
// gap). chute = { x0, time, items } is a supply chute's hatch in the lobby
// and tube = { x0, time } a mail tube's mouth, both at x0 on the back wall
// over the bin (stations.chute, stations.tube).
export const UP_W = 44;
export function buildLayout(roomsPerFloor, large = [], press = false, extra = {}) {
  const floors = roomsPerFloor.length; // guest floors; floor 0 is the lobby
  const split = extra.split;
  const crypt = extra.crypt || 0;
  const guestH = (BUILDING.ground - LOBBY_H - BUILDING.top) / floors;
  const ground = BUILDING.ground - crypt * guestH; // the lobby's floor line, on the street
  const floorY = [ground]; // y of the floor line each floor stands on
  const floorTop = [ground - LOBBY_H];
  const levels = [0];
  for (let f = 1; f <= floors; f++) {
    if (f <= crypt) {
      levels[f] = -f;
      floorTop[f] = ground + (f - 1) * guestH;
      floorY[f] = floorTop[f] + guestH;
      continue;
    }
    levels[f] = f - crypt;
    floorY[f] = f === crypt + 1 ? floorTop[0] : floorY[f - 1] - guestH;
    // A split level's rooms are a whole level (two half floors) tall; its
    // roof patio is open to the sky above the low half's roof line.
    floorTop[f] = floorY[f] - (split && f < floors ? 2 * guestH : guestH);
  }
  const roomH = split ? 2 * guestH : guestH;
  const shaft = extra.shaft ? { x0: extra.shaft[0], x1: extra.shaft[1], cx: (extra.shaft[0] + extra.shaft[1]) / 2 } : SHAFT;
  const centre = shaft.x1 < BUILDING.x1 - 1; // a lift with rooms on both sides
  const wings = [[BUILDING.x0, shaft.x0], [shaft.x1, BUILDING.x1]];
  const splitSpans = {};
  if (split) for (let f = 1; f <= floors; f++) splitSpans[f] = f % 2 ? [BUILDING.x0, split.at[0]] : [split.at[1], SHAFT.x0];
  const rooms = [];
  roomsPerFloor.forEach((n, i) => {
    const f = i + 1;
    const level = split ? Math.ceil(f / 2) : f;
    const first = split && f % 2 === 0 ? 2 : 1; // the high half's rooms follow the low half's on its level
    const ids = Array.from({ length: n }, (_, r) => (f <= crypt ? `B${f}${r + 1}` : `${level - crypt}0${r + first}`));
    const span = extra.spans?.[f] || splitSpans[f] || (centre ? wings : [BUILDING.x0, SHAFT.x0]);
    // One stretch, or several (shared out in order, as evenly as they go).
    const stretches = Array.isArray(span[0]) ? span : [span];
    const per = stretches.map((_, k) => Math.floor(n / stretches.length) + (k < n % stretches.length ? 1 : 0));
    const cells = [];
    let next = 0;
    stretches.forEach(([s0, s1], k) => {
      const mine = ids.slice(next, next + per[k]);
      next += per[k];
      const share = mine.map((id) => (large.includes(id) ? LARGE_TILE : 1));
      const unit = (s1 - s0) / Math.max(1, share.reduce((a, b) => a + b, 0));
      let c0 = s0;
      mine.forEach((id, r) => {
        cells.push([c0, unit * share[r]]);
        c0 += unit * share[r];
      });
    });
    ids.forEach((id, r) => {
      const [c0, cell] = cells[r];
      const cx = c0 + cell * 0.5;
      const big = large.includes(id);
      // Leave room beside the door for the queue badge and the room markers.
      const doorW = Math.min(big ? 74 : 64, cell - 44);
      const doorH = Math.min(100, roomH - 50);
      rooms.push({
        id,
        f,
        x: cx,
        large: big,
        ...(split && f % 2 === 0 ? { high: true } : {}), // on a split level's high half
        ...(f <= crypt ? { low: true } : {}), // down in a crypt
        cell: { x0: c0, x1: c0 + cell, y0: floorTop[f], y1: floorY[f] },
        door: { x0: cx - doorW / 2, x1: cx + doorW / 2, y0: floorY[f] - doorH, y1: floorY[f] },
      });
    });
  });
  const g = ground;
  const out = {
    floors,
    floorY,
    floorTop,
    rooms,
    shaftX: shaft.cx,
    shaft,
    entranceX: BUILDING.x0 - 30,
    // Lobby queue slots, front first.
    lobbySlots: [140, 106, 72, 38],
    stations: {
      bin: { x: 172, rect: { x0: 158, x1: 186, y0: g - 40, y1: g } },
      towel: { x: 223, rect: { x0: 196, x1: 250, y0: g - 176, y1: g - 126 } },
      pillow: { x: 223, rect: { x0: 196, x1: 250, y0: g - 122, y1: g - 72 } },
      rack: { x: 283, rect: { x0: 258, x1: 308, y0: g - 64, y1: g } },
      // Stations from later hotels sit on the back wall, above the floor ones.
      desk: { x: 70, rect: { x0: 46, x1: 94, y0: g - 170, y1: g - 118 } },
      coffee: { x: 124, rect: { x0: 100, x1: 148, y0: g - 170, y1: g - 118 } },
      tools: { x: 172, rect: { x0: 150, x1: 194, y0: g - 176, y1: g - 122 } },
      kitchen: { x: 283, rect: { x0: 258, x1: 308, y0: g - 176, y1: g - 112 } },
      // Welcome baskets (Hotels 2 to 5): a wall shelf above the luggage rack,
      // under the kitchen (the floor under the linen closet is the hotel
      // dog's bed).
      baskets: { x: 283, rect: { x0: 260, x1: 306, y0: g - 110, y1: g - 66 } },
    },
    ownerStart: { f: 0, x: 283 },
    deck: extra.deck || 0,
  };
  if (crypt) {
    out.crypt = crypt;
    out.levels = levels;
  }
  if (extra.gaps) out.gaps = extra.gaps;
  if (extra.links) out.links = extra.links;
  if (extra.bridge) {
    const b = extra.bridge;
    out.bridge = { f: b.f, at: b.at };
    out.slow = { [b.f]: [[b.at[0], b.at[1], b.slow || 1]] };
  }
  if (split) {
    // Each half floor is walkable on its own side of the steps; the steps
    // join every half floor to the ones half a level above and below.
    const x = (split.at[0] + split.at[1]) / 2;
    out.split = { at: split.at, x };
    out.spans = splitSpans;
    out.gaps = {};
    out.links = [];
    for (let f = 1; f <= floors; f++) {
      out.gaps[f] = f % 2 ? [[x + 1, W + 50]] : [[-50, x - 1]];
      if (f < floors) out.links.push({ f0: f, f1: f + 1, x, time: split.step, kind: 'steps' });
    }
    out.liftStops = [0];
    for (let f = 2; f <= floors; f += 2) out.liftStops.push(f);
    out.floorScale = 0.5; // a sim floor is half a level: the lift and back stairs take half as long
    // VIPs take the top level: the top low half and the high half under it.
    const roomed = rooms.map((r) => r.f);
    const top = Math.max(...roomed);
    out.topFloors = [top - 1, top];
  }
  // Pick-up spots on a guest floor stand on its floor line, as tall as a
  // linen shelf. Each keeps its floor so the owner rides up for it.
  for (const [item, u] of Object.entries(extra.upstairs || {})) {
    const y1 = floorY[u.f];
    // A post with two shelves: row 0 low, row 1 above it, each 42 px tall.
    const rect = u.row == null ? { y0: y1 - 58, y1: y1 - 6 } : { y0: y1 - 48 - 44 * u.row, y1: y1 - 6 - 44 * u.row };
    out.stations[item] = { x: u.x0 + UP_W / 2, f: u.f, rect: { x0: u.x0, x1: u.x0 + UP_W, ...rect } };
  }
  if (press) {
    const wall = (x0) => ({ x: x0 + 22, rect: { x0, x1: x0 + 44, y0: g - 170, y1: g - 118 } });
    Object.assign(out.stations, {
      desk: wall(16),
      coffee: wall(61),
      press: wall(106),
      tools: { x: 173, rect: { x0: 151, x1: 195, y0: g - 176, y1: g - 122 } },
    });
  }
  if (centre) centreLobby(out, g, shaft); // after the press: it places all of them
  // Chapter 2: a supply chute's hatch or a mail tube's mouth, on the lobby's
  // back wall over the bin, between the toolbox above and the bin below.
  for (const key of ['chute', 'tube']) {
    const c = extra[key];
    if (c) out.stations[key] = { x: c.x0 + 22, rect: { x0: c.x0, x1: c.x0 + 44, y0: g - 112, y1: g - 66 } };
  }
  return out;
}

// A centre lift (the ice hotel): the left of the lobby keeps the street
// door, the queue and the desk, coffee bar and press over them; the right
// takes the toolbox, the linen closet, the kitchen with the baskets under
// it, the luggage rack under those and the bin under the toolbox. Bo
// Berry's bed goes under the linen closet, as in every lobby.
function centreLobby(out, g, shaft) {
  const r0 = shaft.x1 + 1; // the right-hand lobby starts just past the lift
  const wall = (x0) => ({ x: x0 + 22, rect: { x0, x1: x0 + 44, y0: g - 170, y1: g - 118 } });
  Object.assign(out.stations, {
    desk: wall(16),
    coffee: wall(61),
    press: wall(106),
    tools: { x: r0 + 22, rect: { x0: r0, x1: r0 + 44, y0: g - 176, y1: g - 122 } },
    towel: { x: r0 + 72, rect: { x0: r0 + 46, x1: r0 + 98, y0: g - 176, y1: g - 126 } },
    pillow: { x: r0 + 72, rect: { x0: r0 + 46, x1: r0 + 98, y0: g - 122, y1: g - 72 } },
    kitchen: { x: r0 + 123, rect: { x0: r0 + 100, x1: r0 + 146, y0: g - 176, y1: g - 112 } },
    baskets: { x: r0 + 123, rect: { x0: r0 + 101, x1: r0 + 145, y0: g - 110, y1: g - 66 } },
    rack: { x: r0 + 123, rect: { x0: r0 + 100, x1: r0 + 146, y0: g - 64, y1: g } },
    bin: { x: r0 + 20, rect: { x0: r0 + 6, x1: r0 + 34, y0: g - 40, y1: g } },
  });
  out.boX = r0 + 72 - 15; // the dog's bed, under the linen closet
  out.clockX = r0 + 22; // the lobby clock, over the toolbox
  out.ownerStart = { f: 0, x: r0 + 72 };
}

// Every room id in a hotel (HOTELS[k]), as its layout numbers them: a split
// level numbers rooms by level, not by half floor.
export const roomIdsOf = (h) => buildLayout(h.roomsPerFloor, [], false, { split: h.split, crypt: h.crypt, spans: h.spans, shaft: h.shaft }).rooms.map((r) => r.id);

// How many floors up from the lobby floor f is (below it, negative: a crypt).
export const levelOf = (L, f) => (L.levels ? L.levels[f] : f);
// The y of the floor line at lift position pos (in levels, fractional while
// the car moves).
export function levelY(L, pos) {
  if (!L.levels) {
    const f0 = Math.floor(pos), u = pos - f0;
    return f0 >= L.floors ? L.floorY[L.floors] : L.floorY[f0] + (L.floorY[f0 + 1] - L.floorY[f0]) * u;
  }
  const at = (lv) => L.floorY[L.levels.indexOf(lv)];
  const lo = Math.max(Math.min(...L.levels), Math.floor(pos)), hi = Math.min(Math.max(...L.levels), lo + 1);
  return lo === hi ? at(lo) : at(lo) + (at(hi) - at(lo)) * (pos - lo);
}
