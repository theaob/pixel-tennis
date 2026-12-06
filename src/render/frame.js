/**
 * Per-frame visuals driven by game state: characters, ball and trail, court
 * decals, charge effects, umpire and the camera. Runs every animation frame
 * (rdt = real seconds), separate from the fixed-step simulation.
 */
import * as THREE from 'three';
import { SHOT } from '../config/data.js';
import { clamp, rnd, ease } from '../core/util.js';
import { camera } from './scene.js';
import { animChar } from './characters.js';
import { updateClouds } from './court.js';
import {
  ballM,
  bShadow,
  trail,
  trailMat,
  trailPos,
  landMark,
  landMat,
  spotDisc,
  spotRim,
  spotMat,
  spotRimMat,
  starSpot,
  chargeRing,
  chargeMat,
  reticle,
  chargeFx,
  updateFlash,
  updatePuffs,
} from './effects.js';
import { CAM, FIT, fitCamera, unfit } from './camera.js';
import { G, ballIncoming } from '../game/state.js';
import { me, opp } from '../game/players.js';
import { umpFrame } from '../game/umpire.js';
import { RP } from '../game/replay.js';
import { uiFrame } from '../ui/hud.js';

const tmpV = new THREE.Vector3();
let camA = 0; // menu orbit angle
let blink = 0; // running clock for pulses and blinking

/** Charge 0..1 of an armed shot (full after 0.8 s). */
const chargeOf = (armed) => clamp((G.t - armed.t0) / 0.8, 0, 1);

export function animate(rdt) {
  const dt = rdt * G.ts;
  blink += rdt;
  animChar(me, dt);
  animChar(opp, dt);

  // ball, shadow, trail
  const b = G.ball.p;
  ballM.position.copy(b);
  bShadow.position.set(b.x, 0.012, b.z);
  bShadow.scale.setScalar(clamp(1 - b.y * 0.12, 0.45, 1));
  if (G.phase === 'flight' || G.mode === 'replay') {
    trailPos.unshift(b.clone());
    if (trailPos.length > 9) trailPos.length = 9;
  } else if (trailPos.length) trailPos.pop();
  const k = G.ball.kind;
  const tc = k === 'super' ? 0xff4f8b : k === 'hot' ? 0xffd23f : 0xffffff;
  const to = k ? 0.8 : 0.3;
  trail.forEach((t, i) => {
    const p = trailPos[i + 1];
    if (p) {
      t.position.copy(p);
      trailMat[i].opacity = to * (1 - i / 8);
      trailMat[i].color.setHex(tc);
    } else trailMat[i].opacity = 0;
  });

  const live = G.mode === 'play' && ballIncoming();

  // landing marker
  if (live && G.plan && G.plan.land) {
    landMark.visible = true;
    landMark.position.set(G.plan.land.x, 0.028, G.plan.land.z);
    landMat.color.setHex(G.plan.out ? 0xff4f8b : 0xffffff);
  } else landMark.visible = false;

  // hot spot / star spot
  const sp = live && G.spot;
  spotDisc.visible = spotRim.visible = !!(sp && sp.type !== 'smash');
  starSpot.visible = !!(sp && sp.type === 'smash');
  if (sp) {
    const pulse = 1 + Math.sin(blink * 10) * 0.08;
    if (sp.type === 'smash') {
      starSpot.position.set(sp.x, 0.024, sp.z);
      starSpot.scale.setScalar(pulse);
      starSpot.rotation.z = blink;
    } else {
      const col = SHOT[sp.type].col;
      spotMat.color.setHex(col);
      spotRimMat.color.setHex(col);
      spotDisc.position.set(sp.x, 0.02, sp.z);
      spotRim.position.set(sp.x, 0.022, sp.z);
      spotRim.scale.setScalar(pulse);
    }
  }

  // charge ring under the player
  if (G.armed && live) {
    const ch = chargeOf(G.armed);
    chargeRing.visible = true;
    chargeRing.position.set(me.pos.x, 0.03, me.pos.z);
    chargeRing.scale.setScalar(0.8 + ch * 0.9);
    chargeMat.color.setHex(ch >= 1 && Math.floor(blink * 12) % 2 ? 0xffffff : SHOT[G.armed.type].col);
  } else chargeRing.visible = false;

  // racket charge effects
  const pLive = ballIncoming();
  chargeFx(
    me,
    G.focus ? 'super' : G.armed && pLive ? G.armed.type : null,
    G.focus ? 1 : G.armed ? chargeOf(G.armed) : 0,
    blink,
    true,
  );
  {
    // the AI visibly winds up before its planned contact
    const op = G.oppPlan;
    const it = G.aiIntent;
    let at = null;
    let ach = 0;
    if (op && it && G.phase === 'flight' && !op.out) {
      const ht = op.useSmash ? op.smash.t : op.t;
      const st = ht - Math.max(0.25, it.charge * 0.8);
      if (G.t >= st) {
        at = it.type;
        ach = clamp((G.t - st) / 0.8, 0, it.charge);
      }
    }
    chargeFx(opp, at, ach, blink, false);
  }
  updateFlash(rdt);
  umpFrame(rdt);

  // super aim reticle
  reticle.visible = G.focus;
  if (G.focus) {
    reticle.position.set(G.aim.x, 0.035, G.aim.z);
    reticle.scale.setScalar(1 + Math.sin(blink * 12) * 0.1);
  }
  updatePuffs(rdt);
  updateClouds(rdt);

  cameraFrame(rdt);
  uiFrame();
}

function cameraFrame(rdt) {
  G.shake = Math.max(0, G.shake - rdt);
  const sh = G.shake * 0.4;
  if (G.mode === 'replay') {
    if (FIT.on) unfit();
    camera.fov = 38;
    camera.updateProjectionMatrix();
    const k = ease(clamp(RP.t / 0.7, 0, 1));
    camera.position.lerpVectors(RP.from, RP.cam, k);
    camera.lookAt(tmpV.lerpVectors(RP.lookFrom, RP.look, k));
  } else if (G.mode === 'play' || G.mode === 'result') {
    if (!FIT.on) fitCamera();
    camera.position.copy(FIT.pos);
    camera.lookAt(FIT.look.x + rnd(-sh, sh), FIT.look.y + rnd(-sh, sh), FIT.look.z);
  } else {
    // menu demo: slow orbit
    if (FIT.on) {
      unfit();
      camera.fov = CAM.fov;
      camera.updateProjectionMatrix();
    }
    camA += rdt * 0.06;
    const r = CAM.z * 0.92;
    camera.position.set(Math.sin(camA) * r * 0.5, CAM.y * 0.8, Math.cos(camA) * r * 0.5 + r * 0.55);
    camera.lookAt(0, 0.5, 0);
  }
}
