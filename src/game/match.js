/** Match flow: starting matches and points, line calls, scoring and the end of a match. */
import { PTS, GAMES_TO_WIN, SHOT } from '../config/data.js';
import { $, clamp, show, hide } from '../core/util.js';
import { S, save } from '../core/save.js';
import { nextMatch, recordMatch } from '../core/tour.js';
import { nationTag } from '../ui/flags.js';
import { sfx, sfxAt, applause, setCourtVol, buzz } from '../core/audio.js';
import { ballM, mark, bounceFx, trailPos } from '../render/effects.js';
import { confetti } from '../render/bits.js';
import { court } from '../render/court.js';
import { banner, toast, coach } from '../ui/feedback.js';
import { hud, scoreNames } from '../ui/hud.js';
import { showResult, applyLook } from '../ui/screens.js';
import { G, ST, other, isMatch } from './state.js';
import { inBounds } from './physics.js';
import { me, opp, setMe, setOpp } from './players.js';
import { umpSay, umpCall } from './umpire.js';
import { cancelReplay } from './replay.js';
import { scoreCall } from './scoring.js';
import { addCh } from './progress.js';
import { tally } from '../core/achievements.js';
import { checkAchievements, matchFeats } from './achievements.js';
import { SW, HL, LW, R } from '../config/court.js';
import { clearTutorial, tutEvent } from './tutorial.js';

/** A bounce this close to a line (m) triggers the eagle eye replay. */
const CLOSE_CALL = 0.28;

/** Reset positions and per-point state for the next serve. */
export function setupPoint() {
  if (G.demo) G.server = G.server === 'p' ? 'o' : 'p';
  else G.server = G.gameServer;
  G.sgn = (G.pp + G.op) % 2 ? -1 : 1;
  const sg = G.sgn;
  if (G.server === 'p') {
    me.pos.set(sg * 0.9, 0, 12.4);
    opp.pos.set(-sg * 1.4, 0, -12.6);
  } else {
    opp.pos.set(-sg * 0.9, 0, -12.4);
    me.pos.set(sg * 2.4 - 0.95, 0, 12.3);
  }
  Object.assign(G, {
    phase: 'serveWait',
    serveAt: G.t + (G.demo ? 0.8 : 1.1),
    toss: null,
    plan: null,
    oppPlan: null,
    armed: null,
    spot: null,
    pContact: false,
    rally: 0,
    bounces: 0,
    lastHitter: null,
    incomingSuper: false,
    focus: false,
    ts: 1,
  });
  G.ball.v.set(0, 0, 0);
  G.ball.kind = '';
  G.ball.col = 0xffffff;
  G.close = null;
  G.replayAt = 0;
  G.path = [];
  trailPos.length = 0;
  $('focus').hidden = true;
  hud();
}

/** Start the next match on the tour calendar, on that tournament's surface. */
export function startMatch() {
  clearTutorial();
  G.demo = false;
  setCourtVol(1);
  G.mode = 'play';
  G.pp = G.op = G.pg = G.og = 0;
  G.tm = nextMatch();
  G.lv = G.tm.lv;
  G.opp = G.tm.opp;
  applyLook();
  ST.o = G.opp;
  setMe();
  setOpp(G.opp);
  G.pe = G.oe = 0;
  G.paused = false;
  G.gameServer = 'p';
  G.server = 'p';
  G.m = { coins: 0, hot: 0, supers: 0, best: 0, charged: 0 };
  ['hud', 'pad'].forEach(show);
  scoreNames(
    { name: ST.p.sb || ST.p.n.toUpperCase(), flag: nationTag(ST.p, { code: false }) },
    { name: G.opp.sb || G.opp.n.toUpperCase(), flag: nationTag(G.opp, { code: false }) },
  );
  ['menu', 'result', 'tutDone'].forEach(hide);
  setupPoint();
}

/** AI-vs-AI rally that plays behind the menu. */
export function startDemo() {
  clearTutorial();
  ballM.visible = true;
  hide('eagle');
  hide('ump');
  mark.visible = false;
  if (G.mode === 'replay') cancelReplay();
  G.demo = true;
  setCourtVol(0.3);
  G.mode = 'demo';
  G.pp = G.op = 0;
  G.lv = 4;
  const o = nextMatch().opp;
  applyLook();
  ST.o = o;
  setMe();
  setOpp(o);
  G.pe = G.oe = 0;
  ['hud', 'pad', 'coach', 'focus'].forEach(hide);
  setupPoint();
}

/** The ball's footprint overlaps a baseline or singles sideline (a white puff would vanish on the white paint). */
const onLine = (p) => Math.min(Math.abs(Math.abs(p.x) - SW), Math.abs(Math.abs(p.z) - HL)) < LW / 2 + R;

/** Ball bounced: first bounce decides in/out (and flags close calls), second ends the point. */
export function onBounce() {
  const b = G.ball;
  G.bounces++;
  const line = onLine(b.p);
  const hard = G.bounces === 1 && (b.kind === 'super' || b.col === SHOT.smash.col);
  bounceFx(b.p.x, b.p.z, G.bounces === 1 && !inBounds(b.p) ? 'out' : line ? 'line' : 'in', hard);
  sfxAt(court.name.toLowerCase(), b.p, { vol: clamp(0.4 + Math.abs(b.v.y) * 0.1, 0.4, 1.1) });
  if (line) sfxAt('line', b.p);
  if (G.bounces === 1) {
    const side = b.p.z > 0 ? 'p' : 'o';
    if (side === G.lastHitter) return endPoint(other(G.lastHitter), 'NET');
    const margin = Math.min(SW + 0.07 - Math.abs(b.p.x), HL + 0.07 - Math.abs(b.p.z));
    if (Math.abs(margin) < CLOSE_CALL && isMatch()) G.close = { p: b.p.clone(), margin, idx: G.path.length - 1 };
    if (!inBounds(b.p)) {
      if (!G.close && isMatch()) umpCall('OUT!');
      return endPoint(other(G.lastHitter), 'OUT');
    }
  } else endPoint(G.lastHitter, G.lastHitter === 'p' ? 'WINNER' : 'MISSED');
}

