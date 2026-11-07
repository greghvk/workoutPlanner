# Architecture & implementation plan

See [REQUIREMENTS.md](REQUIREMENTS.md) for what we're building.

## Stack

| Concern | Choice                                                                                                     | Why                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Build   | **Vite + React + TypeScript**                                                                              | Fast dev loop, typed data model                                                                          |
| Storage | **IndexedDB via Dexie**                                                                                    | Local-first, offline, enough for years of data; `useLiveQuery` re-renders on change                      |
| Routing | **React Router**                                                                                           | A handful of screens                                                                                     |
| PWA     | **vite-plugin-pwa** (Workbox)                                                                              | Installable, offline app shell                                                                           |
| Charts  | **Small custom SVG line chart**                                                                            | Only 2 charts; full control over the minimalist look; no heavy dependency                                |
| Styling | **Plain CSS + CSS variables** (design tokens), CSS modules                                                 | No framework lock-in; single dark "Destruction" theme; fonts bundled via Fontsource so they work offline |
| Tests   | **Vitest** + `fake-indexeddb` for logic and data; **Playwright** e2e in the installed Chrome at phone size | Domain logic is pure; user flows are checked in a real browser, including offline                        |
| Hosting | **Vercel** (static site)                                                                                   | PWA install requires HTTPS                                                                               |

No backend. Adding sync later means adding a sync layer next to Dexie (every record has a stable `id` and `updatedAt`), not a rewrite.

## Data model (IndexedDB tables)

```ts
type ID = string;            // crypto.randomUUID()
type LocalDate = string;     // 'YYYY-MM-DD' in the user's local time zone

Exercise {
  id: ID; name: string;
  type: 'weight_reps' | 'bodyweight_reps' | 'time';
  notes?: string; archived: boolean;
  createdAt: number; updatedAt: number;
}

Workout {                    // a template
  id: ID; name: string; archived: boolean;
  items: { exerciseId: ID; sets: number; repMin?: number; repMax?: number; targetSec?: number }[];
  createdAt: number; updatedAt: number;
}

Session {                    // one performed workout
  id: ID; workoutId?: ID; workoutName?: string;   // snapshot of name
  exerciseIds: ID[];         // order shown in the session
  startedAt: number; endedAt?: number;            // endedAt unset = active
  date: LocalDate;           // from startedAt; used for this week and history
  notes?: string; updatedAt: number;
}

SetEntry {
  id: ID; sessionId: ID; exerciseId: ID; order: number;
  reps?: number; weightKg?: number;               // weightKg = added weight for bodyweight
  durationSec?: number;
  note?: string;                                  // optional, trimmed; not indexed
  createdAt: number; updatedAt: number;
}

WeightEntry { date: LocalDate /* primary key */; weightKg: number; updatedAt: number }

Meta { key: string; value: unknown }               // schemaVersion, etc.
```

Indexes: `SetEntry.sessionId`, `SetEntry.exerciseId`, `Session.startedAt`, `Session.date`, `Session.workoutId`, `WeightEntry.date`. An exercise's history is ordered by its sessions' `startedAt` rather than by when sets were entered, so sets back-filled into an old session stay in the right place.

**Design decisions**

