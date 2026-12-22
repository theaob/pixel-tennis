/**
 * Pixel-art effect animations: hit bursts, ground rings and dust puffs, drawn in
 * code as small frames with hard edges, a white core and an ink outline (like the
 * rest of the game's art). The shapes themselves are in shapes.js.
 */
import * as THREE from 'three';
import { scene } from './scene.js';
import { hex } from '../core/util.js';
import { shade, SIZE, FRAMES } from './shapes.js';

const INK = '#1b1530';

const books = new Map();
/** The frames of a kind in a colour, as textures. Drawn once, then reused. */
function frames(kind, col) {
  const key = kind + col;
  if (books.has(key)) return books.get(key);
  const fill = [null, hex(col), '#ffffff', INK];
  const list = [];
  for (let f = 0; f < FRAMES; f++) {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d');
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const s = shade(kind, x, y, f, kind !== 'dust');
        if (!s) continue;
        g.fillStyle = fill[s];
        g.fillRect(x, y, 1, 1);
      }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    list.push(t);
  }
  books.set(key, list);
  return list;
}

const look = { transparent: true, alphaTest: 0.5, depthWrite: false };
const plays = [];

/** A fixed set of players for one kind, used in turn. flatY lays them on the court. */
function pool(kind, n, flatY) {
  const list = [];
  for (let i = 0; i < n; i++) {
    let m;
    if (flatY == null) m = new THREE.Sprite(new THREE.SpriteMaterial(look));
    else {
      m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(look));
      m.rotation.x = -Math.PI / 2;
      m.position.y = flatY;
    }
    // a map from the start, so the first hit does not have to compile a new shader
    m.material.map = frames(kind, 0xffffff)[0];
    m.visible = false;
    scene.add(m);
    const p = { m, t: 1, d: 1, book: null };
    list.push(p);
    plays.push(p);
  }
  let next = 0;
  /** Play at (x, y, z), size metres across, over d seconds. */
  return (x, y, z, size, col, d) => {
    const p = list[next++ % n];
    p.book = frames(kind, col);
    p.t = 0;
    p.d = d;
    p.m.position.set(x, flatY ?? y, z);
    p.m.scale.set(size, size, 1);
    p.m.material.map = p.book[0];
    p.m.visible = true;
  };
}

export const playBurst = pool('burst', 4);
export const playRing = pool('ring', 6, 0.034);
export const playDust = pool('dust', 6);

/** A single still star sprite (hidden until used). */
export function starSprite(col) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ ...look, map: frames('star', col)[0] }));
  m.visible = false;
  scene.add(m);
  return m;
}

export function updateFlipbooks(dt) {
  for (const p of plays) {
    if (!p.m.visible) continue;
    p.t += dt / p.d;
    if (p.t >= 1) p.m.visible = false;
    else p.m.material.map = p.book[Math.floor(p.t * FRAMES)];
  }
}
