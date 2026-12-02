'use strict';
// The portal entry for the School City and the Vercel ignore rules.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '..', '..');

test('school-city is a default island of My World (not in the Interiors list or the portal) and its page exists', () => {
  // 2026-12-01, the user: 学校之城 leaves the Interiors list and the room's portal and becomes My World's default island
  const src = fs.readFileSync(path.join(repo, 'my-world-interiors/entry.js'), 'utf8');
  assert.ok(!/'school-city'\s*:\s*\{/.test(src), 'not an Interiors / portal entry');
  for (const page of ['iphone.html', 'ios/Minest/Minest/iphone18.0.html']) {
    const s = fs.readFileSync(path.join(repo, page), 'utf8');
    assert.ok(s.includes("{ id: 'school', title: 'School City', zh: '学校之城', go: function () { schoolcity(); } }"), page);
    assert.ok(s.includes("fullApart(SITE + 'school-city/index.html'"), page);
  }
  assert.ok(fs.existsSync(path.join(repo, 'school-city/index.html')));
});

test('.vercelignore hides little-city/ and does not hide school-city/', () => {
  const lines = fs.readFileSync(path.join(repo, '.vercelignore'), 'utf8').split('\n').map((l) => l.trim());
  assert.ok(lines.includes('little-city/'));
  assert.ok(!lines.some((l) => /^school-city/.test(l)));
});
