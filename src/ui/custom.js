/** "Your player" screen: every option of config/myplayer.js with a live 3D preview (render/studio.js). */
import { SHOP } from '../config/data.js';
import { NATIONS } from '../config/nations.js';
import { TABS, NAME_MAX, cleanLook, cleanName, randomLook, lookToPlayer } from '../config/myplayer.js';
import { $, hex, show, hide } from '../core/util.js';
import { S, save, charOf, myStats } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { openStudio, closeStudio, studioView, studioTurn, studioSwing } from '../render/studio.js';
import { ST } from '../game/state.js';
import { setMe } from '../game/players.js';
import { startDemo } from '../game/match.js';
import { toast } from './feedback.js';
import { flagTag } from './flags.js';
import { icon, kitUrl } from './icons.js';
import { portrait } from './portrait.js';

/** What the preview zooms in on, by tab. */
const VIEW = { Hair: 'head', Head: 'head', Gear: 'feet' };
const KITS = SHOP.filter((i) => i.kind === 'shirt' && i.id !== 'shirt0');
const UNDO_MAX = 40;

let tab = 0;
let past = []; // looks before each change, for Undo
let onClose = () => {};

/* ---------- controls ---------- */

const btn = (f, v, on, cls, body, label) =>
  `<button class="${cls}${on ? ' on' : ''}" data-k="${f.k}" data-v="${v}" aria-pressed="${on}"${label ? ` aria-label="${label}"` : ''}>${body}</button>`;

/** Little picture of one option on the look as it is now. */
function picture(f, v) {
  const m = { ...S.me, [f.k]: v };
  if (f.k === 'kit') {
    const shirt = hex(charOf('pip').c);
    return `<span class="kitpic" style='background-image:${kitUrl(v, shirt, hex(m.trim))}'></span>`;
  }
  // hats would cover the hairstyles
  if (f.k === 'hairdo') m.headwear = 'none';
  return portrait(lookToPlayer(charOf('pip'), { ...m, shirt: charOf('pip').c }));
}

const CONTROLS = {
  name: () =>
    `<input id="meName" type="text" maxlength="${NAME_MAX}" value="${S.me.n}" aria-label="Name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" />`,
  text: (f) =>
    `<div class="opts">${f.v.map(([v, n]) => btn(f, v, S.me[f.k] === v, 'opt', n)).join('')}</div>` +
    (f.note ? `<p class="note">${f.note}</p>` : ''),
  pic: (f) =>
    `<div class="pics">${f.v.map(([v, n]) => btn(f, v, S.me[f.k] === v, 'picb', picture(f, v) + `<span>${n}</span>`)).join('')}</div>`,
  colour: (f, on = (c) => S.me[f.k] === c) =>
    `<div class="dyes">${f.v.map((c, i) => dye(f, c, hex(c), on(c), `${f.n} ${i + 1}`)).join('')}</div>`,
  // free colours, then the pro shop's kits: yours to wear, or locked
  shirt: (f) => {
    const kit = S.eq.shirt;
    const free = f.v.map((c, i) => dye(f, c, hex(c), kit === 'shirt0' && S.me.shirt === c, `${f.n} ${i + 1}`));
    const shop = KITS.map((i) =>
      dye(f, i.id, hex(i.c), kit === i.id, i.name, S.owned.includes(i.id) ? '' : icon('lock')),
    );
    return `<div class="dyes">${free.concat(shop).join('')}</div>`;
  },
  flags: (f) =>
    `<div class="nats">${f.v.map((c) => btn(f, c, S.me.cc === c, 'natb', c ? flagTag(c) : 'None', c ? NATIONS[c].name : 'No country')).join('')}</div>`,
};
const dye = (f, v, col, on, label, extra = '') =>
  btn(f, v, on, 'dye', `<i style="background:${col}"></i>${extra}`, label);

/** What the heading says is picked, for controls that show no words. */
function picked(f) {
  if (f.t === 'flags') return S.me.cc ? NATIONS[S.me.cc].name : 'None';
  if (f.t === 'shirt') return KITS.find((i) => i.id === S.eq.shirt)?.name || '';
  return '';
}

