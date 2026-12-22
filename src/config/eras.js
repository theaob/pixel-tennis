/**
 * Eras of tennis: play the tour in the 70s, 80s, 90s, 2000s, 2010s or today. Each era has its own
 * field of stars, its own season years, ball, opponents' rackets and a colour grade on the
 * courts. Nothing here touches the DOM or three.js.
 *
 * The stars are inspired by each era's greats through play style, nationality and look
 * (long hair and a headband, a moustache, a backwards cap...), but every name is a made-up
 * nickname: no real player's name or likeness is used, so the game can ship to stores
 * without anyone's publicity rights. Same rule as the made-up tournament names.
 *
 * Men and women play on one tour with one ranking (see ASSOCIATION). g = 'm' | 'f'.
 *
 * A star is a roster entry (same stats as ROSTER in data.js) plus:
 *   cc = country code (config/nations.js), style = AI play style (game/ai.js STYLES),
 *   look = extra model parts for render/characters.js:
 *     hairdo: 'short' | 'long' | 'pony' | 'curly' | 'mullet' | 'bun' | 'dreads' |
 *       'twin' | 'afro' | 'spiky'
 *     stache, beard, sleeveless, kit / trim / shorts (override looks.js), cap, capBack, bandana, skirt, band: false = no headband.
 *   sb = short name for the scoreboard, d = one-line scouting note shown in the era screen and picker.
 */
import { TOUR } from './data.js';

/** The tennis association: one tour, one ranking for men and women. Made-up name. */
export const ASSOCIATION = { short: 'WCU', name: 'World Court Union', d: 'One tour, one ranking: men and women' };

/** Play styles the AI knows (game/ai.js). */
export const STYLE_NAMES = {
  base: 'Baseliner',
  clay: 'Clay grinder',
  sv: 'Serve & volley',
  power: 'Big hitter',
  touch: 'Touch artist',
  counter: 'Counterpuncher',
};

/**
 * Play styles of the era stars (config/eras.js). Rally shot mix (top, slice, lob, drop),
 * extra charge on their shots and how often they make unforced errors (1 = normal).
 * Players without a style (today's tour) keep the plain topspin / slice mix.
 * Serve-and-volleyers also rush the net after every shot (game/tick.js) and volley (game/hitting.js).
 */
// prettier-ignore
export const STYLES = {
  base: { mix: [0.62, 0.22, 0.1, 0.06], charge: 0, err: 0.85 },
  clay: { mix: [0.66, 0.06, 0.22, 0.06], charge: 0.05, err: 0.7 },
  sv: { mix: [0.3, 0.5, 0.04, 0.16], charge: 0.1, err: 1 },
  power: { mix: [0.72, 0.16, 0.04, 0.08], charge: 0.3, err: 1.3 },
  touch: { mix: [0.3, 0.38, 0.12, 0.2], charge: 0, err: 0.95 },
  counter: { mix: [0.5, 0.2, 0.26, 0.04], charge: 0.1, err: 0.8 },
};

const WOOD = 0x9a6a3a;

