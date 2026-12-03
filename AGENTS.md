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

## Frameworks and world templates: the live stage
- `tools/knowledge/fxstage.js` (`MinestFxStage`) draws every framework structure and every world template as an interactive canvas scene; `frameworks.js` and My World's template preview mount it. Notes: `tools/knowledge/frameworks/README.md`, `DOCS/framework-live-stage-20261201.txt`.
- `tools/knowledge/fxmodels.js` gives each framework a picture of its own (by framework id; concept ids are written into it, and a test fails if one no longer exists). A framework without one falls back to the scene of its structure type.
- After editing `fxstage.js`, `fxmodels.js` or `frameworks.js` run `python3 tools/knowledge/apply_fx.py` (`--check` to verify). The pages' inlined My World is newer than `tools/knowledge/myworld.js`: never replace it whole from the source; `apply_fx.py` only adds the stage's lines.
- Tests: `node --test tests/knowledge-fxstage/*.cjs`. Preview alone: `/tools/knowledge/fxstage-lab.html`.

## Thinking models and the island's Thought Toolbox: pictures
- `tools/toolkit/model-figures.js` gives each of the 106 thinking models (`tools/toolkit/data/models.json`) a picture on the live stage, with a beacon per step, drawn from what has been entered (counts and choices only). `cards/models.js` mounts it above the steps. After editing run `python3 tools/toolkit/build.py` (writes `toolkit.html`) and `node tests/toolkit/model-figures.test.cjs`. Preview one alone: `/tools/toolkit/figures-lab.html?m=<id>&fill=1`.
- `philosophers-island/quest/quest-figures.js` does the same for the island's 10 tools (`quest-data.js` TOOLS); `quest-ui.js` shows it in the toolbox and in `runTool`. The island cannot load `tools/` when deployed, so it has its own generated copy of the stage: `philosophers-island/quest/quest-stage.js`. Never edit that file; after changing `tools/knowledge/fxstage.js` or the head of `fxmodels.js` run `python3 philosophers-island/quest/build_stage.py` (`--check`). Tests: `node philosophers-island/quest/tests/quest.test.cjs`. Preview: `/philosophers-island/quest/figures-lab.html?t=<id>&fill=1`.

## The codex in the island's backpack, and the concept tools' pictures
- `tools/toolkit/concept-figures.js` gives each of the 100 concept tools (`models.json` → `concepts`) a picture (`cc:<id>`, four beacons: definition, example, use, misuse). The toolkit's concept card mounts it; preview `/tools/toolkit/concepts-lab.html?c=<id>`.
- `philosophers-island/quest/quest-codex.js` adds a shelf to the backpack (Z) and the view `codex`: thumbnails of all 10 tools, 100 concepts and 106 models, each a still frame of its scene (`MinestFxStage.snapshot`), and a card with the scene alive. Its data and scenes are generated into `quest-codex-data.js` / `quest-codex-figures.js` by `python3 philosophers-island/quest/build_codex.py` (`--check`) and loaded on demand; never edit those two by hand. Run it after changing `models.json`, `i18n/zh.json`, `model-figures.js` or `concept-figures.js`.

## Knowledge hub in the app pages
- `tools/knowledge/hub.js` is inlined into the big app pages. After editing it run `python3 tools/knowledge/apply_hub.py` (`--check` to verify). Versioned snapshots such as `iPhoneDuo-v2.1.html` are not patched by it.

## Local preview
- Use a static server that handles many parallel requests (for example a small Node server). `python3 -m http.server` drops connections when a page loads many scripts at once, which shows up as a page that never finishes opening.
# 更新日志 (changelog) — every release

- Every release to main updates the changelog in the same commit: bump the page lines whose big pages changed
  (`python3 tools/versions/release.py bump desktop|mobile|iPad|iPhoneDuo`), then add the release, the day's
  items, the modules' items, platform coverage, what is still pending and screenshots to
  `DOCS/changelog/changelog.json`, and run `python3 tools/changelog/build.py`. The full steps and the writing
  style are in `DOCS/changelog/README.md`. `tests/changelog` (part of `node tools/release/check.mjs`) fails when
  `tools/versions/versions.json` has a version the changelog has no release for, or `DOCS/changelog/index.html`
  is not regenerated. Claude Code republishes the page to the artifact in `changelog.json`; other agents leave
  a note that it needs republishing.

# Working in this repo

- The app is a set of very large single-file pages (`iphone.html`, `index.html`, `ipad.html`, `iPhoneDuo.html`, 20 MB each).
  Do not edit them by hand: modules live in `ui/`, `live-games/`, `tools/*/` and are put into the pages by a patch
  script that is safe to run again (`tools/live-games/patch_games20.py`, `tools/santorini-69/patch_museum.py`).
- Version snapshots (`desktop-v2.x.html`, `mobile-v2.x.html`, `iPad-v2.x.html`, `iPhoneDuo-v2.x.html`, `iPhone*.html`,
  `web31*.html`) are history. Leave them alone.
- `rg` is not installed; use `git grep` / `grep`. Greps over the big pages are slow: narrow the pattern.
- Tests: `node --test tests/live-games/*.cjs tests/teaching/*.cjs` and
  `for f in tools/santorini-69/tests/test_*_unit.mjs; do node $f; done`.
