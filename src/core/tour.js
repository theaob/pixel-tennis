/**
 * Tour progress: which tournament and round is next, who you play, how hard
 * they are, and ranking points. Pure logic on top of the saved profile S.tour;
 * no DOM. See config/tour.js for the calendar.
 *
 * S.tour = { season, ev, round, res } where ev indexes CALENDAR, round counts
 * matches won in the current event, and res[ev] is your last result there
 * ({ r: round short name or 'W', pts, s: season }). Ranking points are the sum
 * of res, so each event's points stay until you play it again a season later,
 * like a rolling 52-week ranking.
 */
import { CALENDAR, TIERS, ROUNDS, courtOf } from '../config/tour.js';
import { TIMES, eraOf, gradeLook } from '../config/eras.js';
import { S } from './save.js';

/** The era being played. */
export const era = () => eraOf(S.era);

export const tierOf = (ev) => TIERS[ev.tier];

/** Name of round i (0 = first round) in an event with n rounds. */
export const roundOf = (n, i) => ROUNDS[n - 1 - i];

/** Small seeded generator so a tournament's draw is the same every time you look at it. */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return s / 4294967296;
  };
}

/**
 * The opponents you meet in event i of a season, one per round. Distinct
 * players from the era's field, weakest first (each era's players are ordered
 * by strength), so the final is the toughest match.
 */
export function drawFor(season, i, field = era().players) {
  const n = tierOf(CALENDAR[i]).rounds;
  const r = rng(season * 977 + i * 131 + 7);
  const idx = field.map((_, k) => k);
  for (let k = idx.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1));
    [idx[k], idx[j]] = [idx[j], idx[k]];
  }
  return idx
    .slice(0, n)
    .sort((a, b) => a - b)
    .map((k) => field[k]);
}

/** AI level for a match: rises through the season, with the tier, by round and each new season. */
export const levelFor = (season, i, round) => Math.floor(i * 0.4) + tierOf(CALENDAR[i]).lv + round + season * 7;

/** Everything about the next match on the tour. */
export function nextMatch() {
  const { season, ev: i, round } = S.tour;
  const ev = CALENDAR[i];
  const tier = tierOf(ev);
  const lv = levelFor(season, i, round);
  const e = era();
  const o = drawFor(season, i, e.players)[round];
  return {
    i,
    ev,
    tier,
    era: e,
    court: gradeLook(courtOf(ev), e),
    round,
    rname: roundOf(tier.rounds, round),
    opp: Object.assign({}, o, { lv, full: o.n }),
    lv,
  };
}

/** Close the current event with result index k into tier.pts (0 = champion) and move on. */
function closeEvent(k) {
  const { season, ev: i } = S.tour;
  const tier = tierOf(CALENDAR[i]);
  const r = k === 0 ? 'W' : ROUNDS[k - 1].short;
  const pts = tier.pts[k] || 0;
  S.tour.res[i] = { r, pts, s: season };
  S.tour.round = 0;
  S.tour.ev = i + 1;
  let newEra = null;
  if (S.tour.ev >= CALENDAR.length) {
    S.tour.ev = 0;
    S.tour.season++;
    // a first full season completes the era and opens the next one
    const k = TIMES.findIndex((e) => e.id === S.era);
    if (S.tour.season === 1 && TIMES[k + 1]) newEra = TIMES[k + 1];
  }
  return { r, pts, newEra };
}

/**
 * Record the match just played. Returns what happened:
 * { won, title, out, coins, pts, r, nextRound, newEra } where out/title mean the event is over
 * and newEra is the era that finishing this season just opened.
 */
export function recordMatch(won) {
  const tier = tierOf(CALENDAR[S.tour.ev]);
  const n = tier.rounds;
  const round = S.tour.round;
  if (!won) {
    // knocked out: points for the round you lost in (losing the final = runner-up)
    const { r, pts, newEra } = closeEvent(n - round);
    return { won, out: true, title: false, coins: 0, pts, r, newEra };
  }
  if (round + 1 >= n) {
    S.titles = (S.titles || 0) + 1;
    const { r, pts, newEra } = closeEvent(0);
    return { won, out: false, title: true, coins: tier.win + tier.title, pts, r, newEra };
  }
  S.tour.round = round + 1;
  return { won, out: false, title: false, coins: tier.win, pts: 0, nextRound: roundOf(n, round + 1) };
}

/** Ranking points: your last result at each event. */
export const rankPoints = () => S.tour.res.reduce((a, r) => a + ((r && r.pts) || 0), 0);

/** World ranking from points: #200 with none, about #60 after a slam title, #1 near 9000. */
export const rankFor = (pts) => Math.max(1, Math.min(200, Math.round(200 * Math.exp(-pts / 1700))));

/** Points held by the player ranked r in the wider field (the inverse of rankFor). */
const fieldPts = (r) => 1700 * Math.log(200 / r);

/**
 * The association's ranking (config/eras.js ASSOCIATION): one list for men and women.
 * The era's named stars sit at the top with points that shift a little each season; the
 * rest of the 200-strong field follows rankFor's curve. Your rank counts everyone above
 * you. Returns the named stars and you, best first: { p, pts, rank, me }.
 */
export function ranking(e = era(), season = S.tour.season, mine = rankPoints()) {
  const ps = e.players;
  const n = ps.length;
  const r = rng(season * 31 + e.year);
  const stars = ps.map((p, k) => ({ p, pts: Math.round(fieldPts(n - k) * (1 + 0.1 * r())), me: false }));
  const rows = stars.concat([{ p: null, pts: mine, me: true }]).sort((a, b) => b.pts - a.pts || a.me - b.me);
  // unnamed players ranked n+1..199 with more points than pts
  const field = (pts) => Math.max(0, Math.ceil(200 * Math.exp(-pts / 1700)) - 1 - n);
  for (const row of rows) row.rank = 1 + rows.filter((o) => o !== row && o.pts > row.pts).length + field(row.pts);
  return rows;
}

/** Your place in the association's ranking. */
export const myRank = () => ranking().find((r) => r.me).rank;
