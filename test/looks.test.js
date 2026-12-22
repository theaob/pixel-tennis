import { describe, it, expect } from 'vitest';
import { buildOf, kitOf, headOf, eraHead, luma } from '../src/config/looks.js';
import { ROSTER } from '../src/config/data.js';
import { LEGENDS, TIMES } from '../src/config/eras.js';
import { loft, limb } from '../src/render/loft.js';

const ALL = [...ROSTER, ...LEGENDS];
const byId = (id) => ALL.find((r) => r.id === id);

describe('player looks', () => {
  it('builds bodies from the stats, within sane limits', () => {
    expect(buildOf(byId('pip'))).toEqual({ tall: 1, wide: 1 });
    expect(buildOf(byId('bo')).wide).toBeGreaterThan(buildOf(byId('nia')).wide);
    expect(buildOf(byId('giant')).tall).toBeGreaterThan(buildOf(byId('wizard')).tall);
    for (const r of ALL) {
      const b = buildOf(r);
      expect(b.tall).toBeGreaterThan(0.9);
      expect(b.tall).toBeLessThan(1.15);
      expect(b.wide).toBeGreaterThan(0.8);
      expect(b.wide).toBeLessThan(1.3);
    }
  });

  it('gives every kit a trim that stands out from the shirt', () => {
    for (const r of ALL) {
      const k = kitOf(r);
      expect(k.kit).toBeTruthy();
      expect(Math.abs(luma(k.trim) - luma(r.c)), r.id).toBeGreaterThan(0.1);
    }
  });

  it('knows a racket head for every era', () => {
    for (const e of TIMES) expect(eraHead(e.id)).toBeGreaterThan(0.1);
    expect(headOf(0)).toBeLessThan(headOf(4));
  });
});

describe('loft', () => {
  it('closes both ends and points its normals outwards', () => {
    const g = loft(limb(0.4, 0.1, 0.08), 8);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    expect(p.count).toBe(5 * 8 + 2);
    for (let i = 0; i < 40; i++) expect(p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i)).toBeGreaterThan(0);
    expect(n.getY(40)).toBeLessThan(0);
    expect(n.getY(41)).toBeGreaterThan(0);
  });
});
