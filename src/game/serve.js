/**
 * Serving. The server tosses; the player taps a shot to toss and again near the
 * top of the toss (about 0.53 s) for a fast serve. The AI serves on its own.
 */
import { SHOT } from '../config/data.js';
import { clamp, rnd } from '../core/util.js';
import { sfxAt } from '../core/audio.js';
import { hitFx } from '../render/effects.js';
import { judge } from '../ui/feedback.js';
import { stickVec } from '../input/controls.js';
import { G, ST } from './state.js';
import { me, opp } from './players.js';
import { launch } from './hitting.js';
import { tutFeed, tutEvent } from './tutorial.js';

/** Per tick while waiting to serve: hold the ball, run the toss, auto-serve for the AI. */
export function serveTick() {
  const sv = G.server === 'p' ? me : opp;
  const dir = G.server === 'p' ? 1 : -1;
  const b = G.ball;
  const auto = G.server === 'o' || G.demo;
  if (auto && !G.toss && G.t >= G.serveAt) {
    G.toss = { t0: G.t };
    sv.swingT = -1;
  }
  sv.serve = G.toss ? 'toss' : 'hold';
  if (G.toss) {
    const t = G.t - G.toss.t0;
    b.p.set(sv.pos.x - dir * 0.4, 1.4 + 5.2 * t - 4.9 * t * t, sv.pos.z - dir * 0.4);
    if (auto && t >= 0.5 + (G.server === 'o' ? rnd(-0.02, 0.05) : 0)) {
      if (G.tut) {
        tutFeed();
        sv.swingT = 0;
        sv.anim = 'serve';
      } else serveHit(G.server, G.demo ? 'top' : Math.random() < 0.5 ? 'top' : 'slice', true);
    } else if (!auto && t > 1.02) serveHit('p', null); // player let the toss drop: weak serve
  } else b.p.set(sv.pos.x - dir * 0.4, 1.25, sv.pos.z - dir * 0.4);
}

/**
 * Strike the serve. Timing quality (perfect/good/ok/weak) sets the pace.
 * @param type 'top' | 'slice' | null (null = mistimed)
 * @param ai true for the opponent / demo
 */
export function serveHit(who, type, ai) {
  const b = G.ball;
  const t = G.t - G.toss.t0;
  const dd = Math.abs(t - 0.53);
  const sg = G.sgn;
  let q = type == null ? 'weak' : dd <= 0.07 ? 'perfect' : dd <= 0.17 ? 'good' : 'ok';
  if (ai) q = Math.random() < 0.15 + G.lv * 0.03 ? 'perfect' : 'good';
  const st = who === 'p' ? ST.p : ST.o;
  let T = { perfect: 0.86, good: 0.97, ok: 1.05, weak: 1.15 }[q] / Math.sqrt(st.pow);
  if (G.demo) T = 0.95;
  if (b.p.y < 1.7) b.p.y = 1.7;
  const sp = Object.assign({}, SHOT.serve);
  if (type === 'top') {
    sp.g = 1.25;
    sp.rest = 0.72;
    sp.clear = 1.25;
  } else if (type === 'slice') {
    sp.curve = 1.6;
    sp.rest = 0.5;
  }
  // diagonal into the service box; the player can aim wide/T with the stick
  let tx;
  let tz;
  if (who === 'p') {
    const sv = stickVec().x;
    tx = -sg * clamp(2.2 - sg * sv * 1.5, 0.5, 3.7);
    tz = -rnd(4.4, 5.6);
  } else {
    tx = sg * rnd(0.8, 3.6);
    tz = rnd(4.4, 5.6);
  }
  launch(who, tx, tz, T, sp, { serve: true, spin: st.spin });
  if (who === 'p') {
    G.lastPType = 'serve';
    tutEvent({ kind: 'serve', q, early: t < 0.53 });
  }
  const sv = who === 'p' ? me : opp;
  sv.swingT = 0;
  sv.anim = 'serve';
  hitFx(b.p, 0xffffff, { perfect: 1, good: 0.5, ok: 0.3, weak: 0 }[q], who === 'p' ? -1 : 1);
  sfxAt('serve', b.p, { vol: { perfect: 1.1, good: 0.9, ok: 0.75, weak: 0.6 }[q] });
  if (q === 'perfect') sfxAt('ace', b.p);
  if (who === 'p' && !G.demo)
    judge(
      q === 'perfect' ? 'ACE SPEED!' : q === 'good' ? 'GOOD SERVE' : q === 'weak' ? 'TOO SLOW' : 'SERVE',
      '#ffffff',
    );
}
