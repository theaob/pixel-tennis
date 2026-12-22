import { describe, expect, it } from 'vitest';
import { shade, SIZE, FRAMES } from '../src/render/shapes.js';

const count = (kind, f) => {
  const n = [0, 0, 0, 0];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) n[shade(kind, x, y, f)]++;
  return n;
};

describe('effect animation frames', () => {
  for (const kind of ['burst', 'ring', 'dust'])
    it(`${kind}: every frame shows something, and it breaks up at the end`, () => {
      const drawn = [];
      for (let f = 0; f < FRAMES; f++) {
        const [, col, white] = count(kind, f);
        drawn.push(col + white);
        expect(col + white, `frame ${f}`).toBeGreaterThan(20);
      }
      expect(drawn[FRAMES - 1]).toBeLessThan(Math.max(...drawn) * 0.6);
    });

  it('starts bright: the first burst frame has a white middle', () => {
    expect(shade('burst', SIZE / 2, SIZE / 2, 0)).toBe(2);
  });
});
