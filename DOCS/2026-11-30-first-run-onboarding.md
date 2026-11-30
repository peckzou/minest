# First-run onboarding

The current web and iOS app pages show a bilingual welcome once startup navigation is ready. If Glance is open, the welcome waits for it to close. Today, Study, and Journal use the same actions as the existing core navigation. Choosing a card, Skip, or Escape completes onboarding for that browser or WebView.

The module checks for existing Minest storage before app startup. Startup metadata and unchanged defaults do not count as history, so a new user can reload without answering and still see the welcome. Profiles with existing data in local storage or the app’s IndexedDB stores are marked complete silently. Embedded pages and explicit Spatial Home launches are left unchanged; the dedicated Duo page is not patched.

Edit `tools/onboarding/onboarding.js`, then regenerate with `python3 tools/onboarding/patch_onboarding.py`. Run the onboarding regressions with `node --test tests/onboarding/*.test.cjs` or the full release suite with `node tools/release/check.mjs`.
