// Boots the game: screens, the frame loop and the shift lifecycle.
import { startShift } from './shift.js';
import { step } from './sim.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { botTick } from './bot.js';

// Open with #demo to watch the bot play (handy for checking balance).
const demo = location.hash === '#demo';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = createRenderer(canvas);

const STEP = 1 / 60;
let shift = null;
let shiftNo = 1;
let state = 'title'; // title | playing | paused | results
let acc = 0;
let last = performance.now();

const game = {
  shift: () => shift,
  playing: () => state === 'playing',
  pause: () => setState('paused'),
};
const ui = attachInput(canvas, renderer, game);

function show(id) {
  for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== id;
}

function setState(next) {
  state = next;
  show({ title: 'title', paused: 'pause', results: 'results' }[next] || null);
}

function begin(n) {
  shiftNo = n;
  shift = startShift({ seed: `starlite-${n}` });
  ui.reset();
  acc = 0;
  $('shiftLabel').textContent = `Shift ${n}`;
  setState('playing');
}

function results() {
  const s = shift;
  const met = s.score >= s.goal;
  const expert = s.score >= s.expert;
  $('resTitle').textContent = expert ? 'Expert shift!' : met ? 'Goal met' : 'Goal missed';
  $('resScore').textContent = money(s.score);
  const rows = [
    ['Service', s.breakdown.service],
    ['Colour matching', s.breakdown.colour],
    ['Tips', s.breakdown.tips],
    ['Lost guests', s.breakdown.lost],
  ];
  $('resRows').innerHTML = rows
    .map(([k, v]) => `<tr><td>${k}</td><td>${money(v)}</td></tr>`)
    .join('') +
    `<tr class="line"><td>Goal</td><td>${money(s.goal)}</td></tr>` +
    `<tr class="line"><td>Expert</td><td>${money(s.expert)}</td></tr>`;
  $('resGuests').textContent = `${s.stats.served} of ${s.stats.arrivals} guests checked out · ${s.stats.walkouts} walked out`;
  $('btnNext').hidden = !met;
  setState('results');
}

const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-CA');

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shift && state === 'playing') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n++ < 6) {
      if (demo) botTick(shift);
      step(shift, STEP);
      acc -= STEP;
      renderer.takeEvents(shift, shift.events);
      shift.events.length = 0;
    }
    ui.tidy(shift);
    if (shift.phase === 'ended') results();
  }
  if (shift) renderer.draw(shift, ui, state === 'playing' ? dt : 0);
  else renderer.draw(attract, ui, 0);
  requestAnimationFrame(frame);
}

// A frozen shift drawn behind the title screen.
const attract = startShift({ seed: 'title' });
for (let i = 0; i < 60 * 9; i++) step(attract, STEP);
attract.events.length = 0;

$('btnStart').onclick = () => begin(1);
$('btnResume').onclick = () => setState('playing');
$('btnRestart').onclick = () => begin(shiftNo);
$('btnQuit').onclick = () => { shift = null; setState('title'); };
$('btnRetry').onclick = () => begin(shiftNo);
$('btnNext').onclick = () => begin(shiftNo + 1);
$('btnMenu').onclick = () => { shift = null; setState('title'); };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') setState('paused');
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p') {
    if (state === 'playing') setState('paused');
    else if (state === 'paused') setState('playing');
  }
});

const onResize = () => renderer.resize();
window.addEventListener('resize', onResize);
new ResizeObserver(onResize).observe(canvas);
onResize();
setState('title');
if (demo) begin(1);
requestAnimationFrame(frame);
if (document.fonts) document.fonts.load('700 20px Fraunces').catch(() => {});
