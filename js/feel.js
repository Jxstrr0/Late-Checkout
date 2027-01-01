// What a big moment feels like: a sound, a small shake of the picture, a
// phone buzz and the music dipping under it. Looks and sound only; the rules
// never read any of it. Numbers are FEEL in config.js.
import { FEEL } from './config.js';

// Which line the score is over: 0 none, 1 the goal, 2 expert.
export const tierOf = (s) => (s.goal == null || s.endless ? 0 : s.score >= s.expert ? 2 : s.score >= s.goal ? 1 : 0);
// The whole second of the closing countdown, or 0 when it isn't on.
export const closing = (s) => (!s.endless && s.phase === 'running' && s.clock > 0 && s.clock <= FEEL.lastSeconds ? Math.ceil(s.clock) : 0);

export function createFeel({ audio, renderer, settings, buzz = (p) => globalThis.navigator?.vibrate?.(p) }) {
  let tier = 0, second = 0;
  function moment(kind) {
    const f = FEEL.moments[kind];
    if (!f) return;
    if (f.sound) audio.sfx(f.sound);
    if (f.duck) audio.duck(f.duck);
    if (!settings().motion) return; // Motion off: no shake, no buzz
    if (f.shake) renderer.shake(f.shake);
    if (f.buzz && settings().sfxVol > 0 && !settings().muted) buzz(f.buzz);
  }
  return {
    moment,
    // A shift starting, or picked up again: lines already passed stay quiet.
    reset(s) { tier = tierOf(s); second = closing(s); },
    events(list) { for (const e of list) moment(e.kind); },
    // After each frame's steps: the goal and expert lines (once each a shift,
    // however the score wobbles) and a tick for each of the last seconds.
    tick(s) {
      const t = tierOf(s);
      if (t > tier) { tier = t; moment(t === 2 ? 'expert' : 'goal'); }
      const c = closing(s);
      if (c && c !== second) audio.sfx('tick');
      second = c;
    },
  };
}
