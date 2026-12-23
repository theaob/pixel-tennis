/** Achievements screen: every achievement with its medal and progress, and the way to Google Play Games. */
import { ACHIEVEMENTS } from '../config/achievements.js';
import { $, show, hide } from '../core/util.js';
import { earnedCount, goalOf, isEarned, progressOf } from '../core/achievements.js';
import { PLAY, connectPlay, openPlay } from '../core/playgames.js';
import { sfx } from '../core/audio.js';
import { toast } from './feedback.js';
import { icon } from './icons.js';
import { medal } from './medals.js';

function row(a) {
  const done = isEarned(a);
  const n = progressOf(a);
  const goal = goalOf(a);
  const bar = !done && goal > 1 ? `<span class="bar2"><i style="width:${(n / goal) * 100}%"></i></span>` : '';
  const state = done ? icon('check') : goal > 1 ? n + '/' + goal : '';
  return `<li class="${done ? 'done' : ''}">${medal(a)}<div><b>${a.n}</b><small>${a.d}</small>${bar}</div><span class="st">${state}</span></li>`;
}

function render() {
  $('achCount').textContent = earnedCount() + '/' + ACHIEVEMENTS.length;
  $('achList').innerHTML = ACHIEVEMENTS.map(row).join('');
  $('achPlay').hidden = !PLAY.available;
  $('achPlay').textContent = PLAY.connected ? 'Open in Google Play Games' : 'Connect Google Play Games';
}

/** Wire the screen up. back = what the back button returns to. */
export function initAchievementScreen(back) {
  $('achBtn').onclick = () => {
    sfx('ok');
    render();
    hide('menu');
    show('ach');
  };
  $('achClose').onclick = () => {
    hide('ach');
    back();
  };
  $('achPlay').onclick = async () => {
    const ok = PLAY.connected ? await openPlay() : await connectPlay();
    if (!ok) toast("Couldn't reach Google Play Games");
    render();
  };
}
