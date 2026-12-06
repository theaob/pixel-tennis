/** Menu, player picker, how-to-play, daily bonus, pro shop, pause and result screens. */
import { ROSTER, TOUR, SHOP, COURTS, CHALLENGES } from '../config/data.js';
import { $, clamp, hex, show, hide } from '../core/util.js';
import { S, save, oppFor, streakReward } from '../core/save.js';
import { snd } from '../core/audio.js';
import { applyCourtLook } from '../render/court.js';
import { G, ST, isMatch } from '../game/state.js';
import { CB } from '../game/physics.js';
import { setMe } from '../game/players.js';
import { startMatch, startDemo } from '../game/match.js';
import { toast } from './feedback.js';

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
  $('cName').textContent = r.n;
  $('cType').textContent = r.type + (r.spin ? ' · extra spin' : '');
  const a = $('ava');
  a.style.background = own ? hex(r.c) : '#8a8499';
  a.style.setProperty('--sk', own ? hex(r.skin) : '#5a5468');
  $('cBars').innerHTML = statBars(r);
  const ti = TOUR.findIndex((t) => t.id === r.id);
  $('cLock').hidden = own;
  $('cLock').textContent = own ? '' : 'Beat ' + r.n + ' on the world tour (match ' + (ti + 1) + ') to unlock';
  $('playBtn').disabled = !own;
  $('playBtn').textContent = own ? 'PLAY' : 'LOCKED';
  if (own && S.char !== r.id) {
    S.char = r.id;
    save();
    ST.p = r;
    setMe();
  }
}

/* ---------- main menu ---------- */

export function menu() {
  $('mCoins').textContent = S.coins;
  $('mBest').textContent = S.best;
  const st = S.stage;
  const lap = st % TOUR.length;
  const o = oppFor(st);
  $('mStage').textContent =
    (st >= TOUR.length ? 'World tour, lap ' + (Math.floor(st / TOUR.length) + 1) : 'World tour') +
    ' · match ' +
    (lap + 1) +
    ' of ' +
    TOUR.length;
  $('dots').innerHTML = TOUR.map((_, i) => `<i class="${i < lap ? 'done' : i === lap ? 'now' : ''}"></i>`).join('');
  $('mOpp').textContent = o.full;
  $('mOppType').textContent = '(' + o.type + ')';
  const c = CHALLENGES[S.ch.i];
  $('chName').textContent = c.n;
  $('chBar').style.width = (S.ch.prog / c.goal) * 100 + '%';
  $('chTxt').textContent = S.ch.done ? 'done' : S.ch.prog + ' / ' + c.goal;
  $('chReward').textContent = S.ch.done ? 'Claimed' : '+100 coins';
  $('streakBtn').textContent = 'Day ' + S.streak;
  pickI = Math.max(
    0,
    ROSTER.findIndex((r) => r.id === S.char),
  );
  renderPick();
  show('menu');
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

function shopRender() {
  $('sCoins').textContent = S.coins;
  const sec = [
    ['shirt', 'Kits'],
    ['racket', 'Rackets'],
    ['court', 'Courts'],
  ];
  $('shopList').innerHTML = sec
    .map(
      ([k, t]) =>
        `<div class="shopsec"><h3>${t}</h3><div class="items">${SHOP.filter((i) => i.kind === k)
          .map((i) => {
            const own = S.owned.includes(i.id);
            const eq = S.eq[k] === i.id;
            const can = S.coins >= i.cost;
            return `<button class="item ${eq ? 'eq' : ''} ${!own && !can ? 'locked' : ''}" data-id="${i.id}"><span class="sw" style="background:${hex(i.c)}"></span><span>${i.name}<small>${eq ? 'Equipped' : own ? i.d || 'Tap to equip' : '<span class="coin"></span>' + i.cost}</small></span></button>`;
          })
          .join('')}</div></div>`,
    )
    .join('');
}

/** Apply equipped kit, racket and court to the scene and physics. */
export function applyLook() {
  setMe();
  const c = COURTS[S.eq.court];
  applyCourtLook(c);
  CB.rest = c.rest;
  CB.fric = c.fric;
}

/* ---------- result ---------- */

/** Fill and show the result screen. lines = [[label, coins], ...]. */
export function showResult(won, lines, unlocked) {
  $('rTitle').textContent = won ? 'Victory!' : 'So close!';
  $('rSub').textContent = (won ? 'You beat ' : 'You lost to ') + G.opp.full + ', ' + G.pg + '–' + G.og + ' in games';
  $('rLines').innerHTML =
    lines.map((l) => `<div class="row stat"><span>${l[0]}</span><b>+${l[1]}</b></div>`).join('') +
    `<div class="row stat"><span>Hot shots</span><b>${G.m.hot}</b></div><div class="row stat"><span>Super shots</span><b>${G.m.supers}</b></div><div class="row stat"><span>Longest rally</span><b>${G.m.best}</b></div>` +
    (unlocked
      ? `<div class="row stat" style="color:#b0204f"><span>New player unlocked</span><b>${unlocked}</b></div>`
      : '');
  $('rNext').textContent = won ? 'NEXT MATCH' : 'REMATCH';
  const c = CHALLENGES[S.ch.i];
  $('rChName').textContent = c.n + (S.ch.done ? ' (done)' : '');
  $('rChBar').style.width = (S.ch.prog / c.goal) * 100 + '%';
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
  shopRender();
  show('shop');
};

/** Attach all screen button handlers. Call once at boot. */
export function initScreens() {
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
  $('playBtn').onclick = () => {
    snd(660, 0.08);
    if (!S.seenHelp) {
      // first match: show how to play first
      S.seenHelp = true;
      save();
      hide('menu');
      show('help');
      $('helpOk').dataset.next = 'play';
      return;
    }
    startMatch();
  };
  $('helpBtn').onclick = () => {
    hide('menu');
    show('help');
    $('helpOk').dataset.next = 'menu';
  };
  $('helpOk').onclick = () => {
    hide('help');
    if ($('helpOk').dataset.next === 'play') startMatch();
    else menu();
  };
  $('shopBtn').onclick = openShop;
  $('rShop').onclick = openShop;
  $('shopClose').onclick = () => {
    hide('shop');
    if (G.mode !== 'result') menu();
  };
  $('streakBtn').onclick = () => dailyPanel(null);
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
