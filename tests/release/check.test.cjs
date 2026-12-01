const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const runner = path.resolve(__dirname, '../../tools/release/check.mjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'minest-release-'));
const json = path.join(root, 'regression.json');
const summary = path.join(root, 'summary.md');
const run = (...args) => spawnSync(process.execPath, [runner, '--root', root, ...args], {
  encoding: 'utf8',
  timeout: 10_000,
  env: { ...process.env, GITHUB_STEP_SUMMARY: summary },
});
function fixture(name, source) {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, source);
}

try {
  const empty = run();
  assert.equal(empty.status, 1);
  assert.match(empty.stdout, /RELEASE BASELINE: FAIL \(0\/0\)/);
  assert.match(empty.stderr, /No regression suites discovered/);

  const cjs = 'tests/pass/first.test.cjs', mjs = 'tools/learning-path/second.test.mjs';
  fixture(cjs, '');
  fixture(mjs, '');
  fixture('tests/pass/nested/ignored.test.cjs', 'process.exit(1);');
  const success = run('--json', json);
  assert.equal(success.status, 0, success.stdout + success.stderr);
  assert.match(success.stdout, /RELEASE BASELINE: PASS \(2\/2\)/);
  assert.deepEqual(JSON.parse(fs.readFileSync(json)).results.map(row => [row.suite, row.status]), [[cjs, 'PASS'], [mjs, 'PASS']]);
  assert.match(fs.readFileSync(summary, 'utf8'), /\| PASS \| tests\/pass\/first.test.cjs \| \d+ ms \|/);

  fixture(mjs, "import assert from 'node:assert/strict'; assert.fail('board did not load');");
  fixture('tests/timeout/slow.test.cjs', 'setInterval(() => {}, 1000);');
  const failure = run('--timeout-ms', '1000', '--json', json);
  assert.equal(failure.status, 1, failure.stdout + failure.stderr);
  assert.match(failure.stdout, /RELEASE BASELINE: FAIL \(1\/3\)/);
  assert.match(failure.stdout, /AssertionError[^\n]*board did not load/);
  assert.match(failure.stdout, /Timed out after 1000 ms/);
  assert.doesNotMatch(failure.stdout, /triggerUncaughtException|at Module/);
  const failedReport = JSON.parse(fs.readFileSync(json));
  assert.deepEqual([failedReport.status, failedReport.passed, failedReport.total], ['FAIL', 1, 3]);
  assert.match(fs.readFileSync(summary, 'utf8'), /\| FAIL \| tools\/learning-path\/second.test.mjs \| \d+ ms \| AssertionError/);
  console.log('release check: ok');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
