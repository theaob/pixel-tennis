/**
 * The ball, its trail, and everything drawn on or above the court around it:
 * hits, bounces, charging, court markers, supers and celebrations. Built from
 * pixel animations (flipbook.js) and flying pixels (bits.js); the markers are
 * single reusable meshes toggled per frame by render/frame.js.
 */
import * as THREE from 'three';
import { scene, sph, basic, flat } from './scene.js';
import { R } from '../config/court.js';
import { SHOT } from '../config/data.js';
import { rnd } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { court } from './court.js';
import { bit, updateBits } from './bits.js';
import { playBurst, playRing, playDust, starSprite, updateFlipbooks } from './flipbook.js';

const INK = 0x1b1530;
const PINK = 0xff4f8b;
const GOLD = 0xffd23f;
const WHITE = 0xffffff;

/** n bits flying out of p in all directions, biased by (dx, dy, dz). */
function spray(p, n, speed, cols, o, dx = 0, dy = 0, dz = 0) {
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2);
    const v = speed * rnd(0.5, 1);
    const up = rnd(-0.4, 1) * speed;
    bit(p.x, p.y, p.z, Math.cos(a) * v + dx, up + dy, Math.sin(a) * v + dz, cols[i % cols.length], o);
  }
}

/**
 * Racket meets ball.
 * @param p contact point
 * @param col shot colour
 * @param power 0..1 (charge); supers, hot shots and smashes pass more than 1
 * @param dir +1 when hit towards the near court, -1 towards the far court
 */
export function hitFx(p, col, power, dir) {
  playBurst(p.x, p.y, p.z, 1.3 + power * 1.1, col, 0.2 + power * 0.06);
  spray(p, Math.round(4 + power * 10), 2.5 + power * 2, [col, WHITE], { size: 0.1 + power * 0.03 }, 0, 1, dir * 3);
  if (power > 1) playRing(p.x, 0, p.z, 3 + power, col, 0.4);
}

/** The ball lands: a ring, plus dust in the court's colour. kind: 'in', 'line' or 'out'. */
export function bounceFx(x, z, kind, big) {
  const col = kind === 'out' ? PINK : kind === 'line' ? 0xe4ff3a : WHITE;
  playRing(x, 0, z, big ? 3.2 : kind === 'in' ? 1.3 : 1.7, col, 0.32);
  const clay = court.name === 'Clay';
  if (clay || big) playDust(x, 0.3, z, clay ? 1.3 : 1.6, court.dust, 0.4);
  spray(
    { x, y: 0.08, z },
    big ? 14 : clay ? 8 : 5,
    1.6,
    [court.dust, kind === 'in' ? court.dust : col],
    { size: 0.1 },
    0,
    1.6,
  );
  if (clay) clayMark(x, z);
}

/** The ball hits the net. */
export function netFx(p) {
  playBurst(p.x, p.y, p.z, 1, WHITE, 0.2);
  spray(p, 8, 1.6, [WHITE, 0xc8c4d8], { size: 0.1 }, 0, 0.5, Math.sign(p.z) * 1.5);
}

/** The racket is fully charged. */
const fullFx = (p, col) => playBurst(p.x, p.y, p.z, 1.3, col, 0.2);

/** Dust kicked up by a running player's shoes. */
export function stepDust(c, dt) {
  if (c.spd < 4.5) return;
  c.stride = (c.stride || 0) + c.spd * dt;
  if (c.stride < 1.3) return;
  c.stride = 0;
  for (let i = 0; i < 2; i++)
    bit(
      c.pos.x + rnd(-0.2, 0.2),
      0.06,
      c.pos.z + rnd(-0.1, 0.2),
      rnd(-0.6, 0.6),
      rnd(0.6, 1.4),
      rnd(-0.6, 0.6),
      court.dust,
      {
        size: 0.11,
        d: 0.35,
        g: 5,
      },
    );
}

/* clay keeps the marks of the last few bounces */
const marks = [];
for (let i = 0; i < 12; i++) {
  const m = flat(new THREE.CircleGeometry(0.15, 8), basic(INK, 0.22), 0.014);
  m.scale.y = 1.6;
  m.visible = false;
  marks.push(m);
}
let markI = 0;
function clayMark(x, z) {
  const m = marks[markI++ % marks.length];
  m.position.set(x, 0.014, z);
  m.visible = true;
}

