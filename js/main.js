// Boots the game: screens, the frame loop, the shift lifecycle, renovation
// between shifts and saved progress.
import { startShift } from './shift.js';
import { createShift, step } from './sim.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { botTick } from './bot.js';
import { GUEST_KEYS, HOTEL_GUESTS, HOTELS, UPGRADES } from './config.js';
import { nextPrice, tierOf, buy, emptyUpgrades } from './upgrades.js';
import { loadSave, writeSave, recordShift, freshSave } from './save.js';

// Open with #demo to watch the bot play (#demo-all for the all-guests hotel).
const demo = location.hash.startsWith('#demo');

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = createRenderer(canvas);

const STEP = 1 / 60;
const HOTEL = 'starlite';
let save = demo ? freshSave() : loadSave();
let shift = null;
let preview = null; // the hotel drawn while renovating
let shiftNo = 1;
let mode = 'starlite'; // starlite | allGuests (a test hotel with every guest type)
let state = 'title'; // title | renovate | brief | playing | paused | results
let acc = 0;
let last = performance.now();

const hotelSave = () => save.hotels[HOTEL];
const upgrades = () => hotelSave().upgrades || emptyUpgrades();
const persist = () => !demo && writeSave(save);

const game = {
  shift: () => shift,
  preview: () => preview,
  playing: () => state === 'playing',
  renovating: () => state === 'renovate',
  pause: () => setState('paused'),
  shop: (target) => openShop(target),
};
const ui = attachInput(canvas, renderer, game);

function show(id) {
  for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== id;
  $('renoBar').hidden = state !== 'renovate';
}

function setState(next) {
  state = next;
  ui.renovate = next === 'renovate' ? renovateView() : null;
  show({ title: 'title', brief: 'brief', paused: 'pause', results: 'results' }[next] || null);
  if (next === 'title') refreshTitle();
  if (next === 'renovate') refreshRenoBar();
}

// ------------------------------------------------------------ shifts

// Starlite shift 1 is Tourists only (the tutorial guest); later shifts mix in
// the Starlite's other guests. The test hotel has three floors and all ten.
function shiftOptions(n) {
  if (mode === 'allGuests') return { seed: `all-guests-${n}`, roomsPerFloor: [2, 2, 2], mix: GUEST_KEYS };
  return {
    seed: `starlite-${n}`,
    roomsPerFloor: HOTELS.starlite.roomsPerFloor,
    hotel: HOTEL,
    upgrades: upgrades(),
    mix: n === 1 ? ['tourist'] : HOTEL_GUESTS[0],
  };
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
  $('briefHotel').textContent = mode === 'allGuests' ? 'Test hotel · all ten guests' : HOTELS.starlite.name;
  $('briefTitle').textContent = label;
  $('briefGoal').textContent = money(shift.goal);
  $('briefExpert').textContent = money(shift.expert);
  const best = mode === 'starlite' ? hotelSave().best[n] : undefined;
  $('briefBest').textContent = best != null ? `Your best: ${money(best)}${hotelSave().expert[n] ? ' · gold key earned' : ''}` : '';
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
  // Score is cash; the goal unlocks the next shift; expert earns a gold key once.
  let newKey = false;
  if (mode === 'starlite') {
    const r = recordShift(save, HOTEL, shiftNo, s, HOTELS.starlite.shifts);
    save = r.save;
    newKey = r.newKey;
    persist();
  }
  $('resTitle').textContent = expert ? 'Expert shift!' : met ? 'Goal met' : 'Goal missed';
  $('resScore').textContent = money(s.score);
  $('resKey').hidden = !newKey;
  $('resCash').textContent = mode === 'starlite' ? `Cash to spend: ${money(save.cash)}` : '';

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
  $('btnNext').textContent = mode === 'starlite' ? 'Renovate' : 'Next shift';
  setState('results');
}

const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-CA');

// ------------------------------------------------------------ renovation

function renovateView() {
  return {
    cash: save.cash,
    keys: save.keys,
    price: (t) => nextPrice(upgrades(), t.kind, t.id, HOTEL),
    gearPrice: () => {
      const p = ['shoes', 'cart'].map((k) => nextPrice(upgrades(), k, null, HOTEL)).filter((x) => x != null);
      return p.length ? Math.min(...p) : null;
    },
  };
}

function enterRenovate(n = hotelSave().unlocked) {
  mode = 'starlite';
  shift = null;
  shiftNo = Math.min(n, hotelSave().unlocked);
  buildPreview();
  setState('renovate');
}

function buildPreview() {
  preview = createShift({ seed: 'preview', roomsPerFloor: HOTELS.starlite.roomsPerFloor, hotel: HOTEL, upgrades: upgrades() });
  preview.schedule = [];
  preview.owner.x = 230;
}

function refreshRenoBar() {
  const h = hotelSave();
  $('renoShift').textContent = `Shift ${shiftNo}`;
  $('renoPrev').disabled = shiftNo <= 1;
  $('renoNext').disabled = shiftNo >= h.unlocked;
  const best = h.best[shiftNo];
  $('renoBest').textContent = best != null ? `Best ${money(best)}${h.expert[shiftNo] ? ' · key' : ''}` : 'Not played yet';
}

// The shop card for whatever was tapped.
const SHOP_ROWS = {
  star: (id) => [{ kind: 'star', id, label: `Room ${id} stars`, note: 'Each star slows patience drain in this room.' }],
  room: (id) => [{ kind: 'room', id, label: `Open room ${id}`, note: 'More rooms, more guests at once.' }],
  lobby: () => [{ kind: 'lobby', label: 'Lobby', note: 'Slows patience drain in the arrival queue.' }],
  elevator: () => [{ kind: 'elevator', label: 'Elevator', note: 'Faster rides between floors.' }],
  gear: () => [
    { kind: 'shoes', label: 'Shoes', note: 'Maggie walks faster.' },
    { kind: 'cart', label: 'Cart', note: 'One more cart slot per tier (2, 3, then 4).' },
  ],
};
let shopTarget = null;

