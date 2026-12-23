/**
 * Pixel head-and-shoulders portraits for the menus, drawn from the same roster
 * fields the 3D model uses: skin, hair, band, shirt (c) and look (config/eras.js).
 */
import { C, gridSvg, svgUrl, mix } from './skin.js';
import { hex } from '../core/util.js';

export const PORTRAIT = 18;

/** Portrait pixel grid. locked = in the shade, for players you haven't beaten yet. */
export function portraitGrid(r, { locked = false } = {}) {
  const n = PORTRAIT;
  const g = Array.from({ length: n }, () => Array(n).fill(null));
  const rect = (x0, y0, x1, y1, c) => {
    for (let y = Math.max(0, y0); y <= Math.min(n - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(n - 1, x1); x++) g[y][x] = c;
  };
  const look = r.look || {};
  const skin = hex(r.skin);
  const skinLo = mix(skin, C.ink, 0.22);
  const hair = hex(r.hair);
  const hairLo = mix(hair, C.ink, 0.35);
  const shirt = hex(r.c);

  // hair behind the head
  if (look.hairdo === 'long') rect(3, 4, 14, 13, hairLo);
  if (look.hairdo === 'mullet') rect(3, 8, 14, 13, hairLo);
  if (look.hairdo === 'dreads') for (const x of [3, 5, 12, 14]) rect(x, 4, x, 13, hairLo);
  if (look.hairdo === 'pony') {
    rect(13, 3, 15, 5, hair);
    rect(14, 6, 15, 10, hairLo);
  }
  if (look.hairdo === 'bun') rect(7, 0, 10, 2, hair);
  if (look.hairdo === 'bob') rect(3, 4, 14, 11, hairLo);
  if (look.hairdo === 'braid') {
    for (let y = 9; y <= 16; y++) g[y][14 + (Math.floor(y / 2) % 2)] = hair;
    rect(13, 6, 14, 9, hairLo);
  }

  if (look.hairdo === 'twin')
    for (const x of [1, 14]) {
      rect(x, 5, x + 2, 7, hair);
      rect(x, 8, x + 1, 11, hairLo);
    }
  if (look.hairdo === 'afro') {
    rect(3, 1, 14, 9, hairLo);
    rect(2, 3, 15, 7, hairLo);
  }

  // shoulders and neck
  rect(3, 15, 14, 17, shirt);
  rect(2, 16, 15, 17, shirt);
  rect(13, 16, 15, 17, mix(shirt, C.ink, 0.22));
  if (look.kit === 'raglan') for (const x of [2, 14]) rect(x, 16, x + 1, 17, hex(look.trim));
  if (look.sleeveless && look.own) for (const x of [2, 14]) rect(x, 16, x + 1, 17, skinLo);
  if (look.own) rect(6, 15, 11, 15, hex(look.trim)); // collar
  rect(7, 13, 10, 15, skinLo);

  // head
  rect(5, 4, 12, 12, skin);
  rect(6, 13, 11, 13, skinLo);
  rect(12, 6, 12, 12, skinLo);
  rect(4, 8, 4, 9, skin);

  // hair on top
  if (look.hairdo === 'bald') rect(5, 3, 12, 4, skin);
  else if (look.hairdo === 'buzz') {
    rect(5, 3, 12, 4, hair);
    rect(12, 4, 12, 5, hairLo);
  } else {
    rect(5, 2, 12, 4, hair);
    rect(4, 3, 4, 7, hair);
    rect(13, 3, 13, 7, hairLo);
  }
  if (look.hairdo === 'mohawk') {
    rect(4, 2, 6, 7, null);
    rect(11, 2, 13, 7, null);
    rect(5, 3, 12, 7, skin);
    rect(12, 5, 12, 7, skinLo);
    rect(7, 0, 10, 4, hair);
    rect(10, 1, 10, 4, hairLo);
  }
  if (look.hairdo === 'bob') {
    rect(3, 4, 4, 11, hair);
    rect(13, 4, 14, 11, hairLo);
  }
  if (look.hairdo === 'curly') {
    rect(4, 1, 13, 4, hair);
    rect(3, 3, 3, 8, hair);
    rect(14, 3, 14, 8, hairLo);
    for (let x = 4; x <= 13; x += 2) g[1][x] = null;
    for (let x = 5; x <= 12; x += 3) g[3][x] = hairLo;
  }
  if (look.hairdo === 'afro') {
    rect(5, 0, 12, 0, hair);
    rect(3, 1, 13, 4, hair);
    rect(2, 3, 3, 6, hair);
  }
  if (look.hairdo === 'spiky') {
    rect(5, 1, 5, 1, hair);
    rect(8, 0, 9, 1, hair);
    rect(12, 1, 13, 1, hair);
    rect(3, 4, 3, 4, hair);
    rect(14, 4, 14, 4, hairLo);
  }
  if (r.cap) {
    const cap = hex(r.cap);
    if (look.visor) rect(4, 4, 13, 4, cap);
    else rect(4, 1, 13, 4, cap);
    if (!look.capBack) rect(3, 5, 14, 5, mix(cap, C.ink, 0.35));
  } else if (r.band) rect(4, 5, 13, look.bandana ? 6 : 5, hex(r.band));

  // face
  g[8][7] = g[8][10] = C.ink;
  g[9][7] = g[9][10] = C.ink;
  if (look.beard) {
    rect(5, 10, 12, 12, hair);
    rect(6, 13, 11, 13, hairLo);
  }
  if (look.goatee) rect(7, 12, 10, 13, hair);
  if (look.stache) rect(6, 11, 11, 11, hair);
  else rect(8, 11, 9, 11, mix(skin, '#a02030', 0.5));

  if (look.glasses === 'clear') {
    for (const x of [6, 9]) {
      rect(x, 7, x + 2, 7, C.ink);
      rect(x, 10, x + 2, 10, C.ink);
      rect(x, 8, x, 9, C.ink);
      rect(x + 2, 8, x + 2, 9, C.ink);
      rect(x + 1, 8, x + 1, 9, C.white);
    }
    g[9][7] = g[9][10] = C.ink;
  } else if (look.glasses) {
    const lens = hex(look.lens);
    const sport = look.glasses === 'sport';
    rect(5, 7, 12, 7, C.ink);
    rect(sport ? 5 : 6, 8, sport ? 12 : 8, 9, lens);
    if (!sport) rect(9, 8, 11, 9, lens);
    if (!sport) g[9][8] = g[9][9] = skin;
    g[8][7] = g[8][10] = mix(lens, C.white, 0.5);
  }

  // navy outline around everything drawn
  const at = (x, y) => g[y] && g[y][x];
  const out = g.map((row, y) =>
    row.map((c, x) => c || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? C.ink : null)),
  );
  return locked ? out.map((row) => row.map((c) => c && mix(c, '#2b3060', 0.62))) : out;
}

/** Markup for a portrait tile; size comes from the CSS class around it. */
export const portrait = (r, o) =>
  `<span class="face" style='background-image:${svgUrl(gridSvg(portraitGrid(r, o)))}'></span>`;
