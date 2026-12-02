'use strict';

const { copyFileSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = path.resolve(__dirname, '../..');
const web = path.join(root, 'assets/identity');
const native = path.join(root, 'ios/Minest/Minest/Assets.xcassets');
const art = readFileSync(path.join(web, 'minest.svg'), 'utf8');

async function main() {
  const browser = await chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  try {
    const page = await browser.newPage();
    async function render(size, dest, transparent = false) {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<style>body{margin:0}svg{display:block;width:100%;height:auto}${transparent ? '#tile{display:none}' : ''}</style>${art}`);
      await page.screenshot({ path: dest, omitBackground: transparent });
    }
    const appIcon = path.join(native, 'AppIcon.appiconset/AppIcon-1024.png');
    await render(1024, appIcon);
    copyFileSync(appIcon, path.join(native, 'SplashIcon.imageset/SplashIcon.png'));
    for (const [size, name] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png']]) {
      await render(size, path.join(web, name));
    }
    for (const scale of [1, 2, 3]) {
      await render(144 * scale, path.join(native, `LaunchMark.imageset/launch-mark-${scale}x.png`), true);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
