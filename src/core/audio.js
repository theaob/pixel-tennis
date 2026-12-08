/** Chiptune blips and crowd gasps (Web Audio), haptics and the umpire's speech voice. */
import { S } from './save.js';

let AC = null;

/** Must be called from a user gesture before sounds can play (mobile autoplay rules). */
export function initAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      /* no audio */
    }
  }
}

/**
 * Play a short tone.
 * @param f start frequency (Hz)
 * @param d duration (s)
 * @param type oscillator type
 * @param vol gain
 * @param slide optional end frequency for a pitch slide
 */
export function snd(f, d = 0.08, type = 'square', vol = 0.06, slide = 0) {
  if (!AC || !S.sound) return;
  try {
    const t = AC.currentTime;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch {
    /* ignore */
  }
}

export const buzz = (ms) => {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch {
    /* ignore */
  }
};

/** Speak a line with the browser's speech synthesis (umpire voice setting). */
export function speak(t) {
  if (!S.sound || !S.voice) return;
  try {
    const u = new SpeechSynthesisUtterance(t.replace(/!/g, ''));
    u.rate = 1.05;
    u.pitch = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

let noiseBuf = null;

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
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    const out = AC.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(peak, t + 0.12);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(AC.destination);

    const n = AC.createBufferSource();
    n.buffer = noiseBuf;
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
