# Voicelab

A voice-training app for trans people: live pitch scope, resonance map, guided animated warm-ups,
a Duolingo-style lesson path, a saved library of your own recordings, and an optional Body toolkit
(animated posture cues, measurement and size tracking, a transition timeline, and makeup practice).

Everything runs on your own computer. Nothing is uploaded anywhere.

## Download and install

Get the latest version from the **[Releases page](../../releases/latest)**.

**Windows:** download `Voicelab-Setup-<version>.exe` and run it. Windows may show "Windows protected your PC" because the installer isn't signed. Click **More info**, then **Run anyway**. Start Voicelab from the Start menu. A black window opens (leave it open while you use the app) and your browser opens Voicelab.

**Linux:** download `voicelab-<version>-linux-x64.tar.gz`, then in a terminal:

    tar xzf voicelab-*-linux-x64.tar.gz
    cd voicelab-*-linux-x64
    ./install.sh

Then start it from your app menu, or run `voicelab`. To remove it, run `./uninstall.sh`.

**First time:** your browser will ask to use the microphone. Say yes. Voicelab only listens while you are on a practice screen, and nothing leaves your computer.

**Updating:** install the newer version over the old one. Your recordings, profiles and settings are kept.

**Where your data lives:** Windows `%APPDATA%\Voicelab`, Linux `~/.local/share/Voicelab`. Back that folder up if you want to keep your recordings. Uninstalling never deletes it.

**If something is off**

- The page doesn't open: go to http://localhost:8742 in your browser.
- "Port in use": another program is using 8742. Start Voicelab with `VOICELAB_PORT=9000` set.
- No microphone: check the browser's address-bar permission icon, and that the right mic is selected in your system sound settings.

## User guide

The full guide, with screenshots of every screen, is in **[docs/GUIDE.md](docs/GUIDE.md)**. It is also built into the app (click **User guide** at the bottom of the sidebar) and installed with it, so you always have a copy offline.

| | |
|---|---|
| ![Practice](docs/img/02-practice.png) | ![Body: movement cues](docs/img/13-body-cue.png) |
| **Practice:** live pitch, resonance, recordings and friendly coaching | **Body:** animated movement cues, tracking, timeline and makeup |
| ![Sing: singers](docs/img/06-sing-singers.png) | ![Path](docs/img/01-path.png) |
| **Sing:** range finder, note trainer, songs and singers | **Path:** guided lessons with stars and streaks |

## Run from source (for tinkering)

    ./start.sh      # starts the local server and opens the app in a new browser window
    ./stop.sh       # stops the server

Needs only `python3` (standard library, no installs). Open http://localhost:8742 if the window does not appear.
Use another browser with `VOICELAB_BROWSER="google-chrome --new-window" ./start.sh`.
Use another port with `VOICELAB_PORT=9000 ./start.sh`.

## Where your data lives (both are git-ignored)

- `recordings/`  one WAV file per take, named by date and time, e.g. `2026-11-15_17-41-03.wav`.
  The first profile saves here directly; every other profile gets its own sub-folder (`recordings/sam/`).
- `tracks/`  songs you add to sing along with (your own files, never committed)
- `data/photos/`  optional photos you attach to singer cards
- `data/voicelab.db`  SQLite database

| table      | holds                                             |
|------------|---------------------------------------------------|
| profiles   | name, pronouns, voice goal, notes, colour, voice baseline |
| app_meta   | which profile was used last                        |
| settings   | per profile: zone, resonance goal, mic boost, theme, daily goal |
| progress   | per profile: best stars per lesson                 |
| xp_log     | per profile: every XP gain with its date (streaks come from this) |
| awards     | per profile: badges and the date each was earned   |
| themes     | colour themes (seeded on first run)                |
| takes      | per profile: one row per recording (file, stats, pitch trace) |
| tracks     | per profile: songs you added to sing along with (files live in `tracks/`) |
| entries    | per profile: Body tab logs (measurements, goals, clothing sizes, hair sessions, milestones, makeup looks) |

