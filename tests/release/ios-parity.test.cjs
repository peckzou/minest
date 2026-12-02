const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repo = path.resolve(__dirname, '../..');
const runner = path.join(repo, 'tools/release/ios-parity.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'minest-ios-parity-'));
const run = (...args) => spawnSync(process.execPath, [runner, ...args], { encoding: 'utf8', timeout: 25_000 });
const ios = 'ios/Minest';
const widget = `${ios}/MinestWidget`;
const app = `${ios}/Minest`;
function write(relative, data) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}
function copy(relative) { write(relative, fs.readFileSync(path.join(repo, relative))); }

try {
  const current = run();
  assert.equal(current.status, 0, current.stdout + current.stderr);
  assert.match(current.stdout, /IOS SOURCE PARITY: PASS/);

  const missing = run('--root', root);
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /IOS SOURCE PARITY: FAIL/);

  for (const relative of [`${ios}/Minest.xcodeproj/project.pbxproj`, `${ios}/Minest-Info.plist`, `${ios}/MinestWidget-Info.plist`,
    `${app}/CarFlashController.swift`, `${app}/MinestBridge.swift`, `${widget}/MinestWidgetBundle.swift`]) copy(relative);
  for (const name of ['CarFlashStore.swift', 'CarFlashToggleIntent.swift', 'StudyActivityAttributes.swift']) {
    copy(`${app}/${name}`);
    copy(`${widget}/${name}`);
  }
  const source = "post('carFlashStart'); post('carFlashState');";
  const nativeIdentity = '    <meta name="apple-mobile-web-app-title" content="Focusboard" />\n' +
    '    <meta name="theme-color" content="#0b1117" />\n';
  const html = `<!doctype html>\n${nativeIdentity}<script id="minest-carflash">${source}</script>`;
  write('tools/live-perf/carflash.js', source);
  for (const name of ['iphone.html', 'ipad.html']) {
    const publicHead = fs.readFileSync(path.join(repo, name), 'utf8');
    const webIdentity = publicHead.match(/^    <meta name="apple-mobile-web-app-title"[^\n]+\n(?:.*\n){4}    <link rel="manifest"[^\n]+\n/m)[0];
    write(name, html.replace(nativeIdentity, webIdentity));
  }
  for (const name of ['iphone.html', 'iphone18.0.html', 'ipad.html']) write(`${app}/${name}`, html);
  const fixture = run('--root', root);
  assert.equal(fixture.status, 0, fixture.stdout + fixture.stderr);
  assert.match(fixture.stdout, /PASS  Bundled ipad\.html · ipad\.html \(web-only identity metadata excluded\)/);

  const widgetPlist = `${ios}/MinestWidget-Info.plist`;
  const plist = fs.readFileSync(path.join(root, widgetPlist), 'utf8');
  write(widgetPlist, plist.replace(/(<key>CFBundleVersion<\/key>\s*<string>)[^<]+/, (_, prefix) => prefix + '999.1'));
  write(`${app}/iphone18.0.html`, html.replace('carFlashState', 'carFlashLegacy'));
  write(`${widget}/CarFlashStore.swift`, '// drift');
  const mismatch = run('--root', root);
  assert.equal(mismatch.status, 1);
  assert.match(mismatch.stdout, /FAIL  Release CURRENT_PROJECT_VERSION/);
  assert.match(mismatch.stdout, /FAIL  Bundled iphone18\.0\.html/);
  assert.match(mismatch.stdout, /FAIL  CarPlay script in iphone18\.0\.html/);
  assert.match(mismatch.stdout, /FAIL  CarPlay shared CarFlashStore\.swift/);
  assert.match(mismatch.stdout, /IOS SOURCE PARITY: FAIL/);

  const plistXml = version => `<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleVersion</key><string>${version}</string></dict></plist>`;
  const bundle = 'Minest.app';
  write(`${bundle}/Info.plist`, plistXml('1'));
  write(`${bundle}/PlugIns/MinestWidget.appex/Info.plist`, plistXml('2'));
  const signed = spawnSync('python3', [path.join(repo, 'tools/carplay/check_bundle.py'), path.join(root, bundle)], { encoding: 'utf8' });
  assert.equal(signed.status, 1);
  assert.match(signed.stderr, /FAIL: CFBundleVersion: app=1 widget=2/);
  console.log('iOS parity and bundle version checks: ok');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
