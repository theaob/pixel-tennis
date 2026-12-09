/**
 * Chunky toon tennis players: model building and per-frame body animation.
 *
 * Rig: g (root, placed at pos) > body > hips/legs, shirt, head, shoulders.
 * The racket arm is shR > sweep (yaw) > raise (roll) > rk (racket) > tip (glow + particles).
 */
import * as THREE from 'three';
import { scene, toon, box, sph, cyl, basic, withOutline, glowSprite } from './scene.js';
import { clamp, lerp, ease } from '../core/util.js';

const V3 = THREE.Vector3;

/**
 * Build a character and add it to the scene.
 * @param o colours: skin, hair, shirt, racket, band (false = none), optional shorts and cap;
 *   era looks (config/eras.js): hairdo, stache, capBack, bandana, skirt
 * @returns the rig plus animation state (pos, spd, swingT, anim, prep, side, knock, ...)
 */
export function makeChar(o) {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.12, 0.86, 0);
    body.add(hip);
    const l = box(0.17, 0.78, 0.19, o.skin);
    l.position.y = -0.39;
    hip.add(l);
    const sh = box(0.2, 0.1, 0.32, 0xffffff, 0.035);
    sh.position.set(0, -0.8, -0.05);
    hip.add(sh);
    legs.push(hip);
  }
  if (o.skirt) {
    // a tennis skirt: shorter and flared
    const sk = box(0.58, 0.24, 0.38, o.shorts || 0xffffff);
    sk.position.y = 0.97;
    body.add(sk);
  } else {
    const shorts = box(0.46, 0.3, 0.26, o.shorts || 0x2a2a48);
    shorts.position.y = 0.95;
    body.add(shorts);
  }
  const shirtMat = toon(o.shirt);
  const shirt = box(0.5, 0.56, 0.3, shirtMat);
  shirt.position.y = 1.36;
  body.add(shirt);

  const headG = new THREE.Group();
  headG.position.y = 1.85;
  body.add(headG);
  headG.add(sph(0.2, o.skin));
  const hair = sph(0.205, o.hair, 0, 10, 5);
  hair.position.set(0, 0.05, 0.04);
  hair.scale.set(1, 0.75, 1);
  headG.add(hair);
  hairdo(headG, hair, o);
  if (o.band !== false) {
    const band = box(0.43, o.bandana ? 0.09 : 0.06, 0.43, o.band || 0xffffff, 0.025);
    band.position.y = 0.08;
    headG.add(band);
    if (o.bandana) {
      // knot tails at the back
      for (const s of [-1, 1]) {
        const tl = box(0.06, 0.16, 0.03, o.band || 0xffffff, 0.02);
        tl.position.set(s * 0.05, -0.02, 0.24);
        tl.rotation.z = s * 0.25;
        headG.add(tl);
      }
    }
  }
  if (o.cap) {
    const cap = box(0.44, 0.12, 0.44, o.cap, 0.03);
    cap.position.y = 0.15;
    headG.add(cap);
    const brim = box(0.32, 0.04, 0.22, o.cap, 0.025);
    brim.position.set(0, 0.1, o.capBack ? 0.3 : -0.3);
    headG.add(brim);
  }

  const shL = new THREE.Group();
  shL.position.set(-0.33, 1.58, 0);
  body.add(shL);
  const aL = box(0.13, 0.5, 0.13, o.skin);
  aL.position.y = -0.25;
  shL.add(aL);

  const shR = new THREE.Group();
  shR.position.set(0.33, 1.58, 0);
  body.add(shR);
  const sweep = new THREE.Group();
  sweep.rotation.y = 0.25;
  shR.add(sweep);
  const raise = new THREE.Group();
  raise.rotation.z = 0.55;
  sweep.add(raise);
  const aR = box(0.13, 0.5, 0.13, o.skin);
  aR.position.y = -0.25;
  raise.add(aR);

  const rk = new THREE.Group();
  rk.position.y = -0.5;
  raise.add(rk);
  const handle = cyl(0.03, 0.03, 0.3, 0x222222, 0.03, 5);
  handle.position.y = -0.15;
  rk.add(handle);
  const rMat = toon(o.racket);
  const rh = withOutline(
    new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 4, 12), rMat),
    new THREE.TorusGeometry(0.18, 0.065, 4, 12),
  );
  rh.position.y = -0.48;
  rk.add(rh);
  const str = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), basic(0xffffff, 0.45));
  str.position.y = -0.48;
  rk.add(str);

  const tip = new THREE.Group();
  tip.position.y = -0.48;
  rk.add(tip);
  const glow = glowSprite(0xffffff, 0);
  glow.scale.setScalar(0.8);
  tip.add(glow);
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const q = glowSprite(0xffffff, 0);
    q.scale.setScalar(0.14);
    tip.add(q);
    parts.push(q);
  }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10), basic(0x000000, 0.28));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  g.scale.setScalar(1.3);
  scene.add(g);
  return {
    g,
    body,
    legs,
    shL,
    shR,
    sweep,
    raise,
    rk,
    tip,
    glow,
    parts,
    headG,
    shirtMat,
    rMat,
    shadow,
    full: false, // charge effect reached 100% (for the one-shot flash)
    side: 'fh', // 'fh' | 'bh' ready position
    callT: 9, // umpire only: time since last arm-raise call
    pos: new V3(),
    spd: 0, // current run speed (drives the run cycle)
    swingT: -1, // time into the current swing, -1 when idle
    anim: 'fh', // swing type: fh | bh | smash | serve
    prep: 0, // 1 while a shot is charging (racket back)
    phase: 0, // run cycle phase
    knock: 0, // knocked-over timer after a super
  };
}

