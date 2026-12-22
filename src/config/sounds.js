/**
 * Sound recipes, played by sfx() in core/audio.js. Pure data: tune the sounds here.
 *
 * Each sound is a list of layers started together:
 *   w  = 'noise' or an oscillator type (square, triangle, sawtooth, sine)
 *   f  = pitch in Hz (for noise: the centre of its band), to = where it slides to
 *   d  = length (s), v = loudness, at = start delay (s), a = fade-in (s)
 *   q  = how narrow the noise band is (higher = more of a whistle)
 */

/** A run of notes: tune([[midi note, start, length], ...], loudness, wave). */
export const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const tune = (notes, v = 0.12, w = 'square') => notes.map(([n, at, d]) => ({ w, f: midi(n), d, v, at }));

// prettier-ignore
export const SOUNDS = {
  /* racket on ball: a string "tick" (noise), the body of the ball (triangle), a chip accent (square) */
  top: [
    { w: 'noise', f: 2600, d: 0.035, v: 0.4, q: 0.8 },
    { w: 'triangle', f: 430, to: 170, d: 0.1, v: 0.42 },
    { w: 'square', f: 660, to: 880, d: 0.06, v: 0.045 },
  ],
  slice: [
    { w: 'noise', f: 5200, to: 1700, d: 0.16, v: 0.3, q: 1.2 },
    { w: 'triangle', f: 380, to: 210, d: 0.08, v: 0.3 },
    { w: 'square', f: 560, to: 400, d: 0.07, v: 0.035 },
  ],
  lob: [
    { w: 'noise', f: 1500, d: 0.04, v: 0.26, q: 0.8 },
    { w: 'triangle', f: 280, to: 190, d: 0.08, v: 0.32 },
    { w: 'triangle', f: 330, to: 740, d: 0.24, v: 0.1, at: 0.02 },
  ],
  drop: [
    { w: 'noise', f: 3400, d: 0.02, v: 0.2, q: 0.8 },
    { w: 'triangle', f: 520, to: 380, d: 0.06, v: 0.24 },
    { w: 'square', f: 880, to: 520, d: 0.09, v: 0.025, at: 0.02 },
  ],
  smash: [
    { w: 'noise', f: 1900, to: 700, d: 0.1, v: 0.65, q: 0.6 },
    { w: 'triangle', f: 320, to: 75, d: 0.2, v: 0.6 },
    { w: 'square', f: 990, to: 330, d: 0.12, v: 0.07 },
  ],
  super: [
    { w: 'noise', f: 2400, to: 180, d: 0.5, v: 0.75, q: 0.5 },
    { w: 'triangle', f: 210, to: 42, d: 0.45, v: 0.75 },
    { w: 'sawtooth', f: 1320, to: 165, d: 0.4, v: 0.1 },
    { w: 'square', f: 1760, to: 880, d: 0.18, v: 0.05, at: 0.05 },
  ],
  bunt: [
    { w: 'noise', f: 1400, d: 0.025, v: 0.2, q: 0.8 },
    { w: 'triangle', f: 300, to: 200, d: 0.07, v: 0.28 },
  ],
  serve: [
    { w: 'noise', f: 2300, to: 1100, d: 0.05, v: 0.5, q: 0.7 },
    { w: 'triangle', f: 400, to: 120, d: 0.14, v: 0.5 },
  ],
  /* added on top of a hit */
  ace: tune([[88, 0.03, 0.07], [95, 0.08, 0.16]], 0.081),
  hot: tune([[76, 0.02, 0.06], [81, 0.07, 0.06], [88, 0.12, 0.16]], 0.099),

  /* ball on court, one per surface (SURFACES in config/tour.js) */
  hard: [
    { w: 'noise', f: 1700, d: 0.025, v: 0.2, q: 0.8 },
    { w: 'triangle', f: 230, to: 110, d: 0.07, v: 0.36 },
  ],
  clay: [
    { w: 'noise', f: 900, to: 500, d: 0.09, v: 0.3, q: 0.6 },
    { w: 'triangle', f: 170, to: 85, d: 0.07, v: 0.34 },
  ],
  grass: [
    { w: 'noise', f: 2600, to: 1500, d: 0.05, v: 0.12, q: 0.6 },
    { w: 'triangle', f: 150, to: 80, d: 0.06, v: 0.34 },
  ],
  line: [{ w: 'square', f: 1480, d: 0.05, v: 0.07 }],
  net: [
    { w: 'noise', f: 480, to: 260, d: 0.2, v: 0.5, q: 0.7 },
    { w: 'triangle', f: 130, to: 62, d: 0.18, v: 0.45 },
    { w: 'square', f: 90, to: 70, d: 0.14, v: 0.05 },
  ],

  /* charging and supers */
  toss: [{ w: 'triangle', f: 300, to: 520, d: 0.12, v: 0.14, a: 0.02 }],
  charge: [
    { w: 'triangle', f: 180, to: 720, d: 0.85, v: 0.1, a: 0.5 },
    { w: 'square', f: 90, to: 360, d: 0.85, v: 0.018, a: 0.5 },
  ],
  full: tune([[88, 0, 0.05], [93, 0.05, 0.12]], 0.09),
  focus: [
    { w: 'noise', f: 300, to: 3200, d: 0.55, v: 0.22, a: 0.35, q: 1.5 },
    { w: 'sawtooth', f: 110, to: 660, d: 0.5, v: 0.07, a: 0.3 },
    { w: 'triangle', f: 70, to: 55, d: 0.7, v: 0.4 },
  ],
  incoming: tune([[81, 0.08, 0.09], [75, 0.18, 0.09], [81, 0.28, 0.09]], 0.09),
  knock: [
    { w: 'noise', f: 700, to: 200, d: 0.25, v: 0.6, q: 0.6 },
    { w: 'triangle', f: 160, to: 40, d: 0.35, v: 0.6 },
    { w: 'square', f: 520, to: 130, d: 0.4, v: 0.05, at: 0.06 },
  ],

  /* points, games, matches */
  point: tune([[72, 0, 0.08], [79, 0.08, 0.16]]),
  pointLost: tune([[63, 0, 0.1], [58, 0.1, 0.2]], 0.09),
  game: tune([[72, 0, 0.08], [76, 0.09, 0.08], [79, 0.18, 0.08], [84, 0.27, 0.26]]),
  gameLost: tune([[67, 0, 0.12], [63, 0.13, 0.12], [58, 0.26, 0.3]], 0.09),
  win: [
    ...tune([[72, 0, 0.1], [72, 0.12, 0.06], [76, 0.2, 0.1], [79, 0.32, 0.1], [84, 0.44, 0.45]]),
    ...tune([[48, 0, 0.18], [55, 0.2, 0.18], [48, 0.44, 0.5]], 0.22, 'triangle'),
  ],
  title: [
    ...tune([[72, 0, 0.1], [76, 0.12, 0.1], [79, 0.24, 0.1], [84, 0.36, 0.2], [81, 0.6, 0.1], [84, 0.72, 0.1], [88, 0.84, 0.7]]),
    ...tune([[64, 0.36, 0.2], [65, 0.6, 0.2], [79, 0.84, 0.7]], 0.072),
    ...tune([[48, 0, 0.3], [53, 0.36, 0.22], [55, 0.6, 0.22], [48, 0.84, 0.8]], 0.24, 'triangle'),
  ],
  lose: tune([[67, 0, 0.14], [66, 0.16, 0.14], [65, 0.32, 0.14], [60, 0.48, 0.5]], 0.09),

  /* eagle eye */
  eagle: [
    { w: 'noise', f: 400, to: 2600, d: 0.6, v: 0.2, a: 0.3, q: 1.2 },
    { w: 'sine', f: 280, to: 900, d: 0.5, v: 0.1, a: 0.2 },
  ],
  in: tune([[76, 0, 0.08], [83, 0.08, 0.2]]),
  out: tune([[58, 0, 0.12], [52, 0.12, 0.26]]),

  /* menus */
  tap: [{ w: 'square', f: 520, to: 660, d: 0.04, v: 0.05 }],
  ok: tune([[72, 0, 0.05], [79, 0.05, 0.1]], 0.081),
  coin: tune([[83, 0, 0.06], [88, 0.06, 0.26]], 0.09),
  good: tune([[79, 0, 0.06], [84, 0.06, 0.12]], 0.09),
  bonus: tune([[76, 0, 0.07], [79, 0.08, 0.07], [84, 0.16, 0.07], [88, 0.24, 0.24]], 0.108),
};
