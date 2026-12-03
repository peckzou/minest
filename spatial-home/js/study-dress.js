/* Minest · Spatial Home — the Victorian Study's own dress (2026-12-01): walnut glass, a gilt hairline, ivory serif labels,
   a soft vignette, the things coming in one after another. Only while the study is the room (#mn-sh[data-room="victorian"],
   set by app.js); every other room keeps the block style. It travels with the room's code (not home.css) so the web
   shells' startup HTML does not grow (tests/web-launch budget): the style goes into the page when the room is built. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || doc.getElementById('sh-study-dress')) return;
  var CSS = `
/* ───────── the Victorian Study's own dress (2026-12-01): walnut glass, a gilt hairline, ivory serif labels.
   Only while the study is the room (#mn-sh[data-room="victorian"], set by app.js); every other room keeps the block style. */
#mn-sh[data-room="victorian"] { --vic-wood: rgba(28, 19, 12, .84); --vic-wood2: rgba(16, 11, 7, .92); --vic-gilt: #c9a24a; --vic-gilt-a: rgba(201, 162, 74, .5); --vic-ivory: #f3e7cf;
  --vic-serif: "Iowan Old Style", "Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, "Times New Roman", serif; background: #120c08; }
/* a soft vignette and a candle-warm grade over the picture (under the labels and the panels) */
#mn-sh[data-room="victorian"]::after { content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none;
  background: radial-gradient(120% 95% at 50% 42%, rgba(0,0,0,0) 52%, rgba(24, 12, 4, .22) 78%, rgba(14, 7, 2, .5) 100%), linear-gradient(180deg, rgba(255, 196, 120, .05), rgba(60, 26, 8, .08)); }
html.mf-top #mn-sh[data-room="victorian"]::after { background: radial-gradient(130% 70% at 50% 24%, rgba(0,0,0,0) 48%, rgba(24, 12, 4, .26) 80%, rgba(14, 7, 2, .5) 100%); }
/* the canvas fades up once, instead of snapping in */
#mn-sh[data-room="victorian"] #sh-gl { animation: shVicGl .9s ease-out both; }
@keyframes shVicGl { from { opacity: 0; filter: brightness(.6); } to { opacity: 1; filter: none; } }

/* the row of things (Desk mode, phones and the Mac) */
#mn-sh[data-room="victorian"] #sh-dock { border-radius: 18px !important; padding: 6px !important; gap: 2px !important;
  background: linear-gradient(180deg, var(--vic-wood), var(--vic-wood2)) !important; border: 1px solid var(--vic-gilt-a) !important;
  box-shadow: 0 14px 34px rgba(0,0,0,.45), inset 0 1px 0 rgba(255, 228, 170, .14), inset 0 0 0 3px rgba(0,0,0,.18) !important;
  -webkit-backdrop-filter: blur(16px) saturate(1.1) !important; backdrop-filter: blur(16px) saturate(1.1) !important; }
#mn-sh[data-room="victorian"] #sh-dock button { border-radius: 12px !important; background: transparent !important; box-shadow: none !important; padding: 7px 6px 5px !important; min-width: 62px;
  transition: background-color .2s ease, box-shadow .2s ease, transform .16s cubic-bezier(.2,.7,.2,1); }
