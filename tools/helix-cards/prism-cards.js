/* Minest Effect #2: Obscura 3D Prism Waterfall Cards (prism-cards.js)
 * Complete WebGL1/2 3D Curved Conveyor Waterfall + Real-Time Chromatic Optical Meniscus Shader:
 *  - 4 staggered columns of subdivided 3D curved cards rolling from a flat receding horizon table
 *    over a cylindrical waterfall drum into gentle free-fall tilt/drift below.
 *  - Two-pass FBO pipeline: Pass 1 renders 3D curved shaded card meshes; Pass 2 applies a physical
 *    optical glass meniscus bowl with radially pinched refraction, RGB wavelength chromatic dispersion,
 *    and thin-film iridescent rim interference matching the reference video 1:1.
 *  - Supports live Minest Board/List cards (with cover images & editorial typography) + Demo mode,
 *    1-finger/wheel/trackpad scrub, inertial momentum, auto-flow toggle, and tap-to-open Card Details.
 */
(function () {
  'use strict';
  if (window.MinestPrismCards) return;

  var DEMO_OBSCURA = [
    { id: 'obs-0', kind: 'orb-dark', title: 'OBSCURA\nVISUALS ©', body: 'A new spectrum has\nentered the room.', year: '2026', code: '[44]', c1: '#05070e', c2: '#0b4fd6', c3: '#dfe9f8' },
    { id: 'obs-1', kind: 'top-split', title: 'OBSCURA\nVISUALS ©', body: 'A new spectrum has\nentered the room.', year: '2026', code: '[44]', c1: '#dc5b28', c2: '#18363a', c3: '#7aa39b' },
    { id: 'obs-2', kind: 'Aurora-tall', title: 'OBSCURA\nVISUALS ©', body: 'A new spectrum has\nentered the room.', year: '2026', code: '[44]', c1: '#d9c6f8', c2: '#ff6ec7', c3: '#f7b249' },
    { id: 'obs-3', kind: 'orb-red', title: 'OBSCURA\nVISUALS ©', body: 'A new spectrum has\nentered the room.', year: '2026', code: '[44]', c1: '#140806', c2: '#e23a28', c3: '#faf5f0' },
    { id: 'obs-4', kind: 'full-bronze', title: 'OBSCURA\nVISUALS ©', body: 'Subtle haze & warm chromatic bloom.', year: '2026', code: '[44]', c1: '#e6dccb', c2: '#9a7e5f', c3: '#2e2014' },
    { id: 'obs-5', kind: 'full-sky', title: 'OBSCURA\nVISUALS ©', body: 'Atmospheric blue dispersion.', year: '2026', code: '[44]', c1: '#b8cffc', c2: '#6b9cf7', c3: '#c88ef8' },
    { id: 'obs-6', kind: 'bar-navy', title: 'OBSCURA\nVISUALS ©', body: 'Where colors\nbecome atmosphere.', year: '2026', code: '[44]', tag: '[5K]', c1: '#06121e', c2: '#155c9e', c3: '#74b3eb' },
    { id: 'obs-7', kind: 'bar-stripe', title: 'OBSCURA\nVISUALS ©', body: 'Where colors\nbecome atmosphere.', year: '2026', code: '[44]', tag: '[5K]', c1: '#150626', c2: '#5f23d9', c3: '#b983ff' },
    { id: 'obs-8', kind: 'orb-sky', title: 'OBSCURA\nVISUALS ©', body: 'A new spectrum has\nentered the room.', year: '2026', code: '[44]', c1: '#053ba6', c2: '#5a97eb', c3: '#ebe0d8' }
  ];

  var PALETTES = [
    { kind: 'orb-dark', c1: '#060a17', c2: '#0d53de', c3: '#e3ecfa' },
    { kind: 'top-split', c1: '#de5d2a', c2: '#17383c', c3: '#88b0a8' },
    { kind: 'Aurora-tall', c1: '#d5c4fa', c2: '#ff6bc4', c3: '#f8b64c' },
    { kind: 'orb-red', c1: '#160705', c2: '#e53d2a', c3: '#fcf7f2' },
    { kind: 'full-bronze', c1: '#e8dfd0', c2: '#9f8364', c3: '#332315' },
    { kind: 'bar-navy', c1: '#071524', c2: '#1762a8', c3: '#7cb9ef' },
    { kind: 'full-sky', c1: '#bad0fc', c2: '#6899f6', c3: '#cb92f8' },
    { kind: 'bar-stripe', c1: '#17072b', c2: '#6426e0', c3: '#be8aff' },
    { kind: 'orb-sky', c1: '#063ead', c2: '#5e9bef', c3: '#ece2da' }
  ];

  var COL_OFFSETS = [0.22, 0.56, 0.04, 0.36];

  var overlay = null;
  var canvas = null;
  var gl = null;
  var hudEl = null;
  var listBtnEl = null;
  var flowBtnEl = null;
  var hintEl = null;
  var rafId = 0;
  var idleTimer = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;
  var useDemo = false;
  var scopeListId = '__auto__';

  var P = {
    cards: [],
    textures: [],
    scroll: 0,
    vel: 0,
    autoFlow: true,
    autoSpeed: 0.24, // cards per second gentle gallery flow matching video
    dragging: false,
    vw: 1200,
    vh: 900,
    dpr: 1,
    fbo: null,
    fboTex: null,
    fboDepth: null,
    fboW: 0,
    fboH: 0,
    progCard: null,
    progLens: null,
    cardMesh: null,
    quadBuf: null,
    lastTs: 0,
    lensStrength: 1.0,
    renderedSlots: [] // for accurate hit-testing on tap
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function haptic(k) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

  function getBoard() {
    try { return window.MinestAI && window.MinestAI.board ? window.MinestAI.board() : null; } catch (e) { return null; }
  }

  function collectCards() {
    if (useDemo) return DEMO_OBSCURA.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(scopeListId);
      if (res.cards.length) {
        return res.cards.map(function (c, i) {
          var pal = PALETTES[i % PALETTES.length];
          var c1 = c.hasExplicitCoverColor ? c.coverColor : pal.c1;
          var c2 = c.hasExplicitCoverColor ? c.coverColor : pal.c2;
          return {
            id: c.id,
            cardId: c.cardId,
            columnId: c.columnId,
            // Use 'top-split' whenever the card has a cover image so the full cover photo + title display crisp & unclipped!
            kind: c.hasImage ? 'top-split' : pal.kind,
            title: c.title,
            headerTag: c.columnTitle.toUpperCase().slice(0, 18) + ' ©',
            body: c.desc || c.columnTitle,
            year: c.boardTitle.slice(0, 8),
            code: '[' + String(i + 1).padStart(2, '0') + ']',
            tag: c.complete ? '[DONE]' : ('[' + c.columnTitle.slice(0, 6) + ']'),
            thumb: c.thumb,
            asset: c.asset,
            c1: c1,
            c2: c2,
            c3: pal.c3,
            isDemo: false
          };
        });
      }
    }
    var board = getBoard();
    if (!board || !Array.isArray(board.columns)) {
      return DEMO_OBSCURA.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }

    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = scopeListId;
    if (eff === '__auto__') {
      if (hf && hf !== 'all') {
        var cm = board.columns.find(function (c) { return String(c.id) === String(hf); });
        var cl = cm && cm.cards ? cm.cards.length : 0;
        var tl = board.columns.reduce(function (s, c) { return s + ((c.cards && c.cards.length) || 0); }, 0);
        eff = (cl >= 6 || tl <= cl) ? hf : 'all';
      } else eff = 'all';
    }

    var raw = [];
    if (window.MinestImageViews && window.MinestImageViews.cards) {
      raw = window.MinestImageViews.cards(board, eff, '', true);
    } else {
      board.columns.forEach(function (col) {
        if (eff !== 'all' && String(col.id) !== String(eff)) return;
        (col.cards || []).forEach(function (c) {
          raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title }));
        });
      });
    }
    if (!raw.length) return DEMO_OBSCURA.map(function (d) { return Object.assign({}, d, { isDemo: true }); });

    return raw.map(function (c, i) {
      var pal = PALETTES[i % PALETTES.length];
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var desc = plain(c.meaning || c.desc || '');
      var colName = plain(c.columnTitle || 'MINEST');
      return {
        id: String(c.id),
        columnId: c.columnId,
        kind: pal.kind,
        title: plain(c.title) || 'Untitled',
        headerTag: colName.toUpperCase().slice(0, 18) + ' ©',
        body: desc || (colName + ' · Active Study Card'),
        year: '2026',
        code: '[' + String(i + 1).padStart(2, '0') + ']',
        tag: c.complete ? '[DONE]' : '[CARD]',
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        c1: pal.c1,
        c2: pal.c2,
        c3: pal.c3,
        isDemo: false
      };
    });
  }

  // =========================================================================
  // High-DPI Editorial Obscura Card Canvas Texture Generator (512 x 640)
  // =========================================================================
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    if (window.MinestBoardBridge && window.MinestBoardBridge.wrapText) {
      return window.MinestBoardBridge.wrapText(ctx, text, maxW, maxLines);
    }
    var rawLines = String(text || '').split('\n');
    var out = [];
    rawLines.forEach(function (rl) {
      var words = rl.split(/\s+/).filter(Boolean);
      if (!words.length) return;
      var line = words[0];
      for (var i = 1; i < words.length; i++) {
        var test = line + ' ' + words[i];
        if (ctx.measureText(test).width <= maxW) {
          line = test;
        } else {
          out.push(line);
          line = words[i];
        }
      }
      out.push(line);
    });
    if (out.length > maxLines) {
      out = out.slice(0, maxLines);
      out[maxLines - 1] = out[maxLines - 1].replace(/\.*$/, '…');
    }
    return out;
  }

  function renderCardCanvas(card, loadedImg) {
    var W = 512, H = 640, R = 28;
    var cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    roundRectPath(ctx, 2, 2, W - 4, H - 4, R);
    ctx.clip();

    // Base warm gallery paper stock
    ctx.fillStyle = '#f4f0ec';
    ctx.fillRect(0, 0, W, H);

    var k = card.kind;
    var isDemo = !!card.isDemo;
    var brandLines = isDemo ? ['OBSCURA', 'VISUALS ©'] : [card.headerTag || 'MINEST ©'];

    if (k === 'full-bronze' || k === 'full-sky') {
      var gFull = ctx.createLinearGradient(0, 0, W, H);
      gFull.addColorStop(0, card.c1);
      gFull.addColorStop(0.58, card.c2);
      gFull.addColorStop(1, card.c3);
      ctx.fillStyle = gFull;
      ctx.fillRect(0, 0, W, H);

      // Soft organic atmospheric glow blob
      var rg = ctx.createRadialGradient(W * 0.28, H * 0.72, 10, W * 0.35, H * 0.68, W * 0.65);
      rg.addColorStop(0, k === 'full-bronze' ? 'rgba(42,26,14,0.72)' : 'rgba(225,170,255,0.68)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);

      if (loadedImg) {
        ctx.save();
        roundRectPath(ctx, 32, 118, W - 64, 340, 20);
        ctx.clip();
        drawCoverImg(ctx, loadedImg, 32, 118, W - 64, 340);
        ctx.restore();
      }

      ctx.fillStyle = '#19191c';
      ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
      if (isDemo) {
        ctx.fillText('OBSCURA', 34, 68);
        ctx.fillText('VISUALS ©', 34, 98);
      } else {
        ctx.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif';
        wrapLines(ctx, card.title, W - 120, 2).forEach(function (ln, idx) {
          ctx.fillText(ln, 34, 66 + idx * 32);
        });
      }
      ctx.font = '600 17px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.year, W - 82, 46);
      ctx.fillText(card.code, W - 76, H - 56);

      ctx.fillStyle = 'rgba(25,25,28,0.78)';
      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
      wrapLines(ctx, card.body, W - 130, 2).forEach(function (ln, idx) {
        ctx.fillText(ln, 34, H - 72 + idx * 23);
      });
    } else if (k === 'orb-dark' || k === 'orb-red' || k === 'orb-sky') {
      // Iconic centered circular gradient orb
      var cx = W * 0.5, cy = H * 0.42, rad = 216;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.clip();

      if (loadedImg) {
        drawCoverImg(ctx, loadedImg, cx - rad, cy - rad, rad * 2, rad * 2);
        ctx.fillStyle = 'rgba(10,16,34,0.34)';
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      } else {
        var og = ctx.createLinearGradient(cx, cy - rad, cx, cy + rad);
        if (k === 'orb-dark') {
          og.addColorStop(0, '#04060d');
          og.addColorStop(0.52, '#0c4cd4');
          og.addColorStop(0.84, '#8db5ef');
          og.addColorStop(1, '#e8dfd8');
        } else if (k === 'orb-red') {
          og.addColorStop(0, '#120605');
          og.addColorStop(0.38, '#df3b27');
          og.addColorStop(0.68, '#f8e6df');
          og.addColorStop(1, '#ffffff');
        } else {
          og.addColorStop(0, '#04389e');
          og.addColorStop(0.55, '#68a2ef');
          og.addColorStop(1, '#ebe0d6');
        }
        ctx.fillStyle = og;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

        if (k === 'orb-red') {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(0.24);
          var streak = ctx.createLinearGradient(0, -rad, 0, rad);
          streak.addColorStop(0, '#080505');
          streak.addColorStop(0.45, '#e83824');
          streak.addColorStop(0.75, '#fff5f0');
          ctx.fillStyle = streak;
          ctx.fillRect(-rad, -rad, rad * 2, rad * 1.4);
          ctx.restore();
        }
      }

      // Centered white title inside orb
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif';
      var orbLines = isDemo ? ['OBSCURA', 'VISUALS ©'] : wrapLines(ctx, card.title, rad * 1.55, 3);
      var startY = cy - ((orbLines.length - 1) * 16);
      orbLines.forEach(function (ln, idx) {
        ctx.fillText(ln, cx, startY + idx * 33);
      });
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#222226';
      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
      wrapLines(ctx, card.body, W - 150, 2).forEach(function (ln, idx) {
        ctx.fillText(ln, 34, H - 72 + idx * 23);
      });
      ctx.font = '600 17px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.year, W - 82, H - 48);
    } else if (k === 'top-split' || k === 'Aurora-tall') {
      var topH = k === 'Aurora-tall' ? 430 : 386;
      ctx.save();
      roundRectPath(ctx, 10, 10, W - 20, topH, 22);
      ctx.clip();
      if (loadedImg) {
        drawCoverImg(ctx, loadedImg, 10, 10, W - 20, topH);
        ctx.fillStyle = 'rgba(12,16,24,0.26)';
        ctx.fillRect(10, 10, W - 20, topH);
      } else {
        var sg = ctx.createLinearGradient(0, 0, W, topH);
        sg.addColorStop(0, card.c1);
        sg.addColorStop(0.55, card.c2);
        sg.addColorStop(1, card.c3);
        ctx.fillStyle = sg;
        ctx.fillRect(10, 10, W - 20, topH);

        var glow = ctx.createRadialGradient(W * 0.25, topH * 0.85, 10, W * 0.35, topH * 0.75, W * 0.75);
        glow.addColorStop(0, k === 'Aurora-tall' ? 'rgba(255,120,185,0.75)' : 'rgba(235,180,160,0.72)');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(10, 10, W - 20, topH);
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 27px -apple-system, BlinkMacSystemFont, sans-serif';
      var tLines = isDemo ? brandLines : wrapLines(ctx, card.title, W - 140, 2);
      tLines.forEach(function (ln, idx) {
        ctx.fillText(ln, 34, 54 + idx * 31);
      });
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.year, W - 78, 46);
      ctx.restore();

      ctx.fillStyle = '#202024';
      ctx.font = '500 18.5px -apple-system, BlinkMacSystemFont, sans-serif';
      wrapLines(ctx, card.body, W - 140, 2).forEach(function (ln, idx) {
        ctx.fillText(ln, 34, topH + 56 + idx * 24);
      });
      ctx.font = '600 17px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.code, W - 76, H - 72);
    } else {
      // Minimalist header bar card ('bar-navy' / 'bar-stripe')
      var barH = 96;
      ctx.save();
      roundRectPath(ctx, 10, 10, W - 20, barH, 18);
      ctx.clip();
      var bg = ctx.createLinearGradient(0, 0, W, barH);
      bg.addColorStop(0, card.c1);
      bg.addColorStop(0.65, card.c2);
      bg.addColorStop(1, card.c3);
      ctx.fillStyle = bg;
      ctx.fillRect(10, 10, W - 20, barH);

      if (k === 'bar-stripe') {
        ctx.strokeStyle = 'rgba(215, 185, 255, 0.42)';
        ctx.lineWidth = 10;
        for (var sx = -80; sx < W + 80; sx += 30) {
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 75, barH + 20);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 25px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(brandLines[0], 30, 50);
      if (brandLines[1]) ctx.fillText(brandLines[1], 30, 78);
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.year, W - 76, 62);
      ctx.restore();

      if (loadedImg) {
        ctx.save();
        roundRectPath(ctx, 48, 138, W - 96, 250, 18);
        ctx.clip();
        drawCoverImg(ctx, loadedImg, 48, 138, W - 96, 250);
        ctx.restore();
      }

      ctx.fillStyle = '#232328';
      ctx.textAlign = 'center';
      ctx.font = isDemo ? '500 20px -apple-system, BlinkMacSystemFont, sans-serif' : '600 24px -apple-system, BlinkMacSystemFont, sans-serif';
      var centerText = isDemo ? card.body : (card.title + (card.body ? '\n' + card.body : ''));
      var cLines = wrapLines(ctx, centerText, W - 110, 3);
      var baseMidY = loadedImg ? 445 : 345;
      cLines.forEach(function (ln, idx) {
        ctx.fillText(ln, W * 0.5, baseMidY + idx * 28);
      });

      ctx.textAlign = 'left';
      ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(card.tag || '[5K]', 32, H - 36);
      ctx.fillText(card.code || '[44]', W - 74, H - 36);
    }

    // Subtle crisp paper border
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.065)';
    ctx.lineWidth = 3;
    roundRectPath(ctx, 2, 2, W - 4, H - 4, R);
    ctx.stroke();

    ctx.restore();
    return cv;
  }

  function drawCoverImg(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth || img.width || 1;
    var ih = img.naturalHeight || img.height || 1;
    var sc = Math.max(w / iw, h / ih);
    var dw = iw * sc, dh = ih * sc;
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
  }

  // =========================================================================
  // WebGL Shaders & 3D Curved Waterfall Pipeline
  // =========================================================================
  var VS_CARD = [
    'attribute vec2 aUv;',
    'uniform mat4 uProj;',
    'uniform mat4 uView;',
    'uniform float uS;',         // stream center coordinate of card
    'uniform float uColX;',      // world X of column
    'uniform float uCardW;',
    'uniform float uCardL;',
    'uniform float uRollZ;',     // subtle free-fall tilt
    'uniform float uRollY;',
    'uniform float uDriftX;',
    'varying vec2 vUv;',
    'varying float vShade;',
    '',
    '// C1-continuous 3D conveyor -> cylindrical waterfall -> free-fall curve',
    'void evalCurve(float s, out float y, out float z, out vec3 nrm) {',
    '  float R = 1.48;',
    '  float yDeck = 1.78;',
    '  float zLip = 0.10;',
    '  if (s <= 0.0) {',
    '    // Flat upper receding horizon table viewed from slightly above',
    '    float d = -s * 1.95;',
    '    y = yDeck - d * 0.03;',
    '    z = zLip - d;',
    '    nrm = normalize(vec3(0.0, 1.0, 0.03));',
    '  } else if (s <= 1.0) {',
    '    // Smooth 90-deg cylindrical waterfall bend',
    '    float ang = s * 1.5707963;',
    '    y = (yDeck - R) + R * cos(ang);',
    '    z = zLip + R * sin(ang);',
    '    nrm = vec3(0.0, cos(ang), sin(ang));',
    '  } else {',
    '    // Vertical waterfall drop below drum',
    '    float drop = (s - 1.0) * 2.35;',
    '    y = (yDeck - R) - drop;',
    '    z = zLip + R + drop * 0.06;',
    '    nrm = normalize(vec3(0.0, -0.06, 1.0));',
    '  }',
    '}',
    '',
    'void main() {',
    '  vUv = aUv;',
    '  // aUv.y = 0 is top of card (trailing), aUv.y = 1 is bottom of card (leading down waterfall)',
    '  float localS = uS + (aUv.y - 0.5) * uCardL;',
    '  float y, z;',
    '  vec3 nrm;',
    '  evalCurve(localS, y, z, nrm);',
    '  float x = uColX + (aUv.x - 0.5) * uCardW;',
    '',
    '  // Once card detaches into free-fall (uS > 1.05), add gentle organic sheet tumble & drift',
    '  float fallT = clamp((uS - 0.95) / 0.85, 0.0, 1.0);',
    '  fallT = fallT * fallT * (3.0 - 2.0 * fallT);',
    '  if (fallT > 0.001) {',
    '    float cy, cz; vec3 cn;',
    '    evalCurve(uS, cy, cz, cn);',
    '    vec3 rel = vec3(x - uColX, y - cy, z - cz);',
    '    float rz = uRollZ * fallT;',
    '    float cz1 = cos(rz), sz1 = sin(rz);',
    '    rel.xy = mat2(cz1, -sz1, sz1, cz1) * rel.xy;',
    '    float ry = uRollY * fallT;',
    '    float cy1 = cos(ry), sy1 = sin(ry);',
    '    rel.xz = mat2(cy1, sy1, -sy1, cy1) * rel.xz;',
    '    x = uColX + uDriftX * fallT + rel.x;',
    '    y = cy + rel.y;',
    '    z = cz + rel.z;',
    '  }',
    '',
    '  vec3 lightDir = normalize(vec3(0.18, 0.72, 0.67));',
    '  vShade = 0.88 + 0.14 * clamp(dot(nrm, lightDir), 0.0, 1.0);',
    '  gl_Position = uProj * uView * vec4(x, y, z, 1.0);',
    '}'
  ].join('\n');

  var FS_CARD = [
    'precision highp float;',
    'varying vec2 vUv;',
    'varying float vShade;',
    'uniform sampler2D uTex;',
    'uniform float uAlpha;',
    'void main() {',
    '  vec4 c = texture2D(uTex, vUv);',
    '  if (c.a < 0.02) discard;',
    '  vec3 lit = min(vec3(1.0), c.rgb * vShade);',
    '  gl_FragColor = vec4(lit, c.a * uAlpha);',
    '}'
  ].join('\n');

  var VS_LENS = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}'
  ].join('\n');

  // Optical Chromatic Meniscus Bowl Shader matching Obscura reference video 1:1
  var FS_LENS = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform sampler2D uScene;',
    'uniform vec2 uRes;',
    'uniform float uStrength;',
    '',
    'vec3 spectralRim(float t) {',
    '  // Iridescent cyan -> cobalt -> violet -> magenta -> warm gold thin-film spectrum',
    '  vec3 a = vec3(0.55, 0.62, 0.78);',
    '  vec3 b = vec3(0.45, 0.38, 0.32);',
    '  vec3 c = vec3(1.0, 1.0, 1.0);',
    '  vec3 d = vec3(0.05, 0.32, 0.66);',
    '  return a + b * cos(6.28318 * (c * t + d));',
    '}',
    '',
    'void main() {',
    '  // Screen coordinates: vUv.y = 1 at top, 0 at bottom',
    '  float aspect = uRes.x / max(1.0, uRes.y);',
    '  // Normalize horizontally so the curved meniscus spans ~94% of viewport width on both portrait & landscape',
    '  float refAspect = clamp(aspect, 0.65, 1.32);',
    '  vec2 center = vec2(0.5, 1.04);',
    '  vec2 d = vec2((vUv.x - center.x) * (refAspect / 0.96), (vUv.y - center.y) * 1.18);',
    '  float r = length(d);',
    '  float R = 0.845;',
    '',
    '  // Fade lens cleanly near top horizon (vUv.y > 0.69) so receding table top stays crisp and unoccluded',
    '  float topFade = smoothstep(0.74, 0.54, vUv.y);',
    '  float active = topFade * uStrength;',
    '',
    '  vec4 base = texture2D(uScene, vUv);',
    '  if (r > R + 0.018 || active <= 0.001) {',
    '    gl_FragColor = base;',
    '    return;',
    '  }',
    '',
    '  // Meniscus rim zone inside the curved glass bowl (strongest optical bend & dispersion near r -> R)',
    '  float inside = clamp((R - r) / 0.145, 0.0, 1.0);',
    '  float rimBand = smoothstep(R + 0.005, R - 0.012, r) * (1.0 - smoothstep(R - 0.012, R - 0.145, r));',
    '  float pinchProfile = pow(1.0 - inside, 2.35) * step(r, R);',
    '',
    '  vec2 dir = normalize(d + vec2(0.0, 1e-5));',
    '  vec2 uvDisp = dir * pinchProfile * 0.058 * active;',
    '  vec2 tang = vec2(-dir.y, dir.x) * pinchProfile * 0.012 * active;',
    '',
    '  // True wavelength-separated RGB refraction (chromatic dispersion across card edges!)',
    '  vec2 uvR = clamp(vUv - uvDisp * 1.48 + tang, 0.002, 0.998);',
    '  vec2 uvY = clamp(vUv - uvDisp * 1.22 + tang * 0.4, 0.002, 0.998);',
    '  vec2 uvG = clamp(vUv - uvDisp * 0.96, 0.002, 0.998);',
    '  vec2 uvC = clamp(vUv - uvDisp * 0.72 - tang * 0.4, 0.002, 0.998);',
    '  vec2 uvB = clamp(vUv - uvDisp * 0.46 - tang, 0.002, 0.998);',
    '',
    '  vec3 sR = texture2D(uScene, uvR).rgb;',
    '  vec3 sY = texture2D(uScene, uvY).rgb;',
    '  vec3 sG = texture2D(uScene, uvG).rgb;',
    '  vec3 sC = texture2D(uScene, uvC).rgb;',
    '  vec3 sB = texture2D(uScene, uvB).rgb;',
    '',
    '  vec3 refracted = vec3(',
    '    (sR.r * 0.65 + sY.r * 0.35),',
    '    (sY.g * 0.25 + sG.g * 0.50 + sC.g * 0.25),',
    '    (sC.b * 0.35 + sB.b * 0.65)',
    '  );',
    '',
    '  // Amplify fiery/cyan spectral bloom where high-contrast card edges cross the meniscus rim',
    '  float chromaDiff = length(sR - sB);',
    '  vec3 prismBoost = vec3(1.0, 0.42, 0.08) * max(0.0, sR.r - sG.g) * 0.55',
    '                  + vec3(0.05, 0.72, 1.0) * max(0.0, sB.b - sR.r) * 0.65;',
    '  refracted += prismBoost * rimBand * active * 1.35;',
    '',
    '  // Subtle crystal glass body tint inside the bowl',
    '  float bowlMask = smoothstep(R + 0.003, R - 0.004, r);',
    '  vec3 col = mix(base.rgb, refracted, bowlMask * active);',
    '  col = mix(col, vec3(0.965, 0.978, 0.995), 0.045 * bowlMask * active);',
    '',
    '  // Razor-sharp iridescent thin-film rim line along r == R',
    '  float edgeLine = exp(-pow((r - (R - 0.0025)) / 0.0042, 2.0)) * active;',
    '  float innerGlow = exp(-pow((r - (R - 0.016)) / 0.018, 2.0)) * active;',
    '  float anglePhase = atan(d.y, d.x) * 0.65 + vUv.x * 1.7;',
    '  vec3 irid = spectralRim(anglePhase);',
    '  col = mix(col, irid * vec3(0.35, 0.88, 1.05), edgeLine * 0.78);',
    '  col += (irid - 0.35) * innerGlow * (0.22 + chromaDiff * 0.35);',
    '',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compileShader(g, type, src) {
    var sh = g.createShader(type);
    g.shaderSource(sh, src);
    g.compileShader(sh);
    if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) {
      var log = g.getShaderInfoLog(sh);
      g.deleteShader(sh);
      throw new Error('Prism shader error: ' + log);
    }
    return sh;
  }

  function createProgram(g, vsSrc, fsSrc) {
    var vs = compileShader(g, g.VERTEX_SHADER, vsSrc);
    var fs = compileShader(g, g.FRAGMENT_SHADER, fsSrc);
    var p = g.createProgram();
    g.attachShader(p, vs);
    g.attachShader(p, fs);
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) {
      throw new Error('Prism link error: ' + g.getProgramInfoLog(p));
    }
    return p;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovRad * 0.5);
    var nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }

  function mat4LookAt(eye, target, up) {
    var zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    var zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    var xx = up[1] * zz - up[2] * zy;
    var xy = up[2] * zx - up[0] * zz;
    var xz = up[0] * zy - up[1] * zx;
    var xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy;
    var yy = zz * xx - zx * xz;
    var yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
      1
    ]);
  }

  function buildSubdividedCardMesh(g, segsY) {
    var verts = [];
    var indices = [];
    var nx = 2, ny = segsY || 26;
    for (var j = 0; j <= ny; j++) {
      var v = j / ny;
      for (var i = 0; i <= nx; i++) {
        var u = i / nx;
        verts.push(u, v);
      }
    }
    var row = nx + 1;
    for (var j2 = 0; j2 < ny; j2++) {
      for (var i2 = 0; i2 < nx; i2++) {
        var a = j2 * row + i2;
        var b = a + 1;
        var c = a + row;
        var d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    var vbo = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, vbo);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(verts), g.STATIC_DRAW);

    var ibo = g.createBuffer();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ibo);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), g.STATIC_DRAW);
    return { vbo: vbo, ibo: ibo, count: indices.length };
  }

  function initGL() {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false }) ||
         canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return false;

    P.progCard = createProgram(gl, VS_CARD, FS_CARD);
    P.progLens = createProgram(gl, VS_LENS, FS_LENS);

    P.progCard.locs = {
      aUv: gl.getAttribLocation(P.progCard, 'aUv'),
      uProj: gl.getUniformLocation(P.progCard, 'uProj'),
      uView: gl.getUniformLocation(P.progCard, 'uView'),
      uS: gl.getUniformLocation(P.progCard, 'uS'),
      uColX: gl.getUniformLocation(P.progCard, 'uColX'),
      uCardW: gl.getUniformLocation(P.progCard, 'uCardW'),
      uCardL: gl.getUniformLocation(P.progCard, 'uCardL'),
      uRollZ: gl.getUniformLocation(P.progCard, 'uRollZ'),
      uRollY: gl.getUniformLocation(P.progCard, 'uRollY'),
      uDriftX: gl.getUniformLocation(P.progCard, 'uDriftX'),
      uTex: gl.getUniformLocation(P.progCard, 'uTex'),
      uAlpha: gl.getUniformLocation(P.progCard, 'uAlpha')
    };

    P.progLens.locs = {
      aPos: gl.getAttribLocation(P.progLens, 'aPos'),
      uScene: gl.getUniformLocation(P.progLens, 'uScene'),
      uRes: gl.getUniformLocation(P.progLens, 'uRes'),
      uStrength: gl.getUniformLocation(P.progLens, 'uStrength')
    };

    P.cardMesh = buildSubdividedCardMesh(gl, 28);

    P.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, P.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    return true;
  }

  function resizeFBO() {
    if (!gl || !overlay) return;
    P.vw = overlay.clientWidth || window.innerWidth || 1200;
    P.vh = overlay.clientHeight || window.innerHeight || 900;
    P.dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, Math.round(P.vw * P.dpr));
    var h = Math.max(2, Math.round(P.vh * P.dpr));
    if (canvas.width === w && canvas.height === h && P.fbo) return;

    canvas.width = w;
    canvas.height = h;
    P.fboW = w;
    P.fboH = h;

    if (P.fbo) gl.deleteFramebuffer(P.fbo);
    if (P.fboTex) gl.deleteTexture(P.fboTex);
    if (P.fboDepth) gl.deleteRenderbuffer(P.fboDepth);

    P.fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, P.fboTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    P.fboDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, P.fboDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

    P.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, P.fboTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, P.fboDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function uploadCardTexture(cv, existingTex) {
    if (!gl) return null;
    var tex = existingTex || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return tex;
  }

  function buildTextures() {
    if (!gl) return;
    P.textures.forEach(function (t) { if (t) gl.deleteTexture(t); });
    P.textures = P.cards.map(function (c, idx) {
      var cv = renderCardCanvas(c, null);
      var tex = uploadCardTexture(cv, null);

      // Async load cover image or cloud asset to upgrade texture seamlessly
      function applyImgUrl(url) {
        if (!url) return;
        var img = new Image();
        if (!/^data:|^blob:/i.test(url)) img.crossOrigin = 'anonymous';
        img.onload = function () {
          if (!gl || !overlay || P.cards[idx] !== c) return;
          var cv2 = renderCardCanvas(c, img);
          uploadCardTexture(cv2, tex);
        };
        img.src = url;
      }

      if (c.thumb) applyImgUrl(c.thumb);
      if (c.asset && window.MinestImageViews && window.MinestImageViews.cloudAsset) {
        window.MinestImageViews.cloudAsset(c.asset, false).then(function (u) {
          if (u) applyImgUrl(u);
        }).catch(function () {});
      }
      return tex;
    });
  }

  function cardHash(idx, col) {
    var h = Math.sin((idx * 17.31 + col * 43.17) * 1.37) * 43758.5453;
    return h - Math.floor(h);
  }

  function projectToScreen(x, y, z, proj, view) {
    var vx = view[0] * x + view[4] * y + view[8] * z + view[12];
    var vy = view[1] * x + view[5] * y + view[9] * z + view[13];
    var vz = view[2] * x + view[6] * y + view[10] * z + view[14];
    var vw = view[3] * x + view[7] * y + view[11] * z + view[15];
    var cx = proj[0] * vx + proj[4] * vy + proj[8] * vz + proj[12] * vw;
    var cy = proj[1] * vx + proj[5] * vy + proj[9] * vz + proj[13] * vw;
    var cw = proj[3] * vx + proj[7] * vy + proj[11] * vz + proj[15] * vw;
    if (cw <= 0.01) return null;
    return {
      sx: (cx / cw * 0.5 + 0.5) * P.vw,
      sy: (0.5 - cy / cw * 0.5) * P.vh
    };
  }

  function renderWebGL() {
    if (!gl || !P.fbo || !P.textures.length) return;
    var aspect = P.fboW / Math.max(1, P.fboH);
    // Camera sits ABOVE yDeck (camY = 3.15 > 1.78) looking slightly downward so the flat 4-column
    // horizon table is viewed from above with clean white studio margin on top, left, and right!
    var baseDist = 8.45;
    var camDist = aspect < 1.18 ? (baseDist * (1.18 / Math.max(0.46, aspect)) * 0.88) : baseDist;
    var camY = aspect < 0.75 ? 4.35 : 3.18;
    var lookY = aspect < 0.75 ? -0.15 : -0.08;
    var fov = (35 * Math.PI) / 180;

    var proj = mat4Perspective(fov, aspect, 0.5, 42.0);
    var view = mat4LookAt([0, camY, camDist], [0, lookY, 0.25], [0, 1, 0]);

    // ---- PASS 1: Render 3D Curved Waterfall Cards to FBO ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.fbo);
    gl.viewport(0, 0, P.fboW, P.fboH);
    gl.clearColor(0.961, 0.961, 0.963, 1.0); // #f5f5f6 gallery white
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(P.progCard);
    var L = P.progCard.locs;
    gl.uniformMatrix4fv(L.uProj, false, proj);
    gl.uniformMatrix4fv(L.uView, false, view);

    gl.bindBuffer(gl.ARRAY_BUFFER, P.cardMesh.vbo);
    gl.enableVertexAttribArray(L.aUv);
    gl.vertexAttribPointer(L.aUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, P.cardMesh.ibo);

    var cardW = 1.06;
    var cardL = 0.54; // arc length in s units
    var spacing = 0.72; // stream interval between consecutive cards in a column
    var colGap = 1.18;
    var nCards = P.cards.length;

    P.renderedSlots.length = 0;

    for (var col = 0; col < 4; col++) {
      var colX = (col - 1.5) * colGap;
      var phase = P.scroll + COL_OFFSETS[col];
      var baseSlot = Math.floor(phase / spacing);

      for (var k = -5; k <= 4; k++) {
        var slot = baseSlot - k;
        var s = (phase - slot * spacing);
        if (s < -2.65 || s > 2.35) continue;

        var cardIdx = (((slot * 4 + col) % nCards) + nCards) % nCards;
        var h1 = cardHash(slot, col);
        var h2 = cardHash(slot + 19, col + 3);
        var rollZ = (h1 - 0.5) * 0.22; // ±6.3 deg organic tilt in free-fall
        var rollY = (h2 - 0.5) * 0.24;
        var driftX = (h1 - 0.5) * 0.14;
        var alpha = s < -2.2 ? clamp((s + 2.65) / 0.45, 0, 1) : (s > 1.95 ? clamp((2.35 - s) / 0.40, 0, 1) : 1.0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, P.textures[cardIdx]);
        gl.uniform1i(L.uTex, 0);
        gl.uniform1f(L.uS, s);
        gl.uniform1f(L.uColX, colX);
        gl.uniform1f(L.uCardW, cardW);
        gl.uniform1f(L.uCardL, cardL);
        gl.uniform1f(L.uRollZ, rollZ);
        gl.uniform1f(L.uRollY, rollY);
        gl.uniform1f(L.uDriftX, driftX);
        gl.uniform1f(L.uAlpha, alpha);

        gl.drawElements(gl.TRIANGLES, P.cardMesh.count, gl.UNSIGNED_SHORT, 0);

        // Record approximate screen center for tap hit-testing
        if (s > -0.6 && s < 1.85) {
          var approxY = s <= 1.0 ? (2.05 - 1.62 + 1.62 * Math.cos(s * 1.57)) : (0.43 - (s - 1.0) * 2.65);
          var approxZ = s <= 1.0 ? (0.15 + 1.62 * Math.sin(s * 1.57)) : 1.77;
          var pt = projectToScreen(colX, approxY, approxZ, proj, view);
          if (pt) P.renderedSlots.push({ cardIdx: cardIdx, sx: pt.sx, sy: pt.sy, s: s });
        }
      }
    }

    // ---- PASS 2: Chromatic Optical Glass Meniscus Post-Process to Screen ----
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, P.fboW, P.fboH);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    gl.useProgram(P.progLens);
    var LL = P.progLens.locs;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, P.fboTex);
    gl.uniform1i(LL.uScene, 0);
    gl.uniform2f(LL.uRes, P.fboW, P.fboH);
    gl.uniform1f(LL.uStrength, P.lensStrength);

    gl.bindBuffer(gl.ARRAY_BUFFER, P.quadBuf);
    gl.enableVertexAttribArray(LL.aPos);
    gl.vertexAttribPointer(LL.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function step(ts) {
    if (!overlay) return;
    var dt = P.lastTs ? Math.min(0.05, (ts - P.lastTs) / 1000) : 1 / 60;
    P.lastTs = ts;

    if (!P.dragging) {
      if (Math.abs(P.vel) > 0.0005) {
        P.scroll += P.vel * (dt * 60);
        P.vel *= Math.pow(0.935, dt * 60);
      } else {
        P.vel = 0;
        if (P.autoFlow) {
          P.scroll += P.autoSpeed * dt;
        }
      }
    }

    renderWebGL();
    rafId = requestAnimationFrame(step);
  }

  function wakeHud() {
    if (!hudEl) return;
    hudEl.classList.remove('mhc-hud-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (hudEl) hudEl.classList.add('mhc-hud-idle');
    }, 2600);
  }

  function updateLabels() {
    if (!listBtnEl || !flowBtnEl) return;
    flowBtnEl.textContent = P.autoFlow ? 'Flow · On' : 'Flow · Pause';
    if (useDemo || (P.cards[0] && P.cards[0].isDemo)) {
      listBtnEl.textContent = 'Obscura · ' + P.cards.length;
      return;
    }
    var b = getBoard();
    var label = 'All';
    if (b && scopeListId !== 'all' && scopeListId !== '__auto__') {
      var col = (b.columns || []).find(function (c) { return String(c.id) === String(scopeListId); });
      if (col) label = plain(col.title) || 'List';
    }
    listBtnEl.textContent = label + ' · ' + P.cards.length;
  }

  function showHint(msg) {
    if (!hintEl) return;
    hintEl.textContent = msg;
    hintEl.classList.add('mhc-hint-show');
    clearTimeout(hintEl._t);
    hintEl._t = setTimeout(function () {
      if (hintEl) hintEl.classList.remove('mhc-hint-show');
    }, 2300);
  }

  function handleTap(x, y) {
    var best = null, bestD = 95;
    for (var i = 0; i < P.renderedSlots.length; i++) {
      var sl = P.renderedSlots[i];
      var d = Math.hypot(sl.sx - x, sl.sy - y);
      if (d < bestD) { bestD = d; best = sl; }
    }
    if (!best) return;
    var card = P.cards[best.cardIdx];
    if (!card) return;
    if (card.isDemo) {
      showHint('Obscura Demo Card — tap list pill top-left for Board cards');
      return;
    }
    var b = getBoard();
    if (b && window.MinestAI) {
      haptic('medium');
      if (window.MinestAI.openCardIn && card.columnId) window.MinestAI.openCardIn(b.id, card.columnId, card.id);
      else if (window.MinestAI.openCard) window.MinestAI.openCard(card.id);
    }
  }

  function bindInput(el) {
    var down = false, lastY = 0, moved = 0, samples = [], downX = 0, downY = 0;
    function push(ds) {
      var now = performance.now();
      samples.push({ t: now, ds: ds });
      while (samples.length > 1 && now - samples[0].t > 90) samples.shift();
    }
    function relVel() {
      if (samples.length < 2) return 0;
      var dt = (samples[samples.length - 1].t - samples[0].t) / 1000;
      if (dt < 0.008) return 0;
      var s = 0;
      for (var i = 1; i < samples.length; i++) s += samples[i].ds;
      return clamp((s / dt) / 60, -0.14, 0.14);
    }

    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.mhc-hud')) return;
      down = true;
      P.dragging = true;
      P.vel = 0;
      lastY = downY = e.clientY;
      downX = e.clientX;
      moved = 0;
      samples.length = 0;
      push(0);
      el.classList.add('mhc-touching');
    });

    window.addEventListener('pointermove', function (e) {
      if (!down || !overlay) return;
      var dy = e.clientY - lastY;
      lastY = e.clientY;
      moved += Math.abs(dy);
      var ds = (dy / Math.max(320, P.vh)) * 2.1;
      P.scroll += ds;
      push(ds);
    });

    function up(e) {
      if (!down) return;
      down = false;
      P.dragging = false;
      if (overlay) overlay.classList.remove('mhc-touching');
      wakeHud();
      if (moved < 8) {
        handleTap(downX, downY);
      } else {
        P.vel = relVel();
      }
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      e.stopPropagation();
      wakeHud();
      var ds = (e.deltaY / Math.max(360, P.vh)) * 1.35;
      P.scroll += ds;
      P.vel = clamp(ds * 0.35, -0.09, 0.09);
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
    } else if (e.key === ' ') {
      e.preventDefault();
      P.autoFlow = !P.autoFlow;
      updateLabels();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      P.vel = 0.035;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      P.vel = -0.035;
    }
  }

  var unsubBridge = null;

  function cycleList() {
    if (window.MinestBoardBridge && listBtnEl) {
      window.MinestBoardBridge.openPicker(listBtnEl, {
        useDemo: useDemo,
        scopeListId: scopeListId,
        onChange: function (st) {
          useDemo = st.useDemo;
          scopeListId = st.scopeListId;
          P.cards = collectCards();
          buildTextures();
          updateLabels();
        }
      });
      return;
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns) || !b.columns.length) {
      useDemo = !useDemo;
    } else {
      var opts = ['all'].concat(b.columns.filter(function (c) { return c.cards && c.cards.length; }).map(function (c) { return String(c.id); })).concat(['__demo__']);
      var cur = useDemo ? '__demo__' : (scopeListId === '__auto__' ? 'all' : String(scopeListId));
      var nxt = opts[(opts.indexOf(cur) + 1) % opts.length];
      if (nxt === '__demo__') useDemo = true;
      else { useDemo = false; scopeListId = nxt; }
    }
    haptic('light');
    P.cards = collectCards();
    buildTextures();
    updateLabels();
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo) {
        P.cards = collectCards();
        buildTextures();
        updateLabels();
      }
    }
  }

  function buildModeSwitchPill(activeMode) {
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
      b.className = 'mhc-seg-btn' + (m[0] === activeMode ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === activeMode));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === activeMode) return;
        var demoNow = useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: demoNow });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: demoNow });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: demoNow });
        else if (m[0] === 'globes' && window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: demoNow });
        else if (m[0] === 'popbook' && window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: demoNow });
        else if (m[0] === 'eurorack' && window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: demoNow });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function open(opts) {
    if (overlay) return;
    if (window.MinestHelixCards && window.MinestHelixCards.isOpen()) window.MinestHelixCards.close(true);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    useDemo = !!opts.demo;
    scopeListId = opts.listId || '__auto__';
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mpc-light-stage';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Prism Waterfall Dynamic Cards');

    canvas = document.createElement('canvas');
    canvas.className = 'mpc-canvas';

    hudEl = document.createElement('header');
    hudEl.className = 'mhc-hud mhc-hud-light';

    var leftG = document.createElement('div');
    leftG.className = 'mhc-hud-group';
    listBtnEl = document.createElement('button');
    listBtnEl.type = 'button';
    listBtnEl.className = 'mhc-pill-btn';
    listBtnEl.setAttribute('aria-label', 'Switch card list');
    listBtnEl.addEventListener('click', function (e) { e.stopPropagation(); wakeHud(); cycleList(); });
    leftG.appendChild(listBtnEl);

    var midG = buildModeSwitchPill('prism');

    var rightG = document.createElement('div');
    rightG.className = 'mhc-hud-group';
    flowBtnEl = document.createElement('button');
    flowBtnEl.type = 'button';
    flowBtnEl.className = 'mhc-pill-btn';
    flowBtnEl.setAttribute('aria-label', 'Toggle waterfall auto-flow');
    flowBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeHud();
      P.autoFlow = !P.autoFlow;
      updateLabels();
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close Prism Cards');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); close(); });

    rightG.appendChild(flowBtnEl);
    rightG.appendChild(closeBtn);

    hudEl.appendChild(leftG);
    hudEl.appendChild(midG);
    hudEl.appendChild(rightG);

    hintEl = document.createElement('div');
    hintEl.className = 'mhc-hint mhc-hint-light';

    overlay.appendChild(canvas);
    overlay.appendChild(hudEl);
    overlay.appendChild(hintEl);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    P.scroll = 0;
    P.vel = 0;
    P.autoFlow = opts.autoFlow !== false;
    P.dragging = false;
    P.lastTs = 0;
    P.cards = collectCards();

    if (!initGL()) {
      close(true);
      return;
    }
    resizeFBO();
    buildTextures();
    updateLabels();
    bindInput(overlay);
    renderWebGL();

    window.addEventListener('resize', resizeFBO);
    window.addEventListener('keydown', onKey, true);
    modalTimer = setInterval(checkModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || useDemo) return;
        P.cards = collectCards();
        buildTextures();
        updateLabels();
      });
    }

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('mhc-entered');
    });
    wakeHud();
    showHint('Drag or scroll waterfall · Chromatic meniscus lens');
    rafId = requestAnimationFrame(step);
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
    window.removeEventListener('resize', resizeFBO);
    window.removeEventListener('keydown', onKey, true);

    if (gl) {
      P.textures.forEach(function (t) { if (t) gl.deleteTexture(t); });
      P.textures = [];
      if (P.fbo) gl.deleteFramebuffer(P.fbo);
      if (P.fboTex) gl.deleteTexture(P.fboTex);
      if (P.fboDepth) gl.deleteRenderbuffer(P.fboDepth);
      P.fbo = P.fboTex = P.fboDepth = null;
    }
    gl = null;

    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');
    var el = overlay;
    overlay = canvas = hudEl = listBtnEl = flowBtnEl = hintEl = null;

    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestPrismCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    isOpen: function () { return !!overlay; },
    state: function () { return { open: !!overlay, scroll: P.scroll, autoFlow: P.autoFlow, count: P.cards.length }; },
    version: '1.0.0'
  };
})();
