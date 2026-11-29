/* Minest Effect #6: "Popbook" — 3D Crayon Accordion Pop-Up Sketchbook Cards (popbook-cards.js)
 * Faithful Three.js 3D studio replication of the reference video:
 *  - Warm sunlit wooden desk with Shoji lattice backdrop, diagonal window-mullion light dapples,
 *    sky-blue ceramic mugs holding sharpened colored pencils, yellow wax-crayon caddy & loose desk crayons
 *  - Continuous royal-blue hardcover accordion (Leporello) sketchbook with cold-press paper pages:
 *      1) Flat uncolored state: black-ink sketch printed on paper + hollow white bubble-letter title
 *      2) 3D Rainbow Wax Crayon swoops in & scribbles across the page, filling the bubble title with grainy crayon pigment
 *      3) 3–4 staggered die-cut cardstock layers (with thick white scissor-cut margins, wax-crayon stipple grain,
 *         live micro-animations & silhouette cast shadows) hinge & spring upright from the page!
 *  - Supports both live Minest Board Cards (?mode=popbook) and all 10 iconic scenes from the video (?mode=popbook&demo=1),
 *    plus interactive swipe/wheel/arrow navigation, Auto-Tour camera pan, Replay Crayon button & Card Detail Modal!
 */
(function () {
  'use strict';
  if (window.MinestPopbookCards) return;

  var PAGE_W = 3.56;
  var PAGE_D = 3.82;

  // All 10 iconic scenes from the reference video!
  var DEMO_SCENES = [
    {
      id: 'pb-hyperframes',
      title: 'HyperFrames',
      titleColor: '#dc221a',
      sub1: 'make and remake any',
      sub2: 'video with Claude',
      slug: 'heygen-com/hyperframes',
      sceneKind: 'hyperframes'
    },
    {
      id: 'pb-anidoodle',
      title: 'anidoodle',
      titleColor: '#1d58c8',
      sub1: 'doodles, loops and',
      sub2: 'art, written as code',
      slug: 'alexgreensh/anidoodle',
      sceneKind: 'anidoodle'
    },
    {
      id: 'pb-remotion',
      title: 'Remotion',
      titleColor: '#d91e18',
      sub1: 'make videos',
      sub2: 'with React code',
      slug: 'remotion-dev/remotion',
      sceneKind: 'remotion'
    },
    {
      id: 'pb-unslop',
      title: 'unslop',
      titleColor: '#1e7b2c',
      sub1: 'turns AI-looking',
      sub2: 'UI into real design',
      slug: 'heydamir/unslop',
      sceneKind: 'unslop'
    },
    {
      id: 'pb-threejs',
      title: 'Three.js',
      titleColor: '#2b1684',
      sub1: 'real 3D in any browser',
      sub2: '',
      slug: 'mrdoob/three.js',
      sceneKind: 'threejs'
    },
    {
      id: 'pb-excalidraw',
      title: 'Excalidraw',
      titleColor: '#16289c',
      sub1: 'hand-drawn diagrams',
      sub2: 'and wireframes',
      slug: 'excalidraw/excalidraw',
      sceneKind: 'excalidraw'
    },
    {
      id: 'pb-lottie',
      title: 'Lottie',
      titleColor: '#d81658',
      sub1: 'After Effects animations,',
      sub2: 'live on the web',
      slug: 'airbnb/lottie-web',
      sceneKind: 'lottie'
    },
    {
      id: 'pb-blender',
      title: 'Blender MCP',
      titleColor: '#186b42',
      sub1: 'Claude drives',
      sub2: 'Blender, whole scenes',
      slug: 'ahujasid/mcp-for-blender',
      sceneKind: 'blender'
    },
    {
      id: 'pb-mgstyles',
      title: 'mg-styles-15',
      titleColor: '#dc241c',
      sub1: '15 motion styles,',
      sub2: 'each from one prompt',
      slug: 'Vincentwei1021/mg-styles-15',
      sceneKind: 'mgstyles'
    },
    {
      id: 'pb-papercraft',
      title: 'papercraft',
      titleColor: '#1f7a28',
      sub1: 'handcrafted pop-up',
      sub2: 'paper scenes from code',
      slug: 'xikhar/papercraft',
      sceneKind: 'papercraft'
    }
  ];

  var TITLE_PALETTE = ['#dc221a', '#1d58c8', '#1e7b2c', '#d81658', '#2b1684', '#186b42', '#d95b16'];

  var overlay = null;
  var stageHost = null;
  var hudSourceBtn = null;
  var hudTourBtn = null;
  var bottomBar = null;
  var rafId = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;
  var gestureCleanup = null;
  var crayonTileCache = new Map();

  var P = {
    useDemo: false,
    scopeListId: '__auto__',
    items: [],
    activeIdx: 0,
    camX: 0,
    targetCamX: 0,
    tiltX: 0,
    tiltY: 0,
    autoTour: false,
    autoTimer: 0,
    renderer: null,
    scene: null,
    camera: null,
    crayonRig: null,
    pages: [],
    vw: 393,
    vh: 852,
    lastTs: 0
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1); return t * t * (3 - 2 * t); }
  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function haptic(k) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

  // Elastic spring ease for cardstock pop-up hinges!
  function springOut(t) {
    t = clamp(t, 0, 1);
    if (t <= 0 || t >= 1) return t;
    return 1 - Math.pow(2, -8.5 * t) * Math.cos(t * Math.PI * 2.35);
  }

  function setTexSRGB(THREE, tex) {
    if (!tex) return tex;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    else if ('encoding' in tex && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function ensureThree(cb) {
    if (window.THREE) { cb(window.THREE); return; }
    var s = document.createElement('script');
    s.src = 'vendor/three.min.js';
    s.onload = function () { if (window.THREE) cb(window.THREE); };
    document.head.appendChild(s);
  }

  function getBoard() {
    try { return window.MinestAI && window.MinestAI.board ? window.MinestAI.board() : null; } catch (e) { return null; }
  }

  var unsubBridge = null;

  function collectItems() {
    if (P.useDemo) {
      return DEMO_SCENES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }
    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(P.scopeListId);
      if (res.cards.length) {
        return res.cards.slice(0, 24).map(function (c, i) {
          var desc = c.desc || c.columnTitle || c.boardTitle;
          return {
            id: 'card-' + c.id,
            cardId: c.cardId,
            columnId: c.columnId,
            columnTitle: c.columnTitle,
            boardTitle: c.boardTitle,
            title: c.title,
            fullTitle: c.title,
            titleColor: c.hasExplicitCoverColor ? c.coverColor : TITLE_PALETTE[i % TITLE_PALETTE.length],
            coverColor: c.coverColor,
            sub1: desc.slice(0, 28),
            sub2: desc.length > 28 ? desc.slice(28, 56) : '',
            slug: c.boardTitle + ' / ' + c.columnTitle + ' · #' + (i + 1),
            sceneKind: 'minest-card',
            thumb: c.thumb,
            full: c.full,
            asset: c.asset,
            hasImage: c.hasImage,
            isDemo: false
          };
        });
      }
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) {
      return DEMO_SCENES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }
    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = P.scopeListId === '__auto__' ? 'all' : P.scopeListId;
    if (P.scopeListId === '__auto__' && hf && hf !== 'all') {
      var cm = b.columns.find(function (c) { return String(c.id) === String(hf); });
      if (cm && cm.cards && cm.cards.length >= 2) eff = hf;
    }

    var raw = [];
    if (window.MinestImageViews && window.MinestImageViews.cards) {
      raw = window.MinestImageViews.cards(b, eff, '', true);
    } else {
      b.columns.forEach(function (col) {
        if (eff !== 'all' && String(col.id) !== String(eff)) return;
        (col.cards || []).forEach(function (c) {
          raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title }));
        });
      });
    }
    if (!raw.length) {
      return DEMO_SCENES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }

    var backdropThemes = ['hills', 'meadow', 'film', 'island', 'cabin', 'cosmos'];
    return raw.slice(0, 18).map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var title = plain(c.title) || ('Card ' + (i + 1));
      var desc = plain(c.meaning || c.desc || '') || plain(c.columnTitle || b.title || 'Minest pop-up card');
      var words = desc.split(/\s+/);
      var mid = Math.ceil(words.length * 0.5);
      var s1 = words.slice(0, mid).join(' ').slice(0, 28);
      var s2 = words.slice(mid).join(' ').slice(0, 28);
      if (!s2 && desc.length > 16) {
        s1 = desc.slice(0, 18);
        s2 = desc.slice(18, 36);
      }
      var colSlug = (plain(c.columnTitle) || 'minest').toLowerCase().replace(/\s+/g, '-');
      return {
        id: 'card-' + c.id,
        cardId: String(c.id),
        columnId: c.columnId,
        columnTitle: plain(c.columnTitle) || 'Board',
        title: title.slice(0, 16),
        fullTitle: title,
        titleColor: TITLE_PALETTE[i % TITLE_PALETTE.length],
        sub1: s1 || 'handcrafted study card',
        sub2: s2 || '',
        slug: 'minest/' + colSlug + ' · #' + (i + 1),
        sceneKind: 'minest-card',
        backdropTheme: backdropThemes[i % backdropThemes.length],
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        isDemo: false
      };
    });
  }

  // =========================================================================
  // Authentic Wax-Crayon Grain Stipple Pattern & Scissor-Cut Cardstock Painter
  // =========================================================================
  function getCrayonPattern(ctx, hexColor) {
    if (!crayonTileCache.has(hexColor)) {
      var S = 96;
      var tc = document.createElement('canvas');
      tc.width = S; tc.height = S;
      var tctx = tc.getContext('2d');

      // Warm cream cold-press paper tooth peeking through wax pores
      tctx.fillStyle = '#faf8f0';
      tctx.fillRect(0, 0, S, S);

      // Rich wax pigment base with diagonal crayon stroke streaks
      tctx.fillStyle = hexColor;
      tctx.globalAlpha = 0.84;
      tctx.fillRect(0, 0, S, S);

      tctx.strokeStyle = hexColor;
      tctx.globalAlpha = 0.95;
      for (var i = -S; i < S * 2; i += 4) {
        tctx.lineWidth = 2.1 + ((i * 7) % 3) * 0.55;
        tctx.beginPath();
        tctx.moveTo(i, 0);
        tctx.lineTo(i - S * 0.65, S);
        tctx.stroke();
      }

      // Cold-press paper tooth speckles (dry wax skips tiny valleys in rough paper!)
      tctx.globalAlpha = 1;
      var seed = 1337;
      function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      for (var p = 0; p < 290; p++) {
        var px = rnd() * S, py = rnd() * S;
        var pr = 0.7 + rnd() * 1.65;
        tctx.fillStyle = rnd() > 0.22 ? '#fbf9f1' : 'rgba(0,0,0,0.12)';
        tctx.beginPath();
        tctx.arc(px, py, pr, 0, Math.PI * 2);
        tctx.fill();
      }
      crayonTileCache.set(hexColor, tc);
    }
    var pat = ctx.createPattern(crayonTileCache.get(hexColor), 'repeat');
    return pat || hexColor;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function crayonShape(ctx, pathFn, fillHex, strokeWidth) {
    ctx.save();
    pathFn();
    if (fillHex) {
      ctx.fillStyle = getCrayonPattern(ctx, fillHex);
      ctx.fill();
    }
    if (strokeWidth !== 0) {
      ctx.lineWidth = strokeWidth || 5.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1d1e22';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Wraps any transparent artwork canvas in a crisp white scissor-cut cardstock margin!
  function bakeDieCutCardstock(W, H, drawArtFn) {
    var artCv = document.createElement('canvas');
    artCv.width = W; artCv.height = H;
    var actx = artCv.getContext('2d');
    actx.lineCap = 'round';
    actx.lineJoin = 'round';
    drawArtFn(actx, W, H);

    // Build pure cream-white silhouette for scissor-cut border dilation
    var silCv = document.createElement('canvas');
    silCv.width = W; silCv.height = H;
    var sctx = silCv.getContext('2d');
    sctx.drawImage(artCv, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#fcfbf6';
    sctx.fillRect(0, 0, W, H);

    var edgeCv = document.createElement('canvas');
    edgeCv.width = W; edgeCv.height = H;
    var ectx = edgeCv.getContext('2d');
    ectx.drawImage(artCv, 0, 0);
    ectx.globalCompositeOperation = 'source-in';
    ectx.fillStyle = '#dcd5c7';
    ectx.fillRect(0, 0, W, H);

    var outCv = document.createElement('canvas');
    outCv.width = W; outCv.height = H;
    var octx = outCv.getContext('2d');

    // Subtle cardstock paper-edge thickness lip underneath
    for (var a = 0; a < 16; a++) {
      var ang = (a / 16) * Math.PI * 2;
      octx.drawImage(edgeCv, Math.cos(ang) * 14, Math.sin(ang) * 14 + 3.5);
    }
    // Crisp white scissor-cut cardstock margin around entire silhouette!
    for (var b = 0; b < 16; b++) {
      var bang = (b / 16) * Math.PI * 2;
      octx.drawImage(silCv, Math.cos(bang) * 13.5, Math.sin(bang) * 13.5);
      octx.drawImage(silCv, Math.cos(bang) * 7.0, Math.sin(bang) * 7.0);
    }
    octx.drawImage(artCv, 0, 0);
    return outCv;
  }

  // =========================================================================
  // Flat Cold-Press Paper Page Painter (Uncolored Sketch <-> Colored Bubble Title)
  // =========================================================================
  function buildPaperPageCanvas(item, colorProgress) {
    var W = 768, H = 820;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // Cold-press cream watercolor paper base
    var pg = ctx.createLinearGradient(0, 0, W, H);
    pg.addColorStop(0, '#f7f5ed');
    pg.addColorStop(0.5, '#f4f1e7');
    pg.addColorStop(1, '#ede9dc');
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper grain speckles & diagonal window-sunlight bands!
    ctx.fillStyle = 'rgba(160, 148, 125, 0.055)';
    for (var i = 0; i < 420; i++) {
      var gx = (i * 173) % W, gy = (i * 293) % H;
      ctx.fillRect(gx, gy, 2.5, 2.5);
    }
    // Soft diagonal Shoji window-frame shadow bands across the paper
    ctx.save();
    ctx.fillStyle = 'rgba(120, 106, 86, 0.055)';
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(-0.36);
    ctx.fillRect(-500, -390, 1000, 44);
    ctx.fillRect(-500, -110, 1000, 32);
    ctx.fillRect(-20, -500, 34, 1000);
    ctx.restore();

    // Left & right royal-blue accordion fold crease lines
    ctx.strokeStyle = '#2d5ab8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, 18); ctx.lineTo(2, H - 18);
    ctx.moveTo(W - 2, 18); ctx.lineTo(W - 2, H - 18);
    ctx.stroke();

    // ---- Upper Half: Flat Black-Ink Line-Art Sketch Printed Directly on the Paper! ----
    // (Visible flat before pop-up, AND remains faintly printed on the paper behind the popped-up cutouts!)
    drawFlatPageSketch(ctx, item, W);

    // ---- Lower Half: Bold Comic Bubble-Letter Title + 2-Line Subtitle + Repo/Board Slug ----
    var titleText = String(item.title || 'Minest');
    var fontSize = titleText.length > 14 ? 54 : (titleText.length > 9 ? 68 : 82);
    ctx.font = '900 ' + fontSize + 'px "Arial Rounded MT Bold", "SF Pro Rounded", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tLines = (window.MinestBoardBridge && window.MinestBoardBridge.wrapText)
      ? window.MinestBoardBridge.wrapText(ctx, titleText, W - 96, 2)
      : [titleText.slice(0, 18)];
    var tx = W * 0.5;
    var baseTy = tLines.length > 1 ? 520 : 548;

    // 1) Hollow white-filled black-outlined bubble letters (uncolored state!)
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1b1c20';
    tLines.forEach(function (ln, li) {
      var ly = baseTy + li * (fontSize + 8);
      ctx.strokeText(ln, tx, ly);
      ctx.fillStyle = '#faf8f1';
      ctx.fillText(ln, tx, ly);
    });

    // 2) Diagonal Rainbow-Crayon Color Reveal Wipe (colorProgress: 0 -> 1)!
    if (colorProgress > 0.01) {
      ctx.save();
      ctx.beginPath();
      var wipeX = lerp(40, W + 140, clamp(colorProgress, 0, 1));
      ctx.moveTo(0, baseTy - 70);
      ctx.lineTo(wipeX, baseTy - 70);
      ctx.lineTo(wipeX - 85, baseTy + 150);
      ctx.lineTo(0, baseTy + 150);
      ctx.closePath();
      ctx.clip();

      ctx.lineWidth = 12;
      ctx.strokeStyle = '#1b1c20';
      ctx.fillStyle = getCrayonPattern(ctx, item.titleColor || '#dc221a');
      tLines.forEach(function (ln, li) {
        var ly = baseTy + li * (fontSize + 8);
        ctx.strokeText(ln, tx, ly);
        ctx.fillText(ln, tx, ly);
      });
      ctx.restore();
    }

    // Crisp charcoal 2-line subtitle
    ctx.fillStyle = '#2c2d30';
    ctx.font = '700 31px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    if (item.sub2) {
      ctx.fillText(item.sub1, tx, 636);
      ctx.fillText(item.sub2, tx, 678);
    } else {
      ctx.fillText(item.sub1, tx, 654);
    }

    // Monospace footer slug
    ctx.fillStyle = '#5a5b60';
    ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(item.slug || 'minest/cards', tx, 742);

    return cv;
  }

  function drawFlatPageSketch(ctx, item, W) {
    ctx.save();
    ctx.strokeStyle = '#28292d';
    ctx.fillStyle = '#28292d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var sk = item.sceneKind;

    if (sk === 'anidoodle') {
      ctx.font = '700 24px ui-monospace, monospace';
      ctx.fillText('loop()', 195, 118);
      ctx.beginPath(); ctx.arc(390, 245, 96, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(235, 365); ctx.lineTo(555, 365); ctx.stroke();
    } else if (sk === 'threejs') {
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText('NEW THREE.Scene()', 165, 382);
      ctx.beginPath(); ctx.ellipse(384, 245, 115, 68, 0.25, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(384, 245, 115, 68, -0.35, 0, Math.PI * 2); ctx.stroke();
    } else if (sk === 'excalidraw') {
      ctx.beginPath(); ctx.ellipse(384, 162, 92, 42, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '700 24px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Sketch', 384, 168);
      roundRect(ctx, 148, 250, 186, 112, 12); ctx.stroke();
      roundRect(ctx, 434, 250, 186, 112, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(240, 246); ctx.quadraticCurveTo(255, 175, 292, 165); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(476, 165); ctx.quadraticCurveTo(518, 175, 528, 246); ctx.stroke();
    } else if (sk === 'lottie') {
      roundRect(ctx, 218, 136, 332, 232, 16); ctx.stroke();
      ctx.font = '600 24px ui-monospace, monospace';
      ctx.fillText('{ "v": "5.9",', 252, 195);
      ctx.fillText('  "op": 120 }', 252, 235);
    } else if (sk === 'mgstyles') {
      roundRect(ctx, 160, 112, 448, 46, 22); ctx.stroke();
      ctx.font = '600 21px ui-monospace, monospace';
      ctx.fillText('> one prompt, 15 styles', 190, 142);
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 5; c++) {
          roundRect(ctx, 152 + c * 95, 178 + r * 72, 82, 58, 10);
          ctx.stroke();
        }
      }
    } else if (sk === 'unslop') {
      roundRect(ctx, 170, 130, 428, 255, 22); ctx.stroke();
      ctx.font = '700 24px sans-serif';
      ctx.fillText('Unlock the power of AI', 210, 188);
      roundRect(ctx, 204, 298, 180, 52, 26); ctx.stroke();
    } else {
      // Clean hand-drawn storyboard frame + sketch sun/hills on the flat paper
      roundRect(ctx, 168, 126, 432, 256, 20); ctx.stroke();
      ctx.beginPath(); ctx.arc(488, 196, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(168, 320);
      ctx.quadraticCurveTo(285, 255, 390, 310);
      ctx.quadraticCurveTo(495, 248, 600, 308);
      ctx.stroke();
      ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(196, 352); ctx.lineTo(572, 352); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // =========================================================================
  // Multi-Layer Die-Cut Pop-Up Artwork Builders (10 Video Scenes + Minest Cards!)
  // Each returns an array of layer descriptors:
  //   { z, yBase, w, h, delay, floatY, bobAmp, spinAmp, canvas }
  // =========================================================================
  function buildSceneLayers(item, loadedImg) {
    var sk = item.sceneKind;

    if (sk === 'hyperframes') {
      return [
        // Back hero: REC sky frame + smiling crayon sun + white cloud
        {
          z: -0.96, w: 2.56, h: 1.78, delay: 0.14,
          canvas: bakeDieCutCardstock(640, 445, function (ctx, W, H) {
            crayonShape(ctx, function () { roundRect(ctx, 48, 56, W - 96, H - 72, 28); }, '#2c3d8f', 6);
            crayonShape(ctx, function () { roundRect(ctx, 68, 76, W - 136, H - 112, 18); }, '#6ebaf2', 4);
            // Warm horizon glow
            ctx.fillStyle = getCrayonPattern(ctx, '#f7d57c');
            ctx.fillRect(72, H - 148, W - 144, 106);
            // Smiling Sun with 12 rays
            var sx = 368, sy = 166;
            for (var r = 0; r < 12; r++) {
              var a = (r / 12) * Math.PI * 2;
              crayonShape(ctx, function () {
                ctx.beginPath();
                ctx.moveTo(sx + Math.cos(a - 0.16) * 72, sy + Math.sin(a - 0.16) * 72);
                ctx.lineTo(sx + Math.cos(a) * 116, sy + Math.sin(a) * 116);
                ctx.lineTo(sx + Math.cos(a + 0.16) * 72, sy + Math.sin(a + 0.16) * 72);
                ctx.closePath();
              }, r % 2 === 0 ? '#f59e0b' : '#facc15', 4.5);
            }
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(sx, sy, 64, 0, Math.PI * 2); }, '#fbbf24', 5.5);
            ctx.fillStyle = '#1e1f24';
            ctx.beginPath(); ctx.arc(sx - 18, sy - 8, 6.5, 0, Math.PI * 2); ctx.arc(sx + 18, sy - 8, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.lineWidth = 5.5; ctx.strokeStyle = '#1e1f24';
            ctx.beginPath(); ctx.arc(sx, sy + 6, 24, 0.2, Math.PI - 0.2); ctx.stroke();
            // Fluffy white cloud
            crayonShape(ctx, function () {
              ctx.beginPath();
              ctx.arc(196, 206, 36, Math.PI * 0.5, Math.PI * 1.5);
              ctx.arc(242, 182, 44, Math.PI, Math.PI * 1.95);
              ctx.arc(294, 204, 34, Math.PI * 1.3, Math.PI * 0.5);
              ctx.closePath();
            }, '#fcfbf7', 5.5);
            // REC badge
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(102, 112, 12, 0, Math.PI * 2); }, '#ef4444', 4);
            ctx.font = '900 28px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e1f24'; ctx.lineWidth = 6;
            ctx.strokeText('REC', 124, 122); ctx.fillText('REC', 124, 122);
          })
        },
        // Mid: Wavy emerald & lime hills + red-roof cottage + lollipop trees
        {
          z: -0.52, w: 2.52, h: 1.05, delay: 0.06,
          canvas: bakeDieCutCardstock(640, 268, function (ctx, W, H) {
            crayonShape(ctx, function () {
              ctx.beginPath();
              ctx.moveTo(28, H - 18);
              ctx.lineTo(28, 122);
              ctx.quadraticCurveTo(135, 68, 250, 128);
              ctx.quadraticCurveTo(360, 168, 468, 72);
              ctx.quadraticCurveTo(548, 28, W - 28, 68);
              ctx.lineTo(W - 28, H - 18);
              ctx.closePath();
            }, '#12b886', 5.5);
            crayonShape(ctx, function () {
              ctx.beginPath();
              ctx.moveTo(28, H - 18);
              ctx.lineTo(28, 178);
              ctx.quadraticCurveTo(188, 92, 342, 152);
              ctx.quadraticCurveTo(492, 92, W - 28, 124);
              ctx.lineTo(W - 28, H - 18);
              ctx.closePath();
            }, '#82c91e', 5.5);
            // Little cottage
            crayonShape(ctx, function () { ctx.rect(396, 132, 78, 68); }, '#fcfbf7', 5);
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(382, 136); ctx.lineTo(435, 86); ctx.lineTo(488, 136); ctx.closePath();
            }, '#e03131', 5);
            crayonShape(ctx, function () { ctx.rect(426, 158, 22, 42); }, '#8d5524', 4);
            // Trees
            [[162, 156], [198, 164]].forEach(function (t) {
              ctx.lineWidth = 6; ctx.strokeStyle = '#1e1f24';
              ctx.beginPath(); ctx.moveTo(t[0], t[1]); ctx.lineTo(t[0], t[1] + 34); ctx.stroke();
              crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(t[0], t[1], 18, 0, Math.PI * 2); }, '#40c057', 5);
            });
          })
        },
        // Front: Black video player scrub bar (▶  0:06 / 0:12)
        {
          z: -0.14, w: 2.46, h: 0.52, delay: 0.0,
          canvas: bakeDieCutCardstock(620, 136, function (ctx, W, H) {
            crayonShape(ctx, function () { roundRect(ctx, 24, 28, W - 48, 78, 24); }, '#222428', 5);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(64, 50); ctx.lineTo(64, 84); ctx.lineTo(94, 67); ctx.closePath(); ctx.fill();
            crayonShape(ctx, function () { roundRect(ctx, 118, 60, 306, 14, 7); }, '#868e96', 0);
            crayonShape(ctx, function () { roundRect(ctx, 118, 60, 132, 14, 7); }, '#e03131', 0);
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(250, 67, 12, 0, Math.PI * 2); ctx.fill();
            ctx.font = '800 26px ui-monospace, sans-serif'; ctx.fillStyle = '#ffffff';
            ctx.fillText('0:06 / 0:12', 442, 76);
          })
        }
      ];
    }

    if (sk === 'anidoodle') {
      return [
        {
          z: -0.68, w: 2.38, h: 2.02, delay: 0.08, bobAmp: 0.025,
          canvas: bakeDieCutCardstock(600, 510, function (ctx) {
            // Teal circular loop arrow behind doodle
            crayonShape(ctx, function () {
              ctx.beginPath();
              ctx.arc(300, 225, 138, Math.PI * 0.85, Math.PI * 2.15);
              ctx.arc(300, 225, 102, Math.PI * 2.15, Math.PI * 0.85, true);
              ctx.closePath();
            }, '#20c997', 5.5);
            // Yellow "hi!" speech bubble top-right
            crayonShape(ctx, function () { roundRect(ctx, 388, 44, 176, 92, 42); }, '#facc15', 5.5);
            ctx.font = '900 52px sans-serif'; ctx.fillStyle = '#1e1f24';
            ctx.fillText('hi!', 442, 108);
            // Cute purple bean character waving
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(292, 286, 98, 112, 0, 0, Math.PI * 2); }, '#7950f2', 6);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(292, 326, 58, 44, 0, 0, Math.PI * 2); }, '#f06595', 5);
            // Antenna
            ctx.lineWidth = 6; ctx.strokeStyle = '#1e1f24';
            ctx.beginPath(); ctx.moveTo(292, 174); ctx.lineTo(298, 136); ctx.stroke();
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(300, 124, 16, 0, Math.PI * 2); }, '#facc15', 5);
            // Eyes & smile
            [258, 326].forEach(function (ex) {
              crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(ex, 256, 22, 0, Math.PI * 2); }, '#ffffff', 5);
              ctx.fillStyle = '#1e1f24'; ctx.beginPath(); ctx.arc(ex + 3, 256, 9, 0, Math.PI * 2); ctx.fill();
            });
            // Waving arms & orange shoes
            crayonShape(ctx, function () { roundRect(ctx, 378, 222, 56, 28, 14); }, '#7950f2', 5.5);
            crayonShape(ctx, function () { roundRect(ctx, 162, 286, 48, 26, 13); }, '#7950f2', 5.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(254, 418, 28, 16, 0, 0, Math.PI * 2); }, '#f76707', 5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(332, 418, 28, 16, 0, 0, Math.PI * 2); }, '#f76707', 5);
          })
        },
        {
          z: -0.18, w: 2.38, h: 0.44, delay: 0.0,
          canvas: bakeDieCutCardstock(600, 116, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 28, 46, W - 56, 44, 18); }, '#40c057', 5);
            [[96, '#f06595'], [196, '#facc15'], [396, '#ff6b6b'], [496, '#fcc419']].forEach(function (fl) {
              crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(fl[0], 54, 16, 0, Math.PI * 2); }, fl[1], 4.5);
            });
          })
        }
      ];
    }

    if (sk === 'remotion') {
      return [
        // Floating clapperboard + React atom
        {
          z: -0.86, yBase: 0.72, w: 2.35, h: 1.05, delay: 0.16, bobAmp: 0.03,
          canvas: bakeDieCutCardstock(600, 270, function (ctx) {
            // Clapperboard left
            crayonShape(ctx, function () { roundRect(ctx, 64, 38, 168, 186, 18); }, '#212529', 5.5);
            crayonShape(ctx, function () { roundRect(ctx, 64, 38, 168, 46, 12); }, '#f8f9fa', 5);
            ctx.font = '900 28px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('TAKE 1', 96, 138);
            ctx.fillStyle = '#facc15'; ctx.fillText('30 fps', 98, 182);
            // Cyan React atom right
            ctx.save(); ctx.translate(456, 140);
            [0, 1.05, -1.05].forEach(function (ang) {
              ctx.save(); ctx.rotate(ang);
              crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(0, 0, 92, 36, 0, 0, Math.PI * 2); }, '#4dabf7', 5.5);
              ctx.restore();
            });
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); }, '#364fc7', 5);
            ctx.restore();
          })
        },
        // Mid: 5-frame colorful filmstrip
        {
          z: -0.52, w: 2.52, h: 0.86, delay: 0.07,
          canvas: bakeDieCutCardstock(640, 220, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 26, 26, W - 52, 168, 14); }, '#212529', 5.5);
            var cols = ['#ffd43b', '#63e6be', '#f783ac', '#a9e34b', '#74c0fc'];
            for (var i = 0; i < 5; i++) {
              crayonShape(ctx, function () { roundRect(ctx, 52 + i * 108, 60, 92, 100, 8); }, cols[i], 4);
              crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(98 + i * 108, 98, 16, 0, Math.PI * 2); }, '#fa5252', 4);
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(62 + i * 108, 36, 18, 12); ctx.fillRect(108 + i * 108, 36, 18, 12);
              ctx.fillRect(62 + i * 108, 172, 18, 12); ctx.fillRect(108 + i * 108, 172, 18, 12);
            }
          })
        },
        // Front: Keyframe timeline bar
        {
          z: -0.14, w: 2.42, h: 0.48, delay: 0.0,
          canvas: bakeDieCutCardstock(620, 126, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 26, 28, W - 52, 70, 22); }, '#25262b', 5);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(62, 48); ctx.lineTo(62, 78); ctx.lineTo(88, 63); ctx.closePath(); ctx.fill();
            [140, 200, 260, 320].forEach(function (kx) {
              crayonShape(ctx, function () {
                ctx.beginPath(); ctx.moveTo(kx, 50); ctx.lineTo(kx + 12, 63); ctx.lineTo(kx, 76); ctx.lineTo(kx - 12, 63); ctx.closePath();
              }, '#facc15', 3);
            });
            ctx.font = '800 26px ui-monospace, sans-serif'; ctx.fillStyle = '#ffffff';
            ctx.fillText('frame 074', 418, 72);
          })
        }
      ];
    }

    if (sk === 'unslop') {
      return [
        // Back-left crossed-out purple AI slop card
        {
          z: -0.82, w: 2.38, h: 1.56, delay: 0.12,
          canvas: bakeDieCutCardstock(600, 396, function (ctx) {
            crayonShape(ctx, function () { roundRect(ctx, 42, 68, 246, 276, 22); }, '#ae3ec9', 5.5);
            ctx.strokeStyle = '#e03131'; ctx.lineWidth = 16;
            ctx.beginPath(); ctx.moveTo(62, 92); ctx.lineTo(268, 320); ctx.moveTo(268, 92); ctx.lineTo(62, 320); ctx.stroke();
          })
        },
        // Hero right: "Hot soup, hand-made." REAL card
        {
          z: -0.44, w: 2.42, h: 1.78, delay: 0.06,
          canvas: bakeDieCutCardstock(610, 450, function (ctx) {
            crayonShape(ctx, function () { roundRect(ctx, 188, 56, 368, 366, 20); }, '#f8f4e8', 5.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(228, 98, 14, 0, Math.PI * 2); }, '#e03131', 4);
            ctx.font = '600 24px Georgia, serif'; ctx.fillStyle = '#5c5852'; ctx.fillText('soup co.', 256, 106);
            ctx.font = '700 42px Georgia, serif'; ctx.fillStyle = '#3b3834'; ctx.fillText('Hot soup,', 218, 186);
            ctx.fillStyle = '#d94838'; ctx.fillText('hand-made.', 218, 236);
            crayonShape(ctx, function () { roundRect(ctx, 218, 286, 136, 52, 26); }, '#f08c00', 5);
            ctx.font = '800 26px sans-serif'; ctx.fillStyle = '#1e1f24'; ctx.fillText('Order', 250, 320);
            // Steaming soup bowl
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(452, 326, 62, 0, Math.PI); ctx.closePath(); }, '#e03131', 5);
            crayonShape(ctx, function () { roundRect(ctx, 386, 316, 132, 18, 9); }, '#20c997', 4.5);
            // Yellow REAL starburst top-right
            var bx = 496, by = 104;
            crayonShape(ctx, function () {
              ctx.beginPath();
              for (var s = 0; s < 20; s++) {
                var r = s % 2 === 0 ? 74 : 52, a = (s / 20) * Math.PI * 2;
                if (s === 0) ctx.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
                else ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
              }
              ctx.closePath();
            }, '#facc15', 5);
            ctx.font = '900 30px sans-serif'; ctx.fillStyle = '#1e1f24'; ctx.fillText('REAL', bx - 40, by + 10);
          })
        },
        {
          z: -0.12, w: 2.20, h: 0.46, delay: 0.0,
          canvas: bakeDieCutCardstock(560, 120, function (ctx) {
            crayonShape(ctx, function () { roundRect(ctx, 36, 30, 236, 64, 22); }, '#fcfbf7', 5);
            ctx.font = '800 26px sans-serif'; ctx.fillStyle = '#1e1f24'; ctx.fillText('AI look', 62, 71);
            crayonShape(ctx, function () { roundRect(ctx, 182, 44, 68, 36, 18); }, '#868e96', 4.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(202, 62, 13, 0, Math.PI * 2); }, '#ffffff', 4);
          })
        }
      ];
    }

    if (sk === 'threejs') {
      return [
        {
          z: -0.62, yBase: 0.28, w: 2.06, h: 2.06, delay: 0.08, bobAmp: 0.03,
          canvas: bakeDieCutCardstock(520, 520, function (ctx) {
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(260, 260, 206, 0, Math.PI * 2); }, '#1e2258', 6);
            // Intertwined orange / yellow / pink crayon torus knot
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(248, 268, 128, 72, 0.55, 0, Math.PI * 2); }, '#f76707', 6);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(256, 246, 132, 68, 1.48, 0, Math.PI * 2); }, '#facc15', 6);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(278, 286, 118, 66, -0.52, 0, Math.PI * 2); }, '#f06595', 6);
          })
        },
        {
          z: -0.18, w: 2.46, h: 0.52, delay: 0.0,
          canvas: bakeDieCutCardstock(620, 136, function (ctx, W) {
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(56, 36); ctx.lineTo(W - 56, 36); ctx.lineTo(W - 26, 104); ctx.lineTo(26, 104); ctx.closePath();
            }, '#4dabf7', 5.5);
            crayonShape(ctx, function () { roundRect(ctx, 232, 44, 156, 48, 22); }, '#212529', 4.5);
            ctx.font = '900 28px sans-serif'; ctx.fillStyle = '#facc15'; ctx.fillText('WebGL', 260, 78);
          })
        }
      ];
    }

    if (sk === 'excalidraw') {
      return [
        {
          z: -0.74, yBase: 0.56, w: 2.32, h: 0.96, delay: 0.12, bobAmp: 0.025,
          canvas: bakeDieCutCardstock(590, 246, function (ctx) {
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(295, 112, 138, 66, 0, 0, Math.PI * 2); }, '#f783ac', 5.5);
            ctx.font = '900 42px sans-serif'; ctx.fillStyle = '#1e1f24'; ctx.fillText('Sketch', 224, 126);
            ctx.lineWidth = 7; ctx.strokeStyle = '#1e1f24';
            ctx.beginPath(); ctx.moveTo(146, 98); ctx.quadraticCurveTo(106, 120, 106, 198); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(444, 108); ctx.quadraticCurveTo(486, 130, 486, 206); ctx.stroke();
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(106, 198, 16, 0, Math.PI * 2); }, '#fa5252', 4.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(486, 138, 16, 0, Math.PI * 2); }, '#fd7e14', 4.5);
          })
        },
        {
          z: -0.26, w: 2.52, h: 0.88, delay: 0.03,
          canvas: bakeDieCutCardstock(640, 224, function (ctx) {
            crayonShape(ctx, function () { roundRect(ctx, 42, 46, 232, 142, 16); }, '#4dabf7', 5.5);
            ctx.font = '900 40px sans-serif'; ctx.fillStyle = '#1e1f24'; ctx.fillText('Idea', 114, 130);
            crayonShape(ctx, function () { roundRect(ctx, 366, 46, 232, 142, 16); }, '#94d82d', 5.5);
            ctx.fillStyle = '#1e1f24'; ctx.fillText('Ship!', 430, 130);
          })
        }
      ];
    }

    if (sk === 'lottie') {
      return [
        {
          z: -0.64, yBase: 0.22, w: 2.46, h: 1.72, delay: 0.08, bobAmp: 0.035,
          canvas: bakeDieCutCardstock(620, 435, function (ctx) {
            // Burst pills above heart
            var rayCols = ['#20c997', '#ff922b', '#facc15', '#51cf66', '#f06595'];
            for (var r = 0; r < 5; r++) {
              var rx = 205 + r * 48, ry = 76 - Math.sin((r / 4) * Math.PI) * 26;
              crayonShape(ctx, function () { roundRect(ctx, rx, ry, 26, 62, 13); }, rayCols[r], 4.5);
            }
            // Big red crayon heart
            crayonShape(ctx, function () {
              ctx.beginPath();
              ctx.moveTo(310, 382);
              ctx.bezierCurveTo(148, 286, 148, 132, 256, 132);
              ctx.bezierCurveTo(292, 132, 310, 164, 310, 178);
              ctx.bezierCurveTo(310, 164, 328, 132, 364, 132);
              ctx.bezierCurveTo(472, 132, 472, 286, 310, 382);
              ctx.closePath();
            }, '#dc2626', 6);
            // Floating side mini-hearts
            [[104, 240, '#f76707'], [518, 126, '#f06595']].forEach(function (mh) {
              crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(mh[0], mh[1], 38, 0, Math.PI * 2); }, mh[2], 5);
            });
          })
        },
        {
          z: -0.16, w: 2.28, h: 0.50, delay: 0.0,
          canvas: bakeDieCutCardstock(580, 130, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 36, 28, W - 72, 74, 36); }, '#20c997', 5.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(84, 65, 24, 0, Math.PI * 2); }, '#ffffff', 4.5);
            ctx.fillStyle = '#1e1f24';
            ctx.beginPath(); ctx.moveTo(78, 53); ctx.lineTo(78, 77); ctx.lineTo(96, 65); ctx.closePath(); ctx.fill();
            ctx.font = '900 32px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('heart.json', 132, 76);
          })
        }
      ];
    }

    if (sk === 'blender') {
      return [
        {
          z: -0.68, w: 2.48, h: 1.96, delay: 0.08,
          canvas: bakeDieCutCardstock(630, 500, function (ctx) {
            // Blue prompt speech bubble top-left
            crayonShape(ctx, function () { roundRect(ctx, 48, 42, 296, 98, 38); }, '#3b5bdb', 5.5);
            ctx.font = '800 30px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText('build an island', 88, 102);
            // Lighthouse right + yellow beam
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(356, 94); ctx.lineTo(468, 122); ctx.lineTo(468, 166); ctx.lineTo(356, 186); ctx.closePath();
            }, '#fef08a', 4.5);
            for (var s = 0; s < 5; s++) {
              crayonShape(ctx, function () { ctx.rect(468 - s * 3, 168 + s * 54, 68 + s * 6, 54); }, s % 2 === 0 ? '#e03131' : '#fcfbf7', 5);
            }
            crayonShape(ctx, function () { ctx.rect(472, 118, 60, 50); }, '#facc15', 5);
            // Palm tree + sandy island
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(316, 428, 206, 68, 0, Math.PI, 0); ctx.closePath(); }, '#51cf66', 5.5);
            crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(316, 444, 186, 52, 0, Math.PI, 0); ctx.closePath(); }, '#eab308', 5);
            ctx.lineWidth = 14; ctx.strokeStyle = '#7c4a24';
            ctx.beginPath(); ctx.moveTo(216, 386); ctx.quadraticCurveTo(202, 320, 188, 286); ctx.stroke();
            [-0.8, -0.2, 0.4, 1.0].forEach(function (a) {
              crayonShape(ctx, function () { ctx.beginPath(); ctx.ellipse(188 + Math.cos(a) * 32, 276 + Math.sin(a) * 18, 34, 14, a, 0, Math.PI * 2); }, '#40c057', 4.5);
            });
          })
        },
        {
          z: -0.18, w: 2.46, h: 0.48, delay: 0.0,
          canvas: bakeDieCutCardstock(620, 126, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 28, 34, W - 56, 44, 18); }, '#4dabf7', 5);
            crayonShape(ctx, function () { roundRect(ctx, 24, 64, W - 48, 42, 18); }, '#364fc7', 5);
          })
        }
      ];
    }

    if (sk === 'mgstyles') {
      return [
        // Top prompt pill + back row of 5 style cards
        {
          z: -0.88, w: 2.52, h: 1.28, delay: 0.14,
          canvas: bakeDieCutCardstock(640, 326, function (ctx, W) {
            crayonShape(ctx, function () { roundRect(ctx, 36, 32, W - 72, 78, 36); }, '#212529', 5.5);
            ctx.font = '800 30px ui-monospace, monospace'; ctx.fillStyle = '#ffffff';
            ctx.fillText('> one prompt, 15 styles', 68, 80);
            var c1 = ['#4dabf7', '#facc15', '#f783ac', '#364fc7', '#20c997'];
            for (var i = 0; i < 5; i++) {
              crayonShape(ctx, function () { roundRect(ctx, 38 + i * 114, 146, 102, 146, 16); }, c1[i], 5);
            }
          })
        },
        // Middle row of 5 style cards
        {
          z: -0.52, w: 2.48, h: 0.72, delay: 0.07,
          canvas: bakeDieCutCardstock(630, 186, function (ctx) {
            var c2 = ['#fcfbf7', '#ff6b6b', '#7950f2', '#f8f9fa', '#fd7e14'];
            var lbl = ['✦', '▦', '●', 'Aa', '★'];
            for (var i = 0; i < 5; i++) {
              crayonShape(ctx, function () { roundRect(ctx, 34 + i * 114, 30, 102, 132, 16); }, c2[i], 5);
              ctx.font = '900 42px Georgia, serif'; ctx.fillStyle = i === 2 || i === 4 ? '#facc15' : '#1e1f24';
              ctx.fillText(lbl[i], 60 + i * 114, 110);
            }
          })
        },
        // Front row of 5 style cards
        {
          z: -0.16, w: 2.46, h: 0.68, delay: 0.0,
          canvas: bakeDieCutCardstock(626, 174, function (ctx) {
            var c3 = ['#212529', '#94d82d', '#ffd43b', '#4dabf7', '#25262b'];
            var lbl = ['ılı', '✿', '❖', '🌈', 'RGB'];
            for (var i = 0; i < 5; i++) {
              crayonShape(ctx, function () { roundRect(ctx, 32 + i * 114, 28, 102, 122, 16); }, c3[i], 5);
              ctx.font = '900 30px sans-serif'; ctx.fillStyle = '#ffffff';
              ctx.fillText(lbl[i], 50 + i * 114, 100);
            }
          })
        }
      ];
    }

    if (sk === 'papercraft') {
      return [
        // Back: Dual-panel sky backdrop with airplane cloud & sun
        {
          z: -0.96, w: 2.58, h: 1.72, delay: 0.14,
          canvas: bakeDieCutCardstock(650, 435, function (ctx, W, H) {
            crayonShape(ctx, function () { roundRect(ctx, 36, 40, W - 72, H - 56, 22); }, '#6ebaf2', 5.5);
            ctx.strokeStyle = '#1e1f24'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(W * 0.5, 42); ctx.lineTo(W * 0.5, H - 18); ctx.stroke();
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(496, 136, 56, 0, Math.PI * 2); }, '#facc15', 5);
            crayonShape(ctx, function () { roundRect(ctx, 118, 106, 152, 54, 26); }, '#fcfbf7', 5);
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(286, 396); ctx.lineTo(396, 212); ctx.lineTo(506, 396); ctx.closePath();
            }, '#3b5bdb', 5.5);
          })
        },
        // Mid: Pine trees + red-roofed cabin
        {
          z: -0.50, w: 2.52, h: 1.32, delay: 0.06,
          canvas: bakeDieCutCardstock(640, 336, function (ctx) {
            [[126, 86], [208, 108]].forEach(function (tr) {
              for (var t = 0; t < 3; t++) {
                crayonShape(ctx, function () {
                  ctx.beginPath();
                  ctx.moveTo(tr[0], tr[1] + t * 48);
                  ctx.lineTo(tr[0] - 58 - t * 8, tr[1] + 88 + t * 48);
                  ctx.lineTo(tr[0] + 58 + t * 8, tr[1] + 88 + t * 48);
                  ctx.closePath();
                }, '#51cf66', 5);
              }
            });
            crayonShape(ctx, function () { ctx.rect(356, 156, 206, 156); }, '#c68b59', 5.5);
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(332, 162); ctx.lineTo(459, 62); ctx.lineTo(586, 162); ctx.closePath();
            }, '#d92626', 5.5);
            crayonShape(ctx, function () { ctx.rect(384, 186, 40, 40); }, '#fef08a', 4.5);
            crayonShape(ctx, function () { ctx.rect(492, 186, 40, 40); }, '#fef08a', 4.5);
            crayonShape(ctx, function () { ctx.rect(438, 224, 42, 88); }, '#7c4a24', 4.5);
          })
        },
        // Front: Sawtooth grass + orange "pull ▶" tab
        {
          z: -0.14, w: 2.50, h: 0.48, delay: 0.0,
          canvas: bakeDieCutCardstock(636, 124, function (ctx, W) {
            crayonShape(ctx, function () {
              ctx.beginPath(); ctx.moveTo(28, 102);
              for (var gx = 28; gx < W - 40; gx += 28) {
                ctx.lineTo(gx + 14, 48);
                ctx.lineTo(gx + 28, 102);
              }
              ctx.closePath();
            }, '#40c057', 4.5);
            crayonShape(ctx, function () { roundRect(ctx, 432, 38, 166, 62, 16); }, '#f59f00', 5);
            ctx.font = '900 32px sans-serif'; ctx.fillStyle = '#1e1f24';
            ctx.fillText('pull ▶', 460, 80);
          })
        }
      ];
    }

    // ---- Real Minest Board Card: Handcrafted Multi-Layer Crayon Pop-Up Card (Cover + Title)! ----
    var accentColors = ['#4dabf7', '#51cf66', '#f783ac', '#ffd43b', '#7950f2', '#20c997'];
    var cAccent = item.coverColor || item.titleColor || accentColors[0];
    return [
      // Back Hero Layer: Die-cut Minest Pop-Up Card showcasing the card's Cover + Title!
      {
        z: -0.84, w: 2.58, h: 1.90, delay: 0.10,
        canvas: bakeDieCutCardstock(640, 472, function (ctx, W, H) {
          crayonShape(ctx, function () { roundRect(ctx, 48, 38, W - 96, H - 54, 26); }, '#fcfaf2', 6);
          // Top Cover Window (x: 68, y: 58, w: W - 136, h: 268)
          var cx = 68, cy = 58, cw = W - 136, ch = 268;
          crayonShape(ctx, function () { roundRect(ctx, cx, cy, cw, ch, 18); }, cAccent, 4.5);

          if (loadedImg) {
            ctx.save();
            roundRect(ctx, cx + 3, cy + 3, cw - 6, ch - 6, 15);
            ctx.clip();
            var iw = loadedImg.naturalWidth || loadedImg.width || 1;
            var ih = loadedImg.naturalHeight || loadedImg.height || 1;
            var sc = Math.max((cw - 6) / iw, (ch - 6) / ih);
            ctx.drawImage(loadedImg, cx + 3 + ((cw - 6) - iw * sc) * 0.5, cy + 3 + ((ch - 6) - ih * sc) * 0.5, iw * sc, ih * sc);
            ctx.restore();
            ctx.lineWidth = 5; ctx.strokeStyle = '#1e1f24';
            roundRect(ctx, cx, cy, cw, ch, 18); ctx.stroke();
          } else {
            // Crayon-textured cover banner in card's coverColor + smiling sun & column pill!
            crayonShape(ctx, function () { ctx.beginPath(); ctx.arc(cx + cw - 74, cy + 72, 42, 0, Math.PI * 2); }, '#facc15', 4.5);
            crayonShape(ctx, function () { roundRect(ctx, cx + 24, cy + 24, 156, 42, 21); }, '#fcfbf7', 4);
            ctx.font = '800 20px -apple-system, sans-serif'; ctx.fillStyle = '#1e1f24';
            ctx.fillText(String(item.columnTitle || 'MINEST').slice(0, 10), cx + 44, cy + 52);
          }

          // Bottom Card Title Area on the Popped-Up 3D Card!
          ctx.fillStyle = '#1b1c20';
          ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          var cardTitleLines = (window.MinestBoardBridge && window.MinestBoardBridge.wrapText)
            ? window.MinestBoardBridge.wrapText(ctx, item.fullTitle || item.title, cw - 24, 2)
            : [String(item.fullTitle || item.title).slice(0, 18)];
          cardTitleLines.forEach(function (ln, li) {
            ctx.fillText(ln, W * 0.5, (cardTitleLines.length > 1 ? 364 : 382) + li * 36);
          });
          ctx.textAlign = 'left';
        })
      },
      // Midground: Wavy Crayon Hills + Cottage / Trees
      {
        z: -0.46, w: 2.48, h: 0.92, delay: 0.06,
        canvas: bakeDieCutCardstock(630, 236, function (ctx, W, H) {
          crayonShape(ctx, function () {
            ctx.beginPath();
            ctx.moveTo(28, H - 16); ctx.lineTo(28, 108);
            ctx.quadraticCurveTo(165, 48, 315, 112);
            ctx.quadraticCurveTo(465, 42, W - 28, 96);
            ctx.lineTo(W - 28, H - 16); ctx.closePath();
          }, '#20c997', 5.5);
          crayonShape(ctx, function () {
            ctx.beginPath();
            ctx.moveTo(28, H - 16); ctx.lineTo(28, 152);
            ctx.quadraticCurveTo(210, 96, 410, 144);
            ctx.quadraticCurveTo(520, 102, W - 28, 134);
            ctx.lineTo(W - 28, H - 16); ctx.closePath();
          }, '#82c91e', 5.5);
        })
      },
      // Foreground: Crayon "open ▶" pull-tab bar
      {
        z: -0.14, w: 2.42, h: 0.48, delay: 0.0,
        canvas: bakeDieCutCardstock(616, 124, function (ctx, W) {
          crayonShape(ctx, function () { roundRect(ctx, 28, 32, W - 56, 68, 22); }, '#222428', 5);
          crayonShape(ctx, function () { roundRect(ctx, 48, 48, 156, 36, 18); }, cAccent, 4);
          ctx.font = '800 22px sans-serif'; ctx.fillStyle = '#ffffff';
          ctx.fillText(String(item.columnTitle || 'MINEST').toUpperCase().slice(0, 11), 68, 73);
          crayonShape(ctx, function () { roundRect(ctx, 426, 42, 146, 48, 14); }, '#f59f00', 4.5);
          ctx.font = '900 24px sans-serif'; ctx.fillStyle = '#1e1f24';
          ctx.fillText('open ▶', 456, 74);
        })
      }
    ];
  }

  // =========================================================================
  // 3D Desk Props: Ceramic Pencil Mugs, Yellow Crayon Caddy & Rainbow Crayon!
  // =========================================================================
  function makeWoodDeskTexture(THREE) {
    var W = 512, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#784e2d');
    g.addColorStop(0.5, '#6d4526');
    g.addColorStop(1, '#58361c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (var y = 0; y < H; y += 3) {
      ctx.strokeStyle = y % 9 === 0 ? 'rgba(42,22,8,0.22)' : 'rgba(255,220,180,0.05)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, y + Math.sin(y * 0.08) * 3);
      ctx.lineTo(W, y + Math.cos(y * 0.06) * 3);
      ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 3);
    return setTexSRGB(THREE, tex);
  }

  function makeShojiWallTexture(THREE) {
    var W = 512, H = 256;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#e5d6b7';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#785535';
    ctx.lineWidth = 10;
    for (var x = 0; x <= W; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (var y = 0; y <= H; y += 85) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    return setTexSRGB(THREE, tex);
  }

  function buildPencilMug(THREE) {
    var g = new THREE.Group();
    var mugMat = new THREE.MeshStandardMaterial({ color: '#47a8e8', roughness: 0.34, metalness: 0.05 });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.50, 1.18, 28), mugMat);
    body.position.y = 0.59;
    body.castShadow = true;
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 10, 24, Math.PI * 1.15), mugMat);
    handle.rotation.z = -Math.PI * 0.5;
    handle.position.set(0.54, 0.58, 0);
    g.add(body, handle);

    var pColors = ['#e03131', '#facc15', '#2f9e44', '#7950f2', '#f06595', '#1971c2', '#f76707'];
    var woodMat = new THREE.MeshStandardMaterial({ color: '#e9c89b', roughness: 0.7 });
    pColors.forEach(function (hex, i) {
      var p = new THREE.Group();
      var shaftMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 });
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.45, 12), shaftMat);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.22, 12), woodMat);
      cone.position.y = 0.835;
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 10), shaftMat);
      tip.position.y = 0.91;
      p.add(shaft, cone, tip);
      var ang = (i / pColors.length) * Math.PI * 2;
      p.position.set(Math.cos(ang) * 0.24, 1.05 + (i % 2) * 0.12, Math.sin(ang) * 0.22);
      p.rotation.z = Math.cos(ang) * 0.18;
      p.rotation.x = Math.sin(ang) * 0.14;
      g.add(p);
    });
    return g;
  }

  function buildCrayonBox(THREE) {
    var g = new THREE.Group();
    var boxMat = new THREE.MeshStandardMaterial({ color: '#ecc718', roughness: 0.42 });
    var box = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 0.72), boxMat);
    box.position.y = 0.44;
    box.castShadow = true;
    g.add(box);

    var cols = ['#f76707', '#51cf66', '#22b8cf', '#3b5bdb', '#f06595', '#212529'];
    cols.forEach(function (hex, i) {
      var cr = new THREE.Group();
      var cm = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.52 });
      var sh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.95, 14), cm);
      var tp = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 14), cm);
      tp.position.y = 0.585;
      cr.add(sh, tp);
      cr.position.set(-0.48 + i * 0.19, 0.78, (i % 2 - 0.5) * 0.12);
      cr.rotation.z = (i - 2.5) * 0.03;
      g.add(cr);
    });
    return g;
  }

  function buildRainbowCrayon(THREE) {
    // 3D Rainbow-Striped Wax Crayon that swoops in & scribbles across each page!
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    var ctx = cv.getContext('2d');
    var rg = ctx.createLinearGradient(0, 0, 0, 64);
    rg.addColorStop(0.00, '#ff3b30');
    rg.addColorStop(0.18, '#ff9500');
    rg.addColorStop(0.36, '#ffcc00');
    rg.addColorStop(0.54, '#34c759');
    rg.addColorStop(0.74, '#007aff');
    rg.addColorStop(0.92, '#af52de');
    rg.addColorStop(1.00, '#ff2d55');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 64);
    // Classic black wax-crayon wrapper stripes near top & bottom
    ctx.fillStyle = '#1b1c20';
    ctx.fillRect(0, 8, 256, 5);
    ctx.fillRect(0, 50, 256, 5);

    var tex = setTexSRGB(THREE, new THREE.CanvasTexture(cv));
    var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 });

    // Pivot at the crayon's writing tip (0, 0, 0)!
    var pivot = new THREE.Group();
    var body = new THREE.Group();
    var tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.30, 18), mat);
    tip.rotation.x = Math.PI; // point down at (0,0,0)
    tip.position.y = 0.15;
    tip.castShadow = true;
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.38, 18), mat);
    shaft.position.y = 0.99;
    shaft.castShadow = true;
    body.add(tip, shaft);
    body.rotation.z = -0.46;
    body.rotation.x = 0.28;
    pivot.add(body);
    return pivot;
  }

  // =========================================================================
  // Three.js Scene & Continuous Accordion Book Builder
  // =========================================================================
  function disposeScene() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (gestureCleanup) { gestureCleanup(); gestureCleanup = null; }
    if (P.renderer) {
      try { P.renderer.dispose(); } catch (e) {}
      P.renderer = null;
    }
    P.scene = P.camera = P.crayonRig = null;
    P.pages = [];
  }

  function mountThreeBook(THREE) {
    disposeScene();
    if (!stageHost) return;
    stageHost.innerHTML = '';

    P.vw = stageHost.clientWidth || window.innerWidth || 393;
    P.vh = stageHost.clientHeight || window.innerHeight || 852;

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(P.vw, P.vh, false);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'mpb-canvas';
    stageHost.appendChild(renderer.domElement);
    P.renderer = renderer;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color('#c8a87e');
    scene.fog = new THREE.Fog('#c8a87e', 11, 24);
    P.scene = scene;

    var aspect = P.vw / Math.max(1, P.vh);
    var fov = aspect < 0.72 ? 43 : 35;
    var camera = new THREE.PerspectiveCamera(fov, aspect, 0.3, 40);
    P.camera = camera;

    // Warm golden late-afternoon studio lighting + shadow-casting sun!
    scene.add(new THREE.HemisphereLight('#fff8eb', '#8c6642', 0.88));
    var sun = new THREE.DirectionalLight('#fff1d0', 0.92);
    sun.position.set(-2.6, 6.2, 3.8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 18;
    sun.shadow.camera.left = -4.8;
    sun.shadow.camera.right = 4.8;
    sun.shadow.camera.top = 4.8;
    sun.shadow.camera.bottom = -4.8;
    sun.shadow.bias = -0.0008;
    scene.add(sun);
    scene.add(sun.target);
    P.sunLight = sun;

    var totalW = Math.max(1, P.items.length) * PAGE_W;
    var midX = ((P.items.length - 1) * PAGE_W) * 0.5;

    // 1) Wooden Desk Surface
    var desk = new THREE.Mesh(
      new THREE.PlaneGeometry(totalW + 26, 16),
      new THREE.MeshStandardMaterial({ map: makeWoodDeskTexture(THREE), roughness: 0.65, metalness: 0.03 })
    );
    desk.rotation.x = -Math.PI * 0.5;
    desk.position.set(midX, -0.09, -1.2);
    desk.receiveShadow = true;
    scene.add(desk);

    // 2) Japanese Shoji Window Wall Backdrop
    var shoji = new THREE.Mesh(
      new THREE.PlaneGeometry(totalW + 28, 7.5),
      new THREE.MeshBasicMaterial({ map: makeShojiWallTexture(THREE) })
    );
    shoji.position.set(midX, 3.3, -6.2);
    scene.add(shoji);

    // 3) Repeating Desk Props (Blue Colored-Pencil Mugs, Yellow Crayon Caddies & Loose Front Crayons!)
    for (var px = -PAGE_W * 0.6; px <= totalW + PAGE_W * 0.6; px += PAGE_W * 1.85) {
      var mug = buildPencilMug(THREE);
      mug.position.set(px + 0.65, -0.08, -3.25 - (Math.abs(Math.round(px)) % 2) * 0.35);
      scene.add(mug);

      var caddy = buildCrayonBox(THREE);
      caddy.position.set(px - 1.35, -0.08, -3.45);
      caddy.rotation.y = 0.16;
      scene.add(caddy);

      // Loose wax crayon lying on front desk edge
      var looseColors = ['#2f9e44', '#e03131', '#1c7ed6', '#f59f00'];
      var lcMat = new THREE.MeshStandardMaterial({
        color: looseColors[Math.abs(Math.round(px)) % looseColors.length],
        roughness: 0.5
      });
      var loose = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.15, 14), lcMat);
      loose.rotation.z = Math.PI * 0.5;
      loose.rotation.y = 0.28 - (Math.abs(Math.round(px)) % 3) * 0.22;
      loose.position.set(px + 0.2, -0.02, 2.32);
      loose.castShadow = true;
      scene.add(loose);
    }

    // 4) Continuous Royal-Blue Hardcover Accordion Board (#1f4eb2)
    var coverBoard = new THREE.Mesh(
      new THREE.BoxGeometry(totalW + 0.36, 0.09, PAGE_D + 0.24),
      new THREE.MeshStandardMaterial({ color: '#1f4eb2', roughness: 0.52, metalness: 0.04 })
    );
    coverBoard.position.set(midX, -0.045, 0);
    coverBoard.castShadow = true;
    coverBoard.receiveShadow = true;
    scene.add(coverBoard);

    // 5) Build Every Accordion Paper Page + Multi-Layer Die-Cut Pop-Up Rig!
    P.pages = P.items.map(function (item, idx) {
      return createAccordionPage(THREE, item, idx);
    });
    P.pages.forEach(function (pg) { scene.add(pg.group); });

    // 6) 3D Flying Rainbow Wax Crayon
    P.crayonRig = buildRainbowCrayon(THREE);
    P.crayonRig.visible = false;
    scene.add(P.crayonRig);

    P.camX = P.targetCamX = P.activeIdx * PAGE_W;
    triggerPageChoreography(P.activeIdx);
    bindGestures(renderer.domElement);
    P.lastTs = 0;
    rafId = requestAnimationFrame(function (ts) { tick(THREE, ts); });
  }

  function createAccordionPage(THREE, item, idx) {
    var g = new THREE.Group();
    var pageX = idx * PAGE_W;
    // Slight concertina V-ridge height undulation for tactile accordion book feel
    g.position.set(pageX, 0.008, 0);

    // Flat uncolored paper texture (progress = 0) & fully colored title paper texture (progress = 1)
    var uncoloredCv = buildPaperPageCanvas(item, 0);
    var coloredCv = buildPaperPageCanvas(item, 1);

    // Live blended paper canvas updated only while the rainbow crayon is actively coloring this page!
    var liveCv = document.createElement('canvas');
    liveCv.width = uncoloredCv.width;
    liveCv.height = uncoloredCv.height;
    var liveCtx = liveCv.getContext('2d');
    liveCtx.drawImage(uncoloredCv, 0, 0);

    var pageTex = setTexSRGB(THREE, new THREE.CanvasTexture(liveCv));
    var pageMat = new THREE.MeshStandardMaterial({
      map: pageTex,
      roughness: 0.90,
      metalness: 0.0
    });
    var pageMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W - 0.02, PAGE_D), pageMat);
    pageMesh.rotation.x = -Math.PI * 0.5;
    pageMesh.receiveShadow = true;
    g.add(pageMesh);

    // Build 3D hinged die-cut cardstock pop-up layers!
    var layerHolder = new THREE.Group();
    g.add(layerHolder);

    var layerObjs = [];
    function populateCutouts(loadedImg) {
      while (layerHolder.children.length) layerHolder.remove(layerHolder.children[0]);
      layerObjs.length = 0;

      var specs = buildSceneLayers(item, loadedImg);
      specs.forEach(function (sp) {
        var tex = setTexSRGB(THREE, new THREE.CanvasTexture(sp.canvas));
        var mat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.35,
          roughness: 0.86,
          metalness: 0.0,
          side: THREE.DoubleSide
        });

        // Hinge group at bottom edge of cutout so it folds flat (rotX = -PI/2) -> pops upright (rotX = -0.08)!
        var hinge = new THREE.Group();
        var baseY = sp.yBase || 0.015;
        hinge.position.set(0, baseY, sp.z);

        var geo = new THREE.PlaneGeometry(sp.w, sp.h);
        geo.translate(0, sp.h * 0.5, 0); // bottom edge sits right on hinge origin!
        var mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (THREE.MeshDepthMaterial && THREE.RGBADepthPacking) {
          mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            map: tex,
            alphaTest: 0.35
          });
        }
        hinge.add(mesh);
        hinge.rotation.x = -Math.PI * 0.5;
        hinge.visible = false;
        layerHolder.add(hinge);

        layerObjs.push({
          hinge: hinge,
          mesh: mesh,
          baseY: baseY,
          delay: sp.delay || 0,
          bobAmp: sp.bobAmp || 0
        });
      });
    }

    var pageObj = {
      idx: idx,
      item: item,
      group: g,
      uncoloredCv: uncoloredCv,
      coloredCv: coloredCv,
      liveCv: liveCv,
      liveCtx: liveCtx,
      pageTex: pageTex,
      layers: layerObjs,
      animStartTs: -1,
      coloredRatio: 0,
      lastRenderedRatio: -1,
      popped: false,
      setFlat: function () {
        this.animStartTs = -1;
        this.coloredRatio = 0;
        if (this.lastRenderedRatio !== 0) {
          this.liveCtx.clearRect(0, 0, this.liveCv.width, this.liveCv.height);
          this.liveCtx.drawImage(this.uncoloredCv, 0, 0);
          this.pageTex.needsUpdate = true;
          this.lastRenderedRatio = 0;
        }
        this.layers.forEach(function (l) {
          l.hinge.visible = false;
          l.hinge.rotation.x = -Math.PI * 0.5;
        });
      }
    };

    var cachedCover = window.MinestBoardBridge && window.MinestBoardBridge.getCachedCover(item);
    populateCutouts(cachedCover || null);

    if (!cachedCover && window.MinestBoardBridge && (item.thumb || item.asset)) {
      window.MinestBoardBridge.loadCover(item, function (im) {
        populateCutouts(im);
        if (pageObj.popped) {
          layerObjs.forEach(function (l) {
            l.hinge.visible = true;
            l.hinge.rotation.x = -0.085;
          });
        }
      });
    } else if (!cachedCover && item.thumb) {
      var im2 = new Image();
      if (!/^data:|^blob:/i.test(item.thumb)) im2.crossOrigin = 'anonymous';
      im2.onload = function () {
        populateCutouts(im2);
        if (pageObj.popped) {
          layerObjs.forEach(function (l) { l.hinge.visible = true; l.hinge.rotation.x = -0.085; });
        }
      };
      im2.src = item.thumb;
    }

    return pageObj;
  }

  function triggerPageChoreography(idx, replay) {
    if (!P.pages.length) return;
    idx = clamp(idx, 0, P.pages.length - 1);
    P.activeIdx = idx;
    P.targetCamX = idx * PAGE_W;

    var pg = P.pages[idx];
    if (replay || pg.coloredRatio < 0.99) {
      pg.setFlat();
      pg.animStartTs = performance.now();
    }
    // Keep upcoming pages to the right flat & uncolored until visited (just like the video!)
    for (var i = idx + 1; i < P.pages.length; i++) {
      if (!P.pages[i].popped) P.pages[i].setFlat();
    }
    syncBottomBar();
  }

  function tick(THREE, ts) {
    if (!overlay || !P.renderer || !P.scene || !P.camera) return;
    var dt = P.lastTs ? Math.min(0.05, (ts - P.lastTs) / 1000) : 1 / 60;
    P.lastTs = ts;
    var d60 = dt * 60;

    // Auto-Tour mode: smoothly advances to next page every 2.45s like the reference video!
    if (P.autoTour && P.pages.length > 1) {
      P.autoTimer += dt;
      if (P.autoTimer > 2.45) {
        P.autoTimer = 0;
        var nextIdx = (P.activeIdx + 1) % P.pages.length;
        if (nextIdx === 0) P.pages.forEach(function (p) { p.popped = false; p.setFlat(); });
        triggerPageChoreography(nextIdx, true);
      }
    }

    // Smooth camera dolly along accordion book + signature 3/4 desk perspective
    P.camX += (P.targetCamX - P.camX) * (1 - Math.pow(0.84, d60));
    var aspect = P.vw / Math.max(1, P.vh);
    var distZ = aspect < 0.72 ? 5.45 : 4.95;
    var camH = aspect < 0.72 ? 3.55 : 3.18;
    P.camera.position.set(P.camX - 0.36 + P.tiltX * 0.85, camH + P.tiltY * 0.45, distZ);
    P.camera.lookAt(P.camX, 0.38, -0.28);

    // Move shadow frustum with active camera X so crisp cardstock shadows never clip!
    if (P.sunLight) {
      P.sunLight.position.set(P.camX - 2.4, 6.2, 3.8);
      P.sunLight.target.position.set(P.camX, 0, -0.2);
      P.sunLight.target.updateMatrixWorld();
    }

    var showCrayon = false;

    P.pages.forEach(function (pg) {
      if (pg.animStartTs > 0) {
        var elapsed = (ts - pg.animStartTs) / 1000;

        // Phase A (0.10s -> 0.78s): 3D Rainbow Wax Crayon swoops in & scribbles across the page!
        var cProg = clamp((elapsed - 0.10) / 0.68, 0, 1);
        pg.coloredRatio = cProg;

        if (Math.abs(cProg - pg.lastRenderedRatio) > 0.02 || (cProg === 1 && pg.lastRenderedRatio < 1)) {
          pg.liveCtx.clearRect(0, 0, pg.liveCv.width, pg.liveCv.height);
          pg.liveCtx.drawImage(pg.uncoloredCv, 0, 0);
          if (cProg > 0.01) {
            pg.liveCtx.save();
            var wX = lerp(0, pg.liveCv.width + 90, cProg);
            pg.liveCtx.beginPath();
            pg.liveCtx.moveTo(0, 0);
            pg.liveCtx.lineTo(wX, 0);
            pg.liveCtx.lineTo(wX - 80, pg.liveCv.height);
            pg.liveCtx.lineTo(0, pg.liveCv.height);
            pg.liveCtx.closePath();
            pg.liveCtx.clip();
            pg.liveCtx.drawImage(pg.coloredCv, 0, 0);
            pg.liveCtx.restore();
          }
          pg.pageTex.needsUpdate = true;
          pg.lastRenderedRatio = cProg;
        }

        if (pg.idx === P.activeIdx && elapsed >= 0.04 && elapsed <= 0.86 && P.crayonRig) {
          showCrayon = true;
          var swoopIn = smoothstep(0.04, 0.14, elapsed) * (1 - smoothstep(0.74, 0.86, elapsed));
          var pageOriginX = pg.idx * PAGE_W;
          var scribX = lerp(-1.18, 1.18, cProg) + Math.sin(elapsed * 42) * 0.12;
          var scribZ = 0.56 + Math.cos(elapsed * 38) * 0.24;
          P.crayonRig.position.set(
            pageOriginX + scribX,
            lerp(1.45, 0.04 + Math.abs(Math.sin(elapsed * 44)) * 0.04, swoopIn),
            scribZ
          );
          P.crayonRig.rotation.z = Math.sin(elapsed * 36) * 0.08;
        }

        // Phase B (0.46s -> 1.32s): Staggered multi-layer cardstock spring pop-up!
        pg.layers.forEach(function (l) {
          var lt = clamp((elapsed - (0.46 + l.delay)) / 0.58, 0, 1);
          if (lt <= 0.005) {
            l.hinge.visible = false;
          } else {
            l.hinge.visible = true;
            var sp = springOut(lt);
            // Fold from flat (-PI/2) up to crisp 85° pop-up angle (-0.09 rad)!
            l.hinge.rotation.x = lerp(-Math.PI * 0.5, -0.085, sp);
            if (l.bobAmp && lt > 0.85) {
              l.hinge.position.y = l.baseY + Math.sin(ts * 0.0035 + pg.idx) * l.bobAmp;
            }
          }
        });

        if (elapsed > 1.45) {
          pg.popped = true;
        }
      } else if (pg.popped) {
        pg.layers.forEach(function (l) {
          if (l.bobAmp) {
            l.hinge.position.y = l.baseY + Math.sin(ts * 0.0035 + pg.idx) * l.bobAmp;
          }
        });
      }
    });

    if (P.crayonRig) P.crayonRig.visible = showCrayon;

    P.renderer.render(P.scene, P.camera);
    rafId = requestAnimationFrame(function (tNext) { tick(THREE, tNext); });
  }

  // =========================================================================
  // Pointer Swipe / Wheel / Tap-to-Open-Card Gestures
  // =========================================================================
  function bindGestures(el) {
    var down = false, sx = 0, sy = 0, lx = 0, ly = 0, moved = 0, startCamX = 0;

    el.addEventListener('pointerdown', function (e) {
      down = true;
      sx = lx = e.clientX;
      sy = ly = e.clientY;
      moved = 0;
      startCamX = P.targetCamX;
      P.autoTour = false;
      syncTourBtn();
    });

    function onMove(e) {
      var rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        P.tiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
        P.tiltY = ((e.clientY - rect.top) / rect.height - 0.5) * -0.35;
      }
      if (!down) return;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      moved += Math.hypot(dx, dy);
      var spanW = Math.max(260, rect.width || 393);
      var maxX = Math.max(0, (P.items.length - 1) * PAGE_W);
      P.targetCamX = clamp(startCamX - ((e.clientX - sx) / spanW) * PAGE_W * 1.15, -0.55, maxX + 0.55);
    }

    function onUp(e) {
      if (!down) return;
      down = false;
      var totalDx = (e.clientX || lx) - sx;
      if (moved < 9) {
        var rect = el.getBoundingClientRect();
        var rx = (e.clientX - rect.left) / Math.max(1, rect.width);
        var ry = (e.clientY - rect.top) / Math.max(1, rect.height);
        if (rx < 0.16 && P.activeIdx > 0) {
          haptic('selection');
          triggerPageChoreography(P.activeIdx - 1, false);
        } else if (rx > 0.84 && P.activeIdx < P.items.length - 1) {
          haptic('selection');
          triggerPageChoreography(P.activeIdx + 1, false);
        } else if (ry < 0.62) {
          var cur = P.items[P.activeIdx];
          if (cur && cur.cardId) openHostCard(cur);
          else triggerPageChoreography(P.activeIdx, true);
        }
      } else {
        var targetIdx = P.activeIdx;
        if (Math.abs(totalDx) > 42) {
          targetIdx = clamp(P.activeIdx + (totalDx < 0 ? 1 : -1), 0, P.items.length - 1);
        } else {
          targetIdx = clamp(Math.round(P.targetCamX / PAGE_W), 0, P.items.length - 1);
        }
        haptic('selection');
        triggerPageChoreography(targetIdx, false);
      }
    }

    var wheelLock = 0;
    function onWheel(e) {
      e.preventDefault();
      var now = performance.now();
      if (now - wheelLock < 320) return;
      var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      wheelLock = now;
      P.autoTour = false;
      syncTourBtn();
      var ni = clamp(P.activeIdx + (delta > 0 ? 1 : -1), 0, P.items.length - 1);
      if (ni !== P.activeIdx) {
        haptic('selection');
        triggerPageChoreography(ni, false);
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    gestureCleanup = function () {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }

  function openHostCard(item) {
    var b = getBoard();
    if (b && window.MinestAI && item.cardId) {
      haptic('medium');
      if (window.MinestAI.openCardIn && item.columnId) {
        window.MinestAI.openCardIn(b.id, item.columnId, item.cardId);
      } else if (window.MinestAI.openCard) {
        window.MinestAI.openCard(item.cardId);
      }
    }
  }

  // =========================================================================
  // HUD & Mode Switcher
  // =========================================================================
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
      b.className = 'mhc-seg-btn' + (m[0] === 'popbook' ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === 'popbook'));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'popbook') return;
        var dm = P.useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: dm });
        else if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dm });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: dm });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: dm });
        else if (m[0] === 'globes' && window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: dm });
        else if (m[0] === 'eurorack' && window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: dm });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function syncTourBtn() {
    if (!hudTourBtn) return;
    hudTourBtn.textContent = P.autoTour ? '❚❚ Tour' : '▶ Tour';
  }

  function syncBottomBar() {
    if (!bottomBar) return;
    var cur = P.items[P.activeIdx];
    var countTxt = (P.activeIdx + 1) + ' / ' + Math.max(1, P.items.length);
    bottomBar.innerHTML = '';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'mpb-pill-btn';
    prevBtn.textContent = '‹';
    prevBtn.disabled = P.activeIdx <= 0;
    prevBtn.setAttribute('aria-label', 'Previous pop-up page');
    prevBtn.onclick = function () {
      if (P.activeIdx > 0) triggerPageChoreography(P.activeIdx - 1, false);
    };

    var replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'mpb-pill-btn mpb-pill-main';
    replayBtn.innerHTML = '<span>✎ Crayon · ' + countTxt + '</span>';
    replayBtn.title = 'Replay rainbow crayon coloring & pop-up';
    replayBtn.onclick = function () {
      haptic('light');
      triggerPageChoreography(P.activeIdx, true);
    };

    bottomBar.appendChild(prevBtn);
    bottomBar.appendChild(replayBtn);

    if (cur && cur.cardId) {
      var openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'mpb-pill-btn mpb-pill-open';
      openBtn.textContent = 'Open Card ›';
      openBtn.onclick = function () { openHostCard(cur); };
      bottomBar.appendChild(openBtn);
    }

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'mpb-pill-btn';
    nextBtn.textContent = '›';
    nextBtn.disabled = P.activeIdx >= P.items.length - 1;
    nextBtn.setAttribute('aria-label', 'Next pop-up page');
    nextBtn.onclick = function () {
      if (P.activeIdx < P.items.length - 1) triggerPageChoreography(P.activeIdx + 1, false);
    };
    bottomBar.appendChild(nextBtn);
  }

  function rebuildBook() {
    P.items = collectItems();
    P.activeIdx = clamp(P.activeIdx, 0, Math.max(0, P.items.length - 1));
    if (hudSourceBtn) {
      if (P.useDemo) {
        hudSourceBtn.textContent = 'Demo · ' + P.items.length;
      } else if (window.MinestBoardBridge) {
        var info = window.MinestBoardBridge.collectCards(P.scopeListId);
        hudSourceBtn.textContent = info.cards.length ? info.label : ('Board · ' + P.items.length);
      } else {
        hudSourceBtn.textContent = 'Board · ' + P.items.length;
      }
    }
    ensureThree(function (THREE) {
      if (!overlay) return;
      mountThreeBook(THREE);
    });
  }

  function onResize() {
    if (!overlay || !P.renderer || !P.camera || !stageHost) return;
    P.vw = stageHost.clientWidth || window.innerWidth || 393;
    P.vh = stageHost.clientHeight || window.innerHeight || 852;
    var aspect = P.vw / Math.max(1, P.vh);
    P.camera.aspect = aspect;
    P.camera.fov = aspect < 0.72 ? 43 : 35;
    P.camera.updateProjectionMatrix();
    P.renderer.setSize(P.vw, P.vh, false);
  }

  function onKey(e) {
    if (!overlay || document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (P.activeIdx < P.items.length - 1) triggerPageChoreography(P.activeIdx + 1, false);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (P.activeIdx > 0) triggerPageChoreography(P.activeIdx - 1, false);
    } else if (e.key === ' ') {
      e.preventDefault();
      triggerPageChoreography(P.activeIdx, true);
    }
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo) rebuildBook();
    }
  }

  function open(opts) {
    if (overlay) return;
    if (window.MinestHelixCards && window.MinestHelixCards.isOpen()) window.MinestHelixCards.close(true);
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(true);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    P.useDemo = opts.demo != null ? !!opts.demo : false;
    P.autoTour = !!opts.tour;
    P.autoTimer = 0;
    P.activeIdx = opts.index || 0;
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mpb-root';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Popbook 3D Crayon Pop-Up Book Cards');

    stageHost = document.createElement('div');
    stageHost.className = 'mpb-stage';
    overlay.appendChild(stageHost);

    var hud = document.createElement('header');
    hud.className = 'mhc-hud mhc-hud-light';

    var leftG = document.createElement('div');
    leftG.className = 'mhc-hud-group';
    hudSourceBtn = document.createElement('button');
    hudSourceBtn.type = 'button';
    hudSourceBtn.className = 'mhc-pill-btn';
    hudSourceBtn.title = 'Switch Board / List / Demo';
    hudSourceBtn.onclick = function () {
      if (window.MinestBoardBridge) {
        window.MinestBoardBridge.openPicker(hudSourceBtn, {
          useDemo: P.useDemo,
          scopeListId: P.scopeListId,
          onChange: function (st) {
            P.useDemo = st.useDemo;
            P.scopeListId = st.scopeListId;
            P.activeIdx = 0;
            rebuildBook();
          }
        });
        return;
      }
      P.useDemo = !P.useDemo;
      P.activeIdx = 0;
      haptic('light');
      rebuildBook();
    };
    leftG.appendChild(hudSourceBtn);

    var rightG = document.createElement('div');
    rightG.className = 'mhc-hud-group';
    hudTourBtn = document.createElement('button');
    hudTourBtn.type = 'button';
    hudTourBtn.className = 'mhc-pill-btn';
    hudTourBtn.onclick = function () {
      P.autoTour = !P.autoTour;
      P.autoTimer = 0;
      syncTourBtn();
      haptic('selection');
    };
    syncTourBtn();

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close Popbook');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.onclick = function () { close(); };

    rightG.appendChild(hudTourBtn);
    rightG.appendChild(closeBtn);

    hud.appendChild(leftG);
    hud.appendChild(buildModeSwitchPill());
    hud.appendChild(rightG);
    overlay.appendChild(hud);

    bottomBar = document.createElement('div');
    bottomBar.className = 'mpb-bottom-bar';
    overlay.appendChild(bottomBar);

    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    rebuildBook();

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey, true);
    modalTimer = setInterval(checkModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || P.useDemo) return;
        rebuildBook();
      });
    }

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('mhc-entered');
    });
    haptic('light');
  }

  function close(immediate) {
    if (!overlay) return;
    disposeScene();
    clearInterval(modalTimer);
    if (unsubBridge) { unsubBridge(); unsubBridge = null; }
    if (window.MinestBoardBridge) window.MinestBoardBridge.closePicker();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey, true);
    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');

    var el = overlay;
    overlay = stageHost = hudSourceBtn = hudTourBtn = bottomBar = null;
    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestPopbookCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    goTo: function (i, replay) { triggerPageChoreography(i, replay); },
    isOpen: function () { return !!overlay; },
    state: function () {
      return { open: !!overlay, activeIdx: P.activeIdx, count: P.items.length, demo: P.useDemo, tour: P.autoTour };
    },
    version: '1.0.0'
  };
})();
