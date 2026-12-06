/**
 * The two on-court characters. `me` and `opp` are live bindings: they are
 * rebuilt (new meshes) when the player, kit or opponent changes, so always
 * read them through this module rather than caching them.
 */
import * as THREE from 'three';
import { scene } from '../render/scene.js';
import { makeChar } from '../render/characters.js';
import { SHOP } from '../config/data.js';
import { S, charOf } from '../core/save.js';

const V3 = THREE.Vector3;

export let me = null;
export let opp = null;

/** Rebuild the player's character from the saved pick and equipped kit, keeping position. */
export function setMe() {
  const keep = me ? me.pos.clone() : new V3(0, 0, 12.4);
  if (me) scene.remove(me.g);
  const r = charOf(S.char);
  const shirt = S.eq.shirt === 'shirt0' ? r.c : SHOP.find((i) => i.id === S.eq.shirt).c;
  me = makeChar({ skin: r.skin, hair: r.hair, shirt, racket: SHOP.find((i) => i.id === S.eq.racket).c, band: r.band });
  me.pos.copy(keep);
}

/** Rebuild the opponent for roster entry o, keeping position. */
export function setOpp(o) {
  const keep = opp ? opp.pos.clone() : new V3(0, 0, -12.4);
  if (opp) scene.remove(opp.g);
  opp = makeChar({ skin: o.skin, hair: o.hair, shirt: o.c, racket: 0x1b1530, shorts: 0xffffff, band: o.band });
  opp.g.rotation.y = Math.PI;
  opp.pos.copy(keep);
}
