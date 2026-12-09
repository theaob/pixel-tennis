import { describe, it, expect, beforeEach } from 'vitest';
import { TIMES, LEGENDS, ASSOCIATION, STYLE_NAMES, STYLES, eraOf, gradeColor, gradeLook } from '../src/config/eras.js';
import { ROSTER, TOUR } from '../src/config/data.js';
import { CALENDAR, TIERS, courtOf } from '../src/config/tour.js';
import { NATIONS, nationOf } from '../src/config/nations.js';
import { flagUrl } from '../src/ui/flags.js';
import { S, load, setEra, tourOf, charOf, eraOpen } from '../src/core/save.js';
import { drawFor, nextMatch, recordMatch, ranking, myRank, rankFor } from '../src/core/tour.js';

describe('eras', () => {
  it('runs from the 70s to today, oldest first, with today as the existing tour', () => {
    expect(TIMES.map((e) => e.id)).toEqual(['70s', '80s', '90s', '00s', '10s', 'now']);
    for (let i = 1; i < TIMES.length; i++) expect(TIMES[i].year).toBeGreaterThan(TIMES[i - 1].year);
    expect(eraOf('now').players).toBe(TOUR);
    expect(eraOf('nope').id).toBe('now');
  });
  it('plays the 70s with a white ball and wooden frames', () => {
    expect(eraOf('70s').ball).not.toBe(eraOf('now').ball);
    expect(eraOf('70s').racket).toBe(0x9a6a3a);
  });
  it('has enough stars in every era for a slam draw, men and women in the old eras', () => {
    for (const e of TIMES) {
      expect(e.players.length, e.id).toBeGreaterThanOrEqual(Math.max(...Object.values(TIERS).map((t) => t.rounds)));
      if (e.id !== 'now') expect(new Set(e.players.map((p) => p.g))).toEqual(new Set(['m', 'f']));
    }
  });
  it('gives every star a unique id, a flag, a style and playable stats', () => {
    const ids = [...ROSTER, ...LEGENDS].map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of LEGENDS) {
      expect(NATIONS[nationOf(p)], p.id).toBeTruthy();
      expect(flagUrl(nationOf(p))).toMatch(/^url\("data:image/);
      expect(STYLE_NAMES[p.style], p.id).toBeTruthy();
      expect(STYLES[p.style], p.id).toBeTruthy();
      for (const k of ['spd', 'pow', 'ctl', 'rch']) {
        expect(p[k], p.id + k).toBeGreaterThan(0.8);
        expect(p[k], p.id + k).toBeLessThan(1.45);
      }
      expect(charOf(p.id).n).toBe(p.n);
    }
  });
  it('never uses a real player’s name', () => {
    const real =
      /borg|connors|mcenroe|lendl|becker|sampras|agassi|federer|nadal|djokovic|evert|navratilova|graf|seles|williams|hingis|henin|roddick|hewitt|safin|vilas|nastase|edberg|wilander|noah|muster|rios|ivanisevic|goolagong|rosewall|laver|newcombe|bjorn|björn|rafa|roger|serena|venus|pete|andre|ivan|boris|stefan|chris|martina|steffi|monica|martina|lleyton|marat|justine|djokovic|novak|nole|murray|wawrinka|potro|delpo|halep|simona|kvitova|petra|sharapova|maria|stan\b|andy|juan/i;
    for (const p of LEGENDS) {
      expect(p.n, p.id).not.toMatch(real);
      expect(p.d, p.id).not.toMatch(real);
    }
    expect(ASSOCIATION.name).not.toMatch(/ATP|WTA|ITF/);
  });
  it('grades court colours per era, leaving today untouched', () => {
    const c = courtOf(CALENDAR[0]);
    expect(gradeLook(c, eraOf('now'))).toBe(c);
    const g = gradeLook(c, eraOf('70s'));
    expect(g.in).not.toBe(c.in);
    expect(g.rest).toBe(c.rest);
    expect(gradeColor(0xffffff, null)).toBe(0xffffff);
  });
});

describe('unlocking eras', () => {
  it('starts a new player in the 70s with only the 70s open', () => {
    load({ save: { era: '70s' } });
    expect(S.era).toBe('70s');
    expect(TIMES.filter((e) => eraOpen(e.id)).map((e) => e.id)).toEqual(['70s']);
    setEra('80s');
    expect(S.era).toBe('70s');
  });
  it('opens the next era after a full season of the one before', () => {
    load({ save: { era: '70s' } });
    S.tour.ev = CALENDAR.length - 1;
    const r = recordMatch(false);
    expect(S.tour.season).toBe(1);
    expect(r.newEra.id).toBe('80s');
    expect(eraOpen('80s')).toBe(true);
    expect(eraOpen('90s')).toBe(false);
    setEra('80s');
    expect(S.era).toBe('80s');
    expect(eraOpen('70s')).toBe(true);
  });
  it('keeps a profile from before eras on today’s tour, with the 70s open too', () => {
    load({ save: { coins: 5, tour: { season: 0, ev: 3, round: 0, res: [] } } });
    expect(S.era).toBe('now');
    expect(eraOpen('now')).toBe(true);
    expect(eraOpen('70s')).toBe(true);
    expect(eraOpen('80s')).toBe(false);
  });
});

describe('playing an era', () => {
  beforeEach(() => load({ save: { coins: 0 } }));

  it('keeps old profiles on today’s tour', () => {
    expect(S.era).toBe('now');
    expect(nextMatch().era.id).toBe('now');
  });
  it('draws opponents from the era’s field and meets them all in a season', () => {
    for (const e of TIMES) {
      const met = new Set();
      for (let i = 0; i < CALENDAR.length; i++) {
        const d = drawFor(0, i, e.players);
        const ix = d.map((o) => e.players.indexOf(o));
        expect(ix.every((k) => k >= 0)).toBe(true);
        expect([...ix].sort((a, b) => a - b)).toEqual(ix);
        d.forEach((o) => met.add(o.id));
      }
      expect(met.size, e.id).toBe(e.players.length);
    }
  });
  it('keeps each era’s tour when switching', () => {
    S.eraOpen.push('70s');
    recordMatch(true);
    const now = JSON.stringify(S.tour);
    setEra('70s');
    expect(S.era).toBe('70s');
    expect(S.tour.round).toBe(0);
    expect(eraOf('70s').players).toContain(drawFor(0, 0)[0]);
    expect(nextMatch().era.id).toBe('70s');
    recordMatch(false);
    expect(S.tour.ev).toBe(1);
    setEra('now');
    expect(JSON.stringify(S.tour)).toBe(now);
    expect(tourOf('70s').ev).toBe(1);
  });
});

describe('association ranking', () => {
  beforeEach(() => load({ save: { coins: 0 } }));

  it('puts the era’s stars on top, men and women in one list', () => {
    for (const e of TIMES) {
      const rows = ranking(e, 0, 0);
      const stars = rows.filter((r) => !r.me);
      expect(stars).toHaveLength(e.players.length);
      expect(stars.map((r) => r.rank).sort((a, b) => a - b)).toEqual(stars.map((_, i) => i + 1));
    }
  });
  it('ranks you #200 with no points and #1 above every star', () => {
    expect(myRank()).toBe(200);
    expect(ranking(eraOf('70s'), 0, 20000).find((r) => r.me).rank).toBe(1);
  });
  it('stays close to the old world ranking curve below the stars', () => {
    for (const pts of [500, 2000, 4000]) {
      const r = ranking(eraOf('80s'), 0, pts).find((x) => x.me).rank;
      expect(Math.abs(r - rankFor(pts))).toBeLessThanOrEqual(2);
    }
  });
});
