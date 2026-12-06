// Where everything sits, in logical pixels on a 390 x 844 portrait screen.
// The sim uses x positions and floors for walking; the renderer draws from it.

export const W = 390;
export const H = 844;

export const TOP_BAR = 64;
export const BOTTOM_BAR = 100;
export const BUILDING = { x0: 16, x1: 374, top: 112, ground: 724 };
export const SHAFT = { x0: 314, x1: 374, cx: 344 };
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
export const UP_W = 44;
export function buildLayout(roomsPerFloor, large = [], press = false, extra = {}) {
  const floors = roomsPerFloor.length; // guest floors; floor 0 is the lobby
  const guestH = (BUILDING.ground - LOBBY_H - BUILDING.top) / floors;
  const floorY = [BUILDING.ground]; // y of the floor line each floor stands on
  const floorTop = [BUILDING.ground - LOBBY_H];
  for (let f = 1; f <= floors; f++) {
    floorY[f] = floorTop[f - 1];
    floorTop[f] = floorY[f] - guestH;
  }
  const rooms = [];
  roomsPerFloor.forEach((n, i) => {
    const f = i + 1;
    const ids = Array.from({ length: n }, (_, r) => `${f}0${r + 1}`);
    const share = ids.map((id) => (large.includes(id) ? LARGE_TILE : 1));
    const [s0, s1] = extra.spans?.[f] || [BUILDING.x0, SHAFT.x0];
    const unit = (s1 - s0) / share.reduce((a, b) => a + b, 0);
    let c0 = s0;
    ids.forEach((id, r) => {
      const cell = unit * share[r];
      const cx = c0 + cell * 0.5;
      const big = large.includes(id);
      // Leave room beside the door for the queue badge and the room markers.
      const doorW = Math.min(big ? 74 : 64, cell - 44);
      const doorH = Math.min(100, guestH - 50);
      rooms.push({
        id,
        f,
        x: cx,
        large: big,
        cell: { x0: c0, x1: c0 + cell, y0: floorTop[f], y1: floorY[f] },
        door: { x0: cx - doorW / 2, x1: cx + doorW / 2, y0: floorY[f] - doorH, y1: floorY[f] },
      });
      c0 += cell;
    });
  });
  const g = BUILDING.ground;
  const out = {
    floors,
    floorY,
    floorTop,
    rooms,
    shaftX: SHAFT.cx,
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
  if (extra.gaps) out.gaps = extra.gaps;
  if (extra.links) out.links = extra.links;
  // Pick-up spots on a guest floor stand on its floor line, as tall as a
  // linen shelf. Each keeps its floor so the owner rides up for it.
  for (const [item, u] of Object.entries(extra.upstairs || {})) {
    const y1 = floorY[u.f];
    out.stations[item] = { x: u.x0 + UP_W / 2, f: u.f, rect: { x0: u.x0, x1: u.x0 + UP_W, y0: y1 - 58, y1: y1 - 6 } };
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
  return out;
}
