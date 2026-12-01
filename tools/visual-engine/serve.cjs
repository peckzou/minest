/* A small static server for the repo root. `python3 -m http.server` takes five waiting connections at a time, and
   a page that asks for nine files at once sometimes has one refused; this one does not.
     node tools/visual-engine/serve.cjs [port] [home]     (3979 by default; with a home such as /visual-engine-2/,
                                                           the bare address opens that page)
   The browser checks beside this file start it themselves on a free port when VE_URL is not given. */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.csv': 'text/csv; charset=utf-8' };
function serve(port, home) {
  const server = http.createServer((req, res) => {
    if (home && req.url === '/') { res.writeHead(302, { Location: home }); res.end(); return; }
    let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.stat(file, (e, st) => {
      if (!e && st.isDirectory()) file = path.join(file, 'index.html');
      fs.readFile(file, (e2, data) => {
        if (e2) { res.writeHead(404); res.end('not found'); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data);
      });
    });
  });
  return new Promise(ok => server.listen(port || 0, '127.0.0.1', () => ok(server)));
}
module.exports = serve;
if (require.main === module) serve(+process.argv[2] || 3979, process.argv[3]).then(s => console.log('http://127.0.0.1:' + s.address().port + '/visual-engine-2/'));
