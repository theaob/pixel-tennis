/**
 * Canvas sizing and camera placement.
 *
 * - Menu/demo: a slow orbit (CAM).
 * - Match: fitCamera() tilts 36° in portrait / 30° in landscape and searches for
 *   the distance that fits the whole court (doubles alleys included) between the
 *   score bar and the shot pad, then shifts the view so it is centred in that gap.
 * - Replay: render/frame.js flies to the eagle-eye shot.
 */
import * as THREE from 'three';
import { renderer, camera } from './scene.js';
import { $, clamp } from '../core/util.js';
import { S } from '../core/save.js';

const V3 = THREE.Vector3;

/** Orbit camera for the menu demo; y/z/fov depend on aspect. */
export const CAM = { y: 10, z: 21, fov: 60 };

/** The fitted match camera. on = false forces a refit next frame. */
export const FIT = { on: false, pos: new V3(), look: new V3() };

/** Points that must stay in view: doubles corners, top of the far player, near baseline. */
const FIT_PTS = [];
for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) FIT_PTS.push(new V3(sx * 5.9, 0, sz * 12.9));
  FIT_PTS.push(new V3(sx * 1.4, 3, -13.4), new V3(sx * 1.4, 0, 13.9));
}

/** Pitch angles in degrees. */
export const PITCH_PORTRAIT = 36;
export const PITCH_LANDSCAPE = 30;

/** Low-res render target: about 330 px tall, scaled up for chunky pixels. */
export function resize() {
  const w = innerWidth;
  const h = innerHeight;
  const asp = w / h;
  const scale = Math.max(2, Math.round(h / 330));
  renderer.setSize(Math.max(1, Math.floor(w / scale)), Math.max(1, Math.floor(h / scale)), false);
  camera.aspect = asp;
  const vf = (2 * Math.atan(Math.tan((28 * Math.PI) / 180) / asp) * 180) / Math.PI;
  CAM.fov = clamp(vf, 52, 84);
  if (asp < 0.8) {
    CAM.y = 9.8;
    CAM.z = 19.5;
  } else {
    CAM.y = 9;
    CAM.z = 20.5;
  }
  FIT.on = false;
  camera.clearViewOffset();
  camera.fov = CAM.fov;
  camera.updateProjectionMatrix();
}

/** Measure an element's rect even while it is hidden. */
function rectOf(id) {
  const el = $(id);
  const was = el.hidden;
  el.hidden = false;
  const r = el.getBoundingClientRect();
  el.hidden = was;
  return r;
}

/** Fit the whole court between the score bar and the shot pad. */
export function fitCamera() {
  const W = innerWidth;
  const H = innerHeight;
  const asp = W / H;
  const port = asp < 1;
  const tb = rectOf('hud').bottom;
  const pr = rectOf('pad');
  const top = tb + (S.hits < 80 ? 46 : 8); // leave room for coaching tips while learning
  const rect = port
    ? { l: 10, r: W - 10, t: top, b: Math.max(top + 200, pr.top + pr.height * 0.38) }
    : { l: 14, r: Math.max(W * 0.5, pr.left - 8), t: top, b: H - 10 };

  camera.clearViewOffset();
  camera.aspect = asp;
  camera.fov = port ? 40 : 34;
  camera.updateProjectionMatrix();
  const pitch = ((port ? PITCH_PORTRAIT : PITCH_LANDSCAPE) * Math.PI) / 180;
  const look = new V3(0, 0.6, 0.5);
  const v = new V3();
  const place = (d) => {
    camera.position.set(0, look.y + d * Math.sin(pitch), look.z + d * Math.cos(pitch));
    camera.lookAt(look);
    camera.updateMatrixWorld();
  };
  /** Screen-space bounding box of FIT_PTS. */
  const bb = () => {
    let a = 1e9;
    let b = -1e9;
    let c = 1e9;
    let e = -1e9;
    for (const p of FIT_PTS) {
      v.copy(p).project(camera);
      const x = ((v.x + 1) / 2) * W;
      const y = ((1 - v.y) / 2) * H;
      a = Math.min(a, x);
      b = Math.max(b, x);
      c = Math.min(c, y);
      e = Math.max(e, y);
    }
    return { a, b, c, e };
  };
  // binary search the closest distance at which everything fits
  let lo = 5;
  let hi = 200;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    place(m);
    const q = bb();
    if (q.b - q.a <= rect.r - rect.l && q.e - q.c <= rect.b - rect.t) hi = m;
    else lo = m;
  }
  place(hi);
  const q = bb();
  const dx = (rect.l + rect.r) / 2 - (q.a + q.b) / 2;
  const dy = (rect.t + rect.b) / 2 - (q.c + q.e) / 2;
  camera.setViewOffset(W, H, -dx, -dy, W, H);
  camera.updateProjectionMatrix();
  FIT.pos.copy(camera.position);
  FIT.look.copy(look);
  FIT.on = true;
}

/** Drop the fitted view (eagle eye or menu take over the camera). */
export function unfit() {
  FIT.on = false;
  camera.clearViewOffset();
}
