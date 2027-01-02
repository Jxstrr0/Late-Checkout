// Boots the game: screens, the frame loop, the shift lifecycle, renovation
// between shifts and saved progress.
import { startShift } from './shift.js';
import { createShift, step, hurrying } from './sim.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { createFeel } from './feel.js';
import { botTick } from './bot.js';
import { GUEST_KEYS, HOTELS, HOTEL_KEYS, UPGRADES, CURVES, SPECIALS, EXTRA_STATIONS, SUITE, TRACKS, RULES, HOLIDAY, STARS, HONOURS, KEEPSAKES, ENDLESS_LEVELS, endlessLevel, RIVAL_LINES, chapterOf, chapterKeys, FIXUPS, SHIFT, FEEL } from './config.js';
import { themeColours } from './hotel-art-river.js';
import { nextPrice, tierOf, buy, emptyUpgrades, forSale } from './upgrades.js';
import { loadSave, savedText, unreadSave, asideSave, writeSave, savedElsewhere, recordShift, freshSave, modesUnlocked, recordDaily, dailyHotels, recordEndless, recordHoliday, buySuiteItem, settingsOf, backupCode, readBackupCode, saveFromData, recordStats, dailyStreak, endlessOpen, endlessBoard, endlessBest, rivalTotal } from './save.js';
import { GUEST_BOOK, STAR_PAGE, BO_PAGE, firstHotel, guestFacts, guestScript, honourScript } from './guestbook.js';
import { drawKeepsakeShelf } from './keepsakes.js';
import { guestPreview } from './preview.js';
import { VERSION } from './version.js';
import { keepShift, keptShift, dropShift, unpackShift } from './resume.js';
import { newCloudCode, showCode, cleanCode, cloudSend, cloudLoad, sharedLoad, copyIsAhead, saveFingerprint, sentAsItStands } from './cloud.js';
import { drawSuite, hotelIcon } from './scenes.js';
import { drawCoastRoad } from './coastmap.js';
import { roadTrip, travelling } from './travel.js';
import { STORY, storiesDue, drawPanel, drawTitleArt, drawMaggieBadge } from './story.js';
import { createAudio } from './audio.js';
import { gondolaAt, GONDOLA } from './hotel-art.js';
import { nextStep, tutorialOver, hintFor, STEPS, nextCoach, handStays } from './tutorial.js';
import { campaignPlan, dailyPlan, endlessPlan, holidayPlan, holidaySeason, unlockedStations, requestKinds } from './generator.js';
import { startPwa } from './pwa.js';
import { makeStamp, syncStamp, openStamp, passportSupported } from './passport.js';
import { createShop } from './shop.js';
import { calmSliders } from './slider.js';
import { createStage } from './stage.js';
import { attachKeys } from './keys.js';
import { lookFor, optionOf, emptyStyle, setSupporter } from './style.js';
import { supporter } from './supporter.js';
import { HEROES, HERO_IDS, heroOf, heroText } from './hero.js';
import { TROPHIES, earnTrophies, trophiesEarned } from './trophies.js';
import { drawTrophy } from './trophy-art.js';
import { drawStartArt } from './start-art.js';
import { startAnalytics, track, onItch, playCountsPref, setPlayCounts, createPace } from './analytics.js';

// Open with #demo to watch the bot play (#demo-all for the all-guests hotel).
// #all-modes opens the Daily Shift and endless mode without clearing the Starlite.
const demo = location.hash.startsWith('#demo');
const allModes = location.hash === '#all-modes';
// ?speed=8 runs shifts faster, for testing.
const speed = Math.min(100, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1));

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const renderer = createRenderer(canvas);

const STEP = 1 / 60;
// Longlight Supporter looks (js/supporter.js): set before the save loads, so a
// Supporter's Longlight cardigan survives the save's tidy-up.
setSupporter(supporter.yes());
let save = demo ? freshSave() : loadSave();
if (sentAsItStands(savedText(), save.cloud?.sent)) save.cloud.sent = saveFingerprint(save);
let hotelKey = save.hotels[save.hotel] ? save.hotel : 'starlite'; // the hotel being played
let shift = null;
let preview = null; // the hotel drawn while renovating
let shiftNo = 1;
let mode = 'campaign'; // campaign | daily | endless | holiday | allGuests (a test hotel with every guest type)
// The endless board picked last: a hotel and a level (off | high | peak).
const board = { hotel: 'starlite', level: 'high' };
let plan = null;
let state = 'title'; // title | map | suite | book | story | renovate | brief | countdown | playing | coach | paused | results | settings
let acc = 0;
let last = performance.now();
// The canvas is only painted again when something on it can have changed.
// Behind these screens the hotel stands still under a card, so it is painted
// once and left alone, which saves the phone's battery in menus. Any other
// screen (a shift, the tutorial, renovating) is painted every frame.
const STILL = ['title', 'map', 'endless', 'hero', 'suite', 'book', 'trophies', 'story', 'brief', 'paused', 'results', 'settings'];
let stale = true; // the canvas needs painting
// How smoothly a shift runs (js/analytics.js): counted from the pictures painted
// in frame() below, for the play counts' one word. Opening the game with ?fps=1
// also shows the number in the corner, for a screenshot; without it no box is made.
const pace = createPace();
const PAINT_HZ = 60; // what frame() means to paint a second
let fpsBox = null, fpsPace = null;
if (new URLSearchParams(location.search).get('fps') === '1') {
  fpsBox = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fpsBox', textContent: 'fps' }));
  fpsBox.setAttribute('aria-hidden', 'true');
  fpsPace = createPace();
}
const redraw = () => { stale = true; };

const hotelSave = () => save.hotels[hotelKey];
const upgrades = () => hotelSave().upgrades || emptyUpgrades();
// Save, keep the Longlight Passport stamp in step (js/passport.js), and
// send a copy to the cloud a few seconds later (cloud backup, below).
let cloudReady = false; // set once the cloud backup section below has loaded
const toasts = []; // trophies just earned, waiting to show their note (see Trophies, below)
const persist = () => {
  if (demo) return false;
  awardTrophies();
  const ok = writeSave(save);
  syncStamp(save);
  cloudSoon();
  return ok;
};
if (!demo) syncStamp(save); // a career saved before the Passport gets its stamp now
// A career saved before trophies puts the ones it has already earned on the
// shelf, quietly (no flurry of notes on the first visit).
if (!demo) {
  const tr = earnTrophies(save, null, dailyPlan().day);
  if (tr.earned.length) {
    save = tr.save;
    writeSave(save);
  }
}

// Sound: music and ambience per hotel, synthesised effects; volumes saved.
const audio = createAudio();
// A new player whose phone asks for reduced motion starts with Motion off.
if (!demo && !('motion' in (save.settings || {})) && matchMedia('(prefers-reduced-motion: reduce)').matches) (save.settings ||= {}).motion = false;
const settings = () => settingsOf(save);
const feel = createFeel({ audio, renderer, settings });
// The scenery beside the game on a wide window (js/stage.js).
const stage = createStage($('stage'), renderer);
audio.setEnabled(settings());
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });

