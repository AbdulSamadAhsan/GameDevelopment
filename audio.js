(() => {
  'use strict';

  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, timer, nextBeat, beat = 0;
  let enabled = true, playing = false;
  const voices = new Map();
  const canPlay = () => ctx && enabled && !document.hidden;
  const hz = note => 440 * 2 ** ((note - 69) / 12);

  function tone(start, pitch, length, volume, wave = 'triangle', slideTo = pitch, song = false) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz(pitch), start);
    if (slideTo !== pitch) osc.frequency.exponentialRampToValueAtTime(hz(slideTo), start + length * 0.76);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(ctx.destination);
    voices.set(osc, { env, song });
    osc.onended = () => {
      voices.delete(osc);
      osc.disconnect();
      env.disconnect();
    };
    osc.start(start);
    osc.stop(start + length);
  }

  // Also cancel notes scheduled ahead so they can't replay after a tab switch.
  function silence(songOnly = false) {
    clearInterval(timer);
    timer = undefined;
    for (const [osc, voice] of voices) {
      if (songOnly && !voice.song) continue;
      const now = ctx.currentTime;
      voice.env.gain.cancelScheduledValues(now);
      voice.env.gain.setTargetAtTime(0, now, 0.004);
      osc.stop(now + 0.02);
      voices.delete(osc);
    }
  }

  // Eight bars of call and response. Each step is an eighth note, zero is a rest.
  const bass = [48, 43, 45, 41, 48, 45, 41, 43];
  const tune = [
    76, 0, 79, 81, 0, 79, 0, 0,
    74, 0,  0,  0, 0,  0, 0, 0,
     0, 0, 72, 76, 0, 81, 0, 0,
    79, 0, 76,  0, 0,  0, 0, 0,
    76, 0, 79, 84, 0, 83, 0, 0,
    81, 0,  0,  0, 0,  0, 0, 0,
     0, 0, 81, 79, 0, 76, 0, 0,
    74, 0,  0,  0, 0,  0, 0, 0
  ];
  const battleBass = [45, 41, 43, 40, 45, 41, 38, 40];
  const battleTune = [
    76, 0, 76, 79, 81,  0, 84, 83,
    81, 0, 77,  0, 72, 77, 81,  0,
    79, 0, 79, 81, 83,  0, 86, 83,
    80, 0, 76,  0, 71,  0, 74, 76,
    81, 0, 84, 83, 81,  0, 76, 79,
    77, 0, 81,  0, 84,  0, 81, 79,
    77, 0, 74, 77, 81,  0, 77, 74,
    76, 0,  0, 71, 76, 80, 83,  0
  ];
  const climb = { bass, tune, bpm: 106 };
  const battle = { bass: battleBass, tune: battleTune, bpm: 148 };
  let track = climb;

  function schedule() {
    // Re-anchor after a late frame instead of playing missed beats in a burst.
    nextBeat = Math.max(nextBeat, ctx.currentTime);
    while (nextBeat < ctx.currentTime + 0.12) {
      const root = track.bass[Math.floor(beat / 8)];
      const lead = track.tune[beat];
      if (track === battle) {
        // Syncopated octave bass with a soft kick on the downbeats.
        const note = root + [0, 12, 7, 12, 0, 7, 12, 7][beat % 8];
        if (beat % 4 !== 1) tone(nextBeat, note, 0.32, 0.05, 'triangle', note, true);
        if (beat % 4 === 0) tone(nextBeat, 49, 0.19, 0.06, 'sine', 28, true);
        if (lead) tone(nextBeat, lead, 0.24, 0.011, 'square', lead, true);
      } else if (beat % 4 === 0) {
        const note = root + (beat % 8 ? 7 : 0);
        tone(nextBeat, note, 0.65, 0.037, 'triangle', note, true);
      }
      if (lead) tone(nextBeat, lead, 0.39, 0.023, 'triangle', lead, true);
      beat = (beat + 1) % track.tune.length;
      nextBeat += 30 / track.bpm;
    }
  }

  function sync() {
    if (!canPlay() || ctx.state !== 'running') return silence();
    if (!playing) return silence(true);
    if (timer !== undefined) return;
    nextBeat = ctx.currentTime + 0.22;
    timer = setInterval(schedule, 60);
  }

  function unlock() {
    if (!Audio || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new Audio();
        ctx.onstatechange = sync;
      }
      if (ctx.state !== 'running') ctx.resume().then(sync, () => silence());
      else sync();
    } catch {
      // Browsers with audio disabled can still run the game.
    }
  }

  function play(name) {
    if (!canPlay()) return;
    const now = ctx.currentTime;
    const chime = (notes, spacing, volume = 0.09) => {
      notes.forEach((note, i) => tone(now + i * spacing, note, 0.28, volume));
    };
    switch (name) {
      case 'jump':   tone(now, 55, 0.14, 0.055, 'sine', 71); break;
      case 'spring': tone(now, 50, 0.28, 0.11, 'triangle', 86); break;
      case 'star':   chime([88, 95], 0.072, 0.078); break;
      case 'start':  chime([67, 72, 76, 79], 0.07); break;
      case 'click':  tone(now, 76, 0.075, 0.074, 'sine', 72); break;
      case 'fall':   tone(now, 72, 0.52, 0.11, 'triangle', 41); break;
      case 'record': chime([72, 76, 79, 84, 79, 86, 88], 0.096); break;
      case 'break':  tone(now, 49, 0.19, 0.08, 'square', 31); break;
      case 'pause':  chime([76, 72], 0.08, 0.067); break;
      case 'boost':  chime([67, 72, 76, 79, 84, 88], 0.045); break;
      case 'hit':
        tone(now, 67, 0.13, 0.092, 'triangle', 52);
        tone(now + 0.065, 54, 0.085, 0.058, 'sine', 61);
        tone(now + 0.11, 60, 0.19, 0.078, 'triangle', 42);
        break;
      case 'stomp':
        tone(now, 51, 0.16, 0.095, 'sine', 83);
        tone(now + 0.088, 91, 0.21, 0.052);
        break;
      case 'heal':
        // Continue the boost arpeggio with a softer, bell-like finish.
        tone(now + 0.27, 91, 0.32, 0.042, 'sine');
        tone(now + 0.33, 96, 0.37, 0.033, 'sine');
        tone(now + 0.41, 88, 0.4, 0.025, 'sine');
        break;
      case 'boss':
        tone(now, 57, 0.28, 0.052, 'square', 52);
        tone(now + 0.15, 52, 0.44, 0.06, 'square', 45);
        tone(now + 0.15, 45, 0.55, 0.09, 'triangle', 33);
        break;
      case 'bossHit':
        tone(now, 70, 0.13, 0.053, 'square', 46);
        tone(now, 54, 0.25, 0.11, 'sine', 30);
        tone(now + 0.075, 81, 0.17, 0.064);
        break;
      case 'bossClear':
        chime([69, 73, 76, 81, 88], 0.085, 0.08);
        tone(now + 0.34, 57, 0.65, 0.08);
        tone(now + 0.34, 85, 0.58, 0.056, 'sine');
        break;
      case 'danger':
        tone(now, 81, 0.11, 0.058);
        tone(now + 0.108, 81, 0.135, 0.051);
        break;
      case 'power':
        tone(now, 57, 0.34, 0.097, 'triangle', 93);
        tone(now + 0.072, 69, 0.32, 0.062, 'sine', 100);
        tone(now + 0.2, 93, 0.27, 0.052);
        break;
    }
  }

  document.addEventListener('visibilitychange', sync);
  window.audioFX = {
    unlock,
    play,
    battle(value) {
      const next = value ? battle : climb;
      if (track === next) return;
      silence(true);
      track = next;
      beat = 0;
      sync();
    },
    setEnabled(value) { enabled = value; sync(); },
    music(value) { playing = value; sync(); }
  };
})();
