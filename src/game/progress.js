/** Daily challenge progress. */
import { CHALLENGES, CHALLENGE_REWARD } from '../config/data.js';
import { S } from '../core/save.js';
import { snd } from '../core/audio.js';
import { toast } from '../ui/feedback.js';
import { G } from './state.js';

/** Record v towards today's challenge if its kind k matches. Pays out once on completion. */
export function addCh(k, v) {
  if (G.tut) return; // tutorial shots don't count
  const c = CHALLENGES[S.ch.i];
  if (c.k !== k || S.ch.done) return;
  S.ch.prog = c.max ? Math.max(S.ch.prog, v) : S.ch.prog + v;
  if (S.ch.prog >= c.goal) {
    S.ch.prog = c.goal;
    S.ch.done = true;
    S.coins += CHALLENGE_REWARD;
    toast('Daily challenge done! +' + CHALLENGE_REWARD);
    snd(660, 0.1);
    setTimeout(() => snd(990, 0.15), 110);
  }
}