// prettier-ignore
const SEVENTIES = [
  { id: 'fox', n: 'Old Fox', sb: 'FOX', g: 'm', cc: 'AUS', style: 'sv', type: 'Serve & volley', spd: 0.92, pow: 0.9, ctl: 1.2, rch: 1.05,
    c: 0xf4f0e0, skin: 0xe8b88a, hair: 0x9a9088, band: false, look: { stache: 1 }, d: 'Wily veteran, always at the net' },
  { id: 'glide', n: 'Sunshine Glide', sb: 'GLIDE', g: 'f', cc: 'AUS', style: 'touch', type: 'Speed', spd: 1.22, pow: 0.86, ctl: 1.1, rch: 1,
    c: 0xfff2c8, skin: 0x8a5a3c, hair: 0x2a1a10, band: 0xffd23f, look: { hairdo: 'pony', skirt: 1 }, d: 'Floats across the court' },
  { id: 'showman', n: 'The Showman', sb: 'SHOWMAN', g: 'm', cc: 'ROU', style: 'touch', type: 'Tricky', spd: 1.05, pow: 0.92, ctl: 1.08, rch: 0.98, spin: 1.6,
    c: 0xffffff, skin: 0xe0a878, hair: 0x1b1530, band: false, look: { hairdo: 'curly' }, d: 'Trick shots and theatre' },
  { id: 'poet', n: 'Pampas Poet', sb: 'POET', g: 'm', cc: 'ARG', style: 'clay', type: 'Clay grinder', spd: 1.05, pow: 1.05, ctl: 1.08, rch: 1.1,
    c: 0x75aadb, skin: 0xd8a070, hair: 0x2a1a10, band: 0xffffff, look: { hairdo: 'long' }, d: 'Endless topspin from the baseline' },
  { id: 'brawler', n: 'The Brawler', sb: 'BRAWLER', g: 'm', cc: 'USA', style: 'power', type: 'Power', spd: 1.08, pow: 1.22, ctl: 0.95, rch: 1,
    c: 0xffffff, skin: 0xf0c8a0, hair: 0x5a3a1a, band: false, look: { hairdo: 'mullet' }, d: 'Two-fisted fighter, hits flat and hard' },
  { id: 'ponytail', n: 'Steady Ponytail', sb: 'PONYTAIL', g: 'f', cc: 'USA', style: 'base', type: 'Technique', spd: 1.05, pow: 0.95, ctl: 1.35, rch: 1,
    c: 0xfff6f0, skin: 0xf2c49b, hair: 0xe0b860, band: 0xff8ab0, look: { hairdo: 'pony', skirt: 1 }, d: 'Never misses. Never.' },
  { id: 'iceberg', n: 'The Iceberg', sb: 'ICEBERG', g: 'm', cc: 'SWE', style: 'clay', type: 'All-round', spd: 1.25, pow: 1.08, ctl: 1.2, rch: 1.18,
    c: 0xf4f0e0, skin: 0xf0c49a, hair: 0xd8a860, band: 0x1f3f8a, look: { hairdo: 'long' }, d: 'Ice-cool Swedish baseliner, endless stamina' },
];

// prettier-ignore
const EIGHTIES = [
  { id: 'panther', n: 'The Panther', sb: 'PANTHER', g: 'm', cc: 'FRA', style: 'sv', type: 'Speed', spd: 1.22, pow: 1.02, ctl: 0.95, rch: 1.1,
    c: 0x3fe0a0, skin: 0x6e4430, hair: 0x1b1530, band: 0xffd23f, look: { hairdo: 'dreads' }, d: 'Athletic leaper who loves the net' },
  { id: 'metronome', n: 'The Metronome', sb: 'METRO', g: 'm', cc: 'SWE', style: 'base', type: 'Defense', spd: 1.05, pow: 0.92, ctl: 1.25, rch: 1.15,
    c: 0xffffff, skin: 0xf2c49b, hair: 0x6a4a2a, band: false, d: 'Tick, tock: every ball comes back' },
  { id: 'fraulein', n: 'Fräulein Forehand', sb: 'FRÄULEIN', g: 'f', cc: 'GER', style: 'power', type: 'Speed', spd: 1.3, pow: 1.15, ctl: 0.98, rch: 1,
    c: 0xffffff, skin: 0xf2c49b, hair: 0xa8784a, band: false, look: { hairdo: 'pony', skirt: 1 }, d: 'Runs round everything to hit forehands' },
  { id: 'diver', n: 'The Diver', sb: 'DIVER', g: 'm', cc: 'GER', style: 'power', type: 'Power', spd: 0.95, pow: 1.32, ctl: 0.92, rch: 1.15,
    c: 0xffffff, skin: 0xf6c8a0, hair: 0xe08a4a, band: false, d: 'Boom serve, dives for volleys' },
  { id: 'volcano', n: 'The Volcano', sb: 'VOLCANO', g: 'm', cc: 'USA', style: 'sv', type: 'Technique', spd: 1.1, pow: 0.98, ctl: 1.32, rch: 1.08, spin: 1.3,
    c: 0xffffff, skin: 0xf2c49b, hair: 0x2a1a10, band: 0xe8303a, look: { hairdo: 'curly' }, d: 'Genius hands, famous temper' },
  { id: 'machine', n: 'The Machine', sb: 'MACHINE', g: 'm', cc: 'TCH', style: 'power', type: 'Power', spd: 1.08, pow: 1.3, ctl: 1.12, rch: 1.05,
    c: 0xffffff, skin: 0xf0c8a0, hair: 0x4a3a2a, band: false, d: 'Relentless power from the back' },
  { id: 'netqueen', n: 'Net Queen', sb: 'QUEEN', g: 'f', cc: 'USA', style: 'sv', type: 'All-round', spd: 1.2, pow: 1.15, ctl: 1.2, rch: 1.2,
    c: 0xffffff, skin: 0xf2c49b, hair: 0xe8c870, band: false, look: { skirt: 1 }, d: 'Lefty serve and volley, rules the net' },
];

