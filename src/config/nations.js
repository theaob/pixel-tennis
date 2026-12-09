/**
 * Nationalities of the world tour players. Kept apart from the roster so the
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
