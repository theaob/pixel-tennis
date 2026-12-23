/**
 * Toon tennis players: model building. Poses and animation are in pose.js.
 *
 * Rig: g (root, placed at pos) > body > hips (legs, shorts) and torso (shirt, head, arms).
 * Legs bend at knees[i]; the free arm is shL > elL. The racket arm is
 * shR > sweep (yaw) > raise (roll) > elR (elbow) > rk (racket) > tip (glow + particles).
 * The face is at -z. With the arm straight the racket's centre is 0.98 from the shoulder:
 * the game places players around that contact point, so keep it.
 */
import * as THREE from 'three';
import { scene, toon, basic, glowSprite } from './scene.js';
import { loft, limb, oval } from './loft.js';

const V3 = THREE.Vector3;
const WHITE = 0xffffff;
const INK = 0x1b1530;

/** Model scale: metres per model unit for an average player. */
const SCALE = 1.3;
export const HIP_Y = 0.84;
export const THIGH = 0.38;
export const SHIN = 0.36;
const UPPER = 0.25;
const FORE = 0.25;

/**
 * Outline shell. It is pushed out along the normals and also a little away from the camera,
 * so it shows around the figure and where a limb crosses the body, but not at every joint.
 */
const OUT = 0.042;
const PUSH = 0.16;
const shell = (t) => {
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.thick = { value: t };
    s.vertexShader = ('uniform float thick;\n' + s.vertexShader)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + normal * thick;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 far = projectionMatrix * (mvPosition - vec4(0., 0., ${PUSH}, 0.));
        gl_Position.z = far.z / far.w * gl_Position.w;`,
      );
  };
  return m;
};
const outline = shell(OUT);
/** Thinner line for the racket, so its frame does not turn into a black ring. */
const fineLine = shell(0.024);

/** Toon mesh from a geometry; c is a colour or a material, line the outline shell (false = none). */
function solid(geo, c, line = outline) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? toon(c) : c);
  if (line) m.add(new THREE.Mesh(geo, line));
  return m;
}
const put = (parent, m, x = 0, y = 0, z = 0) => {
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
const group = (parent, x = 0, y = 0, z = 0) => put(parent, new THREE.Group(), x, y, z);

/**
 * Build a character and add it to the scene.
 * @param o colours: skin, hair, shirt, racket, band (false = none), shorts, trim and optional cap;
 *   kit (shirt pattern), tall / wide (build, 1 = average), head (racket head radius);
 *   looks (config/eras.js): hairdo, stache, beard, capBack, bandana, skirt, sleeveless;
 *   your own player (config/myplayer.js) also: goatee, visor, glasses, lens, longSleeves,
 *   shoes, soles, socks, socksC, wrist, wristC, grip
 * @returns the rig plus animation state (pos, spd, swingT, anim, prep, side, knock, ...)
 */
export function makeChar(o) {
  const w = o.wide || 1;
  // the lights brighten colours by a third: tone the skin down so fair players do not bleach out
  const skin = toon(o.skin);
  skin.color.multiplyScalar(0.84);
  const trim = o.trim ?? WHITE;
  const shorts = o.shorts ?? 0x2a2a48;
  const sockTop = { ankle: -SHIN + 0.05, knee: -0.05 }[o.socks] ?? -0.2;
  const g = new THREE.Group();
  const body = group(g);
  const hips = group(body);

  const legs = [];
  const knees = [];
  for (const s of [-1, 1]) {
    const hip = group(hips, s * 0.125 * w, HIP_Y, 0);
    put(hip, solid(loft(limb(THIGH, 0.105 * w, 0.08 * w)), skin));
    if (!o.skirt)
      put(
        hip,
        solid(
          loft([
            [-0.25, 0.135 * w, 0.145 * w],
            [-0.1, 0.13 * w, 0.14 * w],
            [0.06, 0.12 * w, 0.13 * w],
          ]),
          shorts,
        ),
      );
    const knee = group(hip, 0, -THIGH, 0);
    put(knee, solid(loft(limb(SHIN, 0.082 * w, 0.062 * w)), skin));
    put(
      knee,
      solid(
        loft([
          [-SHIN, 0.075 * w, 0.075 * w],
          ...(o.socks === 'knee' ? [[-0.2, 0.087 * w, 0.087 * w]] : []),
          [sockTop, 0.085 * w, 0.085 * w],
        ]),
        o.socksC ?? WHITE,
      ),
    );
    // shoe: white upper on a coloured sole, toe towards -z
    const shoe = group(knee, 0, -SHIN - 0.1, 0);
    put(
      shoe,
      solid(
        loft([
          [0.02, 0.095, 0.175, 0, -0.06],
          [0.08, 0.095, 0.165, 0, -0.055],
          [0.14, 0.075, 0.09, 0, 0],
        ]),
        o.shoes ?? WHITE,
      ),
    );
    put(
      shoe,
      solid(
        loft([
          [0, 0.1, 0.185, 0, -0.06],
          [0.04, 0.102, 0.187, 0, -0.06],
        ]),
        o.soles ?? trim,
      ),
    );
    legs.push(hip);
    knees.push(knee);
  }
  put(
    hips,
    solid(
      loft(
        o.skirt
          ? [
              [0.68, 0.33 * w, 0.27 * w],
              [0.8, 0.28 * w, 0.21 * w],
              [0.98, 0.17 * w, 0.11 * w],
            ]
          : [
              [0.78, 0.2 * w, 0.13 * w],
              [0.86, 0.23 * w, 0.165 * w],
              [0.98, 0.18 * w, 0.12 * w],
            ],
        12,
      ),
      shorts,
    ),
  );

  const torso = group(body, 0, 0.94, 0);
  const shirtMat = toon(o.shirt);
  buildShirt(torso, shirtMat, trim, w, o);
  put(torso, solid(loft(limb(0.12, 0.085, 0.09)), skin), 0, 0.75, 0);

  const headG = group(torso, 0, 0.98, 0);
  const tail = buildHead(headG, o, skin);

  // arms: short sleeve, bare forearm, wristband on the racket hand (or as picked)
  const sleeveMat = o.kit === 'raglan' ? toon(trim) : shirtMat;
  const arm = (parent) => {
    put(parent, solid(loft(limb(UPPER, 0.078 * w, 0.062 * w)), skin));
    if (!o.sleeveless)
      put(
        parent,
        solid(
          loft([
            [-0.17, 0.1 * w, 0.1 * w],
            [-0.04, 0.1 * w, 0.105 * w],
            [0.05, 0.075 * w, 0.085 * w],
            [0.08, 0.03, 0.04],
          ]),
          sleeveMat,
        ),
      );
    if (o.longSleeves)
      put(parent, solid(loft([[-UPPER - 0.04, 0.074 * w, 0.074 * w], [-0.12, 0.098 * w, 0.098 * w]]), sleeveMat)); // prettier-ignore
    const el = group(parent, 0, -UPPER, 0);
    put(el, solid(loft(limb(FORE - 0.03, 0.064 * w, 0.052 * w)), skin));
    if (o.longSleeves)
      put(el, solid(loft([[-0.19, 0.066 * w, 0.066 * w], [0, 0.076 * w, 0.076 * w], [0.04, 0.05 * w, 0.05 * w]]), sleeveMat)); // prettier-ignore
    put(el, solid(loft(oval(0.07, 0.075, 0.07), 8), skin), 0, -FORE, 0);
    return el;
  };
  const sx = 0.285 * w;
  const shL = group(torso, -sx, 0.61, 0);
  const elL = arm(shL);
  const shR = group(torso, sx, 0.61, 0);
  const sweep = group(shR);
  const raise = group(sweep);
  const elR = arm(raise);
  const wrist = o.wrist || 'right';
  for (const el of wrist === 'both' ? [elL, elR] : wrist === 'right' ? [elR] : [])
    put(
      el,
      solid(
        loft([
          [-0.2, 0.07 * w, 0.07 * w],
          [-0.13, 0.073 * w, 0.073 * w],
        ]),
        o.wristC ?? trim,
      ),
    );

  const rk = group(elR, 0, -FORE, 0);
  const rMat = toon(o.racket);
  buildRacket(rk, rMat, o.head || 0.2, o.grip ?? trim);

  const tip = group(rk, 0, -0.48, 0);
  const glow = glowSprite(WHITE, 0);
  glow.scale.setScalar(0.8);
  tip.add(glow);
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const q = glowSprite(WHITE, 0);
    q.scale.setScalar(0.14);
    tip.add(q);
    parts.push(q);
  }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42 * w, 12), basic(0x000000, 0.28));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  g.scale.setScalar(SCALE * (o.tall || 1));
  scene.add(g);
  return {
    g,
    body,
    hips,
    torso,
    legs,
    knees,
    shL,
    elL,
    shR,
    sweep,
    raise,
    elR,
    rk,
    tip,
    glow,
    parts,
    headG,
    tail, // swinging hair (ponytail, dreads...), or null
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
    serve: '', // 'hold' before the toss, 'toss' while the ball is up (game/serve.js)
    phase: 0, // run cycle phase
    knock: 0, // knocked-over timer after a super
    twist: 0, // upper body turn
    yaw: 0, // hips turned towards the run
    run: 0, // smoothed 0..1 run amount
    idle: 0, // clock of the ready bounce
    last: null, // position last frame, for the run direction
  };
}

/** Free a character's meshes when it is rebuilt. */
export function dropChar(c) {
  scene.remove(c.g);
  c.g.traverse((m) => m.isMesh && m.geometry.dispose());
}

/** Shirt outline from waist to collar: [y, half width, half depth]. */
const SHIRT = [
  [-0.06, 0.238, 0.178],
  [0.14, 0.207, 0.152],
  [0.4, 0.265, 0.175],
  [0.55, 0.275, 0.17],
  [0.65, 0.2, 0.13],
  [0.7, 0.1, 0.09],
];
/** Shirt rings between two heights, grown by e, for patterns that wrap around it. */
function band(y0, y1, w, e = 0.008) {
  const at = (y) => {
    const i = Math.max(1, SHIRT.findIndex((r) => r[0] >= y)); // prettier-ignore
    const [a, b] = [SHIRT[i - 1], SHIRT[i]];
    const k = (y - a[0]) / (b[0] - a[0]);
    return [y, (a[1] + (b[1] - a[1]) * k) * w + e, (a[2] + (b[2] - a[2]) * k) * w + e];
  };
  return [y0, ...SHIRT.map((r) => r[0]).filter((y) => y > y0 && y < y1), y1].map(at);
}

function buildShirt(torso, mat, trim, w, o) {
  put(torso, solid(loft(SHIRT.map(([y, a, b]) => [y, a * w, b * w]), 14), mat)); // prettier-ignore
  const paint = (rings, c = trim) => put(torso, solid(loft(rings, 14), c, false));
  switch (o.kit) {
    case 'polo': // collar and a thin line at the hem
      paint(band(-0.03, 0.01, w));
      break;
    case 'chest': // two stripes across the chest
      paint(band(0.38, 0.44, w));
      paint(band(0.27, 0.31, w));
      break;
    case 'block': // lower half in the second colour
      paint(band(-0.055, 0.24, w));
      break;
    case 'sides': // panels down both sides
      for (const s of [-1, 1])
        paint([
          [-0.05, 0.05, 0.1, s * 0.178 * w],
          [0.14, 0.05, 0.1, s * 0.163 * w],
          [0.4, 0.05, 0.11, s * 0.228 * w],
        ]);
      break;
    case 'yoke': // shoulders in the second colour
      paint(band(0.5, 0.69, w));
      break;
    case 'hoop': // one broad stripe
      paint(band(0.2, 0.34, w));
      break;
    case 'stripes': // thin upright stripes, front and back
      for (const x of [-0.13, -0.045, 0.045, 0.13])
        paint(
          [[-0.06, 0.238, 0.178], [0.14, 0.207, 0.152], [0.4, 0.265, 0.175], [0.55, 0.275, 0.17]].map(
            ([y, a, b]) => [y, 0.02, b * w * Math.sqrt(1 - (x / a) ** 2) + 0.018, x * w],
          ),
        ); // prettier-ignore
      break;
  }
  // collar
  paint([
    [0.645, 0.135, 0.12],
    [0.71, 0.11, 0.105],
  ]);
}

function buildRacket(rk, mat, r, grip) {
  put(rk, solid(loft(limb(0.2, 0.032, 0.028), 6), INK, fineLine), 0, 0.02, 0);
  put(rk, solid(loft(limb(0.03, 0.036, 0.036), 6), grip, false), 0, -0.14, 0);
  // throat: two arms opening into the head
  for (const s of [-1, 1]) {
    const t = put(rk, solid(loft(limb(0.13, 0.02, 0.02), 6), mat, fineLine), 0, -0.2, 0);
    t.rotation.z = s * 0.5;
  }
  const rim = put(rk, solid(new THREE.TorusGeometry(r, 0.028, 5, 14), mat, fineLine), 0, -0.48, 0);
  rim.scale.y = 1.15;
  const str = put(rk, new THREE.Mesh(new THREE.CircleGeometry(r, 14), basic(WHITE, 0.5)), 0, -0.48, 0);
  str.scale.y = 1.15;
}

const HEAD = [
  [-0.25, 0.09, 0.09, 0, -0.02],
  [-0.2, 0.17, 0.17, 0, -0.02],
  [-0.08, 0.235, 0.23],
  [0.05, 0.25, 0.25],
  [0.17, 0.205, 0.21],
  [0.24, 0.09, 0.1],
];

/** Head, face, hair and headgear. Returns the part of the hair that swings, if any. */
function buildHead(headG, o, skin) {
  put(headG, solid(loft(HEAD, 12), skin));
  for (const s of [-1, 1]) {
    put(headG, solid(loft(oval(0.035, 0.06, 0.045), 6), skin), s * 0.25, -0.03, 0.01);
    put(headG, solid(loft(oval(0.036, 0.06, 0.03), 6), INK, false), s * 0.095, -0.03, -0.225);
    const brow = put(headG, solid(loft(oval(0.055, 0.018, 0.025), 6), o.hair, false), s * 0.1, 0.06, -0.232);
    brow.rotation.z = s * 0.16;
  }
  put(headG, solid(loft(oval(0.035, 0.035, 0.04), 6), skin, false), 0, -0.08, -0.245);

  const hair = toon(o.hair);
  const tail = hairdo(headG, hair, o);
  if (o.stache) put(headG, solid(loft(oval(0.09, 0.028, 0.035), 8), hair, false), 0, -0.13, -0.225);
  if (o.beard)
    put(
      headG,
      solid(
        loft([
          [-0.29, 0.08, 0.08, 0, -0.05],
          [-0.2, 0.18, 0.18, 0, -0.03],
          [-0.12, 0.23, 0.22, 0, -0.02],
        ], 12), // prettier-ignore
        hair,
      ),
    );

  if (o.goatee) put(headG, solid(loft(oval(0.075, 0.07, 0.06), 8), hair, false), 0, -0.215, -0.17);
  if (o.glasses) buildGlasses(headG, o.glasses, o.lens ?? INK);

  if (o.band !== false && !o.cap) {
    const c = o.band || WHITE;
    const h = o.bandana ? 0.055 : 0.035;
    const b = put(
      headG,
      solid(
        loft([
          [-h, 0.283, 0.3],
          [h, 0.283, 0.3],
        ], 14), // prettier-ignore
        c,
      ),
      0,
      0.09,
      0.005,
    );
    b.rotation.x = 0.12;
    if (o.bandana)
      for (const s of [-1, 1]) {
        const k = put(headG, solid(loft(limb(0.2, 0.03, 0.045), 6), c), s * 0.03, 0.05, 0.29);
        k.rotation.set(-0.35, 0, s * 0.35);
      }
  }
  if (o.cap) {
    const cap = group(headG, 0, 0.07, 0);
    cap.rotation.y = o.capBack ? Math.PI : 0;
    if (o.visor)
      put(cap, solid(loft([[-0.02, 0.288, 0.3], [0.07, 0.284, 0.296]], 14), o.cap)); // prettier-ignore
    else put(cap, solid(loft(oval(0.285, 0.235, 0.29, 0, 1), 14), o.cap));
    const brimMat = toon(o.cap); // a shade darker, so it reads from the front
    brimMat.color.multiplyScalar(0.65);
    const brim = put(
      cap,
      solid(
        loft([
          [-0.015, 0.21, 0.2],
          [0.02, 0.2, 0.19],
        ], 12), // prettier-ignore
        brimMat,
      ),
      0,
      0,
      -0.31,
    );
    brim.rotation.x = -0.22;
  }
  return tail;
}

/** Clear frames, sunglasses or a one-piece sports lens, with arms back to the ears. */
function buildGlasses(headG, kind, lens) {
  const y = -0.03;
  if (kind === 'sport') put(headG, solid(loft(oval(0.215, 0.062, 0.075), 12), lens), 0, y, -0.2);
  else
    for (const s of [-1, 1]) {
      if (kind === 'clear')
        put(headG, solid(new THREE.TorusGeometry(0.075, 0.016, 5, 10), INK, false), s * 0.1, y, -0.262);
      else put(headG, solid(loft(oval(0.085, 0.07, 0.03), 8), lens), s * 0.1, y - 0.005, -0.245);
    }
  if (kind === 'clear') put(headG, solid(loft(oval(0.03, 0.014, 0.014), 6), INK, false), 0, y + 0.01, -0.268);
  for (const s of [-1, 1]) {
    const arm = put(headG, solid(loft(limb(0.2, 0.016, 0.016), 6), INK, false), s * 0.235, y + 0.02, -0.2);
    arm.rotation.x = -Math.PI / 2;
  }
}

/** Hairstyles. The scalp covers the top and back of the head; each style adds to it. */
function hairdo(headG, mat, o) {
  const add = (parent, rings, x, y, z, n = 8) => put(parent, solid(loft(rings, n), mat), x, y, z);
  const ball = (r, x, y, z) => add(headG, oval(r, r, r, -1, 1, 4), x, y, z, 7);
  if (o.hairdo === 'bald') return null;
  const cap = o.cap && !o.visor; // hair has to fit under it
  const scalp = add(
    headG,
    cap ? oval(0.262, 0.2, 0.262, -0.1, 1) : oval(0.278, 0.262, 0.29, -0.1, 1),
    0,
    0.02,
    0.025,
    14,
  );
  scalp.rotation.x = 0.5;
  const tail = () => group(headG, 0, 0.06, 0.25);
  let t = null;
  switch (o.hairdo) {
    case 'curly':
      for (const [x, y, z] of [
        [0, 0.24, -0.08],
        [-0.16, 0.2, -0.05],
        [0.16, 0.2, -0.05],
        [-0.24, 0.08, 0.08],
        [0.24, 0.08, 0.08],
        [-0.14, 0.18, 0.17],
        [0.14, 0.18, 0.17],
        [0, 0.02, 0.27],
        [-0.17, -0.06, 0.2],
        [0.17, -0.06, 0.2],
      ])
        // prettier-ignore
        ball(0.11, x, y, z);
      break;
    case 'afro':
      add(headG, oval(0.36, 0.33, 0.33, -0.75, 1), 0, 0.16, 0.09, 14);
      break;
    case 'long': // to the shoulders
      add(headG, [[-0.36, 0.2, 0.07], [-0.2, 0.25, 0.11], [0.05, 0.26, 0.13]], 0, 0, 0.15, 10); // prettier-ignore
      break;
    case 'dreads':
      t = tail();
      for (const x of [-0.18, -0.06, 0.06, 0.18]) add(t, limb(0.36, 0.055, 0.045), x, 0, -0.04, 6);
      break;
    case 'mullet': // short on top, long at the back
      add(headG, [[-0.33, 0.13, 0.05, 0, 0.05], [-0.18, 0.19, 0.09], [0, 0.2, 0.1]], 0, 0, 0.18, 10); // prettier-ignore
      ball(0.1, 0, 0.21, -0.13);
      break;
    case 'pony':
      t = tail();
      add(t, oval(0.075, 0.075, 0.075), 0, 0.02, 0.03);
      add(t, [[-0.38, 0.02, 0.02], [-0.24, 0.075, 0.07], [-0.08, 0.085, 0.08], [0.02, 0.04, 0.04]], 0, 0, 0.08); // prettier-ignore
      t.rotation.x = -0.35;
      break;
    case 'twin': // two bunches
      for (const s of [-1, 1]) {
        const b = add(headG, limb(0.24, 0.085, 0.04), s * 0.27, 0.05, 0.12);
        b.rotation.z = s * 0.45;
      }
      break;
    case 'braid': // one long braid
      t = tail();
      [0.075, 0.08, 0.075, 0.065, 0.05].forEach((r, i) => add(t, oval(r, r * 0.95, r), 0, -0.02 - i * 0.105, 0.05));
      break;
    case 'bob': // chin length, cut straight
      add(headG, [[-0.2, 0.27, 0.15], [-0.08, 0.292, 0.18], [0.08, 0.27, 0.18]], 0, 0, 0.1, 12); // prettier-ignore
      break;
    case 'buzz': // just the scalp
      break;
    case 'mohawk':
      if (cap) break;
      for (const [y, z, a] of [[0.23, -0.14, 0.5], [0.27, -0.02, 0.1], [0.25, 0.11, -0.4], [0.15, 0.22, -0.9]]) // prettier-ignore
        add(headG, [[-0.08, 0.05, 0.09], [0.06, 0.045, 0.08], [0.17, 0.02, 0.035]], 0, y, z, 6).rotation.x = -a; // prettier-ignore
      break;
    case 'bun':
      ball(0.13, 0, 0.27, 0.12);
      break;
    case 'spiky':
      if (cap) break;
      for (const [x, z, a] of [[0, -0.12, 0], [-0.13, -0.04, 0.4], [0.13, -0.04, -0.4], [0, 0.06, 0]]) // prettier-ignore
        add(headG, [[-0.08, 0.1, 0.1], [0.04, 0.07, 0.07], [0.16, 0.012, 0.012, 0, -0.03]], x, 0.23, z, 6).rotation.z = a; // prettier-ignore
      break;
    default: // short, with a quiff
      if (cap) break;
      add(headG, oval(0.19, 0.09, 0.11), 0.03, 0.205, -0.13, 10);
  }
  return t;
}
