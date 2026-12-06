import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { DT, R, SW, HL } from '../src/config/court.js';
import { SHOT } from '../src/config/data.js';
import { stepBall, shoot, inBounds, planFor } from '../src/game/physics.js';
import { G } from '../src/game/state.js';

/** Fly a ball launched with v from p until its first bounce. */
function firstBounce(p, v, g = 1, ax = 0) {
  const b = { p: p.clone(), v: v.clone(), g, ax, rest: 0.7, fx: 0.9, fz: 0.9, netHit: false };
  for (let i = 0; i < 2000; i++) {
    const ev = stepBall(b);
    if (ev) return { ev, p: b.p };
  }
  return null;
}

describe('shoot', () => {
  it('lands a topspin drive near its target', () => {
    const from = new THREE.Vector3(1, 1, 11);
    const sp = SHOT.top;
    const v = shoot(from, -2, -9, sp.T, sp.g, 0, sp.clear);
    const hit = firstBounce(from, v, sp.g);
    expect(hit.ev).toBe('bounce');
    expect(hit.p.x).toBeCloseTo(-2, 0);
    expect(hit.p.z).toBeCloseTo(-9, 0);
  });

  it('clears the net with the requested margin', () => {
    const from = new THREE.Vector3(0, 0.4, 10);
    const sp = SHOT.drop;
    const v = shoot(from, 0, -3, 0.5, sp.g, 0, sp.clear);
    const tn = -from.z / v.z;
    const yAtNet = from.y + v.y * tn - 0.5 * 9.8 * tn * tn;
    expect(yAtNet).toBeGreaterThan(sp.clear - 0.2);
  });
});

describe('stepBall', () => {
  it('stops a low ball at the net', () => {
    const b = {
      p: new THREE.Vector3(0, 0.5, 0.05),
      v: new THREE.Vector3(0, 0, -10),
      g: 1,
      ax: 0,
      rest: 0.7,
      fx: 0.9,
      fz: 0.9,
    };
    expect(stepBall(b)).toBe('net');
    expect(b.netHit).toBe(true);
  });

  it('bounces off the court and keeps the ball above it', () => {
    const b = {
      p: new THREE.Vector3(0, R + 0.01, 5),
      v: new THREE.Vector3(0, -5, 0),
      g: 1,
      ax: 0,
      rest: 0.7,
      fx: 0.9,
      fz: 0.9,
    };
    expect(stepBall(b)).toBe('bounce');
    expect(b.p.y).toBe(R);
    expect(b.v.y).toBeGreaterThan(0);
  });

  it('steps at a fixed rate', () => {
    expect(DT).toBeCloseTo(1 / 120);
  });
});

describe('inBounds', () => {
  it('counts the singles lines as in and the alleys as out', () => {
    expect(inBounds({ x: SW, z: 0 })).toBe(true);
    expect(inBounds({ x: 0, z: -HL })).toBe(true);
    expect(inBounds({ x: SW + 0.3, z: 0 })).toBe(false);
    expect(inBounds({ x: 0, z: HL + 0.3 })).toBe(false);
  });
});

describe('planFor', () => {
  beforeEach(() => {
    G.t = 0;
  });
  it('predicts where an incoming ball lands and can be hit', () => {
    const b = G.ball;
    b.p.set(0, 1, -11);
    const sp = SHOT.top;
    b.v.copy(shoot(b.p, 1.5, 9.5, sp.T, sp.g, 0, sp.clear));
    Object.assign(b, { g: sp.g, ax: 0, rest: sp.rest, fx: sp.fx, fz: sp.fz, netHit: false });
    const plan = planFor(1);
    expect(plan).not.toBeNull();
    expect(plan.out).toBe(false);
    expect(plan.land.z).toBeCloseTo(9.5, 0);
    expect(plan.hit.z).toBeGreaterThan(plan.land.z);
  });
});
