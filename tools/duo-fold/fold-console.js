/* Minest · Duo fold console 2.0 (2026-11-29) — see fold-console.css. The console is drawn by several older modules and
   redrawn often, so this one only measures and marks what is there, after every redraw (classes, data-cap, data-wfp-dup
   and one CSS variable — never a title, a label or a handler: other modules find their own keys by those):
   left keys (one column or two, key height) · tool row (a word under every icon, no key twice) · scroll fades ·
   pop-outs kept inside the console and put away by a tap outside · the scene fitted once more when the console
   takes over the map's top bar. */
(function () {
  'use strict';
  var GAP = 6;
  if (typeof module === 'object' && module.exports) { module.exports = { plan: plan }; return; }   // the pure part, for tests
  if (window.MinestFoldConsole) return;
  var R = document.documentElement, queued = false;
  var CAP = { 'guide and inspiration': 'Guide', 'explore or arrange': 'Explore', 'exhibitions': 'Halls', 'tile mode': 'Tiles', 'arrange for me': 'Arrange', 'reorganize': 'Shuffle', 'back to the main view': 'Main view', 'more land': 'Land', 'live view': 'Live' };
  function wf() { return document.querySelector('aside.wf'); }
  function shown(e) { return !!(e && (e.offsetWidth || e.offsetHeight) && !e.hidden); }
  function words(s) { return String(s || '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function labelOf(b) { return words(b.getAttribute('aria-label') || b.title || b.textContent).split(/ (?=—)| - /)[0]; }
  /* pure: how the left keys stand. n keys in a box h tall → { cols, key } (key height in px); two columns when one would overflow */
  function plan(n, h) {
    var one = Math.floor((h - (n - 1) * GAP) / Math.max(1, n));
    if (one >= 44) return { cols: 1, key: Math.min(56, one) };
    var rows = Math.ceil(n / 2), two = Math.floor((h - (rows - 1) * GAP) / rows);
    return { cols: 2, key: Math.max(44, Math.min(56, two)) };
  }
  function caption(b) {
    var raw = (b.getAttribute('aria-label') || b.title || '').trim(), k = words(raw).split(' — ')[0];
    if (CAP[k]) return CAP[k];
    var t = raw.replace(/^[^\p{L}\p{N}]+/u, '').split(/\s+[—:·(]\s*|:\s/)[0].trim();
    if (!t) { var sp = b.querySelector('span'); t = sp ? sp.textContent.trim() : ''; }
    if (t.length > 9) t = t.split(' ')[0];
    return t.slice(0, 10);
  }
  function fade(el, axis) {
    if (!el) return;
    if (axis === 'y') { el.classList.toggle('wfp-more-t', el.scrollTop > 4); el.classList.toggle('wfp-more-b', el.scrollTop + el.clientHeight < el.scrollHeight - 4); }
    else { el.classList.toggle('wfp-more-l', el.scrollLeft > 4); el.classList.toggle('wfp-more-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 4); }
    if (!el.__wfpScroll) { el.__wfpScroll = 1; el.addEventListener('scroll', function () { fade(el, axis); }, { passive: true }); }
  }
  function tidy() {
    queued = false;
    var c = wf(); if (!c || !shown(c)) return;
    // the left keys
    var acts = c.querySelector('.wf-acts'), keys = acts ? [].filter.call(acts.children, function (b) { return b.tagName === 'BUTTON' && shown(b); }) : [];
    if (acts && keys.length) {
      var p = plan(keys.length, acts.clientHeight || 0), two = p.cols === 2 && c.clientWidth >= 560;   // a narrow side panel keeps one column and scrolls
      if (c.classList.contains('wfp-two') !== two) c.classList.toggle('wfp-two', two);
      if (acts.style.getPropertyValue('--wfp-key') !== p.key + 'px') acts.style.setProperty('--wfp-key', p.key + 'px');
    }
    // the tool row: a word under every icon; a key the left column already has is not shown twice
    var row = c.querySelector('.wf81-tools');
    if (row && shown(row)) {
      var have = {}; keys.forEach(function (b) { var sp = b.querySelector('span'); have[words(sp ? sp.textContent : b.textContent).replace(/ ?▾/, '')] = 1; });
      [].forEach.call(c.querySelectorAll('.wf-modes > button > span'), function (sp) { have[words(sp.textContent)] = 1; });   // the row of modes (tools/city-mode)
      [].forEach.call(row.children, function (b) {
        if (b.tagName !== 'BUTTON') return;
        var k = labelOf(b), dup = !!have[k] && !b.classList.contains('wf81-exit');
        if (b.hasAttribute('data-wfp-dup') !== dup) { if (dup) b.setAttribute('data-wfp-dup', ''); else b.removeAttribute('data-wfp-dup'); }
        var long = b.textContent.trim().length > 6 && !b.classList.contains('wf81-exit');   // a chip with words of its own (the weather)
        if (b.classList.contains('wfp-wide') !== long) b.classList.toggle('wfp-wide', long);
        var cap = long || b.classList.contains('wf81-exit') ? '' : caption(b);
        if ((b.getAttribute('data-cap') || '') !== cap) { if (cap) b.setAttribute('data-cap', cap); else b.removeAttribute('data-cap'); }
      });
      var nKeys = row.querySelectorAll('button:not([data-wfp-dup])').length;   // tighter only when it would not fit; looser again only when the keys change (no flip-flopping between redraws)
      if (row.__wfpN !== nKeys) { row.__wfpN = nKeys; if (row.classList.contains('wfp-tight')) row.classList.remove('wfp-tight'); }
      if (!row.classList.contains('wfp-tight') && row.scrollWidth > row.clientWidth + 1) row.classList.add('wfp-tight');
      fade(row, 'x');
    }
    refit();
    fade(acts, 'y'); fade(c.querySelector('.wf-menu'), 'y'); fade(c.querySelector('.wf-center'), 'y'); fade(c.querySelector('.wf-crumbs'), 'x');
    // a pop-out: inside the console, whole
    var pop = c.querySelector('.wf-pop'), main = c.querySelector('.wf-main');
    if (pop && main) {
      var room = Math.min(main.clientHeight, window.innerHeight - main.getBoundingClientRect().top) - 4, top = pop.offsetTop;
      if (pop.offsetHeight > room) pop.style.maxHeight = Math.max(120, room) + 'px';
      if (top + pop.offsetHeight > room) pop.style.top = Math.max(0, room - pop.offsetHeight) + 'px';
      fade(pop, 'y');
    }
  }
  /* a pop-out is put away by a tap anywhere outside it (the scene included), not only by its own key */
  document.addEventListener('pointerdown', function (e) {
    var c = wf(), pop = c && c.querySelector('.wf-pop'); if (!pop || !e.target.closest || e.target.closest('.wf-pop, [data-wfpop]')) return;
    setTimeout(function () { var c2 = wf(), still = c2 && c2.querySelector('.wf-pop'), key = c2 && c2.querySelector('[data-wfpop][aria-expanded="true"]'); if (still && key) key.click(); }, 120);   // only if the tap did not already close it
  }, true);
  /* the console takes over the map's top bar (html.wf81) a moment after the scene was first fitted: fit once more,
     unless a finger has already moved the scene. The map's own "See it all" does the fitting. */
  var bar = null, touched = false;
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.mn-dsp-scene')) touched = true; }, true);
  function refit() {
    var on = R.classList.contains('wf81'); if (on === bar) return; var first = bar === null; bar = on;
    if (!wf()) { bar = null; touched = false; return; }
    if (touched && !first) return;
    setTimeout(function () { var b = document.querySelector('.mn-dsp [data-cam="fit"]'); if (b && wf() && !touched && !R.classList.contains('wf-walk')) { try { b.click(); } catch (e) {} } }, 200);
  }
  /* a key of the console changed the island (tiles, undo, arrange …) and the camera stayed where the old one was:
     when nothing of the island is left in the scene half, show it all again */
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('aside.wf')) return;
    setTimeout(function () {
      var c = wf(), g = document.querySelector('.mn-dsp svg g.cam'), sc = document.querySelector('.mn-dsp'); if (!c || !g || !sc || R.classList.contains('wf-walk')) return;
      var a = g.getBoundingClientRect(), s = sc.getBoundingClientRect(); if (!a.width || !s.width) return;
      var seen = Math.max(0, Math.min(a.right, s.right) - Math.max(a.left, s.left)) * Math.max(0, Math.min(a.bottom, s.bottom) - Math.max(a.top, s.top));
      if (seen < 0.08 * Math.min(a.width * a.height, s.width * s.height)) { var b = document.querySelector('.mn-dsp [data-cam="fit"]'); if (b) try { b.click(); } catch (x) {} }
    }, 900);
  }, true);
  function soon() { if (!queued) { queued = true; requestAnimationFrame(tidy); } }
  if (window.MutationObserver) new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t === R || t === document.body || (t.closest && t.closest('aside.wf'))) return soon(); }
  }).observe(R, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  window.addEventListener('resize', soon);
  soon();
  window.MinestFoldConsole = { version: '2.0', plan: plan, tidy: tidy };
})();
