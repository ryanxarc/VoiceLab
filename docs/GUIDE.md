# Voicelab User Guide

Voicelab is a private voice-training app for trans and questioning people. It listens to your voice through your microphone, shows you where your pitch and resonance land, gives you gentle practice paths and warm-ups, and adds an optional Body toolkit (movement cues, measurement tracking, a transition timeline and makeup practice). It also has a Sing section for finding your range and singing along with songs.

Everything runs on your own computer. Your recordings, progress and notes are never uploaded anywhere.

**Contents**

1. [Before you start](#1-before-you-start)
2. [A quick tour of the screen](#2-a-quick-tour-of-the-screen)
3. [Your first ten minutes](#3-your-first-ten-minutes)
4. [Path: guided lessons](#4-path-guided-lessons)
5. [Practice: live feedback and recordings](#5-practice-live-feedback-and-recordings)
6. [Warm-ups](#6-warm-ups)
7. [Sing: range, notes, songs and singers](#7-sing-range-notes-songs-and-singers)
8. [Body: movement, tracking, timeline and makeup](#8-body-movement-tracking-timeline-and-makeup)
9. [Profile: you, your settings and your badges](#9-profile-you-your-settings-and-your-badges)
10. [Your data and your privacy](#10-your-data-and-your-privacy)
11. [Updating and uninstalling](#11-updating-and-uninstalling)
12. [Troubleshooting](#12-troubleshooting)
13. [Glossary](#13-glossary)
14. [Safety and limits](#14-safety-and-limits)

---

## 1. Before you start

### What Voicelab can and can't do

Voicelab **measures** two things from your voice:

- **Pitch**, how high or low your voice is, shown in hertz (Hz) and as a musical note.
- **Resonance (estimate)**, a rough measure of how bright and forward or dark and rounded your sound is, based on the shape of the space your voice moves through.

It does **not** judge your tone, your technique or whether you sound like a particular gender. A voice is more than pitch. Intonation, pacing, word choice, ease and confidence all matter, and Voicelab can only see some of that. Treat the numbers as a mirror, not a grade.

### Installing

Download the installer for your system from the project's Releases page.

- **Windows:** run `Voicelab-Setup-<version>.exe`. If Windows says "Windows protected your PC", choose **More info**, then **Run anyway** (the installer is unsigned, which is normal for small free projects). Start Voicelab from the Start menu.
- **Linux:** unpack `voicelab-<version>-linux-x64.tar.gz`, open a terminal in the new folder and run `./install.sh`. Then start Voicelab from your app menu, or type `voicelab`.

When Voicelab starts, a small black window opens. That window is the Voicelab server. **Leave it open while you use the app** and close it when you are done. Your browser then opens to `http://localhost:8742`, which is a page that lives only on your own computer.

### Allow the microphone

The first time you press **Start listening** your browser asks to use the microphone. Choose **Allow**. Voicelab only listens while you are on a screen that needs it, and the sound is processed on your computer.

Use a quiet room. A headset or a mic close to your mouth gives the most reliable readings. If you use speakers while singing along to a song or a reference note, switch to headphones so the sound does not leak into the mic.

---

## 2. A quick tour of the screen

![The Path screen](img/01-path.png)

**Left sidebar.** Six sections: **Path**, **Practice**, **Sing**, **Warm-ups**, **Body** and **Profile**.

**Top bar.** From left to right:

- Your **profile chip** (click it to switch profile).
- Your **streak**, the number of days in a row you have practiced.
- Your **XP** (experience points) for lessons and warm-ups.
- The **daily goal ring**, which fills as you earn your daily XP target.
- A **sound** button that turns Voicelab's chimes and reference tones on and off.

**Colors you will see everywhere**

| Color | Meaning |
|---|---|
| Pink | **In your zone**, the pitch range you chose as your target |
| White | **Gray area**, just outside your zone |
| Blue | **Below your zone** |
| Red | **Above your zone** |

---

## 3. Your first ten minutes

You do not have to do things in this order, but it works well.

1. **Open Profile** and enter a name, pronouns (optional) and your **voice goal**. Voicelab adapts its tips to the goal you pick: feminine, androgynous, masculine or exploring.
2. **Check your target zone** under Profile > Settings. The presets are starting points. Pick the one closest to what you want, or type your own range in hertz.
3. **Set your baseline** (about one minute). You say one sentence in your everyday voice and again in your brightest comfortable voice. Voicelab uses the difference to scale the resonance number to *your* voice. Without it, resonance is not calibrated and the number means less.
4. **Do the first Path lesson**, Belly breathing. It is gentle and takes two minutes.
5. Go to **Practice**, press **Start listening**, press **New sentence** and read the sentence out loud. Watch where the glowing dot lands.
6. If something is tight or hurts, stop and rest. See [Safety and limits](#14-safety-and-limits).

---

## 4. Path: guided lessons

The Path is a short course in five units. Each unit builds on the one before.

| Unit | Title | What it covers |
|---|---|---|
| 1 | Wake up your voice | Breathing, lip trills, finding a comfortable hum, straw hums. Gentle starts, no pressure. |
| 2 | Find your zone | Touch the zone, matching notes, sirens, holding steady, gentle waves. |
| 3 | Stay there | Longer holds, easy phrases, counting aloud, going from held notes to words. |
| 4 | Brighter resonance | Forward buzz, bright vowels, bright phrases. Lighter and more forward sound. |
| 5 | Real talk | The Rainbow Passage, talking about your day, and a final challenge. |

### Lesson types

- **Warm-up lessons** walk you through an animated exercise (see [Warm-ups](#6-warm-ups)).
- **Hold lessons** ask you to keep a steady sound in your zone for a number of seconds.
- **Match lessons** play a note and ask you to sing it back.
- **Glide lessons** show a ribbon on screen. Follow it up, down or in gentle waves with your voice, like a siren.
- **Read lessons** show a phrase or passage to read aloud while Voicelab watches your pitch and resonance.

![A lesson introduction](img/15-lesson.png)

### Stars and XP

When you finish a lesson you earn up to **three stars** and XP. Your best star count for each lesson is kept. Repeating a lesson you already finished earns a smaller amount of XP, so you can practice as often as you like without chasing a number.

Lessons unlock in order. If you want to jump around, turn on **Unlock all lessons** in Profile > Settings.

---

## 5. Practice: live feedback and recordings

![The Practice screen with a recording and feedback](img/02-practice.png)

Practice is where you check in on your voice any time.

### Start listening

Press **Start listening**. The scope in the middle shows your pitch over the last few seconds. The **glowing dot** is your voice right now and the trail behind it is where you just were. The shaded pink band is your zone.

### The three readouts

- **Pitch** shows your pitch in hertz and as a note (for example `185 Hz F#3`), plus a chip that says whether you are in your zone, in the gray area, below or above.
- **Resonance (estimate)** is a 0 to 100 gauge. A small marker shows your goal. Compare takes with each other rather than trusting the exact number.
- **Mic level** tells you whether Voicelab is hearing you. Use the **Boost** slider if you are quiet. It says "quiet" when the sound is too soft to measure.

### Pitch and resonance map

The map plots pitch (up and down) against resonance (left is darker, right is brighter). The pink box is where you want to land. It is a good way to see how the two work together.

### The sentence generator

Not sure what to say? The sentence card gives you something to read. Choose a mode:

- **Everyday**, ordinary phrases like ordering a coffee or greeting a friend.
- **Bright sounds**, sentences full of bright vowels for practicing forward resonance.
- **Questions**, to practice natural rising and falling intonation.
- **Talk for 20 s**, a prompt to speak freely for twenty seconds.

Press **New sentence** for another one.

### Quick check

**Quick check (10 s)** listens for ten seconds while you say the sentence, then tells you how much of your voiced time landed in your zone and your average pitch. It is a fast way to check in without recording a full take.

### Recording a take

Press **Record** while you are listening, speak, then press **Stop**. A take must be at least one second long.

For each take you get:

- **In zone**, the share of your voiced time inside your zone. Silence and pauses are not counted against you.
- **Avg pitch**, your average pitch while voicing.
- **Longest hold**, your longest unbroken stretch inside the zone.
- **Avg resonance**, a rough brightness score on your own scale.
- A **graph** of the take. Click anywhere on it to jump around during playback.
- **Play back**, to hear yourself.

### Coaching tips

After every take Voicelab turns the raw numbers into short, friendly suggestions. Examples: when you drifted lower toward the end of a sentence it suggests a small breath and re-aim before the next one. When your pitch stayed very flat it suggests letting it float a little. When your pitch crept up as you went it suggests that tension may be building and offers a loose-jaw reset.

The tips are encouraging first and specific second. There are never more than four. **Hover or tap a tip** to see the numbers behind it. The tips are suggestions, not a score.

### My recordings

Every take is saved automatically in **My recordings**, grouped by day. Each row shows the time, length and zone used. For each take you can:

- **Play** it back.
- Open **Feedback** to get the coaching tips again for that take.
- **Delete** it. This removes the audio file too.

A small chart, **Time in your zone, take by take**, shows your trend. **Clean up** lets you delete everything older than 30 days or everything at once (you are asked to confirm).

Takes are saved as plain WAV files, named by date and time, so you can open them in any audio program such as Audacity.

---

## 6. Warm-ups

![The warm-ups list](img/07-warmups.png)

Eight short animated exercises, each one to two minutes:

| Warm-up | What it is for |
|---|---|
| Belly breathing | Easy, steady airflow so your throat can stay relaxed |
| Lip trills | Loose lips and flowing air that massage the vocal folds with almost no strain |
| Straw hums | One of the gentlest ways to warm up |
| Sirens and glides | Smooth glides that teach your voice to move through its range without breaks |
| Forward buzz | Feeling the buzz in your lips and face to train a bright, forward resonance |
| Gentle larynx lift | Finding a relaxed, slightly higher larynx position without force |
| Bright vowels | How tongue and lip shape change resonance |
| Jaw and neck release | A loose jaw and neck so every other exercise is easy |

![An animated warm-up](img/08-warmup-open.png)

Each warm-up shows an animated side view of the head and throat and walks you through the steps with a timer. Use **Back**, **Pause** and **Next** to go at your pace. Under the picture are buttons for **Larynx, Vocal folds, Tongue, Soft palate, Lips** and **Breath support**. Tap one to see what that part does and why it matters. Finishing a warm-up earns XP.

If your throat hurts or your voice goes hoarse, stop and rest.

---

## 7. Sing: range, notes, songs and singers

The Sing section is for singing practice. It listens to your **pitch only**, so it cannot judge tone or technique. Stop if anything hurts or feels tight.

### Range

![The Range finder](img/03-sing-range.png)

Your **range** is the span of notes you can sing. Voicelab shows two kinds:

- **Comfortable** is the notes that feel easy and sustainable.
- **Stretch** is the outer edges you can reach but wouldn't live in.

To find them, press **Find my comfortable range**. Hum or sing on "ooh" or "mm" and slide or step down to your lowest easy note, then up to your highest easy note, holding each for about a second. Press **Done**. Then press **Find my stretch range** and go a little beyond, only as far as it feels safe. Voicelab ignores stray blips at the very ends.

Your range is drawn on a piano keyboard. It grows with practice, so check it again in a few months. A range does not decide your voice type on its own.

### Notes

![The Notes trainer](img/04-sing-notes.png)

An ear and voice trainer. Pick an **exercise**: One note, Major scale, Minor scale, Pentatonic or Arpeggio. Tap a key to choose your **start note**. Options:

- **Any octave counts**, so you can sing the note in whichever octave suits your voice.
- **Play each note first**, so you hear it before you sing it.

Press **Start**. Voicelab plays each target note, then listens for you to land on it, and moves to the next when you do. Use headphones so the reference tone does not leak into the mic (the mic pauses briefly while each tone plays).

### Songs

![Sing along with songs](img/05-sing-songs.png)

Sing along with your own music:

1. Press **Add a song** and choose an audio file from your computer (mp3, m4a, wav, ogg, flac). It stays on your computer.
2. Open the song and start singing. A ribbon shows your voice's pitch over time while the song plays.
3. When you stop, Voicelab saves your take. It records your **microphone**, so wear headphones to keep the song out of your recording.

Singing takes are saved separately from talking recordings, in **My singing takes**, so your talking history stays clean. Each take shows stats such as:

- **Range used**, the lowest and highest notes you sang, ignoring a few stray blips.
- **Steady**, how much of your singing was on steady held notes.
- **In comfy range**, the share of your singing inside the comfortable range you saved.
- **Vibrato**, a regular gentle wave in pitch on held notes (4.5 to 7 waves per second is typical). "None" simply means no clear vibrato was found, which is fine.

Friendly coaching tips appear here too.

### Singers

![Compare your range with singers](img/06-sing-singers.png)

Compare your range with singers you like. Voicelab includes a few examples with sources. The ranges are **rough, published approximations** of notes people have sung. They are not exact limits, and they vary by source and by studio versus live.

- Select a singer to see their range as a bar over the piano keyboard. Run the Range finder first and your own range is drawn there too, so you can see how they line up.
- Add your own photo to a card with **Add my own photo**. Voicelab never downloads photos of people for you.
- **Look up a singer** searches Wikipedia for a name you type. It reads back any voice type or note range the article states. **This sends only the name you typed to Wikipedia.** Many articles do not give exact notes. When an article names a voice type but no range, Voicelab fills in the typical range for that voice type (for example, F3 to F5 for a contralto) and labels it clearly as the guideline, not that singer's own range.
- **Add a singer** lets you enter a name and a low and high note yourself.

---

## 8. Body: movement, tracking, timeline and makeup

![The Body screen](img/09-body-move.png)

Body is an **optional** toolkit. Take what helps, skip what does not, and go at your own pace. Everything is a suggestion, never a rulebook, and everything stays on your computer.

It has four tabs: **Move**, **Track**, **Timeline** and **Makeup**.

### Move

Posture and movement cues, each shown as an animated figure.

**The cues:**

1. Head on a string
2. Shoulders down and easy
3. Upper arms in
4. Walking: let your hips move
5. One foot in front of the other
6. Walking: shorter stride, soft knees
7. Sitting
8. Sitting down and standing up
9. Turning around
10. Standing with an easy weight shift
11. Gestures: elbow leads
12. Phone at chest height
13. Face: soft and open

![A movement cue showing the "try this" pose](img/13-body-cue.png)

**How the animation works.** Each cue shows the **common habit** and the **try this** version side by side in time.

- **Animate** loops between the common habit and the try-this version.
- **Habit** pauses on the common habit so you can look closely.
- **Try this** pauses on the corrected version.

Beside the figure you get a short explanation and a few steps. Press **Work on this** to mark a cue you are focusing on.

**Reminders.** Turn on **Posture nudges** and Voicelab shows a small banner (and a notification if you allow it) while it is open, every 10 to 90 minutes as you choose. It rotates through the cues you marked "working on". If you have not marked any, it rotates through all of them. **Try one now** shows one right away.

**Mirror mode.** **Open mirror** turns your camera into a mirror with optional guide lines: a **center line**, a **shoulder level** line and a **head line**. Nothing is recorded or saved.

**Everyday moments.** Quick tips for common situations: waiting in line, at your desk, walking into a room, getting out of a car, picking something up, texting, carrying a bag and talking with friends.

### Track

![Track measurements](img/10-body-track.png)

Track whatever interests you and skip the rest.

- Switch units between **kg / cm** and **lb / in** at the top.
- **Log measurements**: pick a date and fill in any of weight, bust (fullest), underbust, waist, hips, shoulders, thigh and upper arm. Leave any box empty. Measure at a similar time of day.
- **Overview** cards show your latest value, the change since your first entry and a tiny trend line. Tap a card to see its chart.
- Set a **goal** for any measurement. The chart shows a dashed goal line and how far along you are.
- **Waist to hip ratio**, **bust minus underbust** and a **rough bra size** are calculated for you. The bra size is only a starting estimate. Fit varies a lot between brands, so a professional fitting is the best guide.
- **History** lists every entry. Tap the x to delete one.

Further down you can also log **clothing sizes** over time (bra, top, dress, jeans or pants, skirt, underwear, shoes, other) with how each one fit and a note, and keep a **hair removal log** by area and method (laser, electrolysis, shaving, waxing or other).

### Timeline

![The transition timeline](img/11-body-timeline.png)

An orientation tool for what the research says is typical over time on hormone therapy.

1. Enter your **start date** (this is for orientation only; Voicelab does not track medication or doses).
2. **What the averages say** shows bars for changes such as breast growth, fat redistribution, softer skin, muscle changes, body and facial hair, scalp hair loss and others. Each bar has **Starts**, **Building** and **Biggest effect** phases, and a gold **You** marker shows where you are in time. Tap the (i) next to a row for notes.
3. **Your numbers since you started tracking** summarizes your own Track data.
4. **Milestones** is your own log of things worth remembering. Voicelab also adds automatic milestones, such as your first measurements, first hair removal session and first makeup look.
5. **Sources** lists the clinical references behind the averages.

These are averages from clinical observation. Real people range from much faster to much slower, or end up somewhere different. Genetics, age, hormone levels and how you started all matter. Hormones do not change your bone structure or height, and they do not raise your voice pitch, which is where Practice comes in.

### Makeup

![Makeup practice](img/12-body-makeup.png)

- An animated **step-by-step face guide** (nine steps from prep to finishing) with tools, a tip and a common slip for each step. Use **Play**, **Back** and **Next**.
- **Skin notes** to record skin depth, undertone, skin type and any notes (allergies, shades that worked).
- **Starter routines**: Five minute, Everyday and Night out.
- **Product shelf** to track your products by category.
- **Looks log**: log how long each look took, how it felt (1 to 5) and what worked. A chart shows whether you are getting faster.

---

## 9. Profile: you, your settings and your badges

![The Profile screen](img/14-me.png)

### About you

Name, pronouns, **voice goal**, a color and free-form **notes** (goals, what your coach said, how today went). These save automatically. Voicelab's tips use your voice goal to word advice for you.

### Voice baseline

![Setting your baseline](img/17-baseline.png)

A one-minute setup that scales the resonance number to your own voice. You say the same sentence twice: first in your everyday voice, then in your brightest (or, for a masculine goal, deepest and roundest) comfortable voice. After that, **0 is your everyday voice and 100 is your goal voice.** Redo it any time.

### Progress and badges

Cards show your total XP, current streak, best streak, lessons completed and total voice time. **Badges** are earned for milestones such as your first note, three stars on a lesson, a three-day streak and finishing units.

### Theme

Choose a color theme: Pride Night, Midnight Ocean, Forest or Warm Ember.

### Settings

- **Target zone**, with presets (**Feminine**, **Soft feminine**, **Androgynous**, **Masculine**) or your own low and high in hertz. These are starting points. Many people aim somewhere around 165 to 255 Hz for a feminine sound, but pitch is only part of the picture.
- **Resonance goal** slider.
- **Mic sensitivity**. Lower picks up quieter sounds.
- **Daily XP goal**.
- **Unlock all lessons**.
- **Reset all progress**. This clears XP, streaks, awards and lesson progress. Your recordings are kept.

### Multiple profiles

![Switching profiles](img/16-profiles.png)

Click your profile chip (or **Switch, add or delete profiles**) to add people. Each profile has its own progress, awards, settings, baseline, body data and recordings, so a household or a coach and client can share one computer without mixing anything up. Deleting a profile removes its data.

### Support

At the bottom of the Profile and Body screens is a card for **Trans Lifeline**, a peer support line run by trans people for trans and questioning people. You can call even if it isn't a crisis. It is anonymous and confidential. Hours can change, so check their site. If you are in immediate danger, call your local emergency number.

---

## 10. Your data and your privacy

**Your data stays on your computer.** Recordings, progress, measurements, notes and photos are stored locally and are never uploaded.

**Where it lives**

| System | Folder |
|---|---|
| Windows (installer) | `%APPDATA%\Voicelab` |
| Linux (installer) | `~/.local/share/Voicelab` |
| Running from source | The folder you started Voicelab from |

Inside that folder:

- `data/voicelab.db`, your progress, settings, body tracking and notes (a SQLite database).
- `recordings/`, one WAV file per take.
- `tracks/`, songs you added to sing along with.
- `data/photos/`, photos you attached to singer cards.

**Back up** by copying that whole folder. **To move to a new computer,** install Voicelab there and copy the folder over.

**What touches the internet.** Voicelab never uploads your recordings or data. Only two things reach the network:

1. **Singer lookup** sends the name you typed to Wikipedia, and nothing else.
2. The page loads its **fonts** from Google Fonts when you are online. If you are offline it falls back to your system fonts.

The Voicelab server only accepts connections from your own computer, so nothing on your network can reach it.

---

## 11. Updating and uninstalling

**Updating:** download the newer installer and run it over the old version. Your data folder is left alone, so your recordings, profiles and settings are kept.

**Uninstalling:**

- **Windows:** use Settings > Apps, or the Start menu entry. Your data folder is **not** deleted. Remove `%APPDATA%\Voicelab` yourself if you want it gone.
- **Linux:** run `./uninstall.sh` from the download folder. Your data in `~/.local/share/Voicelab` is kept.

---

## 12. Troubleshooting

**The page does not open.** Make sure the Voicelab window (the black server window) is still open, then go to `http://localhost:8742` in your browser.

**"Port in use".** Another program is using port 8742. Start Voicelab with the `VOICELAB_PORT` setting, for example `VOICELAB_PORT=9000`, and open that port instead.

**"Voicelab can't reach its local server".** The server window has been closed. Start Voicelab again. Progress and recordings are not saved while it is not running.

**The mic says "quiet" or I see no pitch.** Check that the right input device is selected in your system sound settings and is not muted. Check the browser's address-bar permission icon allows the microphone. Raise **Boost** under Mic level, or lower **Mic sensitivity** in Profile > Settings. Move closer to the mic.

**My pitch jumps around.** Background noise, a fan or music can confuse pitch detection. Use a quiet room and a closer mic. In Practice, the coach counts sudden jumps and tells you if they might be noise.

**I hear an echo or the tone is picked up while singing.** Use headphones for Notes and Songs.

**The camera mirror will not open.** Allow the camera for this site in your browser. Close any other app that is using the camera.

**Windows shows "Windows protected your PC".** Choose **More info**, then **Run anyway**. The installer is unsigned. This is expected.

**I lost my progress.** Check that you are on the same profile (top-left chip) and that you are running the same data folder as before.

---

## 13. Glossary

- **Hertz (Hz):** how many times per second the vocal folds vibrate. Higher number, higher pitch.
- **Pitch:** how high or low a sound is. Shown in Hz and as a note name like A3.
- **Note names:** a letter and an octave number. Middle C is C4. Higher numbers are higher notes.
- **Semitone:** the distance between neighboring piano keys. Twelve semitones make an octave.
- **Zone:** your target pitch range, shaded pink on the scope.
- **Resonance:** the brightness or darkness of a voice, set mostly by the shape and size of the space above the vocal folds (throat, mouth, lips). Voicelab estimates it from the voice's formants.
- **Formant:** a peak of energy in the sound that is shaped by your mouth and throat. They give vowels their character.
- **Baseline:** your recorded everyday and goal voices, used to scale the resonance number to you.
- **Larynx:** the voice box that holds the vocal folds.
- **Vocal folds:** the two small folds that vibrate to make sound.
- **Soft palate:** the soft back of the roof of the mouth.
- **Intonation:** how your pitch rises and falls across words and sentences.
- **Vibrato:** a regular, gentle wave in pitch on a held note.
- **Range:** the span of notes you can sing. **Comfortable** is the easy part. **Stretch** is the outer edge.
- **XP:** experience points for finishing lessons and warm-ups.

---

## 14. Safety and limits

- Voicelab is a practice tool, not medical, speech-therapy or mental health care. For hormone therapy, medication or voice problems, talk to a qualified clinician. A speech-language pathologist with experience in trans voice can help with technique.
- **Keep everything easy.** If your throat hurts, your voice goes hoarse, or anything feels strained, stop and rest. Pushing harder does not make progress faster.
- Resonance is a rough estimate. Compare takes with each other rather than chasing an exact number.
- Pitch detection can be thrown off by noise, a poor mic or very quiet speech.
- Averages on the Timeline and ranges for singers are **orientation, not predictions**.
- If you are struggling, you do not have to do it alone. **Trans Lifeline** (US 877-565-8860, Canada 877-330-6366, or translifeline.org) is run by trans people for trans and questioning people, and **988** is the US crisis line.
