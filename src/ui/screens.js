/** Start screen, player picker, tour calendar, tutorial buttons, daily bonus, pro shop, pause and result screens. */
import { SHOP, CHALLENGES, ERAS } from '../config/data.js';
import { $, clamp, hex, show, hide } from '../core/util.js';
import { S, save, charOf, streakReward, myStats, setEra, tourOf, eraOpen } from '../core/save.js';
import { nextMatch, myRank, era, ranking } from '../core/tour.js';
import { TIMES, STYLE_NAMES, eraOf } from '../config/eras.js';
import { seasonYear } from '../config/tour.js';
import { ballM } from '../render/effects.js';
import { sfx } from '../core/audio.js';
import { applyCourtLook } from '../render/court.js';
import { G, ST, isMatch } from '../game/state.js';
import { CB } from '../game/physics.js';
import { setMe } from '../game/players.js';
import { startMatch, startDemo } from '../game/match.js';
import { startTutorial, skipTutorial, initTutorialInput } from '../game/tutorial.js';
import { toast } from './feedback.js';
import { initCustom, openCustom } from './custom.js';
import { nationTag } from './flags.js';
import { setAccent } from './skin.js';
import { icon, itemUrl } from './icons.js';
import { portrait } from './portrait.js';
import { initAchievementScreen } from './achievements.js';
import { earnedCount } from '../core/achievements.js';
import { ACHIEVEMENTS } from '../config/achievements.js';
import { checkAchievements } from '../game/achievements.js';
import { openCalendar, initCalendar, surfTag, tierTag, evName } from './calendar.js';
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

/** Who you can pick: your own player (Pip until you change them), then the era's players, unlocked by beating them. */
const pickable = () => [charOf('pip'), ...era().players];

let pickId = 'pip';
function renderPick() {
  const list = pickable();
  const r = list.find((p) => p.id === pickId) || list[0];
  const own = S.unlocked.includes(r.id);
  if (own && S.char !== r.id) {
    S.char = r.id;
    save();
    ST.p = myStats();
    setMe();
  }
  $('cName').innerHTML = r.n + nationTag(r);
  $('cType').textContent =
    (r.style ? STYLE_NAMES[r.style] : r.type) + (r.spin ? ' · extra spin' : '') + (r.d ? '. ' + r.d : '');
  $('ava').innerHTML = portrait(r, { locked: !own });
  $('cBars').innerHTML = statBars(r);
  $('cLock').classList.toggle('own', own);
  $('cLock').innerHTML = own ? icon('check') + 'Playing as ' + r.n : icon('lock') + 'Beat them on tour to unlock';
  $('customBtn').hidden = r.id !== 'pip';
  $('faces').innerHTML = list
    .map((p) => {
      const has = S.unlocked.includes(p.id);
      const cls = [p === r ? 'on' : '', has ? '' : 'locked'].join(' ');
      return `<button class="${cls}" data-pick="${p.id}" aria-label="${p.n}">${portrait(p, { locked: !has })}${has ? '' : icon('lock')}</button>`;
    })
    .join('');
}

/* ---------- start screen ---------- */

/** Show the start screen: logo on top, the demo rally behind, play and a few buttons below. */
export function menu() {
  $('mCoins').textContent = S.coins;
  $('mAch').textContent = earnedCount() + '/' + ACHIEVEMENTS.length;
  const nm = nextMatch();
  $('mEra').textContent = nm.era.short;
  $('mEraYr').textContent = seasonYear(S.tour.season, nm.era.year);
  $('mEvent').innerHTML = surfTag(nm.ev) + evName(nm.ev) + tierTag(nm.ev);
  $('mRound').textContent = nm.rname.name;
  $('dots').innerHTML = Array.from(
    { length: nm.tier.rounds },
    (_, i) => `<i class="${i < nm.round ? 'done' : i === nm.round ? 'now' : ''}"></i>`,
  ).join('');
  const mine = charOf(S.char);
  $('mMe').textContent = mine.n;
  $('mMeFace').innerHTML = portrait(mine);
  $('mOpp').textContent = nm.opp.full;
  $('mOppNat').innerHTML = nationTag(nm.opp);
  $('mOppFace').innerHTML = portrait(nm.opp);
  const c = CHALLENGES[S.ch.i];
  $('chName').textContent = 'Daily: ' + c.n;
  $('chTxt').innerHTML = S.ch.done ? icon('check') : S.ch.prog + '/' + c.goal;
  $('chBar').style.width = (S.ch.done ? 100 : (S.ch.prog / c.goal) * 100) + '%';
  show('menu');
}