// No zoom and no highlight on a phone (the CSS does most of it). iOS ignores
// the viewport's "no zoom" in Safari, so pinches and double-taps are stopped
// here too, and a long press never starts a text selection or the
// copy/look-up menu, except in the backup code boxes, where copying and
// typing a code still has to work.
const canSelect = (t) => {
  const el = t && t.nodeType === 3 ? t.parentElement : t; // a text node's box
  return el instanceof Element && !!el.closest('input, textarea, .codebox span');
};
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('selectstart', (e) => { if (!canSelect(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu', (e) => { if (!canSelect(e.target)) e.preventDefault(); });

// Saving: every change writes at once, and the save is written again when
// the app goes to the background or closes, because iOS can end a home
// screen app at any moment. Ask for storage the browser won't clear to free
// space (granted silently where it is granted at all).
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let storageKept = false;
let storageAsks = 0;
function keepStorage() {
  if (demo || storageKept || storageAsks++ > 2 || !navigator.storage?.persist) return;
  navigator.storage.persisted().then((yes) => (yes ? true : navigator.storage.persist())).then((yes) => { storageKept = !!yes; }).catch(() => {});
}
keepStorage();
// Not in #demo, whose save is a blank one, and not when another tab has
// saved since: an old tab closing must never wipe newer progress.
const saveAway = () => {
  if (demo || savedElsewhere()) return;
  writeSave(save);
  cloudFlush(true);
};
window.addEventListener('pagehide', saveAway);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveAway(); else catchUp(); });
window.addEventListener('pageshow', () => catchUp());
window.addEventListener('storage', () => catchUp());
// Another tab has played on: carry on from its save. A shift under way keeps
// going and is banked on top of it.
function catchUp() {
  if (demo || !savedElsewhere()) return;
  save = loadSave();
  audio.setEnabled(settings());
  applyComfort();
  if (!save.hotels[hotelKey]) { // the other tab started over
    hotelKey = save.hotel;
    shift = null;
    setState('title');
  } else if (state === 'renovate') {
    enterRenovate(shiftNo);
    shop.redraw();
  } else if (['title', 'map', 'endless', 'suite', 'book', 'trophies', 'settings'].includes(state)) setState(state);
}
const BACKUP_NUDGE_DAYS = 14;
// Never backed up: only once there is something to lose, not on a first evening's second shift.
const BACKUP_FIRST_SHIFTS = 5;
const backupDue = () => !isFresh() && (!save.lastBackup ? (save.stats?.shifts || 0) >= BACKUP_FIRST_SHIFTS || Object.keys(save.hotels).length > 1 : Date.now() - save.lastBackup > BACKUP_NUDGE_DAYS * 864e5);
const inShift = () => shift && (['brief', 'countdown', 'playing', 'coach', 'paused', 'closing', 'results'].includes(state) || (state === 'settings' && settingsFrom === 'paused'));
// The hotel on screen, and its music: Gala night at the Grand and the Cup
// Final at the Bellwether have their own.
const sceneFor = () => (inShift() ? shift.plan?.hotel || 'grand' : hotelKey);
const OWN_MUSIC = { galaNight: 'gala', cupFinal: 'rook' };
const musicFor = () => (inShift() && OWN_MUSIC[shift.plan?.special]) || sceneFor();
// What the hotel's extra sounds follow: how full the lobby is (the Larch
// fire), and where the gondola is while the picture moves.
function sceneSound() {
  const hotel = sceneFor();
  let busy = 0;
  if (inShift() && shift.parties) {
    const waiting = shift.parties.filter((p) => p.state === 'lobby' || p.state === 'arriving').length + (shift.waitingOutside?.length || 0);
    busy = waiting / RULES.lobbySlots;
  }
  const moving = hotel === 'larch' && settings().motion && !STILL.includes(state);
  const fireworks = inShift() && shift.plan?.special === 'fireworks';
  const special = inShift() ? shift.plan?.special : null;
  return { hotel, busy, fireworks, special, gondola: moving ? gondolaAt(performance.now() / 1000).x : null, pylons: GONDOLA.pylons };
}

const game = {
  shift: () => shift,
  preview: () => preview,
  playing: () => state === 'playing',
  // Doing what a coach card's hand shows is as good as "Got it": the card
  // goes and the touch counts. Only on the spot the hand starts from, and
  // not in the first moment, so a tap already on its way can't skip a card.
  coachPass: (p) => {
    const at = ui.hint && (ui.hint.from || ui.hint.at);
    if (state !== 'coach' || !at || performance.now() - coachSince < 500 || Math.hypot(p.x - at.x, p.y - at.y) > 45) return false;
    setState('playing');
    return true;
  },
  renovating: () => state === 'renovate',
  pause: () => setState('paused'),
  cue: (name, e) => audio.sfx(name, e), // a tap that counted (js/input.js)
  shop: (target) => shop.show(target),
  sheetOpen: () => shop.open,
  porterForSale: () => forSale('porter', hotelKey),
  // The rose and the cherry: a burst, a chime, and a note the first time.
  egg: (kind, s) => {
    if (kind === 'bo') return patBo(s);
    const eggs = (save.eggs ||= {});
    const first = !eggs[kind];
    eggs[kind] = true;
    if (first) persist();
    renderer.eggPop(s, kind, first);
    audio.sfx(first ? 'tip' : 'pop', {});
  },
};
const ui = attachInput(canvas, renderer, game);

// A pat for Bo Berry, the hotel dog (js/bo.js): he reacts, yips, and the
// guest book counts it. The first pat is saved at once; later ones go out
// with the next save (the end of a shift, or the app closing).
function patBo(s) {
  const b = (save.bo ||= { pats: 0, first: dailyPlan().day });
  const first = !b.pats;
  b.pats = Math.min(1e7, b.pats + 1);
  if (first) persist();
  renderer.eggPop(s, 'bo', first);
  audio.sfx('bo', {});
}

let shownAt = 0; // when the card on screen came up
function show(id) {
  shownAt = performance.now();
  for (const el of document.querySelectorAll('.screen')) {
    // A card that opens starts at its top: the results card is the same
    // element every shift, and kept the last one's scroll (Retry is near
    // the foot), so the next score opened scrolled out of sight.
    if (el.hidden && el.id === id) for (const c of el.querySelectorAll('.card')) c.scrollTop = 0;
    el.hidden = el.id !== id;
  }
  $('renoBar').hidden = state !== 'renovate' || shop.open;
}

function setState(next) {
  if (next !== 'renovate') shop.close();
  if (state === 'coach' && next === 'playing') coachRead();
  state = next;
  redraw();
  document.documentElement.classList.toggle('inshift', ['countdown', 'playing', 'coach', 'paused', 'closing'].includes(next));
  ui.renovate = next === 'renovate' ? renovateView() : null;
  show({ title: 'title', map: 'map', endless: 'endlessPick', suite: 'suiteScreen', book: 'book', trophies: 'trophies', story: 'story', hero: 'heroScreen', coach: 'coach', brief: 'brief', countdown: 'countdown', closing: 'closing', paused: 'pause', results: 'results', settings: 'settings' }[next] || null);
  if (next === 'paused') {
    ui.letGo();
    refreshPause();
  }
  if (next === 'paused' || next === 'coach') holdShift();
  if (next === 'coach') coachSince = performance.now();
  if (next === 'settings') refreshSettings();
  if (next === 'title') refreshTitle();
  if (next === 'map') refreshMap();
  if (next === 'endless') refreshEndless();
  if (next === 'suite') refreshSuite();
  if (next === 'book') refreshBook();
  if (next === 'trophies') refreshTrophies();
  showToast();
  if (next === 'renovate') refreshRenoBar();
}

// ------------------------------------------------------------ shifts

// Campaign shifts come from the generator: the hotel, the shift number and a
// curve picked by the seed. The test hotel has three floors and every guest type.
const curveLine = (k) => { const c = CURVES[k || 'steady']; return c.line || `${c.name} arrivals`; };
const todaysDaily = () => dailyPlan(new Date(), dailyHotels(save, dailyPlan().day));
function shiftPlan(n) {
  if (mode === 'daily') return todaysDaily();
  if (mode === 'holiday') return holidayPlan();
  if (mode === 'endless') return endlessPlan(board.hotel, save.hotels[board.hotel]?.upgrades, undefined, board.level);
  if (mode === 'allGuests') return { mode: 'test', seed: `all-guests-${n}`, roomsPerFloor: [2, 2, 2], large: ['101', '201', '301'], mix: GUEST_KEYS, stations: EXTRA_STATIONS, pace: 1.5 };
  const plan = campaignPlan(hotelKey, n, upgrades());
  if (settings().hard) plan.hard = true; // Hard mode (Settings): the goal and the guests change with it
  return plan;
}

const LABELS = { daily: 'Daily Shift', endless: 'Endless', holiday: 'Holiday Shift', allGuests: 'All guests' };
const WALKOUT_NTH = { 2: 'second', 3: 'third', 5: 'fifth' };
// Where a shift's Back, Leave and Map buttons go: the title for the test
// hotel, the endless picker for endless, otherwise the map.
const homeState = () => (mode === 'allGuests' ? 'title' : mode === 'endless' ? 'endless' : 'map');
const clockText = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const dayText = (day) => new Date(`${day}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });

// A shift under way is written to this phone every few seconds and whenever it
// pauses (js/resume.js), so the start screen can offer it back after the phone
// closes the game. Finishing or leaving a shift lets it go; another shift
// writes over it once it is under way, so looking at a brief card loses nothing.
const HOLD_EVERY = 5; // seconds
let holdLeft = HOLD_EVERY;
function holdShift() {
  holdLeft = HOLD_EVERY;
  if (demo || mode === 'allGuests' || !shift || shift.phase !== 'running' || shift.t < 1) return;
  keepShift(shift, { mode, hotel: plan.hotel || hotelKey, shiftNo });
}
// The kept shift, if this save can still play it.
function heldShift() {
  const k = demo ? null : keptShift();
  if (!k || typeof k.hotel !== 'string' || !Object.hasOwn(save.hotels, k.hotel) || !Number.isInteger(k.shiftNo) || !Number.isFinite(k.left)) return null;
  if (k.mode !== 'campaign' && !(typeof k.mode === 'string' && Object.hasOwn(LABELS, k.mode))) return null;
  return k.mode === 'campaign' && k.shiftNo > save.hotels[k.hotel].unlocked ? null : k;
}
const modeLabel = (m, n) => (m === 'campaign' ? `Shift ${n}` : m === 'allGuests' ? `All guests ${n}` : LABELS[m]);
function resumeShift(k) {
  let s;
  try { s = unpackShift(k.text); } catch {
    dropShift(); // unreadable: carry on as if there were none
    return setState('title');
  }
  mode = k.mode;
  shiftNo = k.shiftNo;
  plan = s.plan;
  if (mode === 'campaign') hotelKey = k.hotel;
  if (mode === 'endless') Object.assign(board, { hotel: plan.hotel, level: plan.level });
  shift = s;
  readyShift();
  countIn();
}
// What every shift needs before it is drawn, new or picked up again.
function readyShift() {
  coachStep = null; // a hand left up last shift doesn't follow her into this one
  renderer.setLook(lookFn); // the Holiday Shift dresses the hotel for the season
  ui.reset();
  feel.reset(shift);
  pace.newLap();
  acc = 0;
  $('shiftLabel').textContent = modeLabel(mode, shiftNo);
}

// quick: straight into the shift with a short count-in, no brief card
// (Retry and Restart, when the goal is already known, and a new player's
// very first shift, where the coach cards explain it).
function begin(n, m = mode, quick = false) {
  mode = m;
  shiftNo = n;
  plan = shiftPlan(n);
  shift = startShift(plan);
  readyShift();
  const label = modeLabel(mode, n);
  // Each shift shows its goal and expert score before it starts.
  const hotelName = HOTELS[plan.hotel || hotelKey].name;
  $('briefHotel').textContent = { allGuests: 'Test hotel · every guest and station', daily: `${hotelName} · ${dayText(plan.day || '')}`, holiday: `${HOTELS[HOLIDAY.hotel].name} · Christmas Eve` }[mode] || hotelName;
  $('briefTitle').textContent = mode === 'endless' ? `Endless · ${endlessLevel(plan.level).name}` : label;
  const sp = SPECIALS[plan.special];
  $('briefSpecial').hidden = !sp;
  const H = HONOURS[plan.honour];
  if (sp) $('briefSpecial').innerHTML = H ? `<b>Special shift: ${sp.name}</b>${H.name}, ${heroText(H.who, heroOf(save))}, checks in partway through. Four hearts or more at checkout earns a keepsake.` : `<b>Special shift: ${sp.name}</b>${sp.note}.`;
  // Delphine Rook's shifts (Chapter 2): her line, and what's at stake.
  const line = plan.rival && RIVAL_LINES[plan.hotel]?.[n];
  if (plan.rival && mode === 'campaign') {
    $('briefSpecial').hidden = false;
    const say = line ? ` \u201c${heroText(line, heroOf(save))}\u201d` : '';
    $('briefSpecial').innerHTML = plan.special === 'cupFinal'
      ? `<b>Special shift: ${sp.name}</b>${sp.note}. Her line is the goal.${say}`
      : `<b>Rival shift: Delphine Rook</b>Finish ahead of her score for a ribbon. Her coach takes guests left at one heart.${say}`;
  }
  $('briefNote').textContent = mode === 'endless'
    ? `Guests keep coming, a little faster every minute. The shift ends at the ${WALKOUT_NTH[endlessLevel(plan.level).walkouts]} walkout.`
    : `${plan.hard ? 'Hard mode · ' : ''}${curveLine(plan.curve)} · ${clockText(shift.clock)} on the clock`;
  showCheckingIn();
  showFixPick();
  $('briefLines').hidden = mode === 'endless';
  if (mode !== 'endless') {
    $('briefGoal').textContent = money(shift.goal);
    $('briefExpert').textContent = money(shift.expert);
  }
  $('briefExpert').previousElementSibling.innerHTML = mode === 'campaign' ? 'Expert <span class="small">(earns a gold key)</span>' : 'Expert';
  $('briefBest').textContent = bestLine();
  $('btnBriefBack').textContent = mode === 'campaign' || mode === 'endless' ? 'Back' : mode === 'allGuests' ? 'Title' : 'Map';
  if (demo) setState('playing');
  else if (quick) countIn();
  else setState('brief');
}

// A Chapter 2 inn's first night: which of its two looks the fix-up restores
// it in (config.js FIXUPS, drawn by js/hotel-art-river.js). Shown until one
// is picked; Open the doors keeps the one highlighted.
let fixChoice = null;
function showFixPick() {
  const key = plan.hotel || hotelKey;
  const opts = mode === 'campaign' && chapterOf(key) === 2 && !save.fixup?.[key] ? FIXUPS[key] : null;
  $('briefFix').hidden = !opts;
  fixChoice = opts ? opts[0].id : null;
  if (!opts) return;
  const row = $('briefFixOpts');
  row.innerHTML = '';
  for (const t of opts) {
    const c = themeColours(t.id) || { roof: '#c96f5a', wall: '#efdfc2' };
    const b = document.createElement('button');
    b.className = 'fixopt';
    b.type = 'button';
    b.setAttribute('aria-pressed', String(t.id === fixChoice));
    const sw = document.createElement('span');
    sw.className = 'sw';
    sw.style.background = `linear-gradient(135deg, ${c.roof} 0 50%, ${c.wall} 50% 100%)`;
    sw.setAttribute('aria-hidden', 'true');
    b.append(sw, t.name);
    b.onclick = () => {
      fixChoice = t.id;
      for (const x of row.children) x.setAttribute('aria-pressed', String(x === b));
    };
    row.appendChild(b);
  }
}
function keepFixChoice() {
  const key = plan?.hotel || hotelKey;
  if (!fixChoice || save.fixup?.[key]) return;
  save.fixup = { ...save.fixup, [key]: fixChoice };
  fixChoice = null;
  persist();
  renderer.setLook(lookFn);
}

// The brief card's "Checking in" row: one head per guest type in the shift,
// most common first, with a count (js/preview.js). A guest she hasn't
// checked out yet wears a "New" tag. A tap opens a small sheet with the
// guest's name, script and quirk.
let briefPick = null;
function showCheckingIn() {
  const list = guestPreview(shift);
  const row = $('briefHeads');
  row.innerHTML = '';
  briefPick = null;
  $('briefGuest').hidden = true;
  $('briefGuests').hidden = !list.length;
  const j = save.journal || {};
  for (const g of list) {
    if (g.honour) {
      // The guest of honour comes first, in a gold rosette.
      const H = HONOURS[g.honour];
      const b = document.createElement('button');
      b.className = 'head honour';
      b.dataset.type = `honour:${g.honour}`;
      b.setAttribute('aria-label', `${H.name}, guest of honour`);
      b.setAttribute('aria-expanded', 'false');
      const c = document.createElement('canvas');
      c.width = 88;
      c.height = 88;
      renderer.portrait(c, `honour:${g.honour}`, 'plum', false);
      b.appendChild(c);
      b.insertAdjacentHTML('beforeend', '<span class="rosette" aria-hidden="true"></span>');
      if (g.big) b.insertAdjacentHTML('beforeend', `<span class="big" aria-hidden="true">${RULES.bigParty}+</span>`);
      b.onclick = () => pickBriefGuest(`honour:${g.honour}`);
      row.appendChild(b);
      continue;
    }
    const page = GUEST_BOOK.find((x) => x.type === g.type);
    if (!page) continue;
    const fresh = !j[g.type]?.served;
    const b = document.createElement('button');
    b.className = 'head';
    b.dataset.type = g.type;
    b.setAttribute('aria-label', `${page.name}${g.count != null ? `, ${g.count}` : ''}${fresh ? ', new' : ''}${g.big ? ', needs a large room' : ''}`);
    b.setAttribute('aria-expanded', 'false');
    const c = document.createElement('canvas');
    c.width = 88;
    c.height = 88;
    renderer.portrait(c, g.type, page.colour, false);
    b.appendChild(c);
    if (g.count != null) b.insertAdjacentHTML('beforeend', `<span class="count" aria-hidden="true">${g.count}</span>`);
    if (fresh) b.insertAdjacentHTML('beforeend', '<span class="new" aria-hidden="true">New</span>');
    if (g.big) b.insertAdjacentHTML('beforeend', `<span class="big" aria-hidden="true">${RULES.bigParty}+</span>`);
    b.onclick = () => pickBriefGuest(g.type);
    row.appendChild(b);
  }
}
function pickBriefGuest(type) {
  briefPick = briefPick === type ? null : type;
  for (const b of $('briefHeads').children) {
    const on = b.dataset.type === briefPick;
    b.classList.toggle('on', on);
    b.setAttribute('aria-expanded', String(on));
  }
  const el = $('briefGuest');
  el.hidden = !briefPick;
  if (!briefPick) return;
  if (briefPick.startsWith('honour:')) {
    const key = briefPick.slice(7);
    const H = HONOURS[key];
    const rule = H.size[0] >= RULES.bigParty ? ' A party of three, so a large room.' : H.lightSleeper ? ' A light sleeper, so a quiet room.' : H.topFloor ? (H.criticMul > 1 ? ' Top floor only, and their review counts double.' : ' Top floor only.') : H.high ? ' A room on the high half only, for the view.' : H.low ? ' A room in the crypt only.' : '';
    el.innerHTML = `<h3>${H.name}</h3>${scriptRow(briefPick)}<p class="small">Guest of honour: ${heroText(H.who, heroOf(save))}. Tips double.${rule} Four hearts or more earns ${KEEPSAKES[H.keepsake].name.toLowerCase()}.</p>`;
    fillIcons(el);
    return;
  }
  const page = GUEST_BOOK.find((x) => x.type === briefPick);
  el.innerHTML = `<h3>${page.name}</h3>${scriptRow(briefPick, requestKinds(plan.stations))}<p class="small">${page.quirk}</p>`;
  fillIcons(el);
}

// A three-beat count-in before the shift runs again: after Resume (so an
// auto-pause never drops her straight back into a rush) and on a quick retry.
const COUNT_BEATS = 3;
const COUNT_BEAT = 0.6; // seconds per number
let countLeft = 0;
function countIn() {
  countLeft = COUNT_BEATS * COUNT_BEAT;
  setState('countdown');
  showCount();
}
function showCount() {
  const n = Math.max(1, Math.ceil(countLeft / COUNT_BEAT));
  const el = $('countNum');
  if (el.textContent !== String(n)) {
    el.textContent = n;
    // Restart the little pop on each number (skipped with Motion off).
    el.classList.remove('beat');
    void el.offsetWidth;
    if (settings().motion) el.classList.add('beat');
  }
}
function tickCount(dt) {
  countLeft -= dt;
  if (countLeft <= 0) setState('playing');
  else showCount();
}
$('countdown').onclick = () => setState('playing'); // a tap skips the count

function bestLine() {
  if (mode === 'campaign') {
    const best = hotelSave().best[shiftNo];
    return best != null ? `Your best: ${money(best)}${hotelSave().expert[shiftNo] ? ' · gold key earned' : ''}` : '';
  }
  if (mode === 'daily') {
    const best = save.daily[plan.day];
    return best != null ? `Today's best: ${money(best)}` : 'A different hotel every day.';
  }
  if (mode === 'holiday') {
    const h = save.holiday;
    if (h?.best != null) return `Your best: ${money(h.best)}${h.gift ? ' · gift given' : ''}`;
    return `Meet the goal for a little gift for ${heroOf(save).name}.`;
  }
  if (mode === 'endless') {
    const e = endlessBoard(save, plan.hotel, plan.level);
    return e ? `Your best: ${money(e.best)} · longest ${clockText(e.time)}` : '';
  }
  return '';
}

// The line under the score: a best just beaten, and how close the next mark
// was. Expert is only named when it was within reach.
const NEARLY = 0.8; // of the expert line
function nearLine(s, was) {
  const bits = [];
  if (was != null && s.score > was) bits.push(`<span class="best">New best, up ${money(s.score - was)}</span>`);
  if (s.goal != null && s.score < s.goal) bits.push(`<span>${money(s.goal - s.score)} short of the goal</span>`);
  else if (s.expert != null && s.score < s.expert && s.score >= s.expert * NEARLY) bits.push(`<span>${money(s.expert - s.score)} short of Expert</span>`);
  return bits.join('');
}

let nextNo = 1; // the shift the results card's Renovate opens on
// Results: the total split into the doc's five parts, set against goal and expert.
const PARTS = [
  ['service', 'Service', '#7fa287'],
  ['colour', 'Colour matching', '#8d6a9f'],
  ['fast', 'Fast service', '#4f86a0'],
  ['tips', 'Tips', '#d6a441'],
];

function results() {
  ui.hint = null;
  if (!demo) dropShift();
  const s = shift;
  const b = s.breakdown;
  const met0 = s.goal != null && s.score >= s.goal;
  const was = mode === 'campaign' ? hotelSave().best[shiftNo] : mode === 'daily' ? save.daily[plan.day] : null; // the best before this one
  let met = met0;
  let rivalResult = null;
  const expert = s.expert != null && s.score >= s.expert;
  // Score is cash; the goal unlocks the next shift; expert earns a gold key once.
  let newKey = false;
  let gift = false; // the Holiday Shift's present, given once
  let note = '';
  let title = expert ? 'Expert shift!' : met ? 'Goal met' : 'Goal missed';
  if (mode === 'campaign') {
    const r = recordShift(save, hotelKey, shiftNo, s, HOTELS[hotelKey].shifts);
    save = r.save;
    newKey = r.newKey;
    rivalResult = s.rival ? { beat: r.beat, newRibbon: r.newRibbon, cup: s.rival.cup, score: rivalTotal(s.rival) } : null;
    // The Cup Final: the goal alone doesn't win it.
    if (s.rival?.cup && !r.met) {
      met = false;
      title = met0 ? 'Rook took the Cup' : 'Goal missed';
    }
    if (s.rival?.cup && r.met) title = 'Cup winner!';
    note = `Cash to spend: ${money(save.cash)}`;
    if (r.newHotel) {
      note += ` · ${HOTELS[r.newHotel].name} is open on the map.`;
      mapReveal = r.newHotel; // its road paves itself next time the map opens
    }
    if (r.newHotel && hotelKey === 'starlite') note += ' So are the Daily Shift and endless mode.';
  } else if (mode === 'daily') {
    const r = recordDaily(save, plan.day, s.score, plan.hotel);
    save = r.save;
    note = r.newBest ? `Today's best: ${money(r.best)}` : `Today's best is still ${money(r.best)}`;
  } else if (mode === 'holiday') {
    const r = recordHoliday(save, s.score, met, HOLIDAY.gifts);
    save = r.save;
    gift = r.gift;
    if (met) title = 'Merry Christmas!';
    note = r.newBest ? `Your best: ${money(r.best)}` : `Your best is still ${money(r.best)}`;
  } else if (mode === 'endless') {
    const prev = endlessBoard(save, plan.hotel, plan.level);
    const r = recordEndless(save, plan.hotel, plan.level, s.score, Math.round(s.t));
    save = r.save;
    title = r.newBest && prev ? 'New best!' : r.newTime ? 'Longest yet!' : 'Shift over';
    note = r.newBest ? `Lasted ${clockText(s.t)}` : `Lasted ${clockText(s.t)} · best ${money(r.best)}`;
  }
  // Play counts (js/analytics.js): plain facts about the shift, nothing typed.
  // fps is one word for how smoothly this shift ran, left out after a very short one.
  track('shift_finished', { mode, hotel: plan.hotel || hotelKey, shift: mode === 'campaign' ? shiftNo : 0, met: !!met, expert: !!expert, fps: pace.word(true) });
  let trophies = [];
  if (mode !== 'allGuests') {
    save = recordStats(save, s, dailyPlan().day);
    // Trophies for this shift (and any lifetime ones it tipped over) show on
    // the results card rather than as a note.
    const tr = earnTrophies(save, s, dailyPlan().day);
    save = tr.save;
    trophies = tr.earned;
    persist();
    updateBadge();
  }
  $('resTitle').textContent = title;
  $('resKicker').textContent = mode === 'campaign' ? `${HOTELS[hotelKey].name} · Shift\u00a0${shiftNo}` : mode === 'allGuests' ? 'Test hotel' : mode === 'endless' ? `${HOTELS[plan.hotel].name} · ${endlessLevel(plan.level).name}` : mode === 'daily' ? `${HOTELS[plan.hotel].name} · ${LABELS.daily}` : LABELS[mode];
  drawMaggieBadge($('resMaggie'), expert ? 'wow' : met || (mode === 'endless' && title !== 'Shift over') ? 'happy' : mode === 'daily' || mode === 'endless' ? 'calm' : 'tired', maggieTint());
  $('resKey').hidden = true;
  $('resCash').textContent = note;

  // Meter: positive parts stacked, shrunk by what lost guests cost, with goal and expert lines.
  const gross = PARTS.reduce((t, [k]) => t + Math.max(0, b[k]), 0);
  const endless = mode === 'endless';
  const line = endless ? endlessBoard(save, plan.hotel, plan.level)?.best ?? 0 : s.expert;
  const max = Math.max(line * 1.12, gross, 1);
  const keep = gross > 0 ? Math.max(0, s.score) / gross : 0;
  const segs = PARTS.map(([k, , c]) => `<div class="seg" style="width:${((Math.max(0, b[k]) * keep) / max) * 100}%;background:${c}"></div>`).join('');
  const mark = (v, label, c) => `<div class="mark" style="left:${(v / max) * 100}%;background:${c}"><span>${label}</span></div>`;
  $('resMeter').innerHTML = segs + (endless ? (line > 0 ? mark(line, 'Best', '#9a6a00') : '') : mark(s.goal, 'Goal', '#17323b') + mark(s.expert, 'Expert', '#9a6a00'));

  // Only the parts that moved the score; the goal and expert lines are the medals.
  const rows = PARTS.map(([k, label, c]) => [label, b[k], c]).concat([['Lost guests', b.lost, '#d9645a']]);
  if (b.critic) rows.push(['Critic review', b.critic, '#17323b']);
  $('resRows').innerHTML = rows.filter(([, v]) => v).map(([k, v, c]) => `<tr><td><span class="dot sq" style="display:inline-block;background:${c};margin-right:8px"></span>${k}</td><td>${money(v)}</td></tr>`).join('');
  $('resMedals').hidden = endless || s.goal == null;
  $('medGoalV').textContent = money(s.goal ?? 0);
  $('medExpertV').textContent = money(s.expert ?? 0);
  const chain = s.stats.bestChain > 1 ? ` · best chain x${s.stats.bestChain}` : '';
  const star = s.stats.stars ? ` · ★ a star guest stayed` : '';
  $('resGuests').textContent = `${s.stats.served} of ${s.stats.arrivals} guests checked out · ${s.stats.walkouts} walked out${chain}${star}`;
  $('resNear').innerHTML = nearLine(s, was);
  // A missed goal says what the walkouts did to it.
  const lost = s.stats.walkouts;
  $('resWhy').hidden = endless || s.goal == null || met0 || !lost;
  if (!$('resWhy').hidden) {
    const who = `${lost} guest${lost > 1 ? 's' : ''} walked out and took ${money(-b.lost)}`;
    $('resWhy').textContent = s.score - b.lost >= s.goal ? `You earned enough for the goal, but ${who} back.` : `${who} with them.`;
  }
  // A guest of honour's line: their hearts, and the keepsake.
  const hon = s.stats.honour;
  $('resHonour').hidden = !hon && !rivalResult;
  if (rivalResult) {
    const R = rivalResult;
    $('resHonour').textContent = R.beat
      ? `You beat Delphine Rook\u2019s ${money(R.score)}${R.cup ? ' · the Innkeepers\u2019 Cup is yours' : R.newRibbon ? ' · rival ribbon earned' : ' · ribbon already won'}`
      : `Delphine Rook finished on ${money(R.score)}${R.cup ? ' · beat her to win the Cup' : ' · beat her for a ribbon'}`;
  }
  if (hon) {
    const H = HONOURS[hon.hotel];
    const had = save.keepsakes?.[H.keepsake];
    $('resHonour').textContent = hon.keepsake
      ? `${H.name} left with ${hon.hearts} ♥ · keepsake earned: ${KEEPSAKES[H.keepsake].name.toLowerCase()}`
      : `${H.name} left with ${hon.hearts} ♥ · ${had ? 'their keepsake is already in the suite' : 'four hearts or more earns their keepsake'}`;
  }
  // On a hotel shift the shop is always one tap away: a miss banks its cash
  // too, and an upgrade is often what the next try needs.
  const canShop = mode === 'campaign';
  $('btnNext').hidden = !canShop && (!met || mode !== 'allGuests');
  $('btnShare').hidden = mode !== 'daily';
  $('btnRetry').textContent = endless ? 'Play again' : 'Retry';
  $('btnMenu').textContent = endless ? 'Endless' : 'Map';
  // A missed goal makes Retry the big button; otherwise the way on leads. The
  // other one goes beside Map.
  const way = mode === 'daily' ? $('btnShare') : $('btnNext');
  const two = !way.hidden;
  const [lead, other] = two && met ? [way, $('btnRetry')] : [$('btnRetry'), way];
  $('resRow').prepend($('btnNext'), $('btnShare'), $('btnRetry')); // all back in the row, then the big one out of it
  if (two) $('resLead').append(lead);
  lead.className = '';
  other.className = 'alt';
  nextNo = met ? shiftNo + 1 : shiftNo;
  // A win names the shift that comes next; the shop is on the way to it.
  $('btnNext').textContent = !canShop ? 'Next shift' : met && nextNo <= HOTELS[hotelKey].shifts ? `Renovate for shift ${nextNo}` : 'Renovate';
  // Three Experts in a row: offer Hard mode, once.
  const offer = mode === 'campaign' && !s.hard && !settings().hard && save.expertRun >= SHIFT.hardOffer && !save.seen?.['coach-hard-offer'];
  $('resHard').hidden = !offer;
  if (offer) {
    (save.seen ||= {})['coach-hard-offer'] = true;
    persist();
    $('btnHard').disabled = false;
    $('btnHard').textContent = 'Turn on';
  }
  // Everything is saved by now. The hotel stays up for a beat, so the last
  // guest is seen off and a tap meant for the shift can't land on a button.
  endLeft = demo ? 0 : FEEL.endHold;
  afterEnd = () => showResults(s, { met, expert, gift, newKey, trophies });
  setState('closing');
}
let endLeft = 0;
let afterEnd = null;
function showResults(s, { met, expert, gift, newKey, trophies }) {
  setState('results');
  // The prize card: a gold key, or the holiday gift.
  const prize = $('resKey');
  prize.querySelector('b').textContent = gift ? `A gift for ${heroOf(save).name}` : 'Gold key earned';
  prize.querySelector('span').textContent = gift ? 'A Santa hat and a holiday jumper, in the shop' : 'Spend it in the suite or the shop';
  showResultTrophies(trophies);
  playResults(s, { met, expert, newKey: newKey || gift, party: gift });
}

// The results card plays out: the score counts up and the meter fills, the
// goal and expert medals light as the count passes them, then a new gold
// key drops in with a little confetti.
let resAnim = 0;
function playResults(s, { met, expert, newKey, party }) {
  const token = ++resAnim;
  const meter = $('resMeter');
  const medals = [[$('medGoal'), s.goal, met], [$('medExpert'), s.expert, expert]];
  for (const [m] of medals) m.classList.remove('on');
  $('resNear').classList.remove('on');
  const finish = () => {
    $('resNear').classList.add('on');
    $('resScore').textContent = money(s.score);
    meter.style.clipPath = '';
    for (const [m, , on] of medals) m.classList.toggle('on', on);
    if (newKey) showKey();
  };
  if (!settings().motion) return finish();
  const dur = Math.min(1600, 500 + Math.abs(s.score) / 3);
  const t0 = performance.now();
  const lit = new Set();
  const tick = (now) => {
    if (token !== resAnim || state !== 'results') return;
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - (1 - k) ** 3;
    const v = Math.round(s.score * e);
    $('resScore').textContent = money(v);
    meter.style.clipPath = `inset(-12px ${(1 - e) * 100}% -40px 0)`;
    medals.forEach(([m, line, on], i) => {
      if (on && !lit.has(i) && v >= line) {
        lit.add(i);
        m.classList.add('on');
        audio.sfx(i ? 'match' : 'room', {});
      }
    });
    if (k < 1) requestAnimationFrame(tick);
    else {
      finish();
      if (expert || party) confetti();
    }
  };
  $('resScore').textContent = money(0);
  meter.style.clipPath = 'inset(-12px 100% -40px 0)';
  requestAnimationFrame(tick);
}
function showKey() {
  const k = $('resKey');
  k.hidden = false;
  k.classList.remove('pop');
  void k.offsetWidth;
  if (settings().motion) k.classList.add('pop');
  audio.sfx('tip', {});
}
function confetti() {
  // A clipped layer over the card, outside it, so the falling pieces never
  // add to the card's scroll height (the card scrolls on short phones).
  const r = $('resCard').getBoundingClientRect();
  const card = document.createElement('div');
  card.className = 'confettibox';
  Object.assign(card.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  $('results').appendChild(card);
  setTimeout(() => card.remove(), 2700);
  const colours = ['#d6a441', '#c96f5a', '#7fa287', '#7890ad', '#8d6a9f', '#f6efe0'];
  for (let i = 0; i < 28; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = `${4 + Math.random() * 92}%`;
    c.style.background = colours[i % colours.length];
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    c.style.animationDuration = `${1.4 + Math.random() * 0.9}s`;
    card.appendChild(c);
    setTimeout(() => c.remove(), 2600);
  }
}

const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-CA');

// ------------------------------------------------------------ renovation

function renovateView() {
  return {
    cash: save.cash,
    keys: save.keys,
    get sheet() { return shop.target(); }, // what the open shop sheet is for
    // The "+" badge on a tapped thing: 'afford' (an upgrade there is
    // affordable), 'more' (more to buy, or styles only) or 'done'.
    badge: (t) => {
      if (t.kind === 'outside') return 'more';
      const kinds = t.kind === 'gear' ? ['shoes', 'cart'] : [t.kind];
      const prices = kinds.map((k) => nextPrice(upgrades(), k, t.id, hotelKey)).filter((x) => x != null);
      if (!prices.length) return 'done';
      return prices.some((p) => p <= save.cash) ? 'afford' : 'more';
    },
  };
}

function enterRenovate(n = hotelSave().unlocked) {
  mode = 'campaign';
  shift = null;
  shiftNo = Math.min(n, hotelSave().unlocked);
  buildPreview();
  setState('renovate');
}

function buildPreview() {
  const stations = unlockedStations(hotelKey, hotelSave().unlocked);
  preview = createShift({ seed: 'preview', roomsPerFloor: HOTELS[hotelKey].roomsPerFloor, hotel: hotelKey, upgrades: upgrades(), stations, porter: HOTELS[hotelKey].porter });
  preview.schedule = [];
  preview.owner.x = 104; // in the open part of the lobby, where her outfit shows
  redraw();
}

function refreshRenoBar() {
  const h = hotelSave();
  $('renoShift').textContent = `Shift ${shiftNo}`;
  $('renoPrev').disabled = shiftNo <= 1;
  $('renoNext').disabled = shiftNo >= h.unlocked;
  const best = h.best[shiftNo];
  $('renoBest').textContent = best != null ? `Best ${money(best)}${h.expert[shiftNo] ? ' · key' : ''}` : 'Not played yet';
}

// The shop sheet (js/shop.js): upgrades and styles, with the hotel zoomed
// onto what is being shopped for. Every purchase saves at once.
// Every screen draws the hotel in its picked styles (a trial pick on top
// while the sheet is open).
const lookFn = (k) => (mode === 'holiday' && shift ? holidayLook(lookFor(save, k)) : lookFor(save, k, k === hotelKey ? shop.trial : null));
// Christmas Eve dresses the Starlite for the season (only where she hasn't
// already picked something), and Maggie wears her gift.
function holidayLook(l) {
  const or = (g, id) => (l[g]?.id === STYLE_DEFAULTS[g] ? optionOf(g, id) : l[g]);
  return { ...l, season: optionOf('season', 'winter'), lights: or('lights', 'merry'), doorDecor: or('doorDecor', 'wreath'), lobbyPiece: optionOf('lobbyPiece', 'tree'), hat: or('hat', 'santa'), top: or('top', 'holiday') };
}
const STYLE_DEFAULTS = { lights: 'none', doorDecor: 'none', hat: 'none', top: 'mustard' };
// The innkeeper's picked look, for the pictures on the title and results
// (js/story.js maggie()). `hero` says who it is.
const tintOf = (l, hero) => ({ hero, top: l.top?.body, tee: l.top?.tee, hair: l.hair?.colour, hairdo: l.hairdo?.id, beard: l.beard?.id, glasses: l.glasses?.id, skin: l.skin });
const maggieTint = () => tintOf(lookFor(save, hotelKey), heroOf(save).id);
// An innkeeper's starting look (no shop picks), for the comic panels and the picker.
const heroTint = (id) => tintOf(lookFor({ hero: id, hotels: {}, style: emptyStyle() }, 'starlite'), id);
const shop = createShop({
  renderer,
  lookFn,
  audio,
  save: () => save,
  hotelKey: () => hotelKey,
  preview: () => preview,
  upgrades,
  setCash: (v) => { save.cash = v; },
  setUpgrades: (u) => { hotelSave().upgrades = u; },
  replaceSave: (next) => { save = next; },
  changed: () => {
    persist();
    buildPreview();
    ui.renovate = renovateView();
    renderer.setLook(lookFn);
  },
  onOpen: (open) => {
    $('renoBar').hidden = open || state !== 'renovate';
    if (!open) refreshRenoBar();
  },
});
renderer.setLook(lookFn);

// Keep the renovation bar lined up with the drawn screen's bottom bar.
function placeRenoBar() {
  const v = renderer.baseView;
  const bar = $('renoBar');
  bar.style.left = `${v.ox}px`;
  bar.style.width = `${390 * v.scale}px`;
  bar.style.height = `${100 * v.scale}px`;
  bar.style.top = `${v.oy + 744 * v.scale}px`;
  bar.style.fontSize = `${16 * v.scale}px`;
}

// ------------------------------------------------------------ title

const isFresh = () => !save.hotels.starlite.best[1] && save.cash === 0;

function refreshTitle() {
  const h = hotelSave();
  drawStart();
  const fresh = isFresh();
  const name = HOTELS[hotelKey].name;
  $('startLabel').textContent = fresh ? 'Start shift 1' : 'Continue';
  $('startSub').textContent = fresh ? 'A run-down motel, bought on a whim' : `Shift ${h.unlocked} of ${HOTELS[hotelKey].shifts} · ${name}`; // the shift first: a long hotel name trails off, and its sign is in the picture
  const held = heldShift();
  if (held) {
    const time = held.mode === 'endless' ? `${clockText(held.left)} in` : `${clockText(Math.max(0, held.left))} left`;
    $('startLabel').textContent = 'Continue your shift';
    $('startSub').textContent = `${modeLabel(held.mode, held.shiftNo)} · ${time} · ${HOTELS[held.hotel].name}`;
  }
  // Read aloud by screen readers: who is out front, and where.
  $('titleArt').setAttribute('aria-label', `${heroOf(save).name} waving a room key outside the ${name} at dusk, with Bo Berry, the hotel dog`);
  $('btnStart').setAttribute('aria-label', held ? `Continue your shift: ${$('startSub').textContent}` : fresh ? 'Start shift 1' : `Continue at the ${name}, shift ${h.unlocked}`);
  // Cash, gold keys and trophies as little chips over the ground.
  const stats = $('titleProgress');
  stats.innerHTML = '';
  if (!fresh) {
    for (const t of [money(save.cash), `🔑 ${save.keys}`, `★ ${trophiesEarned(save)} of ${TROPHIES.length}`]) {
      const c = document.createElement('span');
      c.textContent = t;
      stats.appendChild(c);
    }
    stats.setAttribute('aria-label', `Cash ${money(save.cash)}, ${keysText(save.keys)}, ${trophiesEarned(save)} trophies`);
  }
  // The shortcut row: hidden on a brand-new game (the story comes first);
  // the Daily button shows once the Daily Shift opens and glows while
  // today's is waiting.
  $('startRow').hidden = fresh;
  $('titleDaily').hidden = !(allModes || modesUnlocked(save));
  $('titleDaily').classList.toggle('waiting', dailyWaiting());
  $('titleDaily').setAttribute('aria-label', dailyWaiting() ? 'Daily Shift, today’s is waiting' : 'Daily Shift');
  $('titleHoliday').hidden = !holidayOpen();
  // The Saves button's dot: how safe the save is (the same count as the
  // Saves card's badge). Nothing to keep safe yet on a brand-new game.
  const places = savePlaces();
  const dot = $('titleSavesDot');
  dot.hidden = fresh;
  dot.className = `sdot${places > 1 ? '' : ' warn'}`;
  $('titleSaves').setAttribute('aria-label', fresh ? 'Saves' : `Saves, ${places > 1 ? `safe in ${places} places` : 'only on this phone'}`);
  $('titleVer').textContent = ` \u00b7\u00a0v${VERSION}`;
}

// The start screen's picture fits the screen, so it is drawn again when the
// screen changes size. The logo's foot tells it where the hotel may start.
function drawStart() {
  const logo = $('startLogo').getBoundingClientRect();
  const foot = $('startFoot').getBoundingClientRect();
  drawStartArt($('titleArt'), hotelKey, { motion: settings().motion, tint: maggieTint(), w: innerWidth, h: innerHeight, top: logo.bottom || 210, bottom: foot.top || innerHeight - 200 });
  try { $('titleArt').setCurrentTime(0); } catch {} // restart the twinkles (SMIL clocks run from page load)
}

// ------------------------------------------------------------ Daily Shift reminder

// A gentle nudge: once the Daily Shift is open, the title card and the map
// say when today's is still waiting. With the badge setting on (and the
// phone's permission), the app icon also shows a badge while it waits; the
// badge is set whenever the game is open or put away, so it can only be as
// fresh as the last visit.
// The Holiday Shift shows from 1 December to 6 January, once she has played
// a shift (#holiday shows it any time, for testing).
const holidayOpen = () => !demo && !isFresh() && (holidaySeason() || allModes || location.hash === '#holiday');
const dailyWaiting = () => !demo && (allModes || modesUnlocked(save)) && save.daily[dailyPlan().day] == null;
const badgeSupported = () => 'setAppBadge' in navigator && (!ios() || standalone());
function updateBadge() {
  if (!badgeSupported()) return;
  try {
    const p = settings().dailyBadge && dailyWaiting() ? navigator.setAppBadge(1) : navigator.clearAppBadge();
    p?.catch?.(() => {});
  } catch {}
}
$('titleDaily').onclick = () => { noteStart('daily'); begin(1, 'daily'); };
$('titleBook').onclick = () => { bookFrom = 'title'; setState('book'); };
$('titleTrophies').onclick = () => { trophiesFrom = 'title'; trophyOpen = null; setState('trophies'); };
$('titleHoliday').onclick = () => { noteStart('holiday'); begin(1, 'holiday'); };
$('btnPassport').onclick = () => openStamp(save);
const keysText = (n) => `${n} gold key${n === 1 ? '' : 's'}`;

// ------------------------------------------------------------ story

// Comic panels open the game and each hotel, once each.
let story = null;
function playStory(key, then, again = false) {
  const seen = (save.seen ||= {});
  if (demo || (!again && seen[`story-${key}`]) || !STORY[key]) return then();
  story = { panels: STORY[key], i: 0, key, then };
  setState('story');
  showPanel();
}
function showPanel() {
  const p = story.panels[story.i];
  drawPanel($('storyArt'), p, heroTint(heroOf(save).id));
  $('storyText').textContent = heroText(p.text, heroOf(save));
  $('storyNext').textContent = story.i < story.panels.length - 1 ? 'Next' : story.key.startsWith('ending') ? 'The end' : 'Let’s go';
}
function endStory() {
  save.seen[`story-${story.key}`] = true;
  persist();
  const then = story.then;
  story = null;
  then();
}
$('storyNext').onclick = () => {
  if (story.i < story.panels.length - 1) {
    story.i++;
    showPanel();
  } else endStory();
};
$('storySkip').onclick = () => endStory();
$('storyArt').onclick = () => $('storyNext').click(); // tap the picture to turn the page
// The closing comics the save is owed (a keepsake's, the Cup's, a chapter's
// ending), after the results card or, if the game was closed on it, on the
// next visit to the map.
const afterResults = (go) => () => {
  const key = demo ? null : storiesDue(save)[0];
  if (!key) return go();
  if (key === 'ending' || key === 'ending-2') {
    shift = null;
    return playStory(key, enterMap); // after Chapter 1's, with Rook's letter if the River Road is open
  }
  playStory(key, afterResults(go));
};

// Rook's letter: after Chapter 1's ending, once Chapter 2 is in the game.
// A player who saw the ending before then finds it on their next visit to
// the map (enterMap).
function letterThen(then) {
  if (!chapterKeys(2).length || !save.seen?.['story-ending']) return then();
  playStory('letter', () => {
    save.mapTab = 'river';
    persist();
    then();
  });
}
const enterMap = afterResults(() => {
  if (chapterKeys(2).length && save.seen?.['story-ending'] && !save.seen?.['story-letter'] && STORY.letter) return letterThen(() => setState('map'));
  setState('map');
});

// ------------------------------------------------------------ innkeeper

// Maggie or Milo (js/hero.js). A new game asks before the opening story;
// Settings can switch any time. Cosmetic only: every look, caption and
// picture follows the choice, the rules don't.
function setHero(id) {
  if (!HERO_IDS.includes(id) || save.hero === id) return;
  save.hero = id;
  persist();
  redraw();
}
// One card per innkeeper, as radio buttons. own = draw each in their own
// picked look (Settings) rather than the starting one (a new game).
function fillHeroPick(box, current, onPick, own = false) {
  box.innerHTML = '';
  for (const id of HERO_IDS) {
    const h = HEROES[id];
    const b = document.createElement('button');
    b.className = 'heroopt';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(id === current));
    b.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"></svg><b></b><small></small>`;
    b.querySelector('b').textContent = h.name;
    b.querySelector('small').textContent = h.blurb;
    const tint = own ? tintOf(lookFor({ ...save, hero: id }, hotelKey), id) : heroTint(id);
    drawMaggieBadge(b.querySelector('svg'), id === current ? 'happy' : 'calm', tint);
    b.onclick = () => onPick(id);
    box.appendChild(b);
  }
}
// Before the opening story: pick, then go. A save that already picked skips it.
let heroThen = null, heroChoice = 'maggie';
// A new game: the innkeeper, the opening comic, then the first shift.
const startFresh = () => pickHero(() => playStory('intro', () => begin(1, 'campaign', true)));
function pickHero(then) {
  if (demo || save.hero) return then();
  heroThen = then;
  heroChoice = 'maggie';
  setState('hero');
  const choose = (id) => { heroChoice = id; fillHeroPick($('heroPick'), heroChoice, choose); };
  choose(heroChoice);
}
$('heroGo').onclick = () => {
  setHero(heroChoice);
  const then = heroThen;
  heroThen = null;
  then?.();
};

// ------------------------------------------------------------ tutorial

// Coach cards on the Starlite's first shift: one short card per new thing,
// shown with the shift paused, then a pointing hand until it is done.
let coachStep = null;
let coachSince = 0; // when the card on screen went up
const tutorialSeen = () => ((save.seen ||= {}).tutorial ||= []);
const tutorialOn = () => !demo && mode === 'campaign' && hotelKey === 'starlite' && shiftNo === 1 && !tutorialOver(tutorialSeen(), hotelSave().unlocked > 1);
// A card counts as seen once it is put away, not when it goes up: if the game
// closes under one, Continue shows it again. The tutorial's own cards wait
// longer, until their thing is done (coachTick).
function coachRead() {
  if (!coachStep || STEPS.includes(coachStep)) return; // skipped, or the tutorial's
  (save.seen ||= {})[`coach-${coachStep.id}`] = true;
  persist();
}
// The card sits high, over the top floors. When the hand points up there, it
// goes to the foot of the hotel instead, so it never hides the door it means.
const COACH_LOW = 400; // logical px: a hand above this would be under the card
function coachUp() {
  const at = ui.hint?.at;
  $('coach').classList.toggle('low', !!at && at.y < COACH_LOW);
  setState('coach');
}
function coachTick() {
  if (!shift) return void (ui.hint = null);
  if (!tutorialOn()) {
    // Later on: a one-time card the first time something new turns up
    // (a big party in a hotel with large rooms...).
    const c = !demo && mode !== 'allGuests' ? nextCoach(shift, save.seen || {}) : null;
    if (c) {
      coachStep = c;
      $('coachTitle').textContent = c.title;
      $('coachText').textContent = heroText(c.text, heroOf(save));
      $('coachSkip').hidden = $('coachShapes').hidden = true;
      ui.hint = hintFor(c, shift);
      coachUp();
      return;
    }
    if (STEPS.includes(coachStep)) coachStep = null; // the tutorial is over
    coachStep = handStays(coachStep, shift);
    ui.hint = hintFor(coachStep, shift);
    return;
  }
  $('coachSkip').hidden = false;
  // A card counts as seen once its thing is done (or another card takes its
  // place), so leaving, restarting or closing the game first brings it back.
  const seen = tutorialSeen();
  const pending = STEPS.includes(coachStep) ? coachStep : null;
  const st = nextStep(shift, pending ? [...seen, pending.id] : seen);
  if (pending && (st || !handStays(pending, shift))) {
    seen.push(pending.id);
    persist();
  }
  if (st) {
    coachStep = st;
    $('coachTitle').textContent = st.title;
    $('coachText').textContent = heroText(st.text, heroOf(save));
    $('coachShapes').hidden = st.id !== 'room' || settings().shapes; // offered where colours first matter
    ui.hint = hintFor(st, shift);
    coachUp();
    return;
  }
  coachStep = handStays(coachStep, shift);
  ui.hint = hintFor(coachStep, shift);
}
$('coachGo').onclick = () => setState('playing');
// Settings › Display › Colour shapes, one tap away for whoever needs it.
$('coachShapes').onclick = () => {
  settings().shapes = true;
  persist();
  applyComfort();
  $('coachShapes').hidden = true;
  $('coachText').textContent = 'Done: every colour has a shape now, on the guests and on the doors. Settings can change it back.';
};
$('coachSkip').onclick = () => {
  save.seen.tutorial = STEPS.map((x) => x.id);
  persist();
  coachStep = null;
  ui.hint = null;
  setState('playing');
};

// ------------------------------------------------------------ world map

// The Coast Road (js/coastmap.js): every hotel in HOTEL_KEYS, south to north.
// Clearing shift 10 opens the next. Picking one plays the road trip
// (js/travel.js), and the game switches to it while the screen is covered.
let mapLayout = null; // what drawCoastRoad returned, for the road trip
let mapReveal = null; // a hotel opened since the map was last shown
// #reveal plays the newest open hotel's opening, for testing.
if (location.hash === '#reveal') mapReveal = [...HOTEL_KEYS].reverse().find((k) => save.hotels[k]) || null;

// The map's tabs: the Coast Road (Chapter 1) and, once the Snowglass is
// cleared and Chapter 2 is in the game, the River Road. save.mapTab keeps the
// one open last.
const riverOpen = () => chapterKeys(2).some((k) => save.hotels[k]);
const mapTab = () => (riverOpen() && save.mapTab === 'river' ? 'river' : 'coast');
const tabKeys = () => chapterKeys(mapTab() === 'river' ? 2 : 1);
function setMapTab(tab) {
  if (travelling() || tab === mapTab()) return;
  if (tab === 'river') save.mapTab = 'river';
  else delete save.mapTab;
  persist();
  refreshMap();
}
$('tabCoast').onclick = () => setMapTab('coast');
$('tabRiver').onclick = () => setMapTab('river');

function pickHotel(k) {
  if (!save.hotels[k] || travelling()) return;
  // A trip from the other tab comes in where the road joins this one: up
  // from the frozen bay on the River Road, down from the top of the Coast Road.
  const keys = tabKeys(), to = keys.indexOf(k);
  const from = keys.includes(hotelKey) ? keys.indexOf(hotelKey) : mapTab() === 'river' ? -1 : keys.length - 1;
  roadTrip({
    scroller: $('mapScroll'), wrap: $('mapWrap'), layout: mapLayout, from, to,
    name: HOTELS[k].name, colour: mapLayout.colourOf(k), motion: settings().motion,
    onArrive: () => audio.sfx('arrive', {}),
    swap: () => {
      hotelKey = k;
      save.hotel = k;
      persist();
      // Behind a first visit's comic, the new hotel (not the old one) shows.
      shift = null;
      buildPreview();
      playStory(k === 'starlite' ? 'intro' : k, () => enterRenovate());
    },
  });
}

// One hotel's line under its name: where it's up to, or how to open it.
function hotelStatus(k, i) {
  const h = HOTELS[k], hs = save.hotels[k];
  const keys = hs ? Object.keys(hs.expert).length : 0;
  if (!hs) return `Clear ${HOTELS[HOTEL_KEYS[HOTEL_KEYS.indexOf(k) - 1]]?.name || 'the hotel before'} to open`;
  return hs.cleared ? `Cleared · ${keysText(keys)}` : `Shift ${hs.unlocked} of ${h.shifts}${keys ? ` · ${keysText(keys)}` : ''}`;
}
// Ten pips: cleared shifts, gold for each gold key, the next shift ringed.
function hotelPips(k) {
  const hs = save.hotels[k];
  if (!hs) return null;
  return Array.from({ length: HOTELS[k].shifts }, (_, j) => {
    const n = j + 1;
    return hs.expert[n] ? 'gold' : hs.cleared || n < hs.unlocked ? 'done' : n === hs.unlocked ? 'next' : '';
  });
}

function refreshMap() {
  $('mapCash').textContent = money(save.cash);
  $('mapKeys').textContent = `🔑 ${save.keys}`;
  $('mapKeys').setAttribute('aria-label', keysText(save.keys));
  $('mapTrophyCount').textContent = trophiesEarned(save) ? String(trophiesEarned(save)) : '';
  $('mapTrophies').setAttribute('aria-label', `Trophy shelf, ${trophiesEarned(save)} of ${TROPHIES.length}`);
  drawTrophy($('mapTrophies').querySelector('canvas'), { colour: 'gold', icon: 'star' }, trophiesEarned(save) ? 'earned' : 'locked');
  $('mapBackup').hidden = !backupDue();
  $('mapBackupText').textContent = save.lastBackup ? 'It’s been a while since your last backup.' : 'You haven’t made a backup yet.';
  keepStorage();
  // The map itself, with a just-opened hotel's road paving itself.
  // A just-opened hotel shows on its own tab.
  if (mapReveal && save.hotels[mapReveal]) {
    if (chapterOf(mapReveal) === 2) save.mapTab = 'river';
    else delete save.mapTab;
  }
  const tab = mapTab(), keys = tabKeys();
  $('mapTabs').hidden = !riverOpen();
  $('tabCoast').setAttribute('aria-selected', String(tab === 'coast'));
  $('tabRiver').setAttribute('aria-selected', String(tab === 'river'));
  $('mapName').textContent = tab === 'river' ? 'The River Road' : 'Tamarack Coast';
  fitMapName();
  const first = HOTEL_KEYS.indexOf(keys[0]);
  const hotels = keys.map((k, i) => ({
    key: k, name: HOTELS[k].name, open: !!save.hotels[k], here: k === hotelKey,
    cleared: !!save.hotels[k]?.cleared, status: hotelStatus(k, i), pips: hotelPips(k),
  }));
  const reveal = mapReveal && save.hotels[mapReveal] ? keys.indexOf(mapReveal) : -1;
  mapReveal = null;
  mapLayout = drawCoastRoad($('coast'), hotels, { motion: settings().motion, reveal, river: tab === 'river', first });
  // A real button over each hotel, so it can be tapped, focused and read out.
  const pins = $('mapPins');
  pins.innerHTML = '';
  hotels.forEach((h, i) => {
    const p = mapLayout.pins[i];
    const b = document.createElement('button');
    b.style.left = `${((p.x - 66) / mapLayout.W) * 100}%`;
    b.style.width = `${(132 / mapLayout.W) * 100}%`;
    b.style.top = `${((p.y - 96) / mapLayout.H) * 100}%`;
    b.style.height = `${(176 / mapLayout.H) * 100}%`;
    b.disabled = !h.open;
    b.className = h.here ? 'here' : '';
    b.setAttribute('aria-label', `${first + i + 1}. ${h.name}, ${h.status}${h.here ? ', you are here' : ''}`);
    b.onclick = () => pickHotel(h.key);
    pins.appendChild(b);
  });
  // Scroll so the hotel being played (or the one just opened) sits mid-screen.
  const focus = reveal >= 0 ? reveal : keys.includes(hotelKey) ? keys.indexOf(hotelKey) : tab === 'river' ? 0 : keys.length - 1;
  requestAnimationFrame(() => {
    const k = $('mapWrap').clientWidth / mapLayout.W;
    // A just-opened hotel sits higher, so its new road shows below it.
    $('mapScroll').scrollTop = mapLayout.pins[focus].y * k - $('mapScroll').clientHeight * (reveal >= 0 ? 0.3 : 0.42);
  });
  // Christmas Eve, in season.
  $('mapHoliday').hidden = !holidayOpen();
  const hb = save.holiday?.best;
  $('mapHolidayNote').textContent = hb != null ? `Best ${money(hb)}${save.holiday.gift ? ' · gift given' : ''}` : 'A snowy one-off shift, with a gift if you meet the goal';
  // The Daily Shift and endless mode open once the Starlite is cleared.
  const open = allModes || modesUnlocked(save);
  $('mapDaily').disabled = $('mapEndless').disabled = !open;
  const today = save.daily[dailyPlan().day];
  const eb = endlessBest(save); // the best across all the endless boards
  const bests = [today != null && `Today's best ${money(today)}`, eb != null && `Endless best ${money(eb)}`].filter(Boolean);
  $('mapModes').textContent = open ? bests.join(' · ') : 'Clear the Starlite Motel to open the Daily Shift and endless mode.';
  // Today's Daily Shift, still waiting: its button glows, with a streak to keep.
  const waiting = open && dailyWaiting();
  $('mapDaily').classList.toggle('waiting', waiting);
  const streak = dailyStreak(save, dailyPlan().day);
  const where = `Today’s Daily Shift: ${HOTELS[todaysDaily().hotel].name}`;
  if (open && waiting) $('mapModes').textContent = streak > 1 ? `${where} · ${streak}-day streak` : where;
  else if (open && streak > 1) $('mapModes').textContent += `${bests.length ? ' · ' : ''}${streak}-day streak`;
}

// The map's heading shares its row with the cash pill, which grows as the
// cash does: on a narrow phone the name steps down a size or two, then
// breaks onto two lines, rather than ending in "The River R…".
function fitMapName() {
  const h = $('mapName');
  if (state !== 'map') return;
  h.classList.remove('two');
  // Measured in fractions of a pixel: scrollWidth rounds, and a name 0.3 px
  // too wide still gets its "…".
  const text = document.createRange();
  text.selectNodeContents(h);
  for (let px = 19; px >= 15; px--) {
    h.style.fontSize = `${px}px`;
    if (text.getBoundingClientRect().width <= h.getBoundingClientRect().width) return;
  }
  h.classList.add('two');
}
document.fonts?.ready.then(fitMapName);

// ------------------------------------------------------------ endless picker

// Map, then Endless: the hotels (each opens with its own shift 10), then
// the three levels for the hotel picked, each with its best score and
// longest time. #all-modes opens every board for testing.
function refreshEndless() {
  const open = (k) => allModes || endlessOpen(save, k);
  if (!open(board.hotel)) board.hotel = HOTEL_KEYS.find(open) || 'starlite';
  const list = $('endlessHotels');
  list.innerHTML = '';
  for (const k of HOTEL_KEYS) {
    const ok = open(k);
    const li = document.createElement('li');
    if (k === board.hotel && ok) li.className = 'here';
    const btn = document.createElement('button');
    btn.disabled = !ok;
    const bests = ENDLESS_LEVELS.map((l) => endlessBoard(save, k, l)).filter(Boolean).map((b) => b.best);
    const status = !ok ? 'Clear shift 10' : bests.length ? `Best ${money(Math.max(...bests))}` : 'Not played yet';
    btn.innerHTML = `<svg class="hicon" viewBox="-16 -32 32 36" aria-hidden="true"></svg><span class="hinfo"><b>${HOTELS[k].name}</b><span class="small">${status}</span></span>`;
    btn.setAttribute('aria-pressed', String(k === board.hotel && ok));
    hotelIcon(btn.querySelector('svg'), k, 0, 0, 1, !ok);
    btn.onclick = () => {
      board.hotel = k;
      refreshEndless();
      $('endlessFor').scrollIntoView({ block: 'start', behavior: settings().motion ? 'smooth' : 'auto' }); // the seasons are under a long list
    };
    li.appendChild(btn);
    list.appendChild(li);
  }
  $('endlessFor').textContent = open(board.hotel) ? `${HOTELS[board.hotel].name}: pick a season` : 'Clear a hotel’s shift 10 to open its endless board.';
  const levels = $('endlessLevels');
  levels.innerHTML = '';
  for (const l of ENDLESS_LEVELS) {
    const L = endlessLevel(l);
    const b = endlessBoard(save, board.hotel, l);
    const btn = document.createElement('button');
    btn.className = l === 'high' ? 'levelbtn' : 'levelbtn alt';
    btn.disabled = !open(board.hotel);
    btn.innerHTML = `<b>${L.name}</b><span class="small">${L.note}</span><span class="small best">${b ? `Best ${money(b.best)} · longest ${clockText(b.time)}` : 'No best yet'}</span>`;
    btn.onclick = () => { board.level = l; begin(1, 'endless'); };
    levels.appendChild(btn);
  }
}

// ------------------------------------------------------------ owner's suite

function refreshSuite() {
  $('suiteKeys').textContent = keysText(save.keys);
  drawSuite($('suiteArt'), save.suite);
  // The keepsake shelf: one place per hotel's guest of honour.
  const ks = save.keepsakes || {};
  const places = Object.keys(KEEPSAKES).filter((id) => HOTEL_KEYS.includes(KEEPSAKES[id].hotel)); // hotels players can reach
  drawKeepsakeShelf($('keepsakeArt'), places, ks);
  const n = places.filter((id) => ks[id]).length;
  $('keepsakeNote').textContent = n ? `${n} of ${places.length} keepsakes · ${places.filter((id) => ks[id]).map((id) => KEEPSAKES[id].name).join(' · ')}` : 'Send a guest of honour home with four hearts or more to earn their keepsake. Each hotel has one, on shift 10.';
  const list = $('suiteList');
  list.innerHTML = '';
  for (const it of SUITE) {
    const owned = save.suite.includes(it.id);
    const btn = document.createElement('button');
    btn.className = owned ? 'owned' : 'alt';
    btn.disabled = !owned && save.keys < it.keys;
    btn.innerHTML = `<span>${it.name}</span><span class="cost">${owned ? '✓' : `${it.keys} 🔑`}</span>`;
    btn.setAttribute('aria-label', owned ? `${it.name}, placed` : `${it.name}, ${it.keys} gold keys`);
    btn.onclick = () => {
      if (owned) return;
      const r = buySuiteItem(save, it.id);
      if (!r.ok) return;
      save = r.save;
      persist();
      refreshSuite();
    };
    list.appendChild(btn);
  }
}
let suiteFrom = 'map';

// ------------------------------------------------------------ guest book

// Lifetime stats, then a page for every guest type: drawn, named and
// described once a party of that type has checked out, a shadow until then.
let bookOpen = null; // the guest whose page is open
function refreshBook() {
  const st = save.stats || {};
  const n = (v) => (v || 0).toLocaleString('en-CA');
  const hours = Math.floor((st.seconds || 0) / 3600), mins = Math.floor(((st.seconds || 0) % 3600) / 60);
  const tiles = [
    [n(st.shifts), 'Shifts worked'],
    [n(st.served), 'Checkouts'],
    [n(st.perfect), 'Five-heart stays'],
    [n(st.fast), 'Fast deliveries'],
    [st.bestChain > 1 ? `x${st.bestChain}` : '–', 'Best chain'],
    [n(st.walkouts), 'Walkouts'],
    [st.earned >= 1e6 ? `$${(Math.floor(st.earned / 1e4) / 100).toLocaleString('en-CA')}M` : money(st.earned || 0), 'Cash earned'], // a full sum is too wide for its tile
    [hours ? `${hours}h ${mins}m` : `${mins}m`, 'On shift'],
    [n(dailyStreak(save, dailyPlan().day)), 'Daily streak'],
  ];
  $('bookStats').innerHTML = tiles.map(([v, label]) => `<div><b>${v}</b><span>${label}</span></div>`).join('');
  const j = save.journal || {};
  const met = GUEST_BOOK.filter((g) => j[g.type]?.served).length;
  $('bookCount').textContent = `${met} of ${GUEST_BOOK.length} guests met`;
  const grid = $('bookGuests');
  grid.innerHTML = '';
  // The star guest's page joins the book once one has checked out. Bo
  // Berry, the hotel dog, always has the last page (a shadow until patted).
  const pages = [...GUEST_BOOK, ...(st.stars ? [STAR_PAGE] : []), BO_PAGE];
  const pats = save.bo?.pats || 0;
  const entry = (type) => (type === 'star' ? { served: st.stars } : type === 'bo' ? (pats ? save.bo : null) : j[type]);
  for (const g of pages) {
    const e = entry(g.type);
    const b = document.createElement('button');
    b.className = 'guest' + (bookOpen === g.type ? ' open' : '');
    b.setAttribute('aria-label', e ? g.name : g.type === 'bo' ? 'Somebody not met yet' : 'A guest not met yet');
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 110;
    renderer.portrait(c, g.type, g.colour, !e);
    b.appendChild(c);
    const label = document.createElement('span');
    label.innerHTML = !e ? '<b>?</b><small>Not met yet</small>'
      : g.type === 'bo' ? `<b>${g.name}</b><small>${n(pats)} ${pats === 1 ? 'pat' : 'pats'}</small>`
      : `<b>${g.name}</b><small>${n(e.served)} checked out</small>`;
    b.appendChild(label);
    b.onclick = () => {
      bookOpen = bookOpen === g.type ? null : g.type;
      refreshBook();
      if (bookOpen) $('bookPage').scrollIntoView({ block: 'nearest', behavior: settings().motion ? 'smooth' : 'auto' });
    };
    grid.appendChild(b);
  }
  const g = pages.find((x) => x.type === bookOpen);
  const e = g && entry(g.type);
  $('bookPage').hidden = !g;
  if (g?.type === 'bo') {
    $('bookPage').innerHTML = e
      ? `<h3>${g.name}</h3><p>${g.note}</p><p class="small">Hotel dog · ${n(pats)} ${pats === 1 ? 'pat' : 'pats'}${e.first ? ` · first met ${dayText(e.first)}` : ''}</p>`
      : `<h3>Not met yet</h3><p class="small">${g.hint}</p>`;
  } else if (g?.type === 'star') $('bookPage').innerHTML = `<h3>${g.name}</h3><p>${g.note}</p><p class="small">Tips ×${STARS.tip} · ${n(e.served)} checked out</p>`;
  else if (g) {
    $('bookPage').innerHTML = e
      ? `<h3>${g.name}</h3><p>${g.note}</p>${scriptRow(g.type)}<p class="small">${guestFacts(g.type)}</p><p class="small">${n(e.served)} checked out · ${n(e.five)} at five hearts${e.first ? ` · first stayed ${dayText(e.first)}` : ''}</p>`
      : `<h3>Not met yet</h3><p class="small">This guest first turns up at ${firstHotel(g.type)}.</p>`;
    fillIcons($('bookPage'));
  }
}

// A guest's script as a row of item pictures with the words beside them
// (the guest book page and the brief card's guest sheet). The canvases are
// drawn by fillIcons once the row is on the page.
function scriptRow(type, kinds) {
  const { icons, words } = type.startsWith('honour:') ? honourScript(type.slice(7)) : guestScript(type, kinds);
  const pics = icons.map((st) => `<canvas width="80" height="80" data-icon="${st.item}"${st.maybe ? ' data-maybe="1"' : ''} aria-hidden="true"></canvas>`).join('');
  return `<div class="script"><span class="pics">${pics}</span><span class="words"><b>Asks for</b> ${words}</span></div>`;
}
function fillIcons(el) {
  for (const c of el.querySelectorAll('canvas[data-icon]')) renderer.itemIcon(c, c.dataset.icon, !!c.dataset.maybe);
}

// ------------------------------------------------------------ trophies

// Award any trophy earned now (outside a results screen, so only the ones
// that don't need a shift: a suite piece, a style, the rose and cherry...)
// and queue a little note for each, shown once she's out of the shift.
function awardTrophies() {
  const tr = earnTrophies(save, null, dailyPlan().day);
  if (!tr.earned.length) return;
  save = tr.save;
  toasts.push(...tr.earned);
  setTimeout(showToast, 0);
}
let toastTimer = 0;
let toastUp = null; // the trophy on it
function showToast() {
  const el = $('toast');
  const busy = ['countdown', 'playing', 'coach', 'paused', 'closing', 'results', 'story'].includes(state);
  if (busy && !el.hidden) { // a shift opened under it: it waits its turn again
    clearTimeout(toastTimer);
    el.hidden = true;
    toasts.unshift(toastUp);
  }
  if (!toasts.length || !el.hidden || busy) return;
  const t = (toastUp = toasts.shift());
  drawTrophy(el.querySelector('canvas'), t, 'earned');
  $('toastName').textContent = heroText(t.name, heroOf(save));
  el.hidden = false;
  el.classList.remove('pop');
  void el.offsetWidth;
  if (settings().motion) el.classList.add('pop');
  audio.sfx('match', {});
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; showToast(); }, 2600);
}
// A tap on the note opens the shelf at that trophy (not mid-renovation, where
// the shop sheet may be open).
$('toast').onclick = () => {
  clearTimeout(toastTimer);
  $('toast').hidden = true;
  if (state === 'renovate') return showToast();
  trophiesFrom = ['map', 'title', 'suite', 'book'].includes(state) ? state : 'map';
  setState('trophies');
};