/* stars circling the head of a player knocked over by a super */
const dizzy = [0, 1, 2].map(() => starSprite(GOLD));
export function dizzyFx(chars, t) {
  const c = chars.find((q) => q.knock > 0);
  dizzy.forEach((s, i) => {
    s.visible = !!c;
    if (!c) return;
    const a = t * 7 + (i * Math.PI * 2) / 3;
    s.position.set(c.pos.x + Math.cos(a) * 0.65, 2.25 + Math.sin(a * 2) * 0.08, c.pos.z + Math.sin(a) * 0.4);
    s.scale.setScalar(0.5);
  });
}

/** Advance every running effect. */
export function updateFx(dt) {
  updateFlipbooks(dt);
  updateBits(dt);
  if (court.name !== 'Clay') marks.forEach((m) => (m.visible = false));
}

/* ball, its shadow and the motion trail */
export const ballM = sph(R, 0xe4ff3a, 0.04, 10, 8);
ballM.scale.setScalar(1.5);
scene.add(ballM);
export const bShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), basic(0x000000, 0.35));
bShadow.rotation.x = -Math.PI / 2;
scene.add(bShadow);

/** Recent ball positions, newest first: { x, y, z, t } with t = age in seconds. */
export const trailPos = [];
const TRAIL_MAX = 40;

/** A flat strip along the trail that always faces the camera and tapers to a point. */
function ribbon() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_MAX * 6), 3));
  const idx = [];
  for (let i = 0; i < TRAIL_MAX - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, basic(WHITE, 0.85));
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
const trailOuter = ribbon();
const trailCore = ribbon();
const along = new THREE.Vector3();
const side = new THREE.Vector3();
const view = new THREE.Vector3();

function shapeRibbon(m, width, life, cam) {
  const a = m.geometry.attributes.position;
  const n = trailPos.length;
  for (let i = 0; i < n; i++) {
    const p = trailPos[i];
    const q = trailPos[Math.min(i + 1, n - 1)];
    const o = trailPos[Math.max(i - 1, 0)];
    along.set(o.x - q.x, o.y - q.y, o.z - q.z);
    view.set(cam.x - p.x, cam.y - p.y, cam.z - p.z);
    side
      .crossVectors(along, view)
      .normalize()
      .multiplyScalar(width * Math.max(0, 1 - p.t / life));
    a.setXYZ(i * 2, p.x + side.x, p.y + side.y, p.z + side.z);
    a.setXYZ(i * 2 + 1, p.x - side.x, p.y - side.y, p.z - side.z);
  }
  a.needsUpdate = true;
  m.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
}

let ember = 0;
/**
 * The streak behind the ball, in the colour of the shot. Hot shots leave sparks,
 * supers a wide comet tail.
 * @param b G.ball
 * @param flying add to the trail (false lets it run out)
 */
export function trailFx(b, flying, dt, cam) {
  const sup = b.kind === 'super';
  const hot = b.kind === 'hot';
  const life = sup ? 0.32 : hot ? 0.26 : 0.17;
  for (const p of trailPos) p.t += dt;
  while (trailPos.length && trailPos[trailPos.length - 1].t > life) trailPos.pop();
  if (flying && dt) {
    trailPos.unshift({ x: b.p.x, y: b.p.y, z: b.p.z, t: 0 });
    if (trailPos.length > TRAIL_MAX) trailPos.length = TRAIL_MAX;
  }
  const col = hot ? GOLD : b.col;
  trailOuter.material.color.setHex(col);
  trailOuter.material.opacity = b.kind ? 0.95 : 0.75;
  trailCore.material.color.setHex(sup ? GOLD : WHITE);
  shapeRibbon(trailOuter, sup ? 0.42 : hot ? 0.28 : 0.17, life, cam);
  shapeRibbon(trailCore, sup ? 0.2 : hot ? 0.12 : 0.06, life * 0.7, cam);

  if (!(sup || hot) || !flying) return;
  ember += dt;
  const gap = sup ? 0.012 : 0.03;
  for (; ember > gap; ember -= gap)
    bit(
      b.p.x,
      b.p.y,
      b.p.z,
      rnd(-1, 1),
      rnd(-0.6, 1.2),
      rnd(-1, 1),
      Math.random() < 0.4 ? WHITE : Math.random() < 0.5 ? GOLD : col,
      {
        size: sup ? 0.17 : 0.11,
        d: rnd(0.25, 0.55),
        g: 2,
      },
    );
}

/** Ring made of dashes: every third piece is left out, so it can be seen turning. */
function dashed(inner, outer, seg) {
  const geo = new THREE.RingGeometry(inner, outer, seg);
  const all = Array.from(geo.index.array);
  geo.setIndex(all.filter((_, i) => Math.floor(i / 6) % 3 < 2));
  return geo;
}

