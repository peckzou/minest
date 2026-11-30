#!/usr/bin/env node
/* High-concurrency local static server for Material World & Literature World previews.
   Python's SimpleHTTPServer only queues 5 sockets and drops concurrent .glb requests; Node handles all 50 cleanly. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const PORT = Number(process.env.PORT || 3988);
const HOME = process.env.HOME_PATH || '/material-world/';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

const srv = http.createServer((req, res) => {
  let u = decodeURIComponent((req.url || '/').split('?')[0]);
  if (u === '/' || u === '/index.html') {
    res.writeHead(302, { Location: HOME });
    return res.end();
  }
  if (u.endsWith('/')) u += 'index.html';
  const fp = path.resolve(ROOT, '.' + u);
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404);
    return res.end('Not found');
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(fp).pipe(res);
});

srv.listen(PORT, '127.0.0.1', () => {
  console.log(`Material World server listening on http://127.0.0.1:${PORT}/material-world/`);
});