// prettier-ignore
const NINETIES = [
  { id: 'wizard', n: 'The Wizard', sb: 'WIZARD', g: 'm', cc: 'CHI', style: 'touch', type: 'Tricky', spd: 1.12, pow: 0.95, ctl: 1.1, rch: 0.95, spin: 1.7,
    c: 0xd82a3a, skin: 0xc98a5a, hair: 0x1b1530, band: false, d: 'Lefty magic, angles you can\'t reach' },
  { id: 'claybull', n: 'Clay Bull', sb: 'BULL', g: 'm', cc: 'AUT', style: 'clay', type: 'Clay grinder', spd: 1.05, pow: 1.12, ctl: 1.05, rch: 1.12,
    c: 0xffd23f, skin: 0xe0a878, hair: 0x3a2414, band: 0xe8303a, d: 'Muscle and topspin, never tires' },
  { id: 'genius', n: 'Little Genius', sb: 'GENIUS', g: 'f', cc: 'SUI', style: 'touch', type: 'Technique', spd: 1.08, pow: 0.9, ctl: 1.38, rch: 1,
    c: 0xffffff, skin: 0xf2c49b, hair: 0x7a4a2a, band: false, look: { hairdo: 'pony', skirt: 1 }, d: 'Plays chess with the ball' },
  { id: 'thunder', n: 'The Thunder', sb: 'THUNDER', g: 'm', cc: 'CRO', style: 'power', type: 'Power', spd: 0.92, pow: 1.38, ctl: 0.9, rch: 1.2,
    c: 0x2a4fc8, skin: 0xf0c8a0, hair: 0x2a1a10, band: false, d: 'Lefty ace after ace' },
  { id: 'gentleman', n: 'The Gentleman', sb: 'GENT', g: 'm', cc: 'SWE', style: 'sv', type: 'All-round', spd: 1.15, pow: 1.02, ctl: 1.2, rch: 1.12,
    c: 0xffffff, skin: 0xf2c49b, hair: 0xd8b070, band: false, d: 'Graceful serve and volley' },
  { id: 'rebel', n: 'Neon Rebel', sb: 'REBEL', g: 'm', cc: 'USA', style: 'counter', type: 'Power', spd: 1.12, pow: 1.25, ctl: 1.08, rch: 1.05,
    c: 0xff4f8b, skin: 0xe8b88a, hair: 0x5a3a1a, band: 0xe4ff3a, look: { hairdo: 'mullet', bandana: 1 }, d: 'Neon kit, the best return in the game' },
  { id: 'doublefist', n: 'Double Fister', sb: 'FISTS', g: 'f', cc: 'USA', style: 'power', type: 'Power', spd: 1.1, pow: 1.32, ctl: 1.1, rch: 1.05,
    c: 0xffffff, skin: 0xf2c49b, hair: 0x6a4a2a, band: 0xffffff, look: { hairdo: 'pony', skirt: 1 }, d: 'Two hands on both sides, hits early' },
  { id: 'acemachine', n: 'Ace Machine', sb: 'ACES', g: 'm', cc: 'USA', style: 'sv', type: 'All-round', spd: 1.15, pow: 1.3, ctl: 1.18, rch: 1.15,
    c: 0xffffff, skin: 0xd8a070, hair: 0x1b1530, band: false, look: { hairdo: 'curly' }, d: 'Unbreakable serve, then into the net' },
];

