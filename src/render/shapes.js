/**
 * The shapes behind the pixel-art effect animations (flipbook.js): for every texel
 * of a frame, which colour it gets. No three.js or DOM here, so it can be unit tested.
 */

/** Texels along one side of a frame. */
export const SIZE = 32;
export const FRAMES = 5;

/** Repeatable 0..1 noise for texel-sized speckle. */
const speck = (x, y, f) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + f * 37.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Each kind maps a point (r = distance from the centre, 1 = the edge of the frame;
 * a = angle; f = frame; n = noise) to 0 empty, 1 main colour or 2 white.
 */
const KINDS = {
  // eight-pointed star that opens up from the inside until only the tips are left
  burst(r, a, f) {
    const spike = Math.abs(Math.cos(a * 4)) ** 3 * (Math.cos(a * 4) > 0 ? 1 : 0.55);
    const outer = [0.3, 0.42, 0.5, 0.54, 0.56][f] + [0.1, 0.4, 0.42, 0.4, 0.38][f] * spike;
    const inner = [0, 0, 0.3, 0.56, 0.76][f];
    if (r > outer || r < inner) return 0;
    if (f > 2 && spike < 0.25) return 0;
    return r < [0.26, 0.34 + spike * 0.2, 0.42, 0, 0][f] ? 2 : 1;
  },
  // ground ring that grows, thins and breaks into dashes
  ring(r, a, f) {
    const outer = [0.38, 0.6, 0.76, 0.86, 0.93][f];
    const w = [0.3, 0.24, 0.17, 0.12, 0.09][f];
    if (r > outer || r < outer - w) return 0;
    if (f > 2 && Math.cos(a * 8) < (f === 3 ? -0.5 : 0.25)) return 0;
    return f < 3 && r > outer - w * 0.45 ? 2 : 1;
  },
  // dust: a clump of round blobs that drifts apart and crumbles
  dust(r, a, f, n) {
    const lump = 0.5 + 0.5 * Math.cos(a * 5 + 0.6);
    const outer = [0.4, 0.56, 0.68, 0.76, 0.8][f] + 0.14 * lump;
    const inner = [0, 0, 0.26, 0.48, 0.64][f];
    if (r > outer || r < inner || n < [0, 0, 0.12, 0.35, 0.6][f]) return 0;
    return r < outer * 0.55 && f < 2 ? 2 : 1;
  },
  // five-pointed star (one frame repeated), for a dizzy player
  star(r, a) {
    const k = Math.abs(((((a - Math.PI / 2) / (Math.PI * 2)) * 5 + 10.5) % 1) - 0.5) * 2;
    return r < 0.4 + 0.45 * (1 - k) ? (r < 0.25 ? 2 : 1) : 0;
  },
};

/** What to draw at texel (x, y) of a frame: 0 empty, 1 main colour, 2 white, 3 outline. */
export function shade(kind, x, y, f, outline = true) {
  const at = (i, j) => {
    const u = (i + 0.5 - SIZE / 2) / (SIZE / 2 - 1);
    const v = (SIZE / 2 - j - 0.5) / (SIZE / 2 - 1);
    return KINDS[kind](Math.hypot(u, v), Math.atan2(v, u), f, speck(i >> 1, j >> 1, f));
  };
  const c = at(x, y);
  if (c || !outline) return c;
  return at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? 3 : 0;
}
