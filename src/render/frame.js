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
import { crowdFrame } from './crowd.js';
import {
  ballM,
  bShadow,
  trailFx,
  landMark,
  landRing,
  landMat,
  spotDisc,
  spotRim,
  spotMat,
  spotRimMat,
  starSpot,
  chargeRing,
  chargeMat,
  fillGauge,
  reticle,
  chargeFx,
  stepDust,
  dizzyFx,
  updateFx,
} from './effects.js';
import { FIT, fitCamera, unfit } from './camera.js';
import { G, ballIncoming } from '../game/state.js';
import { me, opp } from '../game/players.js';
import { umpFrame } from '../game/umpire.js';
import { RP } from '../game/replay.js';
import { uiFrame } from '../ui/hud.js';

const tmpV = new THREE.Vector3();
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
  trailFx(G.ball, G.phase === 'flight' || G.mode === 'replay', dt, camera.position);

  const live = G.mode === 'play' && ballIncoming();

  // landing marker, until the ball gets there
  landMark.visible = landRing.visible = !!(live && !G.bounces && G.plan && G.plan.land);
  if (landMark.visible) {
    const l = G.plan.land;
    landMark.position.set(l.x, 0.028, l.z);
    landRing.position.copy(landMark.position);
    landRing.scale.setScalar(1 + clamp((l.z - b.z) / 20, 0, 1) * 3);
    landMat.color.setHex(G.plan.out ? 0xff4f8b : 0xffffff);
  }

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
      spotRim.rotation.z = blink * 1.5;
    }
  }

  // charge gauge under the player
  if (G.armed && live) {
    const ch = chargeOf(G.armed);
    chargeRing.visible = true;
    chargeRing.position.set(me.pos.x, 0.03, me.pos.z);
    fillGauge(ch);
    chargeMat.color.setHex(ch >= 1 && Math.floor(blink * 12) % 2 ? 0xffffff : SHOT[G.armed.type].col);
  } else chargeRing.visible = false;

  // racket charge effects
  const pLive = ballIncoming();
  chargeFx(
    me,
    G.focus ? 'super' : G.armed && pLive ? G.armed.type : null,
    G.focus ? 1 : G.armed ? chargeOf(G.armed) : 0,
    blink,
    dt,
    !G.demo,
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
    chargeFx(opp, at, ach, blink, dt, false);
  }
  stepDust(me, dt);
  stepDust(opp, dt);
  dizzyFx([me, opp], blink);
  updateFx(dt);
  umpFrame(rdt);

  // super aim reticle
  reticle.visible = G.focus;
  if (G.focus) {
    reticle.position.set(G.aim.x, 0.035, G.aim.z);
    reticle.scale.setScalar(1 + Math.sin(blink * 12) * 0.1);
    reticle.rotation.z = -blink * 2;
  }
  updateClouds(rdt);
  crowdFrame(rdt);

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
  } else {
    // match, result and the start screen demo all use the fitted broadcast view
    const demo = G.mode === 'demo';
    if (!FIT.on || FIT.demo !== demo) fitCamera(demo);
    camera.position.copy(FIT.pos);
    camera.lookAt(FIT.look.x + rnd(-sh, sh), FIT.look.y + rnd(-sh, sh), FIT.look.z);
  }
}
