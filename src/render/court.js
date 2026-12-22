/** Static world: court surface and lines (singles + doubles alleys), net, walls, trees, clouds. Stands: crowd.js. */
import * as THREE from 'three';
import { scene, toon, toonOpts, plane, box, cyl, withOutline, amb, sun } from './scene.js';
import { HL, SW, DW, SL, NET, LW } from '../config/court.js';
import { rnd } from '../core/util.js';

const matGround = toon(0x3fae5f);
const matOut = toon(0x2f9e58);
const matIn = toon(0x3a6fd6);
const matWall = toon(0x1f6b4a);

scene.add(plane(160, 160, matGround, -0.02));
scene.add(plane(19, 38, matOut, 0));
// The coloured "in" area spans the doubles court so both alleys are visible.
scene.add(plane(DW * 2 + LW, HL * 2 + LW, matIn, 0.004));

const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const line = (x, z, w, d) => {
  const p = plane(w, d, lineMat, 0.01);
  p.position.x = x;
  p.position.z = z;
  scene.add(p);
};
for (const s of [-1, 1]) {
  line(0, s * HL, DW * 2 + LW, LW); // baseline
  line(s * SW, 0, LW, HL * 2 + LW); // singles sideline
  line(s * DW, 0, LW, HL * 2 + LW); // doubles sideline
  line(0, s * SL, SW * 2, LW); // service line
  line(0, s * (HL - 0.15), LW, 0.3); // centre mark
}
line(0, 0, LW, SL * 2); // centre service line

const netMat = toonOpts({ color: 0x1b1530, transparent: true, opacity: 0.72 });
const net = new THREE.Mesh(new THREE.BoxGeometry(DW * 2 + 0.8, NET, 0.03), netMat);
net.position.y = NET / 2;
scene.add(net);
const tape = box(DW * 2 + 0.8, 0.07, 0.06, 0xffffff, 0.03);
tape.position.y = NET;
scene.add(tape);
for (const s of [-1, 1]) {
  const p = cyl(0.06, 0.06, 1.07, 0xdddddd, 0.03);
  p.position.set(s * (DW + 0.45), 0.535, 0);
  scene.add(p);
}

/* back and side walls with advertising boards */
const walls = new THREE.Group();
scene.add(walls);
const wall = (w, h, d, x, z) => {
  const m = box(w, h, d, matWall, 0.06);
  m.position.set(x, h / 2, z);
  walls.add(m);
};
wall(22, 2.2, 0.4, 0, -19);
wall(22, 2.2, 0.4, 0, 19);
wall(0.4, 2.2, 38, -11, 0);
wall(0.4, 2.2, 38, 11, 0);
const boardCols = [0xff4f8b, 0xffc21a, 0xffffff, 0x3fe0a0];
for (let i = 0; i < 5; i++) {
  const m = box(3.4, 0.7, 0.1, boardCols[i % 4], 0.04);
  m.position.set(-8 + i * 4, 1.4, -18.75);
  walls.add(m);
}

/* trees: positions random, colours/scales from a seeded generator */
const seed = { s: 7 };
const sr = () => (seed.s = (seed.s * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 26; i++) {
  const side = i % 3 === 0 ? 0 : i % 2 ? 1 : -1;
  // kept clear of the stands (render/crowd.js)
  const x = side === 0 ? rnd(-26, 26) : side * rnd(16, 26);
  const z = side === 0 ? -rnd(24.5, 32) : rnd(-30, 16);
  const tr = new THREE.Group();
  const trunk = cyl(0.18, 0.24, 1.2, 0x7a4a2a, 0.05, 5);
  trunk.position.y = 0.6;
  tr.add(trunk);
  const top = withOutline(
    new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 6), toon(sr() < 0.5 ? 0x2e8f4a : 0x3aa85a)),
    new THREE.ConeGeometry(1.38, 2.95, 6),
  );
  top.position.y = 2.4;
  tr.add(top);
  tr.position.set(x, 0, z);
  tr.scale.setScalar(0.8 + sr() * 0.9);
  scene.add(tr);
}

const clouds = [];
for (let i = 0; i < 7; i++) {
  const c = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.4 + k * 0.3, 8, 6), toon(0xffffff));
    m.position.set(k * 1.7 - 1.7, k === 1 ? 0.5 : 0, 0);
    c.add(m);
  }
  c.position.set(rnd(-40, 40), rnd(14, 22), -rnd(45, 70));
  c.userData.v = rnd(0.3, 0.7);
  scene.add(c);
  clouds.push(c);
}

/** Drift clouds; rdt is real (unscaled) frame time. */
export function updateClouds(rdt) {
  clouds.forEach((c) => {
    c.position.x += c.userData.v * rdt;
    if (c.position.x > 50) c.position.x = -50;
  });
}

/** The court being played on, for effects: surface name and the colour of its dust. */
export const court = { name: 'Hard', dust: 0xffffff };

/** Recolour the court and lighting for a surface from COURTS. */
export function applyCourtLook(c) {
  matIn.color.setHex(c.in);
  matOut.color.setHex(c.out);
  matGround.color.setHex(c.ground);
  matWall.color.setHex(c.wall);
  court.name = c.name;
  court.dust = new THREE.Color(c.in).lerp(new THREE.Color(0xffffff), 0.45).getHex();
  scene.background = new THREE.Color(c.sky);
  scene.fog = new THREE.Fog(c.sky, 45, 110);
  amb.intensity = c.amb;
  sun.intensity = c.sun;
}
