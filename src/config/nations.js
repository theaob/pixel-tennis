/**
 * Nationalities of the tour players and the tournaments' host countries. Kept apart from the roster so the
 * flags can grow without touching the balance data in data.js.
 * code = three-letter country code shown in the UI, flag = pattern key in ui/flags.js.
 * Pip is the player's own character and has no nationality.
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
  // tournament hosts (config/tour.js)
  NZL: { name: 'New Zealand' },
  AUS: { name: 'Australia' },
  ARE: { name: 'United Arab Emirates' },
  ARG: { name: 'Argentina' },
  MCO: { name: 'Monaco' },
  NED: { name: 'Netherlands' },
  GBR: { name: 'Great Britain' },
  CAN: { name: 'Canada' },
  USA: { name: 'United States' },
  CHN: { name: 'China' },
  GER: { name: 'Germany' },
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

/** Country code for a roster entry (or null). */
export const nationOf = (r) => (r && NATION_OF[r.id]) || null;
