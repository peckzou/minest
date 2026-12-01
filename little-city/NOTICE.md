# Notice

This folder is a copy of **Little City** by Derek Yao and contributors.

- License: MIT (see `LICENSE`, unchanged: Copyright (c) 2026 Derek Yao and contributors)
- Source: https://github.com/yaoderek/littlecity.io
- Play the original: https://littlecity.io

## What minest changed

- `.env.production`: `VITE_POSTHOG_KEY` and `VITE_FORUM_URL` are empty. This copy sends no analytics to upstream's PostHog project and has no Global Village forum button or requests (the forum server at towns.littlecity.io is not ours). `src/app/analytics.ts` returns before importing `posthog-js` when the key is empty.
- `index.html`: a small visible link back to littlecity.io, as the upstream README asks of self-hosters.
- `public/preview.mp4` (7 MB link-preview video) is not copied.
- `.github/`, `spike/`, `fly.toml` and most of `docs/` are not copied.
- `tools/little-city/build-static.mjs` (in the minest repo root) builds `little-city/` into `school-city/` without npm or Vite, because minest is deployed as static files. Run `node tools/little-city/build-static.mjs` after editing anything in `little-city/src`, `scenarios` or `public`, and commit the result.

Game source under `src/`, `scenarios/` and `tests/` is otherwise upstream's, unmodified.
