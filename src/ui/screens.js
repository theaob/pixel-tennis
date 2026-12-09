/** Start screen, player picker, tutorial buttons, daily bonus, pro shop, pause and result screens. */
import { ROSTER, TOUR, SHOP, COURTS, CHALLENGES, ERAS } from '../config/data.js';
import { $, clamp, hex, show, hide } from '../core/util.js';
import { S, save, oppFor, streakReward, myStats } from '../core/save.js';
import { snd } from '../core/audio.js';
import { applyCourtLook } from '../render/court.js';
import { G, ST, isMatch } from '../game/state.js';
import { CB } from '../game/physics.js';
import { setMe } from '../game/players.js';
import { startMatch, startDemo } from '../game/match.js';
import { startTutorial, skipTutorial, initTutorialInput } from '../game/tutorial.js';
import { toast } from './feedback.js';
import { nationTag } from './flags.js';
import logoUrl from '../assets/logo-anim.png';

/* ---------- player picker ---------- */

/** Stat bars for the picker; 0.75 -> empty, 1.35 -> full. */
function statBars(r) {
  const f = (v) => clamp((v - 0.75) / 0.6, 0.08, 1) * 100;
  return [
    ['Speed', r.spd],
    ['Power', r.pow],
    ['Control', r.ctl],
    ['Reach', r.rch],
  ]
    .map(([n, v]) => `<span>${n}</span><i style="--w:${f(v)}%"></i>`)
    .join('');
}

let pickI = 0;
function renderPick() {
  const r = ROSTER[pickI];
  const own = S.unlocked.includes(r.id);
  $('cName').innerHTML = r.n + nationTag(r);
  $('cType').textContent = r.type + (r.spin ? ' · extra spin' : '');
  const a = $('ava');
  a.style.background = own ? hex(r.c) : '#8a8499';
  a.style.setProperty('--sk', own ? hex(r.skin) : '#5a5468');
  $('cBars').innerHTML = statBars(r);
  const ti = TOUR.findIndex((t) => t.id === r.id);
  $('cLock').hidden = own;
  $('cLock').textContent = own ? '' : 'Beat ' + r.n + ' on the world tour (match ' + (ti + 1) + ') to unlock';
  $('playersOk').textContent = own ? 'DONE' : 'BACK';
  if (own && S.char !== r.id) {
    S.char = r.id;
    save();
    ST.p = myStats();
    setMe();
  }
}

/* ---------- start screen ---------- */

/** Show the start screen: logo on top, the demo rally behind, play and a few buttons below. */
export function menu() {
  $('mCoins').textContent = S.coins;
  const lap = S.stage % TOUR.length;
  $('mStage').textContent = lap + 1 + '/' + TOUR.length;
  $('dots').innerHTML = TOUR.map((_, i) => `<i class="${i < lap ? 'done' : i === lap ? 'now' : ''}"></i>`).join('');
  const o = oppFor(S.stage);
  $('mOpp').innerHTML = o.full + nationTag(o);
  const c = CHALLENGES[S.ch.i];
  $('chName').textContent = 'Daily: ' + c.n;
  $('chTxt').textContent = S.ch.done ? '✓' : S.ch.prog + '/' + c.goal;
  show('menu');
}

function openPlayers() {
  pickI = Math.max(
    0,
    ROSTER.findIndex((r) => r.id === S.char),
  );
  $('mBest').textContent = S.best;
  $('streakTxt').textContent = 'Day ' + S.streak + ' streak';
  renderPick();
  hide('menu');
  show('players');
}

/* ---------- daily bonus ---------- */

function weekHTML() {
  const n = S.streak;
  const start = Math.max(1, n - ((n - 1) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = start + i;
    return `<div class="${d < n ? 'got' : d === n ? 'today' : ''}"><b>D${d}</b>+${streakReward(d)}</div>`;
  }).join('');
}

