// The road trip between hotels. Picking a hotel on the map sends Maggie's
// wagon along the coast road to it, the map leans in on the hotel, and a
// circle closes in the hotel's own colour ("Now checking in"). While the
// screen is covered the game switches to the hotel; then the circle opens on
// its lobby. Picking the hotel you're already at skips the drive. A tap
// anywhere hurries it to the end, and with Motion off the screen just swaps.

const NS = 'http://www.w3.org/2000/svg';
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

let busy = false;
export const travelling = () => busy;

// The cover: a full-screen colour with a round hole, and the hotel's name.
function makeCover() {
  const box = document.createElement('div');
  box.id = 'travel';
  box.innerHTML = `<svg aria-hidden="true"><defs><mask id="travelHole"><rect width="100%" height="100%" fill="#fff"/><circle r="0" fill="#000"/></mask></defs><rect width="100%" height="100%" mask="url(#travelHole)"/></svg>
    <p class="travelTag" aria-live="polite"><small>Now checking in</small><span></span></p>`;
  document.body.appendChild(box);
  return box;
}

// opts: { scroller, wrap, layout (from drawCoastRoad), from, to (indexes),
// name, colour, motion, swap (switches the game over while covered),
// onArrive (a sound as the circle closes) }. Resolves when it's all done.
export async function roadTrip(opts) {
  const { scroller, wrap, layout, from, to, name, colour, motion, swap, onArrive } = opts;
  if (busy) return;
  if (!motion) return swap();
  busy = true;
  document.documentElement.classList.add('travelling');
  const cover = document.getElementById('travel') || makeCover();
  const svg = cover.querySelector('svg'), hole = cover.querySelector('circle'), fill = svg.querySelector('rect[mask]');
  const tag = cover.querySelector('.travelTag');
  tag.querySelector('span').textContent = name;
  fill.setAttribute('fill', colour);
  tag.style.opacity = 0;
  hole.setAttribute('r', 4000);
  cover.hidden = false;
  cover.classList.remove('shut');

  // A tap anywhere hurries every step that's left.
  let hurry = false;
  const skip = () => { hurry = true; };
  cover.addEventListener('pointerdown', skip);
  const tween = (ms, fn) => new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = hurry ? 1 : Math.min(1, (now - t0) / ms);
      fn(t);
      t < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
  const pause = (ms) => tween(ms, () => {});

  const k = wrap.clientWidth / layout.W; // map units to screen pixels
  const view = scroller.clientHeight;
  const follow = (y) => { scroller.scrollTop = y * k - view * 0.55; };

  // 1. The drive, leg by leg along the road (backwards when heading south).
  if (from !== to) {
    const legs = [];
    if (to > from) for (let i = from + 1; i <= to; i++) legs.push({ path: layout.legPaths[i], back: false });
    else for (let i = from; i > to; i--) legs.push({ path: layout.legPaths[i], back: true });
    for (const leg of legs) leg.len = leg.path.getTotalLength();
    const total = legs.reduce((a, l) => a + l.len, 0);
    const { g, body } = layout.wagon;
    const place = (d) => {
      let i = 0;
      while (i < legs.length - 1 && d > legs[i].len) d -= legs[i++].len;
      const leg = legs[i], at = (x) => leg.path.getPointAtLength(leg.back ? leg.len - x : x);
      const a = at(Math.min(d, leg.len)), b = at(Math.min(d + 2, leg.len));
      g.setAttribute('transform', `translate(${a.x} ${a.y})`);
      if (Math.abs(b.x - a.x) > 0.05) body.setAttribute('transform', b.x < a.x ? 'scale(-1 1)' : '');
      return a;
    };
    await tween(Math.min(2600, 700 + 520 * legs.length), (t) => follow(place(total * ease(t)).y));
  }

  // 2. The map leans in on the hotel.
  const p = layout.pins[to];
  follow(p.y - 30);
  const ox = p.x * k, oy = (p.y - 30) * k;
  wrap.style.transformOrigin = `${ox}px ${oy}px`;
  await tween(560, (t) => { wrap.style.transform = `scale(${1 + 1.3 * ease(t)})`; });

  // 3. The circle closes on it, in the hotel's colour.
  const r = wrap.getBoundingClientRect();
  const cx = r.left + ox, cy = r.top + oy * 1, far = Math.hypot(innerWidth, innerHeight);
  hole.setAttribute('cx', cx);
  hole.setAttribute('cy', cy);
  onArrive?.();
  await tween(420, (t) => hole.setAttribute('r', far * (1 - ease(t))));
  cover.classList.add('shut');
  await tween(220, (t) => { tag.style.opacity = t; });

  // 4. Behind the cover, switch to the hotel and put the map back as it was.
  wrap.style.transform = '';
  document.documentElement.classList.remove('travelling');
  swap();
  await pause(520);
  hurry = false; // the opening always plays, briefly
  await tween(180, (t) => { tag.style.opacity = 1 - t; });
  cover.classList.remove('shut');
  hole.setAttribute('cx', innerWidth / 2);
  hole.setAttribute('cy', innerHeight * 0.55);
  await tween(480, (t) => hole.setAttribute('r', far * ease(t)));
  cover.hidden = true;
  cover.removeEventListener('pointerdown', skip);
  busy = false;
}
