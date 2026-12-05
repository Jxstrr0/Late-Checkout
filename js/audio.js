// Audio: one looping music track per hotel plus sound effects, no voices
// (design doc), and a quiet ambience loop under each hotel's music.
//
// Music and ambience are recorded files in audio/ (made with ElevenLabs,
// see CREDITS.md): audio/music-<hotel>.mp3 and audio/amb-<hotel>.mp3. They
// loop with a short crossfade so the seam never clicks. If a file can't
// load (offline on first visit, say), the old synthesised tune below plays
// instead. Sound effects are still synthesised with the Web Audio API.
// Browsers only allow sound after a tap, so unlock() is called from the
// first pointer press.

// Bus levels. The files are loudness-matched when they're made (music at
// -16 LUFS, ambience at -30; see CREDITS.md), so these set the mix, measured
// in an offline render: music about -30 LUFS so the synth effects' peaks sit
// on top of it, ambience about 9 dB under the music. The ambience follows
// the Music toggle.
const LEVELS = { master: 1, music: 0.2, amb: 0.4, synth: 0.18, sfx: 1 };
const XFADE = { music: 3, amb: 2 }; // seconds of overlap at each loop seam
const fileFor = (kind, key) => `audio/${kind}-${key}.mp3`;

// Synthesised fallback tracks, used only when a hotel's music file fails.

// Each hotel's fallback: tempo, key (MIDI root), scale, chord roots by bar,
// and the lead's timbre.
const TRACKS = {
  starlite: { bpm: 96, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 5, 3, 4], lead: 'triangle', swing: 0.12 }, // roadside A, easy shuffle
  marlow: { bpm: 104, root: 55, scale: [0, 2, 3, 7, 10], chords: [0, 3, 5, 4], lead: 'square', swing: 0.18 }, // downtown, a little jazzy
  stillwater: { bpm: 80, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 4, 5, 3], lead: 'sine', swing: 0 }, // calm lake
  larch: { bpm: 90, root: 52, scale: [0, 2, 4, 5, 7, 9], chords: [0, 5, 3, 4], lead: 'triangle', swing: 0.08 }, // mountain air
  grand: { bpm: 100, root: 58, scale: [0, 2, 4, 7, 9, 11], chords: [0, 3, 4, 5], lead: 'sine', swing: 0.1 }, // ballroom
};
// Major-scale degrees used for chord roots.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export function createAudio() {
  let ctx = null;
  let master, musicBus, ambBus, synthBus, sfxBus;
  const loops = { music: null, amb: null }; // the playing file loops
  const buffers = new Map(); // file path -> Promise of AudioBuffer (or null)
  let token = 0; // bumps on every hotel change, so slow loads can't start late
  const on = { musicVol: 0.8, ambVol: 0.7, sfxVol: 0.9 }; // 0 to 1 each
  let track = null;
  let trackKey = null;
  let nextNote = 0;
  let step = 0;
  let timer = null;
  let seed = 1;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = LEVELS.master;
      master.connect(ctx.destination);
      musicBus = bus(0);
      ambBus = bus(0);
      synthBus = bus(0);
      sfxBus = bus(0);
      setEnabled(on);
      if (trackKey) startHotel(trackKey);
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
    else ctx.resume();
  });

  function bus(level) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(master);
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

  // Play a buffer on repeat: each copy starts `xf` seconds before the last
  // one ends and the two crossfade. The next copy is always queued a whole
  // copy ahead, so a throttled background tab can't leave a gap.
  function loopBuffer(buffer, out, xf) {
    xf = Math.min(xf, buffer.duration / 4); // a very short file still loops
    const gain = ctx.createGain();
    gain.connect(out);
    const period = buffer.duration - xf;
    const playing = new Set();
    let next = ctx.currentTime + 0.05;
    let alive = true;
    const queue = () => {
      while (alive && next < ctx.currentTime + period) {
        const src = ctx.createBufferSource();
        const g = ctx.createGain();
        src.buffer = buffer;
        src.connect(g);
        g.connect(gain);
        g.gain.setValueCurveAtTime(fadeIn, next, xf);
        g.gain.setValueCurveAtTime(fadeOut, next + period, xf);
        src.start(next);
        src.stop(next + buffer.duration + 0.05);
        playing.add(src);
        src.onended = () => playing.delete(src);
        next += period;
      }
    };
    queue();
    const timer = setInterval(queue, 1000);
    return {
      stop(fade = 0.8) {
        alive = false;
        clearInterval(timer);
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
    const mine = ++token;
    for (const kind of ['music', 'amb']) {
      loops[kind]?.stop();
      loops[kind] = null;
    }
    stopSynth();
    if (!key) return;
    // Keep only this hotel's files in memory: a decoded track is ~25 MB.
    for (const path of buffers.keys()) if (!path.endsWith(`-${key}.mp3`)) buffers.delete(path);
    for (const kind of ['music', 'amb']) {
      load(fileFor(kind, key)).then((buffer) => {
        if (mine !== token) return; // the hotel changed while this loaded
        if (buffer) loops[kind] = loopBuffer(buffer, kind === 'music' ? musicBus : ambBus, XFADE[kind]);
        else if (kind === 'music') startTrack(key);
      });
    }
  }

  function setMusic(key) {
    if (key === trackKey) return;
    trackKey = key;
    if (ctx) startHotel(key);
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
    flicker: () => [0, 0.1, 0.25].forEach((d) => noise(sfxBus, { t: ctx.currentTime + d, dur: 0.06, vol: 0.2, freq: 4000 })),
    critic: (e) => (e.swing >= 0 ? SFX.match() : SFX.walkout()),
    delight: () => [988, 1319, 1568].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.06, dur: 0.3, vol: 0.1 })),
    end: () => [523, 659, 784, 1047].forEach((f, i) => tone(sfxBus, { f, t: ctx.currentTime + i * 0.12, dur: 0.5, type: 'triangle', vol: 0.14 })),
    tap: () => tone(sfxBus, { f: 1200, dur: 0.04, type: 'sine', vol: 0.05 }),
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
      if (e.kind === 'pop') name = e.tip ? 'tip' : e.chain ? 'chain' : e.fast ? 'fast' : null;
      else if (SFX[e.kind]) name = e.kind;
      else if (e.kind === 'served') name = 'pop';
      else if (e.kind === 'undo') name = 'tap';
      if (name) {
        sfx(name, e);
        n++;
      }
    }
  }

  function setEnabled(next) {
    Object.assign(on, next);
    if (!ctx) return;
    // Volumes are heard on a curve, so the slider's middle sounds like the middle.
    const v = (x) => Math.max(0, Math.min(1, x)) ** 2;
    musicBus.gain.setTargetAtTime(LEVELS.music * v(on.musicVol), ctx.currentTime, 0.1);
    ambBus.gain.setTargetAtTime(LEVELS.amb * v(on.ambVol), ctx.currentTime, 0.1);
    synthBus.gain.setTargetAtTime(LEVELS.synth * v(on.musicVol), ctx.currentTime, 0.1);
    sfxBus.gain.setTargetAtTime(LEVELS.sfx * v(on.sfxVol), ctx.currentTime, 0.05);
  }

  const api = { unlock, setMusic, sfx, events, setEnabled, state: on, onInterrupt: null };
  return api;
}
