#!/usr/bin/env node
/* The Santorini standard (S1-S8) as a static conformance scanner for the One-Tap worlds.
 *
 * S1 native   S2 mobile perf   S3 shared console   S4 registered buildings
 * S5 whole-building editor     S6 exhibition       S7 HUD / UX   S8 tests + docs
 *
 * Every cell is { s: 'pass' | 'partial' | 'fail', ev: ['file:line', ...] } from static facts only (no browser).
 * Export: audit(opts) -> { worlds: {id: {S1..S8}}, order }, scoreWorld(world, ctx), format(result).
 * CLI: node tools/world-standard/audit.cjs [--json]   (prints the matrix, exit code 0).
 * Notes: DOCS/one-tap-worlds-standard-20261202.txt */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const PAGES = ['iPhoneDuo.html', 'iPhoneDuo72.html', 'index.html', 'iphone.html', 'ipad.html'];
const EDITOR = ['tools/santorini-68/oiabld68.js', 'tools/santorini-69/oiabld69.js', 'ui/world-displays.js', 'tools/myworld/voxel-shell/buildings.js'];
const EXHIBIT = ['tools/myworld/voxel-shell/exhibition.js'];   // the display slots of the engine worlds (74)
const TOUR = ['tools/myworld/voxel-shell/tour.js'];
const SECTIONS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'];

/* kind 'native': engine inlined in My World's pages as inert <script id="mn-<key>-..."> blocks, built by `patch`.
   kind 'engine': its own page on the shared engine (shell 71 when it has one), opened in an iframe.
   kind 'own': a closed engine / bundle, only the proxy shell. */
