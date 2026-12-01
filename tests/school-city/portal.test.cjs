'use strict';
// The portal entry for the School City and the Vercel ignore rules.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '..', '..');

test('the portal lists school-city and its page exists', () => {
  const src = fs.readFileSync(path.join(repo, 'my-world-interiors/entry.js'), 'utf8');
  const m = src.match(/'school-city'\s*:\s*\{[^}]*page:'([^']+)'/);
  assert.ok(m, 'school-city entry missing');
  assert.strictEqual(m[1], '../school-city/index.html');
  assert.ok(fs.existsSync(path.join(repo, 'school-city/index.html')));
});

test('.vercelignore hides little-city/ and does not hide school-city/', () => {
  const lines = fs.readFileSync(path.join(repo, '.vercelignore'), 'utf8').split('\n').map((l) => l.trim());
  assert.ok(lines.includes('little-city/'));
  assert.ok(!lines.some((l) => /^school-city/.test(l)));
});
