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

- **个人知识库 5.0**:
  - **大脑 (`js/lk-brain.js` / `js/lk-paper.js`)**: 3 active workflow steps (`01 摄入` → `02 一键整理` → `03 巡检自愈`). In 5.0, every engine in `js/lk-engines.js` performs real gated writes on auto-managed pages: `weavePages` (compiles Markdown + `[[wiki links]]`), `applyClusterTags` (`主题:*` tags), `compileOutlines` (`## 下属目录` on hubs), `enrichTemporal` (`多源印证` tags), `promoteInsight` (insight → `专题综述` page), `scaffoldGaps` (uncovered syllabus stubs), `markConflicts` & `resolveConflict` (1-click conflict resolution), `autoMergeDuplicates` & `mergePages`, and `healLibrary` (Step 03 1-click self-healing).
  - **概念工具箱 (`js/lk-forge.js` + `lk-forge.css`, `?tab=forge`)**: 60fps skeuomorphic philosophical & social-science instruments (`最小可行行动`, `康德道德律`, `奥卡姆剃刀`, `机会成本天平`, `反脆弱杠铃台`, `无知之幕转盘`) + custom library concept lenses; forges outputs into `决策` + `applied_to` relations and syncs to Search 5 卡.
  - **生态互通桥 (`js/lk-bridge.js`)**: bidirectional sync with Search 5 卡 (`minest.lab.kw.*` / `/toolkit.html`) and Minest Knowledge (`minest.knowledge.v1`, Kanban boards, and `/tools/knowledge/frameworks/*.json`), plus shortcuts in `tools/knowledge/hub.js`. Tested in `tests/living-knowledge/v5.test.mjs`.

## 2D knowledge graph
- Source: `tools/living-knowledge-graph/` (React + d3-force, not deployed). Built output is committed in `living-knowledge/graph/`.
- Build: `cd tools/living-knowledge-graph && npm install --legacy-peer-deps && npx tsc --noEmit && npm run build`,
  then copy `dist/assets/*` and `dist/index.html` to `living-knowledge/graph/`, and make the asset URLs in `index.html` relative (`./assets/…`). Remove the old hashed bundle.

## Knowledge hub in the app pages
- `tools/knowledge/hub.js` is inlined into the big app pages. After editing it run `python3 tools/knowledge/apply_hub.py` (`--check` to verify). Versioned snapshots such as `iPhoneDuo-v2.1.html` are not patched by it.

## Local preview
- Use a static server that handles many parallel requests (for example a small Node server). `python3 -m http.server` drops connections when a page loads many scripts at once, which shows up as a page that never finishes opening.
