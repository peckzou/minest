/* Minest interface language (tools/i18n): one setting (follow the system · 中文 · English) for every page.
   node --test tests/i18n/*.cjs */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..');
const PAGES = ['iphone.html', 'ipad.html', 'index.html', 'iPhoneDuo.html'];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

function block(page) {
  const s = read(page), m = /<script id="mn-i18n">\n([\s\S]*?)\n<\/script>/.exec(s);
  assert.ok(m, page + ' has the language layer');
  return m[1];
}
// the shipped script in a small stand-in for a browser: the setting and the translator, no page
function load(page, { stored = null, langs = ['en-US'], native } = {}) {
  const store = new Map(stored ? [['minest.lang', stored]] : []), listeners = {};
  const win = {
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    navigator: { languages: langs, language: langs[0] },
    addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); }, dispatchEvent() {}, CustomEvent: function () {},
    document: { body: null, documentElement: {}, addEventListener() {}, querySelectorAll: () => [] },
  };
  if (native) win.__minestSystemLangs = native;
  win.window = win;
  vm.runInNewContext(block(page), Object.assign(win, { MutationObserver: function () { this.observe = () => {}; }, WeakMap, WeakSet, Set, Map }));
  return { L: win.MinestLang, store };
}

test('every app page carries the layer once, in <head>, and My World in English is gone', () => {
  for (const f of PAGES) {
    const s = read(f);
    assert.equal(s.split('<script id="mn-i18n">').length - 1, 1, f);
    assert.ok(!s.includes('<script id="mn-world-en">'), f + ' still has mn-world-en');
    assert.ok(s.indexOf('<script id="mn-i18n">') < s.indexOf('</head>'), f + ': in <head>');
    assert.ok(s.includes("'data-mn-lang-picker': 'settings'"), f + ': picker in Settings → General');
    assert.ok(s.includes('data-mn-lang-picker="myworld"'), f + ': picker in My World settings');
  }
});

test('the iOS bundle pages carry the same layer as their web pages', () => {
  const web = { 'iphone.html': 'iphone.html', 'iphone18.0.html': 'iphone.html', 'ipad.html': 'ipad.html', 'index.html': 'index.html', 'iPhoneDuo.html': 'iPhoneDuo.html' };
  for (const [f, w] of Object.entries(web)) {
    const ios = 'ios/Minest/Minest/' + f;
    assert.equal(block(ios), block(w), ios);
    assert.ok(!read(ios).includes('<script id="mn-world-en">'), ios + ' still has mn-world-en');
  }
});

test('the setting: follows the system by default, 中文 / English when chosen', () => {
  assert.equal(load('iphone.html', { langs: ['zh-CN', 'en'] }).L.lang(), 'zh');
  assert.equal(load('iphone.html', { langs: ['zh-Hant-TW'] }).L.lang(), 'zh');
  assert.equal(load('iphone.html', { langs: ['en-GB', 'zh-CN'] }).L.lang(), 'en');
  assert.equal(load('iphone.html', { langs: ['ja-JP', 'zh-CN'] }).L.lang(), 'zh', 'the first of 中文 / English in the list');
  assert.equal(load('iphone.html', { langs: ['fr-FR'] }).L.lang(), 'en', 'anything else: English');
  assert.equal(load('iphone.html', { langs: ['en-US'], native: ['zh-Hans-CN'] }).L.lang(), 'zh', 'the iOS app’s system languages come first');
  const a = load('iphone.html', { langs: ['zh-CN'] });
  assert.equal(a.L.pref(), 'system');
  a.L.set('en'); assert.equal(a.L.lang(), 'en'); assert.equal(a.store.get('minest.lang'), 'en');
  a.L.set('system'); assert.equal(a.L.pref(), 'system'); assert.equal(a.store.has('minest.lang'), false);
  assert.equal(load('iphone.html', { stored: 'zh', langs: ['en-US'] }).L.lang(), 'zh');
  assert.equal(load('iphone.html', { stored: 'bogus', langs: ['en-US'] }).L.pref(), 'system');
});

test('interface wording both ways, mixed labels, patterns', () => {
  const { L } = load('iphone.html');
  assert.equal(L.tr('Settings 设置', 'zh'), '设置');
  assert.equal(L.tr('Settings 设置', 'en'), 'Settings');
  assert.equal(L.tr('Board Settings Studio', 'zh'), '看板设置工作室');
  assert.equal(L.tr('隐私与数据访问', 'en'), 'Privacy & data access');
  assert.equal(L.tr('  Save Settings ', 'zh'), '  保存设置 ', 'spaces around are kept');
  assert.equal(L.tr('Archive (3)', 'zh'), '归档（3）');
  assert.equal(L.tr('Click to hide card count (399)', 'zh'), '点击隐藏卡片数量（399）');
  assert.equal(L.tr('Add "数学" to all cards on the board', 'zh'), '给看板上所有卡片加上“数学”');
  assert.equal(L.tr('OCTOBER 28, 2026', 'zh'), '2026年10月28日');
  assert.equal(L.tr('STREAK', 'zh'), '连续', 'capitals shown by CSS');
});