/** Hairstyles and moustaches from the era looks (the face is at -z, the back of the head at +z). */
function hairdo(headG, hair, o) {
  const add = (m, x, y, z) => {
    m.position.set(x, y, z);
    headG.add(m);
    return m;
  };
  switch (o.hairdo) {
    case 'curly':
      hair.scale.set(1.2, 0.95, 1.2);
      hair.position.y = 0.07;
      break;
    case 'long': // straight to the shoulders
      add(box(0.38, 0.36, 0.12, o.hair, 0.025), 0, -0.12, 0.15);
      break;
    case 'dreads':
      for (const x of [-0.13, 0, 0.13]) add(box(0.1, 0.42, 0.1, o.hair, 0.02), x, -0.14, 0.16);
      break;
    case 'mullet': // short on top, long at the back
      add(box(0.3, 0.22, 0.1, o.hair, 0.025), 0, -0.14, 0.17);
      break;
    case 'pony':
      add(sph(0.08, o.hair, 0.02, 6, 4), 0, 0.06, 0.22);
      add(box(0.08, 0.24, 0.08, o.hair, 0.02), 0, -0.08, 0.26).rotation.x = 0.25;
      break;
    case 'bun':
      add(sph(0.1, o.hair, 0.02, 6, 4), 0, 0.2, 0.12);
      break;
  }
  if (o.stache) add(box(0.15, 0.04, 0.04, o.hair, 0.015), 0, -0.07, -0.19);
}

/** Pose a character for this frame. dt is game time (slowed during focus). */
export function animChar(c, dt) {
  c.g.position.set(c.pos.x, 0, c.pos.z);
  c.phase += dt * (c.spd > 0.5 ? 13 : 0);
  const run = clamp(c.spd / 6, 0, 1);
  c.legs[0].rotation.x = Math.sin(c.phase) * 0.75 * run;
  c.legs[1].rotation.x = -Math.sin(c.phase) * 0.75 * run;
  c.shL.rotation.x = -Math.sin(c.phase) * 0.6 * run;
  c.shL.rotation.z = -0.35;
  let lift = Math.abs(Math.sin(c.phase)) * 0.07 * run;
  c.knock = Math.max(0, c.knock - dt);
  c.body.rotation.x = c.knock > 0 ? -Math.sin((c.knock / 0.7) * Math.PI) * 0.6 : 0;

  if (c.swingT >= 0) {
    c.swingT += dt;
    const k = ease(clamp(c.swingT / 0.26, 0, 1));
    if (c.anim === 'serve' || c.anim === 'smash') {
      c.sweep.rotation.y = Math.PI / 2;
      c.raise.rotation.z = lerp(3.05, 0.7, k);
      c.body.rotation.y = lerp(-0.4, 0.4, k);
    } else if (c.anim === 'bh') {
      c.sweep.rotation.y = lerp(3.85, 0.9, k);
      c.raise.rotation.z = 1.4;
      c.body.rotation.y = lerp(0.8, -0.45, k);
    } else {
      c.sweep.rotation.y = lerp(-1.2, 2.3, k);
      c.raise.rotation.z = 1.35;
      c.body.rotation.y = lerp(-0.85, 0.6, k);
    }
    if (c.anim === 'smash') lift += Math.sin(clamp(c.swingT / 0.5, 0, 1) * Math.PI) * 0.6;
    if (c.swingT > 0.55) c.swingT = -1;
  } else {
    // ready position: racket back on the expected side while charging
    const bh = c.side === 'bh';
    const f = 1 - Math.exp(-dt * 12);
    const ty = c.prep ? (bh ? 0.8 : -0.85) : -0.15;
    const sw = c.prep ? (bh ? 3.75 : -1.15) : 0.25;
    const rz = c.prep ? 1.35 : 0.55;
    c.body.rotation.y = lerp(c.body.rotation.y, ty, f);
    c.sweep.rotation.y = lerp(c.sweep.rotation.y, sw, f);
    c.raise.rotation.z = lerp(c.raise.rotation.z, rz, f);
  }
  c.body.position.y = lift;
  c.shadow.scale.setScalar(1 - lift * 0.5);
}
