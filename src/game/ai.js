/** Opponent AI: shot choice, reach and errors scale with the tour level G.lv. */
import { SHOT, PAD_SHOTS } from '../config/data.js';
import { STYLES } from '../config/eras.js';
import { clamp, rnd } from '../core/util.js';
import { snd, buzz } from '../core/audio.js';
import { flash } from '../render/effects.js';
import { judge } from '../ui/feedback.js';
import { G, ST, isMatch } from './state.js';
import { me, opp } from './players.js';
import { launch } from './hitting.js';

const styleOf = (st) => (!G.demo && STYLES[st.style]) || null;

/** Pick a rally shot from a style's mix. */
function fromMix(mix) {
  let r = Math.random();
  for (let i = 0; i < 4; i++) if ((r -= mix[i]) < 0) return PAD_SHOTS[i];
  return 'top';
}

/** Where the opponent waits after hitting: the baseline, or the net for a serve-and-volleyer. */
export const oppHome = () => (styleOf(ST.o) && ST.o.style === 'sv' ? -6.2 : -12.2);

/** Difficulty level, capped. */
const level = () => Math.min(G.lv, 14);

/** Opponent run speed (slower when chasing a super or hot shot). */
export function oppSpeed() {
  let os = G.demo ? 6 : clamp((4.3 + level() * 0.35) * ST.o.spd, 3.8, 8.5);
  if (G.ball.kind === 'super' || G.ball.kind === 'hot') os *= 0.65;
  return os;
}

/** Decide the AI's next shot as soon as the player hits (so it can visibly charge). */
export function aiPickIntent() {
  const L = level();
  const st = ST.o;
  const sy = styleOf(st);
  let type;
  if (G.oe >= 1 && !G.demo) type = 'super';
  else if (me.pos.z < 7.5 && Math.random() < 0.55) type = 'lob';
  else if (me.pos.z > 11.5 && Math.random() < 0.1 + (st.spin ? 0.15 : 0)) type = 'drop';
  else if (sy) type = fromMix(sy.mix);
  else type = Math.random() < 0.55 ? 'top' : 'slice';
  return { type, charge: clamp(rnd(0, 0.35 + L * 0.08) + (sy ? sy.charge : 0), 0, 1) };
}

/** The AI's swing at its planned contact time. May miss, return weakly, or err. */
export function aiTry() {
  const pl = G.oppPlan; // consumed: the swing happens now
  G.oppPlan = null;
  const b = G.ball;
  const st = ST.o;
  const L = level();
  let reach = 1.4 * st.rch * (1 + L * 0.02);
  if (b.kind === 'super') reach *= 0.6;
  else if (b.kind === 'hot') reach *= 0.62;
  const sd = (pl && pl.side) || 'fh';
  const d = Math.hypot(opp.pos.x + (sd === 'fh' ? -0.95 : 0.95) - b.p.x, opp.pos.z - b.p.z);
  const high = b.p.y > 2.05 && (G.bounces === 0 || b.p.y > 2.5);
  opp.swingT = 0;
  opp.anim = high ? 'smash' : sd;
  if (d > reach) return;
  if (b.kind === 'super' && Math.random() > Math.min(0.4, 0.04 * L)) {
    if (isMatch()) judge('UNSTOPPABLE!', '#ff4f8b');
    opp.knock = 0.7;
    return;
  }

  let type;
  let charge = clamp(rnd(0, 0.35 + L * 0.08), 0, 1);
  const stretched = d > reach * 0.65;
  let pWeak = Math.max(0.06, 0.26 - L * 0.025) + (stretched ? 0.2 : 0) + (b.kind === 'hot' ? 0.35 : 0);
  if (G.demo) pWeak = 0.25;
  if (b.kind === 'bunt') {
    pWeak = 0;
    charge = 1;
  }
  const it = G.aiIntent || aiPickIntent();
  if (b.kind !== 'bunt') charge = it.charge;
  if (high) {
    type = 'smash';
    pWeak = 0.04;
  } else type = it.type;
  const weak = Math.random() < pWeak && type !== 'smash' && type !== 'super';

  let sp = SHOT[type];
  let tx;
  let tz;
  let T;
  let net = false;
  let kind = '';
  if (weak) {
    // a sitter: short lob or slow ball that leaves a hot spot for the player
    charge = 0;
    if (Math.random() < 0.5) {
      sp = SHOT.lob;
      tx = rnd(-2, 2);
      tz = rnd(6.5, 9);
      T = 1.55;
    } else {
      type = Math.random() < 0.5 ? 'top' : 'slice';
      sp = SHOT[type];
      tx = rnd(-1.5, 1.5);
      tz = rnd(7, 9.5);
      T = sp.T * 1.25;
    }
  } else {
    if (type === 'super') {
      sp = SHOT.super;
      G.oe = 0;
      kind = 'super';
    }
    tx = (me.pos.x + 0.95 > 0 ? -1 : 1) * rnd(1, Math.min(3.5, 2 + L * 0.2));
    if (Math.random() < 0.25) tx = rnd(-2.5, 2.5);
    tz = rnd(sp.d[0], sp.d[1]);
    T = type === 'lob' || type === 'drop' ? sp.T : (sp.T * (1 - 0.28 * charge)) / st.pow;
    if (type === 'super') {
      T = 0.5;
      tx = (Math.random() < 0.5 ? -1 : 1) * rnd(2.2, 3.5);
      tz = rnd(9, 11);
    }
    // unforced errors: net, wide or long
    const sy = styleOf(st);
    const err =
      (G.demo ? 0.1 : b.kind === 'bunt' ? 0.02 : Math.max(0.03, 0.15 - L * 0.017)) * (sy && !G.demo ? sy.err : 1);
    if (type !== 'super' && Math.random() < err) {
      const r = Math.random();
      if (r < 0.4) net = true;
      else if (r < 0.7) tx = (Math.random() < 0.5 ? -1 : 1) * rnd(4.5, 5.6);
      else tz = rnd(12.6, 14);
    }
  }
  if (b.p.y < 0.35) b.p.y = 0.35;
  launch('o', tx, tz, T, sp, { kind, net, spin: st.spin || 1 });
  opp.anim = type === 'smash' || (type === 'super' && high) ? 'smash' : sd;
  flash(b.p, sp.col);
  G.aiIntent = null;
  if (kind !== 'super') G.oe = Math.min(1, G.oe + 0.06 + charge * 0.1);
  snd(
    kind === 'super' ? 200 : 470,
    kind === 'super' ? 0.3 : 0.07,
    kind === 'super' ? 'sawtooth' : 'square',
    0.06,
    kind === 'super' ? 900 : 0,
  );
  if (kind === 'super') {
    G.incomingSuper = true;
    G.shake = 0.35;
    if (isMatch()) {
      judge('INCOMING SUPER!', '#ff4f8b');
      buzz(40);
    }
  }
  // mark a hot spot (weak return) or star spot (smashable) where the player can punish it
  const pl2 = G.plan;
  if (pl2 && !pl2.out) {
    if (pl2.smash) G.spot = { type: 'smash', x: pl2.smash.p.x, z: pl2.smash.p.z };
    else if (weak && pl2.hit) G.spot = { type: PAD_SHOTS[(Math.random() * 4) | 0], x: pl2.hit.x, z: pl2.hit.z };
  }
}
