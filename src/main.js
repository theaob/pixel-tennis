/**
 * The AoB's Pixel Tennis entry point: builds the world, wires input and screens, then runs
 * the game loop (fixed-step simulation + per-frame rendering).
 *
 * The import order of the first four modules is the order meshes are added to
 * the scene (lights, court, umpire, ball/effects); keep it that way so
 * transparent decals keep drawing in the same order.
 */
import './styles/main.css';
import { renderer, scene, camera } from './render/scene.js';
import './render/court.js';
import './game/umpire.js';
import './render/effects.js';
import './render/crowd.js';

import { DT } from './config/court.js';
import { hide } from './core/util.js';
import { S, load, dailyCheck, charOf } from './core/save.js';
import { CAM, FIT, resize } from './render/camera.js';
import { animate } from './render/frame.js';
import { STUDIO, studioFrame } from './render/studio.js';
import { G, ST } from './game/state.js';
import { tick } from './game/tick.js';
import { startDemo } from './game/match.js';
import { replayUpdate } from './game/replay.js';
import { initInput } from './input/input.js';
import { initScreens, menu, dailyPanel, applyLook } from './ui/screens.js';
import { applySkin } from './ui/skin.js';
import { fitNames } from './ui/hud.js';
import { beginStep } from './game/tutorial.js';
import { me, opp, setOpp } from './game/players.js';
import { initAchievements } from './game/achievements.js';

/** Max simulation steps per frame, so a long stall cannot spiral. */
const MAX_STEPS = 12;
/** A super's slow motion ends after this many real seconds even without a hit. */
const FOCUS_MAX = 2.6;

let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (STUDIO.on) {
    studioFrame(rdt);
    renderer.render(scene, camera);
    return;
  }
  if (G.focus) {
    G.focusReal += rdt;
    if (G.focusReal > FOCUS_MAX) G.ts = 1;
  }
  if (G.mode === 'replay' && !G.paused) replayUpdate(rdt);
  const running = () => G.mode !== 'result' && G.mode !== 'replay';
  if (!G.paused && running()) {
    acc += rdt * G.ts;
    let n = 0;
    // a tick can end the match: stop right there, or the next one would finish it a second time
    while (acc >= DT && n < MAX_STEPS && running()) {
      tick();
      acc -= DT;
      n++;
    }
    if (n >= MAX_STEPS) acc = 0;
  }
  animate(G.paused ? 0 : rdt);
  renderer.render(scene, camera);
}

/** Boot. `hot` carries saved state across the artifact host's hot reloads (if any). */
function start(hot) {
  applySkin();
  load(hot);
  window.claude?.hot?.snapshot?.(() => ({ save: S }));
  const amt = dailyCheck();
  initAchievements();
  initInput();
  initScreens();
  addEventListener('resize', resize);
  addEventListener('resize', fitNames);
  // the title font changes the logo block's height once it loads: refit the court under it
  document.fonts?.ready.then(() => (FIT.on = false));
  resize();
  applyLook();
  startDemo();
  camera.position.set(0, CAM.y, CAM.z);
  hide('loading');
  if (amt != null) dailyPanel(amt);
  else menu();
  requestAnimationFrame(frame);
}

if (import.meta.env.DEV) {
  // handy in the browser console while developing: pixelRally.G, pixelRally.S, pixelRally.tutStep(i)
  // pixelRally.opp('iceberg') puts any player or era star on the far court (pixelRally.them())
  window.pixelRally = {
    G,
    S,
    ST,
    FIT,
    camera,
    tutStep: beginStep,
    me: () => me,
    them: () => opp,
    opp: (id) => setOpp(charOf(id)),
  };
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
