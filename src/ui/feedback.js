/** Transient on-screen text: shot verdicts, point banners, toasts and coaching tips. */
import { $ } from '../core/util.js';

/** Restart a CSS animation by toggling the .go class. */
function replayAnim(el) {
  el.classList.remove('go');
  void el.offsetWidth;
  el.classList.add('go');
}

/** Big pop-up word for a shot ("HOT SHOT!") in colour c. */
export function judge(t, c) {
  const j = $('judge');
  j.textContent = t;
  j.style.color = c;
  replayAnim(j);
}

/** Point result banner in the middle of the screen. */
export function banner(t) {
  $('bannerTxt').textContent = t;
  replayAnim($('banner'));
}

export function toast(t) {
  const b = $('toast');
  b.textContent = t;
  replayAnim(b);
}

/** Timed coaching tip; shown by ui/hud.js uiFrame(). */
export const coachTip = { msg: '', until: 0 };
export function coach(t) {
  coachTip.msg = t;
  coachTip.until = performance.now() + 2600;
}
