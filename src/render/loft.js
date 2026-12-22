/**
 * Lofted meshes for the character models: a stack of oval rings joined into one smooth,
 * closed skin. Every vertex is shared, so normals are continuous and the outline shell
 * (the same geometry pushed out along its normals) has no gaps.
 */
import * as THREE from 'three';

/**
 * @param rings bottom to top, each [y, rx, rz, dx = 0, dz = 0]: height, half width,
 *   half depth and the ring's offset from the axis
 * @param n points around each ring
 */
export function loft(rings, n = 10) {
  const pos = [];
  const idx = [];
  for (const [y, rx, rz, dx = 0, dz = 0] of rings)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pos.push(dx + Math.sin(a) * rx, y, dz + Math.cos(a) * rz);
    }
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i;
      const b = r * n + ((i + 1) % n);
      idx.push(a, b, b + n, a, b + n, a + n);
    }
  // close both ends with a fan around a centre point
  const cap = (r, up) => {
    const [y, , , dx = 0, dz = 0] = rings[r];
    const c = pos.length / 3;
    pos.push(dx, y, dz);
    for (let i = 0; i < n; i++) {
      const a = r * n + i;
      const b = r * n + ((i + 1) % n);
      idx.push(c, up ? a : b, up ? b : a);
    }
  };
  cap(0, false);
  cap(rings.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rings of a rounded limb hanging from y = 0 down to -len, r0 thick at the top and r1 at the bottom. */
export const limb = (len, r0, r1) => [
  [-len - r1 * 0.6, r1 * 0.55, r1 * 0.55],
  [-len, r1, r1],
  [-len * 0.45, (r0 + r1) * 0.52, (r0 + r1) * 0.52],
  [0, r0, r0],
  [r0 * 0.6, r0 * 0.55, r0 * 0.55],
];

/** Rings of an ellipsoid; from and to cut it (-1 = bottom, 1 = top). */
export function oval(rx, ry, rz, from = -1, to = 1, steps = 6) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = Math.asin(from) + ((Math.asin(to) - Math.asin(from)) * i) / steps;
    const c = Math.max(0.12, Math.cos(t));
    out.push([Math.sin(t) * ry, rx * c, rz * c]);
  }
  return out;
}