const WORLDS = [
  { id: 'santorini', name: '圣托里尼', kind: 'native', key: 'oia', glob: '__santorini', ref: true,
    patch: ['tools/voxel-oia/patch_oia.py'], tests: ['tools/santorini-69/tests'], docs: ['tools/santorini-68/README.md', 'tools/oia-link-63/README.md'] },
  { id: 'hobbiton', name: '霍比屯', kind: 'own', closed: true, files: ['hobbiton.html'], shell: 'lite', extra: ['ui/voxel-perf.js', 'ui/voxel-closed.js'], patch: ['tools/myworld/patch_closed_worlds.py'], docs: ['DOCS/one-tap-worlds-closed-20261202.txt'], testFiles: ['tests/world-standard/series.test.cjs', 'tests/world-standard/closed.test.cjs'] },
  { id: 'lauterbrunnen', name: '劳特布龙嫩', kind: 'own', closed: true, files: ['lauterbrunnen/index.html'], shell: 'lite', extra: ['ui/voxel-perf.js', 'ui/voxel-closed.js'], patch: ['tools/myworld/patch_closed_worlds.py'], docs: ['DOCS/one-tap-worlds-closed-20261202.txt'], testFiles: ['tests/world-standard/series.test.cjs', 'tests/world-standard/closed.test.cjs'] },
  { id: 'bibury', name: '拜伯里', kind: 'engine', key: 'bb', files: ['bibury/bibury.html', 'bibury/bb-world/world.js', 'bibury/bb-world/app.js'], glob: '__bb', tests: ['bibury/tests'],
    patch: ['tools/voxel-bibury/patch_bibury.py'], docs: ['bibury/README.md', 'DOCS/one-tap-worlds-exhibit-tour-20261202.txt'] },
  { id: 'downton', name: '唐顿庄园', kind: 'engine', key: 'da', files: ['downton/downton.html', 'downton/da-world/world.js', 'downton/da-world/app.js'], glob: '__da', tests: ['downton/tests'],
    patch: ['tools/voxel-downton/patch_downton.py'] },
  { id: 'hallstatt', name: '哈尔施塔特', kind: 'engine', key: 'hs', files: ['hallstatt/hallstatt.html', 'hallstatt/hallstatt-world/world.js', 'hallstatt/hallstatt-world/app.js'], glob: '__hallstatt',
    patch: ['tools/voxel-hallstatt/patch_hallstatt.py'], docs: ['hallstatt/README.md', 'DOCS/one-tap-worlds-exhibit-tour-20261202.txt'] },
  { id: 'giethoorn', name: '羊角村', kind: 'own', closed: true, files: ['giethoorn/index.html'], shell: 'lite', extra: ['ui/voxel-perf.js', 'ui/voxel-closed.js'], patch: ['tools/myworld/patch_closed_worlds.py'], docs: ['DOCS/one-tap-worlds-closed-20261202.txt'], testFiles: ['tests/world-standard/series.test.cjs', 'tests/world-standard/closed.test.cjs'] },
  { id: 'neuschwanstein', name: '新天鹅堡', kind: 'engine', key: 'ns', files: ['neuschwanstein/neuschwanstein.html', 'neuschwanstein/ns-world/world.js', 'neuschwanstein/ns-world/app.js'], glob: '__ns', tests: ['neuschwanstein/tests'],
    patch: ['tools/voxel-neuschwanstein/patch_neuschwanstein.py'], docs: ['neuschwanstein/README.md', 'DOCS/one-tap-worlds-exhibit-tour-20261202.txt'] },
  { id: 'venice', name: '威尼斯', kind: 'engine', key: 'vn', files: ['venice.html', 'venice-world/world.js', 'venice-world/app.js'], glob: '__venice',
    patch: ['tools/voxel-venice/patch_venice.py'], docs: ['venice-world/README.md', 'DOCS/one-tap-worlds-exhibit-tour-20261202.txt'] },
  { id: 'staubbach', name: '施陶巴赫瀑布', kind: 'own', closed: true, files: ['staubbach.html'], shell: 'lite', extra: ['ui/voxel-perf.js', 'ui/voxel-closed.js'], patch: ['tools/myworld/patch_closed_worlds.py'], docs: ['DOCS/one-tap-worlds-closed-20261202.txt'], testFiles: ['tests/world-standard/series.test.cjs', 'tests/world-standard/closed.test.cjs'] },
  { id: 'alpchalet', name: '阿尔卑斯木屋', kind: 'native', key: 'alp', files: ['alpine-world/world.js', 'alpine-world/app.js'], glob: '__alpine',
    patch: ['tools/voxel-alps/patch_alps.py'], docs: ['tools/voxel-alps/README.md'] },
  { id: 'admont', name: '阿德蒙特图书馆', kind: 'native', key: 'adm', files: ['admont/admont-world/world.js', 'admont/admont-world/app.js'], glob: '__admont', mesh: true,
    patch: ['admont/tools/patch_admont.py'], docs: ['admont/tools/README.md'] },
  { id: 'trinity', name: '剑桥三一学院', kind: 'native', key: 'tr', files: ['trinity/trinity-world/world.js', 'trinity/trinity-world/app.js'], glob: '__trinity', mesh: true,
    patch: ['trinity/tools/patch_trinity.py'], docs: ['trinity/README.md'] },
  { id: 'study', name: '英式藏书室', kind: 'native', key: 'st', files: ['study/study-world/world.js', 'study/study-world/app.js'], glob: '__study', mesh: true,
    patch: ['study/tools/patch_study.py'], docs: ['study/README.md'], tests: ['study/tests'] },
];
const IN_SCOPE = ['hobbiton', 'lauterbrunnen', 'bibury', 'downton', 'hallstatt', 'giethoorn', 'neuschwanstein', 'venice', 'staubbach', 'alpchalet', 'admont', 'trinity', 'study'];

/* The recorded minimum score (sections passed or n/a, of 8) of each world. `node tools/world-standard/audit.cjs --check` exits 1 when a world
   falls below it, so a regression shows in CI. Raise a number when a world gains a section; never lower one to hide a loss.
   hobbiton and staubbach (inline closed engines) and lauterbrunnen and giethoorn (closed React bundles) reach 7/8
   through a hook patched into the bundle (S1 stays FAIL: their engine cannot be inlined): see DOCS/one-tap-worlds-closed-20261202.txt. */
const MIN = { santorini: 8, hobbiton: 7, lauterbrunnen: 7, bibury: 8, downton: 8, hallstatt: 8, giethoorn: 7, neuschwanstein: 8, venice: 8, staubbach: 7, alpchalet: 8, admont: 8, trinity: 8, study: 8 };
function passed(c) { return SECTIONS.filter(function (s) { return c[s].s === 'pass' || c[s].s === 'na'; }).length; }
function regressions(res, min) {
  min = min || MIN;
  return res.order.filter(function (id) { return passed(res.worlds[id]) < (min[id] == null ? 0 : min[id]); })
    .map(function (id) { return id + ': ' + passed(res.worlds[id]) + '/8, recorded minimum ' + min[id]; });
}