Takes have a `kind` (`talk` or `sing`) and an optional song name. Singing recordings get a `_sing` suffix. Singer photos you add live in `data/photos/`.

Body settings (units, HRT start date, reminders, skin notes, product shelf, skills) live in the `settings` table.

## Layout

    server.py        local server + SQLite + REST API (127.0.0.1 only)
    index.html       the page
    css/style.css    styling
    js/core.js       helpers, state, server client, sounds
    js/audio.js      pitch and resonance detection, microphone
    js/draw.js       scope, resonance map, session graph
    js/live.js       Practice tab: scope, recording, sentence generator, quick check
    js/library.js    My recordings
    js/coach.js      turns pitch/resonance data into friendly feedback
    js/lessons.js    lesson path and exercises
    js/warmups.js    animated warm-ups
    js/profile.js    profile page, awards, themes, settings
    js/profiles.js   profile switcher, add and delete
    js/baseline.js   "Set my baseline" calibration for resonance
    js/body.js       Body tab: animated cues, reminders, mirror mode
    js/body-track.js Body tab: measurements, sizes, hair, timeline
    js/body-makeup.js Body tab: makeup builder, shelf, looks, skills
    js/sing.js       Sing tab: range finder, note trainer, sing-along songs, singers
    js/main.js       navigation and startup

## Notes

- The server only listens on 127.0.0.1, checks the Host header, and requires a custom header on every write.
- Resonance is scored against your own baseline: 0 is your everyday voice, 100 is your goal voice (set it in Profile).
- Pitch uses the YIN algorithm. Resonance is a rough estimate from LPC formants; use it to compare yourself, not as an exact number.
- The Body timeline uses averages published by the Endocrine Society, WPATH and Dutch clinic studies (links are in the app). They are for orientation only: real timelines vary a lot, and nothing in Voicelab tracks medication.
- The mirror camera is live only and nothing from it is recorded or saved.

## Notes on recent changes

- **User guide**: `docs/GUIDE.md` (source), `docs/guide.html` (built by `python3 tools/build_guide.py`) and `docs/img/` (screenshots). The app serves it at `/docs/guide.html`, and both installers include it. After editing `GUIDE.md`, rebuild `guide.html`.
- **Body > Move** now has 13 animated cues, including walking (hips, one foot in front of the other from above, shorter stride with soft knees), sitting down and standing up, turning around, and phone at chest height. *Animate* loops between the common habit and the try-this version; *Habit* and *Try this* pause on each one.
- **Sing > Singers > Look up**: when a Wikipedia article names a voice type but no note range, the Low/High boxes start at the typical range for that voice type (soprano C4-C6, mezzo-soprano A3-A5, contralto F3-F5, countertenor E3-E5, tenor C3-C5, baritone A2-A4, bass E2-E4, from Wikipedia's "Vocal range" and "Voice type" articles). It is labelled as a guideline, not the singer's own range, and is saved that way.

## Publishing downloads on GitHub

1. Put the project in a GitHub repo (your private data is already git-ignored).
2. Tag a version and push it:
   ```
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. `.github/workflows/release.yml` builds `Voicelab-Setup-1.0.0.exe` (Windows installer, via PyInstaller + Inno Setup) and `voicelab-1.0.0-linux-x64.tar.gz` (binary + `install.sh`), and attaches both to a Release. You can also run it by hand from the Actions tab to test the build.

Packaged builds keep your data in `%APPDATA%\Voicelab` (Windows) or `~/.local/share/Voicelab` (Linux), so updates and uninstalls never touch your recordings. Set `VOICELAB_HOME` to put it somewhere else. From source nothing changes: `start.sh` on Linux, `start.bat` on Windows (needs Python).

Windows will show a "Windows protected your PC" warning for an unsigned installer: click *More info*, then *Run anyway*. Removing the warning needs a paid code-signing certificate.