/* landing marker: diamond where the incoming ball will bounce (pink if out) */
export const landMat = basic(0xffffff, 0.9);
const DIAMOND = [4, 1];
export const landMark = flat(new THREE.RingGeometry(0.22, 0.34, ...DIAMOND), landMat, 0.028);
/** Closes in on the marker as the ball comes down. */
export const landRing = flat(new THREE.RingGeometry(0.4, 0.47, ...DIAMOND), landMat, 0.028);

/* hot spot (coloured disc) and star spot (smash) */
export const spotMat = basic(0xffffff, 0.45);
export const spotRimMat = basic(0xffffff, 0.95);
export const spotDisc = flat(new THREE.CircleGeometry(1.25, 20), spotMat, 0.02);
export const spotRim = flat(dashed(1.15, 1.38, 24), spotRimMat, 0.022);
const starShape = (grow) => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 ? 0.55 : 1.35) + grow;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return new THREE.ShapeGeometry(s);
};
export const starSpot = flat(starShape(0), basic(GOLD, 0.95), 0.026);
{
  const edge = new THREE.Mesh(starShape(0.14), basic(INK, 0.9));
  edge.position.z = -0.004;
  edge.renderOrder = -1;
  starSpot.add(edge);
}

/* charge gauge under the player: a ring that fills up, over a dark track */
const GAUGE = 24;
export const chargeMat = basic(WHITE, 1);
export const chargeRing = flat(new THREE.RingGeometry(0.98, 1.2, GAUGE, 1, Math.PI / 2), chargeMat, 0.03);
{
  const track = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.25, GAUGE), basic(INK, 0.45));
  track.position.z = -0.003;
  track.renderOrder = -1;
  chargeRing.add(track);
}
/** Show charge ch 0..1 on the gauge. */
export const fillGauge = (ch) => chargeRing.geometry.setDrawRange(0, Math.ceil(ch * GAUGE) * 6);

/* super shot aim reticle */
const retMat = basic(PINK, 1);
export const reticle = flat(dashed(0.85, 1.1, 12), retMat, 0.035);
{
  reticle.add(new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 16), retMat));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.17, 4), basic(WHITE, 1));
  reticle.add(dot);
}

/* eagle eye ball mark */
export const markMat = basic(0xffffff, 0);
export const mark = flat(new THREE.CircleGeometry(0.13, 14), markMat, 0.032);
mark.scale.set(1, 1.7, 1);
mark.visible = false;

const tmpV = new THREE.Vector3();
let riser = null; // the player's charging sound, cut off by the hit
let sparkT = 0;
/**
 * Racket glow and orbiting particles while a shot charges.
 * @param c character
 * @param type shot type being charged, or null to clear
 * @param ch charge 0..1
 * @param t running clock for blinking
 * @param dt frame time, for the sparks
 * @param loud play the charging sounds (the player's own shots)
 */
export function chargeFx(c, type, ch, t, dt, loud) {
  if (!type) {
    if (c.glow.material.opacity) {
      c.glow.material.opacity = 0;
      c.parts.forEach((q) => (q.material.opacity = 0));
      c.rMat.emissive.setHex(0);
    }
    c.full = c.charging = false;
    if (loud && riser) riser = void riser.stop();
    return;
  }
  const col = SHOT[type].col;
  const full = ch >= 0.999;
  if (!c.charging) {
    c.charging = true;
    if (loud && type !== 'super') riser = sfx('charge');
  }
  if (full && !c.full) {
    c.full = true;
    if (loud) sfx('full');
    fullFx(c.tip.getWorldPosition(tmpV), col);
  }
  if (!full) c.full = false;
  // pixels rise around the player, faster as the charge builds
  sparkT += dt * (4 + ch * 26);
  for (; sparkT > 1; sparkT--) {
    const a = rnd(0, Math.PI * 2);
    bit(
      c.pos.x + Math.cos(a) * 1.05,
      0.1,
      c.pos.z + Math.sin(a) * 1.05,
      0,
      rnd(1.5, 2.5) + ch * 2,
      0,
      Math.random() < 0.3 ? WHITE : col,
      {
        size: 0.09,
        d: 0.45,
        g: 0,
        drag: 0,
      },
    );
  }
  const fl = full && Math.floor(t * 14) % 2;
  c.glow.material.color.setHex(fl ? 0xffffff : col);
  c.glow.material.opacity = 0.35 + ch * 0.4;
  c.glow.scale.setScalar(0.6 + ch * 0.7 + (full ? Math.sin(t * 22) * 0.1 : 0));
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
