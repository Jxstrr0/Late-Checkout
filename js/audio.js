// Audio: one looping music track per hotel plus sound effects, no voices
// (design doc), and a quiet ambience loop under each hotel's music.
//
// Music and ambience are recorded files in audio/ (made with ElevenLabs,
// see CREDITS.md), in three versions per hotel: audio/music-<hotel>.mp3,
// music-<hotel>-2.mp3 and music-<hotel>-3.mp3, likewise amb-. Each version
// plays a few times round, then a longer crossfade moves to the next, round
// and round, so a long session doesn't hear the same tune for ever. Only the
// version playing and the one after it are kept decoded, to spare memory.
// Settings can switch versions off (settings.mute, ids like "music-marlow-2");
// a hotel with every version of a kind switched off plays them all. Every loop seam is a
// short crossfade so it never clicks. If a file can't
// load (offline on first visit, say), the old synthesised tune below plays
// instead. Sound effects are still synthesised with the Web Audio API.
// Browsers only allow sound after a tap, so unlock() is called from the
// first pointer press.
//
// A few hotels have extra recorded sounds (December 2026, same ElevenLabs
// models): the Larch's gondola hum and lobby fire as layers whose loudness
// follows the scene (setScene, called each frame by main.js), short
// recorded effects (audio/sfx-<hotel>-<name>.mp3) for the Grand's brass lift
// and the guests of honour, each with a synthesised stand-in until it loads,
// and Gala night's own music and party ("gala" in TRACKS, config.js).
// Chapter 2 (the River Road) adds the same for its five hotels, plus
// Delphine Rook's theme and the Cup Final crowd ("rook" in TRACKS) on the
// Cup Final, and her coach horn and trick sting.

import { TRACKS as NAMES } from './config.js';

// Bus levels. The files are loudness-matched when they're made (music at
// -16 LUFS, ambience at -30; see CREDITS.md), so these set the mix, measured
// in an offline render: music about -30 LUFS so the synth effects' peaks sit
// on top of it, ambience about 9 dB under the music. The ambience follows
// the Music toggle.
const LEVELS = { master: 1, music: 0.2, amb: 0.4, synth: 0.18, sfx: 1 };
// Seconds of overlap at each loop seam, and at a flip between versions.
const XFADE = { music: 3, amb: 2 };
const FLIP_FADE = { music: 6, amb: 5 };
// Times round before flipping: about 2.5 minutes of each, both kinds.
const PASSES = { music: 2, amb: 5 };
// Version n of a kind for a key: no suffix, then -2, -3. How many each key
// has comes from its names in TRACKS (three for a hotel, fewer for Gala night).
const suffix = (n) => (n > 1 ? `-${n}` : '');
const countOf = (kind, key) => NAMES[key]?.[kind]?.length || 3;
const fileFor = (kind, key, n = 1) => `audio/${kind}-${key}${suffix(n)}.mp3`;

