/**
 * Nationalities of the tour players and the tournaments' host countries. Kept apart from the roster so the
 * flags can grow without touching the balance data in data.js.
 * code = three-letter country code shown in the UI, flag = pattern key in ui/flags.js.
 * Pip is the player's own character: no nationality until you pick one (config/myplayer.js).
 */
export const NATIONS = {
  JPN: { name: 'Japan' },
  NGA: { name: 'Nigeria' },
  FRA: { name: 'France' },
  ESP: { name: 'Spain' },
  SWE: { name: 'Sweden' },
  NOR: { name: 'Norway' },
  JAM: { name: 'Jamaica' },
  ITA: { name: 'Italy' },
  // era stars (config/eras.js)
  USA: { name: 'United States' },
  AUS: { name: 'Australia' },
  ARG: { name: 'Argentina' },
  GER: { name: 'Germany' },
  ROU: { name: 'Romania' },
  TCH: { name: 'Czechoslovakia' },
  CHI: { name: 'Chile' },
  AUT: { name: 'Austria' },
  SUI: { name: 'Switzerland' },
  CRO: { name: 'Croatia' },
  RUS: { name: 'Russia' },
  BEL: { name: 'Belgium' },
  CZE: { name: 'Czechia' },
  SRB: { name: 'Serbia' },
  // tournament hosts (config/tour.js)
  NZL: { name: 'New Zealand' },
  ARE: { name: 'United Arab Emirates' },
  MCO: { name: 'Monaco' },
  NED: { name: 'Netherlands' },
  GBR: { name: 'Great Britain' },
  CAN: { name: 'Canada' },
  CHN: { name: 'China' },
  // more countries for your own player (config/myplayer.js)
  TUR: { name: 'Türkiye' },
  BRA: { name: 'Brazil' },
  POR: { name: 'Portugal' },
  IND: { name: 'India' },
  KOR: { name: 'South Korea' },
  MEX: { name: 'Mexico' },
  RSA: { name: 'South Africa' },
  EGY: { name: 'Egypt' },
  POL: { name: 'Poland' },
  UKR: { name: 'Ukraine' },
  GRE: { name: 'Greece' },
  COL: { name: 'Colombia' },
  DEN: { name: 'Denmark' },
  FIN: { name: 'Finland' },
  IRL: { name: 'Ireland' },
  HUN: { name: 'Hungary' },
  BUL: { name: 'Bulgaria' },
  MAR: { name: 'Morocco' },
  TUN: { name: 'Tunisia' },
  INA: { name: 'Indonesia' },
  THA: { name: 'Thailand' },
};

/** Roster id -> country code. */
export const NATION_OF = {
  rae: 'JPN',
  bo: 'NGA',
  lou: 'FRA',
  sol: 'ESP',
  ada: 'SWE',
  vik: 'NOR',
  nia: 'JAM',
  cass: 'ITA',
};

/** Country code for a roster entry (or null). Era stars carry their own cc. */
export const nationOf = (r) => (r && (r.cc || NATION_OF[r.id])) || null;
