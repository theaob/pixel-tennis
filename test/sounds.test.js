import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { SOUNDS } from '../src/config/sounds.js';
import { SHOT } from '../src/config/data.js';
import { SURFACES } from '../src/config/tour.js';

describe('sounds', () => {
  it('has one for every shot and every surface', () => {
    for (const s of Object.keys(SHOT)) expect(SOUNDS, s).toHaveProperty(s);
    for (const s of Object.values(SURFACES)) expect(SOUNDS, s.name).toHaveProperty(s.name.toLowerCase());
  });

  it('has every sound the code plays by name', () => {
    const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.js'));
    const code = files.map((f) => readFileSync('src/' + f, 'utf8')).join('\n');
    const names = [...code.matchAll(/\bsfx(?:At)?\('(\w+)'/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(10);
    for (const n of names) expect(SOUNDS, n).toHaveProperty(n);
  });

  it('uses values Web Audio accepts', () => {
    for (const [name, layers] of Object.entries(SOUNDS))
      for (const l of layers) {
        expect(['noise', 'square', 'triangle', 'sawtooth', 'sine'], name).toContain(l.w);
        expect(l.f, name).toBeGreaterThan(20);
        if (l.to != null) expect(l.to, name).toBeGreaterThan(20); // exponential slides cannot reach 0
        expect(l.v, name).toBeGreaterThan(0);
        expect(l.v, name).toBeLessThan(1);
        expect(l.a || 0.002, name).toBeLessThan(l.d);
      }
  });
});
