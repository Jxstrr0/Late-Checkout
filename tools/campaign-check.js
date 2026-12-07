// Plays the whole campaign start to finish with human-like bots
// (tools/human-bot.js), the way a player would: every shift on its fixed
// seed, retried until the goal is met (up to a limit), cash banked and spent
// on upgrades between shifts, the save written and read back after every
// shift. Then the Holiday Shift, the Daily Shift and endless mode.
//
//   node tools/campaign-check.js                 (casual, decent and good)
//   node tools/campaign-check.js casual          (one skill level)
//   node tools/campaign-check.js casual --runs 5 (5 careers, mean attempts)
//   HARD=1 node tools/campaign-check.js          (every shift on Hard mode)
//
// It reports, per shift, how many tries the goal took, the best score as a
// share of the goal, walkouts, and cash. Any thrown error or save that does
// not survive a round trip stops the run. Not shipped with the game.
import { roomIdsOf } from '../js/layout.js';
import assert from 'node:assert/strict';
import { step, hurrying } from '../js/sim.js';
import { startShift } from '../js/shift.js';
import { HOTELS, HOTEL_KEYS, UPGRADES, HOLIDAY, ENDLESS_LEVELS } from '../js/config.js';
import { campaignPlan, dailyPlan, endlessPlan, holidayPlan } from '../js/generator.js';
import { nextPrice, buy, forSale } from '../js/upgrades.js';
import { freshSave, loadSave, writeSave, recordShift, recordStats, recordDaily, recordEndless, recordHoliday, modesUnlocked } from '../js/save.js';
import { earnTrophies, TROPHIES } from '../js/trophies.js';
import { makeHuman, SKILLS } from './human-bot.js';

const args = process.argv.slice(2);
const runsAt = args.indexOf('--runs');
const RUNS = runsAt >= 0 ? Number(args[runsAt + 1]) : 1;
const skills = args.filter((a, i) => SKILLS[a] && args[i - 1] !== '--runs');
const MAX_TRIES = 10;
const COSMETIC_SHARE = Number(process.env.COSMETIC ?? 0.3); // share of each shift's cash spent on looks instead of upgrades
const HARD = !!process.env.HARD; // play every campaign shift on Hard mode
const DT = 1 / 60;
const DAY = '2026-12-20';

// A tiny localStorage stand-in for the save round trip.
const storage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

// One shift, the way main.js runs it: fixed steps, and the fast finish runs
// RULES.hurry steps per frame (same rules, so the same result).
export function playShift(plan, skill, seed) {
  const s = startShift(plan);
  const human = makeHuman(skill, seed);
  let frames = 0;
  while (s.phase === 'running') {
    const n = hurrying(s) ? 4 : 1;
    for (let i = 0; i < n && s.phase === 'running'; i++) {
      human.tick(s);
      step(s, DT);
      s.events.length = 0;
    }
    if (++frames > 60 * 60 * 30) throw new Error(`shift never ended: ${plan.hotel} ${plan.shiftNo ?? plan.mode} (t=${s.t.toFixed(0)})`);
  }
  return s;
}

// Upgrades worth buying in this hotel right now, cheapest first.
function shopping(save, hotelKey) {
  const u = save.hotels[hotelKey].upgrades;
  const h = HOTELS[hotelKey];
  const rooms = roomIdsOf(h);
  const opts = [];
  for (const kind of ['shoes', 'lobby', 'elevator', 'cart', 'kitchen', 'porter']) {
    if (!forSale(kind, hotelKey)) continue;
    const p = nextPrice(u, kind, undefined, hotelKey);
    if (p != null) opts.push({ kind, price: p });
  }
  for (const id of h.boarded) {
    const p = nextPrice(u, 'room', id, hotelKey);
    if (p != null) opts.push({ kind: 'room', id, price: p });
  }
  for (const id of rooms) {
    const p = nextPrice(u, 'star', id, hotelKey);
    if (p != null) opts.push({ kind: 'star', id, price: p });
  }
  return opts.sort((a, b) => a.price - b.price);
}

function spend(save, hotelKey, budget) {
  let cash = save.cash;
  let u = save.hotels[hotelKey].upgrades;
  let left = budget;
  const bought = [];
  for (;;) {
    const opt = shopping({ ...save, hotels: { ...save.hotels, [hotelKey]: { ...save.hotels[hotelKey], upgrades: u } } }, hotelKey).find((o) => o.price <= Math.min(cash, left));
    if (!opt) break;
    const r = buy(cash, u, opt.kind, opt.id, hotelKey);
    if (!r.ok) break;
    left -= cash - r.cash;
    cash = r.cash;
    u = r.upgrades;
    bought.push(opt.id ? `${opt.kind}:${opt.id}` : opt.kind);
  }
  const next = structuredClone(save);
  next.cash = cash;
  next.hotels[hotelKey].upgrades = u;
  return { save: next, bought };
}

function roundTrip(save) {
  const st = storage();
  assert.ok(writeSave(save, st), 'save could not be written');
  const back = loadSave(st);
  assert.deepEqual(back, save, 'save changed on a write and read back');
  return back;
}

function bank(save, s, day = DAY) {
  save = recordStats(save, s, day);
  save = earnTrophies(save, s, day).save;
  return roundTrip(save);
}

