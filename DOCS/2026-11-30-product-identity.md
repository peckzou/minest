# Minest product identity — 2026-11-30

The open-book mark reads as an M and works without a wordmark at favicon size. Its slate, navy, and ice-blue palette comes from the shared design baseline (PR #54): the glass material surface, focus edge, active surface, focus highlight, and ink. The palette is used on the icon, launch surfaces, and browser chrome, not on existing in-app screens.

- **iPhone / iPad app:** the AppIcon and animated splash use the same opaque art. The iOS system launch configuration uses the transparent mark and a named background shared by SwiftUI. Existing animation, audio, haptics, and dismissal behavior are unchanged.
- **Web:** the desktop, iPhone, and iPad shells link the same SVG favicon, PNG fallback, Apple touch icon, and manifest. Installed launches open `/iphone.html`, the shell served at the deployed home route and available directly on local static servers. The iOS source parity check excludes only the web identity metadata; native HTML, Duo, Watch, and version snapshots are untouched.
- **App Store review assets:** [Board](assets/app-store/01-board.png), [Today](assets/app-store/02-today.png), [Journal](assets/app-store/03-journal.png). Each is an opaque 1320 × 2868 PNG with an English editorial frame around a real mobile web capture. The app UI inside the frame is not retouched. These are review assets, not screenshots captured on an iOS device.

To refresh the web tags and manifest, run `python3 tools/identity/patch_web_identity.py`. To refresh the PNG exports after editing `assets/identity/minest.svg`, run `PLAYWRIGHT_CORE=/path/to/playwright-core node tools/identity/render_icon.cjs` with Chrome installed (or set `CHROME` to its executable).

The identity regression suite runs with `node tools/release/check.mjs`. System launch and SwiftUI appearance were previewed on Linux; native launch transitions need a device or Simulator check.