test('your own words are left as they are', () => {
  const { L } = load('iphone.html');
  // a card title that is not interface wording
  assert.equal(L.tr('如何使用这套看板', 'en'), null);
  assert.equal(L.tr('Spring Garden', 'zh'), null);
  assert.equal(L.tr('Anchor Chart 图解', 'en'), null);
  assert.equal(L.tr('Anchor Chart 图解', 'zh'), null);
  // text already in the language shown
  assert.equal(L.tr('设置', 'zh'), null);
  assert.equal(L.tr('Settings', 'en'), null);
});

test('wording the pages’ own code looks for is never replaced', () => {
  const { L } = load('iphone.html');
  for (const s of ['Cancel', 'Philosophers’ Island', 'Board settings', 'Light FX']) assert.equal(L.tr(s, 'zh'), null, s);
  assert.equal(L.tr('Struggled', 'zh'), null, 'the iOS app reads mastery buttons by their words');
});

test('the dictionary is well formed', () => {
  const ui = JSON.parse(read('tools/i18n/ui.json')).concat(JSON.parse(read('tools/i18n/ui-modules.json')));
  const CJK = /[㐀-鿿]/;
  for (const r of ui) {
    assert.ok(Array.isArray(r) && (r.length === 2 || r.length === 3) && r.every((x) => typeof x === 'string' && x.trim() === x && x), JSON.stringify(r));
    if (r.length === 2) {
      assert.ok(/[㐀-鿿　-〿＀-￯“”]/.test(r[0]), 'first is 中文: ' + JSON.stringify(r));
      assert.ok(!CJK.test(r[1]), 'second is English: ' + JSON.stringify(r));
      const ph = (s) => (s.match(/\{[nx][23]?\}/g) || []).sort().join();
      assert.equal(ph(r[0]), ph(r[1]), 'same placeholders: ' + JSON.stringify(r));
    } else {
      assert.ok(!CJK.test(r[2]), 'mixed: third is English: ' + JSON.stringify(r));
    }
  }
});

test('module pages opened on their own load the same layer (minest-lang.js) and follow the one setting', () => {
  const src = read('tools/i18n/patch_i18n.py');
  const list = (name) => [...src.match(new RegExp(name + " = \\[([\\s\\S]*?)\\]"))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const worlds = list('WORLDS'), modules = list('MODULES');
  assert.ok(worlds.length > 10 && modules.length > 10);
  for (const f of [...worlds, ...modules]) {
    const s = read(f), up = '../'.repeat(f.split('/').length - 1);
    const tag = s.match(/<script id="mn-lang-src" src="([^"]+)"( data-mn-wide)?><\/script>/);
    assert.ok(tag, f + ' loads minest-lang.js');
    assert.equal(tag[1], up + 'minest-lang.js', f);
    assert.equal(Boolean(tag[2]), worlds.includes(f), f + ': My World worlds compose from pieces');
    assert.ok(s.indexOf('id="mn-lang-src"') < s.indexOf('</head>'), f + ': in <head>');
  }
  // the standalone layer is the same code, with every row and the page's own protected wording
  const js = read('minest-lang.js');
  assert.ok(js.includes('(window.__mnLangProtect || {}).exact || []'));
  const store = new Map([['minest.lang', 'en']]);
  const win = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem() {}, removeItem() {} }, navigator: { languages: ['zh-CN'] },
    addEventListener() {}, dispatchEvent() {}, document: { body: null, documentElement: {}, addEventListener() {}, querySelectorAll: () => [] },
    __mnLangProtect: { exact: ['设置'], re: [] } };
  win.window = win;
  vm.runInNewContext(js, Object.assign(win, { MutationObserver: function () { this.observe = () => {}; }, WeakMap, WeakSet, Set, Map }));
  assert.equal(win.MinestLang.lang(), 'en');
  assert.equal(win.MinestLang.tr('Settings 设置', 'zh'), '设置');
  assert.equal(win.MinestLang.tr('设置', 'en'), null, 'protected on this page');
  assert.equal(win.MinestLang.tr('显示全部岛屿', 'en'), 'Show all islands');
  assert.equal(win.MinestLang.tr('知识公路', 'en'), 'Knowledge Drive', 'module wording (ui-modules.json) is in the standalone layer');
  assert.ok(!read('iphone.html').includes('"知识公路","Knowledge Drive"'), 'and not in the big app pages');
  // Little City's own 中文 / EN key follows (and changes) the one setting
  const lc = read('school-city/index.html');
  assert.ok(lc.indexOf('id="mn-lang-bridge"') > lc.indexOf('id="mn-lang-src"') && lc.indexOf('id="mn-lang-bridge"') < lc.indexOf('type="module"'));
  assert.ok(lc.includes("'little-city.lang'"));
});
