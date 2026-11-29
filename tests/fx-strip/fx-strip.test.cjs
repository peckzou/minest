// FX strip (tools/fx-strip): the Dock's Light FX / Card FX open a strip of effects instead of stepping to the next one.
// The page carries the strip once and every edit apply.py makes; the strip offers exactly the modes the page has; picking
// one sets that mode (not the next one); the Dock's buttons themselves are left as they were.
// node tests/fx-strip/fx-strip.test.cjs → "fx-strip: ok"
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), cp = require('child_process');
const R = path.join(__dirname, '..', '..'), rd = p => fs.readFileSync(path.join(R, p), 'utf8');
const page = rd('iphone.html'), js = rd('tools/fx-strip/strip.js'), css = rd('tools/fx-strip/strip.css');

// 1 · the page is up to date with apply.py, and carries the strip once, before </body>
cp.execFileSync('python3', [path.join(R, 'tools/fx-strip/apply.py'), '--check'], { stdio: 'pipe' });
const block = '<style id="mn-fx-strip-css">\n' + css.trim() + '\n</style>\n<script id="mn-fx-strip">\n' + js.trim() + '\n</script>\n';
assert.strictEqual(page.split(block).length, 2, 'the strip is in the page once, as the two source files are');
assert(page.indexOf('</body>', page.indexOf(block)) > 0, 'before </body>');
new vm.Script(js);   // it parses

// 2 · the Dock buttons: the same look and labels; only their tap asks the strip first, and still steps without it
const dock = page.slice(page.indexOf('// 12.3 Light FX (lasers / firework / spotlight / neon)'), page.indexOf('// 3-Ring Activity & Badges Tab removed'));
assert.strictEqual((dock.match(/MinestFxStrip\.toggle\('(light|card)', e && e\.currentTarget\)\) return;/g) || []).length, 2, 'both Dock buttons ask the strip first');
assert(/className: "ios-tab-item dock-fx-tab " \+ \(on \? "active " \+ lm : ""\)/.test(dock) && /className: "ios-tab-item dock-fx-tab " \+ \(on \? "active " \+ cmClass : ""\)/.test(dock), 'their classes (and so their look and colours) are unchanged');
assert(/children: on \? lm : "Light FX"/.test(dock) && /children: on \? cm : "Card FX"/.test(dock), 'their labels are unchanged');
assert(/window\.FBFX\.setMode\(next\)/.test(dock) && /__cycleCoverCardMode\(\)/.test(dock), 'without the strip they still step as before');

