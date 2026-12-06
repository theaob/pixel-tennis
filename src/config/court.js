/**
 * Real-world court dimensions in metres. The court is centred on the origin,
 * the net runs along x (z = 0), the player is at +z and the opponent at -z.
 */
export const HL = 11.885; // half length (baseline z)
export const SW = 4.115; // singles half width
export const DW = 5.485; // doubles half width (alleys are drawn, play is singles)
export const SL = 6.4; // service line z
export const NET = 0.914; // net height at centre
export const LW = 0.24; // painted line width (exaggerated for pixel look)
export const R = 0.11; // ball radius

/** Fixed simulation step (seconds) and gravity. */
export const DT = 1 / 120;
export const GRAV = 9.8;