// prettier-ignore
const NOUGHTIES = [
  { id: 'storm', n: 'Moscow Storm', sb: 'STORM', g: 'm', cc: 'RUS', style: 'power', type: 'Power', spd: 1.02, pow: 1.3, ctl: 0.92, rch: 1.1,
    c: 0x1b1530, skin: 0xf0c8a0, hair: 0x2a1a10, band: false, d: 'Explosive and unpredictable' },
  { id: 'backhand', n: 'Belgian Backhand', sb: 'BACKHAND', g: 'f', cc: 'BEL', style: 'touch', type: 'Technique', spd: 1.15, pow: 1, ctl: 1.3, rch: 1,
    c: 0x1b1530, skin: 0xf2c49b, hair: 0x4a2a1a, band: false, cap: 0xffffff, look: { hairdo: 'pony', skirt: 1 }, d: 'The most beautiful one-hander' },
  { id: 'comeon', n: 'Come-On Kid', sb: 'KID', g: 'm', cc: 'AUS', style: 'counter', type: 'Speed', spd: 1.35, pow: 0.95, ctl: 1.12, rch: 1.05,
    c: 0xffd23f, skin: 0xf2c49b, hair: 0xd8b070, band: false, cap: 0xffffff, look: { capBack: 1 }, d: 'Chases everything, cap on backwards' },
  { id: 'yank', n: 'Big Serve Yank', sb: 'YANK', g: 'm', cc: 'USA', style: 'power', type: 'Power', spd: 1, pow: 1.38, ctl: 0.95, rch: 1.1,
    c: 0xffffff, skin: 0xf0c8a0, hair: 0x4a3a2a, band: false, cap: 0x1f3f8a, d: 'Fastest serve on the tour' },
  { id: 'cannon', n: 'Compton Cannon', sb: 'CANNON', g: 'f', cc: 'USA', style: 'power', type: 'Power', spd: 1.15, pow: 1.38, ctl: 1.08, rch: 1.1,
    c: 0xff4f8b, skin: 0x5e3a28, hair: 0x1b1530, band: 0xffffff, look: { hairdo: 'bun', skirt: 1 }, d: 'The biggest serve the game has seen' },
  { id: 'matador', n: 'Clay Matador', sb: 'MATADOR', g: 'm', cc: 'ESP', style: 'clay', type: 'Tricky', spd: 1.3, pow: 1.15, ctl: 1.12, rch: 1.15, spin: 1.7,
    c: 0x3fe0a0, skin: 0xd8a070, hair: 0x2a1a10, band: 0xff6a00, look: { hairdo: 'long', bandana: 1, sleeveless: 1 }, d: 'Lefty, sleeveless, heavy topspin' },
  { id: 'maestro', n: 'The Maestro', sb: 'MAESTRO', g: 'm', cc: 'SUI', style: 'touch', type: 'All-round', spd: 1.2, pow: 1.18, ctl: 1.3, rch: 1.15,
    c: 0xffffff, skin: 0xf0c8a0, hair: 0x4a2a1a, band: 0xffffff, look: { bandana: 1 }, d: 'Effortless, every shot in the book' },
];

// prettier-ignore
const TEENS = [
  { id: 'giant', n: 'Gentle Giant', sb: 'GIANT', g: 'm', cc: 'ARG', style: 'power', type: 'Power', spd: 0.9, pow: 1.38, ctl: 0.98, rch: 1.22,
    c: 0x75aadb, skin: 0xe0a878, hair: 0x2a1a10, band: false, look: { hairdo: 'curly' }, d: 'Towering, with a sledgehammer forehand' },
  { id: 'rocket', n: 'Romanian Rocket', sb: 'ROCKET', g: 'f', cc: 'ROU', style: 'counter', type: 'Speed', spd: 1.32, pow: 0.95, ctl: 1.18, rch: 1.05,
    c: 0xffd23f, skin: 0xe8b88a, hair: 0x2a1a10, band: false, look: { hairdo: 'pony', skirt: 1 }, d: 'Small, quick and never gives up a point' },
  { id: 'lightning', n: 'Czech Lightning', sb: 'BOLT', g: 'f', cc: 'CZE', style: 'power', type: 'Power', spd: 1.02, pow: 1.36, ctl: 0.98, rch: 1.12,
    c: 0xb06bff, skin: 0xf2c49b, hair: 0x5a3a1a, band: false, look: { hairdo: 'pony', skirt: 1 }, d: 'Lefty, flat and fast: winners or errors' },
  { id: 'hammer', n: 'The Hammer', sb: 'HAMMER', g: 'm', cc: 'SUI', style: 'power', type: 'Power', spd: 1.02, pow: 1.32, ctl: 1.05, rch: 1.08,
    c: 0x3a6fd6, skin: 0xf0c8a0, hair: 0x3a2414, band: false, d: 'One-handed backhand like a cannon' },
  { id: 'siren', n: 'Siberian Siren', sb: 'SIREN', g: 'f', cc: 'RUS', style: 'power', type: 'Power', spd: 1.05, pow: 1.32, ctl: 1.1, rch: 1.1,
    c: 0xffffff, skin: 0xf6d6b8, hair: 0xf0d080, band: false, cap: 0xffffff, look: { hairdo: 'pony', skirt: 1 }, d: 'Loudest grunt on tour, fiercest will' },
  { id: 'grit', n: 'Scottish Grit', sb: 'GRIT', g: 'm', cc: 'GBR', style: 'counter', type: 'Defense', spd: 1.22, pow: 1.05, ctl: 1.2, rch: 1.22,
    c: 0x1b1530, skin: 0xf2c49b, hair: 0x6a4a2a, band: false, d: 'Defends, scraps and lobs you to death' },
  { id: 'rubber', n: 'The Rubber Man', sb: 'RUBBER', g: 'm', cc: 'SRB', style: 'counter', type: 'All-round', spd: 1.3, pow: 1.15, ctl: 1.3, rch: 1.32,
    c: 0xe8303a, skin: 0xf0c49a, hair: 0x2a1a10, band: false, d: 'Elastic Serbian baseliner: slides into splits, returns everything' },
];

