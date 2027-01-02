// Anonymous play counts (1.46.0.0, Kelbo, 11 December 2026), copied from
// Prairie Engine Works' app/analytics.js.
//
// Kelbo wants to see how the game is really played: where people start, how
// far they get and where they stop. This file sends short anonymous notes to
// PostHog (the studio's analytics service, stored in the United States) in
// its cookieless mode: nothing is stored on the phone for it, no id is made
// here, and PostHog throws the IP address away and tells visits apart with a
// code that changes every day. There is no SDK: each batch of notes is one
// small POST this file builds itself, so what leaves the phone is exactly
// what is written here. No screen recordings, no autocapture.
//
// What a note may carry: its name, the game version, seconds played, the
// kind of device and a few plain facts about what just happened (the mode,
// the hotel, the shift, goal met, how smoothly it ran). clean() lets through numbers, true or
// false and short plain words only. Never a save, a backup or cloud code,
// the player's name or anything typed, and never an id.
//
// Off on itch.io (onItch), off on any address but latecheckout.longlight.games
// (a local copy, a preview), and off when the player switches Play counts off
// in Settings, Help and about. That choice lives in late-checkout-analytics on
// this phone, holding "off" only while it is off: it is not part of the save,
// so it is never in a backup code or the cloud copy.
//
// How smoothly it ran (1.53.1.0, Kelbo, 2 January 2027): shift_finished and
// $pageleave also carry fps, one word: "smooth", "okay" or "slow". createPace()
// works it out from the pictures the game painted anyway during a shift,
// against the 60 a second it means to paint. Only the word leaves the phone:
// no frame count, no rate, nothing about the device.
//
//   startAnalytics(leave) once at start (not in #demo): listeners, then $pageview;
//                         leave() gives the facts for $pageleave
//   createPace()          counts painted pictures a second, and says the word
//   track(name, props)    queue a note (sent 1.5 s later, several at once)
//   playCountsOn() / playCountsPref() / setPlayCounts(on)   the Settings switch
//
// The studio's privacy page (https://longlight.games/privacy.html) says all
// of this in plain words: keep the two in step.
import { VERSION } from './version.js';

const TOKEN = 'phc_pu8YscfDveLzvjrL9YFFZUVsnMKpKj5unJZwBQKvpbAP'; // PostHog's public project token: it can only send notes, never read them
const URL_IN = 'https://us.i.posthog.com/i/v0/e/';
export const LIVE_HOST = 'latecheckout.longlight.games';
export const PLAY_COUNTS_KEY = 'late-checkout-analytics';
const WAIT = 1500; // notes go out together 1.5 s after the first
const MAX = 400;   // at most 400 a visit, so a loop can't flood the free plan
const EVENT = /^\$?[a-z_]{1,32}$/;

const queue = [];
const t0 = Date.now();
let sent = 0;
let timer = 0;
let base = null;
let started = false;
let choice = ''; // this visit's switch, in case storage is blocked

/** True on an itch.io copy (the game's page there, or its file host). */
export const onItch = (host) => /(^|\.)(itch\.zone|itch\.io|hwcdn\.net)$/.test(String(host || ''));

function storage() { try { return globalThis.localStorage || null; } catch (e) { return null; } }
/** "off" once the player has switched Play counts off on this phone, else "on". */
export function playCountsPref(store = storage()) {
  try { return store && store.getItem(PLAY_COUNTS_KEY) === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; }
}
/** Notes go only from the live address, never from itch.io, and only while the switch is On. */
export function playCountsOn(host = globalThis.location?.hostname, pref = choice || playCountsPref()) {
  return host === LIVE_HOST && !onItch(host) && pref !== 'off';
}
/** The Settings switch: On removes the key (nothing stored while on); Off stores "off" and drops what is waiting. */
export function setPlayCounts(on, store = storage()) {
  if (onItch(globalThis.location?.hostname)) return;
  choice = on ? 'on' : 'off';
  if (!on) queue.length = 0;
  try {
    if (on) store?.removeItem(PLAY_COUNTS_KEY);
    else store?.setItem(PLAY_COUNTS_KEY, 'off');
  } catch (e) { /* storage blocked: the choice lasts this visit only */ }
}

/** Only plain facts leave: a finite number, true or false, or a short word of letters, digits, spaces and . : + - _ */
export function clean(p) {
  const o = {};
  if (!p || typeof p !== 'object') return o;
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (!/^[a-z_]{1,24}$/.test(k)) continue;
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) o[k] = v;
    else if (typeof v === 'string' && /^[\w .:+-]{1,40}$/.test(v)) o[k] = v;
  }
  return o;
}
export const eventName = (name) => typeof name === 'string' && EVENT.test(name);

// An address with everything after the path cut off, so nothing in a query or a # can ride along.
function bare(u) { try { const x = new URL(u); return x.origin + x.pathname; } catch (e) { return ''; } }

