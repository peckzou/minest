(function () {
  'use strict';

  // The fixed Today · Study · Journal bar is off (the user, 2026-11-30: "去掉常驻的今天，学习那些"); × on the opening and in the
  // room goes to the board again. window.__MINEST_CORE_NAV__ = true before this script brings the bar back.
  var fixed = window.__MINEST_CORE_NAV__ === true;
  var nav = document.createElement('nav'), opening = null, busy = false, panel = null;
  var terms = window.MinestDesignTerms;
  var discoverSession = false;
  var style = document.createElement('style');
  style.textContent = `
#mn-core-nav{position:fixed;inset:auto;left:50%;bottom:calc(76px + env(safe-area-inset-bottom));transform:translateX(-50%);margin:0;z-index:2147483561;display:flex;gap:var(--mn-space-1);box-sizing:border-box;padding:var(--mn-space-1);border:1px solid var(--mn-material-edge);border-radius:var(--mn-radius-panel);background:var(--mn-material-surface);color:var(--mn-ink);box-shadow:var(--mn-material-shadow);font:650 var(--mn-text-small)/var(--mn-leading) system-ui,sans-serif}
#mn-core-nav[hidden],html.mn-sys-reading #mn-core-nav,html.mn-start-reading #mn-core-nav,html.sh-reading #mn-core-nav,html.student-mode #mn-core-nav,html:has(#mn-sh:not([hidden])) #mn-core-nav:not([popover]){display:none}
html:has(#mn-core-nav[hidden]) body .mn-bdock.mn-bdock{display:none!important}
#mn-core-nav button{display:flex;align-items:center;justify-content:center;gap:6px;min-block-size:var(--mn-target);min-inline-size:5.375rem;border:0;border-radius:var(--mn-radius-control);padding:0 9px;background:none;color:inherit;font:inherit;cursor:pointer}
#mn-core-nav button:hover,html.mn-routine-on #mn-core-nav [data-core="today"]{background:var(--mn-active);color:var(--mn-on-active)}
#mn-core-nav button span span{display:block}
#mn-core-nav svg{inline-size:1.0625rem;block-size:1.0625rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:400px){html[data-mn-bd="right"] #mn-core-nav{left:max(8px,env(safe-area-inset-left));transform:none}}
@media(max-width:22rem){
  #mn-core-nav{display:grid;grid-template-columns:repeat(3,minmax(var(--mn-target),1fr));inline-size:max-content;max-inline-size:calc(100% - 16px)}
  #mn-core-nav button{min-inline-size:var(--mn-target);padding-inline:var(--mn-space-1)}
  #mn-core-nav svg{display:none}
  html:is([data-mn-bd="right"],[data-mn-bd="left"]) #mn-core-nav{grid-template-columns:repeat(2,minmax(var(--mn-target),1fr));max-inline-size:calc(100% - 68px)}
  html[data-mn-bd="left"] #mn-core-nav{left:auto;right:max(8px,env(safe-area-inset-right));transform:none}
}
.mn-routine[data-core-covered]{visibility:hidden;pointer-events:none}
.duo-desk[data-core-panel],.ins[data-core-panel]{z-index:2147483562}
html:has(.ins[data-core-panel]) .lg-toast-host{z-index:2147483563}
`;
  document.head.appendChild(style);
  nav.id = 'mn-core-nav';
  nav.setAttribute('aria-label', terms.dailyTasks.zh + ' · ' + terms.dailyTasks.en);
  nav.innerHTML = [
    ['today', '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16m-11 4 2 2 4-4"/>'],
    ['study', '<path d="M12 6v14m0-14C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/>'],
    ['journal', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>']
  ].map(function (item) {
    var term = terms[item[0]];
    return '<button type="button" data-core="' + item[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + item[1] +
      '</svg><span><span lang="zh-CN">' + term.zh + '</span> <span lang="en">' + term.en + '</span></span></button>';
  }).join('');
  if (fixed) document.body.prepend(nav);
  var today = nav.querySelector('[data-core="today"]');

  function attach(frame) {
    opening = frame;
    if (!fixed) return;
    if (nav.showPopover) {
      try {
        nav.setAttribute('popover', 'manual');
        nav.showPopover();
        return;
      } catch (e) { nav.removeAttribute('popover'); }
    }
    nav.style.zIndex = '2147483647';
    frame.after(nav);
  }
  function detach(frame) {
    if (opening !== frame) return;
    opening = null;
    if (!fixed) return;
    nav.removeAttribute('popover');
    nav.style.zIndex = '';
    if (document.body.firstChild !== nav) document.body.prepend(nav);
  }
  document.addEventListener('fullscreenchange', function () {
    if (!fixed || !opening || document.fullscreenElement || !nav.matches(':popover-open')) return;
    nav.hidePopover();
    nav.showPopover();
  });
  function focus(el) { if (el) el.focus({ preventScroll: true }); }
  function present(name, button) {
    var routine = document.querySelector('.mn-routine:not([hidden])');
    var isStudy = name === 'study';
    if (isStudy) window.MinestDuo.desk();
    else window.MinestInspire.library('all');
    panel = document.querySelector(isStudy ? '.duo-desk' : '.ins');
    if (!panel) return;
    panel.setAttribute('data-core-panel', '');
    if (routine) {
      routine.inert = true;
      routine.setAttribute('data-core-covered', '');
    }
    nav.hidden = true;
    var exit = panel.querySelector(isStudy ? '[data-dd="close"]' : '[data-x]');
    if (isStudy) panel.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      exit.click();
    });
    focus(exit);
    var watcher = new MutationObserver(function () {
      if (panel.isConnected || (discoverSession && window.MinestDiscover.isOpen())) return;
      watcher.disconnect();
      panel = null;
      discoverSession = false;
      if (routine) {
        routine.inert = false;
        routine.removeAttribute('data-core-covered');
      }
      nav.hidden = false;
      focus(button);
    });
    watcher.observe(document.body, { childList: true });
  }
  function handoffToDiscover(journal, run) {
    if (!panel || panel !== journal) return false;
    run();
    discoverSession = !!(window.MinestDiscover && window.MinestDiscover.isOpen());
    return true;
  }
  async function open(name, button) {
    if (busy || panel) return;
    busy = true;
    try {
      if (opening) opening.dispatchEvent(new Event('minest:leave-opening'));
      if (!window.MinestRoutine.isOpen()) await window.MinestRoutine.open();
      if (name === 'today') focus(today);
      else present(name, button);
    } finally {
      busy = false;
    }
  }
  nav.addEventListener('click', function (event) {
    var button = event.target.closest('[data-core]');
    if (button) open(button.dataset.core, button);
  });
  function closeOpening() {
    if (!opening) return false;
    if (fixed) open('today', today);
    else opening.dispatchEvent(new Event('minest:leave-opening'));
    return true;
  }
  window.addEventListener('click', function (event) {
    if (!opening || !event.target.closest || !event.target.closest('.mn-bdock .mn-sk-close, .mn-bdock .mn-sys-exit')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeOpening();
  }, true);

  window.MinestCoreNav = { attach: attach, detach: detach, closeOpening: closeOpening, handoffToDiscover: handoffToDiscover,
    showToday: function () { if (fixed) return open('today', today); }, fixed: fixed };
})();
