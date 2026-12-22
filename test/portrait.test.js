import { describe, expect, it } from 'vitest';
import { ROSTER } from '../src/config/data.js';
import { LEGENDS } from '../src/config/eras.js';
import { CALENDAR } from '../src/config/tour.js';
import { hex } from '../src/core/util.js';
import { portraitGrid, PORTRAIT } from '../src/ui/portrait.js';
import { ICONS, itemGrid } from '../src/ui/icons.js';
import { accentOf, whiteContrast } from '../src/ui/skin.js';

describe('menu pictures', () => {
  it('draws every player with their own skin, hair and shirt colours', () => {
    for (const r of [...ROSTER, ...LEGENDS]) {
      const g = portraitGrid(r);
      expect(g.length).toBe(PORTRAIT);
      expect(g.every((row) => row.length === PORTRAIT)).toBe(true);
      for (const c of [r.skin, r.hair, r.c]) expect(g.flat(), r.id).toContain(hex(c));
    }
  });

  it('shades locked players', () => {
    expect(portraitGrid(ROSTER[0], { locked: true }).flat()).not.toContain(hex(ROSTER[0].c));
  });

  it('icons and shop pictures are full rectangles', () => {
    for (const g of [...Object.values(ICONS), itemGrid('shirt', '#ff0000'), itemGrid('racket', '#ff0000')])
      expect(new Set([...g].map((row) => row.length)).size).toBe(1);
  });
});

describe('court accent', () => {
  it('keeps white text readable on every tournament colour', () => {
    for (const ev of CALENDAR) expect(whiteContrast(accentOf(hex(ev.look.in))), ev.id).toBeGreaterThanOrEqual(4.5);
  });
});
