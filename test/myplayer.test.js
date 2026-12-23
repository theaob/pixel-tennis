import { describe, it, expect, beforeEach } from 'vitest';
import { ROSTER } from '../src/config/data.js';
import {
  FIELDS,
  PIP,
  NAME_MAX,
  COUNTRIES,
  cleanLook,
  cleanName,
  lookToPlayer,
  randomLook,
  valuesOf,
} from '../src/config/myplayer.js';
import { buildOf, kitOf } from '../src/config/looks.js';
import { S, load, charOf, myStats } from '../src/core/save.js';
import { flagUrl } from '../src/ui/flags.js';
import { kitGrid } from '../src/ui/icons.js';
import { portraitGrid, PORTRAIT } from '../src/ui/portrait.js';
import { hex } from '../src/core/util.js';

const pip = ROSTER[0];
const choices = FIELDS.filter((f) => f.t !== 'name');

describe('your player', () => {
  it('starts as Pip, exactly as before', () => {
    const r = lookToPlayer(pip, PIP);
    for (const k of ['id', 'n', 'c', 'skin', 'hair', 'band']) expect(r[k], k).toBe(pip[k]);
    expect(buildOf(r)).toEqual(buildOf(pip));
    expect(kitOf(r)).toEqual(kitOf(pip));
  });

  it('has a valid default and no repeated choices in every field', () => {
    for (const f of choices) {
      const v = valuesOf(f);
      expect(v, f.k).toContain(PIP[f.k]);
      expect(new Set(v).size, f.k).toBe(v.length);
    }
    expect(FIELDS.map((f) => f.k).sort()).toEqual(Object.keys(PIP).sort());
  });

  it('repairs broken saves', () => {
    expect(cleanLook(undefined)).toEqual(PIP);
    expect(cleanLook({ hairdo: 'wig', skin: 'red', cc: 'XXX', n: '  ', extra: 1 })).toEqual(PIP);
    expect(cleanLook({ hairdo: 'bald' })).toEqual({ ...PIP, hairdo: 'bald' });
  });

  it('keeps names short and free of markup', () => {
    expect(cleanName('<img src=x>"&')).toBe('img srcx');
    expect(cleanName('  Çağla   Şen ')).toBe('Çağla Şen');
    expect([...cleanName('A'.repeat(40))]).toHaveLength(NAME_MAX);
  });

  it('never changes the stats', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
      const m = randomLook({ ...PIP, n: 'Onur', cc: 'TUR' }, rnd);
      expect(cleanLook(m)).toEqual(m);
      expect([m.n, m.cc]).toEqual(['Onur', 'TUR']);
      const r = lookToPlayer(pip, m);
      for (const k of ['spd', 'pow', 'ctl', 'rch', 'spin']) expect(r[k]).toBe(pip[k]);
      const g = portraitGrid(r);
      expect(g.length).toBe(PORTRAIT);
      expect(g.every((row) => row.length === PORTRAIT)).toBe(true);
    }
  });

  it('draws a flag for every country and a picture for every shirt design', () => {
    for (const c of COUNTRIES) expect(flagUrl(c)).toMatch(/^url/);
    const kits = valuesOf(FIELDS.find((f) => f.k === 'kit'));
    const pics = kits.map((k) => JSON.stringify(kitGrid(k, '#ff0000', '#0000ff')));
    expect(new Set(pics).size).toBe(kits.length);
  });
});

describe('your player in the save', () => {
  beforeEach(() => load({ save: { era: '70s', me: { n: 'Onur', cc: 'TUR', shirt: 0xffffff } } }));

  it('is who you play as', () => {
    expect(charOf('pip')).toMatchObject({ id: 'pip', n: 'Onur', cc: 'TUR', c: 0xffffff });
    expect(myStats().n).toBe('Onur');
  });

  it('wears the shop kit when one is on', () => {
    S.owned.push('shirt1');
    S.eq.shirt = 'shirt1';
    expect(hex(charOf('pip').c)).toBe('#3fe0a0');
  });

  it('is plain Pip in saves from before', () => {
    load({ save: { era: '70s', char: 'pip' } });
    expect(S.me).toEqual(PIP);
  });
});
