# workoutPlanner

A personal, offline-first workout and weight tracker, installable as a web app (PWA).

- What it does: [REQUIREMENTS.md](REQUIREMENTS.md)
- How it's built and the milestone plan: [ARCHITECTURE.md](ARCHITECTURE.md)

## Development

Requires Node.js 22+.

```sh
npm install
npm run dev        # dev server at http://localhost:5173
npm run check      # typecheck + lint + format check + unit tests
npm run e2e        # browser tests: builds, serves and drives the app in your installed Chrome
npm run build      # production build into dist/
npm run preview    # serve the production build (includes the service worker)
npm run icons      # regenerate app icons from public/icon.svg
```

## Deployment

Live at https://workout-planner-snowy-psi.vercel.app (install from this address: data is stored per web address).

Hosted on Vercel as a static site (`vercel.json` rewrites all paths to `index.html`).
All data stays on the device in IndexedDB; the host only serves the app's files.

Vercel only deploys commits whose author it can match to the account owner. This repo sets
`git config user.email 35141671+greghvk@users.noreply.github.com` (the GitHub noreply address);
commits from an unrecognised address show “Deployment was blocked” on GitHub.
