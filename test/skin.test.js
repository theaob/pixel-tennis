import { describe, expect, it } from 'vitest';
import { frameGrid, ballGrid, ringGrid, gridSvg, mix, skinVars, FRAMES, C } from '../src/ui/skin.js';

describe('pixel skin', () => {
  it('frames are (2k+1) square with notched corners and a filled centre', () => {
    const g = frameGrid(FRAMES.card);
    const k = FRAMES.card.rings.length;
    expect(g.length).toBe(2 * k + 1);
    expect(g[0][0]).toBeNull(); // notch
    expect(g[0][k]).toBe(C.ink); // outline in the middle of the top edge
    expect(g[k][k]).toBe(C.paper);
  });

  it('key buttons are light on top and dark at the bottom', () => {
    const g = frameGrid(FRAMES.big);
    expect(g[1][3]).toBe(C.ballHi);
    expect(g[5][3]).toBe(C.ballLo);
    expect(g[4][3]).toBe(C.ballLo); // thick bottom
  });

  it('balls have an outline and stay inside their grid', () => {
    const g = ballGrid(22, { fill: '#ff0000', lo: '#880000', hi: '#ffaaaa', seam: '#ffffff' });
    expect(g[0][11]).toBe(C.ink);
    expect(g[11][0]).toBe(C.ink);
    expect(g[0][0]).toBeNull();
    expect(g.flat()).toContain('#ffffff');
  });

  it('rings are hollow', () => {
    const g = ringGrid(26, '#fff', { w: 1 });
    expect(g[13][13]).toBeNull();
    expect(g[13][0]).toBe('#fff');
  });

  it('svg merges runs and mix blends colours', () => {
    expect(gridSvg([['#000', '#000', null]])).toContain('width="2" height="1"');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('publishes every variable the stylesheets use', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const css = readdirSync('src/styles')
      .map((f) => readFileSync('src/styles/' + f, 'utf8'))
      .join('\n');
    const used = new Set(css.match(/--(?:fr|px)-[a-z-]+/g));
    used.delete('--px'); // size variable, not an image
    const vars = skinVars();
    for (const v of used) expect(vars, v).toHaveProperty(v);
    for (const val of Object.values(vars)) expect(val).toMatch(/^url\("data:image\/svg\+xml,/);
  });
});