#mn-sh[data-room="victorian"] #sh-dock button b svg.px { width: 24px; height: 24px; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.55)) saturate(.82) sepia(.12); transition: transform .25s cubic-bezier(.2,.7,.2,1); }
#mn-sh[data-room="victorian"] #sh-dock button span { font: 500 11px/1.25 var(--vic-serif) !important; letter-spacing: .02em; color: var(--vic-ivory) !important; text-shadow: 0 1px 2px rgba(0,0,0,.6) !important; margin-top: 2px; }
@media (hover: hover) { #mn-sh[data-room="victorian"] #sh-dock button:hover { background: rgba(201, 162, 74, .14) !important; box-shadow: inset 0 0 0 1px rgba(201, 162, 74, .45) !important; outline: 0 !important; }
  #mn-sh[data-room="victorian"] #sh-dock button:hover b svg.px { transform: translateY(-2px); } }
#mn-sh[data-room="victorian"] #sh-dock button:focus-visible { background: rgba(201, 162, 74, .16) !important; outline: 1.5px solid var(--vic-gilt) !important; outline-offset: -2px; }
#mn-sh[data-room="victorian"] #sh-dock button:active { transform: scale(.95); }
#mn-sh[data-room="victorian"] #sh-dock button.off, #mn-sh[data-room="victorian"] #sh-dock button.stashed { opacity: .42; }
#mn-sh[data-room="victorian"] #sh-dock button.off span, #mn-sh[data-room="victorian"] #sh-dock button.stashed span { font-style: italic !important; }

/* the Duo held half-open: the lower half is a walnut drawer of things under a gilt edge, with its own small title */
html.mf-top #mn-sh[data-room="victorian"] #sh-dock, html.mf-book #mn-sh[data-room="victorian"] #sh-dock {
  background: linear-gradient(180deg, rgba(34, 23, 15, .9) 0, rgba(20, 13, 8, .95) 140px, rgba(14, 9, 6, .97) 100%) !important;
  -webkit-backdrop-filter: blur(20px) saturate(1.15) !important; backdrop-filter: blur(20px) saturate(1.15) !important;
  border: 0 !important; border-top: 1px solid var(--vic-gilt-a) !important; border-radius: 20px 20px 0 0 !important;
  box-shadow: 0 -14px 34px rgba(0,0,0,.4), inset 0 1px 0 rgba(255, 228, 170, .18), inset 0 6px 0 -5px rgba(201, 162, 74, .25) !important;
  grid-template-columns: repeat(auto-fill, minmax(74px, 1fr)); gap: 8px !important; padding: 12px 16px calc(150px + env(safe-area-inset-bottom)) !important; }
html.mf-book #mn-sh[data-room="victorian"] #sh-dock { border-top: 0 !important; border-left: 1px solid var(--vic-gilt-a) !important; border-radius: 20px 0 0 20px !important; }
html.mf-top #mn-sh[data-room="victorian"] #sh-dock::before, html.mf-book #mn-sh[data-room="victorian"] #sh-dock::before {
  content: '书房陈设 · The Study'; grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; margin: 2px 2px 2px;
  font: italic 500 12px/1.4 var(--vic-serif); letter-spacing: .14em; color: rgba(222, 190, 120, .82);
  background: linear-gradient(90deg, rgba(201,162,74,0), rgba(201,162,74,.5) 12%, rgba(201,162,74,0) 32%, rgba(201,162,74,0) 68%, rgba(201,162,74,.5) 88%, rgba(201,162,74,0)) center / 100% 1px no-repeat;
  justify-content: center; text-shadow: 0 1px 2px rgba(0,0,0,.6); }
html.mf-top #mn-sh[data-room="victorian"] #sh-dock button, html.mf-book #mn-sh[data-room="victorian"] #sh-dock button {
  aspect-ratio: 1 / .9; border-radius: 14px !important; padding: 8px 4px 6px !important;
  background: linear-gradient(180deg, rgba(255, 236, 200, .075), rgba(255, 236, 200, .02)) !important;
  box-shadow: inset 0 0 0 1px rgba(201, 162, 74, .26), inset 0 1px 0 rgba(255, 236, 200, .08), 0 2px 6px rgba(0,0,0,.25) !important; }
html.mf-top #mn-sh[data-room="victorian"] #sh-dock button b svg.px, html.mf-book #mn-sh[data-room="victorian"] #sh-dock button b svg.px { width: 28px; height: 28px; }
html.mf-top #mn-sh[data-room="victorian"] #sh-dock button span, html.mf-book #mn-sh[data-room="victorian"] #sh-dock button span { font-size: 11px !important; letter-spacing: 0; margin-top: 5px; max-width: 100%; padding: 0 2px; }
html.mf-top #mn-sh[data-room="victorian"] #sh-dock button.stashed, html.mf-book #mn-sh[data-room="victorian"] #sh-dock button.stashed { opacity: .45; }
/* the things come in one after another when the room opens */
#mn-sh[data-room="victorian"]:not([hidden]) #sh-dock button { animation: shVicIn .55s cubic-bezier(.2,.7,.2,1) backwards; animation-delay: calc(var(--vi, 0) * 28ms + 120ms); }
#mn-sh[data-room="victorian"] #sh-dock button:nth-child(2) { --vi: 1 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(3) { --vi: 2 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(4) { --vi: 3 }
#mn-sh[data-room="victorian"] #sh-dock button:nth-child(5) { --vi: 4 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(6) { --vi: 5 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(7) { --vi: 6 }
#mn-sh[data-room="victorian"] #sh-dock button:nth-child(8) { --vi: 7 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(9) { --vi: 8 } #mn-sh[data-room="victorian"] #sh-dock button:nth-child(10) { --vi: 9 }
#mn-sh[data-room="victorian"] #sh-dock button:nth-child(n+11) { --vi: 10 }
@keyframes shVicIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