// The facts every note shares, worked out once: where the game is, the kind of device, how it was reached.
function baseFacts() {
  if (base) return base;
  const ua = navigator.userAgent || '';
  const ref = bare(document.referrer);
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  let pwa = false;
  try { pwa = !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) {}
  base = {
    distinct_id: '$posthog_cookieless', $cookieless_mode: true, $process_person_profile: false, $lib: 'longlight-lite', token: TOKEN, // cookieless: PostHog makes the daily code itself
    $host: location.host, $pathname: location.pathname, $current_url: location.origin + location.pathname,
    $raw_user_agent: ua, $timezone: tz, $browser_language: navigator.language || '', // PostHog needs the browser's own description to make the daily code, then drops it
    $device_type: /iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'Mobile' : 'Desktop',
    $os: /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chrome OS' : /Mac OS X/.test(ua) ? 'Mac OS X' : /Linux/.test(ua) ? 'Linux' : '',
    $browser: /Edg\//.test(ua) ? 'Microsoft Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '',
    $screen_width: screen.width, $screen_height: screen.height, $viewport_width: innerWidth, $viewport_height: innerHeight,
    $referrer: ref || '$direct', $referring_domain: ref ? new URL(ref).hostname : '$direct',
    site: LIVE_HOST, version: VERSION, pwa,
  };
  return base;
}

function send(beacon) {
  clearTimeout(timer);
  timer = 0;
  if (!queue.length) return;
  const body = JSON.stringify({ api_key: TOKEN, batch: queue.splice(0), sent_at: new Date().toISOString() });
  try {
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon(URL_IN, new Blob([body], { type: 'text/plain' })); return; } // the page is going away: a beacon outlives it
    fetch(URL_IN, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit' }).catch(() => {});
  } catch (e) { /* offline or blocked: the notes are dropped, never kept */ }
}

/** Queue a note. Does nothing before startAnalytics, off the live address, on itch, or with the switch Off. */
export function track(name, props) {
  try {
    if (!started || !playCountsOn() || sent >= MAX || !eventName(name)) return;
    sent++;
    const p = Object.assign(clean(props), baseFacts());
    p.played_s = Math.round((Date.now() - t0) / 1000);
    queue.push({ event: name, properties: p, timestamp: new Date().toISOString() });
    if (!timer) timer = setTimeout(send, WAIT);
  } catch (e) { /* a note is never worth an error */ }
}

// ---- how smoothly it ran

/** The word for a rate as a share of what the game meant to paint: 85% and up is smooth, 55% and up okay, less is slow. */
export const paceWord = (share) => (share >= 0.85 ? 'smooth' : share >= 0.55 ? 'okay' : 'slow');
const PACE_MIN = 5; // fewer one-second samples than this say nothing
const tally = () => ({ bins: new Uint32Array(101), n: 0 }); // how many seconds ran at each per cent of the target

// The middle (median) second of a tally, as a word; nothing when there were too few.
function tallyWord(t) {
  if (t.n < PACE_MIN) return undefined;
  let seen = 0;
  for (let pc = 0; pc <= 100; pc++) if ((seen += t.bins[pc]) * 2 >= t.n) return paceWord(pc / 100);
}

/**
 * Counts the pictures main.js paints during a shift, one second at a time.
 * It has no clock or timer of its own: it only hears about pictures the game
 * painted anyway, so it costs a few sums and never keeps a resting screen awake.
 *   frame(now, target)  a picture was painted at `now` ms, when the game meant to
 *                       paint `target` a second; gives that second's rate when one ends, else 0
 *   rest()              play stopped (a pause, a card, a menu): the second under way is dropped
 *   newLap()            a shift starts: word(true) counts from here
 *   word(lap)           "smooth", "okay" or "slow" for the visit (or the lap); undefined under five seconds
 */
export function createPace() {
  const visit = tally();
  let lap = tally();
  let from = 0, at = -Infinity, frames = 0;
  return {
    frame(now, target) {
      let rate = 0;
      if (!(now - at <= 1000)) { from = now; frames = 0; } // the first picture, or the first after a rest or a long stall
      else if (++frames && now - from >= 1000) {
        rate = (frames * 1000) / (now - from);
        const pc = Math.max(0, Math.min(100, Math.floor((100 * rate) / target)));
        visit.bins[pc]++; visit.n++; lap.bins[pc]++; lap.n++;
        from = now; frames = 0;
      }
      at = now;
      return rate;
    },
    rest() { at = -Infinity; },
    newLap() { lap = tally(); },
    word(ofLap) { return tallyWord(ofLap ? lap : visit); },
  };
}

/** Once, at start: a tap on a Support Longlight link, sending as the game is put away, and the $pageview. leave() gives $pageleave its facts. */
export function startAnalytics(leave) {
  if (started || typeof document === 'undefined') return;
  started = true;
  document.addEventListener('click', (e) => {
    const a = e.target?.closest?.('a[href^="https://longlight.games/support"]');
    if (a) track('support_tapped', { from: a.closest('section.screen')?.id || 'page' }); // pause, results or settings
  }, true);
  // A phone often never says goodbye: send what is waiting whenever the game is put away.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(true); });
  window.addEventListener('pagehide', () => {
    let facts;
    try { facts = leave && leave(); } catch (e) { /* the note goes without them */ }
    track('$pageleave', facts);
    send(true);
  });
  track('$pageview', {});
}
