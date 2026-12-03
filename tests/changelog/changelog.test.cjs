// The changelog (DOCS/changelog) keeps up with the page versions: a version bump needs a release entry,
// and the generated page matches changelog.json. How to add an entry: DOCS/changelog/README.md.
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');

test('changelog has an entry for the current page versions and its page is up to date', () => {
  const r = spawnSync('python3', [path.join(root, 'tools/changelog/build.py'), '--check'], { cwd: root, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, (r.stdout || '') + (r.stderr || ''));
});
