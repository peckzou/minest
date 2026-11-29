/* Minest Effect #3: Mini Archive Frosted Booklet & Die-Cut Stamp Cards (archive-cards.js)
 * Complete 1:1 replication of the tactile Japanese Mini Archive ("集めたもの / Mini Archive") video:
 *  - Real translucent frosted polypropylene front cover (backdrop-filter: blur(19px)) with embossed
 *    heat-welded pocket lines, 3D spine hinge perspective, and cast crease shadow.
 *  - Two die-cut scalloped postage-stamp cards tucked inside (peeking by ~4px when closed, tilting out
 *    partially on hover-peek, and sliding + straightening into a full open spread on click/tap!).
 *  - Centered tactile color swatch dots below (Amber Gold, Berry Pink, Obsidian Black) with active ring.
 *  - Seamlessly binds to live Minest Board/List cards (swipe / ‹ › to browse pairs, click emerged stamp
 *    to open native Card Detail Modal) + exact Japanese Bird Stamp showcase mode ("静かな時間 63円" & "自由な鳥 84円").
 */
(function () {
  'use strict';
  if (window.MinestArchiveCards) return;

  var THEMES = [
    {
      id: 'gold',
      label: 'Amber Gold',
      dot: '#dcb838',
      coverBg: 'linear-gradient(150deg, rgba(238, 198, 76, 0.72) 0%, rgba(222, 176, 52, 0.80) 100%)',
      backBg: 'linear-gradient(155deg, #f2cc59 0%, #dfb038 100%)',
      ink: '#2d2410',
      subInk: 'rgba(45, 36, 16, 0.66)',
      seamHi: 'rgba(255, 248, 215, 0.48)',
      seamLo: 'rgba(130, 95, 12, 0.16)',
      border: 'rgba(255, 242, 195, 0.58)'
    },
    {
      id: 'pink',
      label: 'Berry Pink',
      dot: '#d9268a',
      coverBg: 'linear-gradient(150deg, rgba(244, 62, 164, 0.72) 0%, rgba(216, 32, 138, 0.80) 100%)',
      backBg: 'linear-gradient(155deg, #f553ad 0%, #db268c 100%)',
      ink: '#ffffff',
      subInk: 'rgba(255, 255, 255, 0.78)',
      seamHi: 'rgba(255, 255, 255, 0.36)',
      seamLo: 'rgba(110, 8, 62, 0.18)',
      border: 'rgba(255, 195, 230, 0.52)'
    },
    {
      id: 'black',
      label: 'Smoked Black',
      dot: '#1f2023',
      coverBg: 'linear-gradient(150deg, rgba(46, 48, 54, 0.76) 0%, rgba(20, 21, 25, 0.85) 100%)',
      backBg: 'linear-gradient(155deg, #2b2d33 0%, #18191d 100%)',
      ink: '#f5f5f7',
      subInk: 'rgba(245, 245, 247, 0.66)',
      seamHi: 'rgba(255, 255, 255, 0.20)',
      seamLo: 'rgba(0, 0, 0, 0.38)',
      border: 'rgba(255, 255, 255, 0.22)'
    }
  ];

  // Authentic SVG illustrations replicating the two Japanese bird stamps in the reference video!
  var DEMO_STAMP_INNER_SVG =
    '<svg viewBox="0 0 190 246" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="190" height="246" fill="#f5f3ea"/>' +
    '<rect x="8" y="8" width="174" height="230" fill="none" stroke="#e4e0d2" stroke-width="1"/>' +
    // Delicate ink-wash twig & winter berries
    '<path d="M22 222 C44 190, 74 166, 138 148" fill="none" stroke="#6d6a61" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M58 179 C50 196, 44 210, 42 224" fill="none" stroke="#6d6a61" stroke-width="1.1"/>' +
    '<path d="M84 166 C80 182, 74 196, 66 208" fill="none" stroke="#6d6a61" stroke-width="1.1"/>' +
    '<ellipse cx="52" cy="196" rx="3" ry="7" transform="rotate(28 52 196)" fill="none" stroke="#78756c" stroke-width="1"/>' +
    '<ellipse cx="75" cy="184" rx="3" ry="7.5" transform="rotate(22 75 184)" fill="none" stroke="#78756c" stroke-width="1"/>' +
    '<circle cx="38" cy="204" r="3.2" fill="#d4725c"/>' +
    '<circle cx="114" cy="156" r="2.8" fill="#d4725c"/>' +
    // Minimalist perched sparrow
    '<g transform="translate(56, 114)">' +
    '<path d="M12 42 L-6 58 L0 60 L18 45 Z" fill="#8b867c"/>' +
    '<ellipse cx="32" cy="30" rx="22" ry="16" transform="rotate(-18 32 30)" fill="#dedad0" stroke="#5b574f" stroke-width="1.3"/>' +
    '<path d="M16 32 C26 22, 40 22, 46 30 C36 37, 24 38, 16 32 Z" fill="#aba498" stroke="#5b574f" stroke-width="1.1"/>' +
    '<circle cx="46" cy="15" r="11.5" fill="#e5e1d8" stroke="#5b574f" stroke-width="1.3"/>' +
    '<path d="M38 7 C44 2, 53 4, 56 11 C50 10, 43 10, 38 7 Z" fill="#6b655c"/>' +
    '<circle cx="49" cy="14" r="2" fill="#2c2a27"/>' +
    '<polygon points="57,14 63,16 57,18" fill="#5b574f"/>' +
    '<line x1="32" y1="44" x2="30" y2="54" stroke="#5b574f" stroke-width="1.2"/>' +
    '<line x1="40" y1="43" x2="41" y2="51" stroke="#5b574f" stroke-width="1.2"/>' +
    '</g>' +
    // Vertical Japanese serif typography: 静かな時間
    '<g fill="#45484f" font-family="\'Hiragino Mincho ProN\', \'Yu Mincho\', Georgia, serif" font-size="16" text-anchor="middle">' +
    '<text x="158" y="38">静</text>' +
    '<text x="158" y="59">か</text>' +
    '<text x="158" y="80">な</text>' +
    '<text x="158" y="102">時</text>' +
    '<text x="158" y="124">間</text>' +
    '</g>' +
    '<g fill="#7a7d84" font-family="sans-serif" font-size="8" text-anchor="middle">' +
    '<text x="158" y="142">日</text><text x="158" y="153">本</text>' +
    '</g>' +
    '<text x="168" y="216" text-anchor="end" fill="#3a3d42" font-family="Georgia, serif" font-size="21" font-weight="600">63<tspan font-size="12">円</tspan></text>' +
    '<text x="168" y="230" text-anchor="end" fill="#6c6f75" font-family="Georgia, serif" font-size="10.5" letter-spacing="0.8">NIPPON</text>' +
    '</svg>';

  var DEMO_STAMP_OUTER_SVG =
    '<svg viewBox="0 0 190 246" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="190" height="246" fill="#f7f2e4"/>' +
    // Teal sky block
    '<rect x="12" y="12" width="166" height="196" rx="2" fill="#2c8c99"/>' +
    // Red sun & stylized clouds
    '<circle cx="136" cy="78" r="14" fill="#df4f33"/>' +
    '<path d="M112 86 Q120 79 128 84 Q136 78 145 85 Z" fill="#f7f2e4"/>' +
    '<path d="M142 68 Q152 60 164 66 L178 66 L178 75 L142 75 Z" fill="#f7f2e4"/>' +
    // Seigaiha stylized wave arcs
    '<g fill="#237380" stroke="#f7f2e4" stroke-width="2.2">' +
    '<circle cx="42" cy="148" r="34"/><circle cx="42" cy="148" r="25"/><circle cx="42" cy="148" r="16"/>' +
    '<circle cx="144" cy="144" r="38"/><circle cx="144" cy="144" r="29"/><circle cx="144" cy="144" r="20"/>' +
    '<circle cx="94" cy="168" r="42"/><circle cx="94" cy="168" r="32"/><circle cx="94" cy="168" r="22"/>' +
    '<circle cx="36" cy="194" r="34"/><circle cx="36" cy="194" r="24"/>' +
    '<circle cx="152" cy="194" r="34"/><circle cx="152" cy="194" r="24"/>' +
    '</g>' +
    // Header typography: 自由な鳥 (white outlined dark kanji)
    '<text x="95" y="48" text-anchor="middle" font-family="\'Hiragino Kaku Gothic ProN\', \'Yu Gothic\', sans-serif" font-size="33" font-weight="900" fill="#1d2228" stroke="#f7f2e4" stroke-width="4.5" paint-order="stroke">自由な鳥</text>' +
    '<text x="20" y="68" font-family="sans-serif" font-size="11" font-weight="800" fill="#1d2228">日本の四季</text>' +
    // Leafy branch
    '<path d="M14 166 Q88 158 176 172" fill="none" stroke="#f7f2e4" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M14 166 Q88 158 176 172" fill="none" stroke="#2c3329" stroke-width="2.8" stroke-linecap="round"/>' +
    '<ellipse cx="44" cy="156" rx="12" ry="5.5" transform="rotate(24 44 156)" fill="#589b66" stroke="#1d2228" stroke-width="2"/>' +
    '<ellipse cx="52" cy="176" rx="11" ry="5.5" transform="rotate(-28 52 176)" fill="#589b66" stroke="#1d2228" stroke-width="2"/>' +
    '<ellipse cx="82" cy="180" rx="10" ry="5" transform="rotate(32 82 180)" fill="#589b66" stroke="#1d2228" stroke-width="2"/>' +
    // Chubby adorable blue-and-cream bird
    '<g transform="translate(52, 74)">' +
    '<path d="M74 60 L102 38 L106 46 L82 68 Z" fill="#2c8c99" stroke="#1d2228" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<ellipse cx="46" cy="54" rx="34" ry="32" fill="#f7f2e4" stroke="#1d2228" stroke-width="2.8"/>' +
    '<path d="M16 40 C16 14, 72 12, 76 46 C62 34, 46 32, 34 44 Z" fill="#2c8c99" stroke="#1d2228" stroke-width="2.4"/>' +
    '<circle cx="28" cy="34" r="3.6" fill="#1d2228"/><circle cx="27" cy="32.8" r="1.2" fill="#ffffff"/>' +
    '<circle cx="52" cy="34" r="3.6" fill="#1d2228"/><circle cx="51" cy="32.8" r="1.2" fill="#ffffff"/>' +
    '<polygon points="36,36 44,39 38,44" fill="#df5b38" stroke="#1d2228" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<circle cx="35" cy="46" r="4.2" fill="#df4f33" stroke="#1d2228" stroke-width="1.8"/>' +
    // Wing
    '<path d="M54 44 C78 44, 88 64, 68 74 C52 74, 48 56, 54 44 Z" fill="#3a9ca8" stroke="#1d2228" stroke-width="2.5"/>' +
    '<path d="M58 55 Q70 56 76 64 M56 63 Q67 64 72 70" fill="none" stroke="#1d2228" stroke-width="2"/>' +
    // Feet
    '<path d="M36 85 L34 94 M48 86 L50 94" stroke="#df5b38" stroke-width="2.8" stroke-linecap="round"/>' +
    '</g>' +
    // Footer: NIPPON + 84円 + 日本郵便
    '<rect x="12" y="206" width="166" height="28" fill="#f7f2e4"/>' +
    '<text x="16" y="226" font-family="sans-serif" font-size="13.5" font-weight="900" fill="#1d2228" letter-spacing="0.4">NIPPON</text>' +
    '<text x="174" y="203" text-anchor="end" font-family="sans-serif" font-size="27" font-weight="900" fill="#df4f33" stroke="#1d2228" stroke-width="3.8" paint-order="stroke">84<tspan font-size="18">円</tspan></text>' +
    '<text x="174" y="226" text-anchor="end" font-family="sans-serif" font-size="14" font-weight="900" fill="#1d2228">日本郵便</text>' +
    '</svg>';

  var overlay = null;
  var hudEl = null;
  var listBtnEl = null;
  var navInfoEl = null;
  var bookWrapEl = null;
  var frontCoverEl = null;
  var backCoverEl = null;
  var coverTitleEl = null;
  var coverSubEl = null;
  var innerStampEl = null;
  var outerStampEl = null;
  var swatchesEl = null;
  var hintEl = null;
  var idleTimer = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;

  var A = {
    themeIdx: 0,
    isOpen: false,
    isPeeking: false,
    useDemo: false,
    scopeListId: '__auto__',
    cards: [],
    pairIdx: 0
  };

  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function haptic(k) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

  function getBoard() {
    try { return window.MinestAI && window.MinestAI.board ? window.MinestAI.board() : null; } catch (e) { return null; }
  }

  var unsubBridge = null;

  function collectCards() {
    if (A.useDemo) return [];
    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(A.scopeListId);
      return res.cards.map(function (c, i) {
        return {
          id: c.id,
          cardId: c.cardId,
          columnId: c.columnId,
          columnTitle: c.columnTitle,
          boardTitle: c.boardTitle,
          title: c.title,
          desc: c.desc || c.columnTitle,
          thumb: c.thumb,
          asset: c.asset,
          coverColor: c.coverColor,
          num: (i + 1) * 10 + 12,
          idx: i + 1,
          complete: c.complete
        };
      });
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) return [];

    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = A.scopeListId === '__auto__' ? (hf || 'all') : A.scopeListId;

    var raw = [];
    if (window.MinestImageViews && window.MinestImageViews.cards) {
      raw = window.MinestImageViews.cards(b, eff, '', true);
    } else {
      b.columns.forEach(function (col) {
        if (eff !== 'all' && String(col.id) !== String(eff)) return;
        (col.cards || []).forEach(function (c) {
          raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title, columnColor: col.color }));
        });
      });
    }
    return raw.map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      return {
        id: String(c.id),
        columnId: c.columnId,
        columnTitle: plain(c.columnTitle) || 'Archive',
        title: plain(c.title) || 'Untitled',
        desc: plain(c.meaning || c.desc || '') || plain(c.columnTitle) || 'Minest Archive',
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        num: (i + 1) * 10 + 12,
        idx: i + 1,
        complete: !!c.complete
      };
    });
  }

  // Build perforated stamp HTML for real Minest cards (preserving authentic stamp graphic aesthetic!)
  var STAMP_COLORS = ['#2c8c99', '#3a5ba0', '#c8553d', '#4d7c5b', '#7b5299', '#b57c2e'];
  function renderMinestStampHTML(card, variantIdx) {
    var accent = card.coverColor || STAMP_COLORS[variantIdx % STAMP_COLORS.length];

    return (
      '<div class="mac-stamp-paper mac-stamp-vivid" style="--st-accent:' + esc(accent) + '">' +
        '<div class="mac-st-art">' +
          (card.thumb
            ? '<img src="' + esc(card.thumb) + '" alt="" draggable="false"/>'
            : '<div class="mac-st-gen" style="background:' + esc(accent) + '">' +
                '<span class="mac-st-sun"></span>' +
                '<span class="mac-st-wave w1"></span><span class="mac-st-wave w2"></span>' +
                '<strong>' + esc(card.title.slice(0, 16)) + '</strong>' +
              '</div>') +
          '<span class="mac-st-chip">' + esc(card.columnTitle.slice(0, 12)) + '</span>' +
        '</div>' +
        '<div class="mac-st-foot">' +
          '<div class="mac-st-fmeta">' +
            '<b>' + esc(card.title) + '</b>' +
            '<small>' + esc(card.desc) + '</small>' +
          '</div>' +
          '<span class="mac-st-price">' + (card.complete ? '✓' : ('#' + String(card.idx).padStart(2, '0'))) + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function applyTheme() {
    if (!bookWrapEl) return;
    var th = THEMES[A.themeIdx] || THEMES[0];
    bookWrapEl.style.setProperty('--mac-cover-bg', th.coverBg);
    bookWrapEl.style.setProperty('--mac-back-bg', th.backBg);
    bookWrapEl.style.setProperty('--mac-ink', th.ink);
    bookWrapEl.style.setProperty('--mac-sub-ink', th.subInk);
    bookWrapEl.style.setProperty('--mac-seam-hi', th.seamHi);
    bookWrapEl.style.setProperty('--mac-seam-lo', th.seamLo);
    bookWrapEl.style.setProperty('--mac-border', th.border);

    if (swatchesEl) {
      Array.from(swatchesEl.children).forEach(function (btn, idx) {
        btn.classList.toggle('active', idx === A.themeIdx);
        btn.setAttribute('aria-checked', String(idx === A.themeIdx));
      });
    }
  }

  function applyPose() {
    if (!bookWrapEl) return;
    bookWrapEl.classList.toggle('is-open', A.isOpen);
    bookWrapEl.classList.toggle('is-peeking', !A.isOpen && A.isPeeking);
    bookWrapEl.setAttribute('aria-expanded', String(A.isOpen));
  }

  function renderPair() {
    if (!innerStampEl || !outerStampEl) return;
    var isDemo = A.useDemo || A.cards.length === 0;

    if (isDemo) {
      coverTitleEl.textContent = '集めたもの';
      coverSubEl.textContent = 'Mini Archive';
      innerStampEl.innerHTML = DEMO_STAMP_INNER_SVG;
      outerStampEl.innerHTML = DEMO_STAMP_OUTER_SVG;
      innerStampEl.dataset.cardId = '';
      outerStampEl.dataset.cardId = '';
      if (listBtnEl) listBtnEl.textContent = 'Demo · 集めたもの';
      if (navInfoEl) navInfoEl.style.display = 'none';
      return;
    }

    var totalPairs = Math.max(1, Math.ceil(A.cards.length / 2));
    A.pairIdx = ((A.pairIdx % totalPairs) + totalPairs) % totalPairs;
    var c1 = A.cards[A.pairIdx * 2];
    var c2 = A.cards[A.pairIdx * 2 + 1] || A.cards[0];

    var b = getBoard();
    var titleText = '集めたもの';
    var subText = 'Mini Archive · ' + A.cards.length;
    if (b) {
      if (A.scopeListId !== 'all' && A.scopeListId !== '__auto__') {
        var col = (b.columns || []).find(function (c) { return String(c.id) === String(A.scopeListId); });
        if (col) titleText = plain(col.title) || titleText;
      } else {
        titleText = plain(b.title) || titleText;
      }
      subText = 'Mini Archive · ' + (A.pairIdx + 1) + '/' + totalPairs;
    }
    coverTitleEl.textContent = titleText;
    coverSubEl.textContent = subText;

    innerStampEl.innerHTML = renderMinestStampHTML(c1, A.pairIdx * 2);
    outerStampEl.innerHTML = renderMinestStampHTML(c2, A.pairIdx * 2 + 1);
    innerStampEl.dataset.cardId = c1.id;
    innerStampEl.dataset.colId = c1.columnId || '';
    outerStampEl.dataset.cardId = c2.id;
    outerStampEl.dataset.colId = c2.columnId || '';

    // Stream cloud thumbnails if needed
    [
      { c: c1, el: innerStampEl, v: A.pairIdx * 2 },
      { c: c2, el: outerStampEl, v: A.pairIdx * 2 + 1 }
    ].forEach(function (item) {
      if (item.c && item.c.asset && !item.c.thumb && window.MinestImageViews && window.MinestImageViews.cloudAsset) {
        window.MinestImageViews.cloudAsset(item.c.asset, false).then(function (u) {
          if (!u || !overlay) return;
          item.c.thumb = u;
          item.el.innerHTML = renderMinestStampHTML(item.c, item.v);
        }).catch(function () {});
      }
    });

    if (listBtnEl) listBtnEl.textContent = (titleText.length > 12 ? titleText.slice(0, 12) + '…' : titleText) + ' · ' + A.cards.length;
    if (navInfoEl) {
      navInfoEl.style.display = totalPairs > 1 ? 'inline-flex' : 'none';
      var span = navInfoEl.querySelector('span');
      if (span) span.textContent = (A.pairIdx + 1) + ' / ' + totalPairs;
    }
  }

  function stepPair(dir) {
    if (A.useDemo || A.cards.length <= 2) {
      // Switch out of demo into real board cards if user presses next/prev!
      if (A.useDemo && getBoard()) {
        A.useDemo = false;
        A.cards = collectCards();
        renderPair();
      }
      return;
    }
    haptic('selection');
    A.pairIdx += dir;
    renderPair();
  }

  function openCardDetails(stampEl) {
    var cid = stampEl && stampEl.dataset.cardId;
    var colId = stampEl && stampEl.dataset.colId;
    if (!cid) {
      showHint('Demo Bird Stamp — tap pill top-left to browse your Board cards');
      return;
    }
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}
    var b = getBoard();
    if (b && window.MinestAI) {
      haptic('medium');
      if (window.MinestAI.openCardIn && colId) window.MinestAI.openCardIn(b.id, colId, cid);
      else if (window.MinestAI.openCard) window.MinestAI.openCard(cid);
    }
  }

  function cycleList() {
    if (window.MinestBoardBridge && listBtnEl) {
      window.MinestBoardBridge.openPicker(listBtnEl, {
        useDemo: A.useDemo,
        scopeListId: A.scopeListId,
        onChange: function (st) {
          A.useDemo = st.useDemo;
          A.scopeListId = st.scopeListId;
          A.pairIdx = 0;
          A.cards = collectCards();
          renderPair();
        }
      });
      return;
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns) || !b.columns.length) {
      A.useDemo = !A.useDemo;
    } else {
      var opts = ['__demo__', 'all'].concat(b.columns.filter(function (c) { return c.cards && c.cards.length; }).map(function (c) { return String(c.id); }));
      var cur = A.useDemo ? '__demo__' : (A.scopeListId === '__auto__' ? 'all' : String(A.scopeListId));
      var nxt = opts[(opts.indexOf(cur) + 1) % opts.length];
      if (nxt === '__demo__') A.useDemo = true;
      else { A.useDemo = false; A.scopeListId = nxt; }
    }
    A.pairIdx = 0;
    A.cards = collectCards();
    haptic('light');
    renderPair();
  }

  function wakeHud() {
    if (!hudEl) return;
    hudEl.classList.remove('mhc-hud-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (hudEl) hudEl.classList.add('mhc-hud-idle');
    }, 2600);
  }

  function showHint(msg) {
    if (!hintEl) return;
    hintEl.textContent = msg;
    hintEl.classList.add('mhc-hint-show');
    clearTimeout(hintEl._t);
    hintEl._t = setTimeout(function () {
      if (hintEl) hintEl.classList.remove('mhc-hint-show');
    }, 2400);
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo) {
        A.cards = collectCards();
        renderPair();
      }
    }
  }

  function onKey(e) {
    if (!overlay || document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (A.isOpen) { A.isOpen = false; applyPose(); haptic('light'); }
      else close();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      A.isOpen = !A.isOpen;
      applyPose();
      haptic('light');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepPair(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepPair(-1);
    } else if (e.key === '1' || e.key === '2' || e.key === '3') {
      A.themeIdx = Number(e.key) - 1;
      applyTheme();
      haptic('selection');
    }
  }

  function buildModeSwitchPill() {
    var wrap = document.createElement('div');
    wrap.className = 'mhc-mode-seg';
    wrap.setAttribute('role', 'tablist');
    wrap.setAttribute('aria-label', 'Dynamic Card Effects');
    [
      ['helix', 'Helix'],
      ['prism', 'Prism'],
      ['archive', 'Archive'],
      ['blueprint', 'Blueprint'],
      ['globes', 'Globes'],
      ['popbook', 'Popbook'],
      ['eurorack', 'Rack']
    ].forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.role = 'tab';
      b.className = 'mhc-seg-btn' + (m[0] === 'archive' ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === 'archive'));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'archive') return;
        var dNow = A.useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: dNow });
        else if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dNow });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: dNow });
        else if (m[0] === 'globes' && window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: dNow });
        else if (m[0] === 'popbook' && window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: dNow });
        else if (m[0] === 'eurorack' && window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: dNow });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function open(opts) {
    if (overlay) return;
    if (window.MinestHelixCards && window.MinestHelixCards.isOpen()) window.MinestHelixCards.close(true);
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    // Always connect to real Minest Board cards by default (demo only when explicitly requested!)
    A.useDemo = opts.demo != null ? !!opts.demo : false;
    A.scopeListId = opts.listId || '__auto__';
    A.themeIdx = typeof opts.theme === 'number' ? opts.theme : 0;
    A.isOpen = !!opts.open;
    A.isPeeking = false;
    A.pairIdx = 0;
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mac-stage-root';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Mini Archive Frosted Booklet Cards');

    // Center stage
    var center = document.createElement('div');
    center.className = 'mac-center';

    bookWrapEl = document.createElement('div');
    bookWrapEl.className = 'mac-booklet';
    bookWrapEl.setAttribute('role', 'button');
    bookWrapEl.setAttribute('tabindex', '0');
    bookWrapEl.setAttribute('aria-label', 'Mini Archive Booklet — hover to peek, tap to open');

    backCoverEl = document.createElement('div');
    backCoverEl.className = 'mac-back-cover';

    innerStampEl = document.createElement('div');
    innerStampEl.className = 'mac-stamp mac-stamp-inner';

    outerStampEl = document.createElement('div');
    outerStampEl.className = 'mac-stamp mac-stamp-outer';

    var creaseShadow = document.createElement('div');
    creaseShadow.className = 'mac-crease-shadow';

    frontCoverEl = document.createElement('div');
    frontCoverEl.className = 'mac-front-cover';
    frontCoverEl.innerHTML =
      '<div class="mac-cover-sheen"></div>' +
      '<div class="mac-cover-label">' +
        '<strong class="mac-cover-title">集めたもの</strong>' +
        '<span class="mac-cover-sub">Mini Archive</span>' +
      '</div>' +
      '<div class="mac-cover-seams"><i></i><i></i></div>';

    coverTitleEl = frontCoverEl.querySelector('.mac-cover-title');
    coverSubEl = frontCoverEl.querySelector('.mac-cover-sub');

    bookWrapEl.appendChild(backCoverEl);
    bookWrapEl.appendChild(innerStampEl);
    bookWrapEl.appendChild(outerStampEl);
    bookWrapEl.appendChild(creaseShadow);
    bookWrapEl.appendChild(frontCoverEl);

    // Hover peek on desktop pointer (exact match to 00:15 in Video 3!)
    bookWrapEl.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse' && !A.isOpen) {
        A.isPeeking = true;
        applyPose();
      }
    });
    bookWrapEl.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse' && A.isPeeking) {
        A.isPeeking = false;
        applyPose();
      }
    });

    // Click / tap choreography
    bookWrapEl.addEventListener('click', function (e) {
      e.stopPropagation();
      // When already open, clicking an emerged stamp opens its Card Detail Modal (if real board card)
      if (A.isOpen) {
        var st = e.target.closest('.mac-stamp');
        if (st && st.dataset.cardId) {
          openCardDetails(st);
          return;
        }
      }
      A.isOpen = !A.isOpen;
      A.isPeeking = false;
      haptic('light');
      applyPose();
    });

    // Color swatch selector dots below booklet
    swatchesEl = document.createElement('div');
    swatchesEl.className = 'mac-swatches';
    swatchesEl.setAttribute('role', 'radiogroup');
    swatchesEl.setAttribute('aria-label', 'Archive Case Color');
    THEMES.forEach(function (th, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mac-swatch' + (idx === A.themeIdx ? ' active' : '');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', th.label);
      b.setAttribute('aria-checked', String(idx === A.themeIdx));
      b.innerHTML = '<span style="background:' + th.dot + '"></span>';
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        A.themeIdx = idx;
        haptic('selection');
        applyTheme();
      });
      swatchesEl.appendChild(b);
    });

    // Subtle pair navigation pill when browsing multi-card Minest lists
    navInfoEl = document.createElement('div');
    navInfoEl.className = 'mac-pair-nav';
    navInfoEl.innerHTML =
      '<button type="button" aria-label="Previous pair">‹</button>' +
      '<span>1 / 1</span>' +
      '<button type="button" aria-label="Next pair">›</button>';
    var navBtns = navInfoEl.querySelectorAll('button');
    navBtns[0].onclick = function (e) { e.stopPropagation(); stepPair(-1); };
    navBtns[1].onclick = function (e) { e.stopPropagation(); stepPair(1); };

    center.appendChild(bookWrapEl);
    center.appendChild(swatchesEl);
    center.appendChild(navInfoEl);

    // Background click closes open booklet back to closed state
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target === center) {
        if (A.isOpen) {
          A.isOpen = false;
          applyPose();
          haptic('light');
        }
      }
    });

    // Horizontal swipe to flip pairs
    var sx = 0, sy = 0;
    overlay.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
    }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepPair(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    // Top HUD
    hudEl = document.createElement('header');
    hudEl.className = 'mhc-hud mhc-hud-light';

    var leftG = document.createElement('div');
    leftG.className = 'mhc-hud-group';
    listBtnEl = document.createElement('button');
    listBtnEl.type = 'button';
    listBtnEl.className = 'mhc-pill-btn';
    listBtnEl.setAttribute('aria-label', 'Switch Archive source list');
    listBtnEl.title = 'Tap to switch between 集めたもの Demo & your Minest Board Lists';
    listBtnEl.addEventListener('click', function (e) { e.stopPropagation(); wakeHud(); cycleList(); });
    leftG.appendChild(listBtnEl);

    var midG = buildModeSwitchPill();

    var rightG = document.createElement('div');
    rightG.className = 'mhc-hud-group';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close Mini Archive');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    rightG.appendChild(closeBtn);

    hudEl.appendChild(leftG);
    hudEl.appendChild(midG);
    hudEl.appendChild(rightG);

    hintEl = document.createElement('div');
    hintEl.className = 'mhc-hint mhc-hint-light';

    overlay.appendChild(center);
    overlay.appendChild(hudEl);
    overlay.appendChild(hintEl);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    A.cards = collectCards();
    applyTheme();
    renderPair();
    applyPose();

    window.addEventListener('keydown', onKey, true);
    modalTimer = setInterval(checkModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || A.useDemo) return;
        A.cards = collectCards();
        renderPair();
      });
    }

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('mhc-entered');
    });
    wakeHud();
    showHint('Hover to peek · Tap booklet to unfold stamps');
    haptic('light');
  }

  function close(immediate) {
    if (!overlay) return;
    clearTimeout(idleTimer);
    clearInterval(modalTimer);
    if (unsubBridge) { unsubBridge(); unsubBridge = null; }
    if (window.MinestBoardBridge) window.MinestBoardBridge.closePicker();
    window.removeEventListener('keydown', onKey, true);
    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');

    var el = overlay;
    overlay = hudEl = listBtnEl = navInfoEl = bookWrapEl = frontCoverEl = backCoverEl = innerStampEl = outerStampEl = swatchesEl = hintEl = null;

    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestArchiveCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    setTheme: function (idx) { A.themeIdx = ((idx % 3) + 3) % 3; applyTheme(); },
    setOpen: function (v) { A.isOpen = !!v; applyPose(); },
    isOpen: function () { return !!overlay; },
    state: function () { return { open: !!overlay, unfolded: A.isOpen, peeking: A.isPeeking, theme: THEMES[A.themeIdx].id }; },
    version: '1.0.0'
  };
})();