/**
 * Eras, oldest first. year = the first season's calendar year. ball = ball colour
 * (white until yellow balls took over), racket = colour of the opponents' frames.
 * grade = colour grade on the courts: sat (1 = untouched) and a tint mixed in by k.
 * players = the era's tour field, weakest first (the last is the era's great).
 */
// prettier-ignore
export const TIMES = [
  { id: '70s', n: 'The 70s', short: '70s', year: 1975, ball: 0xf6f4ea, racket: WOOD,
    grade: { sat: 0.62, tint: 0xe8c890, k: 0.22 }, tag: 'Wood rackets, white balls, short shorts', players: SEVENTIES },
  { id: '80s', n: 'The 80s', short: '80s', year: 1985, ball: 0xe4ff3a, racket: 0x2b2b55,
    grade: { sat: 1.25, tint: 0xff6ad0, k: 0.08 }, tag: 'Graphite, headbands and big tempers', players: EIGHTIES },
  { id: '90s', n: 'The 90s', short: '90s', year: 1995, ball: 0xe4ff3a, racket: 0x1b1530,
    grade: { sat: 1.12, tint: 0x6ad1ff, k: 0.06 }, tag: 'Neon kits and serve-and-volley', players: NINETIES },
  { id: '00s', n: 'The 2000s', short: '00s', year: 2005, ball: 0xe4ff3a, racket: 0x1b1530,
    grade: { sat: 0.95, tint: 0xc8d8ff, k: 0.05 }, tag: 'Bandanas, power and the great rivalries', players: NOUGHTIES },
  { id: '10s', n: 'The 2010s', short: '10s', year: 2015, ball: 0xe4ff3a, racket: 0x1b1530,
    grade: { sat: 1.05, tint: 0x9ff0ff, k: 0.04 }, tag: 'Elastic defence and endless rallies', players: TEENS },
  { id: 'now', n: 'Today', short: 'Now', year: 2027, ball: 0xe4ff3a, racket: 0x1b1530,
    grade: null, tag: 'Today\'s tour: spin, speed and stamina', players: TOUR },
];

/** Era by id, today's tour if unknown. */
export const eraOf = (id) => TIMES.find((e) => e.id === id) || TIMES[TIMES.length - 1];

/** Every era star (not today's tour, whose players live in data.js ROSTER). */
export const LEGENDS = TIMES.slice(0, -1).flatMap((e) => e.players.map((p) => Object.assign({ era: e.id }, p)));

const ch = (c, s) => (c >> s) & 255;
/** Desaturate a colour by sat and mix in tint by k. */
export function gradeColor(c, g) {
  if (!g) return c;
  const r = ch(c, 16);
  const gr = ch(c, 8);
  const b = ch(c, 0);
  const l = r * 0.3 + gr * 0.59 + b * 0.11;
  const out = [r, gr, b].map((v, i) => {
    const s = l + (v - l) * g.sat;
    const t = ch(g.tint, 16 - i * 8);
    return Math.round(Math.max(0, Math.min(255, s + (t - s) * g.k)));
  });
  return (out[0] << 16) | (out[1] << 8) | out[2];
}

/** A court look in an era's colours. */
export function gradeLook(c, era) {
  if (!era.grade) return c;
  const o = Object.assign({}, c);
  for (const k of ['in', 'out', 'ground', 'sky', 'wall']) o[k] = gradeColor(c[k], era.grade);
  return o;
}
