// Where everything sits, in logical pixels on a 390 x 844 portrait screen.
// The sim uses x positions and floors for walking; the renderer draws from it.

export const W = 390;
export const H = 844;

export const TOP_BAR = 64;
export const BOTTOM_BAR = 100;
export const BUILDING = { x0: 16, x1: 374, top: 112, ground: 724 };
export const SHAFT = { x0: 314, x1: 374, cx: 344 };
export const LOBBY_H = 210;

export function buildLayout(roomsPerFloor) {
  const floors = roomsPerFloor.length; // guest floors; floor 0 is the lobby
  const guestH = (BUILDING.ground - LOBBY_H - BUILDING.top) / floors;
  const floorY = [BUILDING.ground]; // y of the floor line each floor stands on
  const floorTop = [BUILDING.ground - LOBBY_H];
  for (let f = 1; f <= floors; f++) {
    floorY[f] = floorTop[f - 1];
    floorTop[f] = floorY[f] - guestH;
  }
  const rooms = [];
  const span = SHAFT.x0 - BUILDING.x0;
  roomsPerFloor.forEach((n, i) => {
    const f = i + 1;
    const cell = span / n;
    for (let r = 0; r < n; r++) {
      const c0 = BUILDING.x0 + cell * r;
      const cx = c0 + cell * 0.5;
      // Leave room beside the door for the queue badge and the room markers.
      const doorW = Math.min(64, cell - 44);
      const doorH = Math.min(100, guestH - 50);
      rooms.push({
        id: `${f}0${r + 1}`,
        f,
        x: cx,
        cell: { x0: c0, x1: c0 + cell, y0: floorTop[f], y1: floorY[f] },
        door: { x0: cx - doorW / 2, x1: cx + doorW / 2, y0: floorY[f] - doorH, y1: floorY[f] },
      });
    }
  });
  const g = BUILDING.ground;
  return {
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
    },
    ownerStart: { f: 0, x: 283 },
  };
}
