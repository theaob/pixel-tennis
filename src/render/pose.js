/** Per-frame body animation: run cycle, ready stance, wind-up, swings and serve. */
import { HIP_Y, THIGH, SHIN } from './characters.js';
import { clamp, lerp } from '../core/util.js';

/** Length of a swing up to the end of its follow-through, and until the arm is released (s). */
const SWING = 0.3;
const SWING_END = 0.55;

/** Racket arm: yaw, roll, elbow bend. Body: twist. Free arm: forward swing, spread, elbow bend. */
const pose = (sweep, raise, el, twist, lx, lz, le) => ({ sweep, raise, el, twist, lx, lz, le });

// prettier-ignore
const READY = pose(-0.45, 0.4, 2.05, 0, 0.45, -0.1, 1.3);
/** The far player holds the racket lower: upright it would be edge-on to the camera. */
const READY_FAR = pose(-0.1, 0.35, 1.15, 0, 0.45, -0.1, 1.3);
// prettier-ignore
const BACK = {
  fh: pose(-0.65, 1.3, 0.3, -0.85, 1.3, -0.35, 0.2),
  bh: pose(3.35, 1.4, 0.1, 0.8, 0.5, 0.35, 1.1),
};
const SERVE = {
  hold: pose(-0.1, 0.35, 1.15, -0.25, 0.6, 0, 0.95),
  toss: pose(-1.1, 1.75, 1.5, -0.6, 2.85, -0.05, 0),
};
/** Swings from the hit to the end of the follow-through. */
const SWINGS = {
  fh: [pose(-0.65, 1.3, 0.3, -0.85, 1.3, -0.4, 0.2), pose(2.0, 1.75, 0.9, 0.65, -0.3, -0.5, 0.9)],
  bh: [pose(3.4, 1.4, 0.1, 0.8, 0.5, 0.35, 0.8), pose(0.7, 1.7, 0.1, -0.5, -0.7, -0.6, 0.3)],
  over: [pose(Math.PI / 2, 3.05, 0, -0.5, 2.3, -0.2, 0.3), pose(Math.PI / 2, 0.6, 0.15, 0.5, 0.2, 0.3, 1.2)],
};

function apply(c, a, b, k) {
  c.sweep.rotation.y = lerp(a.sweep, b.sweep, k);
  c.raise.rotation.z = lerp(a.raise, b.raise, k);
  c.elR.rotation.x = lerp(a.el, b.el, k);
  c.twist = lerp(a.twist, b.twist, k);
  c.shL.rotation.x = lerp(a.lx, b.lx, k);
  c.shL.rotation.z = lerp(a.lz, b.lz, k);
  c.elL.rotation.x = lerp(a.le, b.le, k);
}
/** The pose the character is in right now, to blend from. */
const current = (c) =>
  pose(
    c.sweep.rotation.y,
    c.raise.rotation.z,
    c.elR.rotation.x,
    c.twist,
    c.shL.rotation.x,
    c.shL.rotation.z,
    c.elL.rotation.x,
  );

