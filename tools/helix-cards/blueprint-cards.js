/* Minest Effect #4: Architectural Blueprint 3D Pop-Up Cards (blueprint-cards.js)
 * Complete Three.js 1:1 replication of the Blueprint Pop-Up video, replacing the popped-out
 * gadgets with chunky, multi-layered 3D Dimensional Cards ("立体卡片"):
 *  - Prussian cyanotype blueprint drafting table, wooden studio desk, rolled blueprint tubes,
 *    brass drafting compass, glowing white dashed route path, CAD dimension arrows & double-ruled
 *    architectural title blocks with third-angle projection symbols (◁ ◎).
 *  - Authentic 4-phase arrival choreography at every card station:
 *      Phase 1: 3D technical drafting pen swoops in to sketch glowing 2D CAD lines on the table
 *      Phase 2: Glowing 3D white holographic wireframe extrudes vertically out of the blueprint
 *      Phase 3: Warm ivory architectural maquette clay materializes with real directional shadows
 *      Phase 4: Snaps with a tactile spring into a full-color beveled 3D Dimensional Card slab
 *               with raised 3D photo relief, extruded CTA pill, and swinging 3D side tag arm!
 *  - Live Minest Board/List cards + Demo showcase mode, swipe/wheel station travel, 3D turntable
 *    card inspection drag, Auto-Tour toggle, and tap-to-open native Minest Card Detail Modal.
 */
