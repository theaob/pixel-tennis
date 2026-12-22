/** Launching shots, and the player's contact with an incoming ball. */
import { SHOT } from '../config/data.js';
import { $, clamp, lerp, rnd, hex } from '../core/util.js';
import { S } from '../core/save.js';
import { sfxAt, buzz } from '../core/audio.js';
import { hitFx } from '../render/effects.js';
import { judge, coach } from '../ui/feedback.js';
import { hud } from '../ui/hud.js';
import { stickVec } from '../input/controls.js';
import { G, ST, isMatch } from './state.js';
import { shoot, planFor, spinScaled } from './physics.js';
import { me, opp } from './players.js';
import { aiPickIntent, oppSpeed } from './ai.js';
import { addCh } from './progress.js';
import { tutEvent, tutRally } from './tutorial.js';

/**
 * Send the ball from its current position to (tx, tz).
 * @param who 'p' or 'o'
 * @param T base flight time
 * @param sp shot parameters from SHOT
 * @param o { serve, spin, dip, kind, net } kind tags the ball ('super', 'hot', 'bunt');
 *          net halves the lift so the ball finds the net (AI errors);
 *          dip scales how far the shot's gravity and bounce friction differ from a flat ball
 *          (racket spin: more topspin dip and kick, more slice float and skid)
 */
export function launch(who, tx, tz, T, sp, o = {}) {
  const b = G.ball;
  const k = o.dip || 1;
  const g = spinScaled(sp.g || 1, k);
  const ax = sp.curve ? (tx >= 0 ? 1 : -1) * sp.curve * (o.spin || 1) : 0;
  b.v.copy(shoot(b.p, tx, tz, T, g, ax, sp.clear || 1.15));
  if (o.net) b.v.y *= 0.5;
  Object.assign(b, {
    g,
    ax,
    rest: sp.rest,
    fx: spinScaled(sp.fx, k),
    fz: spinScaled(sp.fz, k),
    netHit: false,
    kind: o.kind || '',
    col: sp.col,
  });
  G.lastHitter = who;
  G.bounces = 0;
  G.phase = 'flight';
  G.spot = null;
  G.toss = null;
  G.path = [];
  G.close = null;
  if (!o.serve) G.rally++;
  if (who === 'p') {
    G.pContact = true;
    G.plan = null;
    G.incomingSuper = false;
    // the tutorial coach lets the ball go, except in a rally drill
    G.oppPlan = G.tut && !tutRally() ? null : planFor(-1);
    G.oppMoveAt = G.t + Math.max(0.06, 0.22 - G.lv * 0.02);
    G.aiIntent = aiPickIntent();
    const op = G.oppPlan;
    // the AI may go for an overhead if it can get there in time
    if (op && op.smash && !G.tut && Math.random() < 0.5 + G.lv * 0.05) {
      const dd = Math.hypot(opp.pos.x - op.smash.p.x - 0.95, opp.pos.z - op.smash.p.z);
      if (dd / Math.max(0.05, op.smash.t - G.oppMoveAt) < oppSpeed() * 0.9) op.useSmash = true;
    }
    // a serve-and-volleyer at the net volleys the first ball it can reach before the bounce
    if (op && !op.out && !op.useSmash && op.volley && ST.o.style === 'sv' && !G.demo && !G.tut && opp.pos.z > -9) {
      const v = op.volley.find(
        (q) =>
          Math.hypot(opp.pos.x - q.p.x - 0.95, opp.pos.z - q.p.z) / Math.max(0.05, q.t - G.oppMoveAt) <
          oppSpeed() * 0.9,
      );
      if (v) Object.assign(op, { hit: v.p, t: v.t, isVolley: true });
    }
  } else {
    G.pContact = false;
    G.armed = null;
    G.oppPlan = null;
    G.plan = planFor(1);
  }
  hud();
}

/** Racket sound: a charged shot is louder, and the pitch climbs a little as a rally builds. */
export function hitSound(type, p, charge) {
  sfxAt(type, p, { vol: 0.75 + charge * 0.35, pitch: 1 + Math.min(G.rally, 12) * 0.012 });
}

/**
 * Called every tick while the ball is live: hits the ball if it is within the
 * player's reach and a shot is armed (or auto-assist / focus applies).
 */