function showResultTrophies(list) {
  const el = $('resTrophy');
  el.hidden = !list.length;
  if (!list.length) return;
  drawTrophy(el.querySelector('canvas'), list[0], 'earned');
  $('resTrophyHead').textContent = list.length > 1 ? `${list.length} trophies earned` : 'Trophy earned';
  $('resTrophyName').textContent = list.map((t) => heroText(t.name, heroOf(save))).join(' · ');
  el.classList.remove('pop');
  void el.offsetWidth;
  if (settings().motion) el.classList.add('pop');
}

// The shelf: every trophy as a rosette, earned ones in colour; tap one for
// how to earn it, the day it was earned, or how far along it is.
let trophyOpen = null;
let trophiesFrom = 'map';
function refreshTrophies() {
  const got = save.trophies || {};
  const day = dailyPlan().day;
  $('trophyCount').textContent = `${trophiesEarned(save)} of ${TROPHIES.length} earned`;
  const shelf = $('trophyShelf');
  shelf.innerHTML = '';
  for (const t of TROPHIES) {
    const earned = !!got[t.id];
    const hidden = t.secret && !earned;
    const b = document.createElement('button');
    b.className = 'trophy' + (earned ? '' : ' locked') + (trophyOpen === t.id ? ' open' : '');
    b.setAttribute('aria-label', hidden ? 'A secret trophy' : `${heroText(t.name, heroOf(save))}${earned ? ', earned' : ', not earned yet'}`);
    const c = document.createElement('canvas');
    c.width = c.height = 116;
    drawTrophy(c, t, earned ? 'earned' : hidden ? 'secret' : 'locked');
    b.appendChild(c);
    const label = document.createElement('span');
    label.textContent = hidden ? '?' : heroText(t.name, heroOf(save));
    b.appendChild(label);
    b.onclick = () => {
      trophyOpen = trophyOpen === t.id ? null : t.id;
      refreshTrophies();
      if (trophyOpen) $('trophyPage').scrollIntoView({ block: 'nearest', behavior: settings().motion ? 'smooth' : 'auto' });
    };
    shelf.appendChild(b);
  }
  const t = TROPHIES.find((x) => x.id === trophyOpen);
  const page = $('trophyPage');
  page.hidden = !t;
  if (!t) return;
  const earned = got[t.id];
  if (t.secret && !earned) {
    page.innerHTML = '<h3>A secret</h3><p>Keep playing. Some things turn up when you least expect them.</p>';
    return;
  }
  const p = !earned && t.progress?.(save, day);
  const bar = p && p[1] > 1 ? `<div class="progress" aria-hidden="true"><i style="width:${Math.round((100 * p[0]) / p[1])}%"></i></div><p class="small">${p[0].toLocaleString('en-CA')} of ${p[1].toLocaleString('en-CA')}</p>` : '';
  page.innerHTML = `<h3>${heroText(t.name, heroOf(save))}</h3><p>${t.note}</p>${earned ? `<p class="small trophydate">Earned ${dayText(earned)}</p>` : bar || '<p class="small">Not earned yet</p>'}`;
}
$('mapTrophies').onclick = () => { trophiesFrom = 'map'; trophyOpen = null; setState('trophies'); };
$('trophyBack').onclick = () => setState(trophiesFrom);


