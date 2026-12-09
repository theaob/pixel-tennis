/**
 * The tour calendar: a season of tournaments on four surfaces. Courts are no
 * longer bought; each event is played on its own surface.
 *
 * Tiers follow the shape of the real tour without its names: four slams
 * (one per surface), 1000-point events and 500-point events. Bigger tiers
 * have bigger draws (more rounds), tougher opponents and more points and coins,
 * and run for more days on the calendar.
 * All tournament names are made up.
 */

/**
 * Surfaces: how the ball plays. rest = bounce multiplier, fric = friction on the
 * bounce. Each event adds its own look on top (see CALENDAR).
 */
// prettier-ignore
export const SURFACES = {
  hard: { name: 'Hard', rest: 1, fric: 1, d: 'Even bounce' },
  clay: { name: 'Clay', rest: 1.1, fric: 0.88, d: 'Slow, high bounce' },
  grass: { name: 'Grass', rest: 0.86, fric: 1.06, d: 'Fast, low bounce' },
};

/**
 * Tiers. rounds = matches to win the title. pts = ranking points by how far you
 * got, champion first (W, F, SF, QF, R16). lv = difficulty added on top of the
 * season's level. win = coins per match won, title = coins for the trophy.
 * days = how long the event runs on the calendar.
 */
// prettier-ignore
export const TIERS = {
  slam: { name: 'Slam', short: 'SLAM', rounds: 4, lv: 3, pts: [2000, 1200, 720, 360, 180], win: 50, title: 300, days: 14 },
  m1000: { name: '1000', short: '1000', rounds: 3, lv: 2, pts: [1000, 600, 360, 180], win: 40, title: 150, days: 10 },
  t500: { name: '500', short: '500', rounds: 2, lv: 0, pts: [500, 300, 180], win: 30, title: 80, days: 7 },
};

/** Round names counted back from the final: index 0 is the final. */
export const ROUNDS = [
  { short: 'F', name: 'Final' },
  { short: 'SF', name: 'Semifinal' },
  { short: 'QF', name: 'Quarterfinal' },
  { short: 'R16', name: 'Round of 16' },
];

/**
 * One season, in calendar order. wk = week of the year it starts (0 = the
 * first Monday of January), cc = host
 * country (flag from ui/flags.js), court = surface, night = played under lights.
 * look = the venue's own colours: in/out areas, grass around the court, sky and
 * back walls, plus light levels (amb, sun). The four slams: a summer hard-court
 * slam, a clay slam, a grass slam and a night-session hard-court slam.
 */
