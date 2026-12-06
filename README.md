# Pixel Rally

A mobile-first 3D pixel-art tennis game in a single HTML file (three.js r128 from a CDN, no build step).

## Play

Open `index.html` in a browser, or serve the folder (for example `python3 -m http.server`) and open it on your phone.

## Features

- Toon-shaded 3D court with a fitted camera (36° tilt in portrait, 30° in landscape) and doubles alleys
- Four charged shots (topspin, slice, lob, drop), hot spots, jump smashes and a super shot with aim
- Umpire on a high chair who calls the score (optional speech voice)
- Eagle Eye replay for close line calls
- World tour with 8 opponents, unlockable players, pro shop (kits, rackets, courts), daily bonus and challenges
- Touch controls (floating stick + shot pad) and keyboard: WASD/arrows to move, J/K/U/I for top/slice/lob/drop, Space for super

Progress is saved in `localStorage`.
