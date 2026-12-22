/**
 * Retakes the Google Play graphics in docs/store: eight captioned 1080x1920 phone
 * screenshots and the match picture in the feature graphic.
 *
 *   npm run dev -- --port 5199        (in another terminal; the dev build has window.pixelRally)
 *   node scripts/store/screenshots.mjs [scene ...]
 *
 * Needs Playwright with Chromium, installed globally or in this project. A small bot plays the
 * matches, and the picture is taken when the scene's `when` test passes, so every run differs a bit.
 */
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const URL = process.env.GAME_URL || 'http://localhost:5199/';
const OUT = 'docs/store/';
const FONT = readFileSync('node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2', 'base64');
const ERAS = ['70s', '80s', '90s', '00s', '10s', 'now'];

/** Season results so far: a good but believable year. */
const results = (ev) =>
  Array.from({ length: ev }, (_, i) => ({
    r: ['W', 'SF', 'F', 'W', 'QF'][i % 5],
    pts: [500, 720, 600, 500, 360][i % 5],
    s: 0,
  }));

/** A saved profile; ev indexes the calendar in config/tour.js. */
const profile = (o) => ({
  coins: 1240,
  seenTut: true,
  streak: 4,
  hits: 200,
  voice: false,
  sound: false,
  titles: 3,
  wins: 21,
  best: 17,
  char: 'pip',
  owned: ['shirt0', 'racket0', 'racket1', 'racket2'],
  eq: { shirt: 'shirt0', racket: 'racket2' },
  ...o,
  tour: { season: 0, ev: o.ev, round: o.round || 0, res: results(o.ev) },
  // the eras before this one are finished
  tours: Object.fromEntries(
    ERAS.slice(0, ERAS.indexOf(o.era)).map((e) => [e, { season: 1, ev: 0, round: 0, res: results(12) }]),
  ),
  eraOpen: [],
});

const clay = { era: '80s', ev: 5, round: 1, unlocked: ['pip', 'fox', 'glide', 'poet', 'iceberg', 'panther', 'diver'] };
const judged = (re) => `new RegExp('${re}').test(document.getElementById('judge').textContent)`;

const SCENES = {
  '01-rally': {
    title: 'Smash, slice,\nlob & drop',
    sub: 'Charge four shots, then let rip',
    bg: '#2f5fc0',
    save: clay,
    when: judged('HOT SHOT|SMASH'),
  },
  '02-title': {
    title: 'Tennis from the\n70s to today',
    sub: 'Wooden rackets to carbon frames',
    bg: '#b9501f',
    save: clay,
  },
  '03-eras': {
    title: 'Six eras of\ntennis legends',
    sub: 'Face stars inspired by each era',
    bg: '#2b7a4b',
    save: clay,
    open: '#eraBtn',
  },
  '04-calendar': {
    title: 'A full season\non tour',
    sub: '4 Slams, 1000s and 500s around the world',
    bg: '#2f5fc0',
    save: clay,
    open: '#tourBtn',
  },
  '05-ranking': {
    title: 'One ranking\nfor all',
    sub: 'Men and women in the World Court Union',
    bg: '#7d43b0',
    save: clay,
    open: '#tourBtn',
    then: '#calRankBtn',
  },
  '06-grass': {
    title: 'Clay, grass\n& hard courts',
    sub: 'Every event has its own court and crowd',
    bg: '#2b7a4b',
    save: { era: '70s', ev: 7, round: 3, eq: { racket: 'racket0' }, unlocked: ['pip'] },
    when: "G.rally >= 4 && G.lastHitter === 'p' && G.ball.p.z < 6 && G.ball.p.z > 0",
  },
  '07-shop': {
    title: 'Era rackets in\nthe pro shop',
    sub: 'Upgrade from old wood to poly spin',
    bg: '#b9501f',
    save: clay,
    open: '#shopBtn',
  },
  '08-night': {
    title: 'Night sessions\nunder the lights',
    sub: 'Big points in the big arenas',
    bg: '#1b1530',
    save: {
      era: 'now',
      ev: 9,
      round: 2,
      eq: { racket: 'racket6' },
      owned: ['shirt0', 'racket0', 'racket6'],
      unlocked: ['pip'],
    },
    super: true,
    when: judged('SUPER SHOT'),
  },
  feature: { save: clay, size: { width: 440, height: 460 }, scale: 1, bare: true, when: judged('HOT SHOT|SMASH') },
};

