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

- 大脑 tab opens by default on **智能整理台 4.0** (`js/lk-brain.js` + `lk-brain.css`): a single zero-overlap 60fps HiDPI `<canvas>` console with 3 workflow steps (`01 摄入` → `02 一键整理` → `03 巡检体检`) and 9 live morphing spatial formations (`overview` + the 8 local engines: `links`, `clusters`, `outline`, `time`, `synth`, `coverage`, `conflicts`, `dups`) paired with a non-overlapping right Smart Inspector. Alternate looks (`?look=paper` in `js/lk-paper.js`, `?look=engines` in `js/lk-stage.js`) remain in the switcher.
- On-device intelligence (`js/lk-local.js`, `js/lk-link.js`, `js/lk-synth.js`, `js/lk-engines.js`, `js/lk-lint.js`) extracts section headings, bullet concepts and Chinese definitions without weak-word noise, infers typed grounded relations, separates umbrella roots into subject clusters, builds multi-level outlines, synthesizes chain/theme insights, maps syllabus coverage, detects numeric & polarity conflicts, and merges duplicate claim provenance (`mergeDuplicate`). Tested in `tests/living-knowledge/*.test.*`.

## 2D knowledge graph
- Source: `tools/living-knowledge-graph/` (React + d3-force, not deployed). Built output is committed in `living-knowledge/graph/`.
- Build: `cd tools/living-knowledge-graph && npm install --legacy-peer-deps && npx tsc --noEmit && npm run build`,
  then copy `dist/assets/*` and `dist/index.html` to `living-knowledge/graph/`, and make the asset URLs in `index.html` relative (`./assets/…`). Remove the old hashed bundle.

## Knowledge hub in the app pages
- `tools/knowledge/hub.js` is inlined into the big app pages. After editing it run `python3 tools/knowledge/apply_hub.py` (`--check` to verify). Versioned snapshots such as `iPhoneDuo-v2.1.html` are not patched by it.

## Local preview
- Use a static server that handles many parallel requests (for example a small Node server). `python3 -m http.server` drops connections when a page loads many scripts at once, which shows up as a page that never finishes opening.
