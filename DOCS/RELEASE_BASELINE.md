# Release baseline

From the repository root, use Node.js 22 or later. No dependency install is needed.

```sh
node tools/release/check.mjs
# Optionally, also save the machine-readable result:
node tools/release/check.mjs --json regression.json
```

The runner discovers `tests/*/*.test.cjs` and `tools/learning-path/*.test.mjs`. Each suite gets 30 seconds. The table lists each result, its duration, and the first assertion or other failure diagnostic. GitHub Actions also gets a Markdown summary.

**PASS** (exit 0) means at least one suite was found and every suite passed. A failing or timed-out suite, no suites found, or a runner error means **FAIL** (exit 1).

Before deploying, require a green [regression check](../.github/workflows/regression.yml) and a green [perf check](../.github/workflows/perf.yml) for the release candidate. If perf was skipped by its path filters, run it manually against the candidate. These checks do not replace the post-deploy and device checks in the [deployment handoff](HANDOFF_44.4_DEPLOY.md#2-一次发布的标准步骤).
