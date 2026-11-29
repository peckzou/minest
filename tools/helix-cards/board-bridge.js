/* Minest Shared Live Board Bridge for Dynamic Cards Suite (board-bridge.js)
 * Connects all 7 Dynamic Card modes (Helix, Prism, Archive, Blueprint, Globes, Popbook, Rack)
 * directly to Minest's live Board state (identical to Dynamic Cards 2.0: 3D Cover Flow / Photos / Pins):
 *  - Live reactive watching of MinestAI.board(), MinestAI.boards(), listFilter, IndexedDB startup load,
 *    Firestore cloud photo assets (minest:image-assets), Duo split-screen list sync, and Card Modal edits
 *  - Unified extraction of every card's `title`, `cover` (image URL, cloudAsset, color cover, card color),
 *    `desc`/`meaning`, `columnTitle`, and checklist progress
 *  - Shared in-memory cover Image cache + CJK/Latin Canvas2D text wrapper
 *  - Interactive iOS frosted Board & List Picker popover so users can switch Boards & Lists live inside any mode!
 */
(function () {
  'use strict';
  if (window.MinestBoardBridge) return;

  var DEFAULT_COLORS = ['#2b59c3', '#1e8268', '#d64535', '#7b4ca0', '#d48422', '#2374ab', '#b83b6a'];
  var imgCache = new Map();
  var imgWaiters = new Map();
  var subscribers = new Set();
  var lastFingerprint = '';
  var activePickerEl = null;

  function plain(s) {
    if (!s) return '';
    return String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function haptic(k) {
    try { if (window.MinestNative && window.MinestNative.haptic) window.MinestNative.haptic(k || 'light'); } catch (e) {}
  }

  function getBoard() {
    try {
      if (window.MinestAI && window.MinestAI.board) {
        var b = window.MinestAI.board();
        if (b && Array.isArray(b.columns)) return b;
      }
      if (window.MinestAI && window.MinestAI.boards) {
        var list = window.MinestAI.boards();
        if (Array.isArray(list) && list.length) return list[0];
      }
    } catch (e) {}
    return null;
  }

  function getBoards() {
    try {
      var list = window.MinestAI && window.MinestAI.boards ? window.MinestAI.boards() : null;
      if (Array.isArray(list)) return list.filter(function (b) { return b && !b.archived; });
    } catch (e) {}
    var cur = getBoard();
    return cur ? [cur] : [];
  }

  function getHostListFilter() {
    try {
      return (window.MinestAI && window.MinestAI.listFilter && window.MinestAI.listFilter()) || 'all';
    } catch (e) {
      return 'all';
    }
  }

  // Extracts normalized Board Cards with full `title` & `cover` (image, cloudAsset, coverColor)!
  function collectBoardCards(scopeListId) {
    var board = getBoard();
    if (!board || !Array.isArray(board.columns)) {
      return { board: null, effectiveFilter: 'all', label: 'Board', cards: [] };
    }

    var hostFilter = getHostListFilter();
    var eff = (!scopeListId || scopeListId === '__auto__') ? (hostFilter || 'all') : scopeListId;
    if (eff !== 'all') {
      var colExists = (board.columns || []).some(function (c) { return String(c.id) === String(eff); });
      if (!colExists) eff = 'all';
    }

    var raw = [];
    if (window.MinestImageViews && window.MinestImageViews.cards) {
      raw = window.MinestImageViews.cards(board, eff, '', true);
    } else {
      (board.columns || []).forEach(function (col) {
        if (eff !== 'all' && String(col.id) !== String(eff)) return;
        (col.cards || []).forEach(function (c) {
          raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title, columnColor: col.color }));
          (c.stack || []).forEach(function (sc) {
            raw.push(Object.assign({}, sc, { columnId: col.id, columnTitle: col.title, columnColor: col.color, parentCardId: c.id }));
          });
        });
      });
    }

    // If the host's single-list filter happened to be an empty column while the board itself has cards, fall back to 'all'
    if (!raw.length && eff !== 'all' && (!scopeListId || scopeListId === '__auto__')) {
      eff = 'all';
      if (window.MinestImageViews && window.MinestImageViews.cards) {
        raw = window.MinestImageViews.cards(board, 'all', '', true);
      } else {
        (board.columns || []).forEach(function (col) {
          (col.cards || []).forEach(function (c) {
            raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title, columnColor: col.color }));
          });
        });
      }
    }

    var boardTitle = plain(board.title) || 'Board';
    var listTitle = 'All';
    if (eff !== 'all') {
      var mCol = (board.columns || []).find(function (c) { return String(c.id) === String(eff); });
      if (mCol) listTitle = plain(mCol.title) || 'List';
    }

    var cards = raw.map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : {
            thumb: (c.cover && c.cover.type === 'image' ? c.cover.value : '') || '',
            full: (c.cover && c.cover.type === 'image' ? (c.cover.fullUrl || c.cover.value) : '') || '',
            asset: (c.cover && c.cover.asset) || null
          };

      var desc = plain(c.meaning || c.desc || '');
      if (!desc && Array.isArray(c.stack) && c.stack.length) {
        desc = c.stack.map(function (s) { return plain(s.title); }).filter(Boolean).join(' · ');
      } else if (!desc && Array.isArray(c.checklistItems) && c.checklistItems.length) {
        desc = c.checklistItems.map(function (it) { return plain(it && it.text); }).filter(Boolean).join(' · ');
      }

      var rawCoverColor =
        (c.cover && c.cover.type === 'color' && c.cover.value) ||
        (c.color && /^#|rgb|hsl/i.test(c.color) ? c.color : '') ||
        (c.background && c.background !== '#fbfaf7' ? c.background : '') ||
        (c.columnColor && /^#|rgb|hsl/i.test(c.columnColor) ? c.columnColor : '') ||
        DEFAULT_COLORS[i % DEFAULT_COLORS.length];

      var doneCount = Array.isArray(c.checklistItems) ? c.checklistItems.filter(function (x) { return x && x.done; }).length : 0;
      var totalCheck = Array.isArray(c.checklistItems) ? c.checklistItems.length : 0;
      var colTitle = plain(c.columnTitle) || 'Cards';

      return {
        id: String(c.id),
        cardId: String(c.id),
        boardId: String(board.id),
        boardTitle: boardTitle,
        columnId: c.columnId,
        columnTitle: colTitle,
        title: plain(c.title) || 'Untitled',
        desc: desc,
        sub: desc || colTitle,
        thumb: im.thumb || im.full || '',
        full: im.full || im.thumb || '',
        asset: im.asset || null,
        hasImage: !!(im.thumb || im.full || im.asset),
        coverColor: rawCoverColor,
        hasExplicitCoverColor: !!(
          (c.cover && c.cover.type === 'color' && c.cover.value) ||
          (c.color && /^#/i.test(c.color)) ||
          (c.background && c.background !== '#fbfaf7')
        ),
        complete: !!c.complete,
        doneCount: doneCount,
        totalCheck: totalCheck,
        raw: c,
        isDemo: false
      };
    });

    var pillLabel = eff === 'all'
      ? (boardTitle.slice(0, 10) + ' · ' + cards.length)
      : (listTitle.slice(0, 10) + ' · ' + cards.length);

    return {
      board: board,
      boardTitle: boardTitle,
      effectiveFilter: eff,
      listTitle: listTitle,
      label: pillLabel,
      cards: cards
    };
  }

  // Shared Cover Image Loader (resolves direct URLs, data URLs, and Firestore cloudAsset!)
  function getCachedCover(card) {
    if (!card) return null;
    var key = card.thumb || (card.asset && card.asset.path) || '';
    return key && imgCache.has(key) ? imgCache.get(key) : null;
  }

  function loadCover(card, cb) {
    if (!card) return;
    var directUrl = card.thumb || card.full || '';
    var assetRef = card.asset || null;
    var cacheKey = directUrl || (assetRef && assetRef.path) || '';
    if (!cacheKey) return;

    if (imgCache.has(cacheKey)) {
      var hit = imgCache.get(cacheKey);
      if (hit && cb) cb(hit, card);
      return;
    }

    function fetchUrl(url, keyToStore) {
      if (!url) return;
      if (imgCache.has(url)) {
        var h2 = imgCache.get(url);
        imgCache.set(keyToStore, h2);
        if (cb) cb(h2, card);
        return;
      }
      if (imgWaiters.has(url)) {
        if (cb) imgWaiters.get(url).push(cb);
        return;
      }
      imgWaiters.set(url, cb ? [cb] : []);
      var im = new Image();
      if (!/^data:|^blob:/i.test(url)) im.crossOrigin = 'anonymous';
      im.onload = function () {
        imgCache.set(url, im);
        imgCache.set(keyToStore, im);
        var list = imgWaiters.get(url) || [];
        imgWaiters.delete(url);
        list.forEach(function (fn) { try { fn(im, card); } catch (e) {} });
      };
      im.onerror = function () {
        imgWaiters.delete(url);
      };
      im.src = url;
    }

    if (assetRef && window.MinestImageViews && window.MinestImageViews.cloudAsset) {
      // Load preview/direct first if present, then upgrade to cloud thumb!
      if (directUrl) fetchUrl(directUrl, cacheKey);
      window.MinestImageViews.cloudAsset(assetRef, false).then(function (blobUrl) {
        if (blobUrl) {
          card.thumb = blobUrl;
          fetchUrl(blobUrl, cacheKey);
        }
      }).catch(function () {});
    } else if (directUrl) {
      fetchUrl(directUrl, cacheKey);
    }
  }

  // CJK + English Canvas2D word wrapper so Chinese & English card titles never overflow or clip!
  function wrapText(ctx, text, maxW, maxLines) {
    var str = String(text || '').trim();
    if (!str) return [''];
    var paragraphs = str.split(/\n+/);
    var lines = [];
    paragraphs.forEach(function (para) {
      var tokens = para.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]|[^\s\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]+|\s+/g) || [para];
      var cur = '';
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        if (!cur && /^\s+$/.test(tk)) continue;
        var test = cur + tk;
        if (ctx.measureText(test).width <= maxW || !cur) {
          // If a single long token exceeds maxW, split character-by-character
          if (!cur && ctx.measureText(tk).width > maxW) {
            var sub = '';
            for (var ci = 0; ci < tk.length; ci++) {
              if (ctx.measureText(sub + tk[ci]).width > maxW && sub) {
                lines.push(sub);
                sub = tk[ci];
              } else {
                sub += tk[ci];
              }
            }
            cur = sub;
          } else {
            cur = test;
          }
        } else {
          lines.push(cur.trim());
          cur = tk.trimStart();
        }
      }
      if (cur.trim()) lines.push(cur.trim());
    });
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/[.\s…]*$/, '') + '…';
    }
    return lines.length ? lines : [''];
  }

  function drawCoverImage(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth || img.width || 1;
    var ih = img.naturalHeight || img.height || 1;
    var sc = Math.max(w / iw, h / ih);
    var dw = iw * sc, dh = ih * sc;
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
  }

  // Bidirectional selection sync + open native Minest Card Detail Modal
  function selectCard(card, sourceMode) {
    if (!card || !card.cardId) return;
    try {
      var b = getBoard();
      if (b && window.MinestImageViews && window.MinestImageViews.select) {
        window.MinestImageViews.select(b.id, card.cardId, sourceMode || 'dynamic-cards');
      }
    } catch (e) {}
  }

  function openCardModal(card, sourceMode) {
    if (!card || !(card.cardId || card.id)) return;
    var cid = card.cardId || card.id;
    selectCard({ cardId: cid }, sourceMode);
    haptic('medium');
    try {
      var b = getBoard();
      if (b && window.MinestAI) {
        if (window.MinestAI.openCardIn && card.columnId) {
          window.MinestAI.openCardIn(b.id, card.columnId, cid);
          return;
        }
        if (window.MinestAI.openCard) {
          window.MinestAI.openCard(cid);
          return;
        }
      }
    } catch (e) {}
  }

  // Interactive Frosted Board & List Picker Popover (connects all 7 modes to every Board & List!)
  function closePicker() {
    if (activePickerEl) {
      activePickerEl.remove();
      activePickerEl = null;
    }
  }

  function openPicker(anchorEl, opts) {
    opts = opts || {};
    if (activePickerEl) {
      closePicker();
      return;
    }
    haptic('selection');
    var boards = getBoards();
    var curBoard = getBoard();
    var curList = opts.scopeListId || '__auto__';
    var isDemo = !!opts.useDemo;

    var pop = document.createElement('div');
    pop.className = 'mbb-picker-backdrop';

    var menu = document.createElement('div');
    menu.className = 'mbb-picker-menu';
    if (anchorEl && anchorEl.getBoundingClientRect) {
      var r = anchorEl.getBoundingClientRect();
      menu.style.top = Math.min(window.innerHeight - 360, Math.max(52, Math.round(r.bottom + 8))) + 'px';
      menu.style.left = Math.min(window.innerWidth - 256, Math.max(12, Math.round(r.left))) + 'px';
    }

    var html = '';
    if (curBoard && Array.isArray(curBoard.columns)) {
      var totalCards = curBoard.columns.reduce(function (s, c) { return s + ((c.cards && c.cards.length) || 0); }, 0);
      html += '<div class="mbb-sec-label">当前看板列表 · ' + esc(plain(curBoard.title) || 'Board') + '</div>';
      html += '<button type="button" class="mbb-item' + (!isDemo && (curList === 'all' || curList === '__auto__') ? ' on' : '') + '" data-act="list" data-id="all">' +
        '<span>全部卡片 (All Lists)</span><em>' + totalCards + '</em></button>';
      curBoard.columns.forEach(function (col) {
        var cnt = (col.cards && col.cards.length) || 0;
        var active = !isDemo && String(curList) === String(col.id);
        html += '<button type="button" class="mbb-item' + (active ? ' on' : '') + '" data-act="list" data-id="' + esc(col.id) + '">' +
          '<span>' + esc(plain(col.title) || 'Untitled') + '</span><em>' + cnt + '</em></button>';
      });
    }

    if (boards.length > 1) {
      html += '<div class="mbb-sec-label">切换看板 (Boards)</div>';
      boards.slice(0, 14).forEach(function (b) {
        var bCnt = (b.columns || []).reduce(function (s, c) { return s + ((c.cards && c.cards.length) || 0); }, 0);
        var bOn = !isDemo && curBoard && String(curBoard.id) === String(b.id);
        html += '<button type="button" class="mbb-item' + (bOn ? ' on' : '') + '" data-act="board" data-id="' + esc(b.id) + '">' +
          '<span>📋 ' + esc(plain(b.title) || 'Board') + '</span><em>' + bCnt + '</em></button>';
      });
    }

    html += '<div class="mbb-sec-label">演示模式</div>';
    html += '<button type="button" class="mbb-item' + (isDemo ? ' on' : '') + '" data-act="demo">' +
      '<span>✦ 样式参考示例 (Demo Fixtures)</span><em>' + (isDemo ? 'ON' : 'OFF') + '</em></button>';

    menu.innerHTML = html;
    pop.appendChild(menu);
    pop.addEventListener('click', function (e) {
      if (e.target === pop) { closePicker(); return; }
      var btn = e.target.closest && e.target.closest('button[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      var id = btn.getAttribute('data-id');
      haptic('light');
      closePicker();
      if (act === 'list') {
        try { if (window.MinestAI && window.MinestAI.selectList) window.MinestAI.selectList(id === 'all' ? 'all' : id); } catch (er) {}
        if (opts.onChange) opts.onChange({ useDemo: false, scopeListId: id });
      } else if (act === 'board') {
        try { if (window.MinestAI && window.MinestAI.selectBoard) window.MinestAI.selectBoard(id, null); } catch (er) {}
        setTimeout(function () {
          if (opts.onChange) opts.onChange({ useDemo: false, scopeListId: 'all' });
        }, 90);
      } else if (act === 'demo') {
        if (opts.onChange) opts.onChange({ useDemo: !isDemo, scopeListId: curList });
      }
    });

    document.body.appendChild(pop);
    activePickerEl = pop;
  }

  // Live reactive fingerprint polling + asset listener so board load / edits reflect immediately!
  function computeFingerprint() {
    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) return 'none';
    var parts = [b.id, b.title, getHostListFilter()];
    b.columns.forEach(function (col) {
      parts.push(col.id + ':' + (col.title || ''));
      (col.cards || []).forEach(function (c) {
        var cv = c.cover ? (c.cover.type + ':' + (c.cover.value || '').slice(0, 36) + ':' + (c.cover.asset ? c.cover.asset.path : '')) : '';
        parts.push(c.id + '~' + (c.title || '') + '~' + (c.color || '') + '~' + (c.complete ? 1 : 0) + '~' + cv);
      });
    });
    return parts.join('|');
  }

  function notifySubscribers(reason) {
    subscribers.forEach(function (fn) {
      try { fn(reason); } catch (e) {}
    });
  }

  setInterval(function () {
    if (!subscribers.size) return;
    var fp = computeFingerprint();
    if (fp !== lastFingerprint) {
      lastFingerprint = fp;
      notifySubscribers('board-changed');
    }
  }, 300);

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('minest:image-assets', function () { notifySubscribers('asset-loaded'); });
    window.addEventListener('minest:cf-list', function () { notifySubscribers('list-changed'); });
  }

  function subscribe(fn) {
    lastFingerprint = computeFingerprint();
    subscribers.add(fn);
    return function () { subscribers.delete(fn); };
  }

  window.MinestBoardBridge = {
    getBoard: getBoard,
    getBoards: getBoards,
    collectCards: collectBoardCards,
    loadCover: loadCover,
    getCachedCover: getCachedCover,
    wrapText: wrapText,
    drawCoverImage: drawCoverImage,
    selectCard: selectCard,
    openCardModal: openCardModal,
    openPicker: openPicker,
    closePicker: closePicker,
    subscribe: subscribe
  };
})();
