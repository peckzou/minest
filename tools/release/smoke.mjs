const production = 'https://minest-app.vercel.app';
const pages = ['/', '/iphone.html', '/ipad.html', '/index.html'];
const productionLinks = ['/iphone', '/ipad', '/web'];
const rawText = new Set(['script', 'style', 'textarea', 'title']);
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

function decode(value) {
  return value.replace(/&(?:#(\d+)|#x([a-f0-9]+)|(amp|quot|apos|lt|gt));/gi, (full, dec, hex, named) => {
    if (named) return entities[named.toLowerCase()];
    const codepoint = hex ? parseInt(hex, 16) : Number(dec);
    return codepoint > 0 && codepoint <= 0x10ffff ? String.fromCodePoint(codepoint) : full;
  });
}

function references(html, page) {
  const tag = /<!--[\s\S]*?(?:-->|$)|<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'"<>])*)>/gi;
  const found = [];
  let base;
  for (let match; (match = tag.exec(html));) {
    if (!match[1]) continue;
    const name = match[1].toLowerCase();
    const attrs = new Map();
    for (const [, k, double, single, bare] of match[2].matchAll(/([^\s=/'"<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g)) {
      if (!attrs.has(k.toLowerCase())) attrs.set(k.toLowerCase(), decode(double ?? single ?? bare ?? ''));
    }
    if (name === 'base' && base === undefined && attrs.has('href')) {
      try { base = new URL(attrs.get('href'), page); } catch { base = page; }
    }
    const add = (key, kind) => { if (attrs.get(key)) found.push([attrs.get(key), kind]); };
    if (name === 'script') add('src', 'script');
    else if (name === 'link') {
      const rel = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/);
      if (!rel.some(r => ['preconnect', 'dns-prefetch'].includes(r))) add('href', rel.includes('stylesheet') ? 'style' : 'asset');
    } else if (name === 'a' || name === 'area') add('href', 'link');
    else if (['img', 'source', 'video', 'audio', 'track', 'iframe', 'embed', 'input'].includes(name)) add('src', 'asset');
    else if (name === 'object') add('data', 'asset');
    if (name === 'video') add('poster', 'asset');
    if (name === 'img' || name === 'source') {
      for (const [, url] of (attrs.get('srcset') ?? '').matchAll(/(?:^|,)\s*(data:[^\s]+|[^,\s]+)(?:\s+[^,]+)?/gi)) {
        found.push([url.replace(/,$/, ''), 'asset']);
      }
    }
    if (rawText.has(name)) {
      const end = new RegExp(`</${name}\\s*>`, 'gi');
      end.lastIndex = tag.lastIndex;
      const close = end.exec(html);
      tag.lastIndex = close ? end.lastIndex : html.length;
    }
  }
  return found.flatMap(([ref, kind]) => {
    if (ref.trim().startsWith('#')) return [];
    try {
      const url = new URL(ref, base ?? page);
      url.hash = '';
      return url.origin === page.origin ? [{ url, kind }] : [];
    } catch { return []; }
  });
}

async function request(url, readHtml) {
  const signal = AbortSignal.timeout(20_000);
  let target = url;
  for (let redirects = 0; redirects <= 5; redirects++) {
    const response = await fetch(target, { redirect: 'manual', signal });
    const location = response.headers.get('location');
    if ([301, 302, 303, 307, 308].includes(response.status) && location) {
      await response.body?.cancel();
      target = new URL(location, target);
      if (target.origin !== url.origin) throw new Error('Redirect leaves the site');
      continue;
    }
    if (response.status !== 200) {
      await response.body?.cancel();
      throw new Error(`HTTP ${response.status}`);
    }
    const type = response.headers.get('content-type')?.split(';')[0].toLowerCase();
    if (readHtml) {
      const html = await response.text();
      if (!html.trim()) throw new Error('HTTP 200, empty body');
      if (type !== 'text/html' && type !== 'application/xhtml+xml') throw new Error(`HTTP 200, expected HTML, got ${type ?? 'no content type'}`);
      return { target, type, html };
    }
    if (!response.body) throw new Error('HTTP 200, empty body');
    const reader = response.body.getReader();
    try {
      let chunk;
      do { chunk = await reader.read(); } while (!chunk.done && !chunk.value?.length);
      if (chunk.done) throw new Error('HTTP 200, empty body');
    } finally {
      await reader.cancel();
    }
    return { target, type };
  }
  throw new Error('Too many redirects');
}

function checkType(type, kinds) {
  if (kinds.has('script') && !/^(?:application|text)\/(?:x-)?(?:java|ecma)script$/.test(type ?? '')) {
    throw new Error(`HTTP 200, expected JavaScript, got ${type ?? 'no content type'}`);
  }
  if (kinds.has('style') && type !== 'text/css') throw new Error(`HTTP 200, expected CSS, got ${type ?? 'no content type'}`);
}

function label(url) { return url.pathname + url.search; }

async function smoke(base) {
  const assets = new Map();
  const ready = new Map();
  const rows = [];
  for (const route of pages) {
    const url = new URL(route, base);
    try {
      const result = await request(url, true);
      ready.set(url.href, result.type);
      ready.set(result.target.href, result.type);
      for (const { url: resource, kind } of references(result.html, result.target)) {
        if (!assets.has(resource.href)) assets.set(resource.href, { resource, kinds: new Set(), sources: new Set() });
        const entry = assets.get(resource.href);
        entry.kinds.add(kind);
        entry.sources.add(route);
      }
      rows.push(['PASS', 'page', route, 'HTTP 200']);
    } catch (error) {
      rows.push(['FAIL', 'page', route, error.message]);
    }
  }
  for (const { resource, kinds, sources } of assets.values()) {
    let status = 'PASS', detail = 'HTTP 200';
    try {
      const type = ready.get(resource.href) ?? (await request(resource, false)).type;
      checkType(type, kinds);
    } catch (error) { status = 'FAIL'; detail = error.message; }
    rows.push([status, [...kinds].join(','), label(resource), `${detail} · from ${[...sources].join(', ')}`]);
  }
  if (base.origin === production) {
    for (const route of productionLinks) {
      try {
        const url = new URL(route, base);
        const type = ready.get(url.href) ?? (await request(url, false)).type;
        if (type !== 'text/html' && type !== 'application/xhtml+xml') throw new Error(`HTTP 200, expected HTML, got ${type ?? 'no content type'}`);
        rows.push(['PASS', 'route', route, 'HTTP 200']);
      } catch (error) { rows.push(['FAIL', 'route', route, error.message]); }
    }
  }
  console.log(`WEB SMOKE · ${base.origin}`);
  console.log('STATUS  KIND        PATH  RESULT');
  for (const [status, kind, url, detail] of rows) console.log(`${status}    ${kind.padEnd(10)}  ${url}  ${detail}`);
  const passed = rows.filter(row => row[0] === 'PASS').length;
  const status = passed === rows.length ? 'PASS' : 'FAIL';
  console.log(`WEB SMOKE: ${status} (${passed}/${rows.length})`);
  return status === 'PASS' ? 0 : 1;
}

try {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--base')) throw new Error('Usage: node tools/release/smoke.mjs [--base URL]');
  const base = new URL(args[1] ?? production);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.pathname !== '/' || base.search || base.hash) throw new Error('--base must be an HTTP(S) origin');
  process.exitCode = await smoke(base);
} catch (error) {
  console.error(error.message);
  console.log('WEB SMOKE: FAIL');
  process.exitCode = 1;
}
