// Where everything sits, in logical pixels on a 390 x 844 portrait screen.
// The sim uses x positions and floors for walking; the renderer draws from it.

export const W = 390;
export const H = 844;

export const TOP_BAR = 64;
export const BOTTOM_BAR = 100;
export const BUILDING = { x0: 16, x1: 374, top: 150, ground: 724 };
export const SHAFT = { x0: 314, x1: 374, cx: 344 };
export const LOBBY_H = 250;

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
      const cx = BUILDING.x0 + cell * (r + 0.5);
      const doorW = Math.min(64, cell - 14);
      const doorH = Math.min(112, guestH - 70);
      rooms.push({
        id: `${f}0${r + 1}`,
        f,
        x: cx,
        cell: { x0: BUILDING.x0 + cell * r, x1: BUILDING.x0 + cell * (r + 1), y0: floorTop[f], y1: floorY[f] },
        door: { x0: cx - doorW / 2, x1: cx + doorW / 2, y0: floorY[f] - doorH, y1: floorY[f] },
      });
    }
  });
  const ground = BUILDING.ground;
  return {
    floors,
    floorY,
    floorTop,
    rooms,
    shaftX: SHAFT.cx,
    entranceX: BUILDING.x0 - 30,
    // Lobby queue slots, front (nearest the desk) first.
    lobbySlots: [176, 136, 96, 56],
    rack: { x: 262, x0: 232, x1: 292, y0: ground - 64, y1: ground },
    desk: { x0: 196, x1: 226 },
    ownerStart: { f: 0, x: 262 },
  };
}
