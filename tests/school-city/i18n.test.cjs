'use strict';
// English for the School City: every Chinese text that an English player can see (panel skill name and lesson, every
// string in an activity's params, every string a kind draws) has an English entry in src/school/i18n-en, and the
// activity canvas draws it when the language is English. Runs the built modules (build first).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);
const CJK = /[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/;

async function load() {
  const en = await built('src/school/i18n-en.js');
  const { SKILLS_BY_SCHOOL } = await built('src/school/skills/index.js');
  return { en, skills: Object.values(SKILLS_BY_SCHOOL).flat() };
}

/** Every string in a value, with the path of keys it was found under. Content that is the thing to learn is left out. */
function strings(activity, out = []) {
  const walk = (v, key) => {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  for (const [k, v] of Object.entries(activity)) {
    if (k === 'glyph') continue; // the Chinese character to trace
    if (activity.kind === 'sentence-build' && k === 'words') continue; // the words of a poem, or of an English sentence
    if (activity.kind === 'memory-flip' && k === 'pairs' && activity.raw) continue; // characters, pinyin, Chinese words
    walk(v, k);
  }
  return out;
}

/** The activities of a skill: the skill's own, or the stages of a seq. */
const parts = (k) => (k.activity.kind === 'seq' ? k.activity.stages : [k.activity]);

test('every skill name, lesson and activity string has an English entry', async () => {
  const { en, skills } = await load();
  const missing = [];
  for (const k of skills) {
    const texts = [k.name, k.lesson];
    for (const a of parts(k)) strings(a, texts);
    for (const t of texts) if (CJK.test(t) && !en.hasEn(t)) missing.push(`${k.id}: ${t}`);
  }
  assert.deepStrictEqual(missing, []);
});

test('the English texts are English: no Chinese except characters quoted from the Chinese text', async () => {
  const { en, skills } = await load();
  const texts = new Set();
  for (const k of skills) {
    texts.add(k.name);
    texts.add(k.lesson);
    for (const a of parts(k)) strings(a).forEach((t) => texts.add(t));
  }
  let n = 0;
  for (const zh of texts) {
    if (!en.hasEn(zh)) continue;
    n++;
    const e = en.tr(zh, 'en');
    assert.ok(e.trim().length > 0 && /[A-Za-z0-9]/.test(e), `empty or not English: ${zh}`);
    for (const ch of e) if (CJK.test(ch)) assert.ok(zh.includes(ch), `"${e}" has ${ch}, which is not in the Chinese text`);
    assert.strictEqual(en.tr(zh, 'zh'), zh, 'Chinese stays Chinese');
  }
  assert.ok(n > 600, `entries used by skills: ${n}`);
});

test('what the player has to learn is never translated', async () => {
  const { en, skills } = await load();
  for (const k of skills) {
    const a = k.activity;
    if (a.kind === 'stroke-trace') assert.ok(!en.hasEn(a.glyph), `${k.id}: the glyph ${a.glyph} has an English entry`);
    if (a.kind === 'sentence-build') for (const w of a.words) assert.ok(!en.hasEn(w), `${k.id}: the word ${w} has an English entry`);
    if (a.kind === 'memory-flip' && a.raw) assert.ok(a.pairs.flat().some((t) => CJK.test(t)), `${k.id}: raw cards without Chinese`);
  }
});

test('tr is the identity for Chinese, for unknown text and for odd keys', async () => {
  const { en } = await load();
  assert.strictEqual(en.tr('平衡', 'zh'), '平衡');
  assert.strictEqual(en.tr('平衡', 'en'), 'Balanced');
  assert.strictEqual(en.tr('没有这一条', 'en'), '没有这一条');
  assert.strictEqual(en.tr('constructor', 'en'), 'constructor');
  assert.strictEqual(en.tr('__proto__', 'en'), '__proto__');
  assert.strictEqual(en.tr('平衡', 'fr'), '平衡');
});

/** The Chinese string literals of the activity sources that are drawn, with the file and line. */
function kindStrings() {
  const root = path.join(repo, 'little-city', 'src', 'ui', 'school', 'activities');
  const files = [];
  const scan = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) scan(path.join(d, f.name));
      else if (f.name.endsWith('.ts')) files.push(path.join(d, f.name));
    }
  };
  scan(root);
  const out = [];
  for (const file of files) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      const code = line.replace(/\s\/\/ [^'"`]*$/, '');
      const where = `${path.relative(root, file)}:${i + 1}`;
      const inL = /\bL\(/.test(code);
      for (const m of code.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)) {
        const s = m[1] ?? m[2];
        if (CJK.test(s)) out.push({ where, text: s, inL, template: false });
      }
      for (const m of code.matchAll(/`((?:[^`\\]|\\.)*)`/g)) if (CJK.test(m[1])) out.push({ where, text: m[1], inL, template: true });
    });
  }
  return out;
}

test('every Chinese string of the activity kinds has an English entry, or its line picks its words with L()', async () => {
  const { en } = await load();
  const found = kindStrings();
  assert.ok(found.length > 100, `strings found: ${found.length}`);
  const bad = [];
  for (const s of found) {
    if (s.inL) continue; // L(zh, en): the English is written next to it
    if (s.template) bad.push(`${s.where}: a template with Chinese needs L(): ${s.text}`);
    else if (!en.hasEn(s.text)) bad.push(`${s.where}: ${s.text}`);
  }
  assert.deepStrictEqual(bad, []);
});

/** A canvas context that records what is drawn. */
function fakeCtx() {
  const said = [];
  return {
    said,
    font: '',
    textAlign: '',
    textBaseline: '',
    fillStyle: '',
    fillText: (t) => said.push(t),
    measureText: (t) => ({ width: t.length * 7 }),
  };
}

test('inkText, fitText, drawCaption and drawChip draw English when the language is English, Chinese otherwise', async () => {
  const { en } = await load();
  const ink = await built('src/ui/school/activities/ink.js');
  const controls = await built('src/ui/school/activities/controls.js');
  try {
    en.setActLang('en');
    const c = fakeCtx();
    ink.inkText(c, '平衡', 10, 10);
    controls.fitText(c, '左边重', 10, 10, 200);
    controls.drawCaption(c, '把名字贴到对的地方', 400);
    assert.deepStrictEqual(c.said, ['Balanced', 'Left is heavier', 'Put each name in the right place']);
    const raw = fakeCtx();
    ink.inkText(raw, '平衡', 10, 10, { raw: true });
    controls.fitText(raw, '水', 10, 10, 200, { raw: true });
    assert.deepStrictEqual(raw.said, ['平衡', '水']);
    assert.strictEqual(en.L('中', 'en'), 'en');
    assert.strictEqual(en.T('平衡'), 'Balanced');
    en.setActLang('zh');
    const z = fakeCtx();
    ink.inkText(z, '平衡', 10, 10);
    controls.drawCaption(z, '把名字贴到对的地方', 400);
    assert.deepStrictEqual(z.said, ['平衡', '把名字贴到对的地方']);
    assert.strictEqual(en.L('中', 'en'), '中');
  } finally {
    en.setActLang('zh');
  }
});

test('a long English caption wraps at a space instead of running off the canvas', async () => {
  const { en, skills } = await load();
  const controls = await built('src/ui/school/activities/controls.js');
  try {
    en.setActLang('en');
    const k = skills.find((s) => s.id === 'har-fraction') ?? skills[0];
    const caption = en.T(k.lesson);
    const c = fakeCtx();
    controls.drawCaption(c, caption, 300);
    assert.strictEqual(c.said.length, 2);
    assert.strictEqual(c.said.join(' ').replace(/\s+/g, ' '), caption.replace(/\s+/g, ' '));
  } finally {
    en.setActLang('zh');
  }
});

test('every school has an English motto and build text, and the English header strings have no Chinese', async () => {
  const en = await built('src/school/i18n-en.js');
  const { SCHOOLS } = await built('src/school/schools.js');
  const bad = [];
  for (const s of SCHOOLS) {
    const texts = { name: s.en, motto: en.tr(s.motto, 'en'), build: en.tr(s.build, 'en') };
    if (!en.hasEn(s.motto)) bad.push(`${s.id}: no English motto for ${s.motto}`);
    if (!en.hasEn(s.build)) bad.push(`${s.id}: no English build text for ${s.build}`);
    for (const [k, t] of Object.entries(texts)) if (CJK.test(t)) bad.push(`${s.id} ${k}: ${t}`);
    assert.ok(/^[\x20-\x7e\u00c0-\u024f\u00e6\u00b7]+$/.test(s.en), `${s.id}: name ${s.en}`);
    assert.strictEqual(en.tr(s.motto, 'zh'), s.motto, 'Chinese stays Chinese');
  }
  assert.deepStrictEqual(bad, []);
});

test('a Latin motto keeps its Latin and gets an English gloss', async () => {
  const en = await built('src/school/i18n-en.js');
  assert.strictEqual(en.tr('Veritas · 真理', 'en'), 'Veritas · Truth');
  assert.strictEqual(en.tr('Fiat lux · 要有光', 'en'), 'Fiat lux · Let there be light');
});
