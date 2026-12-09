/** Ball flight, bounce and net, shot aiming (inverse ballistics) and landing prediction. */
import * as THREE from 'three';
import { DT, GRAV, NET, R, DW, SW, HL } from '../config/court.js';
import { G } from './state.js';
import { clamp } from '../core/util.js';

const V3 = THREE.Vector3;

/** Surface bounce multipliers, set from COURTS when the court changes. */
export const CB = { rest: 1, fric: 1 };

/**
 * Advance ball b by one fixed step. Returns 'net', 'bounce' or null.
 * After the first bounce the shot's spin settings reset to a plain ball.
 */
export function stepBall(b) {
  const pz = b.p.z;
  b.v.y -= GRAV * b.g * DT;
  b.v.x += b.ax * DT;
  b.p.addScaledVector(b.v, DT);
  let ev = null;
  if (!b.netHit && pz !== 0 && pz > 0 !== b.p.z > 0 && b.p.y < NET + R * 0.6 && Math.abs(b.p.x) < DW + 0.5) {
    b.p.z = pz > 0 ? 0.08 : -0.08;
    b.v.z *= -0.15;
    b.v.x *= 0.3;
    b.netHit = true;
    ev = 'net';
  }
  if (b.p.y < R && b.v.y < 0) {
    b.p.y = R;
    b.v.y *= -b.rest * CB.rest;
    b.v.x *= b.fx * CB.fric;
    b.v.z *= b.fz * CB.fric;
    b.g = 1;
    b.ax = 0;
    b.rest = 0.66;
    b.fx = b.fz = 0.88;
    ev = ev || 'bounce';
  }
  return ev;
}

/**
 * Velocity to send a ball from f to land at (tx, tz) in about T seconds, with
 * gravity multiplier g and sideways acceleration ax. T is stretched until the
 * ball clears the net by `clear` metres.
 */
export function shoot(f, tx, tz, T, g = 1, ax = 0, clear = 1.15) {
  const v = new V3();
  for (let k = 0; k < 18; k++) {
    v.set((tx - f.x - 0.5 * ax * T * T) / T, (R - f.y + 0.5 * GRAV * g * T * T) / T, (tz - f.z) / T);
    const tn = -f.z / v.z;
    if (tn < 0 || tn > T) break;
    const yn = f.y + v.y * tn - 0.5 * GRAV * g * tn * tn;
    if (yn > clear) break;
    T += 0.06;
  }
  return v;
}

/** Singles court with a small allowance for the line width. */
export const inBounds = (p) => Math.abs(p.x) <= SW + 0.07 && Math.abs(p.z) <= HL + 0.07;

/**
 * Simulate the current ball forward to find where the receiver on side s
 * (+1 player, -1 opponent) can hit it.
 * Returns null if it hits the net, else
 * { land, hit, t, out, smash } where hit is the contact point after the
 * bounce, t its game time, and smash an optional overhead chance before it.
 */
export function planFor(s) {
  const b = G.ball;
  const c = { p: b.p.clone(), v: b.v.clone(), g: b.g, ax: b.ax, rest: b.rest, fx: b.fx, fz: b.fz, netHit: b.netHit };
  let t = 0;
  let n = 0;
  let land = null;
  let smash = null;
  let volley = null;
  for (let i = 0; i < 1400; i++) {
    const ev = stepBall(c);
    t += DT;
    if (ev === 'net') return null;
    if (ev === 'bounce') {
      n++;
      if (n === 1) land = c.p.clone();
      else break;
    }
    // where a serve-and-volleyer at the net could take it out of the air: points every 0.05 s
    if (n === 0 && i % 6 === 0 && s * c.p.z > 3 && s * c.p.z < 7.5 && c.p.y > 0.35 && c.p.y < 2.05)
      (volley ||= []).push({ p: c.p.clone(), t: G.t + t });
    if (!smash && s * c.p.z > 4.5 && s * c.p.z < 15 && Math.abs(c.v.z) < 15 && c.v.y < 0 && c.p.y > 2.05 && c.p.y < 3.1)
      smash = { p: c.p.clone(), t: G.t + t };
    if (n === 1 && ((c.v.y < 0 && c.p.y < 1.15) || s * c.p.z > 12.7))
      return { land, hit: c.p.clone(), t: G.t + t, out: !inBounds(land), smash, volley };
  }
  return land ? { land, hit: null, t: G.t + t, out: !inBounds(land), smash } : null;
}

/** Push a spin-shaped value away from 1 (flat) by factor k, within sane limits. */
export const spinScaled = (v, k) => clamp(1 + (v - 1) * k, 0.4, 1.7);
