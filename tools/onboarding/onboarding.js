(function () {
  'use strict';

  var DONE = 'minest.onboarding.v1';
  var APP_KEY = /^(?:minest[._-]|focusboard_|liquid-routine\.|mn[-_])/i;
  var BOOT_KEYS = new Set([
    'minest_ai_token', 'minest.sync-device.v1', 'minest.sync-management.v1.anonymous',
    'minest.learn.device', 'minest.duo.kind', 'minest.duo.fold', 'minest_immersive_hint'
  ]);
  var BOOT_DEFAULTS = new Map([
    ['focusboard_active_id_v7_2', 'board-ec6-outline'],
    ['focusboard_theme_mode_v7', 'dark'],
    ['focusboard_view_mode_v7', 'board'],
    ['minest.cardStyle', 'default'],
    ['minest.homeStore.outbox.v1', '{}'],
    ['minest.iphone.dockPos', 'right'],
    ['minest.ipad.dockPos', 'bottom'],
    ['minest.stand.uid', 'null'],
    ['minest.web.sim', '0'],
    ['mn_dock_pill_v1', '1'],
    ['mn_sys_tools_v1', '0']
  ]);
  var query = new URLSearchParams(location.search);
  if (window.top !== window || query.get('home') === '1') return;

  function complete() {
    try { localStorage.setItem(DONE, '1'); } catch (e) {}
  }

  function hasLocalHistory() {
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (!APP_KEY.test(key) || BOOT_KEYS.has(key)) continue;
      if (BOOT_DEFAULTS.has(key) && BOOT_DEFAULTS.get(key) === localStorage.getItem(key)) continue;
      if (key === 'minest.rewards.day.v1' && /^\{"day":"\d{4}-\d{2}-\d{2}"\}$/.test(localStorage.getItem(key))) continue;
      return true;
    }
    return false;
  }

  try {
    if (localStorage.getItem(DONE)) return;
    if (hasLocalHistory()) { complete(); return; }
  } catch (e) { return; }

  function hasRecords(name, store) {
    return new Promise(function (resolve, reject) {
      var request = indexedDB.open(name), missing = false;
      request.onupgradeneeded = function () { missing = true; request.transaction.abort(); };
      request.onerror = function () { if (missing) resolve(false); else reject(request.error); };
      request.onblocked = reject;
      request.onsuccess = function () {
        var db = request.result;
        try {
          if (!db.objectStoreNames.contains(store)) { resolve(false); return; }
          var cursor = db.transaction(store, 'readonly').objectStore(store).openKeyCursor();
          cursor.onsuccess = function () {
            var row = cursor.result;
            if (row && name === 'minest.durable.v1' && BOOT_KEYS.has(row.key)) row.continue();
            else resolve(!!row);
          };
          cursor.onerror = function () { reject(cursor.error); };
        } catch (e) { reject(e); }
        finally { db.close(); }
      };
    });
  }

  // Take the snapshot in <head>, before the app can initialize its storage.
  var history = Promise.all([
    ['focusboard_idb_v1', 'kv'], ['minest.durable.v1', 'kv'],
    ['minest-visual-assets', 'images'], ['minest-ec6-readable-cards', 'snapshots'], ['minest-stand', 'kv']
  ].map(function (db) { return hasRecords(db[0], db[1]); })).catch(function () { return null; });

  var style = `
#mn-onboarding{box-sizing:border-box;width:min(100% - 32px,440px);max-width:none;max-height:calc(100% - max(32px,env(safe-area-inset-top) + env(safe-area-inset-bottom)));padding:26px;margin:auto;border:1px solid #506178;border-radius:26px;background:radial-gradient(ellipse at 16% 0%,#294243,transparent 75%),#162230;color:#fff;box-shadow:0 24px 80px #050c18a6;font:400 1rem/1.45 system-ui,sans-serif;color-scheme:dark;overscroll-behavior:contain}
#mn-onboarding::backdrop{background:#0b1422da}
#mn-onboarding *{box-sizing:border-box}
#mn-onboarding .mn-ob-brand{display:flex;align-items:center;gap:9px;color:#bcebcf;font-size:.77rem;font-weight:750;letter-spacing:.14em;text-transform:uppercase;margin:0 0 12px}
#mn-onboarding .mn-ob-brand svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.5}
#mn-onboarding h1{margin:0;font-size:clamp(1.65rem,7vw,2.15rem);font-weight:750;line-height:1.18}
#mn-onboarding h1:focus{outline:none}
#mn-onboarding .mn-ob-intro{margin:10px 0 20px;color:#e4edf0;font-size:.94rem}
#mn-onboarding [lang="en"].mn-ob-description{display:block;margin-top:3px;color:#b9ccd6;font-size:.8rem}
#mn-onboarding .mn-ob-cards{display:grid;gap:8px}
#mn-onboarding button{font:inherit;cursor:pointer;touch-action:manipulation}
#mn-onboarding button:focus-visible{outline:2px solid #c3f4dc;outline-offset:2px}
#mn-onboarding .mn-ob-card{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:10px;width:100%;min-height:64px;padding:8px 11px;border:1px solid #51677c;border-radius:14px;background:#26384b;color:#fff;text-align:start}
#mn-onboarding .mn-ob-card:hover,#mn-onboarding .mn-ob-card:active{background:#334c61}
#mn-onboarding .mn-ob-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#aee9cb;color:#173529}
#mn-onboarding .mn-ob-card:nth-child(2) .mn-ob-icon{background:#bbd8ff;color:#183256}
#mn-onboarding .mn-ob-card:nth-child(3) .mn-ob-icon{background:#f4d6ad;color:#4b3016}
#mn-onboarding .mn-ob-icon svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#mn-onboarding .mn-ob-card b{font-size:.94rem}
#mn-onboarding .mn-ob-card b [lang="en"]{margin-inline-start:4px;color:#d2e2ed;font-size:.78rem;font-weight:600}
#mn-onboarding .mn-ob-card small{display:block;color:#dde9ef;font-size:.78rem}
#mn-onboarding .mn-ob-arrow{color:#c5dce5;font-size:1.1rem}
#mn-onboarding .mn-ob-skip{display:block;min-height:var(--mn-target,44px);margin:10px auto -8px;padding:0 12px;border:0;border-radius:9px;background:none;color:#cfdee8;font-size:.84rem;text-decoration:underline;text-underline-offset:3px}
@media(max-width:360px){#mn-onboarding{padding:18px}}
`;

  function show(nav) {
    var dialog = document.createElement('dialog'), css = document.createElement('style');
    css.textContent = style;
    dialog.id = 'mn-onboarding';
    dialog.setAttribute('aria-labelledby', 'mn-ob-title');
    dialog.setAttribute('aria-describedby', 'mn-ob-intro');
    dialog.innerHTML = `
      <p class="mn-ob-brand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20M5 5l14 14M5 19 19 5"/><circle cx="12" cy="12" r="9"/></svg> Minest</p>
      <h1 id="mn-ob-title" tabindex="-1" autofocus>欢迎来到 Minest</h1>
      <p id="mn-ob-intro" class="mn-ob-intro">在一个地方安排今天、学习和记录。选一项开始。
        <span class="mn-ob-description" lang="en">Plan your day, study, and keep a journal in one place. Pick a place to start.</span>
      </p>
      <div class="mn-ob-cards"></div>
      <button class="mn-ob-skip" type="button" data-ob="skip">跳过 <span lang="en">· Skip</span></button>`;
    var terms = window.MinestDesignTerms;
    dialog.querySelector('.mn-ob-cards').innerHTML = [
      ['today', '安排任务，掌握今天', 'Plan today’s tasks', '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16m-11 4 2 2 4-4"/>'],
      ['study', '打开学习桌，复习卡片', 'Review cards at your study desk', '<path d="M12 6v14m0-14C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/>'],
      ['journal', '把想法和灵感记下来', 'Capture thoughts and ideas', '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>']
    ].map(function (item) {
      var term = terms[item[0]];
      return '<button class="mn-ob-card" type="button" data-ob="' + item[0] +
        '"><span class="mn-ob-icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + item[3] +
        '</svg></span><span><b>' + term.zh + ' <span lang="en">' + term.en +
        '</span></b><small>' + item[1] + '<span class="mn-ob-description" lang="en">' + item[2] +
        '</span></small></span><span class="mn-ob-arrow" aria-hidden="true">›</span></button>';
    }).join('');

    function finish(entry) {
      complete();
      dialog.close();
      dialog.remove();
      css.remove();
      if (entry !== 'skip') nav.querySelector('[data-core="' + entry + '"]').click();
    }
    dialog.addEventListener('click', function (event) {
      var button = event.target.closest('[data-ob]');
      if (button) finish(button.dataset.ob);
    });
    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      finish('skip');
    });
    document.head.appendChild(css);
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var rows = await history;
    if (!rows) return;
    if (rows.some(Boolean)) { complete(); return; }
    if (window.isStudentMode && window.isStudentMode()) return;
    var nav = document.getElementById('mn-core-nav');
    if (!nav) return;
    var watcher = new MutationObserver(ready);
    function ready() {
      if (!window.MinestDuo.screen()) return;
      var glance = document.querySelector('.duo-gl:not([hidden])');
      if (glance) {
        watcher.observe(glance, { attributes: true, attributeFilter: ['hidden'] });
        return;
      }
      if (document.getElementById('mn-clun-splash')) return;
      watcher.disconnect();
      if (!localStorage.getItem(DONE)) show(nav);
    }
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    watcher.observe(document.body, { childList: true });
    ready();
  }, { once: true });
})();
