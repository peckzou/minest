import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ios = 'ios/Minest';
const app = `${ios}/Minest`;
const widget = `${ios}/MinestWidget`;
const phoneWebExtras = /^<script src="spatial-home\/js\/start-controls\.js(?:\?v=\d+)?"><\/script>\r?\n\r?\n<!-- Shared 13-level Live runtime: all teacher and student entry points\. -->\r?\n<link rel="stylesheet" href="live-games\/extra-games\.css\?v=[\w.-]+">\r?\n<script src="live-games\/extra-drag\.js\?v=[\w.-]+"><\/script>\r?\n<script src="live-games\/extra-runtime\.js\?v=[\w.-]+"><\/script>\r?\n(?:<!-- Minest Games 20:[^\r\n]*-->\r?\n<link rel="stylesheet" href="live-games\/games20\/games20\.css\?v=[\w.-]+">\r?\n(?:<script src="live-games\/games20\/[\w.-]+\.js\?v=[\w.-]+"><\/script>\r?\n)+)?/m;

function readPlist(file) {
  return JSON.parse(execFileSync('python3', ['-c',
    'import json, plistlib, sys; print(json.dumps(plistlib.loads(open(sys.argv[1], "rb").read())))',
    file], { encoding: 'utf8' }));
}

function sourceChecks(root) {
  const file = relative => path.join(root, relative);
  const read = relative => readFileSync(file(relative), 'utf8');
  const plists = new Map();
  const plist = relative => {
    if (!plists.has(relative)) plists.set(relative, readPlist(file(relative)));
    return plists.get(relative);
  };
  const rows = [];
  const check = (name, condition, detail) => rows.push({ name, condition, detail });
  const project = plist(`${ios}/Minest.xcodeproj/project.pbxproj`);
  const objects = project.objects;
  const targets = objects[project.rootObject].targets.map(id => objects[id]);
  const main = targets.find(target => target.name === 'Minest');
  const extension = targets.find(target => target.name === 'MinestWidget');
  if (!main || !extension) throw new Error('Minest or MinestWidget target is missing');
  const configs = target => Object.fromEntries(objects[target.buildConfigurationList].buildConfigurations.map(id => {
    const { name, buildSettings } = objects[id];
    return [name, buildSettings];
  }));
  const native = configs(main), widgets = configs(extension);
  for (const config of new Set(['Debug', 'Release', ...Object.keys(native), ...Object.keys(widgets)])) {
    const a = native[config], b = widgets[config];
    if (!a || !b) {
      check(`${config} app / Widget version`, false, 'missing build configuration');
      continue;
    }
    for (const [setting, key] of [['MARKETING_VERSION', 'CFBundleShortVersionString'], ['CURRENT_PROJECT_VERSION', 'CFBundleVersion']]) {
      const version = (settings, target) => {
        if (!settings.INFOPLIST_FILE) throw new Error(`${target} ${config} has no Info.plist`);
        const value = plist(`${ios}/${settings.INFOPLIST_FILE}`)[key];
        return value === `$(${setting})` ? settings[setting] : value;
      };
      const va = version(a, main.name), vb = version(b, extension.name);
      const expected = a[setting];
      check(`${config} ${setting}`, /^\d+(?:\.\d+)*$/.test(expected) && expected === b[setting] && expected === va && expected === vb,
        `app Xcode/plist: ${expected}/${va}; Widget Xcode/plist: ${b[setting]}/${vb}`);
    }
  }
  const embeds = main.buildPhases.map(id => objects[id]).some(phase => phase.isa === 'PBXCopyFilesBuildPhase' &&
    phase.dstSubfolder === 'PlugIns' && phase.files.some(id => objects[id].fileRef === extension.productReference));
  const includes = (target, dir) => target.fileSystemSynchronizedGroups?.some(id => objects[id].path === dir && !objects[id].exceptions?.length);
  check('Minest / Widget targets', embeds && includes(main, 'Minest') && includes(extension, 'MinestWidget'),
    'app embeds the Widget and both targets include their source folders');

  const phone = read('iphone.html'), pad = read('ipad.html'), carflash = read('tools/live-perf/carflash.js').trim();
  for (const [bundle, web] of [['iphone.html', phone], ['iphone18.0.html', phone], ['ipad.html', pad]]) {
    const local = read(`${app}/${bundle}`);
    const normalized = bundle === 'ipad.html' ? web : phone.replace(phoneWebExtras, '');
    const excludesWebExtras = normalized !== web && local === normalized;
    let webProjection = false;
    if (web.includes('<script id="mn-web-payload">')) {
      try {
        const projected = execFileSync('python3', [file('tools/web-launch/patch_payload.py'), '--project-stdin'],
          { input: local, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] });
        webProjection = projected === normalized || projected === web;
      } catch { /* the parity row below reports drift */ }
    }
    check(`Bundled ${bundle}`, local === web || excludesWebExtras || webProjection,
      `${bundle === 'ipad.html' ? 'ipad.html' : 'iphone.html'}${webProjection ? ' (projected web payloads)' : excludesWebExtras ? ' (documented web-only loader block excluded)' : ''}`);
    const source = local.match(/<script id="minest-carflash">([\s\S]*?)<\/script>/)?.[1].trim();
    check(`CarPlay script in ${bundle}`, Boolean(carflash) && source === carflash, 'tools/live-perf/carflash.js');
  }
  const controller = read(`${app}/CarFlashController.swift`), dispatcher = read(`${app}/MinestBridge.swift`);
  const actions = [...new Set([...carflash.matchAll(/\bpost\(['"](carFlash\w+)['"]/g)].map(match => match[1]))];
  const handles = actions.includes('carFlashStart') && actions.includes('carFlashState') &&
    actions.every(action => controller.includes(`case "${action}":`));
  const registered = /\bMinestCarFlashWidget\(\)/.test(read(`${widget}/MinestWidgetBundle.swift`));
  check('CarPlay app / Widget wiring', handles && registered && dispatcher.includes('CarFlashController.shared.handle('),
    'native dispatcher, web bridge actions, and Widget registration');
  for (const name of ['CarFlashStore.swift', 'CarFlashToggleIntent.swift', 'StudyActivityAttributes.swift']) {
    check(`CarPlay shared ${name}`, read(`${app}/${name}`) === read(`${widget}/${name}`), 'app and Widget sources');
  }
  return rows;
}

try {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--root')) throw new Error('Usage: node tools/release/ios-parity.mjs [--root DIR]');
  const rows = sourceChecks(args.length ? path.resolve(args[1]) : fileURLToPath(new URL('../../', import.meta.url)));
  for (const { name, condition, detail } of rows) console.log(`${condition ? 'PASS' : 'FAIL'}  ${name} · ${detail}`);
  const passed = rows.filter(row => row.condition).length;
  const status = passed === rows.length ? 'PASS' : 'FAIL';
  console.log(`IOS SOURCE PARITY: ${status} (${passed}/${rows.length})`);
  process.exitCode = status === 'PASS' ? 0 : 1;
} catch (error) {
  console.error(error.message);
  console.log('IOS SOURCE PARITY: FAIL');
  process.exitCode = 1;
}