// ------------------------------------------------------------ pause and settings

// The pause menu: where the shift stands, then resume, restart, settings or leave.
function refreshPause() {
  if (!shift) return;
  $('pauseHotel').textContent = mode === 'allGuests' ? 'Test hotel' : HOTELS[shift.plan?.hotel || hotelKey]?.name || '';
  const stat = (v, label) => `<div><b>${v}</b><span>${label}</span></div>`;
  $('pauseStats').innerHTML = shift.endless
    ? stat(money(shift.score), 'Score') + stat(clockText(shift.clock), 'Time') + stat(`${shift.endless.lives}`, 'Doors left')
    : stat(money(shift.score), 'Score') + stat(money(shift.goal), 'Goal') + stat(clockText(Math.max(0, shift.clock)), 'Left');
  $('btnQuit').dataset.armed = '';
  $('btnQuit').textContent = 'Leave shift';
  $('btnRestart').dataset.armed = '';
  $('btnRestart').textContent = 'Restart';
}

// Settings open from the title, the map and the pause menu, and return there.
let settingsFrom = 'title';
function openSettings() {
  settingsFrom = state;
  setState('settings');
}
for (const b of document.querySelectorAll('[data-settings]')) b.onclick = openSettings;
$('btnPauseSettings').onclick = openSettings;
$('mapBackup').onclick = () => {
  openSettings();
  showSaves('code');
  $('btnBackup').click();
};
$('settingsBack').onclick = () => setState(settingsFrom);
// The start screen's Saves button opens Settings at the saves page.
$('titleSaves').onclick = () => {
  openSettings();
  showSaves('phone');
};

