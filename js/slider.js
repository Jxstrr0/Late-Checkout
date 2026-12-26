// Adapted from BurnRate src/app/slider.js (26 December 2026)
// A finger on a slider. A phone moves a slider the moment a finger lands on
// it, so scrolling the page from a volume slider used to change the volume.
// Here every slider waits to see what the finger does:
//   up or down   the page scrolls and the slider stays where it was
//   sideways     the slider follows the finger, as before
//   a tap        sets the slider when the finger lifts
// The mouse and the keyboard never come through here. The browser is told the
// same thing by touch-action (index.html).

const SLOP = 6; // pixels a finger may wander and still be a tap

export function calmSliders() {
  let g = null; // this touch: the slider, where it began, the value before and the value the browser wants
  const send = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const take = (t) => {
    t.what = 'drag';
    t.el.value = t.want;
    send(t.el, 'input');
  };
  // The browser sends its own last "change" just after the finger lifts, so
  // the touch is forgotten a moment later.
  const done = (t) => setTimeout(() => {
    if (g !== t) return;
    g = null;
    if (t.what === 'drag' && !t.kept && t.el.isConnected) send(t.el, 'change');
  });
  const on = (types, fn) => { for (const type of types) document.addEventListener(type, fn, true); };
  on(['pointerdown'], (e) => {
    if (!e.isPrimary) return;
    g = e.pointerType === 'touch' && e.target.type === 'range' ? { el: e.target, x: e.clientX, y: e.clientY, was: e.target.value, want: e.target.value, what: 'wait', kept: false } : null;
  });
  on(['pointermove'], (e) => {
    if (g?.what !== 'wait' || !e.isPrimary) return;
    const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
    if (Math.max(dx, dy) < SLOP) return;
    if (dx > dy) take(g);
    else g.what = 'scroll';
  });
  on(['pointerup'], (e) => { if (g?.what === 'wait' && e.isPrimary && g.want !== g.was) take(g); });
  on(['pointercancel'], (e) => { if (g?.what === 'wait' && e.isPrimary) g.what = 'scroll'; }); // the browser took the finger to scroll
  on(['touchend', 'touchcancel'], () => { if (g) done(g); });
  on(['input', 'change'], (e) => {
    if (!g || e.target !== g.el) return;
    if (g.what === 'drag') {
      if (e.type === 'change') g.kept = true;
      return;
    }
    if (e.type === 'input' && g.what === 'wait') g.want = g.el.value;
    g.el.value = g.was;
    e.stopImmediatePropagation();
  });
}
