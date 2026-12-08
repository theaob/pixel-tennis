import { describe, it, expect } from 'vitest';
import { SHOP, SHOT, ROSTER, ERAS } from '../src/config/data.js';
import { withRacket, racketOf, load, S } from '../src/core/save.js';
import { spinScaled } from '../src/game/physics.js';

const RACKETS = SHOP.filter((i) => i.kind === 'racket');
const STATS = ['pow', 'spin', 'ctl'];
const SHOP_RACKETS = RACKETS.filter((k) => k.cost > 0);

describe('rackets', () => {
  it('have power, spin and control multipliers', () => {
    expect(RACKETS.length).toBeGreaterThanOrEqual(9);
    for (const k of RACKETS) for (const s of STATS) expect(k[s]).toBeGreaterThan(0.7);
  });
  it('start from a free, weak wooden racket that every shop racket beats', () => {
    const w = racketOf('racket0');
    expect(w.cost).toBe(0);
    for (const s of STATS) expect(w[s]).toBeLessThan(1);
    for (const k of SHOP_RACKETS) expect(STATS.some((s) => k[s] > w[s])).toBe(true);
  });
  it('trade one stat for another within an era', () => {
    for (const a of RACKETS)
      for (const b of RACKETS) {
        if (a === b || a.era !== b.era) continue;
        const dominates = STATS.every((s) => a[s] >= b[s]) && STATS.some((s) => a[s] > b[s]);
        expect(dominates, `${a.name} beats ${b.name} everywhere`).toBe(false);
      }
  });
  it('get better and dearer era by era', () => {
    const total = (k) => STATS.reduce((t, s) => t + k[s], 0);
    for (let e = 1; e < ERAS.length; e++) {
      const now = RACKETS.filter((k) => k.era === e);
      const before = RACKETS.filter((k) => k.era === e - 1);
      expect(now.length).toBeGreaterThan(0);
      expect(Math.min(...now.map(total))).toBeGreaterThan(Math.max(...before.map(total)));
      expect(Math.min(...now.map((k) => k.cost))).toBeGreaterThan(Math.max(...before.map((k) => k.cost)));
    }
  });
  it('keep the ids old saves own', () => {
    for (const id of ['racket0', 'racket1', 'racket2', 'racket3']) expect(racketOf(id).id).toBe(id);
  });
  it('stack on the player stats', () => {
    const sol = ROSTER.find((r) => r.id === 'sol');
    const s = withRacket(sol, racketOf('racket3'));
    expect(s.pow).toBeCloseTo(sol.pow);
    expect(s.spin).toBeCloseTo(sol.spin * 1.38);
    expect(s.rspin).toBe(1.38);
    expect(s.n).toBe('Sol');
    const pip = withRacket(ROSTER[0], racketOf('racket0'));
    expect([pip.pow, pip.ctl, pip.spin, pip.rspin]).toEqual([0.82, 0.82, 0.82, 0.82]);
  });
  it('spin deepens topspin dip and slice float', () => {
    expect(spinScaled(SHOT.top.g, 1)).toBe(SHOT.top.g);
    expect(spinScaled(SHOT.top.g, 1.38)).toBeGreaterThan(SHOT.top.g);
    expect(spinScaled(SHOT.slice.g, 1.38)).toBeLessThan(SHOT.slice.g);
    expect(spinScaled(SHOT.slice.fz, 0.85)).toBeGreaterThan(SHOT.slice.fz);
  });
});

describe('loading old saves', () => {
  it('keeps an owned racket equipped and resets unknown ones', () => {
    load({ save: { coins: 50, owned: ['shirt0', 'racket0', 'court0', 'racket2'], eq: { racket: 'racket2' } } });
    expect(S.eq.racket).toBe('racket2');
    expect(S.eq.shirt).toBe('shirt0');
    load({ save: { owned: ['shirt0', 'court0'], eq: { racket: 'racket99' } } });
    expect(S.eq.racket).toBe('racket0');
    expect(S.owned).toContain('racket0');
  });
});