// Looping layers over a hotel's ambience, at a level the scene sets.
export const LAYERS = {
  larch: { fire: 'audio/loop-larch-fire.mp3', gondola: 'audio/loop-larch-gondola.mp3' },
  boardwalk: { fireworks: 'audio/loop-boardwalk-fireworks.mp3' }, // Fireworks night only
  canyon: { rally: 'audio/loop-canyon-rally.mp3' }, // Car rally only
  castle: { joust: 'audio/loop-castle-joust.mp3' }, // Jousting tournament only
  treetop: { windstorm: 'audio/loop-treetop-windstorm.mp3' }, // Windstorm only
  ice: { festival: 'audio/loop-ice-festival.mp3' }, // Ice festival only
  riverboat: { regatta: 'audio/loop-riverboat-regatta.mp3' }, // Paddle regatta only
  grain: { harvest: 'audio/loop-grain-harvest.mp3' }, // Harvest only
  springs: { mud: 'audio/loop-springs-mud.mp3' }, // Mud bath day only
  roundhouse: { fair: 'audio/loop-roundhouse-fair.mp3' }, // Railway fair only
};
// The special day a layer belongs to. The Larch's two play every day.
export const LAYER_DAY = { fireworks: 'fireworks', rally: 'carRally', joust: 'jousting', windstorm: 'windstorm', festival: 'iceFestival', regatta: 'regatta', harvest: 'harvest', mud: 'mudBath', fair: 'railwayFair' };
// Recorded short effects, by name: the file and its level against the
// synthesised effects (the files peak at -3 dBFS).
export const SAMPLES = {
  neon: { file: 'audio/sfx-starlite-neon.mp3', vol: 0.5 }, // Dolores Finch arrives: the old sign flickers on
  deskBell: { file: 'audio/sfx-marlow-bell.mp3', vol: 0.45 }, // Abel Marlow arrives: his brass desk bell
  reel: { file: 'audio/sfx-stillwater-reel.mp3', vol: 0.5 }, // Walt Pedersen arrives: a cast and a splash
  clunk: { file: 'audio/sfx-larch-clunk.mp3', vol: 0.35 }, // the gondola's grip over a tower
  cableBell: { file: 'audio/sfx-larch-bell.mp3', vol: 0.8 }, // Greta Lindqvist arrives
  gate: { file: 'audio/sfx-grand-gate.mp3', vol: 0.4 }, // the brass lift's scissor gate
  liftDing: { file: 'audio/sfx-grand-ding.mp3', vol: 0.25 }, // and its bell at each stop
  fanfare: { file: 'audio/sfx-grand-fanfare.mp3', vol: 0.45 }, // Cornelius Vane arrives
  flash: { file: 'audio/sfx-grand-flash.mp3', vol: 0.9 }, // and writes his review
  whistle: { file: 'audio/sfx-boardwalk-whistle.mp3', vol: 0.4 }, // Ida Wren arrives
  sweep: { file: 'audio/sfx-boardwalk-sweep.mp3', vol: 0.5 }, // sand swept out of a room
  star: { file: 'audio/sfx-canyon-star.mp3', vol: 0.4 }, // June Castillo arrives
  nugget: { file: 'audio/sfx-canyon-nugget.mp3', vol: 0.45 }, // the Prospector's gold nugget
  ghost: { file: 'audio/sfx-castle-ghost.mp3', vol: 0.45 }, // Sir Percival arrives
  owl: { file: 'audio/sfx-treetop-owl.mp3', vol: 0.45 }, // Hazel Fairweather arrives
  creak: { file: 'audio/sfx-treetop-creak.mp3', vol: 0.35 }, // Maggie steps onto the rope bridge
  globe: { file: 'audio/sfx-ice-globe.mp3', vol: 0.45 }, // Eli Northcott arrives
  whoosh: { file: 'audio/sfx-ice-whoosh.mp3', vol: 0.4 }, // Maggie rides an ice slide
  // Chapter 2, the River Road.
  rbWhistle: { file: 'audio/sfx-riverboat-whistle.mp3', vol: 0.4 }, // Captain Ruby arrives
  chuteDrop: { file: 'audio/sfx-riverboat-chute.mp3', vol: 0.45 }, // a parcel down the supply chute
  grainBell: { file: 'audio/sfx-grain-bell.mp3', vol: 0.45 }, // Arnie arrives
  spout: { file: 'audio/sfx-grain-spout.mp3', vol: 0.4 }, // Maggie rides the grain spout
  stones: { file: 'audio/sfx-springs-stones.mp3', vol: 0.5 }, // Opal arrives
  zip: { file: 'audio/sfx-springs-zip.mp3', vol: 0.4 }, // Maggie rides a zip line
  trainWhistle: { file: 'audio/sfx-roundhouse-whistle.mp3', vol: 0.4 }, // Ezra arrives
  tubeSend: { file: 'audio/sfx-roundhouse-tube.mp3', vol: 0.45 }, // a capsule up the mail tube
  rookHorn: { file: 'audio/sfx-rook-horn.mp3', vol: 0.45 }, // Delphine Rook's green coach
  rookTrick: { file: 'audio/sfx-rook-trick.mp3', vol: 0.45 }, // one of her tricks
};
// Which hotel's lobby each effect belongs to, so it is loaded there.
export const SAMPLES_OF = { starlite: ['neon'], marlow: ['deskBell'], stillwater: ['reel'], larch: ['clunk', 'cableBell'], grand: ['gate', 'liftDing', 'fanfare', 'flash'], boardwalk: ['whistle', 'sweep'], canyon: ['star', 'nugget'], castle: ['ghost'], treetop: ['owl', 'creak'], ice: ['globe', 'whoosh'],
  riverboat: ['rbWhistle', 'chuteDrop', 'rookHorn', 'rookTrick'], grain: ['grainBell', 'spout', 'rookHorn', 'rookTrick'], springs: ['stones', 'zip', 'rookHorn', 'rookTrick'], roundhouse: ['trainWhistle', 'tubeSend', 'rookHorn', 'rookTrick'], railway: ['tubeSend', 'zip', 'rookHorn', 'rookTrick'] };

// Synthesised fallback tracks, used only when a hotel's music file fails.

