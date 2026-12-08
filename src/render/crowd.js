/**
 * Spectators: bleachers along both side walls and behind the far wall, filled
 * with blocky fans. Fans are instanced (one body mesh, one head mesh, plus
 * outline shells) so a full crowd costs a handful of draw calls. They bob while
 * a point is played and jump up to cheer when it ends.
 */
import * as THREE from 'three';
import { scene, toon, box } from './scene.js';
import { G } from '../game/state.js';

const SHIRTS = [0xff4f8b, 0xffc21a, 0xffffff, 0x3fe0a0, 0x4f8bff, 0xb06bff, 0xff8a3d, 0xe4ff3a, 0x1b1530];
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

const fans = seats.map((s) => ({ ...s, ph: sr() * Math.PI * 2, hop: 0.8 + sr() * 0.5 }));
const col = new THREE.Color();
fans.forEach((f, i) => {
  bodies.setColorAt(i, col.setHex(pick(SHIRTS)));
  heads.setColorAt(i, col.setHex(pick(SKINS)));
});

const mtx = new THREE.Matrix4();
let t = 0;
let cheer = 0; // seconds of cheering left
let wasDead = false;

/** Per-frame crowd animation; rdt is real frame time (0 while paused). */
export function crowdFrame(rdt) {
  t += rdt;
  const dead = G.phase === 'dead' && G.mode !== 'replay';
  if (dead && !wasDead) cheer = 1.4;
  wasDead = dead;
  cheer = Math.max(0, cheer - rdt);
  const k = Math.min(1, cheer / 0.4); // ease the cheer out
  for (let i = 0; i < N; i++) {
    const f = fans[i];
    const idle = Math.max(0, Math.sin(t * 2.2 + f.ph)) * 0.04;
    const jump = k * Math.abs(Math.sin(t * 9 * f.hop + f.ph)) * 0.4;
    const y = f.y + idle + jump;
    mtx.makeTranslation(f.x, y + BODY[1] / 2, f.z);
    bodies.setMatrixAt(i, mtx);
    bodyLines.setMatrixAt(i, mtx);
    mtx.makeTranslation(f.x, y + BODY[1] + HEAD / 2 + 0.02, f.z);
    heads.setMatrixAt(i, mtx);
    headLines.setMatrixAt(i, mtx);
  }
  for (const m of [bodies, bodyLines, heads, headLines]) m.instanceMatrix.needsUpdate = true;
}
crowdFrame(0);
