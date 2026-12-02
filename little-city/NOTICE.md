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

New files, none of them upstream's: `src/rules/roles/R-S01.university`, `R-S02.high-school`, `R-S03.primary-school`, `R-S04.kindergarten` (+ `school.lib.ts`, `school-rules.test.ts`), `src/rules/joinery/S10.school-fronts.rule.ts`, `src/vocab/school.vocab.ts`, `src/school/` (`school-town.ts`: which building is which school; 73 schools, 156 skills: 40 universities, 15 high schools, 15 primary schools, kindergarten, music school, sea school), `src/ui/school/` (skills panel, progress, CSS), `scenarios/school-city/school-city.scenario.ts`.

Upstream files edited, each by a few lines:

- `src/app/main.ts`: English unless the player chose another language (the browser's languages are not asked; `index.html`'s loading line likewise); imports and mounts the skills panel (`mountSchoolPanel`), and a first visit with no saved town, no `?seed=` and no `?gen=` opens the `school-city` scenario as the player's own editable town instead of a random island. New island and `?seed=` still make random islands.

Upstream browser tests (`tests/e2e`) that expect a random island on a first visit were not run or changed here (no vitest in the sandbox).

- The map is 84 × 84 columns (upstream 48 × 48, about 3.1 times the area). `src/core/grid.ts` holds the new size and the cell key packing (`x | z << 7 | y << 14`, was 6 and 12 bits); the same shifts and masks are written out as 7, 14, 127, 16383 across `src/` and `scenarios/`, and the column strides that were 64 are 128. `src/terrain/terrain2.ts` scales the island by `K = SIZE_X / 48`. Shaders (`surface.ts` map edge, `weather.ts` rain bounds), `camera`/`eyecam`, raids, ships, UFO and mischief read `SIZE_X` / `SIZE_Z`.
- Saves: share codes, town files and autosaves now begin with the bytes "SC" instead of "LC", because every key and column list in an old code means something else on the new map. An old "LC" code is refused with "built on the smaller 48 × 48 map". `legacy-codec*.ts` (test helpers) were not changed and no longer match the live grid.
- The map is now 150 × 150 columns (22500, 3.19 times the 84 × 84 area; upstream 48 × 48). Cell keys are `x | z << 8 | y << 16` (8 bits an axis, level shift 16): the shifts, masks and level steps written out as literals in about 130 files were changed from 7 / 14 / 127 / 16383 / `1 << 14`, and leftovers from the 48 map (`1 << 12`, `% 64`, `* 128` column strides, the dock stilt key, `moveKey` and the tall-edge start in `world/codec5.ts`) were fixed. Saves begin "S3"; codes of the 84 map ("SC") and of the 48 map ("LC") are refused by name (`world/save.ts`). Upstream scenarios that stand on a generated island at fixed coordinates (everything, seasons, land-hill-street, land-moat-castle, land-river-bridge, look-terrain2-river-town) cannot be built on the new island; `tests/school-city/buildings.test.cjs` passes them over. `scenarios/school-city` and `src/school/school-town.ts` lay the School City out again on the 150 × 150 island: a town block of 129 × 89 columns (157 a school, 3.2 times the 84 map's 49), four campuses of ten universities, two school malls, 6 columns between neighbouring buildings (4 across the school malls; the test asks for at least 4); water inside the lots and streets rises to shore level, and a small cove by the lighthouse gives R-L01 its open water.
- `src/scenario/builder.ts`: `ground()` reads the land as edited so far. `scenarios/school-city`: the town is rebuilt on the larger island (40 universities, 15 high schools, 15 primary schools, kindergarten, chapel, lighthouse; slots in `src/school/school-town.ts`).
- `src/app/main.ts`: also makes the learner character (`createHero`, `src/ui/school/hero/`), mounts its sheet next to the Schools button, calls `hero.setTown(ready.shape, ready.dressing)` after `life.sync`, `hero.frame(real)` before the town is drawn, and adds `hero` to `window.__lc`. New files: `src/school/hero-logic.ts`, `src/ui/school/hero/` (hero, gear-art, hero-fx, hero-panel, labels, CSS).
- `index.html`: the credit link sits above the keyboard hints (bottom left) instead of under them. `src/app/main.ts`: the skills panel gets a locate callback (`ui.glideTo`).
- Upstream unit tests that hard-code 48 / 47 / 6-bit keys were updated by search and replace, but vitest was not available, so they were not run.

- Varied buildings, bending streets and relief (2026-12-02): new minest files `src/school/school-shapes.ts` (the shape of every school's building), `school-roads.ts` (curved streets), `school-plan.ts` (the flat plan: streets, plaza, lawns, gates), `school-relief.ts` (hills, a mountain, terraces); `src/school/school-town.ts` and `scenarios/school-city/school-city.scenario.ts` were rewritten to use them. No upstream file and no upstream rule was changed: the rules R-S01 ... R-S03 are read as they are (a high school with a 3-storey part stays under 9 columns, else R-S01 takes it), `builder.ts` is used as it is. The Chinese and English "how to build it" text of Harvard changed (a ring of four wings round a yard).

Game source under `src/`, `scenarios/` and `tests/` is otherwise upstream's, unmodified.
- Calmer overview (2026-12-05): `src/rules/urban/U13.country-lanes.rule.ts` (upstream) lays its hedgerow on one stretch of six cells in three along a country lane (the `hedged` map is filtered by `floor((x + z) / 6) % 3 === 0`), so a long lane is not walled in, only in a town with 20 or more university buildings (the School City). Every other town keeps upstream's hedgerows. Everything else of that change is in minest's own files (`src/school/school-relief.ts`, `scenarios/school-city`).
- Districts (2026-12-05): new minest file `src/school/school-districts.ts` (the named green and civic places); `school-plan.ts`, `school-relief.ts` (a `tops` lot: the highest level for the observatory) and `scenarios/school-city` read it. No upstream file or rule changed. No Magical Backpack model and no My World building was reused: every facility is made by the town's own rules (R-D02, R-D03, R-A01, R-T03, R-T04, R-M10, R-M11, R-H13, R-W01, R-G01, R-G03, U18, U23), so there is nothing to credit beyond the project's own notice.
- Places (2026-12-05): new minest file `src/school/places.ts` and a Discoveries section in the hero sheet (`src/ui/school/hero/`). `src/school/gear.ts` (`learnerOf`) takes an optional `bonusXp` (minest file, not upstream). No upstream file changed.
- Overview ink (2026-12-06): `src/render/index.ts` scales the far-overview outline width and edge strengths by the new `LOOK.inkOverview` and `LOOK.inkOverviewStrength` (`src/style/look.ts`, default 1 = upstream); `src/app/main.ts` lowers them for the School City only.
- Rough-level ink (2026-12-07): `src/render/index.ts` also lowers the overview edge strength with a pixelRatio under 1, only when `LOOK.inkOverview` or `LOOK.inkOverviewStrength` is below 1 (the School City); defaults keep upstream's look.
- Rough-level ink, wider (2026-12-08): the same pixelRatio reduction now applies at every zoom short of playing zoom (weight 1 - closeness^2) and also thins the outline width; same School City-only condition.