- **PRs are derived, not stored.** They're computed from sets; with one user's data this is cheap and can never go stale after edits or deletes. Cache in memory if needed.
- **Every set is written on entry**, which gives autosave and resume for free. The active session is the one with no `endedAt`. Only complete, validated sets are stored; the form holds a set until it is logged.
- **Finishing a session with no sets discards it** instead of saving an empty workout.
- **Personal records** compare each set with everything logged before it, including earlier sets in the same session. Nothing in an exercise's first session counts, since there is nothing to beat yet.
- **Time since last set is derived** from the latest `SetEntry.createdAt` in the active session, so editing a set doesn't restart it and deleting the latest set falls back to the one before. Nothing extra is stored.
- **The week shown on the home page is in the URL** (`/?week=-2`), so returning from a workout opened from the day overview lands on the same week. The session page takes its Back target from router state (`{ back }`), falling back to `/history`.
- **Swipe back is ours only in the installed app** (`useSwipeBack`), where iOS offers none; in a browser tab it would fight the browser's own. It clicks the page's `data-back-link`, so it always matches ← Back. Other horizontal swipes (the week poster) ignore touches starting within `EDGE_SWIPE_PX` of the edge.
- **Quote history is device-local** (`meta.quoteHistory`: today's pick and the texts seen this round), not part of backups; losing it only starts a new round. Quotes are keyed by text, so editing the list never needs a migration.
- **Pinned workout controls** (`RevealBar`) follow the last scroll direction (`useScrollDirection`) and hide while the in-page original is on screen (`useInView`). Hidden bars use `visibility: hidden`, so they are also gone for screen readers and taps.
- **Set notes are an optional, unindexed field**, so adding them needed no Dexie version bump; backups without notes still import.
- **Archive, never hard-delete**, exercises and workouts referenced by history.
- **Dates are local `YYYY-MM-DD` strings** for anything day-based, so time zones don't shift a weigh-in to the wrong day.
- **Future metrics** (sleep, steps…) can be added as new tables. An optional generic `MetricEntry { metric, date, value }` comes later if needed.

## Code layout

```
src/
  domain/            pure TS, no React/DB — fully unit tested
    model.ts         record types shared with the data layer
    dates.ts         local-date helpers, week range
    movingAverage.ts trailing 7-calendar-day average
    records.ts       e1RM, PR detection, latest PR
    quotes.ts        quote-of-the-day pick: random, no repeats until every quote was shown
    prefill.ts       suggest set values: the set just logged, else last session's first
  data/
    db.ts            Dexie schema + versions/migrations
    errors.ts        ValidationError (message safe to show the user), NotFoundError
    validate.ts      shared input checks (names, whole numbers, kilograms)
    repos/           exercises, workouts, sessions, sets, weights, records, quotes
    backup.ts        export/import JSON (validated, versioned)
    fixtures/        backups exported by earlier app versions; must keep importing
  ui/
    components/      Button, Field, Segmented, List, PageHeader, AddExercise, ...
    chart/           LineChart (SVG) and axis scaling
    hooks/           small shared hooks
    styles/          tokens.css (colors, spacing, type), global.css
  features/
    home/            front page: quote, week poster (earlier weeks, day overview), latest PR, actions
    weight/          log + chart + list
    session/         start, active logging, previous-performance panel
    history/         sessions, exercise history/progress
    library/         exercises & workouts CRUD
    settings/        export / import
  content/quotes.ts   quotes with attribution and punchline
  App.tsx, routes.tsx, main.tsx
```

## Routes

| Path                                           | Screen                                            |
| ---------------------------------------------- | ------------------------------------------------- |
| `/`                                            | Home (`?week=-N` shows an earlier week)           |
| `/session/start`                               | Pick a workout or start empty                     |
| `/session/active`                              | Active session logging                            |
| `/weight`                                      | Log weight + chart + list                         |
| `/history`                                     | Tabs: Sessions · Exercises · Weight (→ `/weight`) |
| `/history/sessions/:id`                        | Session detail (edit)                             |
| `/history/exercises/:id`                       | Exercise progress chart + all sets                |
| `/library/exercises`, `/library/exercises/:id` | Exercise list / edit                              |
| `/library/workouts`, `/library/workouts/:id`   | Workout list / edit                               |
| `/settings`                                    | Export / import, about                            |

## Implementation plan

Each milestone ends with something usable and is tested before moving on.

1. ✅ **Scaffold.** Vite + React + TS, oxlint/Prettier, Vitest, React Router, vite-plugin-pwa, design tokens and base layout, placeholder routes. Deploy a "hello" build to confirm PWA install on the phone.
2. ✅ **Domain + data layer.** Dexie schema and repos; pure domain functions (`dates`, `movingAverage`, `records`, `quotes`, `prefill`) with unit tests.
3. ✅ **Library.** Exercise CRUD (types, archive). Workout editor (add/reorder exercises, sets and rep range or target time).
4. ✅ **Session logging.** Start from a workout or empty, then log sets with prefill, the previous-performance panel, PR highlight, add/remove/reorder exercises, notes, autosave/resume and finish.
5. ✅ **Weight.** Log/edit/delete, SVG line chart with the Daily / 7-day average toggle and range selector.
6. ✅ **History.** Session list and detail (edit/delete); exercise history and progress chart (reuses `LineChart`).
7. ✅ **Home page.** Quote of the day (done early: `content/quotes.ts`, grow the list over time), this week as a bro-split poster, latest PR, actions, and Continue workout. Visual polish pass.
8. ✅ **Data safety & PWA polish.** Persistent storage request, export/import with validation, offline check, icons and splash, iOS install guidance.

## Settled decisions

- Hosted on Vercel at https://workout-planner-snowy-psi.vercel.app.
- Visual style is "Destruction" (see REQUIREMENTS.md §1; reference posters in `docs/design/`).
- This week on the home page is a bro-split poster (one row per day: brush-script day name, what was trained, "REST." otherwise), not dots.
