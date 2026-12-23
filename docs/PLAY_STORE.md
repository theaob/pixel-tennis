# Google Play listing

Everything needed to fill in the Play Console for **The AoB's Pixel Tennis** (`com.onurbaykal.tennis`).
Graphics are in [`docs/store/`](store/). The privacy policy is published from [`site/`](../site/) by the
Pages workflow to https://theaob.github.io/pixel-tennis/privacy.html.

## Store listing

**App name** (30 max): `The AoB's Pixel Tennis` (22)

**Short description** (80 max):

> Pixel-art tennis through the eras: play the world tour from the 70s to today!

**Full description** (4000 max):

```text
Grab a racket and play through the history of tennis, one pixel at a time.

The AoB's Pixel Tennis is a fast, colourful arcade tennis game made for one thumb on the stick and one on the shot buttons. Start in the 70s with a wooden racket and a white ball, win your way up the ranking, and play on through the 80s, 90s, 2000s, 2010s and today.

SIX ERAS OF TENNIS
• Each era has its own field of stars, ball, rackets and court colours
• Face rivals inspired by each era's legends: The Iceberg, Net Queen, The Volcano, The Rubber Man and many more
• Serve-and-volleyers rush the net, clay grinders loop it back, big hitters go for broke: every star plays their own way
• Finish a season to unlock the next era. Every era keeps its own tour and progress

A FULL SEASON ON TOUR
• 12 tournaments a year: 4 Slams, 1000s and 500s on hard, clay and grass
• Every event has its own court, host country and crowd, from day sessions to night matches under the lights
• Earn ranking points and titles, and climb the World Court Union: one mixed ranking for men and women
• A year calendar shows where the tour goes next

EASY TO PICK UP, FUN TO MASTER
• Four charged shots: topspin, slice, lob and drop
• Hit the hot spots, jump for smashes and fill your meter for a super shot you aim yourself
• Eagle Eye replays for close line calls, and an umpire who calls the score
• Auto-move for relaxed play, or take full control of your player like a pro
• An interactive tutorial teaches every shot in a real rally

PRO SHOP AND PLAYERS
• Rackets follow the eras: wood, steel, graphite, wide body, poly spin and carbon
• Kits to dress your player
• Unlock new players from around the world, each with their own strengths
• Daily bonus and daily challenges
• 40 achievements to earn, also on Google Play Games

PLAYS ANYWHERE
• Play offline: no account needed, no ads, no in-app purchases
• Small download, made for portrait play on phones

All players and tournaments are fictional. Names are made-up nicknames and no real player is depicted.
```

**Category:** Game › Sports. **Tags** (pick up to 5): Tennis, Sports, Arcade, Pixel art / Retro, Offline.

**Contact details:** email (required, shown publicly), website `https://theaob.github.io/pixel-tennis/`.

## Graphics

| Asset                       | File                                                     | Spec                                        |
| --------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| App icon                    | [`store/icon-512.png`](store/icon-512.png)               | 512×512 PNG, made by `scripts/icon`         |
| Feature graphic             | [`store/feature-graphic.png`](store/feature-graphic.png) | 1024×500 PNG                                |
| Phone screenshots (8, 9:16) | [`store/screenshots/`](store/screenshots/)               | 1080×1920 PNG, upload in the numbered order |

Screenshot captions: 1 Smash, slice, lob & drop · 2 Tennis from the 70s to today · 3 Six eras of tennis legends ·
4 A full season on tour · 5 One ranking for all · 6 Clay, grass & hard courts · 7 Era rackets in the pro shop ·
8 Night sessions under the lights.

To retake them after a visual change, run the dev server (`npm run dev -- --port 5199`) and
`node scripts/store/screenshots.mjs` (needs Playwright). Scene names after the command retake only those,
e.g. `01-rally feature`.

## App content answers

- **Privacy policy:** `https://theaob.github.io/pixel-tennis/privacy.html`
- **App access:** all functionality is available without special access.
- **Ads:** No, the app does not contain ads.
- **Content rating (IARC questionnaire):** category _Game_. Answer No to violence, blood, sexual content, language,
  controlled substances, crude humour and gambling (coins are earned in play, cannot be bought or cashed out). No
  user-to-user communication, no sharing of location, no digital purchases, no unrestricted internet. Expected
  rating: Everyone / PEGI 3 / USK 0.
- **Target audience and content:** choose **13 and over** (13–15, 16–17, 18+). Picking an under-13 group puts the
  app under the Families policy and its extra review; the game is still fine for kids to play.
- **Data safety:**
  - Until Google Play Games is switched on ([PLAY_GAMES.md](PLAY_GAMES.md)): nothing is collected or shared.
    (Progress is stored only on the device. Data processed only on device does not count as collected.)
  - From the first release with Play Games on, answer **Yes** to collecting data, because Google's SDK does. Google leaves
    the exact answers to the developer; this is our reading of its
    [data disclosure page](https://developer.android.com/games/pgs/data-collection):
    - _Personal info › User IDs_ (the Play Games player): collected, for app functionality.
    - _App activity › App interactions_ (achievements and their progress): collected, for app functionality.
    - _App info and performance › Diagnostics_, and the SDK's own analytics: collected, for analytics.
    - Nothing is shared with other companies. Encrypted in transit: **Yes**. Players can ask for deletion: **Yes**, in
      their Play Games profile or Google account.
- **Government apps / financial features / health / news:** No.
- **Advertising ID:** the app does not use it (no ads or analytics SDKs).

## What Onur does in Play Console

1. Create a developer account at https://play.google.com/console (one-time US$25, identity verification).
2. **Create app:** name _The AoB's Pixel Tennis_, default language English (US), **Game**, **Free**, accept the
   declarations.
3. Turn on GitHub Pages once: repo **Settings › Pages › Source: GitHub Actions**, then run the _Pages_ workflow
   (or merge this PR). Check https://theaob.github.io/pixel-tennis/privacy.html opens.
4. **Dashboard › Set up your app:** fill in App access, Ads, Content rating, Target audience, Data safety,
   Government apps, Financial features, Health, Privacy policy, using the answers above.
5. **Grow › Store presence › Main store listing:** paste name and descriptions, upload icon, feature graphic and
   screenshots. **Store settings:** category Sports, tags, contact email and website.
6. **Testing › Internal testing:** create a release, upload `app-release.aab` from the latest Android run's
   `pixel-tennis-release` artifact, keep Play App Signing on, add yourself as a tester and install it.
7. **Personal accounts only (created after Nov 2023):** before production access, run a **closed test with at
   least 12 testers opted in for 14 days in a row**, then apply for production from the Dashboard.
8. **Production:** pick countries, create the release from the tested AAB, send for review (first review can take a
   few days).

Every CI run makes a new `versionCode`, so any later AAB can be uploaded straight away. Bump `versionName` in
`package.json` and `android/app/build.gradle` for user-visible releases.
