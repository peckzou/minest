# P1-4 · 3D runtime measurements

See the [before/after measurements and screenshots](3d-results/README.md).

Run the same Chromium probe against the base checkout and the updated checkout, each served from its repo root:

```sh
python3 -m pip install playwright
python3 tools/perf/measure-3d.py http://127.0.0.1:3014 before --quality high
python3 tools/perf/measure-3d.py http://127.0.0.1:3015 after --quality high
```

The probe defaults to `~/.local/bin/google-chrome` with SwiftShader, an 880 × 640 viewport, DPR 1, and a 2.5-second sampling window after the first room frame settles. Install Noto CJK and Noto Color Emoji before comparing screenshots. A fresh browser context is used for each view. Use `--view` to select an individual view, or run a separate `--quality low --dpr 3` comparison to exercise tiering and the DPR cap.

Load time is navigation-to-first-ready-frame, or click-to-first-ready-frame for a badge detail or My World interior. The baseline could not cold-open three rooms; use `--room-from manhattan --view room:santorini --view room:train --view room:study` on both checkouts to compare those switches separately.

Frame times are intervals between completed on-screen Three.js renders, not GPU timings. Peak memory is the largest sampled Chromium JS heap before and during frame sampling; it excludes GPU memory, decoded images outside the heap, and browser-process RSS. Renderer counters are the final geometry, texture and draw-call counts. Software-rendered samples are useful for comparing like-for-like views, not forecasting device FPS.

Use `window.__minest3d.snapshot()` in DevTools to inspect the selected quality, DPR, renderer counts and supported lifecycle counters. In Spatial Home, the model cache reports hits, misses, completed fetches, evictions, pending requests and its byte budget. Compare the room release counters before and after switching rooms.
