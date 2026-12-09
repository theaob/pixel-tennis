import { describe, it, expect } from 'vitest';
import { TUT_STEPS, TUT_SHOTS, TUT_EACH, tutProgress, tutApply } from '../src/config/tutorial.js';

const at = (id) => tutProgress(TUT_STEPS.findIndex((s) => s.id === id));
const shot = (o) => ({ kind: 'shot', type: 'top', charge: 0, hot: false, aimed: false, blocked: false, ...o });

describe('tutorial steps', () => {
  it('has text for every step', () => {
    for (const s of TUT_STEPS) {
      expect(s.title).toBeTruthy();
      expect(s.touch).toBeTruthy();
      expect(s.need).toBeGreaterThan(0);
    }
  });

  it('counts only good serves and hints on bad timing', () => {
    const p = at('serve');
    expect(tutApply(p, { kind: 'serve', q: 'ok', early: true })).toMatch(/early/);
    expect(tutApply(p, { kind: 'serve', q: 'weak' })).toMatch(/slow/i);
    expect(tutApply(p, { kind: 'serve', q: 'good' })).toBe('rep');
    expect(tutApply(p, { kind: 'serve', q: 'perfect' })).toBe('done');
    expect(tutApply(p, { kind: 'serve', q: 'perfect' })).toBe('');
  });

  it('needs each of the four shots twice in the rally', () => {
    const p = at('shots');
    expect(TUT_STEPS[p.i].rally).toBe(true);
    expect(TUT_STEPS[p.i].need).toBe(TUT_SHOTS.length * TUT_EACH);
    expect(tutApply(p, shot({ type: 'top' }))).toBe('rep');
    expect(tutApply(p, shot({ type: 'top' }))).toBe('rep');
    expect(tutApply(p, shot({ type: 'top' }))).toMatch(/TOP done/);
    expect(tutApply(p, shot({ type: 'bunt' }))).toMatch(/four shot/);
    expect(tutApply(p, { kind: 'out' })).toMatch(/Out/);
    for (const t of ['slice', 'lob', 'drop', 'slice', 'lob']) expect(tutApply(p, shot({ type: t }))).toBe('rep');
    expect(tutApply(p, shot({ type: 'drop' }))).toBe('done');
    expect(p.st.hits).toEqual({ top: 2, slice: 2, lob: 2, drop: 2 });
  });

  it('wants a charged shot, then aim, hot, smash, super and a block', () => {
    let p = at('charge');
    expect(tutApply(p, shot({ charge: 0.1 }))).toMatch(/earlier/);
    expect(tutApply(p, { kind: 'miss' })).toMatch(/Missed/);
    expect(tutApply(p, shot({ charge: 0.6 }))).toBe('rep');
    p = at('aim');
    expect(tutApply(p, shot({ aimed: true }))).toBe('rep');
    p = at('hot');
    expect(tutApply(p, shot({ hot: true }))).toBe('done');
    p = at('smash');
    expect(tutApply(p, shot({ type: 'smash' }))).toBe('done');
    p = at('super');
    expect(tutApply(p, shot())).toMatch(/SUPER/);
    expect(tutApply(p, shot({ type: 'super' }))).toBe('done');
    p = at('block');
    expect(tutApply(p, { kind: 'knocked' })).toMatch(/Knocked/);
    expect(tutApply(p, shot({ blocked: true }))).toBe('done');
  });
});
