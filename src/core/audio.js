/** Sound effects and crowd (Web Audio; recipes in config/sounds.js), haptics and the umpire's speech voice. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { S } from './save.js';
import { clamp, rnd } from './util.js';
import { SOUNDS } from '../config/sounds.js';

let AC = null;
/** Everything plays through this: a compressor, so a smash over a cheer never crackles. */
let bus = null;

/** Must be called from a user gesture before sounds can play (mobile autoplay rules). */
export function initAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      bus = makeBus(AC);
    } catch {
      /* no audio */
    }
  }
  // phones suspend the audio when the app goes to the background
  if (AC && AC.state !== 'running') AC.resume?.().catch(() => {});
}

function makeBus(ctx) {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = -14;
  c.ratio.value = 6;
  c.attack.value = 0.002;
  c.release.value = 0.12;
  c.connect(ctx.destination);
  return c;
}

const noiseBufs = new WeakMap();
/** One second of white noise per audio context, made on first use. */
function noise(ctx) {
  let b = noiseBufs.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    noiseBufs.set(ctx, b);
  }
  return b;
}

/**
 * Build a recipe's nodes in ctx, starting at time t and playing into out.
 * Separate from sfx() so sounds can also be rendered offline.
 * @returns the started sources
 */
export function playLayers(ctx, out, layers, t, pitch = 1) {
  return layers.map((l) => {
    const t0 = t + (l.at || 0);
    const end = t0 + l.d;
    const g = ctx.createGain();
    const a = l.a || 0.002;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(l.v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(out);
    let src;
    let freq;
    if (l.w === 'noise') {
      src = ctx.createBufferSource();
      src.buffer = noise(ctx);
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = l.q || 1;
      freq = bp.frequency;
      src.connect(bp).connect(g);
    } else {
      src = ctx.createOscillator();
      src.type = l.w;
      freq = src.frequency;
      src.connect(g);
    }
    freq.setValueAtTime(l.f * pitch, t0);
    if (l.to) freq.exponentialRampToValueAtTime(l.to * pitch, end);
    src.start(t0);
    src.stop(end + 0.02);
    return src;
  });
}

let lastSfx = -1;
/**
 * Play a sound from config/sounds.js.
 * @param o { vol, pan (-1..1), pitch } on top of the recipe
 * @returns { stop() } to cut it short, or null when nothing plays
 */
export function sfx(name, { vol = 1, pan = 0, pitch = 1 } = {}) {
  if (!AC || !S.sound) return null;
  try {
    const t = AC.currentTime;
    lastSfx = t;
    const out = AC.createGain();
    out.gain.value = vol;
    if (pan && AC.createStereoPanner) {
      const p = AC.createStereoPanner();
      p.pan.value = pan;
      out.connect(p).connect(bus);
    } else out.connect(bus);
    playLayers(AC, out, SOUNDS[name], t, pitch);
    return { stop: () => out.gain.setTargetAtTime(0, AC.currentTime, 0.015) };
  } catch {
    return null;
  }
}

/** Soft click for any button that did not make a sound of its own. */
export function tapSound() {
  if (AC && AC.currentTime - lastSfx > 0.05) sfx('tap');
}

/** How loud the court is: turned down while a rally plays behind the menus. */
let courtVol = 1;
export const setCourtVol = (v) => {
  courtVol = v;
};

/**
 * A sound made on the court at p: panned left or right, and quieter at the far end.
 * A few percent of random pitch keeps repeated shots from sounding like a machine.
 */
export function sfxAt(name, p, { vol = 1, pitch = 1 } = {}) {
  return sfx(name, {
    vol: vol * courtVol * (p.z < 0 ? 0.7 : 1),
    pan: clamp(p.x / 9, -0.6, 0.6),
    pitch: pitch * rnd(0.97, 1.03),
  });
}

export const buzz = (ms) => {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch {
    /* ignore */
  }
};

const nativeVoice = registerPlugin('Voice');

/**
 * Speak a line (umpire voice setting): the browser's speech synthesis, or on Android, whose WebView
 * has none, the phone's text-to-speech (VoicePlugin.java).
 */
export function speak(t) {
  if (!S.sound || !S.voice) return;
  try {
    const text = t.replace(/!/g, '');
    const rate = 1.05;
    const pitch = 0.9;
    if (Capacitor.isNativePlatform()) {
      nativeVoice.speak({ text, rate, pitch }).catch(() => {}); // no speech engine on this phone
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

/**
 * Crowd gasp: a swell of band-passed noise (breath) under a few detuned "ooh"
 * voices whose pitch rises then falls. strength 0..1 sets loudness and length.
 */
export function gasp(strength = 1) {
  if (!AC || !S.sound) return;
  try {
    const t = AC.currentTime;
    const d = 0.7 + 0.5 * strength;
    const peak = 0.05 + 0.07 * strength;
    const out = AC.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(peak, t + 0.12);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(bus);

    const n = AC.createBufferSource();
    n.buffer = noise(AC);
    const bp = AC.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(700, t);
    bp.frequency.exponentialRampToValueAtTime(1300, t + 0.15);
    bp.frequency.exponentialRampToValueAtTime(500, t + d);
    n.connect(bp).connect(out);
    n.start(t);
    n.stop(t + d + 0.05);

    // the "ooh": low-passed saws, a crowd of slightly different pitches
    const lp = AC.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const vg = AC.createGain();
    vg.gain.value = 0.35;
    lp.connect(vg).connect(out);
    for (const f of [190, 230, 262, 300, 340]) {
      const o = AC.createOscillator();
      o.type = 'sawtooth';
      const f0 = f * (0.97 + Math.random() * 0.06);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * 1.25, t + 0.18);
      o.frequency.linearRampToValueAtTime(f0 * 0.85, t + d);
      o.connect(lp);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  } catch {
    /* ignore */
  }
}

let clapBuf = null;
/** 2.6 s of a stand full of people clapping: hundreds of short, slightly different claps. */
function claps(ctx) {
  if (clapBuf) return clapBuf;
  const sr = ctx.sampleRate;
  clapBuf = ctx.createBuffer(2, Math.round(sr * 2.6), sr);
  for (let c = 0; c < 2; c++) {
    const ch = clapBuf.getChannelData(c);
    for (let i = 0; i < 260; i++) {
      // most claps early on, then the stand settles
      const at = Math.floor(sr * 2.4 * Math.random() ** 1.5);
      const len = sr * rnd(0.008, 0.02);
      const v = rnd(0.1, 0.4);
      let lp = 0;
      const k = rnd(0.25, 0.6); // each pair of hands is duller or brighter
      for (let n = 0; n < len * 4 && at + n < ch.length; n++) {
        lp += (Math.random() * 2 - 1 - lp) * k;
        ch[at + n] += lp * v * Math.exp(-n / len);
      }
    }
  }
  return clapBuf;
}

/** The stands applaud; strength 0..1 sets loudness, and above 0.6 they cheer as well. */
export function applause(strength = 0.5) {
  if (!AC || !S.sound) return;
  try {
    const t = AC.currentTime;
    const d = 1.2 + 1.4 * strength;
    const src = AC.createBufferSource();
    src.buffer = claps(AC);
    src.playbackRate.value = rnd(0.94, 1.06);
    const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3 + 1.1 * strength, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(g).connect(bus);
    src.start(t);
    src.stop(t + d);
    if (strength > 0.6) gasp(strength);
  } catch {
    /* ignore */
  }
}