/* the joystick: a brass knob in a gilt ring */
#mn-sh[data-room="victorian"] #sh-stick { border-radius: 50% !important; background: radial-gradient(circle, rgba(30, 20, 12, .35), rgba(16, 10, 6, .55)) !important;
  border: 1px solid var(--vic-gilt-a) !important; box-shadow: inset 0 0 0 5px rgba(0,0,0,.12), inset 0 0 0 6px rgba(201,162,74,.18), 0 6px 18px rgba(0,0,0,.35) !important;
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
#mn-sh[data-room="victorian"] #sh-stick i { border-radius: 50% !important; background: radial-gradient(circle at 38% 32%, #f6e2a8, #c9a24a 45%, #7a5a24 100%) !important;
  box-shadow: 0 3px 8px rgba(0,0,0,.5), inset 0 -2px 3px rgba(60, 36, 10, .5), inset 0 1px 1px rgba(255,255,255,.6) !important; }

/* the top bar, the hint, the toast */
#mn-sh[data-room="victorian"] .sh-ic, #mn-sh[data-room="victorian"] .sh-brand, #mn-sh[data-room="victorian"] .sh-seg { border-radius: 13px !important; border: 1px solid var(--vic-gilt-a) !important;
  background: linear-gradient(180deg, var(--vic-wood), var(--vic-wood2)) !important; color: var(--vic-ivory) !important; box-shadow: 0 6px 16px rgba(0,0,0,.3), inset 0 1px 0 rgba(255, 228, 170, .12) !important;
  -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important; }
#mn-sh[data-room="victorian"] .sh-ic.on { background: linear-gradient(180deg, #5a3f1c, #3a2812) !important; box-shadow: inset 0 0 0 1px var(--vic-gilt), 0 6px 16px rgba(0,0,0,.3) !important; }
#mn-sh[data-room="victorian"] .sh-brand strong { font-family: var(--vic-serif); letter-spacing: .05em; }
#mn-sh[data-room="victorian"] .sh-seg button { border-radius: 10px !important; color: rgba(243, 231, 207, .72) !important; }
#mn-sh[data-room="victorian"] .sh-seg button.on { background: linear-gradient(180deg, #c9a24a, #9a7630) !important; color: #24170c !important; box-shadow: inset 0 1px 0 rgba(255,240,200,.5), 0 2px 6px rgba(0,0,0,.3) !important; }
#mn-sh[data-room="victorian"] #sh-hint, #mn-sh[data-room="victorian"] #sh-toast { border-radius: 999px !important; border: 1px solid rgba(201,162,74,.35) !important;
  background: rgba(20, 13, 8, .78) !important; color: var(--vic-ivory) !important; font-family: var(--vic-serif) !important; letter-spacing: .03em; text-shadow: none !important;
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
/* the licence line: a quiet italic, as a plate on a frame */
#mn-sh[data-room="victorian"] #sh-credit { font: italic 400 10px/1.35 var(--vic-serif); letter-spacing: .03em; color: rgba(243, 231, 207, .52); text-shadow: 0 1px 3px rgba(0,0,0,.7); }

/* a thing's card: cream paper, a gilt rule, walnut buttons */
#mn-sh[data-room="victorian"] #sh-card { border-radius: 16px !important; background: linear-gradient(180deg, #f8f0de, #efe2c6) !important; color: #2b1d10 !important;
  border: 1px solid rgba(122, 90, 36, .55) !important; box-shadow: inset 0 0 0 4px #f8f0de, inset 0 0 0 5px rgba(201, 162, 74, .55), 0 22px 50px rgba(0,0,0,.45) !important;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif !important; padding: 18px !important; }
