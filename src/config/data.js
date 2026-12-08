/**
 * Game content: players, shots, shop items, court surfaces and daily challenges.
 * Tweak balance here; nothing in this file touches the DOM or three.js.
 */

/**
 * Playable characters. Stats are multipliers around 1:
 * spd = run speed, pow = shot pace, ctl = accuracy, rch = reach, spin = slice curve.
 * Colours: c = shirt, skin, hair, band = headband.
 */
// prettier-ignore
export const ROSTER = [
  { id: 'pip', n: 'Pip', type: 'All-round', spd: 1, pow: 1, ctl: 1, rch: 1, c: 0xff5a6e, skin: 0xf2c49b, hair: 0x3a2414, band: 0xe4ff3a },
  { id: 'rae', n: 'Rae', type: 'Speed', spd: 1.22, pow: 0.86, ctl: 1, rch: 0.95, c: 0xffd23f, skin: 0xc98a5a, hair: 0x5a3a1a, band: 0xff4f8b },
  { id: 'bo', n: 'Bo', type: 'Power', spd: 0.86, pow: 1.22, ctl: 0.92, rch: 1.05, c: 0x9b6bff, skin: 0x8d5a3b, hair: 0x1b1530, band: 0xffffff },
  { id: 'lou', n: 'Lou', type: 'Technique', spd: 1, pow: 0.95, ctl: 1.3, rch: 1, c: 0x3fe0a0, skin: 0xf7d7b5, hair: 0xd0843a, band: 0x1b1530 },
  { id: 'sol', n: 'Sol', type: 'Tricky', spd: 1.05, pow: 0.95, ctl: 1.08, rch: 0.95, spin: 1.7, c: 0xff8a3d, skin: 0xa8714a, hair: 0x1b1530, band: 0x4f8bff },
  { id: 'ada', n: 'Ada', type: 'Power', spd: 0.92, pow: 1.3, ctl: 0.95, rch: 1, c: 0x6ad1ff, skin: 0xe0a878, hair: 0xffe08a, band: 0xff4f8b },
  { id: 'vik', n: 'Vik', type: 'Defense', spd: 0.98, pow: 0.92, ctl: 1.05, rch: 1.32, c: 0xffffff, skin: 0xf2c49b, hair: 0x7a2a1a, band: 0x3a6fd6 },
  { id: 'nia', n: 'Nia', type: 'Speed', spd: 1.32, pow: 0.95, ctl: 1.05, rch: 1, c: 0xff4f8b, skin: 0x6e4430, hair: 0x1b1530, band: 0xe4ff3a },
  { id: 'cass', n: 'Cass', type: 'All-round', spd: 1.15, pow: 1.15, ctl: 1.15, rch: 1.1, c: 0xffc21a, skin: 0xf0c8a0, hair: 0xeeeeee, band: 0x1b1530 },
];

/** World tour opponents, in order. Beating one unlocks them as a player. */
export const TOUR = ROSTER.slice(1);

/**
 * Shot parameters.
 * g = gravity multiplier in flight, curve = sideways acceleration (slice),
 * rest = bounce restitution, fx/fz = friction on first bounce,
 * T = base flight time to the target, d = [short, deep] target depth range,
 * col = colour for effects, clear = minimum height over the net.
 */
// prettier-ignore
export const SHOT = {
  top: { g: 1.35, rest: 0.82, fx: 0.9, fz: 1.02, T: 1.05, d: [9, 10.9], col: 0xff8a3d, clear: 1.3 },
  slice: { g: 0.85, curve: 2.3, rest: 0.46, fx: 0.7, fz: 0.72, T: 1.22, d: [7.5, 10.2], col: 0x4f8bff, clear: 1.12 },
  lob: { g: 1, rest: 0.7, fx: 0.88, fz: 0.88, T: 2, d: [9.6, 11.2], col: 0xb06bff, clear: 2.4 },
  drop: { g: 1, rest: 0.42, fx: 0.55, fz: 0.45, T: 1.15, d: [2.4, 4], col: 0x3fe0a0, clear: 1.2 },
  smash: { g: 1, rest: 0.8, fx: 0.95, fz: 0.95, T: 0.6, d: [6, 10], col: 0xffd23f, clear: 1.1 },
  super: { g: 1, rest: 0.75, fx: 0.95, fz: 0.95, T: 0.46, d: [9, 11], col: 0xff4f8b, clear: 1.05 },
  bunt: { g: 1, rest: 0.68, fx: 0.88, fz: 0.88, T: 1.55, d: [6.5, 8], col: 0xffffff, clear: 1.7 },
  serve: { g: 1, rest: 0.7, fx: 0.9, fz: 0.9, T: 0.9, d: [4.6, 5.4], col: 0xffffff, clear: 1.12 },
};

/** The four shots that have a button on the pad. */
export const PAD_SHOTS = ['top', 'slice', 'lob', 'drop'];

/** Racket eras, oldest first. Each era's rackets are better overall than the last era's. */
export const ERAS = ['Wood', '60s steel', '80s graphite', '90s wide body', 'Modern'];

