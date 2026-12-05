// Boots the game: screens, the frame loop and the shift lifecycle.
import { startShift } from './shift.js';
import { step } from './sim.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { botTick } from './bot.js';
import { GUEST_KEYS, HOTEL_GUESTS } from './config.js';

// Open with #demo to watch the bot play (handy for checking balance).
const demo = location.hash.startsWith('#demo'); // #demo-all for the all-guests hotel

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = createRenderer(canvas);

const STEP = 1 / 60;
let shift = null;
let shiftNo = 1;
let mode = 'starlite'; // starlite | allGuests (a test hotel with every guest type)
let state = 'title'; // title | brief | playing | paused | results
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
  show({ title: 'title', brief: 'brief', paused: 'pause', results: 'results' }[next] || null);
}

// Starlite shift 1 is Tourists only (the tutorial guest); later shifts mix in
// the Starlite's other guests. The test hotel has three floors and all ten.
function shiftOptions(n) {
  if (mode === 'allGuests') return { seed: `all-guests-${n}`, roomsPerFloor: [2, 2, 2], mix: GUEST_KEYS };
  return { seed: `starlite-${n}`, roomsPerFloor: [2, 2], mix: n === 1 ? ['tourist'] : HOTEL_GUESTS[0] };
}

function begin(n, m = mode) {
  mode = m;
  shiftNo = n;
  shift = startShift(shiftOptions(n));
  ui.reset();
  acc = 0;
  const label = mode === 'allGuests' ? `All guests ${n}` : `Shift ${n}`;
  $('shiftLabel').textContent = label;
  // Each shift shows its goal and expert score before it starts.
  $('briefHotel').textContent = mode === 'allGuests' ? 'Test hotel · all ten guests' : 'Starlite Motel';
  $('briefTitle').textContent = label;
  $('briefGoal').textContent = money(shift.goal);
  $('briefExpert').textContent = money(shift.expert);
  setState(demo ? 'playing' : 'brief');
}

// Results: the total split into the doc's five parts, set against goal and expert.
const PARTS = [
  ['service', 'Service', '#7fa287'],
  ['colour', 'Colour matching', '#8d6a9f'],
  ['fast', 'Fast service', '#4f86a0'],
  ['tips', 'Tips', '#d6a441'],
];

function results() {
  const s = shift;
  const b = s.breakdown;
  const met = s.score >= s.goal;
  const expert = s.score >= s.expert;
  $('resTitle').textContent = expert ? 'Expert shift!' : met ? 'Goal met' : 'Goal missed';
  $('resScore').textContent = money(s.score);
  $('resKey').hidden = !expert;

  // Meter: positive parts stacked, shrunk by what lost guests cost, with goal and expert lines.
  const gross = PARTS.reduce((t, [k]) => t + Math.max(0, b[k]), 0);
  const max = Math.max(s.expert * 1.12, gross, 1);
  const keep = gross > 0 ? Math.max(0, s.score) / gross : 0;
  const segs = PARTS.map(([k, , c]) => `<div class="seg" style="width:${((Math.max(0, b[k]) * keep) / max) * 100}%;background:${c}"></div>`).join('');
  const mark = (v, label, c) => `<div class="mark" style="left:${(v / max) * 100}%;background:${c}"><span>${label}</span></div>`;
  $('resMeter').innerHTML = segs + mark(s.goal, 'Goal', '#4e3d31') + mark(s.expert, 'Expert', '#b8862c');

  const rows = PARTS.map(([k, label, c]) => [label, b[k], c]).concat([['Lost guests', b.lost, '#d9645a']]);
  if (b.critic) rows.push(['Critic review', b.critic, '#4e3d31']);
  $('resRows').innerHTML =
    rows.map(([k, v, c]) => `<tr><td><span class="dot sq" style="display:inline-block;background:${c};margin-right:8px"></span>${k}</td><td>${money(v)}</td></tr>`).join('') +
    `<tr class="line"><td>Goal</td><td>${money(s.goal)}</td></tr>` +
    `<tr><td>Expert</td><td>${money(s.expert)}</td></tr>`;
  const chain = s.stats.bestChain > 1 ? ` · best chain x${s.stats.bestChain}` : '';
  $('resGuests').textContent = `${s.stats.served} of ${s.stats.arrivals} guests checked out · ${s.stats.walkouts} walked out${chain}`;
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

$('btnStart').onclick = () => begin(1, 'starlite');
$('btnAll').onclick = () => begin(1, 'allGuests');
$('btnGo').onclick = () => setState('playing');
$('btnBriefBack').onclick = () => { shift = null; setState('title'); };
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
if (demo) begin(1, location.hash === '#demo-all' ? 'allGuests' : 'starlite');
requestAnimationFrame(frame);
if (document.fonts) document.fonts.load('700 20px Fraunces').catch(() => {});
