import { describe, it, expect, beforeEach } from 'vitest';
import { CALENDAR, TIERS, SURFACES, courtOf, eventDates, dateRange } from '../src/config/tour.js';
import { NATIONS } from '../src/config/nations.js';
import { flagUrl } from '../src/ui/flags.js';
import { TOUR, SHOP } from '../src/config/data.js';
import { S, load } from '../src/core/save.js';
import { drawFor, levelFor, nextMatch, recordMatch, rankPoints, rankFor } from '../src/core/tour.js';

const tierCount = (t) => CALENDAR.filter((e) => e.tier === t).length;

describe('tour calendar', () => {
  it('has four slams: clay, grass, and hard by day and by night', () => {
    const slams = CALENDAR.filter((e) => e.tier === 'slam');
    expect(slams).toHaveLength(4);
    expect(new Set(slams.map((e) => e.court + (e.night ? '-night' : '')))).toEqual(
      new Set(['hard', 'clay', 'grass', 'hard-night']),
    );
  });
  it('gives every event its own court look and host country', () => {
    const looks = CALENDAR.map((e) => JSON.stringify(e.look));
    expect(new Set(looks).size).toBe(CALENDAR.length);
    expect(new Set(CALENDAR.map((e) => e.cc)).size).toBe(CALENDAR.length);
    for (const e of CALENDAR) {
      expect(NATIONS[e.cc], e.id).toBeTruthy();
      expect(flagUrl(e.cc)).toMatch(/^url\("data:image/);
      const c = courtOf(e);
      for (const k of ['in', 'out', 'ground', 'sky', 'wall', 'amb', 'sun', 'rest', 'fric'])
        expect(c[k], e.id + k).toBeDefined();
    }
  });
  it('has 1000 and 500 events too, all on known surfaces with unique ids', () => {
    expect(tierCount('m1000')).toBeGreaterThanOrEqual(3);
    expect(tierCount('t500')).toBeGreaterThanOrEqual(3);
    for (const e of CALENDAR) {
      expect(SURFACES[e.court]).toBeDefined();
      expect(TIERS[e.tier]).toBeDefined();
    }
    expect(new Set(CALENDAR.map((e) => e.id)).size).toBe(CALENDAR.length);
  });
  it('makes bigger tiers longer and worth more', () => {
    const { slam, m1000, t500 } = TIERS;
    expect(slam.rounds).toBeGreaterThan(m1000.rounds);
    expect(m1000.rounds).toBeGreaterThan(t500.rounds);
    expect(slam.pts[0]).toBeGreaterThan(m1000.pts[0]);
    expect(m1000.pts[0]).toBeGreaterThan(t500.pts[0]);
    for (const t of Object.values(TIERS)) expect(t.pts).toHaveLength(t.rounds + 1);
  });
  it('no longer sells courts', () => {
    expect(SHOP.some((i) => i.kind === 'court')).toBe(false);
  });
});

describe('draws and difficulty', () => {
  it('draws distinct opponents, toughest in the final, the same every time', () => {
    for (let i = 0; i < CALENDAR.length; i++) {
      const d = drawFor(0, i);
      expect(d).toHaveLength(TIERS[CALENDAR[i].tier].rounds);
      expect(new Set(d.map((o) => o.id)).size).toBe(d.length);
      const ix = d.map((o) => TOUR.indexOf(o));
      expect([...ix].sort((a, b) => a - b)).toEqual(ix);
      expect(drawFor(0, i)).toEqual(d);
    }
  });
  it('meets every tour player during a season', () => {
    const met = new Set(CALENDAR.flatMap((_, i) => drawFor(0, i).map((o) => o.id)));
    expect(met.size).toBe(TOUR.length);
  });
  it('gets harder by round and by season', () => {
    expect(levelFor(0, 0, 0)).toBe(0);
    expect(levelFor(0, 1, 1)).toBeGreaterThan(levelFor(0, 1, 0));
    expect(levelFor(1, 0, 0)).toBeGreaterThan(levelFor(0, CALENDAR.length - 1, 0));
  });
});

describe('playing through the tour', () => {
  beforeEach(() => load({ save: { coins: 0 } }));

  it('starts at the first event in the first round', () => {
    const m = nextMatch();
    expect(m.ev).toBe(CALENDAR[0]);
    expect(m.round).toBe(0);
    expect(m.opp.lv).toBe(0);
  });
  it('wins a title by winning every round, then moves on', () => {
    const n = TIERS[CALENDAR[0].tier].rounds;
    for (let k = 0; k < n - 1; k++) expect(recordMatch(true).title).toBe(false);
    const r = recordMatch(true);
    expect(r.title).toBe(true);
    expect(r.pts).toBe(TIERS[CALENDAR[0].tier].pts[0]);
    expect(S.titles).toBe(1);
    expect(S.tour.ev).toBe(1);
    expect(rankPoints()).toBe(r.pts);
  });
  it('knocks you out on a loss with points for the round reached', () => {
    S.tour.ev = 1; // a slam
    recordMatch(true); // through the first round
    const r = recordMatch(false); // out in the quarterfinal
    expect(r.out).toBe(true);
    expect(r.r).toBe('QF');
    expect(r.pts).toBe(TIERS.slam.pts[3]);
    expect(S.tour.ev).toBe(2);
    expect(S.tour.round).toBe(0);
  });
  it('rolls over to a new season and replaces last season’s points event by event', () => {
    S.tour.ev = CALENDAR.length - 1;
    S.tour.res[0] = { r: 'W', pts: 500, s: 0 };
    recordMatch(false);
    expect(S.tour.season).toBe(1);
    expect(S.tour.ev).toBe(0);
    recordMatch(false);
    expect(S.tour.res[0].s).toBe(1);
  });
  it('ranks from #200 down to #1', () => {
    expect(rankFor(0)).toBe(200);
    expect(rankFor(2000)).toBeLessThan(100);
    expect(rankFor(20000)).toBe(1);
  });
});

describe('old saves', () => {
  it('refunds bought courts once and drops the old stage counter', () => {
    load({
      save: {
        coins: 10,
        stage: 5,
        owned: ['shirt0', 'racket0', 'court0', 'court1', 'court3'],
        eq: { court: 'court3' },
      },
    });
    expect(S.coins).toBe(10 + 300 + 900);
    expect(S.owned.some((id) => id.startsWith('court'))).toBe(false);
    expect(S.eq.court).toBeUndefined();
    expect(S.stage).toBeUndefined();
    expect(S.tour.ev).toBe(0);
  });
});

describe('calendar dates', () => {
  it('starts every event on a Monday, in season order, without overlaps', () => {
    for (const year of [2027, 2028, 2031]) {
      let prevEnd = 0;
      for (const ev of CALENDAR) {
        const [a, b] = eventDates(ev, year);
        expect(a.getUTCDay(), ev.id).toBe(1);
        expect(a.getTime()).toBeGreaterThan(prevEnd);
        expect(b.getUTCFullYear()).toBe(year);
        expect(Math.round((b - a) / 86400000) + 1).toBe(TIERS[ev.tier].days);
        prevEnd = b.getTime();
      }
    }
  });
  it('formats date ranges within and across months', () => {
    expect(dateRange(CALENDAR[0], 2027)).toBe('Jan 4 – 10');
    const sky = CALENDAR.find((e) => e.id === 'skyline');
    expect(dateRange(sky, 2027)).toMatch(/^Aug \d+ – Sep \d+$/);
  });
});