/** Show the streak panel. amt = coins just paid, or null when opened from the menu. */
export function dailyPanel(amt) {
  $('dailyMsg').textContent =
    S.streak > 1 ? `You're on a ${S.streak}-day streak!` : 'Welcome! Play every day to grow your streak.';
  $('week').innerHTML = weekHTML();
  $('dailyAmt').textContent = amt == null ? 'Collected' : '+' + amt;
  $('dailyNext').textContent =
    `Come back tomorrow for +${streakReward(S.streak + 1)}. Miss a day and the streak resets.`;
  $('dailyOk').textContent = amt == null ? 'OK' : 'COLLECT';
  show('daily');
}

/* ---------- pro shop ---------- */

/**
 * Power, spin and control bars for a racket card. A standard frame (1.0)
 * sits at half, marked by a tick; 0.8 is near empty, 1.4 full.
 */
export function racketBars(k) {
  const f = (v) => Math.round(clamp((v - 0.6) / 0.8, 0.06, 1) * 100);
  const cls = (v) => (v > 1.001 ? 'up' : v < 0.999 ? 'dn' : '');
  return `<span class="rbars">${[
    ['PWR', k.pow],
    ['SPN', k.spin],
    ['CTL', k.ctl],
  ]
    .map(([n, v]) => `<span>${n}</span><i class="${cls(v)}" style="--w:${f(v)}%"></i>`)
    .join('')}</span>`;
}

function shopRender() {
  $('sCoins').textContent = S.coins;
  const sec = [
    ['shirt', 'Kits'],
    ['racket', 'Rackets'],
    ['court', 'Courts'],
  ];
  const card = (i) => {
    const k = i.kind;
    const rk = k === 'racket';
    const own = S.owned.includes(i.id);
    const eq = S.eq[k] === i.id;
    const can = S.coins >= i.cost;
    const note = eq ? 'Equipped' : own ? (!rk && i.d) || 'Tap to equip' : '<span class="coin"></span>' + i.cost;
    const sub = rk ? `<small class="rty">${i.d}</small>` : '';
    return `<button class="item ${rk ? 'rk' : ''} ${eq ? 'eq' : ''} ${!own && !can ? 'locked' : ''}" data-id="${i.id}"><span class="sw" style="background:${hex(i.c)}"></span><span class="nm">${i.name}${sub}<small>${note}</small></span>${rk ? racketBars(i) : ''}</button>`;
  };
  const grid = (list) => `<div class="items">${list.map(card).join('')}</div>`;
  const of = (k) => SHOP.filter((i) => i.kind === k);
  // rackets are grouped by era, oldest first
  const body = (k) =>
    k === 'racket'
      ? ERAS.map((e, n) => `<h4 class="era">${e}</h4>` + grid(of(k).filter((i) => i.era === n))).join('')
      : grid(of(k));
  $('shopList').innerHTML = sec.map(([k, t]) => `<div class="shopsec"><h3>${t}</h3>${body(k)}</div>`).join('');
}

/** Apply equipped kit, racket and court to the scene and physics. */
export function applyLook() {
  ST.p = myStats();
  setMe();
  const c = COURTS[S.eq.court];
  applyCourtLook(c);
  CB.rest = c.rest;
  CB.fric = c.fric;
}

/* ---------- result ---------- */

/** Fill and show the result screen. lines = [[label, coins], ...]. */
export function showResult(won, lines, unlocked) {
  const total = lines.reduce((a, l) => a + l[1], 0);
  const c = CHALLENGES[S.ch.i];
  const row = (k, v) => `<div class="row stat"><span>${k}</span><b>${v}</b></div>`;
  $('rTitle').textContent = won ? 'Victory!' : 'So close!';
  $('rSub').innerHTML =
    (won ? 'You beat ' : 'You lost to ') + G.opp.full + nationTag(G.opp) + ' · ' + G.pg + '–' + G.og;
  $('rLines').innerHTML =
    row('<span class="coin"></span>Coins', '+' + total) +
    row('Longest rally', G.m.best) +
    row('Daily challenge', S.ch.done ? '✓' : S.ch.prog + '/' + c.goal) +
    (unlocked ? `<div class="row stat unlock"><span>New player unlocked</span><b>${unlocked}</b></div>` : '');
  $('rNext').textContent = won ? 'NEXT MATCH' : 'REMATCH';
  ['hud', 'pad', 'coach', 'focus'].forEach(hide);
  show('result');
}

