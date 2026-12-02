/* Philosophers' Island · Quest — Ecosystem & Cloud Sync (window.PIQuestSync; also a Node module for tests).
   1. Direct bridge to 个人知识库 5.0 (`living-knowledge/`, gated by `MinestLKModel.planWrite` into `MinestLKStore`):
      concepts → `pg_*` pages (with [[wiki links]], level, own words, corrected misconceptions),
      links    → confirmed `rl_*` relations,
      tool/MVA → Proposed `dc_*` decisions,
      snapshot → immutable `src_*` source.
   2. Opt-in Firebase Cloud Sync (`users/{uid}/focusboard/pi_quest`, isolated from the 1 MB boards doc, < 900 KB guard,
      lossless `Q.mergeState` merge).
   3. Read-only `window.PIQuestBackpackBridge` so a Minest 3D host can inspect learned items without modifying `iphone.html`. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.PIQuestSync = api; if (root.PIQuest) api.mount(root.PIQuest); }
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var REL_TO_LK = {
    'belongs-to': 'part_of', related: 'related', supports: 'supports',
    refutes: 'contradicts', influences: 'derived_from', 'applies-to': 'applied_to',
    'leads-to': 'evolved_from'
  };

  /** Pure store writer (works identically in Node tests and browser IndexedDB) */
  function writeQuestToLK(Q, M, store) {
    var concepts = Q.items('concept'), reasonings = Q.items('reasoning'), questions = Q.items('question');
    if (!concepts.length && !reasonings.length && !questions.length) {
      return Promise.resolve({ ok: true, pages: 0, relations: 0, decisions: 0 });
    }
    var mdSnap = Q.markdown();
    var sid = 'src_piq_' + M.hash(mdSnap).slice(0, 16);
    var rep = { ok: true, pages: 0, relations: 0, decisions: 0, sourceId: sid };
    var idToPid = {};

    return store.get('source', sid).then(function (sc) {
      if (sc) return;
      return store.put('source', {
        id: sid, kind: 'markdown', title: '哲学岛探索记录（' + concepts.length + ' 个概念）',
        text: mdSnap, contentHash: M.hash(mdSnap)
      }, { baseRev: 0, reason: '同步自哲学岛知识背包' });
    }).then(function () {
      return concepts.reduce(function (chain, c) {
        return chain.then(function () {
          var pid = M.pageId(c.title);
          idToPid[c.id] = pid;
          return store.get('page', pid).then(function (cur) {
            if (cur && cur.lockedBy === 'user') return;
            var tags = ((cur && cur.tags) || []).slice();
            ['哲学岛', '知识背包'].forEach(function (tg) { if (tags.indexOf(tg) < 0) tags.push(tg); });
            var aliases = ((cur && cur.aliases) || []).slice();
            if (c.en && aliases.indexOf(c.en) < 0) aliases.push(c.en);
            var claimText = (c.mine ? '我的理解：' + c.mine + '（参考：' + (c.def || '') + '）' : (c.def || c.title)).trim();
            var claims = ((cur && cur.claims) || []).slice();
            if (claimText && !claims.some(function (x) { return x.text === claimText; })) {
              claims.push({
                id: 'cl_' + M.hash(pid + '|' + claimText), text: claimText,
                kind: 'definition', origin: 'user', confidence: Math.min(1, 0.55 + (c.level || 1) * 0.1),
                sources: [{ sourceId: sid, quote: claimText.slice(0, 180) }]
              });
            }
            var linkWiki = (c.links || []).map(function (l) {
              var tgt = Q.item(l.to);
              return tgt ? '[[' + tgt.title + ']]（' + (l.note || l.type) + '）' : '';
            }).filter(Boolean);
            var corrLines = (c.corrections || []).map(function (cx) { return '- 曾修正误解：~~' + cx.wrong + '~~ → ' + cx.right; });
            var body = [
              c.mine ? '> **我的话**：' + c.mine : '',
              c.def ? c.def : '',
              '理解程度：' + (Q.LEVELS ? Q.LEVELS[c.level || 0] : c.level) + ' · 应用 ' + (c.uses || 0) + ' 次',
              corrLines.length ? '### 误解修正\n' + corrLines.join('\n') : '',
              linkWiki.length ? '### 概念关联\n' + linkWiki.join(' · ') : ''
            ].filter(Boolean).join('\n\n');
            var sids = ((cur && cur.sourceIds) || []).slice();
            if (sids.indexOf(sid) < 0) sids.push(sid);
            var doc = Object.assign({}, cur || {}, {
              id: pid, title: cur ? cur.title : c.title, type: (cur && cur.type) || 'concept',
              tags: tags, aliases: aliases, markdown: body, sourceIds: sids, claims: claims
            });
            return store.put('page', doc, { baseRev: cur ? cur.rev : 0, reason: '同步哲学岛概念「' + c.title + '」' }).then(function (w) {
              if (w && w.ok && !w.noop) rep.pages++;
            });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      var pairs = [];
      concepts.forEach(function (c) {
        (c.links || []).forEach(function (l) {
          var fp = idToPid[c.id], tp = idToPid[l.to] || (Q.item(l.to) && M.pageId(Q.item(l.to).title));
          if (fp && tp && fp !== tp) pairs.push({ from: fp, to: tp, type: REL_TO_LK[l.type] || 'related', note: l.note || l.type });
        });
      });
      return pairs.reduce(function (chain, pr) {
        return chain.then(function () {
          var rid = M.relationId(pr.from, pr.type, pr.to);
          return store.get('relation', rid).then(function (cur) {
            if (cur) return;
            return store.put('relation', {
              id: rid, from: pr.from, to: pr.to, type: pr.type,
              origin: 'user', status: 'confirmed', confidence: 0.92, decidedAt: Date.now(),
              explanation: pr.note
            }, { baseRev: 0, reason: '同步哲学岛概念联系' }).then(function (w) {
              if (w && w.ok && !w.noop) rep.relations++;
            });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      var toolRuns = reasonings.filter(function (r) { return r.tool && r.text; }).slice(-12);
      return toolRuns.reduce(function (chain, tr) {
        return chain.then(function () {
          var did = 'dc_piq_' + M.hash(tr.title + '|' + tr.text).slice(0, 14);
          return store.get('decision', did).then(function (cur) {
            if (cur) return;
            return store.put('decision', {
              id: did, title: '哲学岛推演 · ' + tr.title, state: 'Proposed',
              requirement: '来自哲学岛思想工具箱实操记录', decision: tr.text.slice(0, 300),
              reasons: ['工具：' + tr.tool], sourceIds: [sid]
            }, { baseRev: 0, reason: '同步哲学岛思想工具推演' }).then(function (w) {
              if (w && w.ok && !w.noop) rep.decisions++;
            });
          });
        });
      }, Promise.resolve());
    }).then(function () { return rep; });
  }

  // ------------------------------------------------------------------ Browser-side loader & Firebase Cloud Sync
  function mount(P) {
    if (!root || !root.document) return;
    var Q = P.Q, el = P.el, btn = P.btn, add = P.add, say = P.say;

    // 1. Expose read-only Magical Backpack source so a 3D host can inspect learned items without modifying iphone.html
    root.PIQuestBackpackBridge = {
      version: '1.0',
      items: function () {
        var out = [];
        Q.items('concept').forEach(function (c) {
          out.push({ key: 'piq:concept:' + c.id, cat: 'knowledge', kind: 'owned', name: c.title, icon: '💡', level: c.level, note: (c.mine || c.def || '') + '（' + P.Q.LEVELS[c.level] + '）' });
        });
        Object.keys(Q.tools()).forEach(function (tid) {
          var tl = P.D.tool(tid);
          if (tl) out.push({ key: 'piq:tool:' + tid, cat: 'tools', kind: 'owned', name: tl.name, icon: '🛠', uses: Q.tools()[tid].uses, note: tl.when });
        });
        return out;
      }
    };

    // 2. Load 个人知识库 5.0 model + store on demand and sync directly into its IndexedDB
    var lkLoadP = null, lkStore = null, lkSyncStat = { syncedAt: 0, pages: 0, relations: 0, decisions: 0, err: '' };
    function loadScript(urls) {
      return urls.reduce(function (p, u) {
        return p.catch(function () {
          return new Promise(function (ok, no) {
            var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s);
          });
        });
      }, Promise.reject());
    }
    function ensureLK() {
      if (lkStore) return Promise.resolve({ M: root.MinestLKModel, store: lkStore });
      if (!lkLoadP) {
        var p1 = root.MinestLKModel ? Promise.resolve() : loadScript(['/living-knowledge/js/lk-model.js', '../living-knowledge/js/lk-model.js', 'living-knowledge/js/lk-model.js']);
        lkLoadP = p1.then(function () {
          return root.MinestLKStore ? Promise.resolve() : loadScript(['/living-knowledge/js/lk-store.js', '../living-knowledge/js/lk-store.js', 'living-knowledge/js/lk-store.js']);
        }).then(function () {
          var M = root.MinestLKModel, S = root.MinestLKStore;
          if (!M || !S) throw new Error('个人知识库脚本未找到');
          var acct = 'guest';
          try { acct = root.localStorage.getItem('minest.lk.lastUid') || 'guest'; } catch (e) {}
          lkStore = S.createStore({ local: S.idbLocal('minest.lk.v1:' + acct), userId: 'me' });
          return lkStore.ready ? lkStore.ready().then(function () { return { M: M, store: lkStore }; }) : { M: M, store: lkStore };
        }).catch(function (e) { lkLoadP = null; throw e; });
      }
      return lkLoadP;
    }

    function syncPKB(silent) {
      return ensureLK().then(function (ctx) {
        return writeQuestToLK(Q, ctx.M, ctx.store);
      }).then(function (rep) {
        lkSyncStat = { syncedAt: Date.now(), pages: rep.pages, relations: rep.relations, decisions: rep.decisions, err: '' };
        if (!silent) P.toast('已直接写入个人知识库 5.0：更新 ' + rep.pages + ' 页、' + rep.relations + ' 条关系、' + rep.decisions + ' 条推演');
        return rep;
      }).catch(function (e) {
        lkSyncStat.err = e && e.message ? e.message : String(e);
        if (!silent) P.toast('个人知识库同步提示：' + lkSyncStat.err);
        return { ok: false, error: lkSyncStat.err };
      });
    }

    function resolvePKBUrl(sub) {
      sub = sub || 'index.html';
      return fetch('/living-knowledge/index.html', { method: 'HEAD' }).then(function (r) {
        if (r.ok) return '/living-knowledge/' + sub;
        return fetch('../living-knowledge/index.html', { method: 'HEAD' }).then(function (r2) {
          return r2.ok ? '../living-knowledge/' + sub : 'living-knowledge/' + sub;
        });
      }).catch(function () { return '../living-knowledge/' + sub; });
    }

    function openPKB(tab, label) {
      syncPKB(true).then(function () {
        var sub = tab === 'graph2d' ? 'graph/index.html' : ('index.html' + (tab ? '?tab=' + encodeURIComponent(tab) : ''));
        return resolvePKBUrl(sub);
      }).then(function (url) {
        var f = P.ui.pkbFrame;
        if (!f) {
          f = el('iframe'); f.title = '个人知识库 5.0'; f.style.cssText = 'position:absolute;left:0;top:44px;width:100%;height:calc(100% - 44px);border:0;display:none';
          P.ui.frame.appendChild(f); P.ui.pkbFrame = f;
        }
        if (P.toolkitState.frame) P.toolkitState.frame.style.display = 'none';
        f.style.display = 'block'; f.src = url;
        P.ui.frameTitle.textContent = 'Minest · 个人知识库 5.0　—　' + (label || '三步大脑 · 概念工具箱 · 知识页与决策');
        P.ui.frame.classList.add('on');
        P.ui.frameDone.onclick = function () {
          f.style.display = 'none'; f.src = 'about:blank';
          if (P.toolkitState.frame) P.toolkitState.frame.style.display = '';
          P.ui.frame.classList.remove('on');
          Q.log('card.use', { card: 'pkb5', name: '个人知识库 5.0', result: label || '查看并整理知识页' });
          if (P.isOpen()) P.render();
        };
      });
    }

    // hook mirror() so every quest milestone auto-syncs into 个人知识库 5.0 too
    var origMirror = P.mirror;
    P.mirror = function () {
      origMirror();
      syncPKB(true);
    };

    // 3. Opt-in Firebase Cloud Sync (isolated doc users/{uid}/focusboard/pi_quest)
    var FB_CFG = { apiKey: 'AIzaSyBH-SonlmNnTLRYUtvnZ9EEiFQSflo1cX8', authDomain: 'minest-33761.firebaseapp.com', projectId: 'minest-33761', storageBucket: 'minest-33761.firebasestorage.app' };
    var FB_SDK = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'].map(function (f) { return 'https://www.gstatic.com/firebasejs/10.8.0/' + f; });
    var CLOUD_KEY = 'minest.pi.quest.cloud', LIMIT = 900 * 1024;
    var cld = { on: false, state: 'off', user: null, at: 0, msg: '' }, fbLoad = null, unsubSnap = null, pushTimer = 0;

    function paintCloud() {
      var pill = P.ui.cloudBtn; if (!pill) return;
      var txt = { off: '☁ 仅本机', connecting: '☁ 连接中…', signin: '☁ 登录同步', syncing: '☁ 同步中…', ok: '☁ 已云同步', error: '☁ 同步受阻' }[cld.state] || '☁ 仅本机';
      pill.textContent = txt;
      pill.title = cld.msg || (cld.user ? ('已登录 ' + (cld.user.email || cld.user.uid)) : '点击开启云同步（独立存储在 users/{uid}/focusboard/pi_quest）');
      pill.className = 'piq-btn' + (cld.state === 'ok' ? ' picked' : '');
      pill.style.margin = '0'; pill.style.fontSize = '12px'; pill.style.padding = '4px 10px';
    }
    function setCloud(state, msg) { cld.state = state; cld.msg = msg || ''; paintCloud(); }
    function loadFB() {
      if (root.firebase && root.firebase.firestore) return Promise.resolve();
      if (!fbLoad) fbLoad = FB_SDK.reduce(function (p, u) { return p.then(function () { return loadScript([u]); }); }, Promise.resolve());
      return fbLoad;
    }
    function fbApp() { if (!root.firebase.apps.length) root.firebase.initializeApp(FB_CFG); return root.firebase; }
    function docRef() { return fbApp().firestore().collection('users').doc(cld.user.uid).collection('focusboard').doc('pi_quest'); }

    function pushCloud() {
      if (!cld.on || !cld.user) return;
      var raw = Q.exportJSON();
      if (raw.length > LIMIT) return setCloud('error', '记录超过 900 KB 上限，已暂停上传');
      setCloud('syncing');
      docRef().set({ state: JSON.parse(raw), updatedAt: root.firebase.firestore.FieldValue.serverTimestamp(), writer: 'pi-quest-v2' }, { merge: true })
        .then(function () { cld.at = Date.now(); setCloud('ok', '最近同步：' + new Date(cld.at).toLocaleTimeString()); })
        .catch(function (e) { setCloud('error', e && e.code === 'permission-denied' ? '云端拒绝写入（权限不足）' : (e && e.message || String(e))); });
    }
    function startCloud() {
      cld.on = true; try { root.localStorage.setItem(CLOUD_KEY, '1'); } catch (e) {}
      setCloud('connecting');
      return loadFB().then(function () {
        fbApp().auth().onAuthStateChanged(function (u) {
          cld.user = u || null;
          if (!u) { if (unsubSnap) { unsubSnap(); unsubSnap = null; } return setCloud('signin', '请在弹出窗口登录 Google 账号以开启跨设备同步'); }
          setCloud('syncing');
          docRef().get().then(function (snap) {
            var d = snap.exists ? snap.data() : null;
            if (d && d.state) { if (Q.mergeState(d.state) && P.isOpen()) P.render(); }
            pushCloud();
            if (unsubSnap) unsubSnap();
            unsubSnap = docRef().onSnapshot(function (s2) {
              var d2 = s2.exists ? s2.data() : null;
              if (d2 && d2.state && Q.mergeState(d2.state) && P.isOpen()) P.render();
              cld.at = Date.now(); if (cld.state !== 'error') setCloud('ok');
            }, function (e) { setCloud('error', e && e.message || String(e)); });
          }).catch(function (e) { setCloud('error', e && e.message || String(e)); });
        });
      }).catch(function (e) { setCloud('error', '无法加载云同步组件：' + (e && e.message || e)); });
    }
    function stopCloud() {
      cld.on = false; try { root.localStorage.removeItem(CLOUD_KEY); } catch (e) {}
      if (unsubSnap) { unsubSnap(); unsubSnap = null; }
      setCloud('off', '仅保存在当前浏览器');
    }
    function clickCloud() {
      if (cld.state === 'off') return startCloud();
      if (cld.state === 'signin') {
        var pv = new root.firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
        return fbApp().auth().signInWithPopup(pv).catch(function (e) { setCloud('error', e && e.message || String(e)); });
      }
      if (cld.state === 'error') { return cld.user ? pushCloud() : startCloud(); }
      if (root.confirm('关闭这台设备上的云同步？（本机与云端已有记录都会保留）')) stopCloud();
    }

    Q.on(function () {
      if (!cld.on || !cld.user) return;
      clearTimeout(pushTimer); pushTimer = setTimeout(pushCloud, 1500);
    });

    function attachHeader() {
      if (!P.ui || !P.ui.root || P.ui.cloudBtn) return;
      var top = P.ui.root.querySelector('.piq-top');
      if (!top) return;
      var cb = btn('☁ 仅本机', clickCloud);
      top.insertBefore(cb, top.lastChild);
      P.ui.cloudBtn = cb;
      var want = false; try { want = root.localStorage.getItem(CLOUD_KEY) === '1'; } catch (e) {}
      if (want) startCloud(); else paintCloud();
    }

    P.syncPKB = syncPKB;
    P.openPKB = openPKB;
    P.cloudStatus = function () { return Object.assign({}, cld); };
    P.pkbStatus = function () { return Object.assign({}, lkSyncStat); };

    if (P.island()) attachHeader();
    else {
      var prev = P.onIsland;
      P.onIsland = function (v) { if (prev) prev(v); attachHeader(); };
    }
  }

  return { writeQuestToLK: writeQuestToLK, mount: mount };
});
