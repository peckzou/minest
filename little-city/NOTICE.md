# Notice

This folder is a copy of **Little City** by Derek Yao and contributors.

- License: MIT (see `LICENSE`, unchanged: Copyright (c) 2026 Derek Yao and contributors)
- Source: https://github.com/yaoderek/littlecity.io
- Play the original: https://littlecity.io

## What minest changed

- `.env.production`: `VITE_POSTHOG_KEY` and `VITE_FORUM_URL` are empty. This copy sends no analytics to upstream's PostHog project and has no Global Village forum button or requests (the forum server at towns.littlecity.io is not ours). `src/app/analytics.ts` returns before importing `posthog-js` when the key is empty.
- `index.html`: a small visible link back to littlecity.io, as the upstream README asks of self-hosters.
- `public/preview.mp4` (7 MB link-preview video) is not copied.
- `.github/`, `spike/`, `fly.toml` and most of `docs/` are not copied.
- `tools/little-city/build-static.mjs` (in the minest repo root) builds `little-city/` into `school-city/` without Vite (it bundles with esbuild), because minest is deployed as static files. It also writes `school-city/LICENSE.txt` (this folder's `LICENSE`, unchanged, and three.js's), because `little-city/` itself is not served; the skills panel links to it. Run `node tools/little-city/build-static.mjs` after editing anything in `little-city/src`, `scenarios` or `public`, and commit the result.

## What minest added (School City)

New files, none of them upstream's: `src/rules/roles/R-S01.university`, `R-S02.high-school`, `R-S03.primary-school`, `R-S04.kindergarten` (+ `school.lib.ts`, `school-rules.test.ts`), `src/rules/joinery/S10.school-fronts.rule.ts`, `src/vocab/school.vocab.ts`, `src/school/` (12 schools, 36 skills), `src/ui/school/` (skills panel, progress, CSS), `scenarios/school-city/school-city.scenario.ts`.

Upstream files edited, each by a few lines:

- `src/app/main.ts`: English unless the player chose another language (the browser's languages are not asked; `index.html`'s loading line likewise); imports and mounts the skills panel (`mountSchoolPanel`), and a first visit with no saved town, no `?seed=` and no `?gen=` opens the `school-city` scenario as the player's own editable town instead of a random island. New island and `?seed=` still make random islands.

Upstream browser tests (`tests/e2e`) that expect a random island on a first visit were not run or changed here (no vitest in the sandbox).

Game source under `src/`, `scenarios/` and `tests/` is otherwise upstream's, unmodified.