#mn-sh[data-room="victorian"] #sh-card h4 { font: 600 17px/1.3 var(--vic-serif); color: #3a2410; letter-spacing: .02em; }
#mn-sh[data-room="victorian"] #sh-card p { color: #5a4630; }
#mn-sh[data-room="victorian"] #sh-card button { border-radius: 11px !important; border: 1px solid rgba(122, 90, 36, .4) !important; background: rgba(255, 252, 244, .8) !important; color: #3a2410 !important;
  text-shadow: none !important; box-shadow: 0 1px 0 rgba(255,255,255,.7), 0 1px 3px rgba(60, 36, 10, .12) !important; transition: background-color .15s, transform .12s; }
#mn-sh[data-room="victorian"] #sh-card button:hover { background: #fffaf0 !important; }
#mn-sh[data-room="victorian"] #sh-card button:active { transform: scale(.98); }
#mn-sh[data-room="victorian"] #sh-card button.pri { background: linear-gradient(180deg, #5a3a1c, #3a2410) !important; color: #f8ecd0 !important; border-color: #2a1a0c !important; }
#mn-sh[data-room="victorian"] #sh-card button.ghost { background: none !important; box-shadow: none !important; border-color: transparent !important; color: #7a5a36 !important; }
#mn-sh[data-room="victorian"] #sh-card .spin { border-radius: 50% !important; border-color: #9a7630; border-right-color: transparent; }

/* the first visit, while the model comes: no plain spinner — a gilt line that draws itself and a quiet caption */
#mn-sh[data-room="victorian"] #sh-loadcover { background: #1a100a radial-gradient(120% 90% at 50% 58%, #5e3520 0%, #2e1b11 55%, #140c07 100%) center / cover no-repeat; }
#mn-sh[data-room="victorian"] #sh-loadcover.snap { background-color: #140c07; }
#mn-sh[data-room="victorian"] #sh-loadcover b { width: 132px; height: 1px; margin: 0 0 0 -66px; border: 0; border-radius: 0; animation: shVicLine 1.8s cubic-bezier(.45,.05,.3,1) infinite;
  background: linear-gradient(90deg, rgba(201,162,74,0), #e8c877 50%, rgba(201,162,74,0)) no-repeat; background-size: 60% 100%; box-shadow: 0 0 10px rgba(232, 200, 119, .25); }
#mn-sh[data-room="victorian"] #sh-loadcover.snap b { top: auto; bottom: calc(126px + env(safe-area-inset-bottom)); width: 112px; height: 1px; margin: 0 0 0 -56px; }
#mn-sh[data-room="victorian"] #sh-loadcover::after { content: '正在点亮书房 · The Study'; position: absolute; left: 0; right: 0; top: calc(50% + 14px); text-align: center;
  font: italic 400 13px/1.4 var(--vic-serif); letter-spacing: .16em; color: rgba(243, 231, 207, .72); text-shadow: 0 1px 3px rgba(0,0,0,.6); animation: shVicBreath 2.4s ease-in-out infinite; }
#mn-sh[data-room="victorian"] #sh-loadcover.snap::after { top: auto; bottom: calc(96px + env(safe-area-inset-bottom)); font-size: 12px; }
html.mf-top #mn-sh[data-room="victorian"] #sh-loadcover:not(.snap) b { top: 25%; }
html.mf-top #mn-sh[data-room="victorian"] #sh-loadcover:not(.snap)::after { top: calc(25% + 14px); }
@keyframes shVicLine { 0% { background-position: -80% 0; } 100% { background-position: 180% 0; } }
@keyframes shVicBreath { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  #mn-sh[data-room="victorian"] #sh-gl, #mn-sh[data-room="victorian"]:not([hidden]) #sh-dock button, #mn-sh[data-room="victorian"] #sh-loadcover b, #mn-sh[data-room="victorian"] #sh-loadcover::after { animation: none; }
}
`;
  var st = doc.createElement('style'); st.id = 'sh-study-dress'; st.textContent = CSS;
  (doc.head || doc.documentElement).appendChild(st);
})(window);
