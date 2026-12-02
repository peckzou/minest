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
- 空军一号总统办公区 (`air-force-one/`): `node --test tests/air-force-one/*.cjs`; preview with the same server, `/air-force-one/`.
- Commit messages with an apostrophe: write the message to a file and `git commit -F` (the `$(cat <<'EOF')` form breaks in this shell).
- 学校之城 (Little City copy): edit the source in `little-city/` (school rules `src/rules/roles/R-S0*`, schools `src/school/schools.ts`). `school-city/` is generated, never edit it by hand. Rebuild with `node tools/little-city/build-static.mjs`, test with `node --test tests/school-city/*.cjs`. Notes: `DOCS/school-city-littlecity-20261202.txt`.- Interface language (中文 / English / follow the system, one setting `minest.lang` for every page and module):
  the layer is `tools/i18n/i18n.js` with the wording in `tools/i18n/ui.json` (`[zh, en]`, or `[original, zh, en]` for a
  mixed label; `{n}` a number, `{x}` any text) and My World's pieces in `tools/i18n/myworld_zh_en.json`. Put it into
  every page with `python3 tools/i18n/patch_i18n.py`, test with `node --test tests/i18n/*.cjs`. In a page,
  `MinestLang.missing()` lists what is still shown untranslated. New interface wording goes into `ui.json`; text the
  user writes is never translated (mark such an element `data-mn-user` or `.mn-i18n-keep`). Notes: `DOCS/i18n-20261201.txt`.
