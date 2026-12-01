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
// Output is plain ES modules: serve the folder with any static server. No timestamps, sorted walks,
// so a rebuild of unchanged sources gives identical bytes.
//
// Usage: node tools/little-city/build-static.mjs [--out <dir>] [--src <dir>] [--base <url-prefix>]
//   --out   default: <repo>/school-city
//   --src   default: <repo>/little-city
//   --base  value of import.meta.env.BASE_URL, default './'

import { stripTypeScriptTypes } from 'node:module';
import fs from 'node:fs';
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
const BASE = arg('base', './');
const THREE_DIR = path.join(repo, 'voxel-factory', 'vendor');

const fail = (msg) => {
  console.error(`build-static: ${msg}`);
  process.exit(1);
};
if (!fs.existsSync(path.join(SRC, 'src'))) fail(`no src/ in ${SRC}`);
if (typeof stripTypeScriptTypes !== 'function') fail('needs Node >= 22.13 (module.stripTypeScriptTypes)');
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

const roots = ['src', 'scenarios'];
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

  // side-effect CSS imports become a <link> added when the module runs
  code = code.replace(/^[ \t]*import\s*(['"])(\.[^'"\n]+\.css)\1\s*;?/gm, (all, q, spec) => {
    const hit = path.posix.join(path.posix.dirname(file), spec);
    if (!fileSet.has(hit)) fail(`${file}: missing stylesheet '${spec}'`);
    return `if (typeof document !== 'undefined') document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(${JSON.stringify(spec)}, import.meta.url).href }));`;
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

function write(rel, data) {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}

// The output folder is rebuilt from scratch (only this builder writes there).
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const f of sources) write(outName(f), transpile(f));
for (const f of files) {
  if (f.endsWith('.json')) write(outName(f), `export default ${fs.readFileSync(path.join(SRC, f), 'utf8').trim()};\n`);
  else if (f.endsWith('.css')) write(f, fs.readFileSync(path.join(SRC, f)));
}

// public/ (the marketing video is left out: it is 7 MB and only the link previews use it)
const PUBLIC_SKIP = new Set(['preview.mp4']);
if (fs.existsSync(path.join(SRC, 'public'))) {
  for (const f of walk(SRC, 'public')) {
    const rel = f.slice('public/'.length);
    if (PUBLIC_SKIP.has(rel)) continue;
    write(rel, fs.readFileSync(path.join(SRC, f)));
  }
}

// three r187 (vendored once for the whole repo) and the analytics stub
for (const f of ['three.module.js', 'three.core.js']) write(`vendor/three/${f}`, fs.readFileSync(path.join(THREE_DIR, f)));
write(
  'vendor/posthog-stub.js',
  `// posthog-js is not shipped: analytics is off in this copy (VITE_POSTHOG_KEY is empty). Anything that did load it gets this.\nconst noop = () => {};\nexport default new Proxy({}, { get: () => noop });\n`,
);

// index.html
{
  let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  const map = { imports: { three: './vendor/three/three.module.js', 'posthog-js': './vendor/posthog-stub.js' } };
  const importmap = `<script type="importmap">${JSON.stringify(map)}</script>`;
  html = html
    .replace(/href="\/src\/ui\/ui\.css"/, 'href="./src/ui/ui.css"')
    .replace(/<script type="module" src="\/src\/app\/main\.ts"><\/script>/, `${importmap}\n    <script type="module" src="./src/app/main.js"></script>`)
    .replace(/(<link rel="(?:icon|shortcut icon|apple-touch-icon|manifest)"[^>]*? href=)"\/([^"]+)"/g, '$1"./$2"')
    .replace(/<a href="\/about\/"/, '<a href="https://littlecity.io/about/"')
    .replace(/<a href="\/guide\/"/, '<a href="https://littlecity.io/guide/"');
  if (!html.includes('type="importmap"') || html.includes('/src/app/main.ts')) fail('index.html: could not rewrite the entry script');
  write('index.html', html);
}

console.log(`build-static: ${sources.length} modules -> ${path.relative(process.cwd(), OUT) || '.'}`);