function render() {
  $('meTabs').innerHTML = TABS.map(
    (t, i) => `<button data-tab="${i}" class="${i === tab ? 'on' : ''}" aria-pressed="${i === tab}">${t.n}</button>`,
  ).join('');
  $('meFields').innerHTML = TABS[tab].fields
    .filter((f) => !f.if || f.if(S.me))
    .map((f) => {
      const p = picked(f);
      return `<section><h3>${f.n}${p ? `<small>${p}</small>` : ''}</h3>${CONTROLS[f.t](f)}</section>`;
    })
    .join('');
  $('meTitle').textContent = S.me.n;
  $('meUndo').disabled = !past.length;
}

/* ---------- changes: worn and saved at once, with Undo ---------- */

const snap = () => ({ me: { ...S.me }, shirt: S.eq.shirt });

/** Put on a look (and a shop kit or 'shirt0' for your own colour). */
function wear(me, shirt = S.eq.shirt) {
  S.me = cleanLook(me);
  S.eq.shirt = shirt;
  save();
  ST.p = myStats();
  setMe();
}

function change(me, shirt) {
  past.push(snap());
  if (past.length > UNDO_MAX) past.shift();
  wear(me, shirt);
  render();
}

function pick(k, raw) {
  const f = TABS[tab].fields.find((x) => x.k === k);
  const kit = f.t === 'shirt' && KITS.find((i) => i.id === raw);
  if (kit) {
    if (!S.owned.includes(kit.id)) toast(`${kit.name}: ${kit.cost} coins in the pro shop`);
    else if (S.eq.shirt !== kit.id) change(S.me, kit.id);
    return;
  }
  const v = f.t === 'colour' || f.t === 'shirt' ? +raw : raw;
  const shirt = f.t === 'shirt' ? 'shirt0' : S.eq.shirt;
  if (S.me[k] === v && S.eq.shirt === shirt) return;
  change({ ...S.me, [k]: v }, shirt);
}

/* ---------- open, close, wiring ---------- */

/** Open the screen; done runs after it closes. */
export function openCustom(done) {
  onClose = done;
  past = [];
  tab = 0;
  startDemo(); // clears the rally's effects off the court
  render();
  show('custom');
  $('meFields').scrollTop = 0;
  openStudio();
}

function close() {
  hide('custom');
  closeStudio();
  startDemo();
  onClose();
}

export function initCustom() {
  $('customOk').onclick = close;
  $('meTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    tab = +b.dataset.tab;
    studioView(VIEW[TABS[tab].n] || 'body');
    render();
    $('meFields').scrollTop = 0;
  });
  const fields = $('meFields');
  fields.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const { k, v } = b.dataset;
    pick(k, v);
    // the buttons were redrawn: keep the keyboard's place
    fields.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  });

  // the name follows every letter; an empty one goes back to Pip when you leave the box
  fields.addEventListener('input', (e) => {
    if (e.target.id !== 'meName') return;
    wear({ ...S.me, n: cleanName(e.target.value) });
    $('meTitle').textContent = S.me.n;
    $('meUndo').disabled = !past.length;
  });
  fields.addEventListener('focusin', (e) => {
    if (e.target.id === 'meName') past.push(snap());
  });
  fields.addEventListener('focusout', (e) => {
    if (e.target.id !== 'meName') return;
    e.target.value = S.me.n;
    if (past.length && past[past.length - 1].me.n === S.me.n) past.pop();
    $('meUndo').disabled = !past.length;
  });
  for (const ev of ['keydown', 'keyup'])
    fields.addEventListener(ev, (e) => {
      if (e.target.id !== 'meName') return;
      e.stopPropagation(); // letters and space are game keys
      if (ev === 'keydown' && e.key === 'Enter') e.target.blur();
    });

  $('meRandom').onclick = () => {
    sfx('ok');
    change(randomLook(S.me), S.eq.shirt);
  };
  $('meUndo').onclick = () => {
    const p = past.pop();
    if (p) wear(p.me, p.shirt);
    render();
  };

  // drag turns the player, a tap makes them swing
  const area = $('mePreview');
  let drag = null;
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    drag = { id: e.pointerId, x: e.clientX, moved: 0 };
    area.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.moved += Math.abs(dx);
    studioTurn(dx);
  });
  area.addEventListener('pointerup', (e) => {
    if (e.pointerId === drag?.id && drag.moved < 6) studioSwing();
    drag = null;
  });
  area.addEventListener('pointercancel', () => (drag = null));
}
