# Shopping list calculator

A small installable web app for keeping a running total while you shop. Start a session, type
items with a quantity and a price as you pick them up, and watch the estimate. Items without a
price tag can be marked unconfirmed; items you take back can be returned one by one or in a
batch, with an estimate before you commit.

- Works offline after the first visit, and can be installed to the home screen.
- Everything stays on the device (localStorage). Export and import a JSON copy from the home
  screen to keep a backup or move to another device.
- English and Spanish.

Live: https://l4sh.github.io/shopping-list-calculator/

## Development

Requires Node 26 and npm.

```sh
npm ci            # install scripts are disabled in .npmrc
npm run dev       # local dev server
npm test          # unit tests (Vitest)
npm run check     # type-check (svelte-check)
npm run build     # production build in dist/, with the service worker
npm run icons     # re-render PNG icons from assets/*.svg (needs resvg)
```

Pushing to `main` runs the checks and deploys to GitHub Pages
(`.github/workflows/ci.yml`).

## Layout

- `src/lib/` — model (items, totals, returns), money parsing, storage and import/export, i18n.
  Pure functions, covered by `tests/`.
- `src/components/`, `src/views/` — Svelte 5 UI.
- `src/sw-template.js` — service worker; `vite.config.ts` fills in the precache list at build.
- `assets/` — icon sources.
