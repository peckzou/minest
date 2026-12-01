# Release baseline

From the repository root, use Node.js 22 or later and Python 3 (for Xcode plists). No dependency install is needed.

```sh
node tools/release/check.mjs
# Optionally, also save the machine-readable result:
node tools/release/check.mjs --json regression.json
```

The runner discovers `tests/*/*.test.cjs` and `tools/learning-path/*.test.mjs`. Each suite gets 30 seconds. The table lists each result, its duration, and the first assertion or other failure diagnostic. GitHub Actions also gets a Markdown summary.

**PASS** (exit 0) means at least one suite was found and every suite passed. A failing or timed-out suite, no suites found, or a runner error means **FAIL** (exit 1).

Before deploying, require a green [regression check](../.github/workflows/regression.yml) and a green [perf check](../.github/workflows/perf.yml) for the release candidate. If perf was skipped by its path filters, run it manually against the candidate.

## After the web deploy

Run `node tools/release/smoke.mjs` once Vercel shows the candidate is live. The [production smoke workflow](../.github/workflows/production-smoke.yml) runs on pushes to main and can be dispatched manually. A push run can precede deployment, so rerun after Vercel is ready; this network-dependent check is not a pull-request gate.

Smoke checks `/`, `/iphone.html`, `/ipad.html`, and `/index.html` and their static same-site HTML resource references and links. It also checks the production route aliases `/iphone`, `/ipad`, and `/web`. It requires a non-empty HTTP 200 after same-site redirects and checks script and stylesheet content types. It does not crawl linked pages or exercise JavaScript-generated links or authenticated flows. For a local static server, start `python3 -m http.server 3005` and run `node tools/release/smoke.mjs --base http://localhost:3005`.

## Before every iOS install

1. The regression baseline runs `node tools/release/ios-parity.mjs`. It compares the app and Widget's Xcode and plist version/build metadata, embedded CarPlay scripts and native bridge/Widget wiring, and the device fallback HTML against its web sources. Both bundled iPhone copies may omit only the known web-only start-controls and Live runtime loader block; the iPad copy must match exactly. Archived backups and the separate native index and Duo pages are not mirrors.
2. Build the archive or signed app you intend to install. On macOS, run `python3 tools/carplay/check_bundle.py /absolute/path/Minest.app` on that exact app. It checks the embedded Widget, matching app/Widget version and build, CarPlay code, shared App Group, and signature. A green web smoke or source parity result does not verify the installed binary.
3. Install the complete signed package and follow the [CarPlay device check](../tools/carplay/README.md) and [deployment handoff](HANDOFF_44.4_DEPLOY.md#2-一次发布的标准步骤).
