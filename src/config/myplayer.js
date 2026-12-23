/**
 * The player's own character: every option of the "Your player" screen, the starting look and
 * how a saved look becomes a roster entry. Looks never touch the stats.
 * No DOM or three.js in here.
 */
import { NATIONS } from './nations.js';

export const NAME_MAX = 12;

/* ---------- colours ---------- */

const INK = 0x1b1530;
const WHITE = 0xffffff;

export const SKINS = [
  0xfbe3cd, 0xf7d7b5, 0xf2c49b, 0xe0a878, 0xc98a5a, 0xa8714a, 0x8d5a3b, 0x6e4430, 0x573423, 0x40261a,
];
export const HAIRS = [
  0x1b1530, 0x3a2414, 0x5a3a1a, 0x7a2a1a, 0xb0502a, 0xd0843a, 0xe0b060, 0xffe08a, 0x9a9088, 0xeeeeee, 0xff4f8b,
  0x4f8bff, 0x3fbf7a, 0x9b6bff,
];
/** Kit and gear colours. */
export const DYES = [
  0xffffff, 0xfff2c8, 0xb8bccb, 0x5f6478, 0x2a2a48, 0x1b1530, 0xc81e3a, 0xff5a6e, 0xff4f8b, 0xff8a3d, 0xffd23f,
  0xe4ff3a, 0x1f9a4a, 0x3fe0a0, 0x6ad1ff, 0x3a6fd6, 0x1f2f8a, 0x9b6bff, 0x6b4a34,
];
/** Free shirt colours. Mint, royal and gold are the pro shop's kits. */
export const SHIRTS = DYES.filter((c) => ![0x3fe0a0, 0xffd23f].includes(c));
export const LENSES = [0x1b1530, 0x3a6fd6, 0x6ad1ff, 0xff8a3d, 0xff4f8b, 0xffd23f, 0x3fe0a0, 0xffffff];

/* ---------- options ---------- */

/** Countries you can play for: every one that exists today, by name. */
export const COUNTRIES = Object.keys(NATIONS)
  .filter((c) => c !== 'TCH')
  .sort((a, b) => NATIONS[a].name.localeCompare(NATIONS[b].name, 'en'));

const TALL = { short: 0.93, mid: 1, tall: 1.06, giant: 1.12 };
const WIDE = { slim: 0.88, mid: 1, strong: 1.12, big: 1.24 };

/** Option lists: [value, label]. */
const HEIGHT = [['short', 'Short'], ['mid', 'Medium'], ['tall', 'Tall'], ['giant', 'Very tall']]; // prettier-ignore
const BUILD = [['slim', 'Slim'], ['mid', 'Medium'], ['strong', 'Strong'], ['big', 'Big']]; // prettier-ignore
// prettier-ignore
const HAIRDO = [
  ['short', 'Quiff'], ['bald', 'Bald'], ['buzz', 'Buzz cut'], ['spiky', 'Spiky'], ['mohawk', 'Mohawk'], ['curly', 'Curly'],
  ['afro', 'Afro'], ['mullet', 'Mullet'], ['bob', 'Bob'], ['long', 'Long'], ['pony', 'Ponytail'], ['braid', 'Braid'],
  ['twin', 'Bunches'], ['bun', 'Bun'], ['dreads', 'Dreads'],
];
const FACIAL = [['none', 'Clean'], ['stache', 'Moustache'], ['goatee', 'Goatee'], ['beard', 'Beard'], ['full', 'Full beard']]; // prettier-ignore
// prettier-ignore
const HEADWEAR = [
  ['none', 'Nothing'], ['band', 'Headband'], ['bandana', 'Bandana'], ['cap', 'Cap'], ['capback', 'Cap backwards'], ['visor', 'Visor'],
];
const GLASSES = [['none', 'None'], ['clear', 'Glasses'], ['sun', 'Sunglasses'], ['sport', 'Sports shades']]; // prettier-ignore
// prettier-ignore
const KIT = [
  ['plain', 'Plain'], ['hoop', 'Hoop'], ['chest', 'Chest stripes'], ['stripes', 'Pinstripes'], ['block', 'Half and half'],
  ['sides', 'Side panels'], ['yoke', 'Shoulders'], ['raglan', 'Sleeves'], ['polo', 'Polo'],
];
const SLEEVES = [['short', 'Short'], ['none', 'Sleeveless'], ['long', 'Long']]; // prettier-ignore
const BOTTOM = [['shorts', 'Shorts'], ['skirt', 'Skirt']]; // prettier-ignore
const SOCKS = [['ankle', 'Ankle'], ['crew', 'Crew'], ['knee', 'Knee high']]; // prettier-ignore
const WRIST = [['none', 'None'], ['right', 'Racket hand'], ['both', 'Both hands']]; // prettier-ignore

