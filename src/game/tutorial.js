/**
 * Interactive tutorial. Runs a match-like mode (G.mode 'play', G.tut true) on the
 * normal court: a coach feeds balls and the player works through the drills in
 * config/tutorial.js. Nothing is scored. In most drills the coach never returns the
 * ball, so each rep is one feed (or one serve) and one shot; in a rally drill the
 * coach keeps returning until the step is passed or the ball dies.
 */
import { SHOT, PAD_SHOTS } from '../config/data.js';
import { TUT_STEPS, TUT_SHOTS, TUT_EACH, tutProgress, tutApply } from '../config/tutorial.js';
import { $, rnd, hex, show, hide } from '../core/util.js';
import { S, save, charOf, myStats } from '../core/save.js';
import { tally } from '../core/achievements.js';
import { sfx, buzz, setCourtVol } from '../core/audio.js';
import { FIT } from '../render/camera.js';
import { judge } from '../ui/feedback.js';
import { G, ST } from './state.js';
import { checkAchievements } from './achievements.js';
import { me, opp, setMe, setOpp } from './players.js';
import { launch, hitSound } from './hitting.js';
import { hitFx } from '../render/effects.js';
import { setupPoint, startMatch, startDemo } from './match.js';
import { menu } from '../ui/screens.js';

/** Extra wait before the first feed of a step, so there is time to read. */
const READ_TIME = 1.6;
/** Flight time of the coach's tutorial super (a real one is 0.5 s). */
const SUPER_T = 0.85;

/** Live tutorial state: progress in the current step, where to go after, input style. */
const T = { prog: null, from: 'menu', kb: false, fresh: true, msgTimer: 0 };

const step = () => TUT_STEPS[T.prog.i];

/* ---------- card ---------- */

/** How many times shot t has counted in the four-shots rally. */
const hits = (t) => T.prog.st.hits[t] || 0;

function renderPips() {
  const s = step();
  if (s.id === 'shots') {
    $('tutPips').innerHTML = TUT_SHOTS.map((t) => {
      const n = hits(t);
      const dots = Array.from({ length: TUT_EACH }, (_, k) => `<b class="${k < n ? 'on' : ''}"></b>`).join('');
      return `<i class="chip ${n >= TUT_EACH ? 'on' : ''}" style="--c:${hex(SHOT[t].col)}">${t.toUpperCase()}${dots}</i>`;
    }).join('');
  } else
    $('tutPips').innerHTML = Array.from(
      { length: s.need },
      (_, k) => `<i class="${k < T.prog.n ? 'on' : ''}"></i>`,
    ).join('');
  // pulse the shot buttons still to try
  document.querySelectorAll('.sb[data-s]').forEach((b) => {
    b.classList.toggle('try', s.id === 'shots' && TUT_SHOTS.includes(b.dataset.s) && hits(b.dataset.s) < TUT_EACH);
  });
}

function renderCard() {
  const s = step();
  $('tutStep').textContent = T.prog.i + 1 + '/' + TUT_STEPS.length;
  $('tutTitle').textContent = s.title;
  $('tutTxt').textContent = T.kb && s.keys ? s.keys : s.touch;
  renderPips();
  const c = $('tut');
  c.classList.remove('go');
  void c.offsetWidth;
  c.classList.add('go');
}

/** Short line under the instruction: praise (good) or a hint. */
function say(msg, good) {
  const m = $('tutMsg');
  m.textContent = msg;
  m.className = good ? 'good' : 'bad';
  clearTimeout(T.msgTimer);
  T.msgTimer = setTimeout(() => (m.textContent = ''), 2600);
}

/* ---------- flow ---------- */

/** Set up the next rep: the player serves or the coach gets ready to feed. */
function nextRep() {
  const s = step();
  G.gameServer = s.server || 'o';
  setupPoint();
  G.pe = s.fullMeter ? 1 : 0;
  if (s.atNet) me.pos.set(0.9, 0, 5.6);
  if (T.fresh) G.serveAt += READ_TIME;
  T.fresh = false;
}

/** Jump to lesson i (also handy from the dev console: pixelRally.tutStep(5)). */
export function beginStep(i) {
  T.prog = tutProgress(i);
  T.fresh = true;
  renderCard();
  nextRep();
}

/** Start the tutorial. from = 'play' (first match) or 'menu' (Help button). */
export function startTutorial(from = 'menu') {
  T.from = from;
  T.kb = matchMedia('(hover: hover) and (pointer: fine)').matches;
  S.seenTut = true;
  save();
  G.demo = false;
  setCourtVol(1);
  G.tut = true;
  G.mode = 'play';
  G.paused = false;
  G.pp = G.op = G.pg = G.og = 0;
  G.lv = 0;
  G.m = { coins: 0, hot: 0, supers: 0, best: 0, charged: 0 };
  const coach = Object.assign({}, charOf('lou'), { n: 'Coach', full: 'Coach' });
  G.opp = coach;
  ST.p = myStats();
  ST.o = coach;
  setMe();
  setOpp(coach);
  ['menu', 'result', 'tutDone'].forEach(hide);
  ['hud', 'pad', 'tut'].forEach(show);
  $('hud').classList.add('tut');
  FIT.on = false; // the card changes the space above the court
  beginStep(0);
}