/* ---- helpers ---- */
const cache = new Map();
function read(rel, root) {
  const k = (root || ROOT) + '\0' + rel;
  if (!cache.has(k)) {
    let t = null;
    try { t = fs.readFileSync(path.join(root || ROOT, rel), 'utf8'); } catch (e) { t = null; }
    cache.set(k, t);
  }
  return cache.get(k);
}
function lineOf(text, index) { let n = 1; for (let i = text.indexOf('\n'); i !== -1 && i < index; i = text.indexOf('\n', i + 1)) n++; return n; }
/* a text with a file label and the line its first character has in that file */
function unit(file, text, line0) { return { file, text, line0: line0 || 1 }; }
function find(units, re) {
  for (const u of units) {
    const m = re.exec(u.text);
    if (m) return u.file + ':' + (u.line0 - 1 + lineOf(u.text, m.index));
  }
  return null;
}
/* the inert <script ... id="mn-<key>-..."> blocks of a page, as units */
function blocks(page, text, key) {
  const out = [], re = new RegExp('<script[^>]*id="mn-' + key + '-[a-z]+"[^>]*>', 'g');
  let m;
  while ((m = re.exec(text))) {
    const end = text.indexOf('</script>', re.lastIndex);
    out.push(unit(page, text.slice(re.lastIndex, end < 0 ? text.length : end), lineOf(text, re.lastIndex)));
  }
  return out;
}
function listDir(rel, root) { try { return fs.readdirSync(path.join(root || ROOT, rel)); } catch (e) { return []; } }
const st = (n, total) => (n >= total ? 'pass' : n > 0 ? 'partial' : 'fail');
const cell = (s, ev, note) => ({ s, ev: ev.filter(Boolean), note: note || '' });

/* the closed React bundles (patch_closed_worlds.py + ui/voxel-closed.js): what the hook-based module declares for this world in its `caps <id>:` line,
   and only when the page really loads it. A dimension the hook cannot reach stays as the generic scan scored it. */
function closedCells(w, ctx, r) {
  const mod = ctx.units.find(function (u) { return /voxel-closed\.js$/.test(u.file); }), page = ctx.units[0];
  if (!mod || !page || !/ui\/voxel-closed\.js/.test(page.text)) return;
  const m = new RegExp('/\\* caps ' + w.id + ': ([^*]*)\\*/').exec(mod.text); if (!m) return;
  const caps = m[1].trim().split(/\s+/), has = function (a) { return a.every(function (k) { return caps.indexOf(k) >= 0; }); };
  const ev = mod.file + ':' + lineOf(mod.text, m.index);
  if (has(['registry', 'enter', 'edit', 'exhibit', 'tour'])) r.S3 = cell('pass', [ev, 'ui/voxel-shell-lite.js tag'], 'console tools 建筑 / 陈列 / 导览 bound to the bundle through the hook');
  if (has(['registry', 'enter'])) r.S4 = cell('pass', [ev], 'registry from the bundle (id, kind, bounds, floors, door, enter) + enter');
  if (has(['edit', 'move', 'rotate', 'delete', 'undo', 'autosave'])) r.S5 = cell('pass', [ev], 'MinestWorldBld over the bundle (move, rotate, delete, restore, undo / redo, autosave)');
  if (has(['exhibit', 'tour'])) r.S6 = cell('pass', [ev], 'exhibition slots and guided tour on the registry');
}

/* ---- the scorer: pure over the texts in ctx ----
   ctx = { units: [...own source units], patch: [...units], pages: [{file, text}], shellTag: 'full'|'lite'|null,
           editor: [units], i18n: text, tests: [file names], docs: [file names] } */
