/** Chiptune blips (Web Audio), haptics and the umpire's speech voice. */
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