/** Leave tutorial mode (called by startMatch / startDemo too). */
export function clearTutorial() {
  if (!G.tut) return;
  G.tut = false;
  hide('tut');
  $('hud').classList.remove('tut');
  document.querySelectorAll('.sb.try').forEach((b) => b.classList.remove('try'));
  clearTimeout(T.msgTimer);
  FIT.on = false;
}

function finish() {
  clearTutorial();
  G.mode = 'result'; // freeze the simulation behind the card
  ['hud', 'pad', 'coach', 'focus'].forEach(hide);
  $('tutGo').textContent = T.from === 'play' ? 'PLAY MATCH' : 'PLAY A MATCH';
  show('tutDone');
  sfx('win');
  tally('tut');
  checkAchievements();
}

/** Called by tick() when a rep's ball is dead: move on to the next rep or step. */
export function tutNext() {
  if (T.prog.n < step().need) return nextRep();
  if (T.prog.i + 1 >= TUT_STEPS.length) return finish();
  beginStep(T.prog.i + 1);
}

/** Skip button: straight to the match (first launch) or back to the menu. */
export function skipTutorial() {
  if (T.from === 'play') startMatch();
  else {
    startDemo();
    menu();
  }
}

/** Something happened that a drill may care about (see config/tutorial.js). */
export function tutEvent(e) {
  if (!G.tut) return;
  const r = tutApply(T.prog, e);
  if (r === 'done' || r === 'rep') {
    renderPips();
    const msg =
      step().id === 'shots' ? e.type.toUpperCase() + ' ' + hits(e.type) + '/' + TUT_EACH : T.prog.n + '/' + step().need;
    say(r === 'done' ? 'Great! ✓' : 'Nice! ' + msg, true);
    sfx(r === 'done' ? 'bonus' : 'good');
    if (r === 'done') {
      judge('LESSON DONE!', '#3fe0a0');
      buzz(25);
    }
  } else if (r) say(r, false);
}

/* ---------- the coach's feeds ---------- */

/** True while the coach should keep returning the player's shots. */
export function tutRally() {
  const s = step();
  return !!(G.tut && s.rally && T.prog.n < s.need);
}

/** A friendly ball to somewhere near the player. */
function feedNormal() {
  const side = Math.random() < 0.5 ? -1 : 1;
  const tx = Math.max(-3.4, Math.min(3.4, me.pos.x + side * rnd(0.6, 2)));
  launch('o', tx, rnd(9, 10.6), 1.45, SHOT.top);
}

/** Hit effect and sound for a coach's ball. */
function coachHit(type) {
  hitFx(G.ball.p, SHOT[type].col, type === 'super' ? 2 : 0.3, 1);
  hitSound(type, G.ball.p, 0.3);
}

/** Rally drill: the coach reaches the player's ball and sends back an easy one. */
export function tutReturn() {
  const pl = G.oppPlan; // consumed
  G.oppPlan = null;
  if (!pl || pl.out || !tutRally()) return; // out balls and the last ball are let go
  opp.swingT = 0;
  opp.anim = pl.side || 'fh';
  feedNormal();
  coachHit('top');
}

/** The coach hits the tutorial ball for this step (instead of a serve). */
export function tutFeed() {
  const kind = step().feed || 'normal';
  const side = Math.random() < 0.5 ? -1 : 1;
  if (kind === 'super') {
    launch('o', side * rnd(1.5, 2.8), rnd(9, 10.5), SUPER_T, SHOT.super, { kind: 'super' });
    G.incomingSuper = true;
    G.shake = 0.3;
    judge('INCOMING SUPER!', '#ff4f8b');
  } else if (kind === 'high') {
    launch('o', rnd(-1, 1.5), rnd(8.5, 9.5), 1.5, SHOT.lob);
  } else if (kind === 'hot') {
    const t = Math.random() < 0.5 ? 'top' : 'slice';
    launch('o', rnd(-1.5, 1.5), rnd(7.5, 9), SHOT[t].T * 1.3, SHOT[t]);
  } else feedNormal();
  coachHit(kind === 'super' ? 'super' : kind === 'high' ? 'lob' : 'top');

  const pl = G.plan;
  if (pl && !pl.out) {
    if (kind === 'high' && pl.smash) G.spot = { type: 'smash', x: pl.smash.p.x, z: pl.smash.p.z };
    else if (kind === 'hot' && pl.hit)
      G.spot = { type: PAD_SHOTS[(Math.random() * PAD_SHOTS.length) | 0], x: pl.hit.x, z: pl.hit.z };
  }
}

/* ---------- input style ---------- */

/** Show keyboard or touch instructions, following whatever the player last used. */
export function initTutorialInput() {
  const set = (kb) => {
    if (T.kb === kb) return;
    T.kb = kb;
    if (G.tut) renderCard();
  };
  addEventListener('keydown', () => set(true));
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') set(false);
  });
}