function scoreWorld(w, ctx) {
  const U = ctx.units, P = ctx.patch || [];
  let all = U.concat(P);
  const r = {};

  /* S1 native: inlined inert source blocks in every page */
  const inPages = w.kind === 'native' || (w.kind === 'engine' && !!w.key);   // an engine world with a key is embedded in the pages too (tools/voxel-common)
  const nat = inPages ? (ctx.pages || []).map(function (p) { return { p, b: blocks(p.file, p.text, w.key) }; }) : [];
  const withSrc = nat.filter(function (x) { return x.b.some(function (u) { return /id="mn-/.test('') || u.text.length > 0; }); });
  if (inPages) {
    r.S1 = cell(withSrc.length === nat.length && nat.length ? 'pass' : withSrc.length ? 'partial' : 'fail',
      withSrc.length ? [withSrc[0].p.file + ' mn-' + w.key + '-* blocks (' + withSrc.length + '/' + nat.length + ' pages)'] : P.length ? [P[0].file + ' (patch script, not embedded in pages)'] : [],
      withSrc.length ? '' : 'patch script exists but no mn-' + w.key + '-src block in the pages');
  } else {
    r.S1 = cell('fail', [], w.kind === 'engine' ? 'iframe to ' + (w.files[0] || '') + (w.key ? '; patch script ready, not embedded' : '') : 'iframe to a closed engine');
  }
  const src = w.kind === 'native' && withSrc.length ? withSrc[0].b.concat(U, P) : all;
  all = src;   // natives: what the pages really carry

  /* S2 mobile perf */
  const dpr = find(src, /isTouch\s*\?\s*1\.5/), aa = find(src, /antialias:\s*!isTouch/), npc = find(src, /NPC_N\s*=\s*isTouch\s*\?\s*50/);
  const anyDpr = find(src, /setPixelRatio\s*\(\s*Math\.min/);
  r.S2 = cell(dpr && aa ? 'pass' : (dpr || aa || anyDpr) ? 'partial' : 'fail', [dpr, aa, npc, !dpr && anyDpr], dpr && aa ? '' : anyDpr && !dpr ? 'DPR cap is not the touch 1.5 cap' : '');

  /* S3 shared console: console input bound into the engine + the editor behind it */
  const input = find(src, /consoleInput|consoleControls/), shell = ctx.shellTag;
  const own5 = w.kind === 'native' && find(src, /MinestWorldBld|mn-alp-bld/);   // the building editor (voxel-shell/buildings.js) bound to a native world's own engine
  const edBound = !!(w.glob && ctx.editor && find(ctx.editor, new RegExp(w.glob + '\\b'))) || !!own5;
  /* a single-hall mesh world (admont, trinity, study): the console's Walk in is bound to the engine (controls.input / stop); there is no house to edit, and its rooms / displays are the Dollhouse and the 3D slots (S5 / S6) */
  const meshBound = !!(w.mesh && find(src, /controls:\s*consoleControls/) && find(src, /MinestDisplay/));
  /* 71: the shell bundle's editor (voxel-shell/buildings.js) works on __voxel over world.buildings, for an engine page that carries the full shell */
  const shared = !!(w.kind === 'engine' && shell === 'full' && find(src, /registerBuildings71/) && find(ctx.editor || [], /MinestWorldBld\s*=/));
  if (input && (edBound || shared)) r.S3 = cell('pass', [input, 'editor binds ' + (shared ? '__voxel' : w.glob)]);
  else if (input && meshBound) r.S3 = cell('pass', [input, find(src, /MinestDisplay/)], 'Walk in bound to ' + w.glob + ' (controls.input / stop); single hall: Dollhouse and display slots instead of a house editor');
  else if (input || shell) r.S3 = cell('partial', [input, shell ? 'ui/voxel-shell' + (shell === 'lite' ? '-lite' : '') + '.js tag' : null],
    shell === 'lite' ? 'proxy console only (no 建筑/元素/陈列)' : 'walk/view/map only, no 建筑/元素/陈列');
  else if (w.kind === 'native') r.S3 = cell('partial', [find(U.concat(P), /MinestDisplay|MinestWorld|WKIN/)], 'My World console around it, but no Walk in / 建筑 / 元素 / 陈列 bound to the engine');
  else r.S3 = cell('fail', [], 'no shared console');

  /* S4 registered buildings */
  const reg = find(all, /buildings\.push\s*\(|buildings\s*=\s*\[|buildings\s*:/);
  let regText = '';
  all.forEach(function (u) { const re = /buildings\.push\s*\(|buildings\s*=\s*\[|buildings\s*:/g; let m; while ((m = re.exec(u.text))) regText += u.text.slice(m.index, m.index + 420) + '\n'; });
  const fields = ['id', 'kind', 'x0', 'floors'].filter(function (f) { return new RegExp('\\b' + f + '\\s*[:,]').test(regText); });
  const hasDoor = !!find(all, /\bdoor\s*:\s*\[|enterBtn|oia-enter|data-enter/);
  r.S4 = cell(reg && fields.length === 4 && hasDoor ? 'pass' : reg ? 'partial' : 'fail', [reg],
    reg ? (fields.length === 4 && hasDoor ? '' : 'registry has ' + fields.join('/') + (hasDoor ? '' : ', no door/enter')) : 'no world.buildings registry');

  /* S5 whole-building editor with save */
  const bld = find(ctx.editor || [], new RegExp((w.glob || '__none__') + '\\b')) || (shared ? find(ctx.editor || [], /MinestWorldBld\s*=/) : null);
  const save = find(all, /localStorage|vox\.bld/);
  const hist5 = w.mesh && find(src, /undoBooks|life\.redo|redo\(\)|redo:\s*redoBooks/);   // a mesh scene: undo / redo of what the user places
  if (own5) r.S5 = cell('pass', [own5], 'MinestWorldBld bound to ' + w.glob + ' (move, rotate, delete, restore, undo / redo, reset / restore, autosave)');
  else if (hist5) r.S5 = cell('na', [hist5], 'n/a (single room / historic mesh buildings): no house editing; undo / redo of the user\'s placements instead');
  else r.S5 = cell(bld ? 'pass' : save ? 'partial' : 'fail', [bld, !bld && save], bld ? '' : save ? 'own localStorage only, no whole-building editor' : 'no editor, no save');

  /* S6 exhibition */
  const disp = find(all, /MinestDisplay/), vd = (ctx.editor || []).some(function (u) { return /world-displays\.js$/.test(u.file); });
  const bldS = find(ctx.editor || [], new RegExp((w.glob || '__none__') + '\\b'));   // displays are still driven by the Santorini editor only
  const slots6 = w.kind === 'native' && disp && find(src, /shelfSlot\(|__stBooks\.add|__stBooks\s*=/);   // 3D slots that show the user's items
  /* 74: an engine world on the full shell carries the exhibition: one display slot per enterable building, the console's 陈列 tool, saved per world */
  const exh6 = shared && find(ctx.exhibit || [], /MinestWorldExhibit\s*=/) && find(ctx.exhibit || [], /disp\.v1/) && find(ctx.exhibit || [], /slotBuildings/);
  if (exh6) r.S6 = cell('pass', [exh6, disp], 'display slot per enterable building (voxel-shell/exhibition.js, 陈列 tool, saved per world)');
  else if (slots6) r.S6 = cell('pass', [slots6, disp], 'display slots in the 3D room + Dollhouse link (Room, Display, Item)');
  else if (own5 && disp) r.S6 = cell('pass', [disp, own5], 'Dollhouse link per building (p.' + w.key + ') + the building editor');
  else if (w.mesh && disp) r.S6 = cell('na', [disp], 'n/a (single hall): Dollhouse link to its rooms, displays and items; the frescoed walls have no free slot');
  else r.S6 = cell(bldS && vd ? 'pass' : disp ? 'partial' : 'fail', [bldS && vd ? 'ui/world-displays.js driven by the editor of ' + w.glob : disp], disp && !bldS ? 'link to the Dollhouse display only, no display editor' : '');

  /* S7 HUD / UX */
  const sig = {
    fps: find(all, /\bfps\b/i), weather: find(all, /\b(rain|weather|snow|fog)\b/i), minimap: find(all, /minimap|getElementById\(\s*['"]mm['"]\)/i),
    tour: find(all.concat(ctx.tour || []), /landmark|\btour\b|teleport/i), sound: find(all, /AudioContext/), time: find(all, /S\.time|dayTime|timeOfDay/),
    i18n: ctx.i18n && ctx.i18n.indexOf(w.name) >= 0 ? 'tools/i18n/myworld_zh_en.json' : null,
  };
  const n = Object.keys(sig).filter(function (k) { return sig[k]; });
  r.S7 = cell(n.length >= 6 ? 'pass' : n.length >= 4 ? 'partial' : 'fail', n.map(function (k) { return k + '=' + sig[k]; }).slice(0, 3),
    n.length >= 6 ? '' : 'missing: ' + Object.keys(sig).filter(function (k) { return !sig[k]; }).join(','));

  /* S8 tests and a note */
  const hasNode = (ctx.tests || []).some(function (f) { return /(test|audit)[^/]*\.(cjs|mjs)$/.test(f) && !/\.pw\./.test(f) && !/^pw_/.test(path.basename(f)); });
  const hasPw = (ctx.tests || []).length > 0;
  const doc = (ctx.docs || [])[0];
  if (w.closed) closedCells(w, ctx, r);
  r.S8 = cell(hasNode && doc ? 'pass' : hasNode || hasPw || doc ? 'partial' : 'fail', [(ctx.tests || [])[0], doc],
    hasNode && doc ? '' : 'needs ' + [hasNode ? '' : 'a node test', doc ? '' : 'a DOCS note'].filter(Boolean).join(' and '));
  return r;
}

/* ---- gather the facts of the repo ---- */
function gather(w, root) {
  const units = (w.files || []).concat(w.extra || []).map(function (f) { const t = read(f, root); return t == null ? null : unit(f, t); }).filter(Boolean);
  const patch = (w.patch || []).map(function (f) { const t = read(f, root); return t == null ? null : unit(f, t); }).filter(Boolean);
  const pages = (w.kind === 'native' || (w.kind === 'engine' && w.key)) ? PAGES.map(function (f) { const t = read(f, root); return t == null ? null : { file: f, text: t }; }).filter(Boolean) : [];
  const own = units.length ? units[0].text : '';
  let shellTag = null;
  if (/ui\/voxel-shell-lite\.js[^"]*"[^>]*data-shell="71"/.test(own)) shellTag = 'lite';
  else if (/ui\/voxel-shell\.js[^"]*"[^>]*data-shell="71"/.test(own)) shellTag = 'full';
  const editor = EDITOR.map(function (f) { const t = read(f, root); return t == null ? null : unit(f, t); }).filter(Boolean);
  const wdocs = [];
  (w.docs || []).forEach(function (f) { if (read(f, root) != null) wdocs.push(f); });
  listDir('DOCS', root).filter(function (f) { return /\.txt$/.test(f); }).forEach(function (f) {
    if (w.ref) return;
    const t = read('DOCS/' + f, root) || '';
    if (new RegExp('\\b' + w.id + '\\b', 'i').test(f) && /one-tap|standard|world/i.test(t)) wdocs.push('DOCS/' + f);
  });
  const tests = [];
  (w.tests || []).forEach(function (d) { listDir(d, root).forEach(function (f) { tests.push(d + '/' + f); }); });
  listDir('tests/world-standard', root).forEach(function (f) { if (f.indexOf(w.id) >= 0) tests.push('tests/world-standard/' + f); });
  (w.testFiles || []).forEach(function (f) { if (read(f, root) != null) tests.push(f); });
  if (['alpchalet', 'admont', 'trinity', 'study'].indexOf(w.id) >= 0) tests.push('tests/world-standard/interiors.test.cjs');
  const exhibit = EXHIBIT.map(function (f) { const t = read(f, root); return t == null ? null : unit(f, t); }).filter(Boolean);
  const tour = TOUR.map(function (f) { const t = read(f, root); return t == null ? null : unit(f, t); }).filter(Boolean);
  return { units, patch, pages, shellTag, editor, exhibit, tour: shared74(w, shellTag) ? tour : [], i18n: read('tools/i18n/myworld_zh_en.json', root) || '', tests, docs: wdocs };
}

function shared74(w, shellTag) { return w.kind === 'engine' && shellTag === 'full'; }

function audit(opts) {
  opts = opts || {};
  const root = opts.root || ROOT, res = { worlds: {}, order: [], inScope: IN_SCOPE.slice() };
  WORLDS.forEach(function (w) { res.order.push(w.id); res.worlds[w.id] = scoreWorld(w, gather(w, root)); });
  return res;
}

const MARK = { pass: 'PASS', partial: 'part', fail: 'FAIL', na: 'n/a ' };
function format(res) {
  const lines = ['world            kind    ' + SECTIONS.join('    ') + '   pass'];
  res.order.forEach(function (id) {
    const w = WORLDS.find(function (x) { return x.id === id; }), c = res.worlds[id];
    lines.push((id + '                ').slice(0, 16) + ' ' + (w.kind + '       ').slice(0, 7) + ' ' + SECTIONS.map(function (s) { return MARK[c[s].s]; }).join(' ') + '   ' + SECTIONS.filter(function (s) { return c[s].s === 'pass' || c[s].s === 'na'; }).length + '/8');
  });
  return lines.join('\n');
}
function detail(res) {
  const out = [];
  res.order.forEach(function (id) {
    out.push('## ' + id);
    SECTIONS.forEach(function (s) { const c = res.worlds[id][s]; out.push('  ' + s + ' ' + MARK[c.s] + (c.note ? ' (' + c.note + ')' : '') + (c.ev.length ? '  <- ' + c.ev.join('; ') : '')); });
  });
  return out.join('\n');
}

module.exports = { MIN, passed, regressions, audit, scoreWorld, gather, format, detail, WORLDS, IN_SCOPE, SECTIONS, PAGES };

if (require.main === module) {
  const res = audit();
  if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 1));
  else { console.log(format(res)); if (process.argv.includes('--detail')) console.log('\n' + detail(res)); }
  if (process.argv.includes('--check')) {
    const bad = regressions(res);
    if (bad.length) { console.error('below the recorded minimum:\n  ' + bad.join('\n  ')); process.exitCode = 1; }
  }
}
