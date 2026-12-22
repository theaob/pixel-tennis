/**
 * Touch, mouse and keyboard.
 * - Drag anywhere: floating move/aim stick (or aim the super while focused).
 * - Shot pad buttons / J K U I: press early to charge a shot; also toss and serve.
 * - SUPER / Space: enter focus (slow motion) and drag to aim.
 * - WASD / arrows: stick directions.
 */
import * as THREE from 'three';
import { SW, HL } from '../config/court.js';
import { $, clamp } from '../core/util.js';
import { initAudio, sfx, buzz, tapSound } from '../core/audio.js';
import { camera } from '../render/scene.js';
import { toast } from '../ui/feedback.js';
import { G, ballIncoming } from '../game/state.js';
import { opp } from '../game/players.js';
import { serveHit } from '../game/serve.js';
import { stick, keys } from './controls.js';

/** Max stick travel in px. */
const STICK_RADIUS = 48;
const KEYMAP = { KeyJ: 'top', KeyK: 'slice', KeyU: 'lob', KeyI: 'drop' };
const DIRS = {
  ArrowLeft: 'l',
  KeyA: 'l',
  ArrowRight: 'r',
  KeyD: 'r',
  ArrowUp: 'u',
  KeyW: 'u',
  ArrowDown: 'd',
  KeyS: 'd',
};

let aimId = null;
const ray = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitV = new THREE.Vector3();

/** Point the super reticle at the court position under the pointer (opponent's half only). */
function aimAt(e) {
  ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }, camera);
  if (ray.ray.intersectPlane(ground, hitV)) {
    G.aim.x = clamp(hitV.x, -SW + 0.3, SW - 0.3);
    G.aim.z = clamp(hitV.z, -HL + 0.4, -2.5);
  }
}

/** A shot button: toss/serve, or arm (charge) a shot for the incoming ball. */
export function pressShot(type) {
  initAudio();
  if (G.mode !== 'play' || G.paused || G.demo) return;
  if (G.phase === 'serveWait' && G.server === 'p') {
    if (!G.toss) {
      G.toss = { t0: G.t };
      sfx('toss');
    } else serveHit('p', type);
    return;
  }
  if (ballIncoming() && !G.focus) {
    if (!G.armed) {
      G.armed = { type, t0: G.t };
    } else G.armed.type = type; // switch shot without losing charge
  }
}

/** Spend a full meter: slow motion and aim with a drag. */
export function pressSuper() {
  initAudio();
  if (G.mode !== 'play' || G.paused || G.pe < 1 || G.focus) return;
  if (!ballIncoming()) {
    toast('Use it while the ball comes to you');
    return;
  }
  G.focus = true;
  G.ts = 0.2;
  G.focusReal = 0;
  G.pe = 0;
  G.armed = null;
  G.spot = null;
  G.aim.set(opp.pos.x > 0 ? -2.8 : 2.8, 0, -9.5);
  $('focus').hidden = false;
  sfx('focus');
  buzz(30);
}

/** Attach all input listeners. Call once at boot. */
export function initInput() {
  // the first touch anywhere turns the sound on, so the menus are heard too
  addEventListener('pointerdown', initAudio, true);
  addEventListener('click', (e) => {
    if (e.target.closest?.('button') && !e.target.closest('#pad')) tapSound();
  });
  $('stickZone').addEventListener('pointerdown', (e) => {
    initAudio();
    if (G.mode !== 'play' || G.paused) return;
    if (G.focus) {
      aimId = e.pointerId;
      aimAt(e);
      return;
    }
    stick.id = e.pointerId;
    stick.ox = e.clientX;
    stick.oy = e.clientY;
    stick.x = stick.y = 0;
    const s = $('stick');
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    $('knob').style.transform = '';
    s.hidden = false;
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerId === aimId && G.focus) {
      aimAt(e);
      return;
    }
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox;
    let dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy);
    const m = STICK_RADIUS;
    if (d > m) {
      dx = (dx / d) * m;
      dy = (dy / d) * m;
    }
    stick.x = dx / m;
    stick.y = dy / m;
    $('knob').style.transform = `translate(${dx}px,${dy}px)`;
  });
  const endPtr = (e) => {
    if (e.pointerId === aimId) aimId = null;
    if (e.pointerId === stick.id) {
      stick.id = null;
      stick.x = stick.y = 0;
      $('stick').hidden = true;
    }
  };
  addEventListener('pointerup', endPtr);
  addEventListener('pointercancel', endPtr);

  document.querySelectorAll('.sb[data-s]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      b.classList.add('down');
      pressShot(b.dataset.s);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
      b.addEventListener(ev, () => b.classList.remove('down')),
    );
  });
  $('superBtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    pressSuper();
  });

  addEventListener('keydown', (e) => {
    const k = e.code;
    if (DIRS[k]) keys[DIRS[k]] = 1;
    if (KEYMAP[k] && !e.repeat) pressShot(KEYMAP[k]);
    if (k === 'Space') {
      e.preventDefault();
      if (!e.repeat) pressSuper();
    }
  });
  addEventListener('keyup', (e) => {
    if (DIRS[e.code]) keys[DIRS[e.code]] = 0;
  });
}
