// The whole game from a keyboard. During a shift the arrow keys (or WASD) move
// an outline round the hotel and Enter does what a tap there would; on a card
// they move between its buttons. Esc goes back, and a few letters do the rest.
import { nearest } from './nearest.js';

const DIRS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1], d: [1, 0], a: [-1, 0], s: [0, 1], w: [0, -1] };
const SETTLE = 400; // ms a card has to have been up before Enter presses its main button

const seen = (el) => !el.disabled && el.getClientRects().length > 0;
const typing = (el) => el?.matches?.('textarea, input:not([type=range]):not([type=checkbox])');

// app: screen() the open card's element; main() and back() its two buttons
// (either may be null); since() when it opened; live() true while the hotel
// itself takes the arrows; ui the hotel's input (js/input.js); and mute,
// fullScreen, pause for the letters.
export function attachKeys(app) {
  const { ui } = app;
  const buttons = () => [...(app.screen()?.querySelectorAll('button, summary, a[href], input') || [])].filter(seen).map((el) => {
    const r = (el.type === 'checkbox' ? el.parentElement : el).getBoundingClientRect(); // a switch's own box is tiny and out of sight
    return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  });
  function moveFocus(dir) {
    const list = buttons();
    const at = list.find((b) => b.el === document.activeElement);
    const main = app.main();
    const to = at ? nearest(at, list.filter((b) => b !== at), dir) : list.find((b) => b.el === main) || list[0];
    if (!to) return;
    to.el.focus({ focusVisible: true });
    to.el.scrollIntoView({ block: 'nearest' });
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (typing(e.target)) { if (key === 'Escape') e.target.blur(); return; }

    const dir = DIRS[key];
    if (dir) {
      if (e.target.type === 'range' && dir[0]) return; // a slider keeps its own left and right
      e.preventDefault();
      if (!app.live() || !ui.move(dir)) moveFocus(dir);
      return;
    }
    if (e.repeat) return; // the rest are once a press
    if (key === 'Enter' || key === ' ') {
      if (app.live() && ui.act()) { e.preventDefault(); return; }
      const on = document.activeElement;
      if (on && on !== document.body && seen(on)) return; // the browser presses it
      const main = app.main();
      if (!main || !seen(main) || performance.now() - app.since() < SETTLE) return;
      e.preventDefault();
      main.click();
    } else if (key === 'Escape') {
      if (app.live() && ui.dropKeys()) return; // first Esc puts the outline away
      if (app.pause()) return;
      const back = app.back();
      if (back && seen(back)) back.click();
    } else if (key === 'p') app.pause();
    else if (key === 'm') app.mute();
    else if (key === 'f') app.fullScreen();
    else if (app.live() && key === 'z') app.undo();
    else if (app.live() && (key === 'x' || key === 'Backspace')) ui.cancelLast();
  }, { capture: true }); // ahead of the shop's own Esc, which would have closed it by the time this looked
}
