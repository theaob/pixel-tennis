/**
 * The "Your player" screen's live preview: your own character alone on the court, facing a
 * camera that is fitted to the free part of the screen. Drag to turn, tap for a swing.
 * While STUDIO.on, main.js runs studioFrame() instead of the simulation and the match camera.
 */
import * as THREE from 'three';
import { camera } from './scene.js';
import { animChar } from './pose.js';
import { updateClouds } from './court.js';
import { crowdFrame } from './crowd.js';
import { ballM, bShadow, updateFx } from './effects.js';
import { animate } from './frame.js';
import { unfit } from './camera.js';
import { $ } from '../core/util.js';
import { me, opp } from '../game/players.js';

export const STUDIO = { on: false };

/** What the camera frames, in metres for an average player: height of the middle, height shown. */
const VIEWS = { body: [1.32, 3.05], head: [2.16, 1.62], feet: [0.92, 2.05] };
const FOV = 30;
const PITCH = 0.1;
/** Where you stand: just behind the net, so the far court and the stands are the backdrop. */
const SPOT = new THREE.Vector3(0, 0, 4);
const SWINGS = ['fh', 'bh', 'serve'];

let view = 'body';
let yaw = 0; // turned by dragging
let mid = 0; // camera's current framing, eased towards the view's
let span = 0;
let nSwing = 0;
let clock = 0;

export function openStudio() {
  STUDIO.on = true;
  animate(0); // clears the last rally's trail and markers (the demo has just been reset)
  unfit();
  yaw = 0.35;
  span = 0;
  view = 'body';
  opp.g.visible = ballM.visible = bShadow.visible = false;
}

/** Hand the scene back; startDemo() then sets the players up again. */
export function closeStudio() {
  STUDIO.on = false;
  ballM.visible = bShadow.visible = true;
}

/** Look at the 'body', 'head' or 'feet'. */
export const studioView = (v) => (view = v);

/** Turn the player by a drag of dx CSS pixels. */
export const studioTurn = (dx) => (yaw += dx * 0.012);

export function studioSwing() {
  if (me.swingT >= 0) return;
  me.anim = SWINGS[nSwing++ % SWINGS.length];
  me.swingT = 0;
}

export function studioFrame(dt) {
  clock += dt;
  me.pos.copy(SPOT);
  me.spd = 0;
  me.prep = 0;
  me.serve = '';
  // pose as the near player, then turn round to the camera
  me.g.rotation.y = 0;
  animChar(me, dt);
  me.g.rotation.y = Math.PI + yaw + Math.sin(clock * 0.8) * 0.12;
  updateClouds(dt);
  crowdFrame(dt);
  updateFx(dt);

  const [m, s] = VIEWS[view];
  const tall = me.g.scale.x / 1.3; // the framing follows your height
  const k = span ? 1 - Math.exp(-dt * 9) : 1;
  mid += (m * tall - mid) * k;
  span += (s * Math.max(1, tall) - span) * k;

  const W = innerWidth;
  const H = innerHeight;
  const r = $('mePreview').getBoundingClientRect();
  // as large as the free area allows, in height and (swings need room) in width
  const px = Math.min(r.height / span, r.width / (span * 0.72));
  const d = H / px / (2 * Math.tan((FOV * Math.PI) / 360));
  camera.fov = FOV;
  camera.aspect = W / H;
  camera.position.set(0, mid + Math.sin(PITCH) * d, SPOT.z + Math.cos(PITCH) * d);
  camera.lookAt(0, mid, SPOT.z);
  camera.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H);
}
