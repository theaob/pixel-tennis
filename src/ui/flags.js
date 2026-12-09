/**
 * Pixel-art country flags for the tour players and tournament hosts, drawn like the rest of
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
const NAVY = '#1f2f8a';
const SKY = '#75aadb';

const horiz = (a, b, c) => (x, y) => (y < 2 ? a : y < 5 ? b : c);
/** Union flag in the top-left 5x3 pixels (for AUS, NZL), field colour elsewhere. */
const canton = (x, y) => (y === 1 || x === 2 ? RED : (x + y) % 2 === 0 ? WHITE : NAVY);
const stars = (pts, col, field) => (x, y) =>
  x < 5 && y < 3 ? canton(x, y) : pts.some(([a, b]) => a === x && b === y) ? col : field;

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
  AUS: stars(
    [
      [8, 1],
      [9, 3],
      [7, 3],
      [8, 5],
      [2, 5],
    ],
    WHITE,
    NAVY,
  ),
  NZL: stars(
    [
      [8, 1],
      [9, 3],
      [7, 3],
      [8, 5],
    ],
    RED,
    NAVY,
  ),
  GBR: (x, y) => {
    if (x === 5 || y === 3) return RED;
    if (Math.abs(x - 5) <= 1 || Math.abs(y - 3) <= 1) return WHITE;
    return Math.abs(Math.abs(x - 5) / 5 - Math.abs(y - 3) / 3) < 0.2 ? WHITE : NAVY;
  },
  USA: (x, y) => (x < 5 && y < 4 ? (x % 2 && y % 2 ? WHITE : NAVY) : y % 2 ? WHITE : RED),
  CAN: (x, y) => (x < 3 || x > 7 ? RED : Math.abs(x - 5) + Math.abs(y - 3) <= 2 || (x === 5 && y === 5) ? RED : WHITE),
  ARG: (x, y) => (y === 3 && x === 5 ? GOLD : y < 2 || y > 4 ? SKY : WHITE),
  ARE: (x, y) => (x < 3 ? RED : horiz(GREEN, WHITE, BLACK)(x, y)),
  MCO: (x, y) => (y < 4 ? RED : WHITE),
  NED: horiz(RED, WHITE, NAVY),
  GER: horiz(BLACK, RED, GOLD),
  CHN: (x, y) =>
    Math.abs(x - 2) + Math.abs(y - 2) <= 1 ||
    [
      [4, 1],
      [5, 2],
      [5, 3],
      [4, 4],
    ].some(([a, b]) => a === x && b === y)
      ? GOLD
      : RED,
  ROU: vert(BLUE, GOLD, RED),
  BEL: vert(BLACK, GOLD, RED),
  AUT: (x, y) => (y >= 2 && y <= 4 ? WHITE : RED),
  RUS: horiz(WHITE, BLUE, RED),
  // white over red with a blue wedge from the hoist
  TCH: (x, y) => (x <= Math.min(y, 6 - y) * 1.6 ? BLUE : y < 3 || (y === 3 && x > 5) ? WHITE : RED),
  CZE: (x, y) => PATTERNS.TCH(x, y),
  // red, blue, white with the shield towards the hoist
  SRB: (x, y) =>
    x >= 2 && x <= 4 && y >= 1 && y <= 4 ? (x === 3 && y >= 2 ? WHITE : RED) : horiz(RED, BLUE, WHITE)(x, y),
  // white over red, blue square with a white star at the hoist
  CHI: (x, y) => (x < 4 && y < 4 ? ((x === 1 && y === 1) || (x === 2 && y === 2) ? WHITE : BLUE) : y < 4 ? WHITE : RED),
  SUI: (x, y) => ((x === 5 && y >= 1 && y <= 5) || (y === 3 && x >= 3 && x <= 7) ? WHITE : RED),
  // red, white (with the chequered shield), blue
  CRO: (x, y) => (x >= 4 && x <= 6 && y >= 2 && y <= 4 ? ((x + y) % 2 ? RED : WHITE) : horiz(RED, WHITE, BLUE)(x, y)),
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
export function nationTag(r, opts) {
  const c = nationOf(r);
  return c ? flagTag(c, opts) : '';
}

/** Markup for a country's flag (and its code unless code: false). */
export function flagTag(c, { code = true } = {}) {
  return (
    `<span class="nat" title="${NATIONS[c].name}">` +
    `<i class="flag" style='background-image:${flagUrl(c)}'></i>` +
    (code ? `<span class="cc">${c}</span>` : '') +
    '</span>'
  );
}
