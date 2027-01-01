// A window wider than the game (a computer, a tablet): the hotel's own road
// at dusk fills the space either side of it, so the hotel stands somewhere
// instead of floating on a blank page. It is one still picture behind the
// cards (index.html #stage), made again only when the hotel or the window
// changes, so it costs nothing while a shift runs.
import { sceneryPicture } from './start-art.js';
import { BUILDING, W, H } from './layout.js';

const MIN_SIDE = 24; // px beside the game before it is worth painting
const SHADE = 28; // px of shadow either side of the game

export function createStage(el, renderer) {
  let shown = '';
  // Call often: it only does something when the hotel or the window changed.
  function show(hotelKey) {
    const { ox, scale } = renderer.baseView;
    const w = innerWidth, h = innerHeight;
    const wide = ox >= MIN_SIDE;
    const key = wide ? `${hotelKey} ${w} ${h}` : '';
    if (key === shown) return;
    shown = key;
    document.documentElement.classList.toggle('wide', wide);
    document.documentElement.style.setProperty('--gamew', `${W * scale}px`);
    el.hidden = !wide;
    if (!wide) return;
    // The picture, with a soft shadow where the game's edges meet it.
    const shade = (to) => `linear-gradient(to ${to}, rgba(8,38,48,0), rgba(8,38,48,0.4))`;
    el.style.background = `${shade('right')} ${ox - SHADE}px 0 / ${SHADE}px 100% no-repeat, ${shade('left')} ${ox + W * scale}px 0 / ${SHADE}px 100% no-repeat, url("data:image/svg+xml,${encodeURIComponent(sceneryPicture(hotelKey, w, h, BUILDING.ground / H)).replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}") center / cover no-repeat`;
    const l = `${ox}px`, r = `${ox + W * scale}px`;
    el.style.clipPath = `polygon(0 0, ${l} 0, ${l} 100%, ${r} 100%, ${r} 0, 100% 0, 100% 100%, 0 100%)`; // the game shows through the middle
  }
  return { show };
}
