/**
 * Spectators: bleachers along both side walls and behind the far wall, filled
 * with blocky fans. Fans are instanced (one body mesh, one head mesh, plus
 * outline shells) so a full crowd costs a handful of draw calls. They bob while
 * a point is played, turn their heads to follow the ball, jump up to cheer when
 * a point ends, and gasp at close calls and long rallies.
 */
import * as THREE from 'three';
import { scene, toon, box } from './scene.js';
import { G, isMatch } from '../game/state.js';
import { gasp } from '../core/audio.js';

const SHIRTS = [0xff4f8b, 0xffc21a, 0xffffff, 0x3fe0a0, 0x4f8bff, 0xb06bff, 0xff8a3d, 0xe4ff3a, 0x1b1530];
const HAIR = [0x1b1530, 0x4a2c1a, 0x7a4a2a, 0xe8c25a, 0xb0482a, 0x8a8499];
const SKINS = [0xf2c49b, 0xd9a066, 0xa86b3c, 0x6b4226, 0xffd8b8];
const STEP = 0x8a8499;
/** Seat spacing along a row (m) and share of seats taken. */
const GAP = 0.78;
const FILL = 0.82;

/** Fixed seed so the crowd looks the same on every load. */
const seed = { s: 11 };
const sr = () => (seed.s = (seed.s * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[(sr() * a.length) | 0];

/** Seats: { x, y, z } where y is the seat height. */
const seats = [];
const ROWS = 3;
for (let r = 0; r < ROWS; r++) {
  // side stands, rising away from the court
  for (const s of [-1, 1]) {
    const x = s * (11.9 + r * 0.95);
    const y = 0.55 + r * 0.6;
    const step = box(0.95, y, 34, STEP, 0.04);
    step.position.set(x, y / 2, 0);
    scene.add(step);
    for (let z = -16.5; z <= 16.5; z += GAP) if (sr() < FILL) seats.push({ x, y, z: z + (sr() - 0.5) * 0.12 });
  }
  // far stand, behind the back wall and raised to see over it
  const z = -19.9 - r * 0.95;
  const y = 1.7 + r * 0.6;
  const step = box(22, y, 0.95, STEP, 0.04);
  step.position.set(0, y / 2, z);
  scene.add(step);
  for (let x = -10.4; x <= 10.4; x += GAP) if (sr() < FILL) seats.push({ x: x + (sr() - 0.5) * 0.12, y, z });
}

const N = seats.length;
const OUT = new THREE.MeshBasicMaterial({ color: 0x1b1530, side: THREE.BackSide });
const T = 0.04; // outline thickness
const BODY = [0.5, 0.62, 0.4];
const HEAD = 0.36;

function instanced(w, h, d, mat) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), mat, N);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(m);
  return m;
}
const bodies = instanced(...BODY, toon(0xffffff));
const bodyLines = instanced(BODY[0] + 2 * T, BODY[1] + 2 * T, BODY[2] + 2 * T, OUT);
const heads = instanced(HEAD, HEAD, HEAD, toon(0xffffff));
const headLines = instanced(HEAD + 2 * T, HEAD + 2 * T, HEAD + 2 * T, OUT);
// a dark eye strip on the face, so you can see which way each head is turned
const eyes = instanced(0.28, 0.08, 0.03, new THREE.MeshBasicMaterial({ color: 0x1b1530 }));
// hair over the top and back of the head: from above it shows where each fan is looking
const HAIR_BOX = [HEAD + 0.04, 0.12, 0.24];
const hair = instanced(...HAIR_BOX, toon(0xffffff));

/** Fans start out facing the court centre. yaw: head turn (radians, 0 = facing +z). */
const fans = seats.map((s) => ({
  ...s,
  ph: sr() * Math.PI * 2,
  hop: 0.8 + sr() * 0.5,
  turn: 5 + sr() * 4, // how quickly this fan's head tracks the ball
  base: Math.atan2(-s.x, -s.z),
  yaw: Math.atan2(-s.x, -s.z),
}));
const col = new THREE.Color();
fans.forEach((f, i) => {
  bodies.setColorAt(i, col.setHex(pick(SHIRTS)));
  heads.setColorAt(i, col.setHex(pick(SKINS)));
  hair.setColorAt(i, col.setHex(pick(HAIR)));
});

const mtx = new THREE.Matrix4();
const rot = new THREE.Matrix4();
const off = new THREE.Matrix4();
let t = 0;
let cheer = 0; // seconds of cheering left
let wasDead = false;
let wasClose = false;
let gasped = 0; // rally length of the last gasp

/** Rally lengths that make the crowd gasp: 8, then every 4 shots. */
const LONG_RALLY = 8;
const RALLY_STEP = 4;

/** Close calls and long rallies make the crowd gasp (in real matches only). */
function reactions() {
  const close = !!G.close;
  if (close && !wasClose && isMatch()) gasp(1);
  wasClose = close;
  if (G.rally < gasped) gasped = 0; // a new point
  if (isMatch() && G.phase === 'flight' && G.rally >= LONG_RALLY && G.rally >= gasped + RALLY_STEP) {
    gasped = G.rally;
    gasp(Math.min(1, 0.4 + (G.rally - LONG_RALLY) * 0.08));
  }
}

/** Shortest signed angle from a to b. */
const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Per-frame crowd animation; rdt is real frame time (0 while paused). */
export function crowdFrame(rdt) {
  t += rdt;
  const dead = G.phase === 'dead' && G.mode !== 'replay';
  if (dead && !wasDead) cheer = 1.4;
  wasDead = dead;
  cheer = Math.max(0, cheer - rdt);
  reactions();
  const k = Math.min(1, cheer / 0.4); // ease the cheer out
  const b = G.ball.p;
  for (let i = 0; i < N; i++) {
    const f = fans[i];
    const idle = Math.max(0, Math.sin(t * 2.2 + f.ph)) * 0.04;
    const jump = k * Math.abs(Math.sin(t * 9 * f.hop + f.ph)) * 0.4;
    const y = f.y + idle + jump;
    // turn toward the ball, a little late and at each fan's own pace
    f.yaw += angTo(f.yaw, Math.atan2(b.x - f.x, b.z - f.z)) * Math.min(1, rdt * f.turn);
    rot.makeRotationY(f.base + angTo(f.base, f.yaw) * 0.35); // shoulders follow a little
    mtx.makeTranslation(f.x, y + BODY[1] / 2, f.z).multiply(rot);
    bodies.setMatrixAt(i, mtx);
    bodyLines.setMatrixAt(i, mtx);
    rot.makeRotationY(f.yaw);
    mtx.makeTranslation(f.x, y + BODY[1] + HEAD / 2 + 0.02, f.z).multiply(rot);
    heads.setMatrixAt(i, mtx);
    headLines.setMatrixAt(i, mtx);
    eyes.setMatrixAt(i, off.makeTranslation(0, 0.04, HEAD / 2 + 0.01).premultiply(mtx));
    hair.setMatrixAt(i, off.makeTranslation(0, HEAD / 2 + 0.03, -0.08).premultiply(mtx));
  }
  for (const m of [bodies, bodyLines, heads, headLines, eyes, hair]) m.instanceMatrix.needsUpdate = true;
}
crowdFrame(0);
