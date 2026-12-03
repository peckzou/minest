#!/usr/bin/env node
// Zero-dependency static builder for Little City (little-city/), for hosts with no build step.
//
// Upstream builds with Vite. This script does the part of Vite the game needs and nothing more:
//   - strips TypeScript types (node:module stripTypeScriptTypes, Node >= 22.13)
//   - rewrites '@/x' and extensionless relative imports to real relative .js paths
//   - expands import.meta.glob into explicit static (or lazy) imports
//   - replaces import.meta.env.* with literals (values from little-city/.env.production)
//   - turns `import './x.css'` into a <link> added at run time, and .json into an ES module
//   - maps 'three' (and the unused-at-runtime 'posthog-js') through an import map
// That gives over 1200 plain ES modules (--modules stops there: the tests run those in Node). The site gets
// them bundled and minified by esbuild into school-city/assets/: one start script, the rest on demand.
// No timestamps, sorted walks, so a rebuild of unchanged sources gives identical bytes. build-stamp.json
// holds a hash of the modules, so a test without esbuild can tell whether the committed bundle is stale.
//
// esbuild: the ESBUILD environment variable (path of its binary), else esbuild on PATH, else
// little-city/node_modules/.bin/esbuild (npm install there).
//
// Usage: node tools/little-city/build-static.mjs [--modules] [--out <dir>] [--src <dir>] [--base <url-prefix>]
//   --modules  the unbundled modules alone (pass --out too); school-city/ gets the bundle, and the modules beside it for the tests
//   --out   default: <repo>/school-city
//   --src   default: <repo>/little-city
//   --base  value of import.meta.env.BASE_URL, default './'

import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const OUT = path.resolve(arg('out', path.join(repo, 'school-city')));
const SRC = path.resolve(arg('src', path.join(repo, 'little-city')));
const MODULES = process.argv.includes('--modules');
/** Where the modules go: the output itself, or a folder the bundle is made from. */
const WORK = MODULES ? OUT : fs.mkdtempSync(path.join(os.tmpdir(), 'lc-modules-'));
process.on('exit', () => MODULES || fs.rmSync(WORK, { recursive: true, force: true }));
const BASE = arg('base', './');
const THREE_DIR = path.join(repo, 'voxel-factory', 'vendor');

const fail = (msg) => {
  console.error(`build-static: ${msg}`);
  process.exit(1);
};
if (!fs.existsSync(path.join(SRC, 'src'))) fail(`no src/ in ${SRC}`);
if (typeof stripTypeScriptTypes !== 'function') fail('needs Node >= 22.13 (module.stripTypeScriptTypes)');
if (MODULES && OUT === path.join(repo, 'school-city')) fail('--modules needs its own --out: school-city/ holds the bundle');
if (OUT === SRC || OUT === repo || SRC.startsWith(OUT + path.sep)) fail(`refusing to write to ${OUT}`);

// ---------- files

/** Every file under dir (relative, posix, sorted). */
function walk(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(dir, r));
    else out.push(r);
  }
  return out;
}

const isTest = (f) => /\.test\.ts$/.test(f) || /\.d\.ts$/.test(f);
const isSource = (f) => f.endsWith('.ts') && !isTest(f);

// --guide: tools/guide too (the page that draws the Almanac's pictures), with --modules
const roots = ['src', 'scenarios', ...(process.argv.includes('--guide') ? ['tools/guide'] : [])];
const files = [];
for (const r of roots) if (fs.existsSync(path.join(SRC, r))) for (const f of walk(SRC, r)) files.push(f);
const sources = files.filter(isSource);
const fileSet = new Set(files);

// ---------- env