calmSliders();
function paintSlider(input) {
  input.style.setProperty('--p', `${input.value}%`);
  input.parentElement.querySelector('output').textContent = Number(input.value) === 0 ? 'Off' : `${input.value}`;
}
for (const input of document.querySelectorAll('[data-vol]')) {
  input.oninput = () => {
    settings()[input.dataset.vol] = Number(input.value) / 100;
    if (settings().muted) setMuted(false); // moving a slider is asking to hear it
    audio.setEnabled(settings());
    paintSlider(input);
  };
  input.onchange = () => {
    persist();
    if (input.dataset.vol === 'sfxVol') audio.sfx('pop', {});
  };
}
// Comfort settings reach the drawn hotel and the cards alike.
function applyComfort() {
  const st = settings();
  renderer.motion = st.motion;
  renderer.bigText = st.bigText;
  renderer.shapes = st.shapes;
  document.documentElement.classList.toggle('still', !st.motion);
  document.documentElement.classList.toggle('bigtext', !!st.bigText);
  redraw(); // larger text and colour shapes change the drawn hotel too
}
for (const input of document.querySelectorAll('[data-set]')) {
  input.onchange = () => {
    settings()[input.dataset.set] = input.checked;
    applyComfort();
    persist();
  };
}
// The app icon badge needs the phone's notification permission on iPhone.
// The game never sends a notification; it only sets the badge.
$('playCounts').onchange = () => setPlayCounts($('playCounts').checked);
$('dailyBadge').onchange = async () => {
  const box = $('dailyBadge');
  let on = box.checked;
  if (on && 'Notification' in window && Notification.permission !== 'granted') {
    try { on = (await Notification.requestPermission()) === 'granted'; } catch { on = false; }
  }
  box.checked = on;
  settings().dailyBadge = on;
  $('dailyBadgeNote').textContent = on || !box.dataset.tried ? '' : 'The phone said no. You can allow it in Settings › Notifications › Late Checkout.';
  box.dataset.tried = '1';
  persist();
  updateBadge();
};
applyComfort();