// Each hotel's fallback: tempo, key (MIDI root), scale, chord roots by bar,
// and the lead's timbre.
const TRACKS = {
  starlite: { bpm: 96, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 5, 3, 4], lead: 'triangle', swing: 0.12 }, // roadside A, easy shuffle
  marlow: { bpm: 104, root: 55, scale: [0, 2, 3, 7, 10], chords: [0, 3, 5, 4], lead: 'square', swing: 0.18 }, // downtown, a little jazzy
  stillwater: { bpm: 80, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 4, 5, 3], lead: 'sine', swing: 0 }, // calm lake
  larch: { bpm: 90, root: 52, scale: [0, 2, 4, 5, 7, 9], chords: [0, 5, 3, 4], lead: 'triangle', swing: 0.08 }, // mountain air
  grand: { bpm: 100, root: 58, scale: [0, 2, 4, 7, 9, 11], chords: [0, 3, 4, 5], lead: 'sine', swing: 0.1 }, // ballroom
  gala: { bpm: 112, root: 58, scale: [0, 2, 4, 7, 9, 11], chords: [0, 5, 3, 4], lead: 'sine', swing: 0.14 }, // Gala night at the Grand
  boardwalk: { bpm: 108, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 0], lead: 'triangle', swing: 0.06 }, // beach surf
  canyon: { bpm: 92, root: 52, scale: [0, 3, 5, 7, 10], chords: [0, 3, 4, 0], lead: 'triangle', swing: 0.1 }, // desert twang
  castle: { bpm: 96, root: 50, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 3, 4], lead: 'square', swing: 0 }, // harpsichord minuet
  treetop: { bpm: 92, root: 55, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 0], lead: 'triangle', swing: 0.06 }, // woodland folk
  ice: { bpm: 84, root: 62, scale: [0, 2, 4, 7, 9, 11], chords: [0, 5, 3, 4], lead: 'sine', swing: 0 }, // music box waltz
  riverboat: { bpm: 104, root: 55, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 0], lead: 'triangle', swing: 0.16 }, // riverboat banjo
  grain: { bpm: 94, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 3, 4, 0], lead: 'triangle', swing: 0.08 }, // prairie folk
  springs: { bpm: 76, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 5, 3, 4], lead: 'sine', swing: 0 }, // spa calm
  roundhouse: { bpm: 112, root: 53, scale: [0, 2, 4, 5, 7, 9], chords: [0, 3, 4, 0], lead: 'square', swing: 0.14 }, // ragtime
  railway: { bpm: 118, root: 58, scale: [0, 2, 4, 7, 9, 11], chords: [0, 5, 3, 4], lead: 'sine', swing: 0.16 }, // big band
  rook: { bpm: 108, root: 50, scale: [0, 2, 3, 5, 7, 10], chords: [0, 5, 3, 4], lead: 'square', swing: 0.12 }, // Rook's sly theme
};
// Major-scale degrees used for chord roots.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export function createAudio() {
  let ctx = null;
  let master, under, musicBus, ambBus, synthBus, sfxBus;
  const loops = { music: null, amb: null }; // the playing file loops
  const buffers = new Map(); // file path -> Promise of AudioBuffer (or null)
  const tokens = { music: 0, amb: 0 }; // bump on every restart, so slow loads can't start late
  const on = { musicVol: 0.8, ambVol: 0.7, sfxVol: 0.9 }; // 0 to 1 each
  let track = null;
  let trackKey = null;
  let nextNote = 0;
  let step = 0;
  let timer = null;
  let seed = 1;
  let sceneHotel = null; // the hotel on screen (the music may be Gala night's)
  const layers = {}; // name -> { gain, loop } for the playing hotel's layers
  let layersFor = null;
  const samples = {}; // effect name -> AudioBuffer once loaded
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = LEVELS.master;
      master.connect(ctx.destination);
      under = bus(1); // the music goes through here, so duck() can dip it
      musicBus = bus(0, under);
      ambBus = bus(0);
      synthBus = bus(0, under);
      sfxBus = bus(0);
      setEnabled(on);
      if (trackKey) startHotel(trackKey);
      if (sceneHotel) startScene(sceneHotel);
      // iOS stops the sound for a phone call, Siri or an alarm ("interrupted").
      // Tell the game, so it can pause the shift.
      ctx.onstatechange = () => {
        if (ctx.state === 'interrupted' && api.onInterrupt) api.onInterrupt();
      };
    }
    // Suspended by the browser, or interrupted by a call: start again on a tap.
    if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
  }

  // Hush everything while the game is in a background tab, as the old
  // synthesised music did by itself; carry on where it left off on return.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume().catch(() => {});
  });

  function bus(level, to = master) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(to);
    return g;
  }

  // A single enveloped tone.
  function tone(bus, { f, t = ctx.currentTime, dur = 0.2, type = 'sine', vol = 0.3, attack = 0.005, slide = 0, filter = 0 }) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = filter;
      o.connect(lp);
      node = lp;
    }
    node.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // A short burst of filtered noise (whooshes, thuds, brushes).
  function noise(bus, { t = ctx.currentTime, dur = 0.2, vol = 0.2, freq = 1200, q = 0.8, type = 'bandpass' }) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = type;
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(t);
  }

  // ------------------------------------------------------------ music files

  // Fetch and decode a file once; null if it can't be had. The callback form
  // of decodeAudioData is used because older iPhones lack the promise form.
  function load(path) {
    if (!buffers.has(path)) {
      buffers.set(
        path,
        fetch(path)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
          .then((data) => new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)))
          .catch(() => null),
      );
    }
    return buffers.get(path);
  }

  // Equal-power fade curves, so a crossfade doesn't dip in the middle.
  const CURVE = 32;
  const fadeIn = new Float32Array(CURVE).map((_, i) => Math.sin((i / (CURVE - 1)) * Math.PI / 2));
  const fadeOut = new Float32Array(CURVE).map((_, i) => Math.cos((i / (CURVE - 1)) * Math.PI / 2));

  // Play a hotel's versions on repeat. Each copy starts a few seconds
  // before the last one ends and the two crossfade. A version plays
  // `passes` times round, then a longer crossfade moves to the next one,
  // which loads while the current one plays (if it isn't ready yet, the
  // current one simply goes round again). The next copy is always queued a
  // whole copy ahead, so a throttled background tab can't leave a gap.
  function loopVersions(paths, ids, first, out, { xf, flip, passes }) {
    const gain = ctx.createGain();
    gain.connect(out);
    const playing = new Set();
    let alive = true;
    let at = first; // index into paths of the version playing
    let buffer = null; // the playing version's AudioBuffer, set by begin()
    let upcoming = null; // { at, buffer } once the next version has loaded
    let round = 0;
    let start = ctx.currentTime + 0.05;
    let fadeInLen = 0;

    // Load the next version that works, skipping any that fail.
    function preload(from, tries = paths.length - 1) {
      if (tries <= 0) return;
      const j = (from + 1) % paths.length;
      const path = paths[j];
      load(path).then((b) => {
        if (!alive || !paths.includes(path)) return; // switched off meanwhile
        if (b) upcoming = { at: paths.indexOf(path), buffer: b };
        else preload(paths.indexOf(path), tries - 1);
      });
    }

    const queue = () => {
      while (alive && start < ctx.currentTime + buffer.duration) {
        // Decide what follows this copy, which sets how long its fade-out is.
        round++;
        let next = null;
        if (upcoming && round >= passes) {
          next = upcoming;
          upcoming = null;
          round = 0;
        }
        const nextBuffer = next ? next.buffer : buffer;
        const fadeOutLen = Math.min(next ? flip : xf, buffer.duration / 4, nextBuffer.duration / 4);
        const end = start + buffer.duration;
        const src = ctx.createBufferSource();
        const g = ctx.createGain();
        src.buffer = buffer;
        src.connect(g);
        g.connect(gain);
        g.gain.setValueCurveAtTime(fadeIn, start, fadeInLen);
        g.gain.setValueCurveAtTime(fadeOut, end - fadeOutLen, fadeOutLen);
        src.start(start);
        src.stop(end + 0.05);
        playing.add(src);
        src.onended = () => playing.delete(src);
        start = end - fadeOutLen;
        fadeInLen = fadeOutLen;
        if (next) {
          // Let the old version go (the copy already queued keeps its own
          // reference until it ends) and start loading the one after.
          buffers.delete(paths[at]);
          at = next.at;
          buffer = next.buffer;
          preload(at);
        }
      }
    };

    return {
      current: () => ids[at],
      // New list of versions that still holds the one playing.
      retarget(newPaths, newIds) {
        for (const path of paths) if (!newPaths.includes(path) && path !== paths[at]) buffers.delete(path);
        at = newIds.indexOf(ids[at]);
        paths = newPaths;
        ids = newIds;
        upcoming = null;
        round = 0;
        if (paths.length > 1) preload(at);
      },
      begin(b) {
        buffer = b;
        fadeInLen = Math.min(xf, b.duration / 4);
        if (paths.length > 1) preload(at);
        queue();
        this.timer = setInterval(queue, 1000);
      },
      stop(fade = 0.8) {
        alive = false;
        clearInterval(this.timer);
        gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
        setTimeout(() => {
          for (const src of playing) src.stop();
          gain.disconnect();
        }, fade * 1000 + 200);
      },
    };
  }

  // Swap to a hotel's music and ambience, fading the old ones out.
  function startHotel(key) {
    stopSynth();
    // Keep only this hotel's files in memory: a decoded track is ~25 MB.
    // (The hotel on screen keeps its layers and effects too: on Gala night
    // the music is the gala's, the lift is still the Grand's.)
    const ours = new RegExp(`-(${[key, sceneHotel].filter(Boolean).join('|')})(-\\w+)?\\.mp3$`);
    for (const path of buffers.keys()) if (!key || !ours.test(path)) buffers.delete(path);
    for (const kind of ['music', 'amb']) startKind(kind, key);
  }

  // Start one kind (music or amb) for a hotel from a random allowed version.
  function startKind(kind, key) {
    const mine = ++tokens[kind];
    loops[kind]?.stop();
    loops[kind] = null;
    if (kind === 'music') stopSynth();
    silent[kind] = !on[VOLUME[kind]];
    if (!key || silent[kind]) return; // nothing is fetched for a sound that is off
    const ids = allowed(kind, key); // version numbers, 1 to 3
    playingFor[kind] = ids.join('');
    const paths = ids.map((n) => fileFor(kind, key, n));
    // Start on a random version, so coming back to a hotel isn't always the same.
    const first = Math.floor(Math.random() * ids.length);
    const opts = { xf: XFADE[kind], flip: FLIP_FADE[kind], passes: PASSES[kind] };
    // Try the starting version, then the others in turn, until one loads.
    const tryFrom = (n) => {
      if (n >= paths.length) {
        if (mine === tokens[kind] && kind === 'music') startTrack(key);
        return;
      }
      const at = (first + n) % paths.length;
      load(paths[at]).then((b) => {
        if (mine !== tokens[kind]) return; // changed again while this loaded
        if (!b) return tryFrom(n + 1);
        const loop = loopVersions(paths, ids, at, kind === 'music' ? musicBus : ambBus, opts);
        loops[kind] = loop;
        loop.begin(b);
      });
    };
    tryFrom(0);
  }

  // Settings switched versions on or off: carry on with the one playing if
  // it's still allowed (just changing what comes next), else fade to another.
  function retune() {
    if (!trackKey) return;
    for (const kind of ['music', 'amb']) {
      const ids = allowed(kind, trackKey);
      if (silent[kind] || !playingFor[kind] || ids.join('') === playingFor[kind]) continue; // not started, or no change
      playingFor[kind] = ids.join('');
      const loop = loops[kind];
      const paths = ids.map((n) => fileFor(kind, trackKey, n));
      if (loop && ids.includes(loop.current())) loop.retarget(paths, ids);
      else startKind(kind, trackKey);
    }
  }

  // The versions of a kind a hotel may play, as numbers from 1: all but the
  // switched-off ones, or all of them if every one is off.
  function allowed(kind, key) {
    const all = Array.from({ length: countOf(kind, key) }, (_, i) => i + 1);
    const mute = Array.isArray(on.mute) ? on.mute : [];
    const left = all.filter((n) => !mute.includes(`${kind}-${key}-${n}`));
    return left.length ? left : all;
  }
  const playingFor = { music: '', amb: '' }; // allowed versions when each started
  const VOLUME = { music: 'musicVol', amb: 'ambVol' };
  const silent = { music: false, amb: false }; // not started, as its volume was 0

  // Which version of each is playing now (1 to 3, or null), for Settings.
  function nowPlaying() {
    return { hotel: trackKey, music: loops.music?.current() ?? null, amb: loops.amb?.current() ?? null };
  }

  function setMusic(key) {
    if (key === trackKey) return;
    trackKey = key;
    if (ctx) startHotel(key);
  }

  // ------------------------------------------------------------ scene sounds

  // Each frame main.js says which hotel is on screen and how it looks:
  // { hotel, busy (0 to 1, how full the lobby is), gondola (the Larch
  // cabin's x, or null when it is parked with motion off) }.
  let lastGondola = null;
  function setScene(sc = {}) {
    const hotel = sc.hotel || null;
    if (hotel !== sceneHotel) {
      sceneHotel = hotel;
      lastGondola = null;
      if (ctx) startScene(hotel);
    }
    if (!ctx || ctx.state !== 'running') return;
    startLayers(sc.special);
    const now = ctx.currentTime;
    if (layers.fire) {
      // The lobby fire: low when the lobby is quiet, up to full as it fills.
      layers.fire.gain.gain.setTargetAtTime(0.3 + 0.7 * Math.max(0, Math.min(1, sc.busy || 0)), now, 1.2);
    }
    if (layers.fireworks) {
      // Fireworks over the sea, only on Fireworks night.
      layers.fireworks.gain.gain.setTargetAtTime(sc.fireworks ? 0.9 : 0, now, 1.5);
    }
    // Engines on the road on Car rally day, and the tournament field on
    // Jousting day.
    if (layers.rally) layers.rally.gain.gain.setTargetAtTime(sc.special === 'carRally' ? 0.8 : 0, now, 1.5);
    if (layers.joust) layers.joust.gain.gain.setTargetAtTime(sc.special === 'jousting' ? 0.8 : 0, now, 1.5);
    // The wind in the treetops on Windstorm day, and the festival out on
    // the ice on Ice festival day.
    if (layers.windstorm) layers.windstorm.gain.gain.setTargetAtTime(sc.special === 'windstorm' ? 0.8 : 0, now, 1.5);
    if (layers.festival) layers.festival.gain.gain.setTargetAtTime(sc.special === 'iceFestival' ? 0.8 : 0, now, 1.5);
    // The River Road's big days: the paddle regatta, the harvest, mud bath
    // day and the railway fair.
    if (layers.regatta) layers.regatta.gain.gain.setTargetAtTime(sc.special === 'regatta' ? 0.8 : 0, now, 1.5);
    if (layers.harvest) layers.harvest.gain.gain.setTargetAtTime(sc.special === 'harvest' ? 0.8 : 0, now, 1.5);
    if (layers.mud) layers.mud.gain.gain.setTargetAtTime(sc.special === 'mudBath' ? 0.8 : 0, now, 1.5);
    if (layers.fair) layers.fair.gain.gain.setTargetAtTime(sc.special === 'railwayFair' ? 0.8 : 0, now, 1.5);
    if (layers.gondola) {
      // The cable hums all the time, a little louder while the cabin
      // crosses over the hotel.
      const x = sc.gondola;
      const near = x == null ? 0 : Math.max(0, 1 - Math.abs(x - 195) / 230);
      layers.gondola.gain.gain.setTargetAtTime(0.22 + 0.3 * near, now, 0.8);
      // A clunk as the grip rolls over each tower.
      if (x != null && lastGondola != null && x > lastGondola && x - lastGondola < 20) {
        for (const px of sc.pylons || []) if (lastGondola < px && x >= px) sfx('clunk');
      }
      lastGondola = x;
    }
  }

  // Start the layers the hotel on screen needs now, silent until setScene
  // raises them: a special day's only on that day, and none with Hotel
  // sounds at 0.
  function startLayers(special) {
    if (!on.ambVol) return;
    for (const [name, path] of Object.entries(LAYERS[layersFor] || {})) {
      if (layers[name] || (LAYER_DAY[name] && LAYER_DAY[name] !== special)) continue;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ambBus);
      const layer = (layers[name] = { gain, loop: null });
      load(path).then((b) => {
        if (!b || layers[name] !== layer) return; // failed, or the hotel changed meanwhile
        layer.loop = loopVersions([path], [1], 0, gain, { xf: XFADE.amb, flip: FLIP_FADE.amb, passes: Infinity });
        layer.loop.begin(b);
      });
    }
  }

  // The hotel on screen changed: let its layers go and load the new one's
  // recorded effects.
  function startScene(hotel) {
    if (layersFor !== hotel) {
      for (const name of Object.keys(layers)) {
        layers[name].loop?.stop(1.5);
        delete layers[name];
      }
      layersFor = hotel;
    }
    for (const name of SAMPLES_OF[hotel] || []) {
      if (samples[name]) continue;
      load(SAMPLES[name].file).then((b) => {
        if (b) samples[name] = b;
      });
    }
  }

  // Play a recorded effect if it has loaded; false if not (the caller then
  // plays its synthesised stand-in).
  function sample(name, delay = 0) {
    const b = samples[name];
    if (!b) return false;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    src.buffer = b;
    g.gain.value = SAMPLES[name].vol;
    src.connect(g);
    g.connect(sfxBus);
    src.start(ctx.currentTime + delay);
    return true;
  }

  // ------------------------------------------------------------ synthesised fallback

  function stopSynth() {
    clearInterval(timer);
    timer = null;
    track = null;
  }

  function startTrack(key) {
    track = TRACKS[key] || TRACKS.starlite;
    seed = [...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647 || 1;
    step = 0;
    nextNote = ctx.currentTime + 0.1;
    clearInterval(timer);
    timer = setInterval(schedule, 25);
  }

  // Eighth notes, scheduled a little ahead of the clock.
  function schedule() {
    if (!track || ctx.state !== 'running') return;
    const eighth = 60 / track.bpm / 2;
    while (nextNote < ctx.currentTime + 0.15) {
      playStep(step, nextNote + (step % 2 ? track.swing * eighth : 0), eighth);
      nextNote += eighth;
      step = (step + 1) % 64; // 8 bars of 8 eighths
    }
  }

  function playStep(i, t, eighth) {
    const bar = Math.floor(i / 8) % track.chords.length;
    const chordRoot = track.root + MAJOR[track.chords[bar] % 7];
    const beat = i % 8;
    // Pad on the bar: a soft triad.
    if (beat === 0) {
      for (const iv of [0, 4, 7]) tone(synthBus, { f: midi(chordRoot + iv), t, dur: eighth * 7.5, type: 'triangle', vol: 0.05, attack: 0.25, filter: 1400 });
    }
    // Bass on beats one and three, a fifth on the and of two.
    if (beat === 0 || beat === 4) tone(synthBus, { f: midi(chordRoot - 12), t, dur: eighth * 1.6, type: 'sine', vol: 0.22 });
    if (beat === 3) tone(synthBus, { f: midi(chordRoot - 5), t, dur: eighth * 0.9, type: 'sine', vol: 0.14 });
    // Brushed hat on the off-beats.
    if (beat % 2 === 1) noise(synthBus, { t, dur: 0.05, vol: 0.05, freq: 7000, q: 0.6, type: 'highpass' });
    // Lead: a seeded pentatonic line, repeated every eight bars.
    if (rand() < (beat % 2 ? 0.28 : 0.55)) {
      const deg = track.scale[Math.floor(rand() * track.scale.length)];
      const oct = rand() < 0.25 ? 12 : 0;
      tone(synthBus, { f: midi(track.root + 12 + deg + oct), t, dur: eighth * (rand() < 0.3 ? 2 : 1), type: track.lead, vol: track.lead === 'square' ? 0.035 : 0.08, filter: 2600 });
    }
    if (i === 63) seed = [...trackKey].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647 || 1; // loop the same line
  }

  // ------------------------------------------------------------ effects

  const SFX = {
    arrive: () => { tone(sfxBus, { f: 1318, dur: 0.5, vol: 0.12 }); tone(sfxBus, { f: 988, t: ctx.currentTime + 0.12, dur: 0.6, vol: 0.12 }); }, // door chime
    room: () => tone(sfxBus, { f: 523, dur: 0.12, type: 'triangle', vol: 0.18, slide: 1.5 }),
    match: () => [784, 988, 1175, 1568].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.05, dur: 0.25, type: 'triangle', vol: 0.12 })),
    pop: () => tone(sfxBus, { f: 880, dur: 0.12, type: 'triangle', vol: 0.12 }),
    tip: () => [1319, 1760].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.07, dur: 0.3, type: 'square', vol: 0.06, filter: 3000 })), // coins
    chain: () => tone(sfxBus, { f: 660, dur: 0.18, type: 'triangle', vol: 0.14, slide: 1.6 }),
    fast: () => tone(sfxBus, { f: 1568, dur: 0.15, type: 'sine', vol: 0.12 }),
    request: () => tone(sfxBus, { f: 740, dur: 0.1, type: 'sine', vol: 0.1 }),
    ring: () => { tone(sfxBus, { f: 2093, dur: 0.6, vol: 0.12 }); tone(sfxBus, { f: 2637, dur: 0.5, vol: 0.06 }); }, // desk bell
    walkout: () => tone(sfxBus, { f: 220, dur: 0.5, type: 'sawtooth', vol: 0.08, slide: 0.5, filter: 900 }),
    discard: () => noise(sfxBus, { dur: 0.22, vol: 0.25, freq: 900 }),
    queueFull: () => tone(sfxBus, { f: 150, dur: 0.18, type: 'square', vol: 0.06, filter: 700 }),
    fizzle: () => tone(sfxBus, { f: 300, dur: 0.12, type: 'sine', vol: 0.08, slide: 0.7 }),
    ding: () => tone(sfxBus, { f: 1760, dur: 0.7, vol: 0.12 }), // kitchen pass
    breakdown: () => { noise(sfxBus, { dur: 0.25, vol: 0.3, freq: 300, q: 2 }); tone(sfxBus, { f: 110, dur: 0.3, type: 'square', vol: 0.05, filter: 500 }); },
    fixed: () => [523, 784].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.08, dur: 0.18, type: 'triangle', vol: 0.12 })),
    coffee: () => noise(sfxBus, { dur: 0.4, vol: 0.12, freq: 2500, q: 0.4 }),
    // The laundry press: a hiss of steam going in, and a soft bell when done.
    pressIn: () => noise(sfxBus, { dur: 0.5, vol: 0.14, freq: 3200, q: 0.5 }),
    pressed: () => { noise(sfxBus, { dur: 0.3, vol: 0.1, freq: 3200, q: 0.5 }); tone(sfxBus, { f: 1397, t: ctx.currentTime + 0.15, dur: 0.6, vol: 0.1 }); },
    flicker: () => [0, 0.1, 0.25].forEach((d) => noise(sfxBus, { t: ctx.currentTime + d, dur: 0.06, vol: 0.2, freq: 4000 })),
    critic: (e) => (e.swing >= 0 ? SFX.match() : SFX.walkout()),
    delight: () => [988, 1319, 1568].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.06, dur: 0.3, vol: 0.1 })),
    end: () => [523, 659, 784, 1047].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.12, dur: 0.5, type: 'triangle', vol: 0.14 })),
    // The score passing the goal, then expert: a rising run that lands on a
    // held chord, with a low note under it.
    goal: () => { [523, 659, 784].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.08, dur: 0.25, type: 'triangle', vol: 0.15 })); [262, 1047, 1319].forEach((f) => tone(sfxBus, { f, t: ctx.currentTime + 0.26, dur: 0.9, type: 'triangle', vol: 0.12 })); },
    expert: () => { [659, 784, 988, 1175].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.07, dur: 0.25, type: 'triangle', vol: 0.15 })); [196, 1319, 1568, 1976].forEach((f) => tone(sfxBus, { f, t: ctx.currentTime + 0.3, dur: 1.3, type: 'triangle', vol: 0.11 })); [2637, 3136].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + 0.42 + i * 0.1, dur: 0.6, vol: 0.05 })); },
    tick: () => tone(sfxBus, { f: 1046, dur: 0.05, type: 'triangle', vol: 0.1 }), // the last seconds
    roomTaken: () => SFX.fizzle(), // a guest dropped on a room that can't take them
    tap: () => tone(sfxBus, { f: 1200, dur: 0.04, type: 'sine', vol: 0.05 }),
    // Menus: a room key's jingle on a card's main button, a low note going back.
    go: () => [2349, 3136, 2794].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.045, dur: 0.22, type: 'triangle', vol: 0.05 })),
    back: () => tone(sfxBus, { f: 620, dur: 0.07, type: 'sine', vol: 0.07, slide: 0.8 }),
    // A job tapped in: a soft note, one step up a scale for each job already
    // waiting. And a guest lifted out of the lobby line.
    queued: (e) => tone(sfxBus, { f: [523, 587, 659, 784, 880, 1047][Math.min(5, (e.n || 1) - 1)], dur: 0.09, type: 'triangle', vol: 0.09 }),
    pickUp: () => tone(sfxBus, { f: 440, dur: 0.08, type: 'sine', vol: 0.09, slide: 1.4 }),
    // Bo Berry, the hotel dog, when he is patted: two small rising yips.
    bo: () => [740, 932].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.12, dur: 0.09, type: 'triangle', vol: 0.13, slide: 1.35 })),
    // A star guest's big tip: a bright little run of chimes on top of the coins.
    star: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + 0.1 + i * 0.06, dur: 0.4, vol: 0.09 })),
    // Recorded hotel effects, each with a synthesised stand-in for before
    // its file has loaded (or if it can't).
    neon: () => sample('neon') || [0, 0.12].forEach((d) => noise(sfxBus, { t: ctx.currentTime + d, dur: 0.05, vol: 0.1, freq: 3000, q: 1 })),
    deskBell: () => sample('deskBell') || [0, 0.3].forEach((d) => tone(sfxBus, { f: 2093, t: ctx.currentTime + d, dur: 0.6, vol: 0.07 })),
    reel: () => sample('reel') || noise(sfxBus, { t: ctx.currentTime + 0.6, dur: 0.3, vol: 0.12, freq: 900, q: 0.7 }),
    clunk: () => sample('clunk') || tone(sfxBus, { f: 90, dur: 0.18, type: 'triangle', vol: 0.08, filter: 400 }),
    cableBell: () => sample('cableBell') || [0, 0.32].forEach((d) => { tone(sfxBus, { f: 1175, t: ctx.currentTime + d, dur: 0.7, vol: 0.12 }); tone(sfxBus, { f: 2350, t: ctx.currentTime + d, dur: 0.4, vol: 0.04 }); }),
    gate: () => sample('gate') || noise(sfxBus, { dur: 0.12, vol: 0.12, freq: 2600, q: 3 }),
    liftDing: () => sample('liftDing') || tone(sfxBus, { f: 1568, dur: 0.6, vol: 0.06 }),
    fanfare: () => sample('fanfare') || [523, 659, 784, 1047].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.11, dur: i === 3 ? 0.7 : 0.16, type: 'sawtooth', vol: 0.05, filter: 2400 })),
    flash: () => sample('flash', 0.25) || noise(sfxBus, { t: ctx.currentTime + 0.25, dur: 0.3, vol: 0.2, freq: 5000, q: 0.5 }),
    whistle: () => sample('whistle') || [0, 0.22].forEach((d) => tone(sfxBus, { f: 2700, t: ctx.currentTime + d, dur: 0.14, type: 'sine', vol: 0.06 })),
    swept: () => sample('sweep') || [0, 0.18, 0.36].forEach((d) => noise(sfxBus, { t: ctx.currentTime + d, dur: 0.14, vol: 0.12, freq: 3800, q: 0.6 })),
    // (June's own key: 'star' is the star guest's chime above.)
    comet: () => sample('star') || [1568, 2093, 2637, 3136].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.07, dur: 0.4, type: 'sine', vol: 0.04 })),
    nugget: () => sample('nugget') || tone(sfxBus, { f: 2349, dur: 0.3, type: 'triangle', vol: 0.08 }),
    ghost: () => sample('ghost') || tone(sfxBus, { f: 330, dur: 1.1, type: 'sine', vol: 0.06, filter: 900 }),
    owl: () => sample('owl') || [0, 0.45].forEach((d) => tone(sfxBus, { f: 392, t: ctx.currentTime + d, dur: 0.35, type: 'sine', vol: 0.06, slide: 0.85 })),
    bridge: () => sample('creak') || tone(sfxBus, { f: 140, dur: 0.3, type: 'triangle', vol: 0.05, slide: 1.3, filter: 600 }),
    globe: () => sample('globe') || [1568, 1976, 2349].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.12, dur: 0.5, type: 'sine', vol: 0.05 })),
    // Rides: the Snowglass slides whoosh, the grain spout rattles, a zip line zings.
    slide: (e) => (e.via === 'spout' ? sample('spout') : e.via === 'zip' ? sample('zip') : sample('whoosh')) || noise(sfxBus, { dur: 0.6, vol: 0.12, freq: 1800, q: 0.6 }),
    // Chapter 2. Guests of honour first.
    rbWhistle: () => sample('rbWhistle') || [0, 0.4].forEach((d) => tone(sfxBus, { f: 466, t: ctx.currentTime + d, dur: 0.35, type: 'sawtooth', vol: 0.04, filter: 1400 })),
    grainBell: () => sample('grainBell') || [0, 0.25].forEach((d) => tone(sfxBus, { f: 1760, t: ctx.currentTime + d, dur: 0.5, vol: 0.07 })),
    stones: () => sample('stones') || [0, 0.15].forEach((d) => noise(sfxBus, { t: ctx.currentTime + d, dur: 0.05, vol: 0.14, freq: 2200, q: 2 })),
    trainWhistle: () => sample('trainWhistle') || tone(sfxBus, { f: 587, dur: 0.8, type: 'sawtooth', vol: 0.04, filter: 1600 }),
    // The shortcuts: a parcel down the supply chute, a capsule up the mail
    // tube (and a soft pop when it lands, or a fizzle when nobody wanted it),
    // and clearing a jam.
    chute: () => sample('chuteDrop') || noise(sfxBus, { dur: 0.4, vol: 0.12, freq: 700, q: 0.8 }),
    tube: () => sample('tubeSend') || noise(sfxBus, { dur: 0.5, vol: 0.1, freq: 2400, q: 0.6 }),
    tubeIn: () => tone(sfxBus, { f: 1046, dur: 0.12, type: 'sine', vol: 0.06 }),
    tubeMiss: () => tone(sfxBus, { f: 300, dur: 0.12, type: 'sine', vol: 0.08, slide: 0.7 }),
    unjam: () => noise(sfxBus, { dur: 0.15, vol: 0.12, freq: 1200, q: 2 }),
    // Delphine Rook: her coach's horn when she arrives, when her coach waits
    // for a tired party and when it parks across the door; a sly sting for
    // her other tricks. A poached party leaves like a walkout.
    rookHorn: () => sample('rookHorn') || [0, 0.25].forEach((d) => tone(sfxBus, { f: 392, t: ctx.currentTime + d, dur: 0.18, type: 'square', vol: 0.04, filter: 1200 })),
    coach: () => SFX.rookHorn(),
    trick: (e) => (e.trick === 'truck' ? SFX.rookHorn() : sample('rookTrick') || [659, 622, 587].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.12, dur: 0.12, type: 'triangle', vol: 0.07 }))),
    poached: () => SFX.walkout(),
  };

  function sfx(name, e = {}) {
    if (!ctx || on.sfxVol <= 0 || ctx.state !== 'running' || !SFX[name]) return;
    SFX[name](e);
  }

  // Sim events to sounds, at most a few per frame.
  function events(list) {
    let n = 0;
    for (const e of list) {
      if (n > 3) break;
      let name = null;
      if (e.kind === 'pop') name = e.nugget ? 'nugget' : e.tip ? 'tip' : e.chain ? 'chain' : e.fast ? 'fast' : null;
      // A guest of honour's own entrance: Dolores to the old sign buzzing on,
      // Abel to his desk bell, Walt to a cast and a splash, Greta to a
      // cable-car bell, Vane to a fanfare, Ida Wren to her lifeguard's
      // whistle, June to a twinkle, Sir Percival to a ghostly whoo, Hazel to an owl's
      // hoot, Eli to a shaken snow globe; on the River Road Captain Ruby to
      // a steam whistle, Arnie to a grain bell, Opal to river stones, Ezra
      // to a train whistle and Delphine Rook to her coach's horn.
      else if (e.kind === 'arrive' && e.honour) name = { starlite: 'neon', marlow: 'deskBell', stillwater: 'reel', larch: 'cableBell', grand: 'fanfare', boardwalk: 'whistle', canyon: 'comet', castle: 'ghost', treetop: 'owl', ice: 'globe', riverboat: 'rbWhistle', grain: 'grainBell', springs: 'stones', roundhouse: 'trainWhistle', railway: 'rookHorn' }[e.honour] || 'arrive';
      // The Grand's brass lift: the gate clacks shut as it sets off, and at
      // each stop the bell dings and the gate clacks open.
      else if (e.kind === 'lift') {
        if (sceneHotel === 'grand') {
          if (e.stop) sfx('liftDing');
          sfx('gate');
        }
        continue;
      }
      else if (SFX[e.kind]) name = e.kind;
      else if (e.kind === 'served' || e.kind === 'garment') name = 'pop';
      else if (e.kind === 'undo') name = 'tap';
      else if (e.kind === 'refuse') name = 'fizzle'; // the bin won't take a guest's garment or bag
      if (name) {
        sfx(name, e);
        n++;
      }
      // Cornelius Vane's verdict comes with a photographer's flash.
      if (e.kind === 'critic' && e.honour === 'grand') sfx('flash');
    }
  }

  function setEnabled(next) {
    Object.assign(on, next);
    if (on.muted) Object.assign(on, { musicVol: 0, ambVol: 0, sfxVol: 0 }); // all sound off; the sliders keep their places in the save
    if (!ctx) return;
    // A version was switched on or off for the hotel playing: start it again
    // with the new set (it fades over, so turning off the one playing works).
    retune();
    for (const kind of ['music', 'amb']) if (silent[kind] && on[VOLUME[kind]]) startKind(kind, trackKey); // turned up from 0
    // Volumes are heard on a curve, so the slider's middle sounds like the middle.
    const v = (x) => Math.max(0, Math.min(1, x)) ** 2;
    musicBus.gain.setTargetAtTime(LEVELS.music * v(on.musicVol), ctx.currentTime, 0.1);
    ambBus.gain.setTargetAtTime(LEVELS.amb * v(on.ambVol), ctx.currentTime, 0.1);
    synthBus.gain.setTargetAtTime(LEVELS.synth * v(on.musicVol), ctx.currentTime, 0.1);
    sfxBus.gain.setTargetAtTime(LEVELS.sfx * v(on.sfxVol), ctx.currentTime, 0.05);
  }

  // Dip the music under a big moment for a while, then let it back up.
  function duck(secs) {
    if (!ctx) return;
    const g = under.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.35, t, 0.04);
    g.setTargetAtTime(1, t + secs, 0.35);
  }

  const api = { unlock, duck, setMusic, setScene, sfx, events, setEnabled, nowPlaying, state: on, onInterrupt: null };
  return api;
}
