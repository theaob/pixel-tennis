/**
 * Live match state. One shared mutable object `G`, plus the two players' stats in `ST`.
 *
 * Modes: 'demo' (AI vs AI behind the menu), 'play' (a match), 'replay' (eagle eye),
 * 'result' (match over screen).
 * Point phases: 'serveWait' -> 'flight' -> 'dead' -> next point.
 * Sides: 'p' is the player (near court, +z), 'o' the opponent (far court, -z).
 */
import * as THREE from 'three';
import { ROSTER } from '../config/data.js';

const V3 = THREE.Vector3;

export const G = {
  mode: 'demo',
  demo: true,
  tut: false, // interactive tutorial (mode 'play', nothing scored; see game/tutorial.js)
  t: 0, // simulation clock (s)
  ts: 1, // time scale (slow motion while aiming a super)
  paused: false,

  // score
  pp: 0, // player points in this game (0..3, 4 = game)
  op: 0, // opponent points
  pg: 0, // player games
  og: 0, // opponent games
  lv: 0, // difficulty level (tour stage)
  opp: null, // opponent roster entry for this match
  gameServer: 'p', // who serves this game

  ball: {
    p: new V3(0, 1, 10),
    v: new V3(),
    g: 1,
    ax: 0,
    rest: 0.66,
    fx: 0.88,
    fz: 0.88,
    netHit: false,
    kind: '',
    col: 0xffffff,
  },

  // point flow
  phase: 'serveWait',
  server: 'p',
  sgn: 1, // +1 deuce court, -1 ad court
  toss: null, // { t0 } while the serve toss is in the air
  serveAt: 0, // when the AI tosses
  nextAt: 0, // when the next point starts after a dead ball
  lastHitter: null,
  bounces: 0,
  rally: 0,
  lastPType: '', // player's last shot type (for smash challenge)

  // predictions (see physics.planFor)
  plan: null, // where the incoming ball can be hit by the player
  oppPlan: null, // where the opponent will hit the player's ball
  oppMoveAt: 0, // AI reaction delay
  aiIntent: null, // AI's chosen next shot { type, charge }

  // player shot state
  pContact: false, // player already hit (or missed) this ball
  armed: null, // { type, t0 } a charging shot
  spot: null, // hot/star spot { type, x, z }
  pe: 0, // player super meter 0..1
  oe: 0, // opponent super meter
  focus: false, // aiming a super (slow motion)
  focusReal: 0, // real seconds spent in focus
  aim: new V3(0, 0, -9), // super aim point
  incomingSuper: false,

  // close-call replay
  path: [], // ball positions this point, sampled every tick
  close: null, // { p, margin, idx } a bounce close to the line
  replayAt: 0,
  pend: null, // { msg, call } announced after the replay

  shake: 0, // camera shake timer
  m: { coins: 0, hot: 0, supers: 0, best: 0, charged: 0 }, // match stats for the result screen
};

/** Player (p) and opponent (o) roster entries in the current match. */
export const ST = { p: ROSTER[0], o: ROSTER[1] };

export const other = (w) => (w === 'p' ? 'o' : 'p');
/** True during a real match or the tutorial (not the menu demo or a replay). */
export const isMatch = () => G.mode === 'play' && !G.demo;
/** The ball is coming to the player and they have not hit it yet. */
export const ballIncoming = () => G.phase === 'flight' && G.lastHitter === 'o' && !G.pContact;