function openPlayers() {
  pickId = S.char;
  $('mBest').textContent = S.best;
  $('mWins').textContent = S.wins;
  $('mStreak').textContent = S.streak;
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
    if (!open)
      return `<button class="erab lock" data-era="${e.id}"><b class="yr">${e.short}</b><span class="et"><b>${e.n}</b><small>Finish a season of ${TIMES[k - 1].n.replace('The', 'the')} to unlock</small></span>${icon('lock')}</button>`;
    let prog = 'Not started';
    if (started) {
      const pts = t.res.reduce((a, r) => a + ((r && r.pts) || 0), 0);
      prog = 'Season ' + (t.season + 1) + ', #' + ranking(e, t.season, pts).find((r) => r.me).rank;
    }
    const on = e.id === S.era;
    const faces = e.players.map((p) => portrait(p, { locked: !S.unlocked.includes(p.id) && p !== star })).join('');
    return `<button class="erab ${on ? 'on' : ''}" data-era="${e.id}">
      <b class="yr">${e.short}</b>
      <span class="et"><b>${e.n}</b><small>${e.tag}</small></span>
      <span class="pg">${on ? '<b>Playing</b>' : ''}${prog}</span>
      <span class="fl">${faces}</span>
      <span class="star">Star: ${star.n}${nationTag(star, { code: false })}</span></button>`;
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
    return `<div class="${d < n ? 'got' : d === n ? 'today' : ''}"><small>Day ${d}</small><b>${streakReward(d)}</b></div>`;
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

let shopTab = 'racket';

function shopRender() {
  $('sCoins').textContent = S.coins;
  $('shop')
    .querySelectorAll('[data-tab]')
    .forEach((b) => b.classList.toggle('on', b.dataset.tab === shopTab));
  const card = (i) => {
    const own = S.owned.includes(i.id);
    const eq = S.eq[i.kind] === i.id;
    const tag = eq
      ? `<span class="tag eq">${icon('check')}In use</span>`
      : own
        ? '<span class="tag use">Use</span>'
        : `<span class="tag ${S.coins >= i.cost ? 'buy' : 'poor'}"><span class="coin"></span>${i.cost}</span>`;
    const pic = `<span class="pic" style='background-image:${itemUrl(i.kind, hex(i.c))}'></span>`;
    const type = i.kind === 'racket' ? `<small>${i.d}</small>` : '';
    return `<button class="item ${i.kind} ${eq ? 'eq' : ''}" data-id="${i.id}">${pic}<span class="nm">${i.name}${type}</span>${i.kind === 'racket' ? racketBars(i) : ''}${tag}</button>`;
  };
  const grid = (list) => `<div class="items ${shopTab}">${list.map(card).join('')}</div>`;
  const list = SHOP.filter((i) => i.kind === shopTab);
  // rackets are grouped by era, oldest first
  $('shopList').innerHTML =
    shopTab === 'racket'
      ? ERAS.map((e, n) => `<h3>${e}</h3>` + grid(list.filter((i) => i.era === n))).join('')
      : grid(list);
}

/** Apply the equipped kit and racket, and the next tournament's surface, to the scene and physics. */
export function applyLook() {
  ST.p = myStats();
  setMe();
  const nm = nextMatch();
  const c = nm.court;
  setAccent(hex(nm.ev.look.in));
  applyCourtLook(c);
  ballM.material.color.setHex(nm.era.ball);
  CB.rest = c.rest;
  CB.fric = c.fric;
}

/* ---------- result ---------- */

/**
 * Fill and show the result screen. lines = [[label, coins], ...];
 * out = what recordMatch() said (title, knocked out, ranking points);
 * earned = achievements this match completed.
 */
export function showResult(won, lines, unlocked, out, earned) {
  const total = lines.reduce((a, l) => a + l[1], 0);
  const c = CHALLENGES[S.ch.i];
  const tm = G.tm;
  const over = out.title || out.out;
  const row = (k, v) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
  $('rTitle').textContent = out.title ? 'Champion!' : won ? 'Victory!' : 'Knocked out';
  $('result').classList.toggle('champ', out.title);
  $('rEvent').innerHTML = surfTag(tm.ev) + evName(tm.ev) + tierTag(tm.ev);
  const mine = charOf(S.char);
  $('rVersus').innerHTML =
    portrait(mine) +
    `<div class="vname"><b>${mine.n}</b><small>You</small></div>` +
    `<div class="vround"><b class="final">${G.pg}–${G.og}</b><span>${tm.rname.name}</span></div>` +
    `<div class="vname opp"><b>${G.opp.full}</b><small>${nationTag(G.opp)}</small></div>` +
    portrait(G.opp);
  $('rLines').innerHTML =
    row('<span class="coin"></span>Coins', '+' + total) +
    (over
      ? row('Ranking points', '+' + out.pts) + row('World ranking', '#' + myRank())
      : row('Next', nextMatch().rname.name + ' · ' + nextMatch().opp.n + nationTag(nextMatch().opp))) +
    row('Longest rally', G.m.best) +
    row('Daily challenge', S.ch.done ? 'Done' : S.ch.prog + '/' + c.goal) +
    (unlocked ? `<div class="row unlock"><span>New player unlocked</span><b>${unlocked}</b></div>` : '') +
    (out.newEra ? `<div class="row unlock"><span>Era complete! Unlocked</span><b>${out.newEra.n}</b></div>` : '') +
    earned.map((a) => `<div class="row unlock"><span>Achievement</span><b>${a.n}</b></div>`).join('');
  $('rNext').textContent = over ? 'NEXT EVENT' : 'PLAY ' + out.nextRound.name.toUpperCase();
  ['hud', 'pad', 'coach', 'focus'].forEach(hide);
  show('result');
}

/* ---------- pause ---------- */

/** Show a setting's value on its row; on = highlighted switch. */
function setting(id, txt, on) {
  const b = $(id).querySelector('b');
  b.textContent = txt;
  b.classList.toggle('on', on);
}

function renderPause() {
  setting('soundBtn', S.sound ? 'On' : 'Off', S.sound);
  setting('voiceBtn', S.voice ? 'On' : 'Off', S.voice);
  setting('moveBtn', S.auto ? 'Auto' : 'Stick', true);
  $('moveTxt').textContent = S.auto ? 'Your player runs, the stick aims' : 'You run with the stick, like a pro';
}

function openPause() {
  G.paused = true;
  renderPause();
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
  $('eraBtn').insertAdjacentHTML('beforeend', icon('next'));
  document.querySelectorAll('.back').forEach((b) => (b.innerHTML = icon('back')));
  document.querySelectorAll('[data-ico]').forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.ico)));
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
      sfx('coin');
      checkAchievements();
    }
    S.eq[it.kind] = it.id;
    save();
    applyLook();
    shopRender();
  });

  $('shop').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    shopTab = t.dataset.tab;
    shopRender();
  });
  $('faces').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    pickId = b.dataset.pick;
    renderPick();
  });
  $('eraBtn').onclick = () => {
    sfx('ok');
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
    sfx('ok');
    startDemo(); // the new era's look and a player from its tour behind the menu
    erasRender();
  });
  $('erasClose').onclick = () => {
    hide('eras');
    menu();
  };
  $('playerBtn').onclick = openPlayers;
  initCustom();
  $('customBtn').onclick = () => {
    sfx('ok');
    hide('players');
    openCustom(openPlayers);
  };
  $('playersOk').onclick = () => {
    hide('players');
    menu();
  };
  $('playBtn').onclick = () => {
    sfx('ok');
    // first match: play the tutorial first (it has a skip button)
    if (!S.seenTut) startTutorial('play');
    else startMatch();
  };
  $('helpBtn').onclick = () => {
    sfx('ok');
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
  initAchievementScreen(menu);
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
    renderPause();
  };
  $('soundBtn').onclick = () => {
    S.sound = !S.sound;
    save();
    renderPause();
  };
  $('moveBtn').onclick = () => {
    S.auto = !S.auto;
    save();
    renderPause();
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
