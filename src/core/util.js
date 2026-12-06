/** Small shared helpers. No game state lives here. */

export const $ = (id) => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
/** 0xRRGGBB number -> "#rrggbb" CSS string. */
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');
/** Cubic ease-out, k in 0..1. */
export const ease = (k) => 1 - (1 - k) ** 3;

export function show(id) {
  $(id).hidden = false;
}
export function hide(id) {
  $(id).hidden = true;
}
