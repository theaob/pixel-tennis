/**
 * Player profile persisted in localStorage: coins, tour progress, unlocks,
 * shop items, settings and the daily streak/challenge.
 *
 * `S` is a single shared object. It is mutated in place (never reassigned),
 * so every module that imports it sees the same data. Call save() after changes.
 */
import { ROSTER, CHALLENGES, SHOP } from '../config/data.js';
import { LEGENDS, TIMES, eraOf } from '../config/eras.js';
import { PIP, cleanLook, lookToPlayer } from '../config/myplayer.js';

const STORAGE_KEY = 'pixelRally.v2';

const DEFAULTS = {
  coins: 0,
  tour: { season: 0, ev: 0, round: 0, res: [] }, // the current era's tour, see core/tour.js
  era: '70s', // era being played (config/eras.js); new players start in the 70s
  tours: {}, // the other eras' tours, kept while you play another era
  eraOpen: [], // eras open without finishing the one before (saves from before eras: today's tour)
  titles: 0,
  wins: 0,
  best: 0, // best rally
  streak: 0,
  lastDay: '',
  hits: 0, // lifetime shots, used to fade out coaching tips
  seenTut: false, // finished or skipped the tutorial (offered before the first match)
  auto: true, // auto-move: the stick only aims
  char: 'pip',
  me: PIP, // how your own player looks (config/myplayer.js)
  unlocked: ['pip'],
  owned: ['shirt0', 'racket0'],
  eq: { shirt: 'shirt0', racket: 'racket0' },
  ch: { day: '', i: 0, prog: 0, done: false }, // today's challenge
  st: { ev: {}, rank: 200 }, // lifetime counters, tournaments won and best ranking (core/achievements.js)
  ach: {}, // achievements earned
  sound: true,
  voice: true,
};

export const S = {};

const clone = (o) => JSON.parse(JSON.stringify(o));

/** Load the profile. `hot.save` is a snapshot from the artifact host's hot reload, if any. */
export function load(hot) {
  let s = hot && hot.save ? hot.save : null;
  if (!s) {
    try {
      s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
      /* corrupt or blocked storage: start fresh */
    }
  }
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, clone(DEFAULTS), s || {});
  // a profile from before eras keeps playing today's tour, which stays open
  if (s && !('era' in s)) {
    S.era = 'now';
    S.eraOpen = ['now'];
  }
  S.eq = Object.assign({}, DEFAULTS.eq, S.eq);
  S.ch = Object.assign({}, DEFAULTS.ch, S.ch);
  S.st = Object.assign(clone(DEFAULTS.st), S.st);
  S.tour = Object.assign(clone(DEFAULTS.tour), S.tour);
  if (!TIMES.some((e) => e.id === S.era)) S.era = TIMES[0].id;
  migrateCourts();
  if (!CHALLENGES[S.ch.i]) S.ch.i = 0;
  S.me = cleanLook(S.me);
  if (!charOf(S.char)) S.char = 'pip';
  for (const id of DEFAULTS.owned) if (!S.owned.includes(id)) S.owned.push(id);
  // equipped items must exist and be owned (older saves, removed items)
  for (const k of Object.keys(DEFAULTS.eq)) {
    const it = SHOP.find((i) => i.id === S.eq[k] && i.kind === k);
    if (!it || !S.owned.includes(it.id)) S.eq[k] = DEFAULTS.eq[k];
  }
}

/** Courts used to be bought in the shop. They now come with the tour calendar: refund them once. */
const OLD_COURT_COST = { court1: 300, court2: 450, court3: 900 };
function migrateCourts() {
  if (!S.owned.some((id) => id.startsWith('court')) && !('stage' in S)) return;
  for (const [id, c] of Object.entries(OLD_COURT_COST)) if (S.owned.includes(id)) S.coins += c;
  S.owned = S.owned.filter((id) => !id.startsWith('court'));
  delete S.eq.court;
  delete S.stage; // the old one-match-at-a-time world tour
  save(); // so the refund is paid once
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch {
    /* storage full or blocked: progress just isn't kept */
  }
}

/* ---------- days, streak and daily challenge ---------- */

export const dayString = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dayString(new Date());
const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayString(d);
};

/** Coins for day n of a streak. */
export const streakReward = (n) => Math.min(20 * n, 140);

/** Deterministic challenge index for a given day string. */
export function challengeIndexFor(day) {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % CHALLENGES.length;
}

/**
 * Roll over the daily challenge and pay the streak bonus once per day.
 * Returns the coins paid today, or null if already collected.
 */
export function dailyCheck() {
  const td = today();
  if (S.ch.day !== td) S.ch = { day: td, i: challengeIndexFor(td), prog: 0, done: false };
  if (S.lastDay === td) return null;
  S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1;
  S.lastDay = td;
  const r = streakReward(S.streak);
  S.coins += r;
  save();
  return r;
}

/* ---------- roster lookups ---------- */

/** Your own player: Pip's stats with your name and look, in the shop kit you wear (if any). */
function myPlayer() {
  const p = lookToPlayer(ROSTER[0], S.me || PIP);
  const kit = S.eq && S.eq.shirt !== 'shirt0' && SHOP.find((i) => i.id === S.eq.shirt);
  return kit ? { ...p, c: kit.c } : p;
}

/** A playable character: yours, the roster or an era star (unlocked by beating them). */
export const charOf = (id) =>
  id === 'pip' ? myPlayer() : ROSTER.find((r) => r.id === id) || LEGENDS.find((r) => r.id === id);

/**
 * Switch to another era. Each era keeps its own tour (season, results, ranking), so you can
 * leave the 70s mid-season and pick up where you were later.
 */
export function setEra(id) {
  const e = eraOf(id);
  if (e.id === S.era || !eraOpen(e.id)) return;
  S.tours[S.era] = S.tour;
  S.tour = Object.assign(clone(DEFAULTS.tour), S.tours[e.id]);
  delete S.tours[e.id];
  S.era = e.id;
  save();
}

/** An era's tour, whether it is being played or set aside. */
export const tourOf = (id) => (id === S.era ? S.tour : S.tours[id]) || null;

/** An era is complete once you have played a full season of it (every event on the calendar). */
export const eraDone = (id) => {
  const t = tourOf(id);
  return !!t && t.season >= 1;
};

/** Eras open one by one: the 70s from the start, each next one when the one before is complete. */
export function eraOpen(id) {
  const i = TIMES.findIndex((e) => e.id === id);
  if (i <= 0 || id === S.era || S.eraOpen.includes(id)) return i >= 0;
  return eraDone(TIMES[i - 1].id);
}
export const racketOf = (id) =>
  SHOP.find((i) => i.id === id && i.kind === 'racket') || SHOP.find((i) => i.id === 'racket0');

/**
 * A player's stats with a racket in hand: pow, ctl and spin multiply.
 * rspin is the racket's spin alone, which shapes topspin dip and slice skid
 * (1 = a standard frame; the starter wood is below that).
 */
export function withRacket(r, k) {
  return Object.assign({}, r, {
    pow: r.pow * (k.pow || 1),
    ctl: r.ctl * (k.ctl || 1),
    spin: (r.spin || 1) * (k.spin || 1),
    rspin: k.spin || 1,
  });
}

/** The saved player with the equipped racket: what ST.p should be. */
export const myStats = () => withRacket(charOf(S.char), racketOf(S.eq.racket));
