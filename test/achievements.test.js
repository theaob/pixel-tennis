import { beforeEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/config/achievements.js';
import { SHOP } from '../src/config/data.js';
import { CALENDAR } from '../src/config/tour.js';
import { TIMES } from '../src/config/eras.js';
import { S, load } from '../src/core/save.js';
import { collect, earnedCount, isEarned, progressOf, tally } from '../src/core/achievements.js';
import { recordMatch } from '../src/core/tour.js';
import { matchFeats } from '../src/game/achievements.js';
import { parseIds, pending, resName } from '../src/core/playgames.js';
import { ART, MEDAL, medalGrid } from '../src/ui/medals.js';

const get = (id) => ACHIEVEMENTS.find((a) => a.id === id);
const ids = (list) => list.map((a) => a.id);
beforeEach(() => load({ save: { era: '70s' } }));

describe('achievement list', () => {
  it('follows the Google Play rules', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(10);
    for (const k of ['id', 'n', 'd']) expect(new Set(ACHIEVEMENTS.map((a) => a[k])).size, k).toBe(ACHIEVEMENTS.length);
    expect(new Set(ACHIEVEMENTS.map((a) => resName(a.n))).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) {
      expect(a.n, a.id).toMatch(/^[A-Za-z0-9 ]{1,100}$/); // also keeps Google's resource names predictable
      expect(a.d, a.id).toMatch(/^[^,"\n]{1,500}$/);
      expect(a.pts % 5, a.id).toBe(0);
      expect(a.pts).toBeGreaterThanOrEqual(5);
      expect(a.pts).toBeLessThanOrEqual(200);
      if (a.inc) expect(a.goal, a.id).toBeGreaterThanOrEqual(2);
      if (a.inc) expect(a.goal, a.id).toBeLessThanOrEqual(10000);
    }
    expect(ACHIEVEMENTS.reduce((s, a) => s + a.pts, 0)).toBeLessThanOrEqual(2000);
  });

  it('has a different, whole medal for each', () => {
    for (const [k, g] of Object.entries(ART)) expect(new Set(g.map((r) => r.length)), k).toEqual(new Set([14]));
    const pics = ACHIEVEMENTS.map((a) => {
      const g = medalGrid(a);
      expect(g.length).toBe(MEDAL);
      expect(g.every((r) => r.length === MEDAL)).toBe(true);
      return JSON.stringify(g);
    });
    expect(new Set(pics).size).toBe(pics.length);
  });

  it('can all be earned', () => {
    S.wins = 50;
    S.titles = 10;
    S.best = 20;
    S.streak = 7;
    S.owned = SHOP.map((i) => i.id);
    S.unlocked = TIMES.flatMap((e) => e.players.map((p) => p.id));
    for (const a of ACHIEVEMENTS) if (a.k === 'stat') S.st[a.of] = Math.max(S.st[a.of] || 0, a.goal || 1);
    const res = CALENDAR.map((e) => ({ r: 'W', pts: { slam: 2000, m1000: 1000, t500: 500 }[e.tier], s: 0 }));
    for (const e of TIMES) S.tours[e.id] = { season: 1, ev: 0, round: 0, res };
    S.tour = S.tours[S.era];
    collect();
    expect(ACHIEVEMENTS.filter((a) => !isEarned(a))).toEqual([]);
  });
});

describe('earning achievements', () => {
  it('starts with none and gives each one once', () => {
    expect(collect()).toEqual([]);
    S.wins = 1;
    expect(ids(collect())).toEqual(['win1']);
    expect(collect()).toEqual([]);
    expect(earnedCount()).toBe(1);
  });

  it('keeps an achievement when its value drops again', () => {
    S.streak = 7;
    collect();
    S.streak = 1;
    expect(progressOf(get('streak7'))).toBe(7);
  });

  it('credits saves from before achievements', () => {
    const i = CALENDAR.findIndex((e) => e.id === 'sunburst');
    const res = [];
    res[i] = { r: 'W', pts: 2000, s: 0 };
    load({ save: { era: '80s', wins: 12, titles: 1, tour: { season: 0, ev: i + 1, round: 0, res }, tours: {} } });
    expect(ids(collect())).toEqual(expect.arrayContaining(['win1', 'win10', 'title1', 'sunburst']));
  });

  it('remembers a title after a later loss at the same event', () => {
    while (!recordMatch(true).title);
    collect();
    S.tour.ev = 0;
    recordMatch(false);
    collect();
    expect(progressOf(get('events'))).toBe(1);
  });

  it('knows an unbeaten run from one with a lost game', () => {
    const run = (lost) => {
      lost.forEach((lostGames, round) =>
        matchFeats({ won: true, lostGames, lostFirst: false, round, title: round === lost.length - 1 }),
      );
      return S.st.flawless || 0;
    };
    expect(run([0, 1, 0])).toBe(0);
    expect(run([1, 0, 0])).toBe(0);
    expect(run([0, 0, 0])).toBe(1);
    expect(S.st.clean).toBe(7);
  });
});

describe('Google Play ids', () => {
  const xml = `<?xml version="1.0"?><!-- <string name="app_id">0</string> --><resources>
    <string name="app_id" translatable="false">123456789</string>
    <string name="achievement_off_the_mark" translatable="false">CgkIabc</string>
    <string name="achievement_hot_hand" translatable="false">CgkIhot</string></resources>`;

  it('reads the Play Console resource file', () => {
    expect(parseIds(xml)).toEqual({
      app_id: '123456789',
      achievement_off_the_mark: 'CgkIabc',
      achievement_hot_hand: 'CgkIhot',
    });
  });

  it('reports each step of progress once', () => {
    const sent = {};
    const map = parseIds(xml);
    expect(pending(sent, map)).toEqual({ unlock: [], steps: [] });
    S.wins = 1;
    tally('hot', 4);
    collect();
    expect(pending(sent, map)).toEqual({ unlock: ['CgkIabc'], steps: [{ id: 'CgkIhot', n: 4 }] });
    expect(pending(sent, map)).toEqual({ unlock: [], steps: [] });
  });
});

describe('the ids in the Android project', async () => {
  const { default: file } = await import('../android/app/src/main/res/values/games-ids.xml?raw');
  const map = parseIds(file);
  it('are either not set up yet or cover every achievement', () => {
    expect(map.app_id).toMatch(/^\d+$/);
    if (map.app_id === '0') return;
    for (const a of ACHIEVEMENTS) expect(map[resName(a.n)], a.n).toBeTruthy();
  });
});
