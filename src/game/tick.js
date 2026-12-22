/** One fixed simulation step (DT): ball, point flow, contacts and movement. */
import { DT } from '../config/court.js';
import { GAMES_TO_WIN } from '../config/data.js';
import { clamp, lerp } from '../core/util.js';
import { S } from '../core/save.js';
import { sfxAt } from '../core/audio.js';
import { netFx } from '../render/effects.js';
import { stickVec } from '../input/controls.js';
import { G, ST, other, isMatch } from './state.js';
import { stepBall } from './physics.js';
import { me, opp } from './players.js';
import { serveTick } from './serve.js';
import { playerContact } from './hitting.js';
import { aiTry, oppSpeed, oppHome } from './ai.js';
import { setupPoint, onBounce, endPoint, finishMatch } from './match.js';
import { umpCall } from './umpire.js';
import { startReplay } from './replay.js';
import { tutNext, tutReturn } from './tutorial.js';

/** Base player run speed (m/s) before character stats. */
const RUN = 6.2;
/** Speed multiplier while charging a shot. */
const CHARGE_SLOW = 0.58;

function moveTo(c, tx, tz, spd) {
  const dx = tx - c.pos.x;
  const dz = tz - c.pos.z;
  const d = Math.hypot(dx, dz);
  const st = spd * DT;
  if (d <= st) {
    c.pos.x = tx;
    c.pos.z = tz;
    c.spd = lerp(c.spd, 0, 0.2);
  } else {
    c.pos.x += (dx / d) * st;
    c.pos.z += (dz / d) * st;
    c.spd = spd;
  }
}

/** Where auto-move should run the player: beside the contact (or smash) point. */
function pTarget() {
  const pl = G.plan;
  if (!pl || (pl.out && !G.focus)) return null;
  const sm = pl.smash;
  // once the player commits to the overhead, keep going for it (the time left only shrinks)
  if (
    sm &&
    !pl.useSm &&
    (G.armed || G.focus || (G.spot && G.spot.type === 'smash')) &&
    Math.min(
      Math.hypot(me.pos.x - sm.p.x + 0.95, me.pos.z - sm.p.z),
      Math.hypot(me.pos.x - sm.p.x - 0.95, me.pos.z - sm.p.z),
    ) /
      Math.max(0.05, sm.t - G.t) <
      RUN * ST.p.spd * (G.armed ? CHARGE_SLOW : 1) * (G.focus ? 1.5 : 1)
  )
    pl.useSm = true;
  const pt = pl.useSm ? sm.p : pl.hit;
  if (!pt) return null;
  if (!pl.side) pl.side = (pt.x - me.pos.x >= -0.4 && pt.x - 0.95 > -8.5) || pt.x + 0.95 > 8.5 ? 'fh' : 'bh';
  return { x: pt.x + (pl.side === 'fh' ? -0.95 : 0.95), z: pt.z + 0.1 };
}

export function tick() {
  G.t += DT;
  const b = G.ball;
  me.serve = opp.serve = '';
  if (G.phase === 'serveWait') serveTick();
  else {
    const ev = stepBall(b);
    if (G.path.length < 900) G.path.push([b.p.x, b.p.y, b.p.z]);
    if (G.phase === 'flight') {
      if (ev === 'net') {
        sfxAt('net', b.p);
        netFx(b.p);
        if (isMatch()) umpCall('NET!');
        endPoint(other(G.lastHitter), 'NET');
      } else if (ev === 'bounce') onBounce();
      else if (Math.abs(b.p.z) > 17.5 || Math.abs(b.p.x) > 10.5)
        // flew into the walls
        endPoint(
          G.bounces ? G.lastHitter : other(G.lastHitter),
          G.bounces ? (G.lastHitter === 'p' ? 'WINNER' : 'MISSED') : 'OUT',
        );
      if (G.phase === 'flight' && G.oppPlan && G.t >= (G.oppPlan.useSmash ? G.oppPlan.smash.t : G.oppPlan.t)) {
        if (G.tut) tutReturn();
        else aiTry();
      }
      // demo: the "player" charges a random shot shortly before contact
      if (
        G.phase === 'flight' &&
        G.demo &&
        G.plan &&
        !G.armed &&
        G.lastHitter === 'o' &&
        !G.pContact &&
        G.plan.t - G.t < 0.7
      )
        G.armed = { type: ['top', 'slice', 'top', 'lob'][(Math.random() * 4) | 0], t0: G.t };
      if (G.phase === 'flight') playerContact();
    } else if (G.phase === 'dead' && G.replayAt && G.t >= G.replayAt) {
      G.replayAt = 0;
      startReplay();
      return;
    } else if (G.phase === 'dead' && G.t >= G.nextAt) {
      if (!G.demo && (G.pg >= GAMES_TO_WIN || G.og >= GAMES_TO_WIN)) return finishMatch();
      if (G.tut) tutNext();
      else setupPoint();
    }
  }

  // player movement
  let spd = RUN * ST.p.spd;
  if (G.armed) spd *= CHARGE_SLOW;
  if (G.phase === 'flight' || G.phase === 'dead') {
    if (S.auto || G.demo || G.focus || G.mode !== 'play') {
      const tg = G.phase === 'flight' && G.lastHitter === 'o' && !G.pContact ? pTarget() : null;
      if (tg) moveTo(me, clamp(tg.x, -9, 9), clamp(tg.z, 1.6, 16.5), G.focus ? spd * 1.5 : spd);
      else if (G.phase === 'flight' && G.lastHitter === 'p')
        moveTo(me, 0.6, 12.2, spd * 0.6); // recover to the baseline
      else me.spd = lerp(me.spd, 0, 0.1);
    } else if (G.phase === 'flight') {
      const v = stickVec();
      me.pos.x = clamp(me.pos.x + v.x * spd * DT, -9, 9);
      me.pos.z = clamp(me.pos.z + v.y * spd * DT, 1.6, 16.5);
      me.spd = Math.hypot(v.x, v.y) * spd;
    } else me.spd = lerp(me.spd, 0, 0.1);
  } else me.spd = lerp(me.spd, 0, 0.1);

  // opponent movement
  const os = oppSpeed() * (G.tut ? 1.6 : 1); // the coach chases down every rally ball
  const op = G.oppPlan;
  if (G.phase === 'flight' && op && !op.out && G.t >= G.oppMoveAt) {
    const pt = op.useSmash ? op.smash.p : op.hit;
    if (pt) {
      if (!op.side) op.side = (pt.x <= opp.pos.x + 0.4 && pt.x + 0.95 < 8.5) || pt.x - 0.95 < -8.5 ? 'fh' : 'bh';
      moveTo(opp, pt.x + (op.side === 'fh' ? 0.95 : -0.95), Math.min(-1.5, pt.z - 0.1), os);
    }
  } else if (G.phase === 'flight' && G.lastHitter === 'o') {
    // recover to the baseline, or charge the net (serve and volley)
    const home = oppHome();
    moveTo(opp, -0.5, home, os * (home > -10 ? 0.85 : 0.6));
  } else opp.spd = lerp(opp.spd, 0, 0.1);

  // ready positions
  me.prep = G.armed ? 1 : 0;
  if (G.plan && G.plan.side) me.side = G.plan.side;
  else if (G.plan && G.plan.hit) me.side = G.plan.hit.x >= me.pos.x ? 'fh' : 'bh';
  if (op && op.side) opp.side = op.side;
  opp.prep = op && !op.out && (op.useSmash ? op.smash.t : op.t) - G.t < 0.7 ? 1 : 0;
}
