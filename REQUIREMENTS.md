# Requirements — v1

A personal health tracker, starting with body weight and strength training.
Single user, installable web app (PWA), local-first, works offline. All weights in **kg**.

## 1. Front page

- Its purpose is to make the user feel good. Visual style: **"Destruction"**, after the gym-meme "bro split" posters: near-black, blood red, bone white, heavy condensed capitals, brush-script day names, grain and torn edges. Dark only.
- **Quote of the day**: a different inspirational or philosophical quote each day (film and TV lines too, but nothing cheesy or nonsensical), e.g.
  _"Practice like you've never won, play like you've never lost." — Michael Jordan_.
  Every quote keeps its real wording and attribution (no disputed attributions) and gets a short, deadpan
  punchline underneath that leans on gym-bro stereotypes rather than trying hard to be funny
  (e.g. _"With great power comes great responsibility." — Uncle Ben → "Re-rack your weights."_).
  Each day brings a random quote not shown yet; only once every quote has been shown does a new round start (never opening with yesterday's quote). Quotes added later join the current round.
- **This week**: a bro-split poster, one row per day (Mon–Sun): the day name in brush script, then what was trained that day, or "REST." if nothing was logged. No streak counter — nothing punishes a missed day.
  - **Earlier weeks**: ‹ › arrows beside the title, or a sideways swipe on the poster (right for earlier), move a week at a time, never past the current week. The title reads "This week", "Last week", then the dates (e.g. "21–27 Sept").
  - **Day overview**: tapping a trained day unfolds, under its row, each exercise's sets that day (e.g. "Bench Press · 80 kg × 6 · 80 kg × 6"), with a link to open the full workout. Back from that workout returns to the same week.
- **Latest personal record**, e.g. "New PR: Bench Press 80 kg × 6 · 3 days ago" (hidden if none yet).
- One-tap actions:
  - Start workout — or **Continue workout** if one is in progress
  - Log today's weight (shows today's value if already logged)
  - History (workouts, exercises, weight)
  - Manage exercises & workouts

## 2. Weight

- Log body weight for a day (defaults to today; past dates allowed). One entry per day; logging again replaces it.
- Edit and delete entries.
- Graph of weight over time with a toggle:
  - **Daily** — the logged value per day
  - **7-day average** — trailing average over the previous 7 _calendar_ days (time-based, so missing days don't skew it)
- Time range selector (e.g. 1M / 3M / 1Y / All).

## 3. Exercises

- Create, edit, archive exercises. Fields: name, type, optional notes.
- Exercise types:
  - **Weight × reps** (bench press)
  - **Bodyweight × reps** (pull-ups), with optional added weight
  - **Time** (plank), in seconds
- Exercises used in history are archived, not deleted, so history stays intact.

## 4. Workouts (templates)

- A workout is a named, ordered list of exercises, each with a recommended number of sets and a rep range (e.g. 3 × 8–12), or a target duration for timed exercises.
- Workouts are not tied to days of the week.
- Create, edit, reorder, archive.

## 5. Logging a session

- Start a session from a workout, or an empty session.
- Add, remove and reorder exercises during the session; it doesn't have to match the template.
- Log sets per exercise (reps + kg, or seconds).
- **Set notes**: any set can carry a short optional note (e.g. "paused reps"), added while logging (behind a "+ Note" button) or when editing the set later. Notes aren't prefilled into the next set. They show under the set, next to last time's sets in previous performance, and in the exercise's history.
- **Time since last set**: while a workout is in progress, a clock next to the elapsed time counts up from the most recently logged set, to pace rest. It only counts up: no countdown, sound or notification.
- **Previous performance**: while logging an exercise, show its sets from recent previous sessions, so progress is visible.
- **Prefill**: the first set of an exercise is pre-filled from the first set last time (or the workout's target); every later set repeats the set just logged.
- Set inputs always show the whole value (e.g. 137.25): they sit side by side only when there's room, and stack otherwise.
- **+ / − buttons** snap to the next whole step: 1 kg for set weights (35.5 → 36 or 35), 0.1 kg for body weight.
- **PR flag**: a set that sets a personal record is highlighted when logged.
- Session **notes** (free text).
- **Autosave**: every change is saved immediately. If the app closes mid-session, it resumes where it left off. One active session at a time.
- **Pinned controls**: on a long workout, scrolling up slides in a bar with Back, and scrolling down slides in a bar with the clocks, Discard (two taps) and Finish. Each bar stays away while the page's own Back or Finish is on screen.
- Finish session, which returns to the front page; edit or delete sets and sessions afterwards.

## 6. History & progress

- **Sessions**: list, newest first; detail view with all sets and notes; edit/delete.
- **Exercises**: per-exercise history of all sets by session, plus a progress chart (estimated 1RM for weight × reps; max reps for bodyweight; max duration for time).
- **Weight**: the chart and list from §2.

## 7. Personal records

- Weight × reps: a new best weight at a given rep count, or a new best estimated 1RM (Epley: `w × (1 + reps/30)`).
- Bodyweight × reps: new max reps (at the same or higher added weight).
- Time: new longest duration.

## 8. Navigation

- **Swipe back**: in the installed app, swiping right from the left edge of the screen does what the page's ← Back link does; the page follows the finger and springs back if the swipe is too short. Browser tabs keep the browser's own back swipe instead.

## 9. Data safety

- Request persistent browser storage.
- **Export** all data to a JSON file; **import** it back (replaces existing data after confirmation).

## Out of scope for v1

Rest countdown or alerts, goal weight, cardio/distance, nutrition, sleep, Apple Health import, multiple users, multi-device sync, lb units.
The data model should leave room to add more health metrics later.
