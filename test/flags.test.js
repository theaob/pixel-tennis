import { describe, it, expect } from 'vitest';
import { TOUR, ROSTER } from '../src/config/data.js';
import { NATIONS, nationOf } from '../src/config/nations.js';
import { flagGrid, flagUrl, nationTag, FLAG_W, FLAG_H } from '../src/ui/flags.js';

describe('nationalities', () => {
  it('gives every tour opponent a known nation with a flag', () => {
    for (const o of TOUR) {
      const c = nationOf(o);
      expect(NATIONS[c], o.id).toBeTruthy();
      expect(flagUrl(c)).toMatch(/^url\("data:image\/svg\+xml,/);
    }
  });
  it('leaves the player character without one', () => {
    expect(nationOf(ROSTER[0])).toBeNull();
    expect(nationTag(ROSTER[0])).toBe('');
  });
  it('draws an outlined grid of the right size', () => {
    const g = flagGrid('JPN');
    expect(g).toHaveLength(FLAG_H + 2);
    expect(g[0]).toHaveLength(FLAG_W + 2);
    expect(g[4][6]).not.toBe(g[1][1]); // red disc on white
  });
  it('tags with flag and code, or flag only', () => {
    const rae = TOUR.find((o) => o.id === 'rae');
    expect(nationTag(rae)).toContain('>JPN<');
    expect(nationTag(rae, { code: false })).not.toContain('JPN<');
  });
});