// Songs and sounds: pick a hotel, then switch its versions on or off. Each
// hotel keeps at least one of each on. Only hotels already open are listed.
let tracksHotel = null;
function refreshTracks() {
  // Gala night's music is listed once the Grand is open, and the Cup
  // Final's once the Bellwether is.
  const ownOf = { gala: 'grand', rook: 'railway' };
  const open = [...HOTEL_KEYS, 'gala', 'rook'].filter((k) => save.hotels[ownOf[k] || k]);
  const playing = audio.nowPlaying();
  if (!open.includes(tracksHotel)) tracksHotel = open.includes(playing.hotel) ? playing.hotel : open.includes(hotelKey) ? hotelKey : open[0];
  const chips = $('trackHotels');
  chips.innerHTML = '';
  for (const k of open) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = HOTELS[k]?.name || (k === 'rook' ? 'Cup Final' : 'Gala night');
    b.setAttribute('aria-pressed', String(k === tracksHotel));
    b.onclick = () => { tracksHotel = k; refreshTracks(); };
    chips.appendChild(b);
  }
  const list = $('trackList');
  list.innerHTML = '';
  const mute = settings().mute;
  for (const [kind, title] of [['music', 'Music'], ['amb', 'Hotel sounds']]) {
    const head = document.createElement('p');
    head.className = 'tracklabel';
    head.textContent = title;
    list.appendChild(head);
    const names = TRACKS[tracksHotel][kind];
    const ids = names.map((_, i) => `${kind}-${tracksHotel}-${i + 1}`);
    names.forEach((name, i) => {
      const on = !mute.includes(ids[i]);
      const lastOn = on && ids.filter((id) => !mute.includes(id)).length === 1;
      const now = playing.hotel === tracksHotel && playing[kind] === i + 1;
      const label = document.createElement('label');
      label.className = 'switch';
      label.innerHTML = `<span>${'ABC'[i]} · ${name}<small${now ? ' class="now"' : ''}>${now ? 'Playing now' : lastOn ? 'At least one stays on' : ''}</small></span><input type="checkbox"><i></i>`;
      const input = label.querySelector('input');
      input.checked = on;
      input.disabled = lastOn;
      input.onchange = () => {
        const set = new Set(settings().mute);
        if (input.checked) set.delete(ids[i]);
        else set.add(ids[i]);
        settings().mute = [...set];
        audio.setEnabled(settings());
        persist();
        refreshTracks();
        setTimeout(refreshTracks, 1500); // once the new version has started
      };
      list.appendChild(label);
    });
  }
}

function refreshSettings() {
  refreshTracks();
  fillHeroPick($('heroPickSettings'), heroOf(save).id, (id) => { setHero(id); refreshSettings(); }, true);
  for (const input of document.querySelectorAll('[data-vol]')) {
    input.value = Math.round((settings()[input.dataset.vol] ?? 0) * 100);
    paintSlider(input);
  }
  for (const input of document.querySelectorAll('[data-set]')) input.checked = !!settings()[input.dataset.set];
  showSound();
  $('badgeGroup').hidden = !badgeSupported() || settingsFrom === 'paused';
  $('dailyBadge').checked = !!settings().dailyBadge;
  const opened = Object.keys(save.hotels).length;
  const keys = Object.values(save.hotels).reduce((n, h) => n + Object.keys(h.expert || {}).length, 0);
  const where = standalone()
    ? 'Saved in this home screen app. Deleting its icon deletes the save, so back up first.'
    : ios()
      ? 'Saved in Safari on this phone. A home screen copy keeps its own save: back up here, then restore in the app.'
      : 'Saved in this browser on this device.';
  const last = save.lastBackup ? `Last backup ${new Date(save.lastBackup).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}.` : 'No backup yet.';
  $('saveInfo').textContent = isFresh()
    ? `Nothing saved yet. Progress saves on this device as you play. ${where}`
    : `${money(save.cash)} cash, ${keysText(keys)} earned, ${opened} of ${HOTEL_KEYS.length} hotels open. ${where} ${last}`;
  $('asideCopy').hidden = !asideSave();
  $('backupBox').hidden = true;
  $('btnReset').dataset.armed = '';
  $('btnReset').textContent = 'Reset all progress';
  $('btnReset').hidden = isFresh();
  // Leaving a shift for a comic, the tutorial or a reset would lose it.
  const inShift = settingsFrom === 'paused';
  refreshComics(inShift);
  $('btnTutorialAgain').hidden = inShift;
  $('btnTutorialAgain').textContent = 'Play the tutorial again';
  $('btnReset').hidden ||= inShift;
  $('moreGroup').hidden = inShift || isFresh();
  $('versionLine').textContent = `Late Checkout ${VERSION}`;
  // Play counts (js/analytics.js): On unless switched off on this phone; never shown on itch.io.
  $('playGroup').hidden = onItch(location.hostname);
  $('playCounts').checked = playCountsPref() !== 'off';
  // The studio block: the Passport button shows once there's progress to stamp.
  $('btnPassport').hidden = demo || !passportSupported() || !makeStamp(save);
  $('cloudRestoreBox').hidden = true;
  // Mid-shift, Settings keeps to sound and comfort: backups and restores wait
  // for the map (the cloud copy still runs by itself).
  $('cloudGroup').hidden = inShift;
  $('challengeGroup').hidden = inShift; // Hard mode changes the goal, so it waits for the next shift
  $('phoneGroup').hidden = inShift;
  $('backupGroup').hidden = inShift;
  $('tracksGroup').open = false;
  refreshCloud();
  showSaves(null);
  for (const f of document.querySelectorAll('#settings details.mfold')) f.open = false;
  // Mid-shift the saves wait for the map, so the card goes too; a fold with nothing left in it hides.
  $('savesCard').hidden = inShift;
  document.querySelector('[data-fold="help"]').hidden = inShift;
  drawMenu();
}

// The Saves card and the fold summaries (the layout every Longlight game shares).
const onOff = (on) => (on ? 'on' : 'off');
// How many places the save is kept: this phone, a backup code from the last
// 30 days, and a working cloud copy.
function savePlaces() {
  const c = cloud();
  const lastOk = save.lastBackup && Date.now() - save.lastBackup < 30 * 864e5;
  const cloudOk = c.on && !!c.code && !cloudError && !cloudAhead;
  return 1 + (lastOk ? 1 : 0) + (cloudOk ? 1 : 0);
}
function drawMenu() {
  const c = cloud();
  const places = savePlaces();
  $('savesBadge').textContent = places > 1 ? `Safe in ${places} places` : 'Only on this phone';
  $('savesBadge').className = `mbadge ${places > 1 ? 'ok' : 'warn'}`;
  const opened = Object.keys(save.hotels).length;
  $('rowPhone').textContent = isFresh() ? 'Saves as you play' : `${opened} of ${HOTEL_KEYS.length} hotels open · saves as you play`;
  $('rowCode').textContent = save.lastBackup ? `Last backup ${new Date(save.lastBackup).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}` : 'Not made yet';
  $('rowCode').className = save.lastBackup ? '' : 'warn';
  $('rowCloud').textContent = !c.on ? 'Off · keeps a free copy online'
    : cloudError === 'offline' ? 'On · offline' : cloudError ? 'On · last copy didn’t go' : cloudAhead ? 'On · another phone is ahead' : c.last ? `On · backed up ${ago(c.last)}` : 'On';
  $('rowCloud').className = c.on && !cloudError && !cloudAhead ? '' : 'warn';
  const st = settings();
  const pct = (k) => Math.round((st[k] ?? 0) * 100);
  const sums = {
    sound: st.muted ? 'off' : `music ${pct('musicVol')} · hotel ${pct('ambVol')} · effects ${pct('sfxVol')}`,
    display: `motion ${onOff(st.motion)} · larger text ${onOff(st.bigText)} · shapes ${onOff(st.shapes)}`,
    game: `hard mode ${onOff(st.hard)} · ${heroOf(save).name}`,
    help: onItch(location.hostname) ? 'comics, tutorial, version' : `comics, tutorial, play counts ${onOff(playCountsPref() !== 'off')}`,
  };
  for (const el of document.querySelectorAll('#settings [data-sum]')) el.textContent = sums[el.dataset.sum];
}
// Keep each closed fold's line true to what was just changed inside it.
$('settings').addEventListener('input', drawMenu);
$('settings').addEventListener('change', drawMenu);
$('settings').addEventListener('click', (e) => { if (e.target.closest('#heroPickSettings')) setTimeout(drawMenu); });
// One fold open at a time (toggle doesn't bubble, so listen on the way down).
$('settings').addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.matches?.('details.mfold') || !d.open) return;
  for (const f of document.querySelectorAll('#settings details.mfold')) if (f !== d) f.open = false;
}, true);

