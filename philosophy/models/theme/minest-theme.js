/* Minest · 哲学交互模型 — shared touches (see minest-theme.css). Reads the page, never changes how a model works:
   · "已点亮 x / y" on the panel: how many operation → original-text cards are lit in the current level
   · ☰ 总目录 in the panel bar (the page's own floating link is hidden: it covered the scene)
   · ▾ / ▴ folds the panel so the scene gets the room (the page's own resize handler re-measures the canvas;
     remembered per device in minest.philTheme.min)
   · a card that just lit up gets a short gold pulse
   · pages with a second panel beside the cards (#ctl, Hegel) get html.mt-split */
(function () {
  'use strict';
  var side = document.getElementById('side');
  if (!side) return;
  var KEY = 'minest.philTheme.min', H = document.documentElement;
  if (document.getElementById('ctl')) H.classList.add('mt-split');
  var ctl = document.createElement('div'); ctl.className = 'mt-ctl';
  ctl.innerHTML = (document.querySelector('body > a[href="index.html"]') ? '<a class="mt-home" href="index.html">☰ 总目录</a>' : '') +
    '<span class="mt-prog" aria-live="polite"></span><button type="button" class="mt-min" aria-label="收起原文面板" title="收起 / 展开原文面板">▾</button>';
  document.body.appendChild(ctl);
  var prog = ctl.querySelector('.mt-prog'), btn = ctl.querySelector('.mt-min');
  function count() {
    var all = side.querySelectorAll('.mr'), on = side.querySelectorAll('.mr.on').length;
    prog.innerHTML = all.length ? '已点亮 <b>' + on + '</b> / ' + all.length : '';
    prog.style.display = all.length ? '' : 'none';
  }
  function setMin(m) {
    H.classList.toggle('mt-side-min', m); btn.textContent = m ? '▴' : '▾'; btn.setAttribute('aria-label', m ? '展开原文面板' : '收起原文面板');
    try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (e) {}
    [0, 160, 340].forEach(function (t) { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, t); });   // the canvas follows the panel
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); setMin(!H.classList.contains('mt-side-min')); });
  var m0 = false; try { m0 = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (m0) setMin(true);
  // light-up pulse + live count
  var seen = new WeakSet();
  new MutationObserver(function (list) {
    list.forEach(function (r) {
      var el = r.target; if (r.type !== 'attributes' || !el.classList || !el.classList.contains('mr')) return;
      if (el.classList.contains('on') && !seen.has(el)) { seen.add(el); el.classList.remove('mt-lit'); void el.offsetWidth; el.classList.add('mt-lit'); setTimeout(function () { el.classList.remove('mt-lit'); }, 1200); }
      if (!el.classList.contains('on')) seen.delete(el);
    });
    count();
  }).observe(side, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  side.querySelectorAll('.mr.on').forEach(function (el) { seen.add(el); });
  count();
})();