/**
 * The screen's tabs. A field: k = key in the saved look, n = heading, t = control
 * (name, flags, colour, shirt = colour plus shop kits, text = labelled buttons, pic = little pictures),
 * v = allowed values, if = only shown when this says so.
 */
export const TABS = [
  {
    n: 'Body',
    fields: [
      { k: 'n', n: 'Name', t: 'name' },
      { k: 'skin', n: 'Skin', t: 'colour', v: SKINS },
      { k: 'height', n: 'Height', t: 'text', v: HEIGHT },
      { k: 'build', n: 'Build', t: 'text', v: BUILD, note: 'Just for looks: your stats stay the same.' },
      { k: 'cc', n: 'Country', t: 'flags', v: ['', ...COUNTRIES] },
    ],
  },
  {
    n: 'Hair',
    fields: [
      { k: 'hairdo', n: 'Hairstyle', t: 'pic', v: HAIRDO },
      { k: 'hair', n: 'Hair colour', t: 'colour', v: HAIRS },
      { k: 'facial', n: 'Facial hair', t: 'pic', v: FACIAL },
    ],
  },
  {
    n: 'Head',
    fields: [
      { k: 'headwear', n: 'Headwear', t: 'pic', v: HEADWEAR },
      { k: 'headC', n: 'Headwear colour', t: 'colour', v: DYES, if: (m) => m.headwear !== 'none' },
      { k: 'glasses', n: 'Glasses', t: 'pic', v: GLASSES },
      { k: 'lens', n: 'Lens colour', t: 'colour', v: LENSES, if: (m) => ['sun', 'sport'].includes(m.glasses) },
    ],
  },
  {
    n: 'Kit',
    fields: [
      { k: 'kit', n: 'Shirt design', t: 'pic', v: KIT },
      { k: 'shirt', n: 'Shirt colour', t: 'shirt', v: SHIRTS },
      { k: 'trim', n: 'Second colour', t: 'colour', v: DYES },
      { k: 'sleeves', n: 'Sleeves', t: 'text', v: SLEEVES },
      { k: 'bottom', n: 'Bottoms', t: 'text', v: BOTTOM },
      { k: 'bottomC', n: 'Bottoms colour', t: 'colour', v: DYES },
    ],
  },
  {
    n: 'Gear',
    fields: [
      { k: 'shoes', n: 'Shoes', t: 'colour', v: DYES },
      { k: 'soles', n: 'Soles', t: 'colour', v: DYES },
      { k: 'socks', n: 'Socks', t: 'text', v: SOCKS },
      { k: 'socksC', n: 'Socks colour', t: 'colour', v: DYES },
      { k: 'wrist', n: 'Wristbands', t: 'text', v: WRIST },
      { k: 'wristC', n: 'Wristband colour', t: 'colour', v: DYES, if: (m) => m.wrist !== 'none' },
      { k: 'grip', n: 'Racket grip', t: 'colour', v: DYES },
    ],
  },
];
export const FIELDS = TABS.flatMap((t) => t.fields);