// The saves as their own page inside Settings, with ‹ Settings to come back.
function showSaves(part) {
  $('setMain').hidden = !!part;
  $('setSaves').hidden = !part;
  if (!part) return;
  const at = { phone: 'phoneGroup', code: 'backupGroup', cloud: 'cloudGroup' }[part];
  requestAnimationFrame(() => (part === 'phone' ? $('setSaves') : $(at)).scrollIntoView({ block: 'start' }));
}
for (const b of document.querySelectorAll('[data-saves]')) b.onclick = () => showSaves(b.dataset.saves);
$('savesBackBtn').onclick = () => {
  showSaves(null);
  drawMenu();
  $('setMain').scrollIntoView({ block: 'start' });
};

const today = () => new Date().toLocaleDateString('en-CA');
// A button that asks twice: the first tap arms it, and only a tap a moment
// later goes ahead, so the second half of a double tap never does.
const SURE = 600; // ms
function sure(b, text) {
  if (!b.dataset.armed) {
    b.dataset.armed = performance.now();
    b.textContent = text;
    return false;
  }
  return performance.now() - b.dataset.armed > SURE;
}

$('btnBackup').onclick = async () => {
  $('backupBox').hidden = false;
  $('backupText').value = '';
  $('backupText').readOnly = true;
  $('backupCopy').hidden = true; // shown once the code is ready (squashing takes a moment)
  $('backupSaveFile').hidden = true;
  $('backupLoad').hidden = true;
  $('backupText').value = await backupCode(save);
  $('backupHelp').textContent = 'Copy this code into a note, or save it as a file. Restore it here on any device.';
  $('backupCopy').hidden = false;
  $('backupSaveFile').hidden = false;
};
$('btnRestore').onclick = () => {
  $('backupBox').hidden = false;
  $('backupText').value = '';
  $('backupText').readOnly = false;
  $('backupHelp').textContent = 'Paste a backup code (it starts with LC2: or LC1:). It replaces the progress on this device.';
  $('backupCopy').hidden = true;
  $('backupSaveFile').hidden = true;
  $('backupLoad').hidden = false;
  $('backupLoad').dataset.armed = '';
  $('backupLoad').textContent = 'Load this save';
  $('backupText').focus();
};
$('backupCopy').onclick = async () => {
  const t = $('backupText');
  try {
    await navigator.clipboard.writeText(t.value);
  } catch {
    t.select();
    document.execCommand?.('copy');
  }
  markBackedUp();
  $('backupCopy').textContent = 'Copied';
  setTimeout(() => ($('backupCopy').textContent = 'Copy'), 1600);
};
$('backupSaveFile').onclick = () => {
  const blob = new Blob([$('backupText').value + '\n'], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `late-checkout-backup-${today()}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  markBackedUp();
};
function markBackedUp() {
  save.lastBackup = Date.now();
  persist();
  $('mapBackup').hidden = true;
}
// What to say when a pasted code doesn't load (readBackupCode's problems).
const CODE_PROBLEMS = {
  empty: 'Paste a backup code first.',
  'not-ours': 'That isn’t a Late Checkout backup code. Ours start with LC2: or LC1:.',
  damaged: 'That code is cut off or was changed somewhere. Copy it again, all of it, and paste it here.',
  'cant-open': 'This browser can’t open that code. Update the phone, or restore it on another device.',
  'not-a-save': 'That code doesn’t look like a Late Checkout backup. Check it was copied whole.',
};
$('backupLoad').onclick = async () => {
  const b = $('backupLoad');
  const typed = $('backupText').value;
  const read = await readBackupCode(typed);
  if ($('backupText').value !== typed) return; // changed while it was being read
  const data = read.save;
  if (!data) {
    $('backupHelp').textContent = CODE_PROBLEMS[read.problem] || CODE_PROBLEMS['not-a-save'];
    b.dataset.armed = '';
    b.textContent = 'Load this save';
    return;
  }
  const armed = !!b.dataset.armed;
  if (!sure(b, 'Tap again to replace')) {
    if (!armed) $('backupHelp').textContent = `This backup has ${money(data.cash)} cash and ${Object.keys(data.hotels).length} hotels open.`;
    return;
  }
  // The progress comes from the code; a cloud code never does. A device
  // with a cloud code keeps it, and its switch. One without takes the
  // code's switch ("backup was on") and gets a cloud code of its own with
  // the next copy.
  const myCloud = save.cloud;
  save = data;
  dropShift(); // the shift under way belonged to the progress just replaced
  if (myCloud?.code) save.cloud = { code: myCloud.code, on: myCloud.on, last: myCloud.last, ...(myCloud.at && { at: myCloud.at }) };
  hotelKey = save.hotel && save.hotels[save.hotel] ? save.hotel : 'starlite';
  audio.setEnabled(settings());
  applyComfort();
  persist();
  refreshSettings();
  showSaves('phone'); // stay on the saves page, where the message is
  $('backupHelp').textContent = '';
  $('saveInfo').textContent = 'Backup restored. ' + $('saveInfo').textContent;
};
// Another code in the box: it has to be read, and asked about, again.
$('backupText').oninput = () => {
  $('backupLoad').dataset.armed = '';
  $('backupLoad').textContent = 'Load this save';
};
$('btnReset').onclick = () => {
  if (!sure($('btnReset'), 'Tap again to erase all progress')) return;
  const keep = { ...settings() };
  save = freshSave();
  dropShift();
  save.settings = keep;
  cloudLooked = cloudAhead = false; // what was seen online belonged to the old cloud code
  cloudAt = null;
  hotelKey = 'starlite';
  persist();
  settingsFrom = 'title';
  setState('title');
};
// Comics: every one seen so far can be read again (the opening one always).
const COMICS = [
  ['intro', 'Opening'],
  ['marlow', 'Hotel Marlow'],
  ['stillwater', 'Stillwater'],
  ['larch', 'Larch Ridge'],
  ['grand', 'Grand Tamarack'],
  ['honour-starlite', 'Dolores Finch'],
  ['honour-marlow', 'Abel Marlow'],
  ['honour-stillwater', 'Walt Pedersen'],
  ['honour-larch', 'Greta Lindqvist'],
  ['honour-grand', 'Cornelius Vane'],
  ['boardwalk', 'The Sandpiper'],
  ['honour-boardwalk', 'Ida Wren'],
  ['canyon', 'Red Mesa'],
  ['honour-canyon', 'June Castillo'],
  ['castle', 'Ravenmoor'],
  ['honour-castle', 'Sir Percival'],
  ['treetop', 'Cedar Hollow'],
  ['honour-treetop', 'Hazel Fairweather'], ['ice', 'The Snowglass'], ['honour-ice', 'Eli Northcott'],
  ['ending', 'Ending'],
  // Chapter 2.
  ['letter', 'Rook\u2019s letter'],
  ['riverboat', 'The Marigold Belle'], ['honour-riverboat', 'Captain Ruby'],
  ['grain', 'The Prairie Rose'], ['honour-grain', 'Arnie Lund'],
  ['springs', 'Kettle Creek'], ['honour-springs', 'Opal Strand'],
  ['roundhouse', 'The Turntable'], ['honour-roundhouse', 'Ezra Okafor'],
  ['railway', 'The Bellwether'], ['cup', 'The Cup'], ['honour-railway', 'Delphine Rook'],
  ['ending-2', 'Chapter 2 ending'],
];
function refreshComics(inShift) {
  const box = $('comicList');
  box.innerHTML = '';
  $('comicGroup').hidden = inShift;
  if (inShift) return;
  const seen = save.seen || {};
  for (const [key, label] of COMICS) {
    if (key !== 'intro' && !seen[`story-${key}`]) continue;
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = label;
    b.onclick = () => playStory(key, () => setState('settings'), true); // back to Settings after
    box.appendChild(b);
  }
}
// The tutorial runs on the Starlite's first shift, so replaying it starts that shift.
$('btnTutorialAgain').onclick = () => {
  (save.seen ||= {}).tutorial = [];
  coachStep = null;
  if (isFresh()) return startFresh();
  hotelKey = 'starlite';
  save.hotel = 'starlite';
  persist();
  begin(1, 'campaign');
};

// ------------------------------------------------------------ cloud backup

// Opt-in (since 1.30): once the player switches it on in Settings and there
// is progress worth keeping, the game makes a private cloud code and keeps a
// copy of the save online under it, a few seconds after each change. Typing
// the code into Restore on any device brings the copy back. A save that
// already had a cloud code before 1.30 keeps backing up as it did.
const cloud = () => (save.cloud ||= { code: null, on: false, last: 0 });
let cloudTimer = null;
let cloudDirty = false;
let cloudBusy = false;
let cloudError = '';
let cloudForce = false; // "Back up now" sends even an unchanged save
let cloudLooked = false; // seen the copy online this visit
let cloudAhead = false; // another phone has played on under this code: nothing is sent over its copy
let cloudAt = null; // the service's time on the copy last seen or sent: a copy may only replace that one (0: none there, null: not known)
function cloudSoon() {
  if (!cloudReady || demo || isFresh() || !cloud().on) return;
  if (!cloud().code) cloud().code = newCloudCode();
  cloudDirty = true;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => cloudFlush(false), 4000);
}
async function cloudFlush(leaving) {
  clearTimeout(cloudTimer);
  if (!cloudDirty || !cloud().code || !cloud().on || demo) return;
  if (cloudBusy && !leaving) return void (cloudTimer = setTimeout(() => cloudFlush(false), 3000));
  if (leaving && (!cloudLooked || cloudAhead)) return; // no time to look: the next visit sends it
  cloudDirty = false;
  cloudBusy = true;
  try {
    // Skip the send when nothing changed since the last copy that went
    // through: it saves the server a write and the phone a request.
    const sent = saveFingerprint(save);
    const changed = sent !== cloud().sent || cloudForce;
    // Look before sending, and once a visit: another phone on the same code
    // may have a newer copy up. "Back up now" is the player's say to replace
    // it, but only the copy they had been told about.
    const keep = cloudForce && cloudAhead;
    if (!leaving && (!cloudLooked || (changed && !cloudForce))) {
      try {
        const { copy, at } = await sharedLoad(cloud().code);
        const ahead = copyIsAhead(copy, save);
        if (ahead && (!cloudAhead || at !== cloudAt)) cloudForce = false; // tapped before this one was seen
        cloudAhead = ahead;
        cloudAt = at;
        cloudLooked = true;
      } catch (e) {
        if (changed) throw e;
      }
    }
    if (!changed || (cloudAhead && !keep)) return void (cloudError = '');
    const done = await cloudSend(cloud().code, () => save, cloudAt, { leaving });
    cloudAt = done.at;
    if (done.ahead) { // another phone's copy landed since the look
      cloudAhead = true;
      cloudForce = false;
      return void (cloudError = '');
    }
    cloud().last = done.savedAt;
    cloud().at = done.at || undefined;
    cloud().sent = sent;
    cloudError = '';
    cloudForce = cloudAhead = false;
    writeSave(save);
  } catch (e) {
    cloudDirty = true;
    if (leaving && e.status === 409) { // another copy was there: nothing was written, so look again
      clearTimeout(cloudTimer);
      return void (cloudTimer = setTimeout(() => cloudFlush(false), 4000));
    }
    cloudError = navigator.onLine === false ? 'offline' : 'failed';
    if (!leaving) cloudTimer = setTimeout(() => cloudFlush(false), 30000);
  } finally {
    cloudBusy = false;
    if (state === 'settings') refreshCloud();
  }
}
window.addEventListener('online', () => cloudFlush(false));
cloudReady = true;
// Look at the copy online as the game opens, and send one if this save has
// changed since the last (or that went to the older Worker, before 1.46.0.1).
if (!demo && cloud().on && cloud().code) cloudSoon();

const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  return new Date(t).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
};
function refreshCloud() {
  const c = cloud();
  const code = c.code;
  $('cloudCodeBox').hidden = !code;
  if (code) $('cloudCode').textContent = showCode(code);
  $('cloudOn').checked = c.on;
  $('cloudNow').hidden = isFresh() || !c.on;
  const status = !c.on ? (code ? 'Automatic backup is off.' : 'It’s off until you switch it on.')
    : cloudError === 'offline' ? 'Offline: it will back up when you’re connected again.'
    : cloudError ? 'The last backup didn’t go through. It will try again.'
    : cloudAhead ? 'Another phone has saved a newer game under this code, so this one isn’t being sent. Restore gets the newer game. Back up now replaces it with this one.'
    : c.last ? `Last backed up ${ago(c.last)}.` : isFresh() ? 'It starts once you’ve played a shift.' : 'Backing up…';
  $('cloudInfo').textContent = code
    ? `Your cloud code is below. Keep it somewhere safe, like a note or a screenshot: it’s the only way to bring this save back on a new phone. ${status}`
    : `Keeps a copy of your progress online, so it survives a lost phone or a deleted icon. Only the game's progress and settings are sent, under a private code, with nothing about you. ${status}`;
  drawMenu();
}
$('cloudOn').onchange = () => {
  cloud().on = $('cloudOn').checked;
  persist();
  if (cloud().on) cloudFlush(false);
  refreshCloud();
};
$('cloudNow').onclick = () => {
  cloudForce = true;
  cloudSoon();
  cloudFlush(false);
  $('cloudNow').textContent = 'Backing up…';
  setTimeout(() => ($('cloudNow').textContent = 'Back up now'), 1500);
};
$('cloudCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(showCode(cloud().code)); } catch {}
  $('cloudCopy').textContent = 'Copied';
  setTimeout(() => ($('cloudCopy').textContent = 'Copy'), 1600);
};
$('cloudRestore').onclick = () => {
  $('cloudRestoreBox').hidden = false;
  $('cloudInput').value = '';
  $('cloudHelp').textContent = 'Type the 16-character cloud code from the other device.';
  $('cloudLoad').textContent = 'Find my save';
  $('cloudLoad').dataset.armed = '';
  cloudFound = null;
  $('cloudInput').focus();
};
let cloudFound = null;
$('cloudInput').oninput = () => {
  cloudFound = null;
  $('cloudLoad').dataset.armed = '';
  $('cloudLoad').textContent = 'Find my save';
};
$('cloudLoad').onclick = async () => {
  const b = $('cloudLoad');
  if (cloudFound && b.dataset.armed) {
    if (!sure(b)) return;
    save = cloudFound.save;
    dropShift();
    save.cloud = { code: cloudFound.code, on: true, last: cloudFound.savedAt, ...(!cloudFound.old && cloudFound.at && { at: cloudFound.at }) };
    cloudAhead = false;
    cloudAt = cloudFound.at;
    // This is the copy in the cloud, so there is nothing to send until she
    // plays here. Without this, only opening the game sent it back again, over
    // whatever the other device had saved since.
    if (!cloudFound.old) save.cloud.sent = saveFingerprint(save);
    hotelKey = save.hotel && save.hotels[save.hotel] ? save.hotel : 'starlite';
    audio.setEnabled(settings());
    applyComfort();
    writeSave(save);
    const moveOver = cloudFound.old; // found only on the older Worker: copy it to the shared service
    cloudFound = null;
    $('cloudRestoreBox').hidden = true;
    if (moveOver) cloudSoon();
    refreshSettings();
    showSaves('cloud');
    $('cloudInfo').textContent = 'Save restored from the cloud. ' + $('cloudInfo').textContent;
    return;
  }
  const typed = $('cloudInput').value;
  const code = cleanCode(typed);
  if (!code) {
    $('cloudHelp').textContent = 'A cloud code has 16 letters and numbers, like K7QF-2MXP-9WCD-HT4R.';
    return;
  }
  b.textContent = 'Looking…';
  try {
    const found = await cloudLoad(code);
    if ($('cloudInput').value !== typed) return; // changed while it was being looked up
    const data = found && saveFromData(found.save);
    if (!data) {
      $('cloudHelp').textContent = 'No save was found for that code. Check each character.';
      b.textContent = 'Find my save';
      return;
    }
    cloudFound = { code, save: data, savedAt: found.savedAt, at: found.at, old: !!found.old };
    sure(b, 'Tap to load this save');
    $('cloudHelp').textContent = `Found a save${found.savedAt ? ` from ${ago(found.savedAt)}` : ''}: ${money(data.cash)} cash, ${Object.keys(data.hotels).length} hotels open. Loading it replaces the progress on this device.`;
  } catch {
    $('cloudHelp').textContent = 'Couldn’t reach the cloud. Check the connection and try again.';
    b.textContent = 'Find my save';
  }
};

// ------------------------------------------------------------ loop

// Phones report frame times in whole milliseconds (16 or 17 for a 60 a second
// screen). Fed straight into the fixed 1/60 s sim step, that makes some frames
// run no step and others two, and walking looks jerky. So a frame time that is
// within a hair of a normal screen rate counts as exactly that rate.
const RATES = [60, 120, 30];
function evenPace(dt) {
  for (const hz of RATES) if (Math.abs(dt - 1 / hz) < 0.0012) return 1 / hz;
  return dt;
}

let due = 0, since = 0; // time towards the next picture, and since the last one

// Paint the canvas: the renovation preview, the shift, or the title's hotel.
function paint(dt) {
  if (state === 'renovate' && preview) renderer.draw(preview, ui, 0);
  else if (shift) renderer.draw(shift, ui, state === 'playing' || state === 'closing' ? dt : 0);
  else if (state === 'story' && preview) renderer.draw(preview, { hud: false }, 0); // a hotel's comic, over that hotel
  else renderer.draw(attract, { hud: false }, 0);
  stale = false;
}

function frame(now) {
  requestAnimationFrame(frame); // first, so an error in one frame can't freeze the game for good
  audio.setScene(sceneSound()); // before the music, which keeps the files of the hotel on screen and lets the rest go
  audio.setMusic(musicFor());
  stage.show(sceneFor());
  const dt = evenPace(Math.min(0.1, (now - last) / 1000)) * speed;
  last = now;
  if (state === 'countdown') tickCount(dt / speed);
  if (state === 'closing' && (endLeft -= dt / speed) <= 0) afterEnd();
  if (shift && state === 'playing') {
    // Fast finish: while nobody needs her at the end of a shift, time runs
    // faster (the same sim steps, more of them per frame).
    const k = hurrying(shift) ? RULES.hurry : 1;
    acc += dt * k;
    let n = 0;
    while (acc >= STEP && n++ < 6 * speed * k) {
      if (demo) botTick(shift);
      step(shift, STEP);
      acc -= STEP;
      renderer.takeEvents(shift, shift.events);
      audio.events(shift.events);
      feel.events(shift.events);
      shift.events.length = 0;
      if (k > 1 && !hurrying(shift)) acc = Math.min(acc, STEP); // she's needed again: back to normal time
    }
    holdLeft -= dt;
    if (holdLeft <= 0) holdShift();
    feel.tick(shift);
    ui.tidy(shift);
    coachTick();
    if (shift.phase === 'ended') results();
  }
  // At most 60 pictures a second, like the sim's steps: a 120 a second screen
  // would only get each one twice, for twice the battery.
  due += dt / speed;
  since += dt;
  const painted = stale || (!STILL.includes(state) && due > STEP - 0.003);
  if (painted) {
    paint(since);
    due = Math.max(0, Math.min(due - STEP, STEP));
    since = 0;
  }
  // How smoothly it ran: only pictures painted while a shift is being played count.
  if (!(shift && state === 'playing')) pace.rest();
  else if (painted) pace.frame(now, PAINT_HZ);
  if (fpsBox) showFps(now, painted);
}

// ?fps=1 only: the corner number, from the pictures painted anyway. Behind a
// card or a menu nothing is painted, and it says so instead of waking the canvas.
function showFps(now, painted) {
  let text = '';
  if (painted) {
    const rate = fpsPace.frame(now, PAINT_HZ);
    if (rate) text = `${Math.round(rate)} fps`;
  } else if (STILL.includes(state)) {
    fpsPace.rest();
    text = 'resting';
  }
  if (text && fpsBox.textContent !== text) fpsBox.textContent = text;
}

// A frozen shift drawn behind the title screen.
const attract = createShift({ seed: 'title', roomsPerFloor: HOTELS[hotelKey].roomsPerFloor, hotel: hotelKey, upgrades: hotelSave().upgrades, stations: [] });
for (let i = 0; i < 60 * 9; i++) step(attract, STEP);
attract.events.length = 0;

// Play counts: the first way out of the start screen into play, once a visit.
let gameStarted = false;
const noteStart = (how) => {
  if (gameStarted) return;
  gameStarted = true;
  track('game_started', { how, first: isFresh() });
};
$('btnStart').onclick = () => {
  const held = heldShift();
  noteStart(isFresh() && !held ? 'new' : 'continue');
  if (held) resumeShift(held);
  else if (isFresh()) startFresh();
  else enterRenovate();
};
$('btnReno').onclick = () => enterMap();
$('btnAll').onclick = () => begin(1, 'allGuests');
$('mapDaily').onclick = () => begin(1, 'daily');
$('mapHoliday').onclick = () => begin(1, 'holiday');
$('mapEndless').onclick = () => setState('endless');
$('endlessBack').onclick = () => setState('map');
$('mapSuite').onclick = () => { suiteFrom = 'map'; setState('suite'); };
let bookFrom = 'map'; // the guest book opens from the map or the start screen
$('mapBook').onclick = () => { bookFrom = 'map'; setState('book'); };
$('bookBack').onclick = () => setState(bookFrom);
$('mapTitle').onclick = () => setState('title');
$('suiteBack').onclick = () => setState(suiteFrom);
$('btnHow').onclick = () => { $('howCard').hidden = false; };
$('howClose').onclick = () => { $('howCard').hidden = true; };
// A save that couldn't be read: said once, over the start screen. OK writes
// the blank save, so the next visit has nothing to say.
$('unreadOk').onclick = () => {
  $('unreadCard').hidden = true;
  persist();
};
async function copyDamaged(b) {
  try {
    await navigator.clipboard.writeText(asideSave() || unreadSave());
    b.textContent = 'Copied';
  } catch {
    b.textContent = 'Couldn’t copy';
  }
  setTimeout(() => (b.textContent = 'Copy the damaged save'), 1600);
}
for (const id of ['unreadCopy', 'asideCopy']) $(id).onclick = () => copyDamaged($(id));
$('btnGo').onclick = () => {
  keepFixChoice();
  setState('playing');
};
$('btnBriefBack').onclick = () => (mode === 'campaign' ? enterRenovate(shiftNo) : ((shift = null), setState(homeState())));
$('btnResume').onclick = () => countIn();
// Restart sits beside Settings, so a shift already under way asks twice.
$('btnRestart').onclick = () => {
  const b = $('btnRestart');
  if (shift && shift.t > 10 && !sure(b, 'Tap again')) return;
  begin(shiftNo, mode, true);
};
$('btnQuit').onclick = () => {
  const b = $('btnQuit');
  if (!sure(b, 'Tap again to leave (this shift won’t count)')) return;
  dropShift();
  shift = null;
  setState(homeState());
};
// The Daily Shift's result as a few plain words and the game's address: the
// phone's own share sheet, or copied where there isn't one.
$('btnShare').onclick = async () => {
  const s = shift;
  const how = s.score >= s.expert ? 'Expert shift!' : s.score >= s.goal ? 'Goal met' : 'Goal missed';
  const text = `Late Checkout · Daily Shift, ${dayText(plan.day)}\n${HOTELS[plan.hotel].name}: ${money(s.score)} · ${how}\n${s.stats.served} of ${s.stats.arrivals} guests checked out`;
  const url = 'https://latecheckout.longlight.games/';
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('btnShare').textContent = 'Copied';
  } catch (e) {
    if (e?.name !== 'AbortError') $('btnShare').textContent = 'Couldn’t share'; // closing the sheet isn't a failure
  }
  setTimeout(() => ($('btnShare').textContent = 'Share'), 1600);
};
$('btnHard').onclick = () => {
  settings().hard = true;
  persist();
  $('btnHard').disabled = true;
  $('btnHard').textContent = 'On';
};
$('btnRetry').onclick = () => begin(shiftNo, mode, true);
$('btnNext').onclick = afterResults(() => (mode === 'campaign' ? enterRenovate(nextNo) : begin(nextNo)));
$('btnMenu').onclick = afterResults(() => { shift = null; setState(homeState()); });
$('renoPrev').onclick = () => { shiftNo = Math.max(1, shiftNo - 1); refreshRenoBar(); };
$('renoNext').onclick = () => { shiftNo = Math.min(hotelSave().unlocked, shiftNo + 1); refreshRenoBar(); };
$('renoGo').onclick = () => begin(shiftNo, 'campaign');
$('renoTitle').onclick = () => { preview = null; enterMap(); };

