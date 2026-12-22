/**
 * Flying pixels: sparks, court dust and confetti. One instanced mesh of small
 * unlit cubes, so any number of them costs a single draw call. Bits shrink away
 * instead of fading, which keeps every pixel solid.
 */
import * as THREE from 'three';
import { scene } from './scene.js';
import { rnd } from '../core/util.js';

const N = 320;
const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N);
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
mesh.frustumCulled = false; // bits are all over the court, not at the mesh's origin
const col = new THREE.Color();
const mtx = new THREE.Matrix4();
const bits = [];
for (let i = 0; i < N; i++) {
  bits.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 1, d: 1, size: 0, g: 0, drag: 0, flutter: 0 });
  mesh.setMatrixAt(i, mtx.makeScale(0, 0, 0));
  mesh.setColorAt(i, col.setHex(0xffffff));
}
scene.add(mesh);

let next = 0;
/**
 * Launch one bit from (x, y, z) at (vx, vy, vz) m/s.
 * @param c colour
 * @param o { size (m), d life (s), g gravity (m/s²), drag (1/s), flutter: tumble like paper }
 */
export function bit(x, y, z, vx, vy, vz, c, { size = 0.12, d = 0.45, g = 9, drag = 1.5, flutter = 0 } = {}) {
  const i = next++ % N;
  Object.assign(bits[i], { x, y, z, vx, vy, vz, t: 0, d, size, g, drag, flutter });
  mesh.setColorAt(i, col.setHex(c));
  mesh.instanceColor.needsUpdate = true;
}

const PARTY = [0xff4f8b, 0xffd23f, 0x3fe0a0, 0x4f8bff, 0xffffff, 0xff8a3d];
/** Confetti falling over the whole court; n is how many pieces. */
export function confetti(n) {
  for (let i = 0; i < n; i++)
    bit(rnd(-8, 8), rnd(5, 13), rnd(-13, 11), rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6), PARTY[i % PARTY.length], {
      size: rnd(0.16, 0.26),
      d: rnd(3.2, 5.5),
      g: 3,
      drag: 1.4,
      flutter: rnd(5, 10),
    });
}

export function updateBits(dt) {
  if (!dt) return;
  for (let i = 0; i < N; i++) {
    const b = bits[i];
    if (b.t >= 1) continue;
    b.t += dt / b.d;
    const k = Math.exp(-b.drag * dt);
    b.vx *= k;
    b.vz *= k;
    b.vy = b.vy * k - b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.y < 0.04) {
      // small bounce, then stay down (confetti just lands)
      b.y = 0.04;
      b.vy *= b.flutter ? 0 : -0.4;
      b.vx *= 0.6;
      b.vz *= 0.6;
    }
    // full size for most of its life, then shrink to nothing
    const s = b.t >= 1 ? 0 : b.size * Math.min(1, (1 - b.t) * 2.5);
    const turn = b.flutter && b.y > 0.05 ? 0.25 + 0.75 * Math.abs(Math.sin(b.t * b.d * b.flutter)) : 1;
    mtx.makeScale(s * turn, b.flutter ? s * (1.2 - turn) : s, s);
    mtx.setPosition(b.x, b.y, b.z);
    mesh.setMatrixAt(i, mtx);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