(function () {
  'use strict';
  if (window.MinestBlueprintCards) return;

  var DEMO_CARDS = [
    {
      id: 'bp-0',
      title: 'IMPECCABLE',
      desc: 'design critique and polish for your agent',
      path: 'pbakaus/impeccable',
      cardHeading: 'Weekend in Lisbon',
      cardSub: '3 nights · old town · by the sea',
      cta: 'Book now',
      sideTag: 'SHIP IT',
      bezel: '#238c47',
      artKind: 'lisbon',
      isDemo: true
    },
    {
      id: 'bp-1',
      title: 'VIDEO-USE',
      desc: 'edit videos with coding agents',
      path: 'browser-use/video-use',
      cardHeading: 'Timeline Cut 42:10',
      cardSub: 'raw.mp4 · multi-track agent cut',
      cta: 'Render 4K',
      sideTag: '42:10',
      bezel: '#263040',
      artKind: 'cinema',
      isDemo: true
    },
    {
      id: 'bp-2',
      title: 'DESIGN.MD',
      desc: 'visual tokens and layout system for agents',
      path: 'studio/design.md',
      cardHeading: 'Palette & Type Spec',
      cardSub: 'Swiss grid · modular scale · Aa',
      cta: 'Get started →',
      sideTag: 'TOKENS',
      bezel: '#d95333',
      artKind: 'tokens',
      isDemo: true
    },
    {
      id: 'bp-3',
      title: 'MINEST-3D',
      desc: 'spatial memory cards on an infinite blueprint',
      path: 'minest/spatial-cards',
      cardHeading: 'Active Recall Engine',
      cardSub: 'spaced intervals · visual anchors',
      cta: 'Start Review',
      sideTag: 'READY',
      bezel: '#2563eb',
      artKind: 'horizon',
      isDemo: true
    }
  ];

  var BEZEL_PALETTE = ['#238c47', '#2563eb', '#d95333', '#6d3ce0', '#1d828e', '#c9821e', '#2d3646'];

  var overlay = null;
  var hudEl = null;
  var listBtnEl = null;
  var tourBtnEl = null;
  var hintEl = null;
  var rafId = 0;
  var idleTimer = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;

  var B = {
    useDemo: false,
    scopeListId: '__auto__',
    cards: [],
    activeIdx: 0,
    autoTour: true,
    lockedPhase: false,
    tourHoldElapsed: 0,
    camPos: { x: 0, y: 5.8, z: 6.4 },
    camLook: { x: 0, y: 0.55, z: 0.35 },
    inspectYaw: 0,
    inspectYawTarget: 0,
    inspectPitch: 0,
    inspectPitchTarget: 0,
    renderer: null,
    scene: null,
    camera: null,
    stations: [],
    penGroup: null,
    routeGroup: null,
    disposables: [],
    lastTs: 0,
    vw: 393,
    vh: 852
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function springOut(t) {
    t = clamp(t, 0, 1);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-6.5 * t) * Math.cos(9.5 * t);
  }
  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function haptic(k) { try { if (window.MinestNative && window.MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

  function getBoard() {
    try { return window.MinestAI && window.MinestAI.board ? window.MinestAI.board() : null; } catch (e) { return null; }
  }

  function ensureThree(cb) {
    if (window.THREE) { cb(window.THREE); return; }
    var s = document.createElement('script');
    s.src = 'vendor/three.min.js';
    s.onload = function () { if (window.THREE) cb(window.THREE); };
    document.head.appendChild(s);
  }

  function setTexSRGB(THREE, tex) {
    if (!tex) return tex;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  var unsubBridge = null;

  function collectCards() {
    if (B.useDemo) return DEMO_CARDS.slice();
    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(B.scopeListId);
      if (res.cards.length) {
        var bSlug = res.boardTitle.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 14) || 'minest';
        return res.cards.slice(0, 36).map(function (c, i) {
          var cSlug = c.columnTitle.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 14) || 'list';
          var tagStr = c.complete ? 'DONE ✓' : (c.totalCheck ? (c.doneCount + '/' + c.totalCheck) : ('#' + String(i + 1).padStart(2, '0')));
          return {
            id: c.id,
            cardId: c.cardId,
            columnId: c.columnId,
            title: c.title.toUpperCase(),
            desc: c.desc || c.columnTitle,
            path: bSlug + '/' + cSlug,
            cardHeading: c.title,
            cardSub: c.columnTitle + (c.totalCheck ? (' · ' + c.doneCount + '/' + c.totalCheck) : ''),
            cta: c.complete ? 'Completed ✓' : 'Open Card →',
            sideTag: tagStr,
            bezel: c.coverColor || BEZEL_PALETTE[i % BEZEL_PALETTE.length],
            coverColor: c.coverColor,
            thumb: c.thumb,
            asset: c.asset,
            artKind: 'board-cover',
            isDemo: false
          };
        });
      }
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) return DEMO_CARDS.slice();

    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = B.scopeListId;
    if (eff === '__auto__') {
      if (hf && hf !== 'all') {
        var cm = b.columns.find(function (c) { return String(c.id) === String(hf); });
        eff = (cm && cm.cards && cm.cards.length >= 3) ? hf : 'all';
      } else eff = 'all';
    }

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
    if (!raw.length) return DEMO_CARDS.slice();

    var boardSlug = (plain(b.title) || 'minest').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 14) || 'minest';
    var artKinds = ['lisbon', 'cinema', 'tokens', 'horizon'];

    return raw.slice(0, 36).map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var colTitle = plain(c.columnTitle) || 'cards';
      var colSlug = colTitle.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 14) || 'list';
      var titleText = plain(c.title) || 'UNTITLED';
      var descText = plain(c.meaning || c.desc || '') || ('Active study card in ' + colTitle);
      var customColor = (c.color && /^#[0-9a-f]{3,6}$/i.test(c.color)) ? c.color : BEZEL_PALETTE[i % BEZEL_PALETTE.length];

      var doneCount = Array.isArray(c.checklistItems) ? c.checklistItems.filter(function (x) { return x && x.done; }).length : 0;
      var totalCheck = Array.isArray(c.checklistItems) ? c.checklistItems.length : 0;
      var tagStr = c.complete ? 'DONE ✓' : (totalCheck ? (doneCount + '/' + totalCheck) : ('#' + String(i + 1).padStart(2, '0')));

      return {
        id: String(c.id),
        columnId: c.columnId,
        title: titleText.toUpperCase(),
        desc: descText,
        path: boardSlug + '/' + colSlug,
        cardHeading: titleText,
        cardSub: colTitle + (totalCheck ? (' · ' + doneCount + '/' + totalCheck + ' tasks') : ' · 3D Card'),
        cta: c.complete ? 'Completed ✓' : 'Open Card →',
        sideTag: tagStr,
        bezel: customColor,
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        artKind: artKinds[i % artKinds.length],
        isDemo: false
      };
    });
  }

  // =========================================================================
  // Procedural Textures: Blueprint Grid, Title Block + CAD Plan, & 3D Card Face
  // =========================================================================
  function makeBlueprintGridTexture(THREE) {
    var S = 512;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');

    // Rich Prussian cyanotype blue base with subtle organic paper texture
    ctx.fillStyle = '#1e466e';
    ctx.fillRect(0, 0, S, S);

    for (var n = 0; n < 900; n++) {
      var rx = Math.random() * S, ry = Math.random() * S, rr = 6 + Math.random() * 28;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.012)' : 'rgba(6,18,34,0.018)';
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine 5x5 sub-grid
    ctx.strokeStyle = 'rgba(175, 216, 252, 0.14)';
    ctx.lineWidth = 1;
    var sub = S / 5;
    for (var i = 1; i < 5; i++) {
      var p = Math.round(i * sub) + 0.5;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
    }

    // Major grid lines
    ctx.strokeStyle = 'rgba(205, 234, 255, 0.30)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(0.5, 0.5, S - 1, S - 1);

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 16);
    tex.anisotropy = 4;
    return setTexSRGB(THREE, tex);
  }

  function wrapCanvasText(ctx, text, maxW, maxLines) {
    var str = String(text || '').trim();
    if (!str) return [''];
    // Support both CJK character wrapping and space-separated words
    var tokens = str.match(/[\u4e00-\u9fa5]|[^\s\u4e00-\u9fa5]+|\s+/g) || [str];
    var lines = [];
    var cur = '';
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (!cur && /^\s+$/.test(tk)) continue;
      var test = cur + tk;
      if (ctx.measureText(test).width <= maxW || !cur) {
        cur = test;
      } else {
        lines.push(cur.trim());
        cur = tk.trimStart();
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    }
    return lines;
  }

  // Draws BOTH the CAD top-view footprint + dimension arrows AND the iconic double-ruled Title Block!
  function makeStationFloorDecalTexture(THREE, card) {
    var W = 1024, H = 1024;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    var white = 'rgba(232, 244, 255, 0.90)';
    var soft = 'rgba(198, 226, 252, 0.56)';
    var faint = 'rgba(198, 226, 252, 0.34)';

    // ---- Top Half (y: 70..470): CAD Footprint, Cross-Hatching & Dimension Arrows ----
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.4;
    // Plinth CAD outline
    ctx.strokeRect(235, 165, 470, 215);
    ctx.strokeRect(252, 180, 436, 185);
    // Card slot cross-section rectangle + center crosshair
    ctx.strokeRect(290, 238, 360, 56);
    ctx.beginPath();
    ctx.moveTo(470, 145); ctx.lineTo(470, 405);
    ctx.moveTo(210, 272); ctx.lineTo(790, 272);
    ctx.stroke();

    // Side tag CAD extension box on right
    ctx.strokeRect(705, 242, 145, 48);
    ctx.strokeRect(658, 318, 44, 44);
    ctx.beginPath();
    ctx.moveTo(658, 318); ctx.lineTo(702, 362);
    ctx.moveTo(702, 318); ctx.lineTo(658, 362);
    ctx.stroke();

    // Diagonal CAD cross-hatched strip in front of plinth (exact match to v4_kf2!)
    ctx.save();
    ctx.strokeStyle = faint;
    ctx.lineWidth = 2;
    ctx.strokeRect(245, 392, 460, 28);
    ctx.beginPath();
    ctx.rect(245, 392, 460, 28);
    ctx.clip();
    for (var hx = 215; hx < 735; hx += 12) {
      ctx.beginPath();
      ctx.moveTo(hx, 422);
      ctx.lineTo(hx + 28, 390);
      ctx.stroke();
    }
    ctx.restore();

    // Left vertical dimension arrow (<------>)
    ctx.strokeStyle = soft;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(165, 165); ctx.lineTo(222, 165);
    ctx.moveTo(165, 420); ctx.lineTo(232, 420);
    ctx.moveTo(184, 168); ctx.lineTo(184, 417);
    // Arrowheads
    ctx.moveTo(175, 184); ctx.lineTo(184, 167); ctx.lineTo(193, 184);
    ctx.moveTo(175, 399); ctx.lineTo(184, 418); ctx.lineTo(193, 399);
    ctx.stroke();

    // ---- Bottom Half (y: 475..885): Double-Bordered Architectural Title Block ----
    var bx = 92, by = 478, bw = 840, bh = 382;
    ctx.fillStyle = 'rgba(22, 54, 88, 0.62)';
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = white;
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 10, by + 10, bw - 20, bh - 20);

    // Horizontal dividers inside title block
    var row1Y = by + 132;
    var row2Y = by + 292;
    ctx.beginPath();
    ctx.moveTo(bx + 10, row1Y); ctx.lineTo(bx + bw - 10, row1Y);
    ctx.moveTo(bx + 10, row2Y); ctx.lineTo(bx + bw - 10, row2Y);
    // Bottom-right projection symbol box divider
    var symX = bx + bw - 205;
    ctx.moveTo(symX, row2Y); ctx.lineTo(symX, by + bh - 10);
    ctx.stroke();

    // Band 1: Bold Uppercase Blueprint Title
    ctx.fillStyle = '#eef6ff';
    var titleStr = card.title || 'MINEST CARD';
    var fontSize = titleStr.length > 16 ? 58 : (titleStr.length > 11 ? 72 : 84);
    ctx.font = '800 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif';
    var clippedTitle = wrapCanvasText(ctx, titleStr, bw - 68, 1)[0];
    ctx.fillText(clippedTitle, bx + 34, by + 98);

    // Band 2: Two-line description
    ctx.fillStyle = 'rgba(232, 244, 255, 0.92)';
    ctx.font = '500 40px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    var descLines = wrapCanvasText(ctx, card.desc, bw - 72, 2);
    descLines.forEach(function (ln, idx) {
      ctx.fillText(ln, bx + 34, row1Y + 62 + idx * 54);
    });

    // Band 3 Left: Monospace repository / board-list path
    ctx.fillStyle = 'rgba(225, 240, 255, 0.88)';
    ctx.font = '600 34px ui-monospace, SFMono-Regular, Menlo, Monaco, monospace';
    var pathStr = wrapCanvasText(ctx, card.path, symX - bx - 56, 1)[0];
    ctx.fillText(pathStr, bx + 34, row2Y + 54);

    // Band 3 Right: Authentic Third-Angle CAD Projection Symbol (◁ ◎) matching v4_kf2!
    ctx.strokeStyle = 'rgba(225, 240, 255, 0.82)';
    ctx.lineWidth = 3;
    // Truncated cone trapezoid
    ctx.beginPath();
    ctx.moveTo(symX + 24, row2Y + 34);
    ctx.lineTo(symX + 86, row2Y + 22);
    ctx.lineTo(symX + 86, row2Y + 62);
    ctx.lineTo(symX + 24, row2Y + 50);
    ctx.closePath();
    ctx.stroke();
    // Concentric target circles
    var ccx = symX + 144, ccy = row2Y + 42;
    ctx.beginPath(); ctx.arc(ccx, ccy, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(ccx, ccy, 10, 0, Math.PI * 2); ctx.stroke();

    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return setTexSRGB(THREE, tex);
  }

  // Renders the crisp recessed card face + raised top artwork tile textures for each 3D Card!
  function makeCardFaceTextures(THREE, card, loadedImg) {
    // 1) Artwork Window Tile Texture (512 x 340)
    var aw = 512, ah = 340;
    var acv = document.createElement('canvas');
    acv.width = aw; acv.height = ah;
    var actx = acv.getContext('2d');

    if (loadedImg) {
      var iw = loadedImg.naturalWidth || loadedImg.width || 1;
      var ih = loadedImg.naturalHeight || loadedImg.height || 1;
      var sc = Math.max(aw / iw, ah / ih);
      actx.drawImage(loadedImg, (aw - iw * sc) * 0.5, (ah - ih * sc) * 0.5, iw * sc, ih * sc);
    } else if (card.artKind === 'board-cover') {
      // Real Minest Board Card without an image URL: render its authentic cover color banner + card title crest!
      var bgHex = card.coverColor || card.bezel || '#2b59c3';
      var cg = actx.createLinearGradient(0, 0, aw, ah);
      cg.addColorStop(0, bgHex);
      cg.addColorStop(1, '#182234');
      actx.fillStyle = cg;
      actx.fillRect(0, 0, aw, ah);
      actx.strokeStyle = 'rgba(255,255,255,0.16)';
      actx.lineWidth = 2;
      for (var gx = 32; gx < aw; gx += 48) { actx.beginPath(); actx.moveTo(gx, 0); actx.lineTo(gx, ah); actx.stroke(); }
      for (var gy = 32; gy < ah; gy += 48) { actx.beginPath(); actx.moveTo(0, gy); actx.lineTo(aw, gy); actx.stroke(); }
      actx.fillStyle = 'rgba(255,255,255,0.22)';
      actx.fillRect(28, 28, 138, 36);
      actx.fillStyle = '#ffffff';
      actx.font = '800 18px -apple-system, sans-serif';
      actx.fillText(String(card.sideTag || 'CARD').slice(0, 10), 44, 52);
      actx.font = '800 44px -apple-system, BlinkMacSystemFont, sans-serif';
      var covLines = wrapCanvasText(actx, card.cardHeading || card.title, aw - 72, 2);
      covLines.forEach(function (ln, li) {
        actx.fillText(ln, 34, 158 + li * 54);
      });
    } else if (card.artKind === 'cinema') {
      // Video editor screen artwork
      actx.fillStyle = '#202630';
      actx.fillRect(0, 0, aw, ah);
      actx.fillStyle = '#437c82';
      actx.fillRect(24, 24, 250, 195);
      // Stylized speaker avatar
      actx.fillStyle = '#eb7532';
      actx.beginPath(); actx.arc(149, 215, 58, Math.PI, 0); actx.fill();
      actx.fillStyle = '#f6d6b8';
      actx.beginPath(); actx.arc(149, 122, 30, 0, Math.PI * 2); actx.fill();
      actx.fillStyle = '#3b281c';
      actx.fillRect(121, 92, 56, 18);
      // REC pill
      actx.fillStyle = '#e53935';
      actx.fillRect(36, 36, 52, 22);
      actx.fillStyle = '#fff';
      actx.font = '700 13px sans-serif';
      actx.fillText('RAW', 46, 52);
      // Timecode
      actx.font = '800 44px ui-monospace, monospace';
      actx.fillText('42:10', 302, 132);
      actx.fillStyle = '#9aa5b4';
      actx.font = '600 18px sans-serif';
      actx.fillText('timeline · 60fps', 302, 166);
      // Timeline track blocks
      for (var ti = 0; ti < 8; ti++) {
        actx.fillStyle = ti % 2 === 0 ? '#5c6675' : '#495260';
        actx.fillRect(24 + ti * 58, 246, 52, 56);
      }
    } else if (card.artKind === 'tokens') {
      actx.fillStyle = '#f5efe2';
      actx.fillRect(0, 0, aw, ah);
      var cols = ['#e0462e', '#e6b422', '#2ca55d', '#3384c6', '#1f232c'];
      cols.forEach(function (c, idx) {
        actx.fillStyle = c;
        actx.fillRect(28 + idx * 92, 34, 80, 200);
      });
      actx.fillStyle = '#e0462e';
      actx.fillRect(28, 254, 140, 58);
      actx.fillStyle = '#fff';
      actx.font = '700 32px Georgia, serif';
      actx.fillText('Aa', 76, 294);
    } else if (card.artKind === 'horizon') {
      var hg = actx.createLinearGradient(0, 0, aw, ah);
      hg.addColorStop(0, '#173679');
      hg.addColorStop(0.55, '#3b82f6');
      hg.addColorStop(1, '#93c5fd');
      actx.fillStyle = hg;
      actx.fillRect(0, 0, aw, ah);
      actx.strokeStyle = 'rgba(255,255,255,0.32)';
      actx.lineWidth = 3;
      actx.beginPath(); actx.arc(aw * 0.5, ah * 0.52, 96, 0, Math.PI * 2); actx.stroke();
      actx.beginPath(); actx.arc(aw * 0.5, ah * 0.52, 56, 0, Math.PI * 2); actx.stroke();
    } else {
      // Warm Lisbon sunset coastal illustration (matching v4_kf2!)
      var sg = actx.createLinearGradient(0, 0, 0, ah * 0.66);
      sg.addColorStop(0, '#f5a855');
      sg.addColorStop(1, '#fce097');
      actx.fillStyle = sg;
      actx.fillRect(0, 0, aw, ah);
      // Sun
      actx.fillStyle = '#fff8dc';
      actx.beginPath(); actx.arc(365, 195, 42, Math.PI, 0); actx.fill();
      // Ocean band
      actx.fillStyle = '#186b8c';
      actx.fillRect(0, 195, aw, ah - 195);
      // Lighthouse tower on left
      actx.fillStyle = '#ffffff';
      actx.fillRect(66, 132, 36, 63);
      actx.fillStyle = '#de452c';
      actx.beginPath();
      actx.moveTo(62, 132); actx.lineTo(84, 108); actx.lineTo(106, 132);
      actx.closePath(); actx.fill();
    }

    // 2) Full Recessed Card Body Texture (640 x 820)
    var cw = 640, ch = 820;
    var bcv = document.createElement('canvas');
    bcv.width = cw; bcv.height = ch;
    var bctx = bcv.getContext('2d');

    bctx.fillStyle = '#faf7f0';
    bctx.fillRect(0, 0, cw, ch);

    // Subtle editorial guide lines (matching the crisp layout lines on Weekend in Lisbon!)
    bctx.strokeStyle = 'rgba(35, 140, 71, 0.22)';
    bctx.setLineDash([10, 8]);
    bctx.lineWidth = 2.5;
    bctx.beginPath();
    bctx.moveTo(46, 36); bctx.lineTo(46, ch - 36);
    bctx.stroke();
    bctx.setLineDash([]);

    // Card heading below raised artwork tile (artwork occupies y: 44..395)
    bctx.fillStyle = '#1c2026';
    bctx.font = '800 44px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    var hLines = wrapCanvasText(bctx, card.cardHeading || card.title, cw - 120, 2);
    hLines.forEach(function (ln, idx) {
      bctx.fillText(ln, 68, 468 + idx * 50);
    });

    var subStartY = 468 + hLines.length * 50 + 6;
    bctx.fillStyle = '#737985';
    bctx.font = '600 25px -apple-system, BlinkMacSystemFont, sans-serif';
    var sLines = wrapCanvasText(bctx, card.cardSub || card.desc, cw - 120, 2);
    sLines.forEach(function (ln, idx) {
      bctx.fillText(ln, 68, subStartY + idx * 34);
    });

    // Subtle skeleton / note lines
    bctx.fillStyle = '#e5e1d6';
    bctx.fillRect(68, 618, 420, 12);
    bctx.fillRect(68, 644, 310, 12);

    // Checkmark badge on right margin
    bctx.fillStyle = '#249c52';
    bctx.beginPath(); bctx.arc(cw - 48, 462, 16, 0, Math.PI * 2); bctx.fill();
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = 3.5;
    bctx.beginPath();
    bctx.moveTo(cw - 55, 462); bctx.lineTo(cw - 49, 468); bctx.lineTo(cw - 40, 456);
    bctx.stroke();

    return {
      artTex: setTexSRGB(THREE, new THREE.CanvasTexture(acv)),
      bodyTex: setTexSRGB(THREE, new THREE.CanvasTexture(bcv))
    };
  }

  function makeButtonLabelTexture(THREE, text, bgHex, fgHex, borderHex) {
    var cv = document.createElement('canvas');
    cv.width = 384; cv.height = 112;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = bgHex || '#27245e';
    ctx.fillRect(0, 0, 384, 112);
    if (borderHex) {
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 368, 96);
    }
    ctx.fillStyle = fgHex || '#ffffff';
    ctx.font = '800 38px -apple-system, BlinkMacSystemFont, ui-monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text || '').slice(0, 14), 192, 57);
    return setTexSRGB(THREE, new THREE.CanvasTexture(cv));
  }

  // =========================================================================
  // Rounded Extruded 3D Geometry Builders
  // =========================================================================
  function makeRoundedRectShape(THREE, w, h, r) {
    var sh = new THREE.Shape();
    var x = -w * 0.5, y = -h * 0.5;
    r = Math.min(r, w * 0.48, h * 0.48);
    sh.moveTo(x + r, y);
    sh.lineTo(x + w - r, y);
    sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + h - r);
    sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    sh.lineTo(x + r, y + h);
    sh.quadraticCurveTo(x, y + h, x, y + h - r);
    sh.lineTo(x, y + r);
    sh.quadraticCurveTo(x, y, x + r, y);
    return sh;
  }

  function makeBeveledSlabGeometry(THREE, w, h, depth, radius, bevel) {
    var sh = makeRoundedRectShape(THREE, w - bevel * 2, h - bevel * 2, Math.max(0.01, radius - bevel));
    var geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.02, depth - bevel * 2),
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel
    });
    geo.center();
    return geo;
  }

  // =========================================================================
  // Build Complete 3D Scene, Studio Props, Stations & 4-Phase Pop-Up Rigs
  // =========================================================================
  function stationCoords(idx) {
    // Staggered horizontal blueprint route along a clean studio table band so the wooden desk edge,
    // warm sunlit studio wall, brass compass, and rolled blueprint tubes stay visible in the background
    // at EVERY station — just like Video 4!
    var x = idx * 6.6;
    var z = (idx % 2 === 0) ? 0.15 : -0.45;
    return { x: x, z: z };
  }

  function buildScene(THREE) {
    // Cleanup prior scene if rebuilding
    if (B.scene) {
      B.disposables.forEach(function (d) { if (d && d.dispose) d.dispose(); });
      B.disposables = [];
    }

    var scene = new THREE.Scene();
    scene.background = new THREE.Color('#5a4028');
    scene.fog = new THREE.Fog('#4d3621', 20, 46);
    B.scene = scene;

    // Lights
    var hemi = new THREE.HemisphereLight('#d6ebff', '#3d2a1b', 0.76);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight('#fff5e4', 1.08);
    keyLight.position.set(-5.5, 11.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 36;
    var dCam = 12;
    keyLight.shadow.camera.left = -dCam;
    keyLight.shadow.camera.right = dCam;
    keyLight.shadow.camera.top = dCam;
    keyLight.shadow.camera.bottom = -dCam;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);
    scene.add(keyLight.target);
    B.keyLight = keyLight;

    var rimLight = new THREE.DirectionalLight('#8ec5ff', 0.38);
    rimLight.position.set(6, 5, -6);
    scene.add(rimLight);

    var totalSpanX = Math.max(28, B.cards.length * 7.2 + 20);
    var centerX = ((B.cards.length - 1) * 6.6) * 0.5;

    // Warm sunlit studio back wall behind the wooden drafting desk (visible in top 15% of frame like v4_kf2!)
    var wallGeo = new THREE.PlaneGeometry(totalSpanX + 60, 18);
    var wallMat = new THREE.MeshStandardMaterial({ color: '#6b4d32', roughness: 0.9, metalness: 0.0 });
    var wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(centerX, 6.5, -5.8);
    scene.add(wallMesh);
    B.disposables.push(wallGeo, wallMat);

    // Dark espresso wooden drafting desk surface (back strip visible between z = -3.35 and -5.8!)
    var deskGeo = new THREE.PlaneGeometry(totalSpanX + 60, 40);
    var deskMat = new THREE.MeshStandardMaterial({ color: '#1b130d', roughness: 0.85, metalness: 0.05 });
    var desk = new THREE.Mesh(deskGeo, deskMat);
    desk.rotation.x = -Math.PI * 0.5;
    desk.position.set(centerX, -0.03, 4.0);
    desk.receiveShadow = true;
    scene.add(desk);
    B.disposables.push(deskGeo, deskMat);

    // Architectural Blueprint Sheet on Desk (back edge cleanly at z = -3.25 so wooden desk & rolls show above!)
    var sheetW = totalSpanX + 16;
    var sheetD = 15.5;
    var bpTex = makeBlueprintGridTexture(THREE);
    bpTex.repeat.set(sheetW / 2.0, sheetD / 2.0);
    var bpGeo = new THREE.PlaneGeometry(sheetW, sheetD);
    var bpMat = new THREE.MeshStandardMaterial({
      map: bpTex,
      roughness: 0.78,
      metalness: 0.04
    });
    var bpMesh = new THREE.Mesh(bpGeo, bpMat);
    bpMesh.rotation.x = -Math.PI * 0.5;
    bpMesh.position.set(centerX, 0, -3.25 + sheetD * 0.5);
    bpMesh.receiveShadow = true;
    scene.add(bpMesh);
    B.disposables.push(bpGeo, bpMat);

    // Crisp double white border line along top edge of blueprint sheet (z = -3.12)
    var borderRuleGeo = new THREE.PlaneGeometry(sheetW - 0.4, 0.045);
    var borderRuleMat = new THREE.MeshBasicMaterial({ color: '#cbe6ff', transparent: true, opacity: 0.55 });
    var topRule1 = new THREE.Mesh(borderRuleGeo, borderRuleMat);
    topRule1.rotation.x = -Math.PI * 0.5;
    topRule1.position.set(centerX, 0.003, -3.12);
    var topRule2 = new THREE.Mesh(borderRuleGeo, borderRuleMat);
    topRule2.rotation.x = -Math.PI * 0.5;
    topRule2.position.set(centerX, 0.003, -3.02);
    scene.add(topRule1, topRule2);
    B.disposables.push(borderRuleGeo, borderRuleMat);

    // Studio props (rolled blueprint tubes & brass drafting compass) repeated subtly along desk back edge
    B.studioPropsGroup = buildStudioProps(THREE, scene);

    // Build all Card Monument Stations + Dashed Connecting Blueprint Route
    B.stations = [];
    var coords = B.cards.map(function (_, idx) { return stationCoords(idx); });

    // Glowing white dashed path connecting stations
    B.routeGroup = new THREE.Group();
    var dashMat = new THREE.MeshBasicMaterial({ color: '#eef7ff', transparent: true, opacity: 0.92 });
    var dashGeo = new THREE.PlaneGeometry(0.18, 0.44);
    B.disposables.push(dashGeo, dashMat);

    function addDashedSegment(x1, z1, x2, z2) {
      var dx = x2 - x1, dz = z2 - z1;
      var dist = Math.hypot(dx, dz);
      if (dist < 0.2) return;
      var steps = Math.max(1, Math.floor(dist / 0.72));
      var ang = Math.atan2(dx, dz);
      for (var s = 0; s <= steps; s++) {
        var t = (s + 0.5) / (steps + 1);
        var m = new THREE.Mesh(dashGeo, dashMat);
        m.rotation.x = -Math.PI * 0.5;
        m.rotation.z = ang;
        m.position.set(lerp(x1, x2, t), 0.004, lerp(z1, z2, t));
        B.routeGroup.add(m);
      }
    }

    // Entry lead-in & connecting white dashed route along the front of Title Blocks (matching v4_kf2 & v4_kf4!)
    if (coords.length) {
      addDashedSegment(coords[0].x + 0.35, coords[0].z + 5.8, coords[0].x + 0.05, coords[0].z + 2.55);
    }
    for (var ci = 0; ci < coords.length - 1; ci++) {
      var cA = coords[ci], cB = coords[ci + 1];
      var trunkZ = 3.55;
      addDashedSegment(cA.x + 0.05, cA.z + 2.55, cA.x + 0.35, trunkZ);
      addDashedSegment(cA.x + 0.35, trunkZ, cB.x - 0.15, trunkZ);
      addDashedSegment(cB.x - 0.15, trunkZ, cB.x + 0.05, cB.z + 2.55);
    }
    scene.add(B.routeGroup);

    // Build shared geometries: note plinth is extruded in XY (2.72 x 1.38) with thickness 0.22 and rotated flat onto XZ!
    var sharedGeos = {
      plinth: makeBeveledSlabGeometry(THREE, 2.72, 1.38, 0.22, 0.14, 0.04),
      bezel: makeBeveledSlabGeometry(THREE, 2.08, 2.56, 0.24, 0.16, 0.045),
      bodyPlate: new THREE.PlaneGeometry(1.86, 2.34),
      artTile: makeBeveledSlabGeometry(THREE, 1.66, 1.04, 0.07, 0.07, 0.018),
      artFace: new THREE.PlaneGeometry(1.60, 0.98),
      ctaPill: makeBeveledSlabGeometry(THREE, 1.14, 0.26, 0.07, 0.12, 0.018),
      ctaFace: new THREE.PlaneGeometry(1.04, 0.20),
      post: new THREE.CylinderGeometry(0.062, 0.062, 1.18, 16),
      postCap: new THREE.SphereGeometry(0.095, 16, 12),
      armBar: new THREE.BoxGeometry(0.48, 0.085, 0.085),
      tagBox: makeBeveledSlabGeometry(THREE, 0.82, 0.32, 0.11, 0.055, 0.018),
      tagFace: new THREE.PlaneGeometry(0.72, 0.22),
      floorPlane: new THREE.PlaneGeometry(4.25, 4.25)
    };
    Object.keys(sharedGeos).forEach(function (k) { B.disposables.push(sharedGeos[k]); });

    B.cards.forEach(function (card, idx) {
      var st = buildStation(THREE, card, idx, coords[idx], sharedGeos);
      scene.add(st.root);
      B.stations.push(st);
    });

    // Build 3D Technical Drafting Pen (Rotring style) for Phase 1 sketching!
    B.penGroup = buildDraftingPen(THREE);
    scene.add(B.penGroup);
  }

  function buildStudioProps(THREE, scene) {
    var props = new THREE.Group();
    // Stacked Rolled Blueprint Tubes on upper-right of wooden desk (follows camera X gently so always visible in background!)
    var rollBlueMat = new THREE.MeshStandardMaterial({ color: '#244b74', roughness: 0.65 });
    var rollCreamMat = new THREE.MeshStandardMaterial({ color: '#e3d9c3', roughness: 0.7 });
    var cylGeo = new THREE.CylinderGeometry(0.34, 0.34, 3.6, 24);
    cylGeo.rotateZ(Math.PI * 0.5);

    var r1 = new THREE.Mesh(cylGeo, rollBlueMat);
    r1.position.set(2.95, 0.32, -3.95);
    r1.rotation.y = 0.08;
    r1.castShadow = true;
    var r2 = new THREE.Mesh(cylGeo, rollCreamMat);
    r2.position.set(3.25, 0.86, -4.35);
    r2.rotation.y = 0.05;
    r2.castShadow = true;
    var r3 = new THREE.Mesh(cylGeo, rollBlueMat);
    r3.position.set(3.50, 0.34, -4.75);
    props.add(r1, r2, r3);

    // Brass & Steel Drafting Compass lying flat on upper blueprint edge (matching v4_kf1 & v4_kf2!)
    var brassMat = new THREE.MeshStandardMaterial({ color: '#a87d3e', roughness: 0.35, metalness: 0.72 });
    var legGeo = new THREE.BoxGeometry(1.9, 0.04, 0.055);
    var leg1 = new THREE.Mesh(legGeo, brassMat);
    leg1.position.set(-0.35, 0.03, -2.55);
    leg1.rotation.y = 0.22;
    var leg2 = new THREE.Mesh(legGeo, brassMat);
    leg2.position.set(-0.30, 0.03, -2.38);
    leg2.rotation.y = -0.05;
    props.add(leg1, leg2);

    scene.add(props);
    return props;
  }

  function buildDraftingPen(THREE) {
    var g = new THREE.Group();
    var pivot = new THREE.Group();
    // Tilt pen naturally at 28 deg like a hand sketching on paper (matching v4_kf1!)
    pivot.rotation.z = -0.36;
    pivot.rotation.x = 0.22;

    var barrelMat = new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.35, metalness: 0.4 });
    var redRingMat = new THREE.MeshStandardMaterial({ color: '#e03124', roughness: 0.4 });
    var nibMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.36, 14), nibMat);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.18;

    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.65, 16), barrelMat);
    grip.position.y = 0.68;
    grip.castShadow = true;

    var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.11, 16), redRingMat);
    ring.position.y = 1.05;

    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.072, 2.8, 16), barrelMat);
    body.position.y = 2.5;
    body.castShadow = true;

    // Subtle nib glow halo on blueprint
    var glow = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.22, 20),
      new THREE.MeshBasicMaterial({ color: '#fff8d6', transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI * 0.5;
    glow.position.y = 0.015;

    pivot.add(tip, grip, ring, body);
    g.add(pivot, glow);
    g.visible = false;
    return g;
  }

  function buildStation(THREE, card, idx, coord, geos) {
    var root = new THREE.Group();
    root.position.set(coord.x, 0, coord.z);

    // 1) Flat Blueprint CAD Footprint + Double-Bordered Title Block Decal
    var decalTex = makeStationFloorDecalTexture(THREE, card);
    B.disposables.push(decalTex);
    var floorDecal = new THREE.Mesh(
      geos.floorPlane,
      new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false })
    );
    floorDecal.rotation.x = -Math.PI * 0.5;
    floorDecal.position.set(0.12, 0.008, 0.72);
    root.add(floorDecal);

    // 2) Turntable Pivot for 3D Card Monument (positioned over the CAD footprint at z = -0.45)
    var monument = new THREE.Group();
    monument.position.set(-0.15, 0, -0.42);
    root.add(monument);

    // ---- Solid Full-Color 3D Dimensional Card Group ----
    var solidGroup = new THREE.Group();
    var clayMat = new THREE.MeshStandardMaterial({ color: '#e6dbc5', roughness: 0.72, metalness: 0.02 });
    var plinthMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.52, metalness: 0.18 });
    var bezelMat = new THREE.MeshStandardMaterial({ color: card.bezel, roughness: 0.36, metalness: 0.12 });
    var texPair = makeCardFaceTextures(THREE, card, null);
    var ctaTex = makeButtonLabelTexture(THREE, card.cta, '#312b78', '#ffffff', null);
    var tagTex = makeButtonLabelTexture(THREE, card.sideTag, '#191d22', '#4ade80', '#34d399');
    B.disposables.push(clayMat, plinthMat, bezelMat, texPair.artTex, texPair.bodyTex, ctaTex, tagTex);

    var bodyMat = new THREE.MeshStandardMaterial({ map: texPair.bodyTex, roughness: 0.55, metalness: 0.02 });
    var creamSlabMat = new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: 0.5, metalness: 0.02 });
    var artMat = new THREE.MeshStandardMaterial({ map: texPair.artTex, roughness: 0.42, metalness: 0.04 });
    var ctaSlabMat = new THREE.MeshStandardMaterial({ color: '#312b78', roughness: 0.4, metalness: 0.08 });
    var ctaFaceMat = new THREE.MeshBasicMaterial({ map: ctaTex });
    var postMat = new THREE.MeshStandardMaterial({ color: '#d93829', roughness: 0.38, metalness: 0.15 });
    var darkCaseMat = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.48, metalness: 0.2 });
    var tagFaceMat = new THREE.MeshBasicMaterial({ map: tagTex });
    B.disposables.push(bodyMat, creamSlabMat, artMat, ctaSlabMat, ctaFaceMat, postMat, darkCaseMat, tagFaceMat);

    // Sleek flat architectural plinth base (2.72 wide x 0.22 tall x 1.38 deep)
    var plinth = new THREE.Mesh(geos.plinth, plinthMat);
    plinth.rotation.x = Math.PI * 0.5;
    plinth.position.set(0.12, 0.11, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    solidGroup.add(plinth);

    // Slightly angled chunky 3D Dimensional Card assembly sitting cleanly ON TOP of plinth
    var cardAssembly = new THREE.Group();
    cardAssembly.position.set(-0.22, 1.48, 0.02);
    cardAssembly.rotation.y = 0.13; // 3/4 architectural presentation angle matching v4_kf2!
    cardAssembly.rotation.x = -0.05;

    var bezelMesh = new THREE.Mesh(geos.bezel, bezelMat);
    bezelMesh.castShadow = true;
    bezelMesh.receiveShadow = true;
    cardAssembly.add(bezelMesh);

    var bodyPlate = new THREE.Mesh(geos.bodyPlate, bodyMat);
    bodyPlate.position.z = 0.123;
    cardAssembly.add(bodyPlate);

    // Back plate so rotating the card looks finished from every angle
    var backPlate = new THREE.Mesh(geos.bodyPlate, bodyMat);
    backPlate.rotation.y = Math.PI;
    backPlate.position.z = -0.123;
    cardAssembly.add(backPlate);

    // Physically raised 3D Artwork Tile + crisp [0,1] UV PlaneGeometry face!
    var artTile = new THREE.Mesh(geos.artTile, creamSlabMat);
    artTile.position.set(0, 0.54, 0.148);
    artTile.castShadow = true;
    var artFaceMesh = new THREE.Mesh(geos.artFace, artMat);
    artFaceMesh.position.set(0, 0.54, 0.186);
    cardAssembly.add(artTile, artFaceMesh);

    // Physically extruded 3D CTA Pill Button + crisp [0,1] UV label ("Book now" / "Open Card")!
    var ctaPill = new THREE.Mesh(geos.ctaPill, ctaSlabMat);
    ctaPill.position.set(0.0, -0.82, 0.150);
    ctaPill.castShadow = true;
    var ctaFaceMesh = new THREE.Mesh(geos.ctaFace, ctaFaceMat);
    ctaFaceMesh.position.set(0.0, -0.82, 0.188);
    cardAssembly.add(ctaPill, ctaFaceMesh);

    solidGroup.add(cardAssembly);

    // Tactile Side Post + Swinging 3D Signpost Tag Arm on right of plinth (matching v4_kf2!)
    var sidePostGroup = new THREE.Group();
    sidePostGroup.position.set(1.04, 0.22, 0.06);
    var postMesh = new THREE.Mesh(geos.post, postMat);
    postMesh.position.y = 0.59;
    postMesh.castShadow = true;
    var capMesh = new THREE.Mesh(geos.postCap, postMat);
    capMesh.position.y = 1.20;
    sidePostGroup.add(postMesh, capMesh);

    var swingArm = new THREE.Group();
    swingArm.position.y = 0.72;
    var armMesh = new THREE.Mesh(geos.armBar, postMat);
    armMesh.position.x = 0.24;
    var tagBox = new THREE.Mesh(geos.tagBox, darkCaseMat);
    tagBox.position.set(0.72, -0.02, 0);
    tagBox.castShadow = true;
    var tagFront = new THREE.Mesh(geos.tagFace, tagFaceMat);
    tagFront.position.set(0.72, -0.02, 0.058);
    var tagBack = new THREE.Mesh(geos.tagFace, tagFaceMat);
    tagBack.rotation.y = Math.PI;
    tagBack.position.set(0.72, -0.02, -0.058);
    swingArm.add(armMesh, tagBox, tagFront, tagBack);
    sidePostGroup.add(swingArm);
    solidGroup.add(sidePostGroup);

    monument.add(solidGroup);

    // Remember original materials so Phase 3 (Clay Maquette) -> Phase 4 (Full Color) swaps cleanly!
    var coloredMeshes = [
      { m: plinth, orig: plinthMat },
      { m: bezelMesh, orig: bezelMat },
      { m: bodyPlate, orig: bodyMat },
      { m: backPlate, orig: bodyMat },
      { m: artTile, orig: creamSlabMat },
      { m: artFaceMesh, orig: artMat },
      { m: ctaPill, orig: ctaSlabMat },
      { m: postMesh, orig: postMat },
      { m: capMesh, orig: postMat },
      { m: armMesh, orig: postMat },
      { m: tagBox, orig: darkCaseMat }
    ];

    // ---- Glowing 3D White Holographic Wireframe Rig (Phase 1 & Phase 2!) ----
    var wireGroup = new THREE.Group();
    var wireLineMat = new THREE.LineBasicMaterial({ color: '#f2f9ff', transparent: true, opacity: 0.92 });
    var wireGhostMat = new THREE.MeshBasicMaterial({
      color: '#bfe3ff',
      transparent: true,
      opacity: 0.11,
      depthWrite: false
    });
    B.disposables.push(wireLineMat, wireGhostMat);

    function addWirePart(geo, pos, rot) {
      var edges = new THREE.EdgesGeometry(geo, 22);
      B.disposables.push(edges);
      var ls = new THREE.LineSegments(edges, wireLineMat);
      var gh = new THREE.Mesh(geo, wireGhostMat);
      if (pos) { ls.position.copy(pos); gh.position.copy(pos); }
      if (rot) { ls.rotation.copy(rot); gh.rotation.copy(rot); }
      wireGroup.add(ls, gh);
    }

    addWirePart(geos.plinth, plinth.position, plinth.rotation);
    var wCard = new THREE.Group();
    wCard.position.copy(cardAssembly.position);
    wCard.rotation.copy(cardAssembly.rotation);
    var eBezel = new THREE.EdgesGeometry(geos.bezel, 22);
    var eArt = new THREE.EdgesGeometry(geos.artTile, 22);
    var eCta = new THREE.EdgesGeometry(geos.ctaPill, 22);
    B.disposables.push(eBezel, eArt, eCta);
    wCard.add(new THREE.LineSegments(eBezel, wireLineMat), new THREE.Mesh(geos.bezel, wireGhostMat));
    var wArt = new THREE.LineSegments(eArt, wireLineMat); wArt.position.copy(artTile.position);
    var wCta = new THREE.LineSegments(eCta, wireLineMat); wCta.position.copy(ctaPill.position);
    wCard.add(wArt, wCta);
    wireGroup.add(wCard);

    var eTag = new THREE.EdgesGeometry(geos.tagBox, 22);
    B.disposables.push(eTag);
    var wTag = new THREE.LineSegments(eTag, wireLineMat);
    wTag.position.set(1.94, 0.96, 0.06);
    wireGroup.add(wTag);

    monument.add(wireGroup);

    // Async load cover image or cloud photo onto the 3D card's raised artwork tile!
    function upgradeImg(url) {
      if (!url) return;
      var img = new Image();
      if (!/^data:|^blob:/i.test(url)) img.crossOrigin = 'anonymous';
      img.onload = function () {
        if (!overlay) return;
        var updated = makeCardFaceTextures(THREE, card, img);
        artMat.map = updated.artTex;
        artMat.needsUpdate = true;
        bodyMat.map = updated.bodyTex;
        bodyMat.needsUpdate = true;
        B.disposables.push(updated.artTex, updated.bodyTex);
      };
      img.src = url;
    }
    if (card.thumb) upgradeImg(card.thumb);
    if (card.asset && window.MinestImageViews && window.MinestImageViews.cloudAsset) {
      window.MinestImageViews.cloudAsset(card.asset, false).then(function (u) {
        if (u) upgradeImg(u);
      }).catch(function () {});
    }

    return {
      idx: idx,
      card: card,
      coord: coord,
      root: root,
      monument: monument,
      solidGroup: solidGroup,
      cardAssembly: cardAssembly,
      swingArm: swingArm,
      tagFront: tagFront,
      tagBack: tagBack,
      ctaFaceMesh: ctaFaceMesh,
      wireGroup: wireGroup,
      wireLineMat: wireLineMat,
      wireGhostMat: wireGhostMat,
      clayMat: clayMat,
      coloredMeshes: coloredMeshes,
      hitMesh: bezelMesh,
      animProgress: idx === B.activeIdx ? 0.01 : (idx < B.activeIdx ? 1.0 : 0.0),
      targetProgress: idx <= B.activeIdx ? 1.0 : 0.0,
      isClay: false
    };
  }

  // =========================================================================
  // 4-Phase Pop-Up Choreographer (Pen -> 3D Wireframe -> Clay -> Full Color 3D Card!)
  // =========================================================================
  function applyStationPhase(st, p, timeSec) {
    // p in [0, 1]
    if (p <= 0.005) {
      // Unbuilt blueprint station: only flat 2D schematic on blueprint is visible!
      st.wireGroup.visible = false;
      st.solidGroup.visible = false;
      return;
    }

    // Phase 1 & 2 (0.0 -> 0.62): Wireframe extrudes from flat (0.02) to full 3D height (1.0)
    if (p < 0.68) {
      st.wireGroup.visible = true;
      var extrudeT = smoothstep(0.14, 0.50, p);
      var wireScaleY = 0.02 + 0.98 * springOut(extrudeT);
      st.wireGroup.scale.set(1, wireScaleY, 1);
      var fadeOut = p > 0.50 ? (1 - smoothstep(0.50, 0.68, p)) : smoothstep(0.0, 0.12, p);
      st.wireLineMat.opacity = 0.95 * fadeOut;
      st.wireGhostMat.opacity = 0.13 * fadeOut;
    } else {
      st.wireGroup.visible = false;
    }

    // Phase 3 (0.48 -> 0.74): Ivory Clay Maquette -> Phase 4 (0.74 -> 1.0): Full-Color 3D Card!
    if (p >= 0.48) {
      st.solidGroup.visible = true;
      var solidRise = springOut(smoothstep(0.48, 0.78, p));
      var colorPop = p >= 0.74 ? (1 + 0.045 * Math.sin(clamp((p - 0.74) / 0.26, 0, 1) * Math.PI)) : 1;
      st.solidGroup.scale.set(colorPop, Math.max(0.05, solidRise * colorPop), colorPop);

      var wantClay = p < 0.74;
      if (st.isClay !== wantClay) {
        st.isClay = wantClay;
        for (var i = 0; i < st.coloredMeshes.length; i++) {
          var cm = st.coloredMeshes[i];
          cm.m.material = wantClay ? st.clayMat : cm.orig;
        }
        st.tagFront.visible = !wantClay;
        st.tagBack.visible = !wantClay;
        st.ctaFaceMesh.visible = !wantClay;
      }

      // Swinging 3D side tag arm pops open from -85° -> 0° during Phase 4!
      var armT = springOut(smoothstep(0.68, 0.98, p));
      st.swingArm.rotation.y = lerp(-1.45, -0.15, armT);

      // Gentle breathing float when settled on active station
      if (p >= 0.99 && st.idx === B.activeIdx) {
        st.cardAssembly.position.y = 1.48 + Math.sin(timeSec * 2.1) * 0.025;
      } else {
        st.cardAssembly.position.y = 1.48;
      }
    } else {
      st.solidGroup.visible = false;
    }
  }

  function updateDraftingPen(activeSt, p) {
    if (!B.penGroup || !activeSt) return;
    // Drafting pen sketches during p in [0.02, 0.30] and lifts cleanly away by 0.34!
    if (p > 0.01 && p < 0.34) {
      B.penGroup.visible = true;
      var sketchT = p / 0.34;
      var lift = sketchT > 0.72 ? Math.pow((sketchT - 0.72) / 0.28, 2) * 3.2 : 0;
      var sx = activeSt.coord.x + Math.sin(sketchT * Math.PI * 3.5) * 0.85 + 0.35;
      var sz = activeSt.coord.z - 0.35 + Math.cos(sketchT * Math.PI * 2.5) * 0.45;
      B.penGroup.position.set(sx, lift, sz);
    } else {
      B.penGroup.visible = false;
    }
  }

  // =========================================================================
  // Render Loop, Station Navigation & Interactive 3D Turntable Inspection
  // =========================================================================
  function goToStation(idx, replayPop) {
    if (!B.stations.length) return;
    var n = B.stations.length;
    idx = ((idx % n) + n) % n;
    B.activeIdx = idx;
    B.tourHoldElapsed = 0;
    B.inspectYawTarget = 0;
    B.inspectPitchTarget = 0;

    B.stations.forEach(function (st, i) {
      if (i === idx) {
        if (replayPop || st.animProgress < 0.85) {
          st.animProgress = 0.01;
        }
        st.targetProgress = 1.0;
      } else if (i < idx) {
        // Keep previously visited stations popped up on the blueprint table like in Video 4!
        st.targetProgress = 1.0;
        if (st.animProgress < 1.0) st.animProgress = 1.0;
      } else {
        // Upcoming stations wait as crisp flat CAD schematics until camera glides to them!
        st.targetProgress = 0.0;
        st.animProgress = 0.0;
      }
    });
    updateHudLabels();
    haptic('selection');
  }

  function stepFrame(ts) {
    if (!overlay || !B.renderer || !B.scene || !B.camera) return;
    var dt = B.lastTs ? Math.min(0.05, (ts - B.lastTs) / 1000) : 1 / 60;
    B.lastTs = ts;
    var d60 = dt * 60;
    var timeSec = ts * 0.001;

    var activeSt = B.stations[B.activeIdx];
    if (activeSt) {
      // Camera framing matched 1:1 to v4_kf2:
      // Top 16% shows sunlit studio wall + wooden desk + rolled blueprint tubes;
      // Middle shows full unclipped 3D Card Monument + SHIP IT arm;
      // Bottom shows full unclipped double-bordered Title Block + white dashed route!
      var aspect = B.vw / Math.max(1, B.vh);
      var narrowScale = aspect < 0.82 ? (0.82 / Math.max(0.45, aspect)) * 0.94 : 1.0;
      var tx = activeSt.coord.x + 0.16;
      var ty = 4.85 * narrowScale;
      var tz = activeSt.coord.z + 8.65 * narrowScale;

      var camFollow = 1 - Math.pow(0.86, d60);
      B.camPos.x = lerp(B.camPos.x, tx, camFollow);
      B.camPos.y = lerp(B.camPos.y, ty, camFollow);
      B.camPos.z = lerp(B.camPos.z, tz, camFollow);

      var lx = activeSt.coord.x + 0.08;
      var ly = 0.72;
      var lz = activeSt.coord.z + 0.18;
      B.camLook.x = lerp(B.camLook.x, lx, camFollow);
      B.camLook.y = lerp(B.camLook.y, ly, camFollow);
      B.camLook.z = lerp(B.camLook.z, lz, camFollow);

      B.camera.position.set(B.camPos.x, B.camPos.y, B.camPos.z);
      B.camera.lookAt(B.camLook.x, B.camLook.y, B.camLook.z);

      // Keep studio props subtly parallax-anchored near current camera X so desk rolls stay in upper-right!
      if (B.studioPropsGroup) {
        B.studioPropsGroup.position.x = B.camLook.x * 0.92;
      }

      // Keep directional shadow frustum centered on active station for razor-sharp shadows
      if (B.keyLight) {
        B.keyLight.position.set(B.camLook.x - 5.5, 11.5, B.camLook.z + 6.5);
        B.keyLight.target.position.set(B.camLook.x, 0, B.camLook.z);
      }

      // Advance active station's 4-phase pop-up once camera approaches within range (unless ?phase=... locked)
      var camDistToTarget = Math.hypot(B.camPos.x - tx, B.camPos.z - tz);
      if (!B.lockedPhase && camDistToTarget < 3.2 && activeSt.animProgress < 1.0) {
        activeSt.animProgress = Math.min(1.0, activeSt.animProgress + dt / 1.12);
      }

      // Interactive 3D turntable rotation on active monument
      B.inspectYaw = lerp(B.inspectYaw, B.inspectYawTarget, 1 - Math.pow(0.82, d60));
      B.inspectPitch = lerp(B.inspectPitch, B.inspectPitchTarget, 1 - Math.pow(0.82, d60));
      activeSt.monument.rotation.y = B.inspectYaw;
      activeSt.monument.rotation.x = B.inspectPitch;

      updateDraftingPen(activeSt, activeSt.animProgress);

      // Auto-Tour: hold for 2.1s after full pop-up, then glide along dashed blueprint route to next station!
      if (B.autoTour && activeSt.animProgress >= 1.0 && B.stations.length > 1) {
        B.tourHoldElapsed += dt;
        if (B.tourHoldElapsed >= 2.25) {
          goToStation(B.activeIdx + 1, true);
        }
      }
    }

    for (var i = 0; i < B.stations.length; i++) {
      var st = B.stations[i];
      if (i !== B.activeIdx) {
        st.monument.rotation.y = lerp(st.monument.rotation.y, 0, 0.12);
        st.monument.rotation.x = lerp(st.monument.rotation.x, 0, 0.12);
      }
      applyStationPhase(st, st.animProgress, timeSec);
    }

    B.renderer.render(B.scene, B.camera);
    rafId = requestAnimationFrame(stepFrame);
  }

  function resizeRenderer() {
    if (!overlay || !B.renderer || !B.camera) return;
    B.vw = overlay.clientWidth || window.innerWidth || 393;
    B.vh = overlay.clientHeight || window.innerHeight || 852;
    B.camera.aspect = B.vw / Math.max(1, B.vh);
    B.camera.updateProjectionMatrix();
    B.renderer.setSize(B.vw, B.vh, false);
  }

  function handleTap(clientX, clientY) {
    var THREE = window.THREE;
    if (!THREE || !B.camera || !B.stations.length) return;
    var rect = overlay.getBoundingClientRect();
    var ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    var ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, B.camera);

    var hitTargets = B.stations.map(function (st) { return st.hitMesh; });
    var hits = ray.intersectObjects(hitTargets, false);
    if (hits.length) {
      var hitMesh = hits[0].object;
      var stHit = B.stations.find(function (st) { return st.hitMesh === hitMesh; });
      if (stHit) {
        if (stHit.idx !== B.activeIdx) {
          B.autoTour = false;
          goToStation(stHit.idx, true);
          return;
        }
        // Tapped active 3D Card -> open Minest native Card Detail Modal (or replay pop in Demo mode!)
        if (stHit.card.isDemo) {
          stHit.animProgress = 0.01;
          B.tourHoldElapsed = 0;
          showHint('Replaying 4-Phase Blueprint Pop-Up · Tap top-left for Board cards');
          return;
        }
        try {
          var df = document.querySelector('[data-duo-full]');
          if (df && df.offsetParent !== null) df.click();
        } catch (e) {}
        var b = getBoard();
        if (b && window.MinestAI) {
          haptic('medium');
          if (window.MinestAI.openCardIn && stHit.card.columnId) {
            window.MinestAI.openCardIn(b.id, stHit.card.columnId, stHit.card.id);
          } else if (window.MinestAI.openCard) {
            window.MinestAI.openCard(stHit.card.id);
          }
        }
        return;
      }
    }
    // Tapping blueprint floor replays or advances station
    goToStation(B.activeIdx + 1, true);
  }

  function bindInput(el) {
    var down = false, sx = 0, sy = 0, lx = 0, ly = 0, moved = 0;
    var wheelLock = 0;

    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.mhc-hud')) return;
      down = true;
      sx = lx = e.clientX;
      sy = ly = e.clientY;
      moved = 0;
      el.classList.add('mhc-touching');
    });

    window.addEventListener('pointermove', function (e) {
      if (!down || !overlay) return;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.hypot(dx, dy);

      // Live 3D turntable inspection tilt on the popped-up 3D Card!
      B.inspectYawTarget = clamp(B.inspectYawTarget + dx * 0.009, -0.78, 0.78);
      B.inspectPitchTarget = clamp(B.inspectPitchTarget + dy * 0.005, -0.32, 0.32);
    });

    function up(e) {
      if (!down) return;
      down = false;
      if (overlay) overlay.classList.remove('mhc-touching');
      wakeHud();

      var totalDx = (e.clientX || lx) - sx;
      var totalDy = (e.clientY || ly) - sy;
      if (moved < 9) {
        handleTap(sx, sy);
      } else if (Math.hypot(totalDx, totalDy) > 68 && Math.abs(totalDy) > Math.abs(totalDx) * 1.15) {
        // Vertical swipe glides along the blueprint path to next/previous station!
        B.autoTour = false;
        goToStation(B.activeIdx + (totalDy < 0 ? 1 : -1), true);
      } else {
        // Spring 3D card gently back toward resting presentation angle
        setTimeout(function () {
          B.inspectYawTarget *= 0.25;
          B.inspectPitchTarget = 0;
        }, 260);
      }
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      e.stopPropagation();
      wakeHud();
      var now = performance.now();
      if (now < wheelLock || Math.abs(e.deltaY) < 12) return;
      wheelLock = now + 420;
      B.autoTour = false;
      goToStation(B.activeIdx + (e.deltaY > 0 ? 1 : -1), true);
    }, { passive: false });
  }

  function onKey(e) {
    if (!overlay || document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      B.autoTour = false;
      goToStation(B.activeIdx + 1, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      B.autoTour = false;
      goToStation(B.activeIdx - 1, true);
    } else if (e.key === ' ') {
      e.preventDefault();
      B.autoTour = !B.autoTour;
      B.tourHoldElapsed = 0;
      updateHudLabels();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      goToStation(B.activeIdx, true);
    }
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

  function updateHudLabels() {
    if (!listBtnEl || !tourBtnEl) return;
    tourBtnEl.textContent = B.autoTour ? ('Tour ' + (B.activeIdx + 1) + '/' + B.cards.length) : ('Card ' + (B.activeIdx + 1) + '/' + B.cards.length);
    if (B.useDemo || (B.cards[0] && B.cards[0].isDemo)) {
      listBtnEl.textContent = 'Demo · ' + B.cards.length;
      return;
    }
    var b = getBoard();
    var lbl = 'All';
    if (b && B.scopeListId !== 'all' && B.scopeListId !== '__auto__') {
      var col = (b.columns || []).find(function (c) { return String(c.id) === String(B.scopeListId); });
      if (col) lbl = plain(col.title) || 'List';
    }
    listBtnEl.textContent = (lbl.length > 9 ? lbl.slice(0, 9) + '…' : lbl) + ' · ' + B.cards.length;
  }

  function cycleList() {
    if (window.MinestBoardBridge && listBtnEl) {
      window.MinestBoardBridge.openPicker(listBtnEl, {
        useDemo: B.useDemo,
        scopeListId: B.scopeListId,
        onChange: function (st) {
          B.useDemo = st.useDemo;
          B.scopeListId = st.scopeListId;
          B.cards = collectCards();
          B.activeIdx = 0;
          if (window.THREE && B.renderer) {
            buildScene(window.THREE);
            goToStation(0, true);
          }
          updateHudLabels();
        }
      });
      return;
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns) || !b.columns.length) {
      B.useDemo = !B.useDemo;
    } else {
      var opts = ['all'].concat(b.columns.filter(function (c) { return c.cards && c.cards.length; }).map(function (c) { return String(c.id); })).concat(['__demo__']);
      var cur = B.useDemo ? '__demo__' : (B.scopeListId === '__auto__' ? 'all' : String(B.scopeListId));
      var nxt = opts[(opts.indexOf(cur) + 1) % opts.length];
      if (nxt === '__demo__') B.useDemo = true;
      else { B.useDemo = false; B.scopeListId = nxt; }
    }
    haptic('light');
    B.cards = collectCards();
    B.activeIdx = 0;
    if (window.THREE) {
      buildScene(window.THREE);
      var c0 = stationCoords(0);
      B.camPos = { x: c0.x + 0.15, y: 5.8, z: c0.z + 6.5 };
      B.camLook = { x: c0.x, y: 0.58, z: c0.z + 0.52 };
      goToStation(0, true);
    }
    updateHudLabels();
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo && window.THREE) {
        var keepIdx = B.activeIdx;
        B.cards = collectCards();
        buildScene(window.THREE);
        goToStation(Math.min(keepIdx, B.cards.length - 1), false);
      }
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
      b.className = 'mhc-seg-btn' + (m[0] === 'blueprint' ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === 'blueprint'));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'blueprint') return;
        var dNow = B.useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: dNow });
        else if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dNow });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: dNow });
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
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    B.useDemo = !!opts.demo;
    B.scopeListId = opts.listId || '__auto__';
    B.autoTour = opts.autoTour !== false;
    B.activeIdx = typeof opts.index === 'number' ? opts.index : 0;
    B.tourHoldElapsed = 0;
    B.inspectYaw = B.inspectYawTarget = 0;
    B.inspectPitch = B.inspectPitchTarget = 0;
    B.lastTs = 0;
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mbp-stage-root';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Blueprint 3D Pop-Up Cards');

    hudEl = document.createElement('header');
    hudEl.className = 'mhc-hud';

    var leftG = document.createElement('div');
    leftG.className = 'mhc-hud-group';
    listBtnEl = document.createElement('button');
    listBtnEl.type = 'button';
    listBtnEl.className = 'mhc-pill-btn';
    listBtnEl.setAttribute('aria-label', 'Switch card list');
    listBtnEl.addEventListener('click', function (e) { e.stopPropagation(); wakeHud(); cycleList(); });
    leftG.appendChild(listBtnEl);

    var midG = buildModeSwitchPill();

    var rightG = document.createElement('div');
    rightG.className = 'mhc-hud-group';
    tourBtnEl = document.createElement('button');
    tourBtnEl.type = 'button';
    tourBtnEl.className = 'mhc-pill-btn';
    tourBtnEl.title = 'Tap to toggle Auto-Tour across blueprint stations';
    tourBtnEl.setAttribute('aria-label', 'Toggle Blueprint Auto-Tour');
    tourBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeHud();
      B.autoTour = !B.autoTour;
      B.tourHoldElapsed = 0;
      if (B.autoTour) goToStation(B.activeIdx, true);
      updateHudLabels();
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close Blueprint Cards');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });

    rightG.appendChild(tourBtnEl);
    rightG.appendChild(closeBtn);

    hudEl.appendChild(leftG);
    hudEl.appendChild(midG);
    hudEl.appendChild(rightG);

    hintEl = document.createElement('div');
    hintEl.className = 'mhc-hint';

    overlay.appendChild(hudEl);
    overlay.appendChild(hintEl);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    B.cards = collectCards();
    updateHudLabels();

    ensureThree(function (THREE) {
      if (!overlay) return;
      B.vw = overlay.clientWidth || window.innerWidth || 393;
      B.vh = overlay.clientHeight || window.innerHeight || 852;

      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(B.vw, B.vh, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
      else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.domElement.className = 'mpc-canvas';
      overlay.insertBefore(renderer.domElement, hudEl);
      B.renderer = renderer;

      B.camera = new THREE.PerspectiveCamera(36, B.vw / Math.max(1, B.vh), 0.2, 60);

      buildScene(THREE);
      var cInit = stationCoords(B.activeIdx);
      B.camPos = { x: cInit.x - 1.2, y: 6.2, z: cInit.z + 7.2 };
      B.camLook = { x: cInit.x, y: 0.58, z: cInit.z + 0.52 };
      goToStation(B.activeIdx, true);

      // Allow deterministic ?phase=0..1 override for instant inspection / testing
      var sp = new URLSearchParams(location.search);
      var ph = parseFloat(sp.get('phase') || '');
      if (Number.isFinite(ph) && B.stations[B.activeIdx]) {
        B.autoTour = false;
        B.lockedPhase = true;
        B.stations[B.activeIdx].animProgress = clamp(ph, 0, 1);
        var asp0 = B.vw / Math.max(1, B.vh);
        var ns0 = asp0 < 0.82 ? (0.82 / Math.max(0.45, asp0)) * 0.94 : 1.0;
        B.camPos = { x: cInit.x + 0.16, y: 4.85 * ns0, z: cInit.z + 8.65 * ns0 };
      } else {
        B.lockedPhase = false;
      }

      bindInput(overlay);
      window.addEventListener('resize', resizeRenderer);
      window.addEventListener('keydown', onKey, true);
      modalTimer = setInterval(checkModal, 180);
      if (window.MinestBoardBridge) {
        unsubBridge = window.MinestBoardBridge.subscribe(function () {
          if (!overlay || B.useDemo || !window.THREE || !B.renderer) return;
          var keepIdx = B.activeIdx;
          B.cards = collectCards();
          buildScene(window.THREE);
          goToStation(Math.min(keepIdx, Math.max(0, B.cards.length - 1)), false);
          updateHudLabels();
        });
      }

      requestAnimationFrame(function () {
        if (overlay) overlay.classList.add('mhc-entered');
      });
      wakeHud();
      showHint('Swipe up/down for next station · Drag card to inspect in 3D');
      rafId = requestAnimationFrame(stepFrame);
    });

    haptic('light');
  }

  function close(immediate) {
    if (!overlay) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
    clearTimeout(idleTimer);
    clearInterval(modalTimer);
    if (unsubBridge) { unsubBridge(); unsubBridge = null; }
    if (window.MinestBoardBridge) window.MinestBoardBridge.closePicker();
    window.removeEventListener('resize', resizeRenderer);
    window.removeEventListener('keydown', onKey, true);

    B.disposables.forEach(function (d) { if (d && d.dispose) d.dispose(); });
    B.disposables = [];
    if (B.renderer) {
      try { B.renderer.dispose(); } catch (e) {}
      B.renderer = null;
    }
    B.scene = B.camera = B.penGroup = B.routeGroup = null;
    B.stations = [];

    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');
    var el = overlay;
    overlay = hudEl = listBtnEl = tourBtnEl = hintEl = null;

    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestBlueprintCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    goTo: function (idx, replay) { B.autoTour = false; goToStation(idx, replay !== false); },
    setPhase: function (p) {
      B.autoTour = false;
      if (B.stations[B.activeIdx]) B.stations[B.activeIdx].animProgress = clamp(p, 0, 1);
    },
    isOpen: function () { return !!overlay; },
    state: function () {
      var st = B.stations[B.activeIdx];
      return { open: !!overlay, index: B.activeIdx, phase: st ? st.animProgress : 0, count: B.cards.length, autoTour: B.autoTour };
    },
    version: '1.0.0'
  };
})();