// Auto-pause: the shift stops whenever she might not be looking. That's
// switching apps or locking the phone (hidden), pulling down Control Centre
// or a notification (blur), the page being put away (pagehide), and a phone
// call, Siri or an alarm taking the sound (audio interrupted). Coming back
// shows the pause card; Resume counts in 3, 2, 1.
const autoPause = () => {
  if (state === 'playing' || state === 'countdown') setState('paused');
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPause();
  updateBadge();
});
window.addEventListener('blur', autoPause);
// Held sideways, a card asks her to turn back (index.html #turn, CSS shows
// it). A shift pauses underneath; turning back upright counts it back in,
// unless she paused it herself first.
const sideways = matchMedia('(orientation: landscape) and (max-height: 540px) and (pointer: coarse)');
let turnPaused = false;
const onTurn = () => {
  if (sideways.matches) {
    if (state === 'playing' || state === 'countdown') { autoPause(); turnPaused = true; }
  } else if (turnPaused) {
    turnPaused = false;
    if (state === 'paused') countIn();
  }
};
sideways.addEventListener?.('change', onTurn);
onTurn();
window.addEventListener('pagehide', autoPause);
audio.onInterrupt = autoPause;

// Every button answers with a small sound: the jingle of a room key for a
// card's main button, a lower note for the way back, a soft tap for the rest.
// The shop sheet makes its own.
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('button, summary, .switch');
  if (!b || b.disabled || e.target.matches('.switch input') || b.closest('#sheet, .countdown')) return;
  audio.sfx(b === mainButton() ? 'go' : b === backButton() ? 'back' : 'tap');
}, { capture: true });

// Sound off and on in one tap: the pause card, Settings, the M key and the
// corner of a wide window. The three sliders keep their places.
function setMuted(yes) {
  settings().muted = yes;
  audio.setEnabled(settings());
  persist();
  showSound();
}
function showSound() {
  const off = !!settings().muted;
  for (const b of document.querySelectorAll('[data-mute]')) {
    b.setAttribute('aria-pressed', String(off));
    b.setAttribute('aria-label', off ? 'Turn sound on' : 'Turn sound off');
  }
  $('soundOn').checked = !off;
  drawMenu();
}
for (const b of document.querySelectorAll('[data-mute]')) b.onclick = () => setMuted(!settings().muted);
$('soundOn').onchange = () => setMuted(!$('soundOn').checked);

// Full screen, where the browser has it (not on an iPhone) and the game isn't
// an app of its own already.
const canFill = !!document.fullscreenEnabled && !standalone();
const fillScreen = () => {
  if (!canFill) return;
  (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
};
for (const el of document.querySelectorAll('[data-fill]')) el.hidden = !canFill;
$('btnFill').onclick = fillScreen;
$('fillOn').onchange = fillScreen;
document.addEventListener('fullscreenchange', () => {
  $('fillOn').checked = !!document.fullscreenElement;
  $('btnFill').setAttribute('aria-pressed', String(!!document.fullscreenElement));
});

// The keyboard (js/keys.js): each screen's main button, and its way back.
const MAIN = { title: 'btnStart', brief: 'btnGo', story: 'storyNext', hero: 'heroGo', coach: 'coachGo', paused: 'btnResume', renovate: 'renoGo' };
const BACK = { map: 'mapTitle', endless: 'endlessBack', suite: 'suiteBack', book: 'bookBack', trophies: 'trophyBack', settings: 'settingsBack', brief: 'btnBriefBack', story: 'storySkip', results: 'btnMenu', renovate: 'renoTitle' };
const notice = () => [['howCard', 'howClose'], ['unreadCard', 'unreadOk']].find(([id]) => !$(id).hidden); // the two cards that open over the start screen
function mainButton() {
  const over = notice();
  if (over) return $(over[1]);
  if (shop.open) return null;
  if (state === 'results') return $('resLead').querySelector('button:not([hidden])') || $('btnRetry');
  if (state === 'map') return $('mapPins').querySelector('.here');
  return $(MAIN[state]);
}
function backButton() {
  const over = notice();
  if (over) return $(over[1]);
  if (state === 'settings' && !$('setSaves').hidden) return $('savesBackBtn');
  return shop.open ? null : $(BACK[state]); // the shop closes itself on Esc (js/shop.js)
}
attachKeys({
  ui,
  screen: () => (notice() ? $(notice()[0]) : shop.open ? $('sheet') : state === 'renovate' ? $('renoBar') : document.querySelector('.screen:not([hidden])')),
  main: mainButton,
  back: backButton,
  since: () => shownAt,
  live: () => !notice() && (state === 'playing' || (state === 'renovate' && !shop.open)),
  undo: () => ui.undo(),
  mute: () => setMuted(!settings().muted),
  fullScreen: fillScreen,
  pause: () => {
    if (state === 'playing' || state === 'countdown') setState('paused');
    else if (state === 'paused') countIn();
    else return false;
    return true;
  },
});
showSound();

// A resize wipes the canvas, so it is painted again straight away (not on the
// next frame) and the screen never flashes empty.
const onResize = () => {
  renderer.resize();
  stage.show(sceneFor());
  if (state === 'title') drawStart();
  placeRenoBar();
  shop.place();
  fitMapName();
  paint(0);
};
window.addEventListener('resize', onResize);
new ResizeObserver(onResize).observe(canvas);
onResize();
if (!demo) startAnalytics(() => ({ fps: pace.word() })); // js/analytics.js: the $pageview, then notes as the game is played; on leaving, how smoothly the visit ran
setState('title');
$('boot').remove(); // the opening screen (index.html) hands over to the real one
if (!demo && unreadSave()) $('unreadCard').hidden = false;
track('game_ready', { load_s: Math.round(performance.now() / 100) / 10 }); // the start screen is up, and how long the load took
if (demo) begin(1, location.hash === '#demo-all' ? 'allGuests' : 'campaign');
requestAnimationFrame(frame);
startPwa();
updateBadge();
// The Supporter answer: the studio block's line, and a redraw of anything
// showing Bo or the Longlight cardigan when it changes.
function showSupporter() {
  const yes = supporter.yes();
  $('supporterYes').hidden = !yes;
  $('supporterSignIn').hidden = yes;
  $('titleSupYes').hidden = !yes;
}
showSupporter();
supporter.on((yes) => {
  setSupporter(yes);
  showSupporter();
  if (!$('title').hidden) drawStart();
  redraw();
});
if (!demo) supporter.check();
// The canvas draws its words in Jost. Ask for every cut it uses up front,
// and paint again when they arrive, so no screen is left in the stand-in font.
if (document.fonts) {
  for (const cut of ['700', '800']) document.fonts.load(`${cut} 20px Jost`).then(redraw).catch(() => {});
  document.fonts.ready.then(redraw).catch(() => {});
}