/** A field's allowed values, without their labels. */
export const valuesOf = (f) => f.v.map((v) => (Array.isArray(v) ? v[0] : v));

/** Where everybody starts: Pip. */
export const PIP = {
  n: 'Pip',
  cc: '',
  skin: 0xf2c49b,
  height: 'mid',
  build: 'mid',
  hairdo: 'short',
  hair: 0x3a2414,
  facial: 'none',
  headwear: 'band',
  headC: 0xe4ff3a,
  glasses: 'none',
  lens: INK,
  kit: 'hoop',
  shirt: 0xff5a6e,
  trim: 0xe4ff3a,
  sleeves: 'short',
  bottom: 'shorts',
  bottomC: WHITE,
  shoes: WHITE,
  soles: 0xe4ff3a,
  socks: 'crew',
  socksC: WHITE,
  wrist: 'right',
  wristC: 0xe4ff3a,
  grip: 0xe4ff3a,
};

/** Names go straight into the page's markup: letters, digits, spaces and . ' - only. */
export const cleanName = (s) =>
  [
    ...String(s ?? '')
      .normalize('NFC')
      .replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '')
      .replace(/\s+/g, ' ')
      .trimStart(),
  ]
    .slice(0, NAME_MAX)
    .join('')
    .trimEnd();

/** A complete, valid look from whatever was saved: unknown or missing values go back to Pip's. */
export function cleanLook(m) {
  const out = { ...PIP };
  for (const f of FIELDS) {
    if (!m || !(f.k in m)) continue;
    if (f.t === 'name') out.n = cleanName(m.n) || PIP.n;
    else if (valuesOf(f).includes(m[f.k])) out[f.k] = m[f.k];
  }
  return out;
}

/** A new random look; name, country and the shirt kit in use stay. */
export function randomLook(m, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = { ...m };
  for (const f of FIELDS) if (f.t !== 'name' && f.t !== 'flags') out[f.k] = pick(valuesOf(f));
  // most people have natural hair, no beard and no glasses
  if (rnd() < 0.7) out.hair = pick(HAIRS.slice(0, 10));
  if (rnd() < 0.6) out.facial = 'none';
  if (rnd() < 0.6) out.glasses = 'none';
  // second colours that belong together
  out.soles = out.wristC = out.grip = out.trim;
  return out;
}

/** The roster entry of a look: base (Pip's row, with the stats) dressed up. */
export function lookToPlayer(base, m) {
  const band = m.headwear === 'band' || m.headwear === 'bandana';
  const cap = !band && m.headwear !== 'none';
  return {
    ...base,
    n: m.n,
    sb: m.n.split(' ')[0].toUpperCase(), // the scoreboard has room for one word
    cc: m.cc || undefined,
    skin: m.skin,
    hair: m.hair,
    c: m.shirt,
    band: band ? m.headC : false,
    cap: cap ? m.headC : undefined,
    look: {
      own: true, // colours exactly as picked (looks.js)
      hairdo: m.hairdo,
      stache: m.facial === 'stache' || m.facial === 'full',
      beard: m.facial === 'beard' || m.facial === 'full',
      goatee: m.facial === 'goatee',
      bandana: m.headwear === 'bandana',
      capBack: m.headwear === 'capback',
      visor: m.headwear === 'visor',
      glasses: m.glasses === 'none' ? undefined : m.glasses,
      lens: m.lens,
      tall: TALL[m.height],
      wide: WIDE[m.build],
      kit: m.kit,
      trim: m.trim,
      shorts: m.bottomC,
      skirt: m.bottom === 'skirt',
      sleeveless: m.sleeves === 'none',
      longSleeves: m.sleeves === 'long',
      shoes: m.shoes,
      soles: m.soles,
      socks: m.socks,
      socksC: m.socksC,
      wrist: m.wrist,
      wristC: m.wristC,
      grip: m.grip,
    },
  };
}