/* ---------- pause ---------- */

const onOff = (v) => (v ? 'on' : 'off');
const moveLbl = () => 'Move: ' + (S.auto ? 'auto' : 'stick');
const voiceLbl = () => 'Umpire voice: ' + onOff(S.voice);
const soundLbl = () => 'Sound: ' + onOff(S.sound);

function openPause() {
  G.paused = true;
  $('soundBtn').textContent = soundLbl();
  $('moveBtn').textContent = moveLbl();
  $('voiceBtn').textContent = voiceLbl();
  show('pause');
}

/* ---------- wiring ---------- */

const openShop = () => {
  hide('menu');
  shopRender();
  show('shop');
};

/** Attach all screen button handlers. Call once at boot. */
export function initScreens() {
  $('logo').style.backgroundImage = `url(${logoUrl})`;
  $('shopList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    const it = SHOP.find((i) => i.id === b.dataset.id);
    if (!S.owned.includes(it.id)) {
      if (S.coins < it.cost) {
        toast('Need ' + (it.cost - S.coins) + ' more coins');
        return;
      }
      S.coins -= it.cost;
      S.owned.push(it.id);
      snd(880, 0.12);
    }
    S.eq[it.kind] = it.id;
    save();
    applyLook();
    shopRender();
  });

  $('prevChar').onclick = () => {
    pickI = (pickI + ROSTER.length - 1) % ROSTER.length;
    renderPick();
  };
  $('nextChar').onclick = () => {
    pickI = (pickI + 1) % ROSTER.length;
    renderPick();
  };
  $('playerBtn').onclick = openPlayers;
  $('playersOk').onclick = () => {
    hide('players');
    menu();
  };
  $('playBtn').onclick = () => {
    snd(660, 0.08);
    // first match: play the tutorial first (it has a skip button)
    if (!S.seenTut) startTutorial('play');
    else startMatch();
  };
  $('helpBtn').onclick = () => {
    snd(660, 0.08);
    startTutorial('menu');
  };
  $('tutSkip').onclick = skipTutorial;
  $('tutGo').onclick = () => {
    hide('tutDone');
    startMatch();
  };
  $('tutMenu').onclick = () => {
    hide('tutDone');
    startDemo();
    menu();
  };
  $('tutAgain').onclick = () => {
    hide('tutDone');
    startTutorial('menu');
  };
  initTutorialInput();
  $('shopBtn').onclick = openShop;
  $('shopClose').onclick = () => {
    hide('shop');
    menu();
  };
  $('dailyOk').onclick = () => {
    hide('daily');
    menu();
  };
  $('rNext').onclick = () => {
    hide('result');
    startMatch();
  };
  $('rMenu').onclick = () => {
    hide('result');
    startDemo();
    menu();
  };

  $('pauseBtn').onclick = openPause;
  $('resumeBtn').onclick = () => {
    G.paused = false;
    hide('pause');
  };
  $('voiceBtn').onclick = () => {
    S.voice = !S.voice;
    save();
    $('voiceBtn').textContent = voiceLbl();
  };
  $('soundBtn').onclick = () => {
    S.sound = !S.sound;
    save();
    $('soundBtn').textContent = soundLbl();
  };
  $('moveBtn').onclick = () => {
    S.auto = !S.auto;
    save();
    $('moveBtn').textContent = moveLbl();
  };
  $('quitBtn').onclick = () => {
    hide('pause');
    G.paused = false;
    startDemo();
    menu();
  };
  // auto-pause when the app goes to the background
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isMatch() && !G.paused) openPause();
  });
}
