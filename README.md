# The AoB's Pixel Tennis

A mobile-first 3D pixel-art tennis game built with [three.js](https://threejs.org/) (r128) and [Vite](https://vite.dev/).

## Play / develop

```sh
npm install
npm run dev        # dev server with hot reload; also on your LAN, open the printed URL on your phone
npm run build      # one self-contained dist/index.html (JS and CSS inlined)
npm run preview    # serve the build
npm test           # unit tests (physics, scoring, progress)
npm run lint       # ESLint
npm run format     # Prettier
```

The build is a single HTML file, so it can be hosted anywhere or published as an artifact, like the original.

## Features

- Toon-shaded 3D court with a fitted camera (36° tilt in portrait, 30° in landscape) and doubles alleys
- Four charged shots (topspin, slice, lob, drop), hot spots, jump smashes and a super shot with aim
- Umpire on a high chair who calls the score (optional speech voice)
- Eagle Eye replay for close line calls
- Tour calendar: a season of 12 tournaments (4 slams, 1000s and 500s), each with its own court look and host country, ranking points and titles; 8 opponents to unlock, pro shop (kits, rackets), daily bonus and challenges
- Eras: play the tour in the 70s, 80s, 90s, 2000s, 2010s or today, against stars inspired by each era (made-up nicknames, no real names), in one mixed men's and women's ranking (World Court Union)
- 40 achievements with pixel medals, also on Google Play Games in the Android app ([docs/PLAY_GAMES.md](docs/PLAY_GAMES.md))
- Touch controls (floating stick + shot pad) and keyboard: WASD/arrows to move, J/K/U/I for top/slice/lob/drop, Space for super

Progress is saved in `localStorage` (key `pixelRally.v2`).

## Android

The game is also packaged as an Android app (`com.onurbaykal.tennis`) with Capacitor. Every CI run uploads a debug APK; see [docs/ANDROID.md](docs/ANDROID.md) for local builds and release signing.

Google Play listing text, graphics and Play Console steps: [docs/PLAY_STORE.md](docs/PLAY_STORE.md). The privacy policy is served from `site/` by GitHub Pages.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the code is organised.
