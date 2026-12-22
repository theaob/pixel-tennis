/**
 * Canvas sizing and camera placement.
 *
 * - Start screen demo: the same fitted view as a match, framed between the logo and
 *   the buttons, so the background looks like real gameplay.
 * - Match: fitCamera() tilts 36° in portrait / 30° in landscape and searches for
 *   the distance that fits the whole court (doubles alleys included) between the
 *   score bar and the shot pad, then shifts the view so it is centred in that gap.
 * - Replay: render/frame.js flies to the eagle-eye shot.
 */
import * as THREE from 'three';
import { renderer, camera } from './scene.js';
import { $, clamp } from '../core/util.js';
import { S } from '../core/save.js';
import { pixelGrid } from './pixels.js';

const V3 = THREE.Vector3;

/** Starting camera before the first fit; fov depends on aspect. */
export const CAM = { y: 10, z: 21, fov: 60 };

/** The fitted camera. on = false forces a refit next frame; demo = fitted for the start screen. */
export const FIT = { on: false, demo: false, pos: new V3(), look: new V3() };

/** Points that must stay in view: doubles corners, top of the far player, near baseline. */
const FIT_PTS = [];
for (const sx of [-1, 1]) {
  for (const sz of [-1, 1]) FIT_PTS.push(new V3(sx * 5.9, 0, sz * 12.9));
  FIT_PTS.push(new V3(sx * 1.4, 3, -13.4), new V3(sx * 1.4, 0, 13.9));
}

/** Pitch angles in degrees. */
export const PITCH_PORTRAIT = 36;
export const PITCH_LANDSCAPE = 30;

/** Low-res render target, scaled up by a whole number of device pixels for chunky pixels. */
export function resize() {
  const w = innerWidth;
  const h = innerHeight;
  const asp = w / h;
  const g = pixelGrid(w, h, devicePixelRatio);
  renderer.setSize(g.rw, g.rh, false);
  // may overhang the viewport by less than one render pixel; that keeps every pixel whole
  renderer.domElement.style.width = `${g.cssW}px`;
  renderer.domElement.style.height = `${g.cssH}px`;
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

/** Measure an element's rect even while it (or the screen holding it) is hidden. */
function rectOf(id) {
  const shown = [];
  for (let el = $(id); el; el = el.parentElement) {
    if (el.hidden) {
      el.hidden = false;
      shown.push(el);
    }
  }
  const r = $(id).getBoundingClientRect();
  for (const el of shown) el.hidden = true;
  return r;
}

/** Screen area the court must fit in: the start screen's gap, or between score bar and pad. */
function fitRect(demo, W, H, port) {
  if (demo) {
    const t = rectOf('brand').bottom + 6;
    // landscape: title over the court on the left, match card on the right
    if (!port) return { l: 10, r: rectOf('menuFoot').left - 10, t, b: Math.max(t + 120, H - 10) };
    const b = Math.max(t + 160, rectOf('menuFoot').top - 4);
    return { l: 10, r: W - 10, t, b };
  }
  const tb = rectOf('hud').bottom;
  const pr = rectOf('shots');
  // leave room for coaching tips while learning (the tutorial card is inside #hud)
  const top = tb + (S.hits < 80 && !$('hud').classList.contains('tut') ? 46 : 8);
  return port
    ? { l: 10, r: W - 10, t: top, b: Math.max(top + 200, pr.top + pr.height * 0.2) }
    : { l: 14, r: Math.max(W * 0.5, pr.left - 8), t: top, b: H - 10 };
}

/** Fit the whole court in the free part of the screen (see fitRect). */
export function fitCamera(demo = false) {
  const W = innerWidth;
  const H = innerHeight;
  const asp = W / H;
  const port = asp < 1;
  const rect = fitRect(demo, W, H, port);

  camera.clearViewOffset();
  camera.aspect = asp;
  // a wider lens on the landscape start screen keeps the camera close enough to stay out of the fog
  camera.fov = port ? 40 : demo ? 50 : 34;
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
  FIT.demo = demo;
}

/** Drop the fitted view (eagle eye or menu take over the camera). */
export function unfit() {
  FIT.on = false;
  camera.clearViewOffset();
}
