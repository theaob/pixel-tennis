/** Start screen, player picker, tour calendar, tutorial buttons, daily bonus, pro shop, pause and result screens. */
import { ROSTER, SHOP, CHALLENGES, ERAS } from '../config/data.js';
import { $, clamp, hex, show, hide } from '../core/util.js';
import { S, save, streakReward, myStats, setEra, tourOf, eraOpen } from '../core/save.js';
import { nextMatch, myRank, era, ranking } from '../core/tour.js';
import { TIMES, STYLE_NAMES, eraOf } from '../config/eras.js';
import { seasonYear } from '../config/tour.js';
import { ballM } from '../render/effects.js';
import { snd } from '../core/audio.js';
import { applyCourtLook } from '../render/court.js';
import { G, ST, isMatch } from '../game/state.js';
import { CB } from '../game/physics.js';
import { setMe } from '../game/players.js';
import { startMatch, startDemo } from '../game/match.js';
import { startTutorial, skipTutorial, initTutorialInput } from '../game/tutorial.js';
import { toast } from './feedback.js';
import { nationTag } from './flags.js';
import { openCalendar, initCalendar, surfTag, tierTag, evName, gTag } from './calendar.js';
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

/** Who you can pick: yourself (Pip), then the era's players, unlocked by beating them. */
const pickable = () => [ROSTER[0], ...era().players];

let pickI = 0;
function renderPick() {
  const list = pickable();
  const r = list[pickI % list.length];
  const own = S.unlocked.includes(r.id);
  $('cName').innerHTML = gTag(r) + r.n + nationTag(r);
  $('cType').textContent =
    (r.style ? STYLE_NAMES[r.style] : r.type) + (r.spin ? ' · extra spin' : '') + (r.d ? ' · ' + r.d : '');
  const a = $('ava');
  a.style.background = own ? hex(r.c) : '#8a8499';
  a.style.setProperty('--sk', own ? hex(r.skin) : '#5a5468');
  $('cBars').innerHTML = statBars(r);
  $('cLock').hidden = own;
  $('cLock').textContent = own ? '' : 'Beat ' + r.n + ' in a tournament to unlock';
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
  const nm = nextMatch();
  $('mEra').textContent = nm.era.short;
  $('mEraYr').textContent = seasonYear(S.tour.season, nm.era.year);
  $('mEvent').innerHTML = surfTag(nm.ev) + evName(nm.ev) + tierTag(nm.ev);
  $('mRound').textContent = nm.rname.name;
  $('dots').innerHTML = Array.from(
    { length: nm.tier.rounds },
    (_, i) => `<i class="${i < nm.round ? 'done' : i === nm.round ? 'now' : ''}"></i>`,
  ).join('');
  $('mOpp').innerHTML = nm.opp.full + nationTag(nm.opp);
  const c = CHALLENGES[S.ch.i];
  $('chName').textContent = 'Daily: ' + c.n;
  $('chTxt').textContent = S.ch.done ? '✓' : S.ch.prog + '/' + c.goal;
  show('menu');
}

function openPlayers() {
  pickI = Math.max(
    0,
    pickable().findIndex((r) => r.id === S.char),
  );
  $('mBest').textContent = S.best;
  $('streakTxt').textContent = 'Day ' + S.streak + ' streak';
  renderPick();
  hide('menu');
  show('players');
}

/* ---------- eras ---------- */

function erasRender() {
  $('eraList').innerHTML = TIMES.map((e, k) => {
    const t = tourOf(e.id);
    const open = eraOpen(e.id);
    const star = e.players[e.players.length - 1];
    const started = t && (t.season || t.ev || t.round || t.res.some(Boolean));
    let prog = open ? 'New' : `<b class="lk">Locked</b>Finish a season of the ${TIMES[k - 1].short}`;
    if (started) {
      const pts = t.res.reduce((a, r) => a + ((r && r.pts) || 0), 0);
      prog = 'Season ' + (t.season + 1) + ' · #' + ranking(e, t.season, pts).find((r) => r.me).rank;
    }
    const flags = e.players.map((p) => nationTag(p, { code: false })).join('');
    return `<button class="erab ${e.id === S.era ? 'on' : ''} ${open ? '' : 'lock'}" data-era="${e.id}" style="--eb:${hex(e.grade ? e.grade.tint : 0x3fe0a0)}">
      <b class="yr">${e.short}</b>
      <span class="et"><b>${e.n}</b> <small>from ${e.year}</small><small>${e.tag}</small>
      <small class="star">Star: ${star.n}${nationTag(star)}</small><span class="fl">${flags}</span></span>
      <span class="pg">${e.id === S.era ? '<b>Playing</b>' : ''}${prog}</span></button>`;
  }).join('');
}

