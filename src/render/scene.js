/**
 * three.js renderer, scene, camera and lights, plus the toon-mesh builders
 * every other render module uses. Meshes get a black back-face shell for the
 * pixel-art outline look.
 */
import * as THREE from 'three';
import { $ } from '../core/util.js';

export const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 220);

/** 3-step gradient for hard toon shading. */
const grad = (() => {
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

export const toon = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
export const toonOpts = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });

const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1b1530, side: THREE.BackSide });
/** Default outline thickness. */
const T0 = 0.045;

/** Add an outline shell (geometry og, slightly larger than m) to mesh m. */
export function withOutline(m, og) {
  if (og) m.add(new THREE.Mesh(og, OUTLINE));
  return m;
}
const mat = (c) => (typeof c === 'number' ? toon(c) : c);

/** Outlined toon box. c is a colour or a material; t is outline thickness (0 = none). */
export const box = (w, h, d, c, t = T0) =>
  withOutline(
    new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)),
    t && new THREE.BoxGeometry(w + 2 * t, h + 2 * t, d + 2 * t),
  );
export const sph = (r, c, t = T0, ws = 10, hs = 7) =>
  withOutline(
    new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat(c)),
    t && new THREE.SphereGeometry(r + t, ws, hs),
  );
export const cyl = (r1, r2, h, c, t = T0, seg = 7) =>
  withOutline(
    new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c)),
    t && new THREE.CylinderGeometry(r1 + t, r2 + t, h + 2 * t, seg),
  );
/** Unlit, transparent, double-sided material for decals and markers. */
export const basic = (c, o = 1) =>
  new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });

/** Horizontal plane of size w x d at height y (not added to the scene). */
export const plane = (w, d, m, y) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  p.rotation.x = -Math.PI / 2;
  p.position.y = y;
  return p;
};
/** Horizontal decal from any 2D geometry, added to the scene. */
export const flat = (geo, m, y) => {
  const x = new THREE.Mesh(geo, m);
  x.rotation.x = -Math.PI / 2;
  x.position.y = y;
  scene.add(x);
  return x;
};

export const amb = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(amb);
export const sun = new THREE.DirectionalLight(0xffffff, 0.75);
sun.position.set(-6, 12, 8);
scene.add(sun);

/** Pixel glow for charge effects: a solid middle and two see-through steps, no smooth fade. Created on first use. */
let glowTex = null;
const makeGlowTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const x = c.getContext('2d');
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const r = Math.hypot(i - 7.5, j - 7.5);
      const a = r < 3 ? 1 : r < 5.2 ? 0.55 : r < 7.6 ? 0.25 : 0;
      x.fillStyle = `rgba(255,255,255,${a})`;
      x.fillRect(i, j, 1, 1);
    }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
};
export const glowSprite = (c, o) => {
  glowTex ??= makeGlowTex();
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: c,
      transparent: true,
      opacity: o,
      depthWrite: false,
    }),
  );
};
