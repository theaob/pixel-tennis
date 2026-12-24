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

/** Which shirt pixels take the second colour, per design (config/myplayer.js KIT). x 5-11, y 1-12 is the body. */
const KIT_PIX = {
  hoop: (x, y) => y >= 6 && y <= 7,
  chest: (x, y) => y === 4 || y === 6,
  stripes: (x, y) => y >= 3 && x % 2 === 0,
  block: (x, y) => y >= 8,
  sides: (x) => x === 5 || x === 11,
  yoke: (x, y) => y <= 3,
  polo: (x, y) => y === 2 || y === 12,
};

/** The shop's shirt in your own design. */
export function kitGrid(kit, shirt, trim) {
  const g = itemGrid('shirt', shirt);
  return g.map((row, y) =>
    row.map((c, x) => {
      if (!c || c === C.ink) return c;
      const body = x >= 5 && x <= 11;
      const on = kit === 'raglan' ? x < 4 || x > 11 : body && KIT_PIX[kit]?.(x, y);
      // the shop shirt's own pale hoop only belongs to shop kits
      return on ? trim : y === 8 ? (x === 11 ? mix(shirt, C.ink, 0.3) : shirt) : c;
    }),
  );
}
export const kitUrl = (...a) => svgUrl(gridSvg(kitGrid(...a)));

export const itemUrl = (kind, col) => svgUrl(gridSvg(itemGrid(kind, col)));

export const iconUrl = (name) => svgUrl(gridSvg(paint(ICONS[name], { '#': '#000' })));

/** Markup for a one-colour icon. */
export const icon = (name) => `<i class="ico" style='--i:${iconUrl(name)}'></i>`;
