/**
 * Ball, trail and court decals (landing marker, hot/star spots, charge ring,
 * super aim reticle, eagle-eye mark, bounce puffs) and the hit flash.
 * Each is a single reusable mesh toggled per frame by render/frame.js.
 */
import * as THREE from 'three';
import { scene, sph, basic, flat, glowSprite } from './scene.js';
import { R } from '../config/court.js';
import { SHOT } from '../config/data.js';
import { snd } from '../core/audio.js';

/* hit flash */
const flashS = glowSprite(0xffffff, 0);
scene.add(flashS);
let flashT = 9;
export function flash(p, col) {
  flashS.position.copy(p);
  flashS.material.color.setHex(col);
  flashT = 0;
}
export function updateFlash(rdt) {
  if (flashT < 1) {
    flashT += rdt * 4;
    flashS.scale.setScalar(0.4 + flashT * 2.4);
    flashS.material.opacity = 1 - flashT;
  } else flashS.material.opacity = 0;
}

/* ball, its shadow and the motion trail */
export const ballM = sph(R, 0xe4ff3a, 0.04, 10, 8);
ballM.scale.setScalar(1.5);
scene.add(ballM);
export const bShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), basic(0x000000, 0.35));
bShadow.rotation.x = -Math.PI / 2;
scene.add(bShadow);

export const trail = [];
export const trailMat = [];
/** Recent ball positions, newest first. */
export const trailPos = [];
for (let i = 0; i < 8; i++) {
  const m = basic(0xffffff, 0);
  trailMat.push(m);
  const t = new THREE.Mesh(new THREE.SphereGeometry(R * 1.4 * (1 - i * 0.08), 6, 4), m);
  scene.add(t);
  trail.push(t);
}

/* landing marker: diamond where the incoming ball will bounce (pink if out) */
export const landMat = basic(0xffffff, 0.9);
export const landMark = flat(new THREE.RingGeometry(0.22, 0.34, 4, 1, Math.PI / 4), landMat, 0.028);

/* hot spot (coloured disc) and star spot (smash) */
export const spotMat = basic(0xffffff, 0.45);
export const spotRimMat = basic(0xffffff, 0.95);
export const spotDisc = flat(new THREE.CircleGeometry(1.25, 20), spotMat, 0.02);
export const spotRim = flat(new THREE.RingGeometry(1.15, 1.35, 20), spotRimMat, 0.022);
const starShape = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.55 : 1.35;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return s;
})();
const starMat = basic(0xffd23f, 0.85);
export const starSpot = flat(new THREE.ShapeGeometry(starShape), starMat, 0.024);

/* charge ring under the player */
export const chargeMat = basic(0xffffff, 0.9);
export const chargeRing = flat(new THREE.RingGeometry(0.62, 0.78, 20), chargeMat, 0.03);

/* super shot aim reticle */
const retMat = basic(0xff4f8b, 1);
export const reticle = flat(new THREE.RingGeometry(0.55, 0.75, 20), retMat, 0.035);
const retDot = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), retMat);
retDot.rotation.x = -Math.PI / 2;
retDot.position.y = 0.035;
reticle.add(retDot);
retDot.rotation.x = 0;

/* eagle eye ball mark */
export const markMat = basic(0xffffff, 0);
export const mark = flat(new THREE.CircleGeometry(0.13, 14), markMat, 0.032);
mark.scale.set(1, 1.7, 1);
mark.visible = false;

/* bounce puffs */
const puffs = [];
for (let i = 0; i < 5; i++) {
  const m = flat(new THREE.RingGeometry(0.15, 0.24, 14), basic(0xffffff, 0), 0.02);
  puffs.push({ m, t: 9 });
}
let puffI = 0;
export function puff(x, z, col) {
  const p = puffs[puffI++ % puffs.length];
  p.m.position.x = x;
  p.m.position.z = z;
  p.m.material.color.setHex(col || 0xffffff);
  p.t = 0;
}
export function updatePuffs(rdt) {
  puffs.forEach((p) => {
    if (p.t < 1) {
      p.t += rdt * 2.2;
      p.m.scale.setScalar(1 + p.t * 3);
      p.m.material.opacity = 1 - p.t;
    } else p.m.material.opacity = 0;
  });
}

const tmpV = new THREE.Vector3();
/**
 * Racket glow and orbiting particles while a shot charges.
 * @param c character
 * @param type shot type being charged, or null to clear
 * @param ch charge 0..1
 * @param t running clock for blinking
 * @param isMe play the "fully charged" ding
 */
export function chargeFx(c, type, ch, t, isMe) {
  if (!type) {
    if (c.glow.material.opacity) {
      c.glow.material.opacity = 0;
      c.parts.forEach((q) => (q.material.opacity = 0));
      c.rMat.emissive.setHex(0);
    }
    c.full = false;
    return;
  }
  const col = SHOT[type].col;
  const full = ch >= 0.999;
  if (full && !c.full) {
    c.full = true;
    if (isMe) snd(1250, 0.09, 'triangle', 0.05);
    flash(c.tip.getWorldPosition(tmpV), col);
  }
  if (!full) c.full = false;
  const fl = full && Math.floor(t * 14) % 2;
  c.glow.material.color.setHex(fl ? 0xffffff : col);
  c.glow.material.opacity = 0.3 + ch * 0.7;
  c.glow.scale.setScalar(0.6 + ch * 1.5 + (full ? Math.sin(t * 22) * 0.15 : 0));
  c.parts.forEach((q, i) => {
    const a = t * (6 + ch * 6) + (i * Math.PI * 2) / 7;
    const r = 0.26 + ch * 0.28 + Math.sin(t * 9 + i) * 0.04;
    q.position.set(Math.cos(a) * r, Math.sin(a) * r, (((t * 1.6 + i / 7) % 1) - 0.5) * 0.35);
    q.material.color.setHex(fl ? col : 0xffffff);
    q.material.opacity = ch > 0.12 ? 0.4 + ch * 0.6 : 0;
    q.scale.setScalar(0.09 + ch * 0.11);
  });
  c.rMat.emissive.setHex(col);
  c.rMat.emissiveIntensity = 0.15 + ch * 0.85;
}
