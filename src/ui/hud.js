/** In-match HUD: score boxes, super meters, rally counter, shot pad highlights and coaching tips. */
import { PTS } from '../config/data.js';
import { $ } from '../core/util.js';
import { S } from '../core/save.js';
import { G, isMatch, ballIncoming } from '../game/state.js';
import { coachTip } from './feedback.js';

/** Refresh the score (call when points/games/rally change). */
export function hud() {
  if (!isMatch()) return;
  $('pG').textContent = G.pg;
  $('oG').textContent = G.og;
  $('pRow').classList.toggle('serve', G.server === 'p');
  $('oRow').classList.toggle('serve', G.server === 'o');
  $('pP').textContent = PTS[G.pp];
  $('oP').textContent = PTS[G.op];
  $('rally').textContent = G.rally >= 3 ? 'RALLY ' + G.rally : '';
}

/** Put both names on the scoreboard, each behind its flag. */
export function scoreNames(p, o) {
  $('pName').innerHTML = p.flag + '<span class="nm"></span>';
  $('oName').innerHTML = o.flag + '<span class="nm"></span>';
  $('pName').lastChild.dataset.full = p.name;
  $('oName').lastChild.dataset.full = o.name;
  fitNames();
}

/**
 * Shorten names that don't fit their plate on narrow phones ("FRÄULEIN" -> "FRÄUL."),
 * so the flag, games and points always stay readable.
 */
export function fitNames() {
  if ($('hud').hidden) return; // nothing to measure; startMatch fits them on show
  const tags = [...document.querySelectorAll('.sc .nm')];
  tags.forEach((t) => (t.textContent = t.dataset.full || ''));
  // trim the longest overflowing name a letter at a time: the plates share the row,
  // so freeing space on one side can be enough for the other
  for (let guard = 0; guard < 40; guard++) {
    const over = tags.filter((t) => t.scrollWidth > t.clientWidth + 0.5 && t.textContent.length > 2);
    if (!over.length) return;
    const t = over.reduce((a, b) => (b.textContent.length > a.textContent.length ? b : a));
    const full = t.dataset.full;
    const keep = (t.textContent.endsWith('.') ? t.textContent.length - 1 : full.length) - 1;
    t.textContent = full.slice(0, Math.max(1, keep)).trimEnd() + '.';
  }
}

let uiKey = '';
const padButtons = () => document.querySelectorAll('.sb[data-s]');

/** Per-frame HUD updates: meters, button states, coaching line. */
export function uiFrame() {
  if (!isMatch()) return;
  $('pE').style.width = G.pe * 100 + '%';
  $('oE').style.width = G.oe * 100 + '%';
  $('pEb').classList.toggle('full', G.pe >= 1);
  $('oEb').classList.toggle('full', G.oe >= 1);
  const live = ballIncoming();

  // only touch the pad's classes when something changed
  const key = [G.pe >= 1, G.armed && G.armed.type, live && G.spot && G.spot.type].join();
  if (key !== uiKey) {
    uiKey = key;
    $('superBtn').disabled = G.pe < 1;
    padButtons().forEach((b) => {
      const s = b.dataset.s;
      b.classList.toggle('armed', !!(G.armed && G.armed.type === s));
      b.classList.toggle('hot', !!(live && G.spot && (G.spot.type === s || G.spot.type === 'smash')));
    });
  }

  // coaching: a timed tip, else context tips for new players
  let t = '';
  if (performance.now() < coachTip.until) t = coachTip.msg;
  else if (S.hits < 14) {
    if (G.phase === 'serveWait' && G.server === 'p')
      t = G.toss ? 'Tap a shot again at the top of the toss' : 'Tap any shot button to toss the ball';
    else if (live && G.spot)
      t =
        G.spot.type === 'smash'
          ? 'Star spot! Press any shot to smash'
          : 'Hot spot! Stand in it and press the glowing shot';
    else if (live && !G.armed) t = 'Press a shot button early to charge it';
  }
  if (!t && G.pe >= 1 && live && S.hits < 80) t = 'Super ready! Tap SUPER';
  if (G.focus || G.tut) t = ''; // the tutorial card does the coaching
  $('coachTxt').textContent = t;
  $('coach').hidden = !t;
}
