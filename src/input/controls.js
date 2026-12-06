/** Raw input state shared by input handlers and gameplay: the floating stick and held keys. */

/** Floating stick: x/y in -1..1 (y down = towards the player), id = owning pointer. */
export const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
/** Held direction keys: l, r, u, d. */
export const keys = {};

/** Combined stick/keyboard direction. Keys override the stick. */
export function stickVec() {
  let x = stick.x;
  let y = stick.y;
  if (keys.l) x = -1;
  if (keys.r) x = 1;
  if (keys.u) y = -1;
  if (keys.d) y = 1;
  return { x, y };
}
