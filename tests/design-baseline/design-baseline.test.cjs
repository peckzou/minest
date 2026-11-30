'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const read = file => readFileSync(resolve(__dirname, '../..', file), 'utf8');
const tokens = read('tools/design-baseline/tokens.css');
const routine = read('tools/design-baseline/routine.css');
const terms = read('tools/design-baseline/terms.js');
const core = '<script id="mn-core-nav-js">';
const sheets = [
  ['mn-design-tokens', '<style id="mn-design-tokens">\n' + tokens + '</style>'],
  ['mn-design-terms', '<script id="mn-design-terms">\n' + terms + '</script>'],
  ['mn-design-routine', '<template id="mn-design-routine"><style>\n' + routine + '</style></template>']
];

function viewportAllowsZoom(html, file) {
  const matches = [...html.matchAll(/<meta name="viewport" content="([^"]+)"/g)];
  assert.equal(matches.length, 1, file);
  assert.match(matches[0][1], /width=device-width/);
  assert.doesNotMatch(matches[0][1], /maximum-scale|user-scalable\s*=\s*(no|0)/i);
}

for (const file of ['iphone.html', 'ipad.html', 'index.html',
  ...['iphone.html', 'iphone18.0.html', 'ipad.html'].map(name => 'ios/Minest/Minest/' + name)]) {
  const html = read(file);
  viewportAllowsZoom(html, file);
  assert.match(html.match(/<meta name="viewport"[^>]+>/)[0], /viewport-fit=cover/);
  for (const [id, markup] of sheets) {
    assert.ok(html.includes(markup), file + ': stale ' + id);
    assert.equal(html.split('id="' + id + '"').length, 2, file + ': duplicate ' + id);
  }
  const withoutBaseline = html.replace(sheets[0][1], '');
  for (const [, token] of tokens.matchAll(/^\s*(--[\w-]+):/gm)) {
    assert.doesNotMatch(withoutBaseline, new RegExp(token + '\\s*:'), file + ': conflicting token ' + token);
  }
  assert.ok(html.indexOf(sheets[1][1]) < html.indexOf(core), file + ': load terminology before navigation');
  assert.match(html, /MinestRoutineApp\.mount\([^\n]+\n +ov\.querySelector\('\.mn-routine-host'\)\.shadowRoot\.appendChild\(document\.getElementById\('mn-design-routine'\)\.content\.cloneNode\(true\)\)/);
}

for (const file of ['living-knowledge/graph/index.html', 'tools/living-knowledge-graph/index.html']) {
  viewportAllowsZoom(read(file), file);
}
assert.doesNotMatch(read('iPhoneDuo.html'), /id="mn-design-/);
assert.match(tokens, /--mn-target:\s*max\(44px,\s*2\.75rem\)/);
assert.match(tokens, /--mn-text-body:\s*1rem/);
assert.match(tokens, /--mn-text-small:\s*\.875rem/);
for (const css of [tokens, routine]) {
  assert.match(css, /:focus-visible[^{]*\{[^}]*outline:\s*var\(--mn-focus-width\) solid var\(--mn-design-focus-color\)/);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]+outline-color: Highlight/);
  assert.match(css, /min-inline-size: var\(--mn-target\)/);
  assert.match(css, /min-block-size: var\(--mn-target\)/);
}

const compact = tokens.split('@media (max-width: 24rem) {')[1];
assert.ok(compact, 'compact panel styles must stay out of the 390px layout');
assert.match(compact, /\.duo-desk\[data-core-panel\] \.dd-card\s*\{\s*flex-shrink: 0;/);
assert.match(compact, /\.duo-desk\[data-core-panel\] \.dd-word\s*\{\s*font-size: clamp\(/);
assert.match(compact, /\.ins\[data-core-panel\] \.ins-head h2\s*\{\s*min-inline-size: 0;\s*overflow-wrap: anywhere;/);

function luminance(hex) {
  const rgb = hex.length === 3 ? [...hex].map(c => c + c) : hex.match(/../g);
  return rgb.map(c => parseInt(c, 16) / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
    .reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
}

function contrast(first, second) {
  const [dark, light] = [first, second].map(luminance).sort((a, b) => a - b);
  return (light + .05) / (dark + .05);
}

const color = name => tokens.match(new RegExp('--mn-' + name + ': #([0-9a-f]{3,6});'))[1];
const materialBlocks = [...tokens.matchAll(/\{\s*--mn-material-surface: #([0-9a-f]{6});([^}]+)\}/g)];
assert.equal(materialBlocks.length, 3, 'glass, voxel and paper surfaces');
for (const [, , declarations] of materialBlocks) {
  assert.deepEqual([...declarations.matchAll(/(--[\w-]+):/g)].map(match => match[1]),
    ['--mn-material-edge', '--mn-material-shadow']);
}
for (const [, surface] of materialBlocks.slice(0, 2)) {
  assert.ok(contrast(color('ink'), surface) >= 4.5, 'navigation on #' + surface);
}
assert.ok(contrast(color('muted'), materialBlocks[0][1]) >= 4.5, 'Study metadata on glass');
assert.ok(contrast(color('on-active'), color('active')) >= 4.5, 'active navigation');
assert.ok(contrast(color('design-focus-color'), color('focus-edge')) >= 3, 'dual-color focus ring');
console.log('shared design and accessibility baseline: ok');
