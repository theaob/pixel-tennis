/**
 * Pixel-art country flags for the world tour players, drawn like the rest of
 * the skin (ui/skin.js): an 11x7 pixel field inside a 1-pixel navy outline,
 * turned into an SVG data URL.
 */
import { NATIONS, nationOf } from '../config/nations.js';
import { C, gridSvg, svgUrl } from './skin.js';

export const FLAG_W = 11;
export const FLAG_H = 7;

const RED = '#e8303a';
const WHITE = C.white;
const GREEN = '#1f9a4a';
const BLUE = '#2a4fc8';
const GOLD = '#ffc21a';
const BLACK = '#141018';

const vert = (a, b, c) => (x) => (x < 4 ? a : x < 7 ? b : c);

/** Field colour at pixel (x, y) for each country. */
const PATTERNS = {
  JPN: (x, y) => (Math.hypot(x - 5, y - 3) < 2.3 ? RED : WHITE),
  NGA: vert(GREEN, WHITE, GREEN),
  FRA: vert(BLUE, WHITE, RED),
  ITA: vert(GREEN, WHITE, RED),
  ESP: (x, y) => (y < 2 || y > 4 ? RED : GOLD),
  // Nordic crosses sit towards the hoist
  SWE: (x, y) => (x === 3 || y === 3 ? GOLD : BLUE),
  NOR: (x, y) => (x === 3 || y === 3 ? BLUE : (x >= 2 && x <= 4) || (y >= 2 && y <= 4) ? WHITE : RED),
  JAM: (x, y) => {
    const dx = Math.abs(x - 5) / 5;
    const dy = Math.abs(y - 3) / 3;
    if (Math.abs(dx - dy) < 0.22) return GOLD;
    return dy > dx ? GREEN : BLACK;
  },
};

/** Flag pixel grid with its outline, (FLAG_W + 2) x (FLAG_H + 2). */
export function flagGrid(code) {
  const f = PATTERNS[code];
  if (!f) throw new Error('No flag for ' + code);
  return Array.from({ length: FLAG_H + 2 }, (_, y) =>
    Array.from({ length: FLAG_W + 2 }, (_, x) =>
      x === 0 || y === 0 || x === FLAG_W + 1 || y === FLAG_H + 1 ? C.ink : f(x - 1, y - 1),
    ),
  );
}

const cache = {};
/** CSS url(...) of a country's flag. */
export const flagUrl = (code) => (cache[code] ||= svgUrl(gridSvg(flagGrid(code))));

/**
 * Markup for a roster entry's flag (and country code unless code: false).
 * Empty for characters without a nationality.
 */
export function nationTag(r, { code = true } = {}) {
  const c = nationOf(r);
  if (!c) return '';
  return (
    `<span class="nat" title="${NATIONS[c].name}">` +
    `<i class="flag" style='background-image:${flagUrl(c)}'></i>` +
    (code ? `<span class="cc">${c}</span>` : '') +
    '</span>'
  );
}