function readEnv() {
  const env = {};
  const p = path.join(SRC, '.env.production');
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = /^\s*(VITE_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return env;
}
const env = readEnv();
/* unset keys are the same as empty ones: .env.production is not in git, and the build must not depend on it */
for (const k of ['VITE_POSTHOG_KEY', 'VITE_FORUM_URL']) env[k] ??= '';
env.VITE_POSTHOG_HOST ??= 'https://us.i.posthog.com';
const ENV_LITERALS = { BASE_URL: JSON.stringify(BASE), PROD: 'true', DEV: 'false', SSR: 'false', MODE: '"production"' };

// ---------- globs

function braces(p) {
  const m = /\{([^{}]*)\}/.exec(p);
  if (!m) return [p];
  return m[1].split(',').flatMap((alt) => braces(p.slice(0, m.index) + alt + p.slice(m.index + m[0].length)));
}
function globRegex(p) {
  let re = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*') {
      if (p[i + 1] === '*') {
        i++;
        if (p[i + 1] === '/') {
          i++;
          re += '(?:.*/)?';
        } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

/** Files (project-relative) matching a Vite glob pattern, seen from `fromFile`; keys are as Vite writes them. */
function expandGlob(pattern, fromFile) {
  const base = path.posix.dirname(fromFile);
  const out = [];
  for (const alt of braces(pattern)) {
    const abs = alt.startsWith('/') ? alt.slice(1) : path.posix.join(base, alt);
    const re = globRegex(abs);
    for (const f of files) {
      if (!re.test(f)) continue;
      if (f.endsWith('.ts') && isTest(f)) continue;
      const key = alt.startsWith('/') ? `/${f}` : './' + path.posix.relative(base, f);
      out.push({ key, file: f });
    }
  }
  const seen = new Set();
  return out.filter((x) => !seen.has(x.key) && seen.add(x.key)).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// ---------- imports

/** Output path of a project-relative source file. */
function outName(f) {
  if (f.endsWith('.ts')) return f.slice(0, -3) + '.js';
  if (f.endsWith('.json')) return f + '.js';
  return f;
}

function resolveSpec(spec, fromFile) {
  let target;
  if (spec.startsWith('@/')) target = 'src/' + spec.slice(2);
  else if (spec.startsWith('.')) target = path.posix.join(path.posix.dirname(fromFile), spec);
  else return null;
  const tries = [target, `${target}.ts`, `${target}/index.ts`];
  if (target.endsWith('.js')) tries.unshift(target.slice(0, -3) + '.ts');
  for (const t of tries) if (fileSet.has(t)) return t;
  return undefined;
}

function relImport(fromFile, toFile) {
  let r = path.posix.relative(path.posix.dirname(fromFile), outName(toFile));
  if (!r.startsWith('.')) r = './' + r;
  return r;
}

const SPEC_RE = /((?<![.'"\w$])from\s*|\bimport\s*\(\s*|^[ \t]*import\s*)(['"])([^'"\n]+)\2/gm;

function rewriteImports(code, file) {
  const cssLinks = [];
  const out = code.replace(SPEC_RE, (all, pre, q, spec) => {
    const hit = resolveSpec(spec, file);
    if (hit === null) return all; // a bare specifier: 'three', 'posthog-js' (import map)
    if (hit === undefined) fail(`${file}: cannot resolve import '${spec}'`);
    if (/\.(svg|png|webp)$/.test(hit)) fail(`${file}: unsupported asset import '${spec}'`);
    return `${pre}${q}${relImport(file, hit)}${q}`;
  });
  return { code: out, cssLinks };
}

// ---------- one TypeScript file

function transpile(file) {
  const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
  let code;
  try {
    code = stripTypeScriptTypes(raw, { mode: 'transform' });
  } catch (e) {
    fail(`${file}: ${e.message}`);
  }

  // import.meta.env.X
  code = code.replace(/import\.meta\.env\.([A-Za-z0-9_]+)/g, (all, k) => {
    if (k in ENV_LITERALS) return ENV_LITERALS[k];
    if (k in env) return JSON.stringify(env[k]);
    return 'undefined';
  });
  if (/import\.meta\.env\b/.test(code)) fail(`${file}: bare import.meta.env is not supported`);

  // side-effect CSS imports
  code = code.replace(/^[ \t]*import\s*(['"])(\.[^'"\n]+\.css)\1\s*;?/gm, (all, q, spec) => {
    const hit = path.posix.join(path.posix.dirname(file), spec);
    if (!fileSet.has(hit)) fail(`${file}: missing stylesheet '${spec}'`);
    return `import ${JSON.stringify(spec)};`; // esbuild gathers it into assets/main.css; --modules: see below
  });

  code = rewriteImports(code, file).code;

  // import.meta.glob(pattern, { eager, import })
  const header = [];
  let n = 0;
  code = code.replace(/import\.meta\.glob\(\s*(['"])([^'"]+)\1\s*(?:,\s*\{([^}]*)\})?\s*\)/g, (all, q, pattern, optsText = '') => {
    const eager = /eager\s*:\s*true/.test(optsText);
    const named = /import\s*:\s*['"]([^'"]+)['"]/.exec(optsText);
    const hits = expandGlob(pattern, file);
    const rows = [];
    for (const { key, file: f } of hits) {
      const spec = JSON.stringify(relImport(file, f));
      if (eager) {
        const id = `__glob${n++}`;
        header.push(`import * as ${id} from ${spec};`);
        rows.push(`${JSON.stringify(key)}: ${id}`);
      } else {
        const pick = named ? `.then((m) => m[${JSON.stringify(named[1])}])` : '';
        rows.push(`${JSON.stringify(key)}: () => import(${spec})${pick}`);
      }
    }
    return `({${rows.length ? '\n  ' + rows.join(',\n  ') + '\n' : ''}})`;
  });
  if (/import\.meta\.glob/.test(code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''))) fail(`${file}: unhandled import.meta.glob form`);

  return (header.length ? header.join('\n') + '\n' : '') + code;
}

// ---------- output

function write(rel, data, dir = WORK) {
  const p = path.join(dir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}

// The output folder is rebuilt from scratch (only this builder writes there).
if (MODULES) {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
}

for (const f of sources) write(outName(f), transpile(f));
for (const f of files) {
  if (f.endsWith('.json')) write(outName(f), `export default ${fs.readFileSync(path.join(SRC, f), 'utf8').trim()};\n`);
  else if (f.endsWith('.css')) write(f, fs.readFileSync(path.join(SRC, f)));
}

// three r187 (vendored once for the whole repo) and the analytics stub
for (const f of ['three.module.js', 'three.core.js']) write(`vendor/three/${f}`, fs.readFileSync(path.join(THREE_DIR, f)));
write(
  'vendor/posthog-stub.js',
  `// posthog-js is not shipped: analytics is off in this copy (VITE_POSTHOG_KEY is empty). Anything that did load it gets this.\nconst noop = () => {};\nexport default new Proxy({}, { get: () => noop });\n`,
);

// ---------- the bundle

const stamp = createHash('sha256');
for (const f of walk(WORK)) stamp.update(`${f}\0`).update(fs.readFileSync(path.join(WORK, f))).update('\0');
for (const f of ['index.html', 'LICENSE']) stamp.update(`${f}\0`).update(fs.readFileSync(path.join(SRC, f))).update('\0');
function linkCss() {
  // a browser (or Node) cannot import a stylesheet: a <link> added when the module runs
  for (const f of walk(WORK)) {
    if (!f.endsWith('.js') || f.startsWith('vendor/')) continue;
    const code = fs.readFileSync(path.join(WORK, f), 'utf8');
    const linked = code.replace(/^import ("\.[^"\n]+\.css");$/gm, (all, spec) => `if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(${spec}, import.meta.url).href }));`);
    if (linked !== code) write(f, linked);
  }
}
if (MODULES) linkCss();
let entry = { js: './src/app/main.js', css: ['./src/ui/ui.css'] };
if (!MODULES) {
  const local = path.join(SRC, 'node_modules', '.bin', 'esbuild');
  const bin = process.env.ESBUILD || (fs.existsSync(local) ? local : 'esbuild');
  const made = fs.mkdtempSync(path.join(os.tmpdir(), 'lc-bundle-'));
  const run = spawnSync(bin, [
    'src/app/main.js', 'src/ui/ui.css', '--bundle', '--splitting', '--format=esm', '--minify', '--target=es2022', '--charset=utf8',
    '--outbase=src', `--outdir=${made}`, '--entry-names=[name]', '--chunk-names=[name]-[hash]', '--legal-comments=inline', '--log-level=warning',
    '--alias:three=./vendor/three/three.module.js', '--alias:posthog-js=./vendor/posthog-stub.js',
  ], { cwd: WORK, encoding: 'utf8' });
  if (run.error) fail(`no esbuild (${run.error.code}): npm install in little-city/, or ESBUILD=/path/to/esbuild`);
  if (run.status !== 0) fail(`esbuild: ${run.stderr}`);
  if (run.stderr) console.warn(run.stderr);
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const f of walk(made)) write(`assets/${f}`, fs.readFileSync(path.join(made, f)), OUT);
  fs.rmSync(made, { recursive: true, force: true });
  // The modules go along too (src/, scenarios/, vendor/), unbundled: the tests in tests/school-city import them in Node.
  // The page never loads them.
  linkCss();
  for (const f of walk(WORK)) if (/^(src|scenarios|vendor)\//.test(f)) write(f, fs.readFileSync(path.join(WORK, f)), OUT);
  // main.js and the styles keep their names, so a page cached with old chunk names cannot pair with new ones: ?v= says which build
  const v = stamp.copy().digest('hex').slice(0, 10);
  entry = { js: `./assets/main.js?v=${v}`, css: [`./assets/ui.css?v=${v}`, `./assets/main.css?v=${v}`] };
}
write('build-stamp.json', JSON.stringify({ modules: stamp.digest('hex') }) + '\n', OUT);

// public/ (the marketing video is left out: it is 7 MB and only the link previews use it)
const PUBLIC_SKIP = new Set(['preview.mp4']);
if (fs.existsSync(path.join(SRC, 'public'))) {
  for (const f of walk(SRC, 'public')) {
    const rel = f.slice('public/'.length);
    if (PUBLIC_SKIP.has(rel)) continue;
    write(rel, fs.readFileSync(path.join(SRC, f)), OUT);
  }
}

// LICENSE.txt: MIT asks for the copyright and permission notice in every copy, and little-city/ itself is not served
write(
  'LICENSE.txt',
  `学校之城 (School City) is a modified copy of Little City, with school rules, a school town and a skills panel added by Minest.
It is not an official version of Little City and is not endorsed by its authors.
Original: https://littlecity.io   Source: https://github.com/yaoderek/littlecity.io

================ Little City ================

${fs.readFileSync(path.join(SRC, 'LICENSE'), 'utf8').trim()}

================ three.js ================

${fs.readFileSync(path.join(THREE_DIR, 'three.LICENSE.txt'), 'utf8').trim()}
`,
  OUT,
);

// index.html
{
  let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  const map = { imports: { three: './vendor/three/three.module.js', 'posthog-js': './vendor/posthog-stub.js' } };
  const mapTag = MODULES ? `<script type="importmap">${JSON.stringify(map)}</script>\n    ` : '';
  html = html
    .replace(/href="\/src\/ui\/ui\.css"/, entry.css.map((h) => `href="${h}"`).join(' />\n    <link rel="stylesheet" '))
    .replace(/<script type="module" src="\/src\/app\/main\.ts"><\/script>/, `${mapTag}<script type="module" src="${entry.js}"></script>`)
    .replace(/(<link rel="(?:icon|shortcut icon|apple-touch-icon|manifest)"[^>]*? href=)"\/([^"]+)"/g, '$1"./$2"')
    .replace(/<a href="\/about\/"/, '<a href="https://littlecity.io/about/"')
    .replace(/<a href="\/guide\/"/, '<a href="https://littlecity.io/guide/"');
  if (!html.includes(entry.js) || html.includes('/src/app/main.ts')) fail('index.html: could not rewrite the entry script');
  write('index.html', html, OUT);
}

// minest: the skills by name, for My World's Holo Lab (tools/little-city/export-skills.mjs reads the modules just written)
{
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'export-skills.mjs'), OUT], { stdio: 'inherit' });
}

console.log(`build-static: ${sources.length} modules${MODULES ? '' : ' bundled'} -> ${path.relative(process.cwd(), OUT) || '.'}`);