/** Pose a character for this frame. dt is game time (slowed during focus). */
export function animChar(c, dt) {
  c.g.position.set(c.pos.x, 0, c.pos.z);
  const f = 1 - Math.exp(-dt * 12);

  // run direction as the character sees it (the far player is turned round)
  const face = Math.cos(c.g.rotation.y);
  const vx = c.last ? (c.pos.x - c.last.x) * face : 0;
  const vz = c.last ? (c.pos.z - c.last.z) * face : 0;
  c.last = (c.last || c.pos.clone()).copy(c.pos);
  c.run = lerp(c.run, clamp(c.spd / 6, 0, 1), f);
  if (c.run < 0.01) c.run = 0;
  // hips turn towards the run; going backwards they stay forward and the legs run in reverse
  const back = vz > Math.abs(vx) * 0.5;
  const d = Math.hypot(vx, vz);
  if (d > 1e-5) c.yaw = lerp(c.yaw, back ? 0 : clamp(Math.atan2(-vx, -vz), -1.15, 1.15), f);
  else c.yaw = lerp(c.yaw, 0, f);
  c.phase += dt * (c.spd > 0.5 ? 13 : 0) * (back ? -1 : 1);
  c.idle += dt;
  const { run } = c;

  // arms and upper body
  let lift = Math.abs(Math.sin(c.phase)) * 0.07 * run;
  let crouch = 0.42 + Math.sin(c.idle * 5) * 0.05;
  if (c.swingT >= 0) {
    c.swingT += dt;
    // the ball is already leaving the strings, so the swing starts at full speed
    const k = 1 - Math.pow(1 - clamp(c.swingT / SWING, 0, 1), 2.4);
    const s = SWINGS[c.anim === 'serve' || c.anim === 'smash' ? 'over' : c.anim];
    apply(c, s[0], s[1], k);
    crouch = lerp(0.5, 0.25, k);
    if (c.anim === 'smash') lift += Math.sin(clamp(c.swingT / 0.5, 0, 1) * Math.PI) * 0.6;
    if (c.anim === 'serve') lift += Math.sin(clamp(c.swingT / 0.35, 0, 1) * Math.PI) * 0.15;
    if (c.swingT > SWING_END) c.swingT = -1;
  } else {
    const ready = face < 0 ? READY_FAR : READY;
    const to = c.serve ? SERVE[c.serve] : c.prep ? BACK[c.side] : ready;
    apply(c, current(c), to, f);
    if (c.serve === 'hold') crouch = 0.15;
    if (to === ready) {
      // pump the arms with the stride
      const s = Math.sin(c.phase) * run * f;
      c.shL.rotation.x -= s * 0.7;
      c.raise.rotation.x = lerp(c.raise.rotation.x, Math.sin(c.phase) * 0.45 * run, f);
    }
  }
  if (c.swingT >= 0 || c.prep || c.serve) c.raise.rotation.x = 0;

  // the turn is shared by hips and shoulders; the head keeps watching the ball
  c.hips.rotation.y = c.yaw * run + c.twist * 0.35;
  c.torso.rotation.y = c.twist;
  c.torso.rotation.x = -0.12 - 0.1 * run * (back ? -0.5 : 1);
  c.headG.rotation.y = -c.twist * 0.8;
  c.headG.rotation.x = 0.1;
  if (c.tail) c.tail.rotation.x = -0.3 - run * 0.5 + Math.sin(c.phase * 2) * 0.2 * run;

  // legs: bent and apart when waiting, striding when running
  const st = 1 - run;
  const bend = crouch * (0.5 + 0.5 * st);
  [1, -1].forEach((s, i) => {
    const p = Math.sin(c.phase) * s;
    const q = Math.cos(c.phase) * s;
    c.legs[i].rotation.x = bend + p * 0.85 * run;
    c.legs[i].rotation.z = -s * 0.2 * st;
    c.knees[i].rotation.x = -2 * bend - (0.15 + Math.max(0, q) * 0.9) * run;
  });
  const drop = (THIGH + SHIN) * (1 - Math.cos(bend) * lerp(1, Math.cos(0.2), st));

  c.knock = Math.max(0, c.knock - dt);
  c.body.rotation.x = c.knock > 0 ? Math.sin((c.knock / 0.7) * Math.PI) * 0.6 : 0;
  c.body.position.y = lift - drop;
  c.shadow.scale.setScalar(1 - lift * 0.5);
}

/** Sit a character down (the umpire): thighs level, shins hanging. */
export function sit(c) {
  c.legs.forEach((l) => (l.rotation.x = 1.45));
  c.knees.forEach((k) => (k.rotation.x = -1.35));
  c.elL.rotation.x = 0.9;
  c.shL.rotation.z = -0.1;
  c.body.position.y = 0.86 - HIP_Y;
}
