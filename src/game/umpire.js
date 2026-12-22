/**
 * Chair umpire beside the net: the chair, the umpire figure who follows the ball
 * and raises an arm on calls, and the speech bubble pinned above their head.
 */
import * as THREE from 'three';
import { scene, camera, box, cyl } from '../render/scene.js';
import { makeChar } from '../render/characters.js';
import { sit } from '../render/pose.js';
import { $, clamp, lerp } from '../core/util.js';
import { speak } from '../core/audio.js';
import { G } from './state.js';

const UMP = { x: -7.2, z: 0 };

const chair = new THREE.Group();
chair.position.set(UMP.x, 0, UMP.z);
scene.add(chair);
for (const sx of [-1, 1])
  for (const sz of [-1, 1]) {
    const l = cyl(0.045, 0.045, 1.9, 0xffffff, 0.03, 5);
    l.position.set(sx * 0.32, 0.95, sz * 0.32);
    chair.add(l);
  }
{
  const seat = box(0.82, 0.12, 0.82, 0x2b4f8f, 0.04);
  seat.position.y = 1.92;
  chair.add(seat);
  const back = box(0.1, 0.75, 0.82, 0x2b4f8f, 0.04);
  back.position.set(-0.38, 2.35, 0);
  chair.add(back);
  for (let i = 0; i < 4; i++) {
    const r = box(0.06, 0.05, 0.56, 0xffffff, 0.025);
    r.position.set(-0.42, 0.38 + i * 0.4, 0);
    chair.add(r);
  }
  const sign = box(0.04, 0.5, 0.8, 0xff4f8b, 0.03);
  sign.position.set(0.43, 1.45, 0);
  chair.add(sign);
}

export const ump = makeChar({
  skin: 0xe0a878,
  hair: 0x6b6b6b,
  shirt: 0x1f2d5a,
  racket: 0x1f2d5a,
  shorts: 0x1f2d5a,
  band: 0x1f2d5a,
  cap: 0xffffff,
  trim: 0xffffff,
  kit: 'polo',
});
ump.rk.visible = false;
ump.shadow.visible = false;
ump.g.rotation.y = -Math.PI / 2;
ump.g.position.set(UMP.x + 0.05, 0.92, UMP.z);
sit(ump);

let umpUntil = 0;

/** Show a speech bubble for ms milliseconds, optionally spoken aloud. */
export function umpSay(t, ms = 1900, voice = true) {
  $('umpTxt').textContent = t;
  $('ump').hidden = false;
  umpUntil = performance.now() + ms;
  if (voice) speak(t);
}

/** A line call ("OUT!", "NET!"): bubble, voice and a raised arm. */
export function umpCall(t) {
  umpSay(t, 1300);
  ump.callT = 0;
}

/** Raise the umpire's arm (eagle eye verdict). */
export function umpRaiseArm() {
  ump.callT = 0;
}

const tmpV = new THREE.Vector3();
/** Per-frame: head follows the ball, arm animation, bubble follows the head on screen. */
export function umpFrame(rdt) {
  const b = G.ball.p;
  const dx = b.x - UMP.x;
  const dz = b.z - UMP.z;
  ump.headG.rotation.y = lerp(ump.headG.rotation.y, clamp(Math.atan2(-dz, dx), -1.3, 1.3), 1 - Math.exp(-rdt * 8));
  ump.callT += rdt;
  const up = ump.callT < 1.1;
  ump.sweep.rotation.y = lerp(ump.sweep.rotation.y, up ? Math.PI / 2 : 0.25, 0.2);
  ump.raise.rotation.z = lerp(ump.raise.rotation.z, up ? 2.7 : 0.35, 0.2);

  const el = $('ump');
  if (el.hidden) return;
  if (performance.now() > umpUntil || G.mode !== 'play') {
    el.hidden = true;
    return;
  }
  ump.headG.getWorldPosition(tmpV);
  tmpV.y += 0.7;
  tmpV.project(camera);
  const x = ((tmpV.x + 1) / 2) * innerWidth;
  const y = ((1 - tmpV.y) / 2) * innerHeight;
  el.style.left = clamp(x - 20, 8, innerWidth - el.offsetWidth - 8) + 'px';
  el.style.top = clamp(y, 96, innerHeight - 120) + 'px';
}
