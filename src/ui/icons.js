/**
 * Small pixel pictures for the menus, drawn as text grids like the rest of the skin.
 * One-colour icons are used as CSS masks (they take the text colour); shirts and
 * rackets are tinted with the item's own colour.
 */
import { C, gridSvg, svgUrl, mix } from './skin.js';

/** '#' = filled. */
export const ICONS = {
  back: ['....##..', '...###..', '..###...', '.###....', '.###....', '..###...', '...###..', '....##..'],
  next: ['..##....', '..###...', '...###..', '....###.', '....###.', '...###..', '..###...', '..##....'],
  player: [
    '...####...',
    '..######..',
    '..######..',
    '..######..',
    '...####...',
    '..........',
    '.########.',
    '##########',
    '##########',
    '##########',
  ],
  tour: [
    '.##....##.',
    '##########',
    '##########',
    '#........#',
    '#.##.##..#',
    '#.##.##..#',
    '#........#',
    '#.##.....#',
    '#.##.....#',
    '##########',
  ],
  shop: [
    '...####...',
    '..##..##..',
    '..#....#..',
    '##########',
    '##########',
    '##########',
    '##########',
    '##########',
    '##########',
    '.########.',
  ],
  help: [
    '..######..',
    '.########.',
    '.##....##.',
    '.......##.',
    '.....###..',
    '....###...',
    '....##....',
    '..........',
    '....##....',
    '....##....',
  ],
  trophy: [
    '.########.',
    '##########',
    '#.######.#',
    '#.######.#',
    '##.####.##',
    '...####...',
    '....##....',
    '....##....',
    '..######..',
    '..######..',
  ],
  lock: ['..####..', '.##..##.', '.##..##.', '########', '########', '###..###', '###..###', '########'],
  check: ['........', '......##', '.....###', '##..###.', '######..', '.####...', '..##....', '........'],
};

const SHIRT = [
  '...oooo..oooo...',
  '.oohhhoooohhhoo.',
  'ohhhhhhoohhhhhho',
  'offffffffffffffo',
  'offffffffffffllo',
  'offoffffffffolfo',
  '.oo.offffffflooo',
  '....offfffffl...',
  '....ofwwwwwwl...',
  '....offfffffl...',
  '....offfffffl...',
  '....offfffffl...',
  '....ofllllllo...',
  '....oooooooo....',
];
/** The right edge of the body closes with an outline. */
const shirtRows = SHIRT.map((r, y) => (y >= 7 && y <= 11 ? r.slice(0, 12) + 'o...' : r));

/** A strung racket head on a diagonal-free, upright handle. */
const RACKET = [
  '...oooooo...',
  '..offffffo..',
  '.offosososfo',
  '.ofsssssslfo',
  '.ofosososlfo',
  '.ofsssssslfo',
  '.ofosososlfo',
  '.ofsssssslfo',
  '..offsssllo.',
  '...offfllo..',
  '....offlo...',
  '.....ofo....',
  '.....ogo....',
  '.....ogo....',
  '.....ogo....',
  '.....ooo....',
];

const paint = (rows, map) => rows.map((r) => [...r].map((ch) => map[ch] || null));

/** Item picture for the shop: kind 'shirt' | 'racket', colour '#rrggbb'. */
export function itemGrid(kind, col) {
  const map = {
    o: C.ink,
    f: col,
    l: mix(col, C.ink, 0.3),
    h: mix(col, C.white, 0.35),
    w: mix(col, C.white, 0.7),
    s: C.white,
    g: '#6b4a34',
  };
  return paint(kind === 'racket' ? RACKET : shirtRows, map);
}

export const itemUrl = (kind, col) => svgUrl(gridSvg(itemGrid(kind, col)));

export const iconUrl = (name) => svgUrl(gridSvg(paint(ICONS[name], { '#': '#000' })));

/** Markup for a one-colour icon. */
export const icon = (name) => `<i class="ico" style='--i:${iconUrl(name)}'></i>`;