/**
 * Pro shop catalogue. kind decides which slot it equips into; d is the short description.
 * Rackets also carry pow, spin and ctl multipliers that stack on the player's own stats
 * (pow = shot pace, spin = slice curve and topspin dip, ctl = accuracy), where 1 is a
 * standard frame. Rackets follow tennis history (era indexes ERAS): every profile starts
 * with the weak wooden racket0, and each later era is a step up. Within an era the
 * rackets trade one stat for another, so neither beats the other on all three
 * (test/rackets.test.js checks both). Ids are not in shop order: racket0-3 are kept
 * from older saves.
 */
// prettier-ignore
export const SHOP = [
  { id: 'shirt0', kind: 'shirt', name: 'Signature', cost: 0, c: 0xdddddd },
  { id: 'shirt1', kind: 'shirt', name: 'Mint kit', cost: 120, c: 0x3fe0a0 },
  { id: 'shirt2', kind: 'shirt', name: 'Royal kit', cost: 260, c: 0x5b5bff },
  { id: 'shirt3', kind: 'shirt', name: 'Gold kit', cost: 600, c: 0xffc21a },
  { id: 'racket0', kind: 'racket', era: 0, name: 'Old wood', cost: 0, c: 0x9a6a3a, d: 'Starter', pow: 0.82, spin: 0.82, ctl: 0.82 },
  { id: 'racket1', kind: 'racket', era: 1, name: 'Steel spring', cost: 150, c: 0x8a96a3, d: 'Power', pow: 1, spin: 0.86, ctl: 0.86 },
  { id: 'racket7', kind: 'racket', era: 1, name: 'Alloy', cost: 180, c: 0xd8dde3, d: 'Control', pow: 0.88, spin: 0.88, ctl: 0.98 },
  { id: 'racket2', kind: 'racket', era: 2, name: 'Big head', cost: 380, c: 0x7fe7ff, d: 'Control', pow: 0.9, spin: 0.9, ctl: 1.15 },
  { id: 'racket4', kind: 'racket', era: 2, name: 'Graphite', cost: 420, c: 0x2b2b55, d: 'All-round', pow: 1.04, spin: 0.96, ctl: 0.96 },
  { id: 'racket5', kind: 'racket', era: 3, name: 'Wide body', cost: 700, c: 0xff6a00, d: 'Power', pow: 1.22, spin: 0.95, ctl: 0.9 },
  { id: 'racket8', kind: 'racket', era: 3, name: 'Mid plus', cost: 760, c: 0xf4ecd0, d: 'Touch', pow: 0.95, spin: 1.05, ctl: 1.2 },
  { id: 'racket3', kind: 'racket', era: 4, name: 'Poly spin', cost: 1100, c: 0xff4f8b, d: 'Spin', pow: 1, spin: 1.38, ctl: 0.96 },
  { id: 'racket6', kind: 'racket', era: 4, name: 'Carbon tour', cost: 1300, c: 0xb06bff, d: 'Attack', pow: 1.14, spin: 1.12, ctl: 1.06 },
  { id: 'court0', kind: 'court', name: 'Hard court', cost: 0, c: 0x3a6fd6, d: 'Even bounce' },
  { id: 'court1', kind: 'court', name: 'Red clay', cost: 300, c: 0xd2693a, d: 'Slow, high bounce' },
  { id: 'court2', kind: 'court', name: 'Lawn', cost: 450, c: 0x5cbf4a, d: 'Fast, low bounce' },
  { id: 'court3', kind: 'court', name: 'Night lights', cost: 900, c: 0x24307a, d: 'Even bounce' },
];

/**
 * Court surfaces, keyed by shop id. Colours for the in/out areas, grass,
 * sky and back walls; light levels; bounce (rest) and friction (fric) multipliers.
 */
// prettier-ignore
export const COURTS = {
  court0: { in: 0x3a6fd6, out: 0x2f9e58, ground: 0x3fae5f, sky: 0x8fd8ff, wall: 0x1f6b4a, amb: 0.62, sun: 0.75, rest: 1, fric: 1 },
  court1: { in: 0xd2693a, out: 0xc25b2f, ground: 0x5aa64e, sky: 0xffd29a, wall: 0x2a6b3c, amb: 0.62, sun: 0.75, rest: 1.1, fric: 0.88 },
  court2: { in: 0x5cbf4a, out: 0x4aa63c, ground: 0x3f9a3c, sky: 0xa8e6ff, wall: 0x2b4f8f, amb: 0.62, sun: 0.75, rest: 0.86, fric: 1.06 },
  court3: { in: 0x2c4fb8, out: 0x1d6a45, ground: 0x173d2c, sky: 0x181a40, wall: 0x0f2a22, amb: 0.42, sun: 0.85, rest: 1, fric: 1 },
};

/** Daily challenges. max: progress is the best single value, not a running total. */
// prettier-ignore
export const CHALLENGES = [
  { k: 'charge', n: 'Hit 15 fully charged shots', goal: 15 },
  { k: 'hot', n: 'Hit 4 hot shots', goal: 4 },
  { k: 'super', n: 'Land 2 super shots', goal: 2 },
  { k: 'smash', n: 'Win 3 points with a smash', goal: 3 },
  { k: 'win', n: 'Win 2 matches', goal: 2 },
  { k: 'rally', n: 'Play a 10-shot rally', goal: 10, max: 1 },
];
export const CHALLENGE_REWARD = 100;

/** Point names shown on the HUD. Golden point at deuce (3-3). */
export const PTS = ['0', '15', '30', '40'];
export const GAMES_TO_WIN = 2;