function career(skill, run) {
  let save = freshSave();
  const rows = [];
  let budget = 0; // cash set aside for upgrades
  for (const hotelKey of HOTEL_KEYS) {
    if (!save.hotels[hotelKey]) break;
    save.hotel = hotelKey;
    for (let n = 1; n <= HOTELS[hotelKey].shifts; n++) {
      let tries = 0, best = null, met = false;
      while (!met && tries < MAX_TRIES) {
        tries++;
        const plan = campaignPlan(hotelKey, n, save.hotels[hotelKey].upgrades);
        if (HARD) plan.hard = true;
        const s = playShift(plan, skill, `${run}-${hotelKey}-${n}-${tries}`);
        const r = recordShift(save, hotelKey, n, s, HOTELS[hotelKey].shifts);
        save = bank(r.save, s);
        budget += Math.max(0, s.score) * (1 - COSMETIC_SHARE);
        met = r.met;
        if (!best || s.score > best.score) best = { score: s.score, goal: s.goal, expert: s.expert, walk: s.stats.walkouts, arrivals: s.stats.arrivals, served: s.stats.served, t: s.t, length: plan.length, curve: plan.curve, special: plan.special, stars: s.stats.stars };
      }
      const sp = spend(save, hotelKey, budget);
      budget -= save.cash - sp.save.cash;
      save = roundTrip(sp.save);
      rows.push({ hotelKey, n, tries, met, ...best, cash: save.cash, bought: sp.bought });
      if (!met) return { save, rows, stuck: `${hotelKey} ${n}` };
    }
  }
  return { save, rows, stuck: null };
}

const pct = (a, b) => `${Math.round((a / b) * 100)}%`;

if (import.meta.url === `file://${process.argv[1]}`) for (const skill of skills.length ? skills : Object.keys(SKILLS)) {
  const all = [];
  let last;
  for (let run = 0; run < RUNS; run++) {
    last = career(skill, run);
    all.push(last);
  }
  console.log(`\n=== ${skill} (${RUNS} career${RUNS > 1 ? 's' : ''}, ${Math.round(COSMETIC_SHARE * 100)}% of cash on looks${HARD ? ', Hard mode' : ''}) ===`);
  console.log('shift            curve       special          tries  best/goal  expert?  out/arr  time   cash after');
  const byShift = new Map();
  for (const c of all) for (const r of c.rows) {
    const k = `${r.hotelKey} ${r.n}`;
    if (!byShift.has(k)) byShift.set(k, []);
    byShift.get(k).push(r);
  }
  for (const [k, rs] of byShift) {
    const r = rs[rs.length - 1];
    const tries = rs.reduce((t, x) => t + x.tries, 0) / rs.length;
    const ratio = rs.reduce((t, x) => t + x.score / x.goal, 0) / rs.length;
    const failed = rs.filter((x) => !x.met).length;
    console.log(`${k.padEnd(16)} ${r.curve.padEnd(11)} ${(r.special || '').padEnd(16)} ${tries.toFixed(1).padStart(5)}  ${(Math.round(ratio * 100) + '%').padStart(9)}  ${(rs.filter((x) => x.score >= x.expert).length + '/' + rs.length).padStart(7)}  ${(r.walk + '/' + r.arrivals).padStart(7)}  ${Math.round(r.t)}/${r.length}s  $${r.cash}${failed ? `  STUCK in ${failed}` : ''}`);
  }
  const stuck = all.filter((c) => c.stuck).map((c) => c.stuck);
  console.log(stuck.length ? `Stuck: ${stuck.join(', ')}` : `Every career cleared all ${HOTEL_KEYS.reduce((n, k) => n + HOTELS[k].shifts, 0)} shifts.`);
  const save = last.save;
  console.log(`Gold keys ${save.keys}, trophies ${Object.keys(save.trophies || {}).length} of ${TROPHIES.length}: ${Object.keys(save.trophies || {}).join(' ')}`);
  console.log(`Upgrades at the end: ${HOTEL_KEYS.map((k) => `${k} ${JSON.stringify(save.hotels[k]?.upgrades)}`).join('\n  ')}`);

  // The extra modes, on the finished save.
  if (modesUnlocked(save)) {
    let s = playShift(holidayPlan(), skill, `${skill}-holiday`);
    let r = recordHoliday(save, s.score, s.score >= s.goal, HOLIDAY.gifts);
    let x = bank(r.save, s);
    console.log(`Holiday Shift: ${s.score} vs goal ${s.goal} (${pct(s.score, s.goal)}), ${s.stats.walkouts} out, gift ${r.gift}`);
    const holidayTries = [];
    for (let i = 0; i < 6; i++) { const h = playShift(holidayPlan(), skill, `${skill}-holiday-${i}`); holidayTries.push(pct(h.score, h.goal)); }
    console.log(`  six more tries: ${holidayTries.join(' ')}`);
    for (const d of ['2026-12-20', '2026-12-25', '2027-01-01']) {
      const dp = dailyPlan(new Date(`${d}T12:00:00`));
      s = playShift(dp, skill, `${skill}-${d}`);
      x = bank(recordDaily(x, dp.day, s.score).save, s, d);
      console.log(`Daily ${d} (${dp.curve}): ${s.score} vs goal ${s.goal} (${pct(s.score, s.goal)}), ${s.stats.walkouts} out`);
    }
    // Endless: one run on every board, in the player's own renovated hotels.
    for (const k of HOTEL_KEYS) {
      if (!save.hotels[k]?.cleared) continue;
      const ends = [];
      for (const l of ENDLESS_LEVELS) {
        s = playShift(endlessPlan(k, save.hotels[k].upgrades, `${skill}-end-${k}-${l}`, l), skill, `${skill}-end-${k}-${l}`);
        x = bank(recordEndless(x, k, l, s.score, Math.round(s.t)).save, s);
        ends.push(`${Math.round(s.t)}s/$${s.score}`);
      }
      console.log(`Endless ${k} (off, high, peak): ${ends.join(', ')}`);
    }
  }
}