function openShop(target) {
  shopTarget = target;
  renderShop();
  $('shop').hidden = false;
}

function renderShop() {
  const rows = SHOP_ROWS[shopTarget.kind](shopTarget.id);
  $('shopTitle').textContent = rows.length > 1 ? "Maggie's gear" : rows[0].label;
  $('shopCash').textContent = `Cash ${money(save.cash)}`;
  $('shopRows').innerHTML = '';
  for (const r of rows) {
    const u = upgrades();
    const def = UPGRADES[r.kind];
    const tier = tierOf(u, r.kind, r.id);
    const price = nextPrice(u, r.kind, r.id, HOTEL);
    const row = document.createElement('div');
    row.className = 'shoprow';
    const pips = r.kind === 'room' ? '' : `<span class="pips">${'●'.repeat(tier)}${'○'.repeat(def.tiers - tier)}</span>`;
    row.innerHTML = `<div><b>${rows.length > 1 ? r.label : def.name}</b> ${pips}<div class="small">${r.note}</div></div>`;
    const btn = document.createElement('button');
    btn.className = 'buy';
    btn.textContent = price == null ? 'Maxed' : money(price);
    btn.disabled = price == null || save.cash < price;
    btn.onclick = () => {
      const res = buy(save.cash, u, r.kind, r.id, HOTEL);
      if (!res.ok) return;
      save.cash = res.cash;
      hotelSave().upgrades = res.upgrades;
      persist();
      buildPreview();
      ui.renovate = renovateView();
      renderShop();
    };
    row.appendChild(btn);
    $('shopRows').appendChild(row);
  }
}

// Keep the renovation bar lined up with the drawn screen's bottom bar.
function placeRenoBar() {
  const v = renderer.view;
  const bar = $('renoBar');
  bar.style.left = `${v.ox}px`;
  bar.style.width = `${390 * v.scale}px`;
  bar.style.height = `${100 * v.scale}px`;
  bar.style.top = `${v.oy + 744 * v.scale}px`;
  bar.style.fontSize = `${16 * v.scale}px`;
}

// ------------------------------------------------------------ title

function refreshTitle() {
  const h = hotelSave();
  const fresh = !h.best[1] && save.cash === 0;
  $('btnStart').textContent = fresh ? 'Start shift 1' : `Play shift ${h.unlocked}`;
  $('btnReno').hidden = fresh;
  $('titleProgress').textContent = fresh ? '' : `Cash ${money(save.cash)} · ${save.keys} gold key${save.keys === 1 ? '' : 's'} · shift ${h.unlocked} of ${HOTELS.starlite.shifts} unlocked`;
  $('btnReset').hidden = fresh;
  $('btnReset').textContent = 'Reset progress';
  $('btnReset').dataset.armed = '';
}

// ------------------------------------------------------------ loop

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
  if (state === 'renovate' && preview) renderer.draw(preview, ui, 0);
  else if (shift) renderer.draw(shift, ui, state === 'playing' ? dt : 0);
  else renderer.draw(attract, ui, 0);
  requestAnimationFrame(frame);
}

// A frozen shift drawn behind the title screen.
const attract = startShift({ seed: 'title', roomsPerFloor: HOTELS.starlite.roomsPerFloor, hotel: HOTEL });
for (let i = 0; i < 60 * 9; i++) step(attract, STEP);
attract.events.length = 0;

$('btnStart').onclick = () => begin(hotelSave().unlocked, 'starlite');
$('btnReno').onclick = () => enterRenovate();
$('btnAll').onclick = () => begin(1, 'allGuests');
$('btnReset').onclick = () => {
  const b = $('btnReset');
  if (!b.dataset.armed) {
    b.dataset.armed = '1';
    b.textContent = 'Tap again to erase all progress';
    return;
  }
  save = freshSave();
  persist();
  refreshTitle();
};
$('btnGo').onclick = () => setState('playing');
$('btnBriefBack').onclick = () => (mode === 'starlite' ? enterRenovate(shiftNo) : ((shift = null), setState('title')));
$('btnResume').onclick = () => setState('playing');
$('btnRestart').onclick = () => begin(shiftNo);
$('btnQuit').onclick = () => { shift = null; setState('title'); };
$('btnRetry').onclick = () => begin(shiftNo);
$('btnNext').onclick = () => (mode === 'starlite' ? enterRenovate(shiftNo + 1) : begin(shiftNo + 1));
$('btnMenu').onclick = () => { shift = null; setState('title'); };
$('renoPrev').onclick = () => { shiftNo = Math.max(1, shiftNo - 1); refreshRenoBar(); };
$('renoNext').onclick = () => { shiftNo = Math.min(hotelSave().unlocked, shiftNo + 1); refreshRenoBar(); };
$('renoGo').onclick = () => begin(shiftNo, 'starlite');
$('renoTitle').onclick = () => { preview = null; setState('title'); };
$('shopClose').onclick = () => { $('shop').hidden = true; refreshRenoBar(); };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') setState('paused');
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p') {
    if (state === 'playing') setState('paused');
    else if (state === 'paused') setState('playing');
  }
});

const onResize = () => {
  renderer.resize();
  placeRenoBar();
};
window.addEventListener('resize', onResize);
new ResizeObserver(onResize).observe(canvas);
onResize();
setState('title');
if (demo) begin(1, location.hash === '#demo-all' ? 'allGuests' : 'starlite');
requestAnimationFrame(frame);
if (document.fonts) document.fonts.load('700 20px Fraunces').catch(() => {});