- Visual Engine 0.1 (`visual-engine/`) and Display System V2 (`visual-engine-2/`, loads 0.1's engine):
  `node --test tests/visual-engine/*.cjs tests/visual-engine-2/*.cjs`; in a page:
  `PLAYWRIGHT_CORE=<path>/node_modules/playwright-core node tools/visual-engine/browser.cjs` (and `browser2.cjs`).
  They serve the repo themselves. For a preview use `node tools/visual-engine/serve.cjs` (port 3979):
  `python3 -m http.server` drops some files of a page that loads many at once.
- A local server for the pages: `python3 -m http.server 3977`, then `/games.html` (the twenty games, no sign-in).
- Headless checks use Playwright from another checkout with the system Chrome
  (`require('<path>/node_modules/playwright-core')`, `chromium.launch({ channel: 'chrome', args: ['--use-gl=angle'] })`).
  Santorini opens with: `MinestUniverse.open({path:[{t:'home'},{t:'world',bid}]}); MinestDisplay.open({bid}); __oiaBind(); MinestOia.open();`
  then `MinestOiaBld.toggle(); MinestOiaBld.selectDisplay(null)` for the 陈列 panel.
- Notes for each piece of work go in `DOCS/` as a dated text file.
- The Duo's folded My World console: `python3 tools/duo-fold/patch_fold_console.py`; audit it in a page with
  `tools/duo-fold/audit.js` (`MinestFoldAudit()`), viewport 669 × 951 and `window.__minestHinge = {status:'partial'}`
  set before load. Never write `title` / `aria-label` onto console keys: other modules find their keys by them.
- 我的物质世界 (`material-world/`), 魔法火车站台 (`magic-platform/`), 魔法阶梯塔 (`magic-stairs/`), 魔法大礼堂 (`magic-hall/`), and 地下魔药课教室 (`magic-potions/`):
  `node --test tests/material-world/*.cjs tests/magic-platform/*.cjs tests/magic-stairs/*.cjs tests/magic-hall/*.cjs tests/magic-potions/*.cjs`;
  preview with `node tools/material-world/serve.cjs` (port 3988; `/material-world/`, `/magic-platform/`, `/magic-stairs/`, `/magic-hall/`, `/magic-potions/`).
  `.glb` models at once, which `python3 -m http.server` drops. Brand houses are in `material-world/mw/houses.js`
  (merged meshes, local frame: front faces -z). Regenerate the built models with `node tools/material-world/build_models.cjs`.
- 我的物质世界博览会 2.0 (`material-world-2/`, the Marble look of withmarble.com): a separate page that reads 1.0's `mw/data.js` and `models/`
  and never changes them; `node --test tests/material-world-2/*.cjs`; same preview server, `/material-world-2/`. Notes: `DOCS/material-world-2-20261202.txt`.
- 蒸汽铁道 (`steam-railway-world/`, a model-railway layout page): `node --test tests/steam-railway-world/*.cjs`; same preview server, `/steam-railway-world/`. Notes: `DOCS/steam-railway-world-20261202.txt`.
- 空军一号总统办公区 (`air-force-one/`): `node --test tests/air-force-one/*.cjs`; preview with the same server, `/air-force-one/`.
- Commit messages with an apostrophe: write the message to a file and `git commit -F` (the `$(cat <<'EOF')` form breaks in this shell).
- Interface language (中文 / English / follow the system, one setting `minest.lang` for every page and module):
  the layer is `tools/i18n/i18n.js` with the wording in `tools/i18n/ui.json` (`[zh, en]`, or `[original, zh, en]` for a
  mixed label; `{n}` a number, `{x}` any text) and My World's pieces in `tools/i18n/myworld_zh_en.json`. Put it into
  every page with `python3 tools/i18n/patch_i18n.py`, test with `node --test tests/i18n/*.cjs`. In a page,
  `MinestLang.missing()` lists what is still shown untranslated. New interface wording goes into `ui.json`; text the
  user writes is never translated (mark such an element `data-mn-user` or `.mn-i18n-keep`). Module pages opened
  on their own load the generated `/minest-lang.js` (lists `WORLDS` / `MODULES` in patch_i18n.py); re-run the patch
  script after a module rebuild (school-city included). Notes: `DOCS/i18n-20261201.txt`.
- 学校之城 (Little City copy): edit the source in `little-city/` (school rules `src/rules/roles/R-S0*`, schools `src/school/schools.ts`). `school-city/` is generated, never edit it by hand. Rebuild with `node tools/little-city/build-static.mjs` (bundles with esbuild: on PATH, in `little-city/node_modules`, or `ESBUILD=/path`); it writes the bundle (`assets/`) and the unbundled modules beside it for the tests; English words in `src/school/i18n-en.ts`, test with `node --test tests/school-city/*.cjs`. Notes: `DOCS/school-city-littlecity-20261202.txt`.
- City mode (`tools/city-mode/`, the school-city town inside My World's console): edit `city-mode.js`, then `python3 tools/city-mode/patch_city_mode.py`; `node --test tests/city-mode/*.cjs`; `PLAYWRIGHT=<path>/node_modules/playwright-core node tools/city-mode/walk.cjs` (and `walk-room.cjs` for the rooms, `city-room/`). Notes: `DOCS/city-mode-20261201.txt`.

