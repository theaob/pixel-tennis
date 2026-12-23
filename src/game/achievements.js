/** Hands out achievements during play: checks progress, tells the player and Google Play. */
import { S, save } from '../core/save.js';
import { collect, tally } from '../core/achievements.js';
import { PLAY, initPlay, syncPlay } from '../core/playgames.js';
import { sfx } from '../core/audio.js';
import { award } from '../ui/feedback.js';

/**
 * Check for new achievements and return them. Call after anything that can earn one.
 * quiet: no on-screen note, for the result screen, which lists them itself. When Google Play is
 * connected it shows its own note, so the game leaves it to that.
 */
export function checkAchievements({ quiet = false } = {}) {
  const fresh = collect();
  if (fresh.length) {
    save();
    if (!quiet && !PLAY.connected) {
      sfx('bonus');
      fresh.forEach((a) => award('Achievement: ' + a.n));
    }
  }
  syncPlay();
  return fresh;
}

/** At boot: the daily streak can earn one here. Then find Google Play. */
export function initAchievements() {
  // the first time, credit what an older save already did without a pile of notes
  checkAchievements({ quiet: !S.st.seen });
  S.st.seen = true;
  save();
  return initPlay();
}

/** A finished match: the feats only it knows about. round = the round just played, title = it was the final and won. */
export function matchFeats({ won, lostGames, lostFirst, round, title }) {
  const t = S.tour;
  // set while this tournament has been won without dropping a game so far
  const flawless = won && !lostGames && (round === 0 || !!t.flawless);
  t.flawless = flawless && !title;
  if (won && !lostGames) tally('clean');
  if (won && lostFirst) tally('comeback');
  if (title && flawless) tally('flawless');
}
