/**
 * The two on-court characters. `me` and `opp` are live bindings: they are
 * rebuilt (new meshes) when the player, kit or opponent changes, so always
 * read them through this module rather than caching them.
 */
import * as THREE from 'three';
import { makeChar, dropChar } from '../render/characters.js';
import { SHOP } from '../config/data.js';
import { S, charOf } from '../core/save.js';
import { eraOf } from '../config/eras.js';
import { buildOf, kitOf, headOf, eraHead } from '../config/looks.js';

const V3 = THREE.Vector3;

export let me = null;
export let opp = null;

/** Rebuild the player's character from the saved pick and equipped kit, keeping position. */
export function setMe() {
  const keep = me ? me.pos.clone() : new V3(0, 0, 12.4);
  if (me) dropChar(me);
  const r = charOf(S.char);
  const shirt = S.eq.shirt === 'shirt0' ? r.c : SHOP.find((i) => i.id === S.eq.shirt).c;
  const racket = SHOP.find((i) => i.id === S.eq.racket);
  me = makeChar(
    Object.assign({}, r.look, buildOf(r), kitOf(r, shirt), {
      skin: r.skin,
      hair: r.hair,
      shirt,
      racket: racket.c,
      head: headOf(racket.era),
      band: r.band,
      cap: r.cap,
    }),
  );
  me.pos.copy(keep);
}

/** Rebuild the opponent for roster entry o, keeping position. */
export function setOpp(o) {
  const keep = opp ? opp.pos.clone() : new V3(0, 0, -12.4);
  if (opp) dropChar(opp);
  // opponents play with their era's frames: wood in the 70s
  opp = makeChar(
    Object.assign({}, o.look, buildOf(o), kitOf(o), {
      skin: o.skin,
      hair: o.hair,
      shirt: o.c,
      racket: eraOf(S.era).racket,
      head: eraHead(S.era),
      band: o.band,
      cap: o.cap,
    }),
  );
  opp.g.rotation.y = Math.PI;
  opp.pos.copy(keep);
}
