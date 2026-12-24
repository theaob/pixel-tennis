/**
 * Achievements: the single list behind the in-game screen, Google Play Games and the
 * Play Console import file (scripts/store/achievements.mjs). See docs/PLAY_GAMES.md.
 *
 * n / d = name and description. pts = Google Play points (multiples of 5, at most 200 each and
 * 2000 in total). k = what is measured (core/achievements.js), of = its subject,
 * goal = value needed (1 if missing). inc: Google Play shows the progress too, for running totals
 * that never go down.
 * art = picture (ui/medals.js), bg = medal colour.
 *
 * Google Play matches achievements by name (the id in its resource file comes from n), and once
 * they are published there, an achievement cannot be deleted, or have inc changed. So add new
 * rows, but don't rename or remove old ones. No commas in n and d: the import file is a plain CSV.
 */
// prettier-ignore
export const ACHIEVEMENTS = [
  // first steps
  { id: 'tutorial', n: 'Ready to Rally', d: 'Finish the tutorial', pts: 5, k: 'stat', of: 'tut', art: 'whistle', bg: 'blue' },
  { id: 'win1', n: 'Off the Mark', d: 'Win your first match', pts: 10, k: 'wins', art: 'ball', bg: 'blue' },
  { id: 'hot10', n: 'Hot Hand', d: 'Hit 10 hot shots in matches', pts: 10, k: 'stat', of: 'hot', goal: 10, inc: true, art: 'flame', bg: 'navy' },
  { id: 'super1', n: 'Super Nova', d: 'Hit a super shot in a match', pts: 10, k: 'stat', of: 'super', art: 'star', bg: 'pink' },
  { id: 'love', n: 'Love Game', d: 'Win a game without losing a point', pts: 10, k: 'stat', of: 'love', art: 'heart', bg: 'mint' },
  { id: 'clean', n: 'Clean Sheet', d: 'Win a match without losing a game', pts: 10, k: 'stat', of: 'clean', art: 'sheet', bg: 'orange' },
  { id: 'rally10', n: 'Long Exchange', d: 'Play a rally of 10 shots', pts: 10, k: 'rally', goal: 10, art: 'arrows', bg: 'purple' },
  { id: 'racket1', n: 'Fresh Strings', d: 'Buy a racket in the pro shop', pts: 10, k: 'rackets', goal: 2, art: 'racket', bg: 'mint' },

  // match play
  { id: 'comeback', n: 'Comeback Kid', d: 'Win a match after losing the first game', pts: 20, k: 'stat', of: 'comeback', art: 'uturn', bg: 'orange' },
  { id: 'nerve', n: 'Nerves of Steel', d: 'Win 10 deciding points at deuce', pts: 20, k: 'stat', of: 'deuce', goal: 10, inc: true, art: 'anvil', bg: 'pink' },
  { id: 'rally20', n: 'Never Say Die', d: 'Play a rally of 20 shots', pts: 30, k: 'rally', goal: 20, art: 'infinity', bg: 'pink' },
  { id: 'hot100', n: 'On Fire', d: 'Hit 100 hot shots in matches', pts: 30, k: 'stat', of: 'hot', goal: 100, inc: true, art: 'blueflame', bg: 'orange' },
  { id: 'super50', n: 'Meteor Shower', d: 'Hit 50 super shots in matches', pts: 30, k: 'stat', of: 'super', goal: 50, inc: true, art: 'meteor', bg: 'navy' },
  { id: 'smash50', n: 'Smash Factory', d: 'Win 50 points with a smash', pts: 30, k: 'stat', of: 'smash', goal: 50, inc: true, art: 'hammer', bg: 'purple' },
  { id: 'win10', n: 'Match Fit', d: 'Win 10 matches', pts: 20, k: 'wins', goal: 10, inc: true, art: 'shoe', bg: 'purple' },
  { id: 'win50', n: 'Tour Veteran', d: 'Win 50 matches', pts: 50, k: 'wins', goal: 50, inc: true, art: 'laurel', bg: 'blue' },
  { id: 'daily10', n: 'Daily Grind', d: 'Complete 10 daily challenges', pts: 30, k: 'stat', of: 'daily', goal: 10, inc: true, art: 'checklist', bg: 'mint' },
  { id: 'streak7', n: 'Seven Day Swing', d: 'Play 7 days in a row', pts: 30, k: 'streak', goal: 7, art: 'calendar', bg: 'blue' },
  { id: 'rackets', n: 'Racket Collector', d: 'Own every racket in the pro shop', pts: 50, k: 'rackets', goal: 9, art: 'rackets', bg: 'orange' },

  // titles
  { id: 'title1', n: 'First Silverware', d: 'Win a tournament', pts: 20, k: 'titles', art: 'cup', bg: 'purple' },
  { id: 'title10', n: 'Trophy Cabinet', d: 'Win 10 tournaments', pts: 50, k: 'titles', goal: 10, inc: true, art: 'cabinet', bg: 'mint' },
  { id: 'flawless', n: 'Untouchable', d: 'Win a tournament without losing a game', pts: 50, k: 'stat', of: 'flawless', art: 'diamond', bg: 'pink' },
  { id: 'sunburst', n: 'Here Comes the Sun', d: 'Win the Sunburst Open', pts: 40, k: 'event', of: 'sunburst', art: 'sun', bg: 'blue' },
  { id: 'terracotta', n: 'Feet of Clay', d: 'Win the Terracotta Open', pts: 40, k: 'event', of: 'terracotta', art: 'pot', bg: 'mint' },
  { id: 'crown', n: 'Lawn Royalty', d: 'Win the Crown Lawn Championships', pts: 40, k: 'event', of: 'crown', art: 'crown', bg: 'green' },
  { id: 'skyline', n: 'City Lights', d: 'Win the Skyline Open', pts: 40, k: 'event', of: 'skyline', art: 'skyline', bg: 'navy' },
  { id: 'slams', n: 'Career Grand Slam', d: 'Win all four slams at least once', pts: 100, k: 'slams', goal: 4, inc: true, art: 'fourstars', bg: 'purple' },
  { id: 'events', n: 'Around the World', d: 'Win each of the 12 tournaments at least once', pts: 100, k: 'events', goal: 12, inc: true, art: 'globe', bg: 'orange' },
  { id: 'rank10', n: 'Top Ten', d: 'Reach the top 10 of the World Court Union ranking', pts: 40, k: 'rank', of: 10, art: 'podium', bg: 'blue' },
  { id: 'rank1', n: 'World Number One', d: 'Reach number 1 in the World Court Union ranking', pts: 100, k: 'rank', of: 1, art: 'summit', bg: 'pink' },

  // each era's great
  { id: 'iceberg', n: 'Icebreaker', d: 'Beat The Iceberg in the 70s', pts: 30, k: 'beat', of: 'iceberg', art: 'face', bg: 'blue' },
  { id: 'netqueen', n: 'Royal Upset', d: 'Beat Net Queen in the 80s', pts: 30, k: 'beat', of: 'netqueen', art: 'face', bg: 'purple' },
  { id: 'acemachine', n: 'Return to Sender', d: 'Beat Ace Machine in the 90s', pts: 30, k: 'beat', of: 'acemachine', art: 'face', bg: 'orange' },
  { id: 'maestro', n: 'Final Movement', d: 'Beat The Maestro in the 2000s', pts: 30, k: 'beat', of: 'maestro', art: 'face', bg: 'mint' },
  { id: 'rubber', n: 'Snapped Elastic', d: 'Beat The Rubber Man in the 2010s', pts: 30, k: 'beat', of: 'rubber', art: 'face', bg: 'navy' },

  // a full season of each era
  { id: 'era70s', n: 'Vinyl and Wood', d: 'Finish a season in the 70s', pts: 30, k: 'era', of: '70s', art: 'vinyl', bg: 'orange' },
  { id: 'era80s', n: 'Mixtape', d: 'Finish a season in the 80s', pts: 30, k: 'era', of: '80s', art: 'cassette', bg: 'pink' },
  { id: 'era90s', n: 'Player Two', d: 'Finish a season in the 90s', pts: 30, k: 'era', of: '90s', art: 'handheld', bg: 'purple' },
  { id: 'era00s', n: 'New Millennium', d: 'Finish a season in the 2000s', pts: 30, k: 'era', of: '00s', art: 'flipphone', bg: 'mint' },
  { id: 'era10s', n: 'Going Viral', d: 'Finish a season in the 2010s', pts: 30, k: 'era', of: '10s', art: 'smartphone', bg: 'blue' },
];