/**
 * Award the point to w ('p' | 'o'). txt is the reason: WINNER, MISSED, OUT or NET.
 * Updates score, then shows the banner and umpire call (after an eagle eye
 * replay if the bounce was close).
 */
export function endPoint(w, txt) {
  if (G.phase !== 'flight') return;
  G.phase = 'dead';
  G.plan = G.oppPlan = null;
  G.armed = null;
  G.spot = null;
  G.incomingSuper = false;
  G.nextAt = G.t + 1.6;
  if (G.focus) {
    G.focus = false;
    G.ts = 1;
    $('focus').hidden = true;
  }
  if (G.demo) return;
  if (G.tut) {
    if (w === 'o') tutEvent({ kind: G.lastHitter === 'o' ? 'miss' : 'out' });
    G.nextAt = G.t + 1.1;
    return;
  }

  G.m.best = Math.max(G.m.best, G.rally);
  if (G.rally > S.best) {
    S.best = G.rally;
    if (G.rally >= 5) toast('New best rally: ' + G.rally);
  }
  addCh('rally', G.rally);
  const decider = G.pp === 3 && G.op === 3;
  if (w === 'p') {
    if (decider) tally('deuce');
    G.pp++;
    G.m.coins += 3;
    G.pe = Math.min(1, G.pe + 0.1);
    if (G.lastPType === 'smash' && G.lastHitter === 'p') addCh('smash', 1);
    buzz(25);
  } else {
    G.op++;
    G.oe = Math.min(1, G.oe + 0.1);
    if (txt === 'MISSED' && S.hits < 40) coach('Fast ball! Tap a shot button early to swing');
  }

  const great = w === 'p' && (G.rally >= 8 || (G.lastHitter === 'p' && ['smash', 'super'].includes(G.lastPType)));
  let sound = w === 'p' ? 'point' : 'pointLost';
  let claps = great ? 0.8 : w === 'p' ? 0.45 : 0.25;
  let msg = txt === 'WINNER' ? 'WINNER!' : txt === 'MISSED' ? 'MISSED' : txt;
  let call;
  if (G.pp >= 4 || G.op >= 4) {
    const gw = G.pp >= 4 ? 'p' : 'o';
    if (gw === 'p') {
      G.pg++;
      if (G.op === 0) tally('love');
    } else G.og++;
    if (G.pg + G.og === 1) G.m.lostFirst = gw === 'o';
    sound = gw === 'p' ? 'game' : 'gameLost';
    claps = gw === 'p' ? 1 : 0.5;
    call = scoreCall(gw, G.pg >= GAMES_TO_WIN || G.og >= GAMES_TO_WIN);
    G.pp = G.op = 0;
    G.gameServer = other(G.gameServer);
    msg += ' · GAME ' + (gw === 'p' ? 'YOU' : G.opp.n.toUpperCase());
  } else if (G.pp === 3 && G.op === 3) {
    msg += ' · DEUCE! NEXT POINT WINS';
    call = scoreCall();
  } else {
    msg += ' · ' + PTS[G.pp] + '–' + PTS[G.op];
    call = scoreCall();
  }
  hud();
  save();
  checkAchievements();
  // sounds and celebration; after a close call they wait for the replay's verdict
  const react = () => {
    sfx(sound);
    applause(claps);
    if (sound === 'game') confetti(70);
  };
  if (G.close) {
    G.replayAt = G.t + 0.5;
    G.nextAt = 1e9; // replay.js sets the real time once it finishes
    G.pend = { msg, call, react };
    umpSay("Let's check!", 1300, false);
  } else {
    react();
    banner(msg);
    setTimeout(
      () => {
        if (G.mode === 'play' || G.mode === 'result') umpSay(call);
      },
      txt === 'OUT' || txt === 'NET' ? 950 : 300,
    );
  }
}

/**
 * Pay out, unlock the beaten opponent, move on through the draw (or to the
 * next tournament after a title or a loss) and show the result screen.
 */
export function finishMatch() {
  const won = G.pg > G.og;
  G.mode = 'result';
  const lines = [['Shots & points', G.m.coins]];
  let unlocked = null;
  const round = S.tour.round;
  const out = recordMatch(won);
  if (won) {
    lines.push([out.title ? 'Win + title bonus' : 'Win bonus', out.coins]);
    if (!S.unlocked.includes(G.opp.id)) {
      S.unlocked.push(G.opp.id);
      unlocked = G.opp.n;
    }
    S.wins++;
    addCh('win', 1);
  } else lines.push(['Good effort', 8]);
  const total = lines.reduce((a, l) => a + l[1], 0);
  S.coins += total;
  matchFeats({ won, lostGames: G.og, lostFirst: G.m.lostFirst, round, title: out.title });
  save();
  showResult(won, lines, unlocked, out, checkAchievements({ quiet: true }));
  sfx(out.title ? 'title' : won ? 'win' : 'lose');
  applause(won ? 1 : 0.4);
  if (won) confetti(out.title ? 300 : 160);
}