function openEras() {
  erasRender();
  hide('menu');
  show('eras');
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

/** Apply the equipped kit and racket, and the next tournament's surface, to the scene and physics. */
export function applyLook() {
  ST.p = myStats();
  setMe();
  const nm = nextMatch();
  const c = nm.court;
  applyCourtLook(c);
  ballM.material.color.setHex(nm.era.ball);
  CB.rest = c.rest;
  CB.fric = c.fric;
}

/* ---------- result ---------- */

/**
 * Fill and show the result screen. lines = [[label, coins], ...];
 * out = what recordMatch() said (title, knocked out, ranking points).
 */
export function showResult(won, lines, unlocked, out) {
  const total = lines.reduce((a, l) => a + l[1], 0);
  const c = CHALLENGES[S.ch.i];
  const tm = G.tm;
  const over = out.title || out.out;
  const row = (k, v) => `<div class="row stat"><span>${k}</span><b>${v}</b></div>`;
  $('rTitle').textContent = out.title ? 'Champion!' : won ? 'Victory!' : 'Knocked out';
  $('result').classList.toggle('champ', out.title);
  $('rEvent').innerHTML = surfTag(tm.ev) + evName(tm.ev) + tierTag(tm.ev);
  $('rSub').innerHTML =
    tm.rname.name + ': ' + (won ? 'beat ' : 'lost to ') + G.opp.full + nationTag(G.opp) + ' · ' + G.pg + '–' + G.og;
  $('rLines').innerHTML =
    row('<span class="coin"></span>Coins', '+' + total) +
    (over
      ? row('Ranking points', '+' + out.pts) + row('World ranking', '#' + myRank())
      : row('Next', nextMatch().rname.name + ' · ' + nextMatch().opp.n + nationTag(nextMatch().opp))) +
    row('Longest rally', G.m.best) +
    row('Daily challenge', S.ch.done ? '✓' : S.ch.prog + '/' + c.goal) +
    (unlocked ? `<div class="row stat unlock"><span>New player unlocked</span><b>${unlocked}</b></div>` : '') +
    (out.newEra ? `<div class="row stat unlock"><span>Era complete! Unlocked</span><b>${out.newEra.n}</b></div>` : '');
  $('rNext').textContent = over ? 'NEXT EVENT' : 'PLAY ' + out.nextRound.name.toUpperCase();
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
    const n = pickable().length;
    pickI = (pickI + n - 1) % n;
    renderPick();
  };
  $('nextChar').onclick = () => {
    pickI = (pickI + 1) % pickable().length;
    renderPick();
  };
  $('eraBtn').onclick = () => {
    snd(660, 0.08);
    openEras();
  };
  $('eraList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-era]');
    if (!b) return;
    const to = eraOf(b.dataset.era);
    if (!eraOpen(to.id)) {
      toast('Finish a season of ' + TIMES[TIMES.indexOf(to) - 1].n + ' to unlock ' + to.n);
      return;
    }
    setEra(to.id);
    snd(880, 0.1);
    startDemo(); // the new era's look and a player from its tour behind the menu
    erasRender();
  });
  $('erasClose').onclick = () => {
    hide('eras');
    menu();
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
  initCalendar();
  $('tourBtn').onclick = openCalendar;
  $('calClose').onclick = () => {
    hide('cal');
    menu();
  };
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
  $('rCal').onclick = () => {
    hide('result');
    startDemo();
    openCalendar();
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
