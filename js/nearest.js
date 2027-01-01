// The next thing over when an arrow key is pressed: used for the hotel
// (js/input.js) and for the buttons on a card (js/keys.js).
//
// from and every item are { x, y } middles, with w and h if they have a size;
// dir is [1, 0], [-1, 0], [0, 1] or [0, -1], or null for simply the closest.
// Things lined up with where you are beat things off to the side. Null when
// there is nothing that way.
export function nearest(from, items, dir) {
  let best = null, least = Infinity;
  for (const it of items) {
    const dx = it.x - from.x, dy = it.y - from.y;
    if (!dir) {
      const far = Math.hypot(dx, dy);
      if (far < least) { least = far; best = it; }
      continue;
    }
    const ahead = dx * dir[0] + dy * dir[1];
    if (ahead < 4) continue;
    const off = dir[0] ? Math.abs(dy) : Math.abs(dx); // middle to middle, across the way
    const size = dir[0] ? 'h' : 'w';
    const gap = Math.max(0, off - ((from[size] || 0) + (it[size] || 0)) / 2); // none when they overlap
    if (gap > ahead * 3) continue; // more sideways than that way
    const cost = ahead + gap * 2 + off * 0.2;
    if (cost < least) { least = cost; best = it; }
  }
  return best;
}
