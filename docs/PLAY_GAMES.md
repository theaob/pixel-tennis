# Google Play Games

The game keeps its own achievements (trophy button on the start screen), on the web and in the app. In the Android
app it also sends them to Google Play Games, once the steps below are done. Until then that part is off
(`app_id` is 0 in `android/app/src/main/res/values/games-ids.xml`) and nothing talks to Google.

## Switching it on (once, in Play Console)

The app must already exist in Play Console, with one signed AAB uploaded to internal testing
([PLAY_STORE.md](PLAY_STORE.md)), so that Google has made its app signing key.

1. **Grow users › Play Games Services › Setup and management › Configuration:** choose _No, my game doesn't use Google
   APIs_, name it _The AoB's Pixel Tennis_ and create it.
2. **Credentials › Configure:** fill in the OAuth consent screen (app name, your email). Its scopes must include `games`
   and `games_lite`. Then **publish** the consent screen.
3. **Add credential › Android:** create an OAuth client with package name `com.onurbaykal.tennis` and the SHA-1 of the
   **app signing key** (**Test and release › Setup › App signing**), not the upload key. Choose it back in Play Console
   and save. This is the step that usually goes wrong: with another SHA-1, sign-in just fails.
   The debug APK is signed with a different key, so test with the internal testing release from Google Play.
4. **Achievements › Import achievements:** upload [`store/achievements-import.zip`](store/achievements-import.zip). It
   has all 40, with icons.
5. **Achievements › Get resources › Android (XML):** put that text in
   `android/app/src/main/res/values/games-ids.xml`, replacing the whole file. `npm test` checks that no achievement is
   missing. Build, and upload the new AAB to internal testing.
6. **Testers:** add your own Google account (or the internal testing track). It can take a couple of hours to work.
7. Before releasing that build: update **Data safety** ([PLAY_STORE.md](PLAY_STORE.md)) and publish the Play Games Services
   project (**Publishing**), _before_ the app itself, or sign-in fails for everyone who is not a tester.

Once published, an achievement cannot be deleted, and cannot switch between one-off and counted.

## How it works

- `src/config/achievements.js` is the list. `src/core/achievements.js` works out progress from the saved profile, so
  players get credit for most of what they did before achievements existed.
- `src/core/playgames.js` matches achievements to Google's ids by name (_Off the Mark_ is `achievement_off_the_mark`), so
  the names here and in Play Console must stay the same.
- Google signs the player in by itself when the app starts. If it didn't, the achievements screen has a connect button.
  On connecting, everything earned so far is sent. Play services keeps unlocks made offline and sends them later.
- While connected, Google shows its own note for a new achievement, so the game doesn't show one during play.

## Adding achievements

Add rows to the list (see [ARCHITECTURE.md](ARCHITECTURE.md)), then make an import file with only the new ones:

```sh
node scripts/store/achievements.mjs newid1,newid2
```

Import it, and repeat step 5. Run the script without ids to rebuild the full file. Google allows 2000 points in total;
the first 40 use 1335.