// prettier-ignore
export const CALENDAR = [
  { id: 'harbour', n: 'Harbour Open', cc: 'NZL', tier: 't500', court: 'hard', wk: 0,
    look: { in: 0x2f8fb8, out: 0x2a6f9a, ground: 0x3fae5f, sky: 0x9fe0ff, wall: 0x1f4f6b, amb: 0.64, sun: 0.75 } },
  { id: 'sunburst', n: 'Sunburst Open', cc: 'AUS', tier: 'slam', court: 'hard', wk: 2,
    look: { in: 0x2f7fe0, out: 0x2450a8, ground: 0x3fae5f, sky: 0x7fd0ff, wall: 0x14306e, amb: 0.66, sun: 0.8 } },
  { id: 'mirage', n: 'Desert Mirage', cc: 'ARE', tier: 'm1000', court: 'hard', wk: 9,
    look: { in: 0x7a5ac8, out: 0x3e9a6a, ground: 0xd8b878, sky: 0xffe0a8, wall: 0x5a3a7a, amb: 0.66, sun: 0.8 } },
  { id: 'oldtown', n: 'Old Town Open', cc: 'ARG', tier: 't500', court: 'clay', wk: 14,
    look: { in: 0xc8643a, out: 0xb85a30, ground: 0x5aa64e, sky: 0xbfe4ff, wall: 0x2a5a8a, amb: 0.62, sun: 0.75 } },
  { id: 'riviera', n: 'Riviera Cup', cc: 'MCO', tier: 'm1000', court: 'clay', wk: 15,
    look: { in: 0xdc7c4a, out: 0xcc6c3e, ground: 0x4a8f5a, sky: 0x6fc8ff, wall: 0x2a7ab8, amb: 0.64, sun: 0.78 } },
  { id: 'terracotta', n: 'Terracotta Open', cc: 'FRA', tier: 'slam', court: 'clay', wk: 20,
    look: { in: 0xd2693a, out: 0xc25b2f, ground: 0x5aa64e, sky: 0xffd29a, wall: 0x2a6b3c, amb: 0.62, sun: 0.75 } },
  { id: 'seaside', n: 'Seaside Open', cc: 'NED', tier: 't500', court: 'grass', wk: 23,
    look: { in: 0x6ac852, out: 0x58b244, ground: 0x4aa64a, sky: 0xc8ecff, wall: 0xe07a1a, amb: 0.64, sun: 0.72 } },
  { id: 'crown', n: 'Crown Lawn Championships', cc: 'GBR', tier: 'slam', court: 'grass', wk: 26,
    look: { in: 0x5cbf4a, out: 0x4aa63c, ground: 0x3f9a3c, sky: 0xa8e6ff, wall: 0x4a2a6a, amb: 0.62, sun: 0.75 } },
  { id: 'maple', n: 'Maple Leaf Cup', cc: 'CAN', tier: 'm1000', court: 'hard', wk: 31,
    look: { in: 0x3060b8, out: 0xb8443a, ground: 0x3f9a50, sky: 0xa0dcff, wall: 0x7a1f1f, amb: 0.62, sun: 0.75 } },
  { id: 'skyline', n: 'Skyline Open', cc: 'USA', tier: 'slam', court: 'hard', night: true, wk: 34,
    look: { in: 0x2c4fb8, out: 0x1d6a45, ground: 0x173d2c, sky: 0x181a40, wall: 0x0f2a22, amb: 0.42, sun: 0.85 } },
  { id: 'lantern', n: 'Lantern Open', cc: 'CHN', tier: 't500', court: 'hard', night: true, wk: 39,
    look: { in: 0x2f8f6a, out: 0x1f5f8a, ground: 0x1a3a2a, sky: 0x2a1030, wall: 0x6a1414, amb: 0.44, sun: 0.85 } },
  { id: 'arena', n: 'Grand Arena Cup', cc: 'GER', tier: 'm1000', court: 'hard', night: true, wk: 43,
    look: { in: 0x34345a, out: 0x22223a, ground: 0x15151f, sky: 0x0c0c16, wall: 0x3a1018, amb: 0.5, sun: 0.82 } },
];

/** An event's court: its surface's bounce with the venue's look. */
export const courtOf = (ev) => Object.assign({}, SURFACES[ev.court], ev.look);

/** Surface label for the calendar, e.g. 'Hard · night'. */
export const surfaceName = (ev) => SURFACES[ev.court].name + (ev.night ? ' · night' : '');

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The calendar year a season is played in; base = the era's first year (config/eras.js). */
export const seasonYear = (season, base = 2027) => base + season;

const DAY = 86400000;
/** First Monday of January (UTC). */
const firstMonday = (year) => {
  const d = new Date(Date.UTC(year, 0, 1));
  return new Date(d.getTime() + ((8 - d.getUTCDay()) % 7) * DAY);
};

/** An event's first and last day (UTC dates) in a given year. */
export function eventDates(ev, year) {
  const start = new Date(firstMonday(year).getTime() + ev.wk * 7 * DAY);
  return [start, new Date(start.getTime() + (TIERS[ev.tier].days - 1) * DAY)];
}

/** 'Jan 15 – 28' or 'Aug 24 – Sep 6'. */
export function dateRange(ev, year) {
  const [a, b] = eventDates(ev, year);
  const md = (d) => MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
  return md(a) + ' – ' + (a.getUTCMonth() === b.getUTCMonth() ? b.getUTCDate() : md(b));
}
