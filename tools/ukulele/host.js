/* Minest · 课堂尤克里里歌本 (ukulele-classroom/) — the host side; tools/ukulele/apply.py puts it in the phone pages.
   · The songbook is a page of its own (ukulele-classroom/index.html + songs.js + melodies.js), shown full screen in an
     iframe over Minest, the way the Type Workshop is. Its data (my songs, learned chords, best scores) stays in that page.
   · The way in: a 🎸 key at the end of the Dock (the board's apps), and window.MinestUkulele.open() / close().
   · The way out: the ✕ at the top left of the overlay, or Esc on a keyboard. */
(function () {
  'use strict';
  if (window.MinestUkulele) return;
  var SITE = 'https://minest-app.vercel.app/', PAGE = 'ukulele-classroom/index.html', VERSION = '1.0.0';
  var ov = null, frame = null;
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M13.2 10.8 19.5 4.5"/><path d="m18 3 3 3-1.5 1.5-3-3z"/>' +
    '<path d="M10.6 9.6c-1.5-.9-3.6-.7-4.9.6-1 1-1.2 2.3-.9 3.4-1.4.3-2.4 1.6-2.3 3.1.2 2 1.9 3.6 3.9 3.8 1.5.1 2.8-.9 3.1-2.3 1.1.3 2.4.1 3.4-.9 1.3-1.3 1.5-3.4.6-4.9"/>' +
    '<circle cx="9.2" cy="14.8" r="1.6"/><path d="m6.5 17.5 1.6-1.6"/></svg>';

  var css = document.createElement('style'); css.id = 'mn-uke-style';
  css.textContent = [
    '.mn-uke{position:fixed;inset:0;z-index:2147483565;background:#16110d}',
    '.mn-uke iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#16110d}',
    '.mn-uke-x{position:absolute;z-index:2;left:calc(10px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.35);',
    '  background:rgba(32,26,21,.78);color:#fff;font:700 20px/1 system-ui;display:grid;place-items:center;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,.3)}',
    'html.mn-uke-on #minest-mini-pet-p0{visibility:hidden!important}',
    '.mn-bdock .mn-bapp.mn-uke-key svg{width:62%;height:62%}'
  ].join('\n');
  document.head.appendChild(css);

  function src() { return /^https?:$/.test(location.protocol) ? new URL(PAGE, location.href).href : SITE + PAGE; }
  function open(opts) {
    opts = opts || {};
    if (!ov) {
      ov = document.createElement('div'); ov.className = 'mn-uke'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '课堂尤克里里歌本');
      frame = document.createElement('iframe'); frame.title = '课堂尤克里里歌本'; frame.setAttribute('allow', 'autoplay; fullscreen; clipboard-write');
      frame.src = src() + '?app=minest' + (opts.view ? '#' + encodeURIComponent(opts.view) : '');
      var x = document.createElement('button'); x.type = 'button'; x.className = 'mn-uke-x'; x.setAttribute('aria-label', '关闭 · 回到 Minest'); x.textContent = '✕';
      x.addEventListener('click', close);
      ov.appendChild(frame); ov.appendChild(x); document.body.appendChild(ov);
      ['pointerdown', 'touchstart', 'wheel', 'keydown', 'click'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    }
    ov.hidden = false; document.documentElement.classList.add('mn-uke-on');
    try { if (window.MinestChrome) MinestChrome.hide(); } catch (e) {}
    try { frame.focus(); } catch (e) {}
  }
  function close() {
    if (!ov) return; document.documentElement.classList.remove('mn-uke-on');
    try { frame.src = 'about:blank'; } catch (e) {}
    ov.remove(); ov = null; frame = null;
    try { if (window.MinestChrome) MinestChrome.show(); } catch (e) {}
  }
  function isOpen() { return !!(ov && !ov.hidden); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(); });

  /* the 🎸 key at the end of the Dock's apps; the Dock is rebuilt now and then, so it is put back when missing */
  var key = null;
  function mount() {
    var d = document.querySelector('.mn-bdock'); if (!d) return;
    if (!key) {
      key = document.createElement('button'); key.type = 'button'; key.className = 'mn-bapp mn-uke-key';
      key.setAttribute('aria-label', '尤克里里歌本 · Ukulele'); key.title = '课堂尤克里里歌本'; key.innerHTML = ICON;
      key.addEventListener('click', function (e) {
        e.stopPropagation();
        try { if (window.MinestNative && window.MinestNative.haptic) window.MinestNative.haptic('light'); } catch (err) {}
        if (isOpen()) close(); else open();
      });
    }
    var apps = d.querySelectorAll('.mn-bapp:not(.mn-uke-key)'), last = apps[apps.length - 1];
    if (last && last.nextElementSibling !== key) last.after(key);
    else if (!last && key.parentNode !== d) d.appendChild(key);
  }
  function watch() {
    mount();
    var d = document.querySelector('.mn-bdock');
    if (d && !d.__uke) { d.__uke = 1; new MutationObserver(function () { if (!key || !key.isConnected || key.parentNode !== d) mount(); }).observe(d, { childList: true }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  window.addEventListener('load', watch);
  var tries = 0, t = setInterval(function () { watch(); if (++tries > 40 || (key && key.isConnected)) clearInterval(t); }, 500);

  window.MinestUkulele = { open: open, close: close, isOpen: isOpen, version: VERSION, page: PAGE };
})();
