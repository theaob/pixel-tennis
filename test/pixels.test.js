import { describe, expect, it } from 'vitest';
import { pixelGrid } from '../src/render/pixels.js';

describe('pixelGrid', () => {
  const cases = [
    ['desktop 1920x950 @1x', 1920, 950, 1],
    ['desktop 1440x800 @2x', 1440, 800, 2],
    ['Pixel 7 portrait @2.625x', 412, 915, 2.625],
    ['iPhone portrait @3x', 390, 844, 3],
    ['phone landscape @2.75x', 892, 412, 2.75],
    ['tiny window @1x', 300, 200, 1],
  ];
  for (const [name, w, h, dpr] of cases) {
    it(`${name}: whole device pixels, screen covered`, () => {
      const g = pixelGrid(w, h, dpr);
      expect(Number.isInteger(g.px)).toBe(true);
      expect(g.px).toBeGreaterThanOrEqual(2);
      // the canvas covers the viewport and overhangs it by less than one render pixel
      expect(g.cssW * dpr).toBeGreaterThanOrEqual(Math.round(w * dpr));
      expect(g.cssW * dpr - Math.round(w * dpr)).toBeLessThan(g.px);
      expect(g.cssH * dpr).toBeGreaterThanOrEqual(Math.round(h * dpr));
      expect(g.cssH * dpr - Math.round(h * dpr)).toBeLessThan(g.px);
    });
  }

  it('gives a portrait phone about as many pixels across as a desktop has vertically', () => {
    const desk = pixelGrid(1920, 950, 1);
    const phone = pixelGrid(412, 915, 2.625);
    expect(phone.rw).toBeGreaterThan(desk.rh * 0.85);
    expect(phone.rw).toBeLessThan(desk.rh * 1.25);
  });

  it('keeps the old desktop look (3 px pixels on a 950 px tall window)', () => {
    expect(pixelGrid(1920, 950, 1).px).toBe(3);
  });

  it('treats a missing devicePixelRatio as 1', () => {
    expect(pixelGrid(800, 600, 0).px).toBe(pixelGrid(800, 600, 1).px);
  });
});
