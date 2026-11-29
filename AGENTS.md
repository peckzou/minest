# Minest — notes for agents

## 个人知识库 (`living-knowledge/`)
- The product is called 个人知识库 in everything the user reads; the folder, file names, storage keys and `MinestLivingKnowledge` API keep the old name so nothing saved or linked breaks.
- The frame (left navigation, ⌘K, 首页, 设置) is in `index.html`, `lk-shell.css` and `lk-app.js` (`renderToday`, `fdOpen`). 首页 is the default tab; its one box reads a source, asks, or starts a page.
- Source of truth is the root `living-knowledge/` folder. `philosophers-island/living-knowledge/` is an older copy; do not edit it.
- Every write goes through `MinestLKModel.planWrite` (`js/lk-model.js`). AI / other modules only suggest links, draft insights and propose decisions; the user decides.
- Tests (no dependencies, fake model, nothing is sent to any AI provider):
  `for f in tests/living-knowledge/*; do node "$f" || break; done`
- Server ops live in `api/_minest/living-knowledge.mjs`, routed in `api/_minest/core.mjs` (`lk-extract`, `lk-ask`, `lk-compose`, `lk-link`, `lk-terms`, `lk-synthesize`).
  `MINEST_LK_CALLS_PER_10MIN` (optional, default 60) caps `lk-*` calls per caller in `api/minest/[op].mjs`.

- The home tab (总览) is `js/lk-stage.js` + `lk-stage.css`: an SVG picture of the knowledge with three modes (关联 / 时间 / 综合). It has no unit tests; check it in a browser.
- Cases shown above the stage are in `js/lk-cases.js`. Each case lives in its own IndexedDB store (`case-<id>-<n>`), never in the cloud or the user's library.

- The home tab (总览) is `js/lk-stage.js` + `lk-stage.css`: an SVG picture of the knowledge with three modes (关联 / 时间 / 综合). It has no unit tests; check it in a browser.
- Cases shown above the stage are in `js/lk-cases.js`. Each case lives in its own IndexedDB store (`case-<id>-<n>`), never in the cloud or the user's library.

- The first tab (大脑) is `js/lk-brain.js` + `lk-brain.css`: ingest / query / lint on one screen, after Karpathy's LLM wiki. It has a second look, `js/lk-paper.js` + `lk-paper.css` (the figure of an article; `?look=paper`), with the same host. Both only draw; the operations are `brainIngest` etc. in `lk-app.js`. The health check is `js/lk-lint.js` (pure, tested in `tests/living-knowledge/lint.test.mjs`).

- 引擎 tab: five on-device engines in `js/lk-engines.js` (outline, coverage, glossary, review cards, duplicates; pure, tested in `tests/living-knowledge/engines.test.mjs`), drawn as scenes by `js/lk-scenes.js` + `lk-scenes.css` (`lk-tools.js` now only makes the tab strip). The same scenes are modes of the stage and sit under the console and the paper figure. The EC-6 walk-through (`js/lk-ec6.js`, `ecRun` in `lk-app.js`) runs all steps in its own case store `case-ec6-run-<n>`.
- 大脑 tab has three looks: the three engines (关联 / 时间 / 综合, `lk-stage.js`, the default), the console and the paper figure. 本地模式 in the navigation is the same choice as the engine in 设置 (`minest.lk.engine`).

- The console and the paper figure have ten steps: 摄入, the eight engines (the stage shown in place of the picture), 体检. `tour(EC)` in both runs all ten on the EC-6 outline in the `ec6-run` case.

## 2D knowledge graph
- Source: `tools/living-knowledge-graph/` (React + d3-force, not deployed). Built output is committed in `living-knowledge/graph/`.
- Build: `cd tools/living-knowledge-graph && npm install --legacy-peer-deps && npx tsc --noEmit && npm run build`,
  then copy `dist/assets/*` and `dist/index.html` to `living-knowledge/graph/`, and make the asset URLs in `index.html` relative (`./assets/…`). Remove the old hashed bundle.

## Knowledge hub in the app pages
- `tools/knowledge/hub.js` is inlined into the big app pages. After editing it run `python3 tools/knowledge/apply_hub.py` (`--check` to verify). Versioned snapshots such as `iPhoneDuo-v2.1.html` are not patched by it.

## Local preview
- Use a static server that handles many parallel requests (for example a small Node server). `python3 -m http.server` drops connections when a page loads many scripts at once, which shows up as a page that never finishes opening.