export function playerContact() {
  if (G.lastHitter !== 'o' || G.pContact) return;
  const b = G.ball;
  if (b.v.z <= 0 || b.p.z < 1.2) return;
  const dz = b.p.z - me.pos.z;
  if (dz < -0.6 || dz > 0.8) return;
  const st = ST.p;
  const reach = 1.5 * st.rch * (G.focus ? 1.5 : 1);
  const dxs = b.p.x - me.pos.x;
  if (Math.abs(dxs) > reach) return;
  const armed = G.armed;
  const y = b.p.y;
  // auto-move players get a soft "bunt" return if they did not press anything
  const assist = (S.auto || G.demo) && !G.tut && !armed && (G.demo || b.v.length() < 17);
  if (y < 0.1 || y > (armed || G.focus ? 3.4 : 2.4)) return;
  if (!armed && !G.focus && !assist) return;
  G.pContact = true;
  const charge = armed ? clamp((G.t - armed.t0) / 0.8, 0, 1) : 0;

  // an incoming super knocks you over unless you were charging early
  if (G.incomingSuper && !G.focus && charge < 0.4) {
    judge('OVERPOWERED!', '#ff4f8b');
    me.knock = 0.7;
    G.shake = 0.3;
    sfxAt('knock', me.pos);
    buzz(60);
    G.armed = null;
    if (isMatch() && !G.tut && S.hits < 40) coach('Charge early to block a super');
    tutEvent({ kind: 'knocked' });
    return;
  }

  const type = G.focus ? 'super' : armed ? (y > 2.05 && (G.bounces === 0 || y > 2.5) ? 'smash' : armed.type) : 'bunt';
  const sp = SHOT[type];
  const hot = !!(
    G.spot &&
    type !== 'super' &&
    type !== 'bunt' &&
    Math.hypot(b.p.x - G.spot.x, b.p.z - G.spot.z) < 1.6 &&
    (G.spot.type === type || (G.spot.type === 'smash' && type === 'smash'))
  );
  const sv = stickVec();
  let tx;
  let tz;
  if (type === 'super') {
    tx = G.aim.x;
    tz = G.aim.z;
  } else {
    // stick sideways aims; otherwise go away from the opponent
    const ax = Math.abs(sv.x) > 0.3 ? sv.x : (opp.pos.x > 0 ? -0.7 : 0.7) * (G.demo ? rnd(0.3, 1.2) : 1);
    const dep = Math.abs(sv.y) > 0.3 ? clamp(0.5 - sv.y * 0.5, 0, 1) : 0.6;
    let sc = (0.12 + (1 - charge) * 0.7) / st.ctl; // scatter shrinks with charge and control
    if (type === 'bunt') sc = 0.6;
    tx = ax * 3.3 + rnd(-sc, sc);
    tz = -(lerp(sp.d[0], sp.d[1], dep) + rnd(-sc, sc) * 0.5);
    if (hot) {
      tx = ax * 3.5;
      tz = -lerp(sp.d[0], sp.d[1], dep);
    }
  }
  tx = clamp(tx, -5, 5);
  tz = clamp(tz, -13, -1.8);
  let T = sp.T;
  if (type === 'lob' || type === 'drop') T *= 1 - 0.12 * charge;
  else if (type !== 'super' && type !== 'bunt') T = (T * (1 - 0.28 * charge)) / st.pow;
  if (hot) T *= 0.78;
  if (b.p.y < 0.35) b.p.y = 0.35;
  const blocked = G.incomingSuper && !G.focus;
  launch('p', tx, tz, T, sp, {
    kind: type === 'super' ? 'super' : hot ? 'hot' : type === 'bunt' ? 'bunt' : '',
    spin: (st.spin || 1) * (hot ? 1.5 : 1),
    dip: type === 'top' || type === 'slice' ? st.rspin || 1 : 1,
  });
  me.swingT = 0;
  me.anim = type === 'smash' || (type === 'super' && y > 2) ? 'smash' : dxs >= 0 ? 'fh' : 'bh';
  me.side = me.anim === 'bh' ? 'bh' : 'fh';
  hitFx(b.p, sp.col, type === 'super' ? 2 : hot || type === 'smash' ? 1.3 : charge, -1);
  G.armed = null;
  G.spot = null;
  G.lastPType = type;
  tutEvent({ type, charge, hot, blocked, kind: 'shot', aimed: Math.abs(sv.x) > 0.3 });
  if (type === 'super') {
    G.focus = false;
    G.ts = 1;
    $('focus').hidden = true;
  } else G.pe = Math.min(1, G.pe + 0.07 + charge * 0.13 + (hot ? 0.3 : 0) + (type === 'smash' ? 0.1 : 0));

  // feedback
  hitSound(type, b.p, charge);
  if (hot) sfxAt('hot', b.p);
  if (!isMatch()) return;
  S.hits++;
  let c = 1;
  if (type === 'super') {
    judge('SUPER SHOT!', '#ff4f8b');
    G.shake = 0.45;
    c += 5;
    G.m.supers++;
    addCh('super', 1);
    buzz(50);
  } else if (hot) {
    judge('HOT SHOT!', hex(sp.col));
    G.shake = 0.25;
    c += 3;
    G.m.hot++;
    addCh('hot', 1);
    buzz(35);
  } else if (type === 'smash') {
    judge('SMASH!', '#ffd23f');
    G.shake = 0.2;
    c += 1;
    buzz(25);
  } else if (charge >= 0.95) {
    judge('MAX CHARGE', '#ffffff');
    c += 1;
    G.m.charged++;
    addCh('charge', 1);
  } else if (type === 'bunt' && S.hits < 30) coach('Tap a shot button BEFORE the ball arrives to swing for real');
  G.m.coins += c;
}
