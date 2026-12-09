/**
 * The tour calendar screen: a year planner with every month's days as pixel
 * squares, tournament days painted in that event's court colour, plus the
 * list view of the season. Tap an event (or its month) for its details.
 */
import { CALENDAR, TIERS, MONTHS, surfaceName, seasonYear, eventDates, dateRange } from '../config/tour.js';
import { $, hex, show, hide } from '../core/util.js';
import { S } from '../core/save.js';
import { nextMatch, rankPoints, rankFor } from '../core/tour.js';
import { nationTag, flagTag } from './flags.js';

/** Tier badge: SLAM, 1000 or 500. */
export const tierTag = (ev) => `<span class="tier ${ev.tier}">${TIERS[ev.tier].short}</span>`;
/** A little pixel court in the event's own colours. */
export const surfTag = (ev) => `<span class="surf" style="--in:${hex(ev.look.in)};--out:${hex(ev.look.out)}"></span>`;
/** Event name with its host country's flag. */
export const evName = (ev) => ev.n + flagTag(ev.cc, { code: false });

let view = 'grid'; // 'grid' (year planner) or 'list'
let sel = 0; // selected event index

/** Status of event i: 'now', a result like 'W' / 'QF', or '' if not played yet. */
function status(i) {
  if (i === S.tour.ev) return 'now';
  const r = S.tour.res[i];
  return r ? r.r : '';
}

const resTag = (i) => {
  const st = status(i);
  if (st === 'now') return `<b class="res now">${nextMatch().rname.short}</b>`;
  return `<b class="res ${st === 'W' ? 'w' : ''}">${st}</b>`;
};

/* ---------- year planner ---------- */

const DAY = 86400000;
const utc = (y, m, d) => Date.UTC(y, m, d);

/** Which event (index) is on each day of the year: { 'm-d': i }. */
function dayMap(year) {
  const map = {};
  CALENDAR.forEach((ev, i) => {
    const [a, b] = eventDates(ev, year);
    for (let t = a.getTime(); t <= b.getTime(); t += DAY) {
      const d = new Date(t);
      if (d.getUTCFullYear() === year) map[d.getUTCMonth() + '-' + d.getUTCDate()] = i;
    }
  });
  return map;
}

function monthHTML(year, m, map) {
  const first = new Date(utc(year, m, 1)).getUTCDay(); // 0 = Sunday
  const pad = (first + 6) % 7; // weeks start on Monday
  const n = new Date(utc(year, m + 1, 0)).getUTCDate();
  let days = '<i class="pad"></i>'.repeat(pad);
  for (let d = 1; d <= n; d++) {
    const i = map[m + '-' + d];
    if (i == null) days += '<i></i>';
    else {
      const ev = CALENDAR[i];
      const st = status(i);
      const cls = ['evd', ev.tier, st === 'now' ? 'now' : '', i === sel ? 'sel' : '', st === 'W' ? 'won' : ''].join(
        ' ',
      );
      days += `<i class="${cls}" style="--c:${hex(ev.look.in)}" data-ev="${i}"></i>`;
    }
  }
  const evs = CALENDAR.map((ev, i) => [ev, i]).filter(([ev]) => eventDates(ev, year)[0].getUTCMonth() === m);
  const chips = evs
    .map(
      ([ev, i]) =>
        `<span class="chip ${ev.tier} ${i === sel ? 'sel' : ''} ${status(i) === 'now' ? 'now' : ''}" data-ev="${i}">${flagTag(ev.cc, { code: false })}${TIERS[ev.tier].short}</span>`,
    )
    .join('');
  const has = evs.length || days.includes('evd') ? 'has' : '';
  return `<div class="mon ${has}" data-m="${m}"><b class="mn">${MONTHS[m]}</b><div class="days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>${days}</div><div class="chips">${chips}</div></div>`;
}

/** Details of the selected event under the planner. */
function infoHTML(year) {
  const ev = CALENDAR[sel];
  const st = status(sel);
  let line;
  if (st === 'now') {
    const nm = nextMatch();
    line = `<b>Next:</b> ${nm.rname.name} vs ${nm.opp.n}${nationTag(nm.opp)}`;
  } else if (st) {
    const r = S.tour.res[sel];
    const when = r.s === S.tour.season ? 'This season' : 'Last season';
    line = `<b>${when}:</b> ${st === 'W' ? 'Champion' : 'Out in the ' + st} · ${r.pts} pts`;
  } else line = 'Coming up';
  return (
    `<div class="ttl">${surfTag(ev)}${evName(ev)}${tierTag(ev)}</div>` +
    `<div class="small">${dateRange(ev, year)} · ${surfaceName(ev)} · ${TIERS[ev.tier].rounds} rounds</div>` +
    `<div class="stl">${line}</div>`
  );
}

/* ---------- list ---------- */

function listHTML(year) {
  const { ev: cur, round } = S.tour;
  return CALENDAR.map((ev, i) => {
    const now = i === cur;
    const cls = [now ? 'now' : '', i < cur ? 'past' : '', ev.tier].join(' ');
    const mo = MONTHS[eventDates(ev, year)[0].getUTCMonth()];
    return `<li class="${cls}"><span class="mo">${mo}</span>${surfTag(ev)}<span class="en">${evName(ev)}<small>${surfaceName(ev)} · ${TIERS[ev.tier].rounds} rounds${now && round ? ' · in progress' : ''}</small></span>${tierTag(ev)}${resTag(i)}</li>`;
  }).join('');
}

/* ---------- screen ---------- */

function render() {
  const year = seasonYear(S.tour.season);
  const pts = rankPoints();
  $('calSeason').textContent = S.tour.season + 1;
  $('calYear').textContent = year;
  $('calRank').textContent = '#' + rankFor(pts);
  $('calPts').textContent = pts;
  $('calTitles').textContent = S.titles || 0;
  const grid = view === 'grid';
  $('calGridBtn').classList.toggle('on', grid);
  $('calListBtn').classList.toggle('on', !grid);
  $('calYearView').hidden = !grid;
  $('calList').hidden = grid;
  if (grid) {
    const map = dayMap(year);
    $('calMonths').innerHTML = MONTHS.map((_, m) => monthHTML(year, m, map)).join('');
    $('calInfo').innerHTML = infoHTML(year);
  } else $('calList').innerHTML = listHTML(year);
}

/** Open the calendar on the current event. */
export function openCalendar() {
  sel = S.tour.ev;
  render();
  hide('menu');
  show('cal');
  const el = $('cal').querySelector(view === 'grid' ? '.chip.now' : '#calList .now');
  if (el) el.scrollIntoView({ block: 'center' });
}

/** Wire the view toggle and event taps. Call once at boot. */
export function initCalendar() {
  $('calGridBtn').onclick = () => {
    view = 'grid';
    render();
  };
  $('calListBtn').onclick = () => {
    view = 'list';
    render();
  };
  $('calMonths').addEventListener('click', (e) => {
    const t = e.target.closest('[data-ev]');
    if (t) sel = +t.dataset.ev;
    else {
      // a month with events: step through them
      const m = e.target.closest('.mon.has');
      if (!m) return;
      const tapped = m.querySelector('[data-ev]');
      const year = seasonYear(S.tour.season);
      const evs = CALENDAR.map((_, i) => i).filter(
        (i) => eventDates(CALENDAR[i], year)[0].getUTCMonth() === +m.dataset.m,
      );
      // a month with only the tail of an event (no start) selects that event
      sel = evs.length ? evs[(evs.indexOf(sel) + 1) % evs.length] : +tapped.dataset.ev;
    }
    render();
  });
}
