# Architecture

Plain ES modules, bundled by Vite. three.js is the only runtime dependency and is pinned to `0.128.0`
(the version the game was built on; newer releases change colour management and lighting, so upgrade
deliberately and re-check the look).

```
index.html            markup for the HUD, pad and screens
src/
  main.js             boot + game loop (fixed 120 Hz simulation, render every frame)
  assets/logo-anim.png  animated start screen logo: 16-frame strip of the app icon scene
                        (scripts/icon/generate.py logo); played by .logo in styles/screens.css
  config/
    court.js          court dimensions, ball radius, DT, gravity
    data.js           roster, shots, shop, challenges (balance lives here)
    tour.js           tour calendar: tiers, rounds, surfaces, dates, each event's court look and host country
    eras.js           eras (70s to today): each era's stars, AI play styles, ball, court grade; the association
    looks.js          body build from the stats, kit pattern and colours by era, racket head sizes
    myplayer.js       your own player: every look option, defaults, clean-up of saved looks, look -> roster entry
    tutorial.js       tutorial lessons: text, what counts as a good rep, hints
    achievements.js   every achievement: name, points, goal, medal; also feeds the Play Console import file
    sounds.js         every sound effect as a recipe of layers (tone or noise, pitch slide, length, loudness)
  core/
    util.js           $, clamp, lerp, rnd, hex, ease, show/hide
    save.js           S (saved profile), load/save, daily streak, roster lookups
    tour.js           next tournament match, draws, AI level by round, results, ranking points
    achievements.js   achievement progress from the saved profile (S.st counters, S.ach earned)
    playgames.js      bridge to Google Play Games (PlayGamesPlugin.java); does nothing on the web
    audio.js          chiptune blips, vibration, umpire speech (VoicePlugin.java on Android)
  game/               rules and simulation; no three.js scene building
    state.js          G (live match state), ST (both players' stats)
    physics.js        stepBall, shoot (aim solver), inBounds, planFor (landing prediction)
    players.js        me / opp characters
    serve.js          toss and serve
    hitting.js        launch(), player contact, shot quality and rewards
    ai.js             opponent movement speed, shot choice, errors
    match.js          points, line calls, game/match end
    scoring.js        umpire score calls
    umpire.js         umpire chair, figure and speech bubble
    replay.js         Eagle Eye close-call replay
    progress.js       daily challenge progress and lifetime counts
    achievements.js   hands out achievements during play and tells Google Play
    tick.js           one simulation step: ball, contacts, movement
    tutorial.js       interactive tutorial: coach feeds, lesson card, events from serve/hitting/match
  render/
    scene.js          renderer, scene, camera, lights, toon mesh helpers
    court.js          court, net, walls, trees, clouds; court recolouring
    crowd.js          stands and spectators: follow the ball, cheer points, gasp at close calls
    characters.js     character model: body, kit, hair, racket
    pose.js           character animation: run cycle, ready stance, wind-up, swings, serve
    loft.js           smooth meshes from a stack of oval rings (used by characters.js)
    effects.js        ball, trail, decals, puffs, flash, charge glow
    camera.js         resize, fitted camera for matches and the start screen demo
    frame.js          per-frame visuals and camera driven by G
    studio.js         live preview behind the "Your player" screen: camera, turning, test swings
    flipbook.js       plays the pixel-art animations (hit burst, ground ring, dust); shapes.js says what each texel is
    bits.js           flying pixels in one draw call: sparks, court dust, confetti
  input/
    controls.js       stick/key state, stickVec()
    input.js          pointer, shot buttons, keyboard; pressShot / pressSuper
  ui/
    feedback.js       judge, banner, toast, coach
    portrait.js       pixel head-and-shoulders portraits from a roster entry's colours and look
    icons.js          one-colour menu icons and the shop's shirt and racket pictures
    hud.js            scoreboard, meters, pad highlights, coaching line
    screens.js        start screen, player picker, tutorial buttons, daily, shop, pause, result
    custom.js         "Your player" screen: tabs, option controls, undo and random
    calendar.js       tour calendar: year planner (month grids, event days in court colours) and list view
    achievements.js   achievements screen
    medals.js         achievement medals, drawn as pixel grids (also the Google Play icons)
    skin.js           pixel-art UI skin: frames, shot balls, coins as SVG data URLs in CSS vars; setAccent()
                      tints the menus with the next tournament's court colour (--court)
  styles/             CSS split by area, imported in order by main.css
test/                 Vitest unit tests for pure logic
```

## Conventions

- **Shared state is mutated, never reassigned.** `G`, `ST`, `S` and `CB` are single objects every module imports.
  `me`, `opp` (players.js) and `RP` (replay.js) are rebuilt by their own module and read as live bindings.
- **Simulation vs rendering.** `game/tick.js` runs at a fixed `DT` (1/120 s) and is scaled by `G.ts` (slow motion).
  `render/frame.js` runs once per animation frame with real time and only reads game state.
- **Coordinates.** Metres, origin at the centre of the net, y up. The player is on +z, the opponent on -z.
  Sides are `'p'` and `'o'`.
- **Scene order.** `main.js` imports scene, court, umpire and effects first and in that order, which fixes the
  order meshes are added. Keep it when adding world objects.
- **Short names.** Hot-path fields keep the original compact names; `state.js` documents each one
  (`pp/op` points, `pg/og` games, `pe/oe` super meters, `lv` level, ...).

## Adding things

- A new player or shop item: add a row in `config/data.js`. A new era star: add them to their era in `config/eras.js`
  (the body build and kit come from `config/looks.js`; `look` in the row overrides them; made-up nickname, never a real name; a new country also needs a flag in `ui/flags.js`). A new tournament or court look: add an event to `CALENDAR` in `config/tour.js` (and its host flag in `ui/flags.js`).
- A new look option for your own player: add a field (or a value) in `config/myplayer.js` with its default in `PIP`,
  pass it on in `lookToPlayer()`, and draw it in `render/characters.js` and `ui/portrait.js`. Looks never change stats.
- A new shot: add it to `SHOT`, a button in `index.html` with `data-s="<name>"`, a colour in `styles/theme.css`
  and a ball in `BALLS` in `ui/skin.js`.
- A framed UI element: add its selector to the frame list in `styles/theme.css`, then set `--fr: var(--fr-<name>)`
  (a frame from `FRAMES` in `ui/skin.js`) and, if it is not 2 rings thick, `--k`.
- A new screen: a `section.ov.sheet` (title `.bar` with a `.back` button, scrolling `.body`) or a pop-up
  `section.ov.dim` with a `.card` in `index.html`, logic and wiring in `ui/screens.js`.
- A new tutorial lesson: add a step to `config/tutorial.js` (and a feed type in `game/tutorial.js` if it needs one).
  The tutorial is a match with `G.tut` set: nothing is scored, the coach never returns the ball, and
  `tutEvent()` reports serves, shots, knock-downs and misses to the current lesson.
- A new achievement: add a row to `config/achievements.js` and a picture to `ART` in `ui/medals.js`; if it counts
  something new, call `tally('<key>')` where it happens. Then add it in Play Console too: see [PLAY_GAMES.md](PLAY_GAMES.md).
- A new sound: add a recipe to `config/sounds.js` and call `sfx('<name>')`, or `sfxAt('<name>', position)` for one made
  on the court. Every shot in `SHOT` needs a sound with its own name (`test/sounds.test.js` checks).
