# Working on workoutPlanner

A personal, single-user, offline-first workout and weight tracker (PWA). No backend: all data lives in IndexedDB on the device.

## Read first

- [REQUIREMENTS.md](REQUIREMENTS.md): what the app does. The source of truth for behaviour.
- [ARCHITECTURE.md](ARCHITECTURE.md): stack, data model, design decisions, code layout, routes.
- [README.md](README.md): commands and deployment.

Keep both docs current: a change in behaviour or design gets a matching edit in the same commit.

## Workflow

- For a bigger feature, agree the requirements and plan with the user before writing code. Small fixes can go straight ahead.
- Before committing, run `npm run check` (typecheck, lint, format check, unit tests) and `npm run e2e` (Playwright in the installed Chrome at iPhone size). Both must pass. Add or update tests with each change: unit tests for `src/domain` and `src/data`, e2e specs in `e2e/` for user flows.
- Commit and push straight to `main` (no branches or PRs). Pushing deploys to Vercel production at https://workout-planner-snowy-psi.vercel.app.
- Commits must be authored as `35141671+greghvk@users.noreply.github.com` (set in this repo's git config). Vercel blocks deploys from any other author email; check `git config user.email` if a deploy shows "Deployment was blocked".

## Conventions

- Weights are kg only. Day-based values are local `YYYY-MM-DD` strings (`src/domain/dates.ts`), never UTC dates.
- `src/domain` is pure TypeScript with no React or Dexie imports. All writes go through `src/data/repos`, which validate input; pages may read tables directly inside `useLiveQuery`.
- Personal records are derived from sets, never stored.
- Exercises and workouts referenced by history are archived, not deleted.
- Schema changes need a new Dexie version in `src/data/db.ts`, and a check that backup export/import (`src/data/backup.ts`) still round-trips. Users have real data on their phone.
- Backups exported by any earlier version must keep importing. When what a backup contains changes, add a backup generated with the _previous_ version's code (never hand-written) to `src/data/fixtures/`; `src/data/backup.compat.test.ts` picks it up automatically.
- Styling: plain CSS modules with tokens in `src/ui/styles/tokens.css`. One dark "Destruction" theme (see `docs/design/`). Fonts are bundled through Fontsource so the app works offline; don't add CDN assets.
- Match the surrounding code's style; Prettier and oxlint settle formatting and lint.
