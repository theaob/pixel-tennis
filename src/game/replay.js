/**
 * Eagle Eye: when a ball lands within a few cm of a line, the camera flies to
 * the bounce, the last stretch of the ball's path replays in slow motion, and
 * the mark plus IN/OUT verdict (with the margin in cm) are shown.
 */
import * as THREE from 'three';
import { DT } from '../config/court.js';
import { $, show, hide, lerp } from '../core/util.js';
import { sfx, speak } from '../core/audio.js';
import { camera } from '../render/scene.js';
import { FIT } from '../render/camera.js';
import { ballM, mark, markMat, trailPos } from '../render/effects.js';
import { banner } from '../ui/feedback.js';
import { G } from './state.js';
import { umpSay, umpRaiseArm } from './umpire.js';

const V3 = THREE.Vector3;

/** Active replay, or null. Read by render/frame.js for the camera. */
export let RP = null;

/** Begin the replay of G.close (set by match.onBounce). */
export function startReplay() {
  const c = G.close;
  G.mode = 'replay';
  trailPos.length = 0; // the ball jumps back: no streak across the court
  const s = c.p.z >= 0 ? 1 : -1;
  RP = {
    t: 0,
    c,
    i0: Math.max(0, c.idx - 70), // path samples to replay before the bounce
    i1: Math.min(G.path.length - 1, c.idx + 22), // and after
    shown: false,
    msg: G.pend.msg,
    call: G.pend.call,
    react: G.pend.react,
    from: camera.position.clone(),
    lookFrom: FIT.look.clone(),
    look: new V3(c.p.x, 0.15, c.p.z),
    cam: new V3(c.p.x - (c.p.x >= 0 ? 1 : -1) * 3.4, 4.6, c.p.z - s * 1.6),
  };
  $('eagleV').textContent = '';
  $('eagleD').textContent = '';
  show('eagle');
  mark.visible = false;
  sfx('eagle');
}

export function cancelReplay() {
  RP = null;
}

/** Advance the replay by real time rdt. Hands back to play when done. */
export function replayUpdate(rdt) {
  const r = RP;
  const c = r.c;
  r.t += rdt;
  const t1 = 0.75; // camera fly-in
  const SLOW = DT / 0.22; // seconds per path sample (slow motion)
  const pre = (c.idx - r.i0) * SLOW;
  const hold = 0.7; // pause on the bounce
  const post = (r.i1 - c.idx) * SLOW;
  const play = pre + hold + post;
  const e = r.t - t1;
  const fi =
    e <= pre ? r.i0 + Math.max(0, e) / SLOW : e <= pre + hold ? c.idx : Math.min(r.i1, c.idx + (e - pre - hold) / SLOW);
  const i = Math.min(Math.floor(fi), r.i1);
  const f = fi - i;
  const a = G.path[i];
  const q = G.path[Math.min(i + 1, r.i1)];
  G.ball.p.set(lerp(a[0], q[0], f), lerp(a[1], q[1], f), lerp(a[2], q[2], f));
  ballM.visible = !(e > pre + 0.2 && e < pre + hold);

  if (!r.shown && fi >= c.idx) {
    r.shown = true;
    const inn = c.margin >= 0;
    const cm = Math.max(1, Math.round(Math.abs(c.margin) * 100));
    mark.visible = true;
    mark.position.set(c.p.x, 0.032, c.p.z);
    markMat.color.setHex(inn ? 0x3fe0a0 : 0xff4f8b);
    markMat.opacity = 0.95;
    $('eagleV').textContent = inn ? 'IN' : 'OUT';
    $('eagleV').style.color = inn ? '#3fe0a0' : '#ff4f8b';
    $('eagleD').textContent = inn
      ? c.margin < 0.05
        ? 'Clipped the line'
        : 'In by ' + cm + ' cm'
      : 'Out by ' + cm + ' cm';
    sfx(inn ? 'in' : 'out');
    speak(inn ? 'In' : 'Out');
    umpRaiseArm();
  }

  if (r.t > t1 + play + 1.6) {
    hide('eagle');
    mark.visible = false;
    ballM.visible = true;
    G.mode = 'play';
    FIT.on = false;
    G.close = null;
    G.nextAt = G.t + 1;
    banner(r.msg);
    r.react();
    umpSay(r.call);
    RP = null;
  }
}
