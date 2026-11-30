import { spawnSync } from 'node:child_process';
import { appendFileSync, globSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const suiteGlobs = ['tests/*/*.test.cjs', 'tools/learning-path/*.test.mjs'];

function options(args) {
  const config = { root: fileURLToPath(new URL('../../', import.meta.url)), timeoutMs: 30_000 };
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = args.slice(i, i + 2);
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    if (flag === '--root') config.root = path.resolve(value);
    else if (flag === '--json') config.json = value;
    else if (flag === '--timeout-ms' && /^\d+$/.test(value) && +value > 0 && +value <= 2_147_483_647) config.timeoutMs = +value;
    else throw new Error(`Invalid argument: ${flag} ${value}`);
  }
  return config;
}

function runSuite(root, suite, timeoutMs) {
  const start = performance.now();
  const result = spawnSync(process.execPath, [path.join(root, suite)], {
    cwd: root, encoding: 'utf8', timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: 16 * 1024 * 1024,
  });
  const pass = !result.error && result.status === 0;
  const lines = [result.stderr, result.stdout].join('\n').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const assertion = lines.find(line => /\bAssertionError\b.*:/.test(line) && !line.startsWith('throw '));
  const diagnostic = pass ? '' : result.error?.code === 'ETIMEDOUT' ? `Timed out after ${timeoutMs} ms`
    : (result.error?.message || assertion || lines[0] || (result.signal ? `Killed by ${result.signal}` : `Exit code ${result.status}`)).slice(0, 250);
  return { suite, status: pass ? 'PASS' : 'FAIL', durationMs: Math.round(performance.now() - start), diagnostic };
}

function report(results, summary) {
  const width = Math.max(5, ...results.map(result => result.suite.length));
  console.log(`STATUS  ${'SUITE'.padEnd(width)}  ${'TIME'.padStart(8)}  DIAGNOSTIC`);
  for (const { suite, status, durationMs, diagnostic } of results) {
    console.log(`${status}    ${suite.padEnd(width)}  ${(durationMs + ' ms').padStart(8)}  ${diagnostic}`.trimEnd());
  }
  if (!results.length) console.error('No regression suites discovered.');
  console.log(summary);
}

function markdown(results, summary) {
  const cell = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('|', '&#124;');
  return [
    `## ${summary}`, '',
    ...(results.length ? [
      '| Status | Suite | Time | Diagnostic |', '| --- | --- | ---: | --- |',
      ...results.map(({ suite, status, durationMs, diagnostic }) => `| ${status} | ${cell(suite)} | ${durationMs} ms | ${cell(diagnostic)} |`),
    ] : ['No regression suites discovered.']), '',
  ].join('\n');
}

try {
  const { root, json, timeoutMs } = options(process.argv.slice(2));
  if (!statSync(root).isDirectory()) throw new Error(`Not a directory: ${root}`);
  const results = globSync(suiteGlobs, { cwd: root }).sort()
    .filter(suite => statSync(path.join(root, suite)).isFile())
    .map(suite => runSuite(root, suite, timeoutMs));
  const passed = results.filter(result => result.status === 'PASS').length;
  const total = results.length;
  const status = total > 0 && passed === total ? 'PASS' : 'FAIL';
  const summary = `RELEASE BASELINE: ${status} (${passed}/${total})`;
  if (json) writeFileSync(json, JSON.stringify({ status, passed, total, results }, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown(results, summary));
  report(results, summary);
  process.exitCode = status === 'PASS' ? 0 : 1;
} catch (error) {
  console.error(error.message);
  console.log('RELEASE BASELINE: FAIL');
  process.exitCode = 1;
}
