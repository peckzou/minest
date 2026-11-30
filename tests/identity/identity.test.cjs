'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '../..');
const read = file => readFileSync(join(root, file));
const text = file => read(file).toString('utf8');
const json = file => JSON.parse(text(file));
const web = 'assets/identity/';
const native = 'ios/Minest/Minest/Assets.xcassets/';
const tokens = text('tools/design-baseline/tokens.css');
const token = name => tokens.match(new RegExp('--mn-' + name + ': (#[0-9a-f]+);'))[1];
const glass = tokens.match(/#mn-core-nav,\n\.duo-desk\[data-core-panel\] \{\s*--mn-material-surface: (#[0-9a-f]+);/)[1];
const manifest = json(web + 'manifest.webmanifest');

function png(file, width, height, colorType) {
  const data = read(file);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
  assert.equal(data.subarray(12, 16).toString('ascii'), 'IHDR', file);
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [width, height], file);
  assert.equal(data[24], 8, file + ': bit depth');
  assert.equal(data[25], colorType, file + ': PNG color type');
  return data;
}

assert.equal(manifest.name, 'Minest');
assert.equal(manifest.short_name, manifest.name);
assert.equal(manifest.theme_color, glass);
assert.equal(manifest.background_color, token('focus-edge'));
assert.equal(manifest.display, 'standalone');
const homeRewrite = json('vercel.json').rewrites.find(route => route.source === '/');
assert.equal(manifest.start_url, homeRewrite.destination, 'launch the same shell as the deployed home route');
assert.equal(manifest.scope, '/');
assert.ok(manifest.start_url.startsWith(manifest.scope));
assert.match(text(manifest.start_url.slice(1)), /<!doctype html>/i, 'launch URL also exists on a static server');
assert.deepEqual(manifest.icons.map(icon => icon.sizes), ['192x192', '512x512']);
for (const { src, sizes, type } of manifest.icons) {
  const [width, height] = sizes.split('x').map(Number);
  assert.equal(type, 'image/png');
  png(web + src, width, height, 2);
}
png(web + 'apple-touch-icon.png', 180, 180, 2);
const svg = text(web + 'minest.svg');
assert.match(svg, /viewBox="0 0 1024 1024"/);
assert.deepEqual(new Set(svg.match(/#[0-9a-f]+/g)),
  new Set([glass, token('focus-edge'), token('active'), token('design-focus-color'), token('ink')]));

for (const shell of ['index.html', 'iphone.html', 'ipad.html']) {
  const html = text(shell);
  const head = html.slice(0, html.search(/^\s*<\/head>/m));
  const meta = name => [...head.matchAll(new RegExp('<meta name="' + name + '" content="([^"]+)"', 'g'))].map(match => match[1]);
  const links = rel => [...head.matchAll(new RegExp('<link rel="' + rel + '" [^>]*?href="([^"]+)"', 'g'))].map(match => match[1]);
  assert.deepEqual(meta('theme-color'), [manifest.theme_color], shell);
  assert.deepEqual(meta('apple-mobile-web-app-title'), [manifest.name], shell);
  assert.deepEqual(links('manifest'), ['/' + web + 'manifest.webmanifest'], shell);
  assert.deepEqual(links('apple-touch-icon'), ['/' + web + 'apple-touch-icon.png'], shell);
  assert.deepEqual(links('icon'), ['/' + web + manifest.icons[0].src, '/' + web + 'minest.svg'], shell);
}

const plist = text('ios/Minest/Minest-Info.plist');
const launch = plist.match(/<key>UILaunchScreen<\/key>\s*<dict>([\s\S]+?)<\/dict>/)[1];
const launchAsset = key => launch.match(new RegExp('<key>' + key + '</key>\\s*<string>([^<]+)</string>'))[1];
const [{ color }] = json(native + launchAsset('UIColorName') + '.colorset/Contents.json').colors;
assert.equal(color['color-space'], 'srgb');
assert.equal(Number(color.components.alpha), 1);
assert.equal('#' + ['red', 'green', 'blue'].map(channel =>
  Math.round(color.components[channel] * 255).toString(16).padStart(2, '0')).join(''), manifest.background_color);

const mark = native + launchAsset('UIImageName') + '.imageset/';
const { images } = json(mark + 'Contents.json');
assert.deepEqual(images.map(image => image.scale), ['1x', '2x', '3x']);
for (const { scale, filename } of images) {
  const size = parseInt(scale, 10) * 144;
  png(mark + filename, size, size, 6);
}
const nativeIcon = native + 'AppIcon.appiconset/';
const splashIcon = native + 'SplashIcon.imageset/';
const [{ filename: app }] = json(nativeIcon + 'Contents.json').images;
const [{ filename: splash }] = json(splashIcon + 'Contents.json').images;
assert.deepEqual(png(nativeIcon + app, 1024, 1024, 2), png(splashIcon + splash, 1024, 1024, 2));
const swift = text('ios/Minest/Minest/MinestAppIconSplashView.swift');
assert.ok(swift.includes('Color("' + launchAsset('UIColorName') + '")'), 'launch and splash share a background');
assert.match(swift, /Image\("SplashIcon"\)/);
for (const [name, hex] of Object.entries({ surface: glass, active: token('active'), accent: token('design-focus-color'), muted: token('muted') })) {
  assert.ok(swift.includes('static let ' + name + ' = color(0x' + hex.slice(1) + ')'), 'SwiftUI palette: ' + name);
}

for (const file of ['01-board.png', '02-today.png', '03-journal.png']) {
  png('DOCS/assets/app-store/' + file, 1320, 2868, 2);
}
console.log('product identity: web, native and App Store asset parity ok');
