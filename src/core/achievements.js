/**
 * Achievement progress, worked out from the saved profile S. No DOM, no Google Play:
 * game/achievements.js announces and syncs what this finds.
 *
 * S.st = lifetime counters nothing else keeps; S.ach = { id: 1 } for every achievement earned.
 * An earned achievement stays earned, even if its value drops later (a broken streak).
 */
import { ACHIEVEMENTS } from '../config/achievements.js';
import { SHOP } from '../config/data.js';
import { CALENDAR } from '../config/tour.js';
import { TIMES } from '../config/eras.js';
import { S, tourOf, eraDone } from './save.js';
import { ranking } from './tour.js';

const RACKETS = SHOP.filter((i) => i.kind === 'racket').map((i) => i.id);
const wonEvents = (test = () => true) => CALENDAR.filter((e) => S.st.ev[e.id] && test(e)).length;

/** What each kind of achievement measures. */
const VALUE = {
  stat: (a) => S.st[a.of] || 0,
  wins: () => S.wins,
  titles: () => S.titles,
  rally: () => S.best,
  streak: () => S.streak,
  rackets: () => RACKETS.filter((id) => S.owned.includes(id)).length,
  event: (a) => (S.st.ev[a.of] ? 1 : 0),
  slams: () => wonEvents((e) => e.tier === 'slam'),
  events: () => wonEvents(),
  rank: (a) => (S.st.rank <= a.of ? 1 : 0),
  beat: (a) => (S.unlocked.includes(a.of) ? 1 : 0),
  era: (a) => (eraDone(a.of) ? 1 : 0),
};

export const goalOf = (a) => a.goal || 1;
export const isEarned = (a) => !!S.ach[a.id];
/** Progress towards an achievement, 0..goal. */
export const progressOf = (a) => (isEarned(a) ? goalOf(a) : Math.min(goalOf(a), VALUE[a.k](a)));
export const earnedCount = () => ACHIEVEMENTS.filter(isEarned).length;

/** Add v to a lifetime counter (see k: 'stat' in config/achievements.js). */
export function tally(key, v = 1) {
  S.st[key] = (S.st[key] || 0) + v;
}

/**
 * Remember the tournaments won and the best world ranking, which the tour itself forgets
 * as seasons go by. Looks at every era's tour, so it also credits saves from before achievements.
 */
export function noteTour() {
  for (const e of TIMES) {
    const t = tourOf(e.id);
    if (!t) continue;
    t.res.forEach((r, i) => {
      if (r && r.r === 'W') S.st.ev[CALENDAR[i].id] = 1;
    });
    const pts = t.res.reduce((a, r) => a + ((r && r.pts) || 0), 0);
    if (pts) S.st.rank = Math.min(S.st.rank, ranking(e, t.season, pts).find((r) => r.me).rank);
  }
}

/** Mark everything newly reached as earned and return it. The caller saves. */
export function collect() {
  noteTour();
  const fresh = ACHIEVEMENTS.filter((a) => !isEarned(a) && VALUE[a.k](a) >= goalOf(a));
  for (const a of fresh) S.ach[a.id] = 1;
  return fresh;
}