/** Runs in the page: plays with the pad buttons and freezes the game when `when` passes. */
function playUntil({ when, useSuper }) {
  const { G } = window.pixelRally;
  const test = new Function('G', 'return ' + when);
  const press = (sel) => document.querySelector(sel).dispatchEvent(new PointerEvent('pointerdown'));
  const shots = ['top', 'slice', 'top', 'lob'];
  let n = 0;
  let at = 0;
  Object.assign(G, { pg: 1, pp: 2, op: 1, pe: useSuper ? 1 : 0.55, oe: 0.4 });
  return new Promise((done) => {
    const step = () => {
      if (G.mode === 'play') {
        if (!at && test(G)) at = G.t;
        // a moment later, so the hit effect and the ball are both clearly visible
        if (at && G.t - at > 0.1) {
          G.paused = true;
          document.head.insertAdjacentHTML('beforeend', '<style>*{animation-play-state:paused!important}</style>');
          return done();
        }
        if (G.phase === 'serveWait' && G.server === 'p') {
          if (!G.toss || G.t - G.toss.t0 > 0.5) press('.sb.top');
        } else if (G.phase === 'flight' && G.lastHitter === 'o' && !G.pContact && !G.armed && !G.focus) {
          if (useSuper && G.rally >= 5 && G.pe >= 1) press('#superBtn');
          else {
            const s = G.spot && G.spot.type !== 'smash' ? G.spot.type : shots[n++ % 4];
            press('.sb.' + s);
          }
        }
        if (G.pg > 1 || G.og > 1) Object.assign(G, { pg: 1, og: 0 }); // never let the match end
      }
      requestAnimationFrame(step);
    };
    step();
  });
}

async function capture(browser, s) {
  const page = await browser.newPage({
    viewport: s.size || { width: 432, height: 764 },
    deviceScaleFactor: s.scale || 2,
    hasTouch: true,
  });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.addInitScript((save) => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    Object.assign(save, { lastDay: day, ch: { day, i: 4, prog: 1, done: false } });
    localStorage.setItem('pixelRally.v2', JSON.stringify(save));
  }, profile(s.save));
  await page.goto(URL);
  await page.waitForSelector('#menu:not([hidden])');
  if (s.bare)
    await page.addStyleTag({
      content:
        '#hud,#pad,#judge,#banner,#ump,#toast{visibility:hidden}.hudtop{display:none!important}#shots{height:0!important}',
    });
  await page.waitForTimeout(1500);
  if (s.open) await page.click(s.open);
  if (s.then) await page.click(s.then);
  if (s.when) {
    await page.click('#playBtn');
    await page.evaluate(playUntil, { when: s.when, useSuper: !!s.super });
  }
  await page.waitForTimeout(150);
  const png = await page.screenshot({ timeout: 60000 });
  await page.close();
  return 'data:image/png;base64,' + png.toString('base64');
}

/** The game picture at its own pixel size (864x1528) under a caption. */
const poster = (s, img) => `<!doctype html><style>
@font-face{font-family:J;src:url(data:font/woff2;base64,${FONT})}
body{margin:0;width:1080px;height:1920px;overflow:hidden;text-align:center;color:#fff;
 font:56px/1 J;background:repeating-linear-gradient(45deg,#0002 0 14px,#0000 14px 70px) ${s.bg}}
h1{margin:34px 0 14px;font:118px/.84 J;color:#e4ff3a;white-space:pre;text-shadow:6px 6px 0 #1b1530}
p{margin:0;text-shadow:4px 4px 0 #1b1530}
img{position:absolute;left:96px;top:352px;border:6px solid #fff;outline:6px solid #1b1530;box-shadow:18px 18px 0 6px #1b1530}
</style><h1>${s.title.replace('&', '&amp;')}</h1><p>${s.sub}</p><img src="${img}">`;

const only = process.argv.slice(2);
mkdirSync(OUT + 'screenshots', { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, s] of Object.entries(SCENES)) {
  if (only.length && !only.includes(name)) continue;
  const img = await capture(browser, s);
  const feature = name === 'feature';
  const page = await browser.newPage({
    viewport: feature ? { width: 1024, height: 500 } : { width: 1080, height: 1920 },
  });
  if (feature) {
    // keep the logo side, swap the match picture in its frame
    const old = 'data:image/png;base64,' + readFileSync(OUT + 'feature-graphic.png', 'base64');
    await page.setContent(
      `<style>body{margin:0}img{position:absolute;left:0;top:0}</style><img src="${old}"><img src="${img}" style="left:556px;top:20px">`,
    );
  } else await page.setContent(poster(s, img));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: OUT + (feature ? 'feature-graphic.png' : `screenshots/${name}.png`) });
  await page.close();
  console.log(name);
}
await browser.close();