// 3 · the strip's modes are the page's modes, in the page's order
const grab = (re, s) => eval((s.match(re) || [])[1]);
const STRIP = vm.runInNewContext(js.replace(/^\(function \(\) \{\n  if \(window\.MinestFxStrip\) return;/, '(function () {').replace(/\n  window\.MinestFxStrip = \{[\s\S]*$/, '\n  return { LIGHT: LIGHT, BOARD: BOARD, COVER: COVER }; })()'),
  { window: { addEventListener() {} }, document: { addEventListener() {} }, addEventListener() {}, matchMedia: () => ({ matches: false }), Date, Math });
const ids = a => JSON.parse(JSON.stringify(a.map(m => m[0])));
assert.deepStrictEqual(ids(STRIP.LIGHT), grab(/var MODES = (\['none', 'lasers'[^\]]*\]);/, page), 'Light FX: the nine modes FBFX has');
assert.deepStrictEqual(ids(STRIP.BOARD), grab(/var CYCLE = (\['none', 'liq'[^\]]*\]);/, page).filter(m => m !== 'list-wallet'), 'Card FX: the board modes but List Wallet (2026-11-29)');
assert.deepStrictEqual(ids(STRIP.COVER), ['none', 'liq', 'smash'], 'Card FX in Cover Flow: the three it steps through');
assert(/var next = cur === 'none' \? 'liq' : \(cur === 'liq' \? 'smash' : 'none'\);/.test(page), 'Cover Flow still has those three');
STRIP.LIGHT.concat(STRIP.BOARD).forEach(m => { assert(/^#[0-9a-f]{6}$/.test(m[3]), m[0] + ' has a colour'); assert(m[1] && m[2], m[0] + ' has an icon and a name'); });

// 4 · picking a mode sets that mode: the board's Card FX has a setter, and the step goes through it
const board = page.slice(page.indexOf('  // FX strip (tools/fx-strip/apply.py): Card FX is set straight to a mode'), page.indexOf('  // the button lives on <body> beside the light-effects button'));
assert(/window\.__setBoardCardMode = function\(m\) \{ setCardModeTo\(m\); \};/.test(board) && /window\.__getBoardCardMode = function\(\) \{ return boardCardMode; \};/.test(board));
assert(/    var next = CYCLE\[\(CYCLE\.indexOf\(boardCardMode\) \+ 1\) % CYCLE\.length\];\n    if \(next === 'list-wallet'\) next = 'none';[^\n]*\n    setCardModeTo\(next\);/.test(board), 'the one-tap step skips List Wallet and uses the same setter');
assert(/window\.__setBoardCardMode\.own === fxsOwn\) \{ window\.__setBoardCardMode = null;/.test(page), 'a board going away clears the setter only if it is its own');
{
  // run the setter as the page has it: ink writes the board, List Wallet opens and closes, the same mode is a no-op
  const body = board.slice(board.indexOf('  var setCardModeTo = function(next) {'), board.lastIndexOf('  };') + 4);
  const log = [];
  const ctx = { boardCardMode: 'none', board: { id: 'b' }, log, SoundEngine: { play: n => log.push('sound:' + n) },
    window: { openListWallet: () => log.push('wallet:open') }, document: { querySelector: () => ({ click: () => log.push('wallet:exit') }) } };
  ctx.setBoardCardMode = m => { ctx.boardCardMode = m; log.push('mode:' + m); };
  ctx.onUpdateBoard = b => log.push('ink:' + b.inkEnabled);
  vm.runInNewContext(body + '\nthis.set = setCardModeTo;', ctx);
  const run = m => { log.length = 0; ctx.set(m); return log.slice(); };
  assert.deepStrictEqual(run('holo'), ['mode:holo', 'sound:click'], 'straight to holo, not to the next mode');
  assert.deepStrictEqual(run('holo'), [], 'the mode it already has: nothing');
  assert.deepStrictEqual(run('ink'), ['mode:ink', 'ink:true', 'sound:click'], 'ink turns the board\'s ink on');
  assert.deepStrictEqual(run('none'), ['ink:false', 'mode:none', 'sound:click'], 'leaving ink turns it off');
  ctx.boardCardMode = 'list-wallet';   // a List Wallet left open from before
  assert.deepStrictEqual(run('holo'), ['wallet:exit', 'mode:holo', 'sound:click'], 'leaving List Wallet closes it');
}

// 5 · the old Light FX popover (fx-71) gives the Dock's taps to the strip; 40.9 does not count the way to the strip as "another button"
assert(/btn\.matches\('\.ios-tab-item\.dock-fx-tab, \.mn-bapp'\) && window\.MinestFxStrip\.toggle\('light', btn\)/.test(page), 'the Dock\'s Light FX opens the strip, not the popover');
const reset = page.match(/    if \(b\.closest\('(\.dock-fx-tab, [^']*\.mn-fxs, [^']*)'\)\) return;\n    var root = document\.documentElement;\n    var cardFxOn/);
assert(reset, '40.9 still turns the effects off on other buttons');
['.mn-fxs', '.mn-looks-btn', '.mn-bapp[aria-label^="Card FX"]', '.mn-looks-fan .miv-fan-item[title^="Light FX"]', '.mn-looks-fan .miv-fan-item[title^="Card FX"]', '.dock-fx-tab'].forEach(s => assert(reset[1].includes(s), s + ' keeps the effects on'));

// 6 · the strip stays out of the effects' way: above everything, and nothing in it is a page-wide style
assert(/\.mn-fxs\{position:fixed;inset:0;z-index:2147483100;pointer-events:none/.test(css));
css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => /\{/.test(l) && !/^@media/.test(l)).forEach(l => l.split('{')[0].split(',').forEach(sel => assert(/\.mn-fxs/.test(sel), 'scoped: ' + sel)));
assert(/prefers-reduced-motion/.test(js) && /prefers-reduced-motion/.test(css), 'reduced motion: fades only');

console.log('fx-strip: ok');
