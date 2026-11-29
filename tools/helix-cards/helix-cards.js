/* Minest 3D Helix / Spine Dynamic Cards V1.0
 * Exact parametric 3D Spine -> S-Curve Ribbon -> Cylindrical Helix replication:
 *  - 1-finger vertical/tangent swipe with iOS inertial deceleration + rubber-band bounds
 *  - 2-finger pinch/spread (and trackpad pinch / wheel / presets) seamlessly morphing:
 *      zoom < 1.0  : compact inward elastic compression (springs back to 1.0 on release)
 *      zoom = 1.0  : signature shingled 3D tapering vertical spine with gentle S-sway
 *      zoom ~ 1.6  : sweeping full-screen S-ribbon, cards locked perpendicular to curve tangent
 *      zoom ~ 3.2  : wide-open 3D orbital helix with foreground pass + atmospheric background pass
 *  - Live Minest Board / List / Cloud Photo integration + native Card Detail Modal opening
 */
(function () {
  'use strict';
  if (window.MinestHelixCards) return;

  // Curated 16-color frosted acrylic palette modeled directly after the reference video's cards
  var PALETTE = [
    { c1: '#9bb2ec', c2: '#7a93d6', art: 'linear-gradient(135deg,#eef3ff,#adc2f8)' }, // 0 Falling - periwinkle sky
    { c1: '#e0d157', c2: '#c5b33a', art: 'linear-gradient(135deg,#fff6a1,#d9c53b)' }, // 1 Be Like You - warm citron
    { c1: '#ab8376', c2: '#8b665b', art: 'linear-gradient(135deg,#f0b99e,#9e6b5b)' }, // 2 Outta Here - warm terracotta
    { c1: '#ba44cc', c2: '#9429a8', art: 'linear-gradient(135deg,#f49bff,#842099)' }, // 3 Better Not - vivid orchid
    { c1: '#9d9fa9', c2: '#7d808c', art: 'linear-gradient(135deg,#e5e7ef,#8b8f9c)' }, // 4 All of Me - cool silver mist
    { c1: '#6e7a7b', c2: '#525d5f', art: 'linear-gradient(135deg,#b5c6c4,#4a5658)' }, // 5 Anything - deep eucalyptus slate
    { c1: '#9c7bf7', c2: '#7b58df', art: 'linear-gradient(135deg,#e4d9ff,#7d5be6)' }, // 6 Crave You - electric lavender
    { c1: '#878a83', c2: '#6a6d66', art: 'linear-gradient(135deg,#d5d8cf,#6d7069)' }, // 7 New Rules - warm pewter
    { c1: '#264cf7', c2: '#1736cf', art: 'linear-gradient(135deg,#6f8eff,#102bb8)' }, // 8 Delilah - Klein cobalt blue
    { c1: '#4d5464', c2: '#363c4a', art: 'linear-gradient(135deg,#8d96aa,#2f3542)' }, // 9 Baby again.. - midnight slate
    { c1: '#655f7a', c2: '#4c465f', art: 'linear-gradient(135deg,#b4a9cf,#49425c)' }, // 10 Twin Flame - dusky plum
    { c1: '#506d65', c2: '#39524b', art: 'linear-gradient(135deg,#94c4b5,#344d46)' }, // 11 Summer in NY - forest pine
    { c1: '#adb3be', c2: '#8b929f', art: 'linear-gradient(135deg,#eef2f8,#8d95a5)' }, // 12 Warm Hands - frosted pearl
    { c1: '#7d73d9', c2: '#5e53be', art: 'linear-gradient(135deg,#c6bfff,#5a4fba)' }, // 13 TIME - iris indigo
    { c1: '#8ca9c4', c2: '#6c8aa6', art: 'linear-gradient(135deg,#d4e9fc,#6584a1)' }, // 14 When I Get There - glacier blue
    { c1: '#9b6b8e', c2: '#7a4e6e', art: 'linear-gradient(135deg,#ebb9dd,#754869)' }  // 15 Rose dusk
  ];

  // Fallback showcase cards only if a board has zero cards at all
  var DEMO_CARDS = [
    { id: 'demo-0', title: 'Falling', sub: 'Opia, Whethan', glyph: '☁️' },
    { id: 'demo-1', title: 'Be Like You', sub: 'Whethan', glyph: '☀️' },
    { id: 'demo-2', title: 'Outta Here', sub: 'RL Grime', glyph: '🦊' },
    { id: 'demo-3', title: 'Better Not', sub: 'Louis the Child', glyph: '✨' },
    { id: 'demo-4', title: 'All of Me', sub: 'Big Gigantic', glyph: '💿' },
    { id: 'demo-5', title: 'Anything', sub: 'Alison Wonderland', glyph: '🌿' },
    { id: 'demo-6', title: 'Crave You', sub: 'Flight Facilities', glyph: '🔮' },
    { id: 'demo-7', title: 'New Rules', sub: 'Dua Lipa', glyph: '🎭' },
    { id: 'demo-8', title: 'Delilah', sub: 'Fred again..', glyph: '🌊' },
    { id: 'demo-9', title: 'Baby again..', sub: 'Fred again..', glyph: '🎧' },
    { id: 'demo-10', title: 'Twin Flame', sub: 'KAYTRANADA', glyph: '🔥' },
    { id: 'demo-11', title: 'Summer in NY', sub: 'Sofi Tukker', glyph: '🗽' },
    { id: 'demo-12', title: 'Warm Hands', sub: 'Tycho', glyph: '🌅' },
    { id: 'demo-13', title: 'TIME', sub: ' Alison Wonderland', glyph: '⏳' },
    { id: 'demo-14', title: 'When I Get There', sub: 'Big Wild', glyph: '🏔️' },
    { id: 'demo-15', title: 'Innerbloom', sub: 'RÜFÜS DU SOL', glyph: '🌸' },
    { id: 'demo-16', title: 'Sunset Lover', sub: 'Petit Biscuit', glyph: '🧡' },
    { id: 'demo-17', title: 'Sleepless', sub: 'Flume', glyph: '🌙' },
    { id: 'demo-18', title: 'Shelter', sub: 'Porter Robinson', glyph: '💠' },
    { id: 'demo-19', title: 'Odesza', sub: 'A Moment Apart', glyph: '🪐' },
    { id: 'demo-20', title: 'Midnight City', sub: 'M83', glyph: '🌃' },
    { id: 'demo-21', title: 'Starlight', sub: 'Muse', glyph: '⭐' },
    { id: 'demo-22', title: 'Breathe', sub: 'Telepopmusik', glyph: '🍃' },
    { id: 'demo-23', title: 'Resonance', sub: 'HOME', glyph: '📼' }
  ];

  var HELIX_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4.5" y="3.5" width="14" height="4.4" rx="2.1"/>' +
    '<rect x="6.5" y="9.8" width="12.5" height="4.2" rx="2" transform="rotate(-8 12.7 11.9)"/>' +
    '<rect x="5" y="16" width="10.5" height="3.8" rx="1.9" transform="rotate(7 10.2 17.9)"/>' +
    '<circle cx="16.5" cy="20.6" r="1.1" fill="currentColor" stroke="none"/>' +
    '</svg>';

  var PRISM_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4" y="4" width="6.5" height="5" rx="1.2"/>' +
    '<rect x="13.5" y="4" width="6.5" height="5" rx="1.2"/>' +
    '<path d="M2.5 11.5c3.2 4.6 15.8 4.6 19 0"/>' +
    '<rect x="5.5" y="16" width="5.5" height="5" rx="1.2" transform="rotate(-8 8.2 18.5)"/>' +
    '<rect x="13.5" y="16" width="5.5" height="5" rx="1.2" transform="rotate(7 16.2 18.5)"/>' +
    '</svg>';

  var ARCHIVE_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4" y="3.5" width="12.5" height="17" rx="2.4"/>' +
    '<path d="M16.5 6.5h2.3a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-2.3"/>' +
    '<line x1="7" y1="16.5" x2="13.5" y2="16.5"/>' +
    '</svg>';

  var BLUEPRINT_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3.2 19 7v8l-7 3.8L5 15V7z"/>' +
    '<path d="M12 10.8 19 7M12 10.8 5 7M12 10.8v8"/>' +
    '<path d="M3 20.5h18" stroke-dasharray="2.2 2.2"/>' +
    '</svg>';

  var RACK_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="3" y="4" width="18" height="16" rx="2.2"/>' +
    '<rect x="6" y="10.5" width="7.5" height="6" rx="1"/>' +
    '<circle cx="17.2" cy="11.8" r="1.4"/>' +
    '<circle cx="17.2" cy="16" r="1.1"/>' +
    '<path d="M6.5 7.5h4.5"/>' +
    '</svg>';

  var POPBOOK_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 17.5 8.5 15l7 2.5L21 15V6.5L15.5 9l-7-2.5L3 9z"/>' +
    '<path d="M8.5 6.5V15M15.5 9v8.5"/>' +
    '<path d="m12 3.5 1.8 3.2h-3.6z"/>' +
    '</svg>';

  var GLOBES_ICON =
    '<svg class="miv-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="10.5" r="7"/>' +
    '<path d="M6.8 15.2h10.4l1.1 3.3H5.7z"/>' +
    '<path d="M9.5 8.2a3.8 3.8 0 0 1 2.5-1.2"/>' +
    '<circle cx="13.8" cy="11.5" r=".7" fill="currentColor" stroke="none"/>' +
    '</svg>';

  var tintedCache = new Map();
  var overlay = null;
  var stageEl = null;
  var hudEl = null;
  var listBtnEl = null;
  var zoomBtnEl = null;
  var hintEl = null;
  var rafId = 0;
  var idleTimer = 0;
  var modalWatchTimer = 0;
  var wheelSnapTimer = 0;
  var priorFocus = null;
  var useDemoMode = false;
  var scopeListId = '__auto__'; // '__auto__' uses all lists when active list is tiny (<6), else active list

  // Live physics state
  var S = {
    cards: [],
    nodes: [],
    scroll: 0,
    vel: 0,
    targetScroll: null,
    zoom: 1.0,
    zoomVel: 0,
    targetZoom: null,
    twist: 0,
    twistTarget: 0,
    dragging: false,
    pinching: false,
    lastIntIdx: 0,
    lastFrameTs: 0,
    vw: 390,
    vh: 844,
    unit: 1
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function haptic(kind) {
    try {
      if (window.MinestNative && window.MinestNative.haptic) window.MinestNative.haptic(kind || 'light');
    } catch (e) {}
  }

  function plainText(s) {
    if (!s) return '';
    return String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function extractGlyph(title, colTitle, idx) {
    var src = (title || '') + ' ' + (colTitle || '');
    var em = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.exec(src);
    if (em) return em[0];
    var clean = plainText(title).replace(/^[^A-Za-z0-9\u4e00-\u9fa5]+/, '');
    if (clean) return clean.slice(0, 1).toUpperCase();
    return String((idx % 9) + 1);
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return null;
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbCss(r, g, b, a) {
    return 'rgba(' + Math.round(clamp(r, 0, 255)) + ',' + Math.round(clamp(g, 0, 255)) + ',' + Math.round(clamp(b, 0, 255)) + ',' + a + ')';
  }

  function gradientFromRgb(r, g, b) {
    // Boost saturation/luminance slightly for frosted acrylic richness
    var c1 = rgbCss(r * 1.08 + 14, g * 1.08 + 14, b * 1.08 + 14, 0.94);
    var c2 = rgbCss(r * 0.84, g * 0.84, b * 0.84, 0.90);
    return 'linear-gradient(135deg, ' + c1 + ' 0%, ' + c2 + ' 100%)';
  }

  function sampleImageTint(url, nodeEl) {
    if (!url) return;
    if (tintedCache.has(url)) {
      var cached = tintedCache.get(url);
      if (cached && nodeEl) nodeEl.style.setProperty('--mhc-bg', cached);
      return;
    }
    tintedCache.set(url, null);
    var img = new Image();
    if (!/^data:|^blob:/i.test(url)) img.crossOrigin = 'anonymous';
    img.onload = function () {
      try {
        var cv = document.createElement('canvas');
        cv.width = 12;
        cv.height = 12;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, 12, 12);
        var d = ctx.getImageData(0, 0, 12, 12).data;
        var sr = 0, sg = 0, sb = 0, sw = 0;
        for (var i = 0; i < d.length; i += 4) {
          var r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
          if (a < 120) continue;
          var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          var sat = mx > 0 ? (mx - mn) / mx : 0;
          var lum = (r + g + b) / 3;
          // Prefer colorful mid-tone pixels over pure black/white borders
          var w = 0.35 + sat * 1.8 + (lum > 28 && lum < 235 ? 0.5 : 0);
          sr += r * w; sg += g * w; sb += b * w; sw += w;
        }
        if (sw > 0) {
          var rr = sr / sw, gg = sg / sw, bb = sb / sw;
          // Lift overly dark samples so white text pops like frosted Apple Music pills
          var avg = (rr + gg + bb) / 3;
          if (avg < 68) {
            var lift = (68 - avg) * 0.75;
            rr += lift; gg += lift; bb += lift;
          }
          var grad = gradientFromRgb(rr, gg, bb);
          tintedCache.set(url, grad);
          if (nodeEl) nodeEl.style.setProperty('--mhc-bg', grad);
        }
      } catch (e) {}
    };
    img.src = url;
  }

  function getActiveBoard() {
    try {
      return window.MinestAI && window.MinestAI.board ? window.MinestAI.board() : null;
    } catch (e) {
      return null;
    }
  }

  function collectCards() {
    if (useDemoMode) {
      return DEMO_CARDS.map(function (d, i) {
        var p = PALETTE[i % PALETTE.length];
        return {
          id: d.id,
          columnId: null,
          title: d.title,
          sub: d.sub,
          thumb: '',
          asset: null,
          glyph: d.glyph,
          bg: 'linear-gradient(135deg, ' + p.c1 + ' 0%, ' + p.c2 + ' 100%)',
          artBg: p.art,
          complete: false,
          isDemo: true
        };
      });
    }

    var board = getActiveBoard();
    if (!board || !Array.isArray(board.columns)) {
      return collectDemoFallback();
    }

    var hostFilter = 'all';
    try {
      if (window.MinestAI && window.MinestAI.listFilter) hostFilter = window.MinestAI.listFilter() || 'all';
    } catch (e) {}

    var effectiveFilter = scopeListId;
    if (effectiveFilter === '__auto__') {
      if (hostFilter && hostFilter !== 'all') {
        var colMatch = board.columns.find(function (c) { return String(c.id) === String(hostFilter); });
        var colLen = colMatch && Array.isArray(colMatch.cards) ? colMatch.cards.length : 0;
        var totalLen = board.columns.reduce(function (s, c) { return s + ((c.cards && c.cards.length) || 0); }, 0);
        effectiveFilter = (colLen >= 6 || totalLen <= colLen) ? hostFilter : 'all';
      } else {
        effectiveFilter = 'all';
      }
    }

    var raw = [];
    if (window.MinestImageViews && window.MinestImageViews.cards) {
      raw = window.MinestImageViews.cards(board, effectiveFilter, '', true);
    } else {
      board.columns.forEach(function (col) {
        if (effectiveFilter !== 'all' && String(col.id) !== String(effectiveFilter)) return;
        (col.cards || []).forEach(function (c) {
          raw.push(Object.assign({}, c, { columnId: col.id, columnTitle: col.title, columnColor: col.color }));
          (c.stack || []).forEach(function (sc) {
            raw.push(Object.assign({}, sc, { columnId: col.id, columnTitle: col.title, columnColor: col.color, parentCardId: c.id }));
          });
        });
      });
    }

    if (!raw.length) {
      return collectDemoFallback();
    }

    return raw.map(function (c, i) {
      var p = PALETTE[i % PALETTE.length];
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var sub = plainText(c.meaning || c.desc || '');
      if (!sub) {
        var parts = [];
        if (c.columnTitle) parts.push(plainText(c.columnTitle));
        if (Array.isArray(c.labels) && c.labels.length) parts.push(c.labels.slice(0, 2).join(' · '));
        if (Array.isArray(c.checklistItems) && c.checklistItems.length) {
          var done = c.checklistItems.filter(function (x) { return x && x.done; }).length;
          parts.push(done + '/' + c.checklistItems.length);
        }
        sub = parts.join(' · ') || 'Minest Card';
      }

      var customRgb = hexToRgb(c.color || (c.cover && c.cover.type === 'color' && c.cover.value));
      var bg = customRgb
        ? gradientFromRgb(customRgb.r, customRgb.g, customRgb.b)
        : 'linear-gradient(135deg, ' + p.c1 + ' 0%, ' + p.c2 + ' 100%)';

      return {
        id: String(c.id),
        columnId: c.columnId,
        title: plainText(c.title) || 'Untitled',
        sub: sub,
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        glyph: extractGlyph(c.title, c.columnTitle, i),
        bg: bg,
        artBg: p.art,
        complete: !!c.complete,
        isDemo: false
      };
    });
  }

  function collectDemoFallback() {
    return DEMO_CARDS.map(function (d, i) {
      var p = PALETTE[i % PALETTE.length];
      return {
        id: d.id,
        columnId: null,
        title: d.title,
        sub: d.sub,
        thumb: '',
        asset: null,
        glyph: d.glyph,
        bg: 'linear-gradient(135deg, ' + p.c1 + ' 0%, ' + p.c2 + ' 100%)',
        artBg: p.art,
        complete: false,
        isDemo: true
      };
    });
  }

  // =========================================================================
  // Core 3D Spine / S-Ribbon / Orbital Helix Parametric Curve Evaluator
  // =========================================================================
  function evalPoint(t, zoom, twist, vw, vh, unit) {
    var u = clamp((zoom - 1.0) / 2.45, 0, 1.12);
    var uRibbon = smoothstep(0.0, 0.56, u);
    var uHelix = smoothstep(0.32, 1.0, u);
    var comp = zoom < 1.0 ? clamp(zoom, 0.62, 1.0) : 1.0;

    var cx = vw * 0.5;
    // Angular frequency along the curve:
    // At u=0: ~8.6 cards per half-turn (subtle spine sway, crossover around card #8-9)
    // At u=0.5: ~8.2 cards per half-turn (full-screen S-ribbon, left bend right at card #8-9!)
    // At u=1.0: ~5.6 cards per half-turn (wide orbital 3D helix with ~4.5 foreground cards across screen)
    var omega = lerp(0.355, 0.54, uHelix);
    var theta0 = lerp(0.38, 0.24, uRibbon) + twist;
    var theta = theta0 + omega * t;

    var cosT = Math.cos(theta);
    var sinT = Math.sin(theta);

    // Focal distance
    var F = 520 * unit;

    // Conical spine depth (tapers smoothly to jewel-like miniature pills at bottom of spine; relaxes in 3D helix)
    var tDepth = t >= 0 ? Math.pow(t, 1.24) : Math.max(-2.0, t * 0.34);
    var zSpine = F + (54 * unit) * (1 - 0.78 * uHelix) * tDepth;

    // Cylindrical helix Z-modulation:
    // sinT > 0 (upper-right -> mid-left pass) comes FORWARD toward camera;
    // sinT < 0 (mid-left -> lower-right pass) recedes DEEPER into background!
    var rZ = (225 * unit) * uHelix;
    var zCam = zSpine + (155 * unit) * uHelix - rZ * sinT;
    zCam = Math.max(F * 0.78, zCam);

    var persp = F / zCam;

    // Screen X:
    // At u=0: gentle 22px spine sway tapering naturally with perspective
    // At u=0.5: wide sweeping S-ribbon spanning ~84% of viewport width even around the middle bend
    // At u=1.0: wide 3D helix sweeping cleanly across screen with ~3-4 foreground cards visible
    var halfSpan = Math.min(vw * 0.45, 215 * unit);
    var ampSpine = (22 * unit) * Math.pow(persp, 0.62);
    var ampRibbon = halfSpan * 0.90 * Math.pow(persp, 0.18);
    var ampHelix = Math.max(vw * 0.54, 255 * unit) * persp * 1.22;
    var ampX = lerp(ampSpine, lerp(ampRibbon, ampHelix, uHelix), uRibbon);
    var x = cx + ampX * cosT;

    // Screen Y:
    // At u=0: starts at 22.2% H (t=0), card #8.5 at 50.8% H (overlap->gap transition), card #22 at 95.5% H
    // At u=0.5: rises slightly at top (14% H) and opens arc-spacing for separated diagonal cards
    // At u=1.0: wide vertical pitch with gentle slope on front pass so cards tilt at ~75 deg
    var yTop = lerp(vh * 0.222, lerp(vh * 0.135, vh * 0.17, uHelix), uRibbon);
    var step0 = 32.5 * unit;
    var stepOpen = lerp(step0, lerp(52 * unit, 60 * unit, uHelix), uRibbon);
    var compressTail = t > 0 ? Math.pow(1 + lerp(0.024, 0.003, uRibbon) * t, 0.68) : 1;
    var yBase = yTop + (stepOpen * t) / compressTail;
    // Subtle vertical flattening on the foreground diagonal at high helix zoom so 3-4 cards sit across screen at ~75°
    var yHelixFlatten = -(20 * unit) * uHelix * cosT;
    var y = yBase + yHelixFlatten;

    // Scale:
    // Keep foreground cards proportioned so 3 full cards fit cleanly across the phone screen at 3.1x zoom
    // just like frame_040 of the reference video!
    var ribbonCardScale = lerp(1.0, lerp(0.84, 0.74, uHelix), uRibbon);
    var scale = persp * ribbonCardScale;

    // Inward pinch compression (zoom < 1.0, matching 00:14.5-00:15.5 in video):
    // Anchors near lower spine (78% H) so top card drops toward 38% H at ~0.68x scale and springs back on release!
    if (comp < 1.0) {
      var py = vh * 0.78;
      x = cx + (x - cx) * comp;
      y = py + (y - py) * comp;
      scale *= comp;
    }

    return {
      x: x,
      y: y,
      scale: scale,
      zCam: zCam,
      sinT: sinT,
      cosT: cosT,
      u: u,
      uHelix: uHelix
    };
  }

  function evalCardTransform(t, zoom, twist, vw, vh, unit) {
    var p = evalPoint(t, zoom, twist, vw, vh, unit);
    var eps = 0.05;
    var pPrev = evalPoint(t - eps, zoom, twist, vw, vh, unit);
    var pNext = evalPoint(t + eps, zoom, twist, vw, vh, unit);

    var tx = pNext.x - pPrev.x;
    var ty = Math.max(0.001, pNext.y - pPrev.y);

    // Card long axis is locked perpendicular (normal) to the 2D projected spine tangent!
    // Vertical spine (tx=0, ty>0) -> 0 deg (horizontal card)
    // Upper-right to mid-left diagonal (tx<0, ty>0) -> +58°..+78° clockwise (icon top-left, text down-right)
    // Mid-left to bottom-right diagonal (tx>0, ty>0) -> -58°..-75° counter-clockwise (icon bottom-left, text up-right)
    var rotRad = Math.atan2(-tx, ty);
    var rotDeg = rotRad * (180 / Math.PI);

    // Subtle 3D face tilt for tactile depth
    var rotY = clamp(-p.cosT * (4 + 10 * p.u), -14, 14);
    var rotX = clamp((p.sinT * 5 * p.uHelix) - (t > 4 ? Math.min(8, (t - 4) * 0.45 * (1 - p.uHelix)) : 0), -10, 10);

    // Atmospheric depth opacity:
    // Tail fades smoothly at bottom; background helix pass (sinT < 0 when uHelix > 0.4) dims atmospherically
    var tailAlpha = t > 18.5 ? clamp(1 - (t - 18.5) / 5.5, 0, 1) : 1;
    var topAlpha = t < -4.2 ? clamp(1 - (-4.2 - t) / 2.0, 0, 1) : 1;
    var backPassDim = p.uHelix > 0.25 && p.sinT < 0
      ? lerp(1, 0.36, p.uHelix * Math.min(1, -p.sinT * 1.15))
      : 1;
    var opacity = clamp(tailAlpha * topAlpha * backPassDim, 0, 1);

    // Anti-aliased text fade when cards shrink into tiny distant vertebrae pills (< 0.33 scale)
    var textAlpha = clamp((p.scale - 0.24) / 0.14, 0, 1);

    // Strict depth ordering:
    // At u=0, smaller t is always strictly in front (shingled overlap from top to bottom).
    // At high helix zoom, closer zCam (front pass) renders above deeper zCam (back pass).
    var zOrder = Math.round(10000 - p.zCam * 3.2 - t * (18 * (1 - 0.85 * p.uHelix)));

    return {
      x: p.x,
      y: p.y,
      scale: p.scale,
      rotDeg: rotDeg,
      rotX: rotX,
      rotY: rotY,
      opacity: opacity,
      textAlpha: textAlpha,
      zOrder: zOrder,
      tx: tx,
      ty: ty
    };
  }

  // =========================================================================
  // DOM Rendering & 60/120fps Physics Loop
  // =========================================================================
  function measureStage() {
    if (!overlay) return;
    S.vw = overlay.clientWidth || window.innerWidth || 390;
    S.vh = overlay.clientHeight || window.innerHeight || 844;
    S.unit = clamp(Math.min(S.vw / 390, S.vh / 844), 0.80, 1.36);
    overlay.style.setProperty('--mhc-u', S.unit.toFixed(3));
    overlay.style.setProperty('--mhc-cw', Math.round(208 * S.unit) + 'px');
    overlay.style.setProperty('--mhc-ch', Math.round(58 * S.unit) + 'px');
    overlay.style.setProperty('--mhc-cr', Math.round(17 * S.unit) + 'px');
  }

  function buildCardNodes() {
    if (!stageEl) return;
    stageEl.innerHTML = '';
    S.nodes = S.cards.map(function (c, idx) {
      var el = document.createElement('article');
      el.className = 'mhc-card';
      el.dataset.idx = String(idx);
      el.dataset.cardId = c.id;
      el.style.setProperty('--mhc-bg', c.bg);
      el.style.setProperty('--mhc-art-bg', c.artBg);
      el.style.display = 'none';

      var art = document.createElement('div');
      art.className = 'mhc-art';
      var imgEl = null;
      if (c.thumb) {
        imgEl = document.createElement('img');
        imgEl.src = c.thumb;
        imgEl.alt = '';
        imgEl.decoding = 'async';
        imgEl.draggable = false;
        art.appendChild(imgEl);
        sampleImageTint(c.thumb, el);
      } else {
        var g = document.createElement('span');
        g.className = 'mhc-art-glyph';
        g.textContent = c.glyph;
        art.appendChild(g);
      }

      var meta = document.createElement('div');
      meta.className = 'mhc-meta';
      var h3 = document.createElement('h3');
      h3.className = 'mhc-title';
      h3.textContent = c.title;
      var sub = document.createElement('p');
      sub.className = 'mhc-sub';
      sub.textContent = c.sub;
      meta.appendChild(h3);
      meta.appendChild(sub);

      el.appendChild(art);
      el.appendChild(meta);

      if (c.complete) {
        var dot = document.createElement('span');
        dot.className = 'mhc-done-dot';
        el.appendChild(dot);
      }

      stageEl.appendChild(el);
      return { el: el, meta: meta, art: art, imgEl: imgEl, card: c, visible: false };
    });
  }

  function loadNearbyCloudAssets() {
    if (!window.MinestImageViews || !window.MinestImageViews.cloudAsset) return;
    var center = Math.round(S.scroll);
    var lo = Math.max(0, center - 6);
    var hi = Math.min(S.cards.length - 1, center + 18);
    for (var i = lo; i <= hi; i++) {
      var c = S.cards[i];
      if (c && c.asset && !c._cloudRequested) {
        c._cloudRequested = true;
        (function (idx, card) {
          window.MinestImageViews.cloudAsset(card.asset, false).then(function (url) {
            if (!url || !S.nodes[idx]) return;
            card.thumb = url;
            var nd = S.nodes[idx];
            if (!nd.imgEl) {
              nd.art.innerHTML = '';
              var im = document.createElement('img');
              im.src = url;
              im.alt = '';
              im.decoding = 'async';
              im.draggable = false;
              nd.art.appendChild(im);
              nd.imgEl = im;
            } else if (nd.imgEl.src !== url) {
              nd.imgEl.src = url;
            }
            sampleImageTint(url, nd.el);
          }).catch(function () {});
        })(i, c);
      }
    }
  }

  function updateHudLabels() {
    if (!zoomBtnEl || !listBtnEl) return;
    var z = S.zoom;
    var modeTag = z < 1.18 ? 'Spine 1×' : z < 2.25 ? 'S-Curve ' + z.toFixed(1) + '×' : '3D Helix ' + z.toFixed(1) + '×';
    zoomBtnEl.textContent = modeTag;

    if (useDemoMode || (S.cards[0] && S.cards[0].isDemo)) {
      listBtnEl.textContent = 'Demo · ' + S.cards.length;
      return;
    }
    var board = getActiveBoard();
    if (!board) {
      listBtnEl.textContent = S.cards.length + ' Cards';
      return;
    }
    var label = 'All';
    if (scopeListId !== 'all' && scopeListId !== '__auto__') {
      var col = (board.columns || []).find(function (c) { return String(c.id) === String(scopeListId); });
      if (col) label = plainText(col.title) || 'List';
    } else if (scopeListId === '__auto__') {
      var hf = window.MinestAI && window.MinestAI.listFilter && window.MinestAI.listFilter();
      if (hf && hf !== 'all') {
        var hc = (board.columns || []).find(function (c) { return String(c.id) === String(hf); });
        if (hc && (hc.cards || []).length >= 6) label = plainText(hc.title) || 'List';
      }
    }
    listBtnEl.textContent = label + ' · ' + S.cards.length;
  }

  function renderFrame() {
    var n = S.nodes.length;
    if (!n) return;

    // Visible window around scroll index (virtualized so 200+ cards stay 120fps)
    var backWindow = S.zoom > 1.8 ? 8 : 5.5;
    var fwdWindow = S.zoom > 2.3 ? 18 : 24.5;
    var minI = Math.max(0, Math.floor(S.scroll - backWindow));
    var maxI = Math.min(n - 1, Math.ceil(S.scroll + fwdWindow));

    for (var i = 0; i < n; i++) {
      var nd = S.nodes[i];
      if (i < minI || i > maxI) {
        if (nd.visible) {
          nd.el.style.display = 'none';
          nd.visible = false;
        }
        continue;
      }

      var t = i - S.scroll;
      var tf = evalCardTransform(t, S.zoom, S.twist, S.vw, S.vh, S.unit);

      if (tf.opacity <= 0.01 || tf.y < -140 * S.unit || tf.y > S.vh + 130 * S.unit) {
        if (nd.visible) {
          nd.el.style.display = 'none';
          nd.visible = false;
        }
        continue;
      }

      if (!nd.visible) {
        nd.el.style.display = 'flex';
        nd.visible = true;
      }

      nd.el.style.zIndex = String(tf.zOrder);
      nd.el.style.opacity = tf.opacity.toFixed(3);
      nd.el.style.transform =
        'translate3d(' + tf.x.toFixed(2) + 'px,' + tf.y.toFixed(2) + 'px,0) ' +
        'rotateZ(' + tf.rotDeg.toFixed(2) + 'deg) ' +
        'rotateX(' + tf.rotX.toFixed(1) + 'deg) ' +
        'rotateY(' + tf.rotY.toFixed(1) + 'deg) ' +
        'scale(' + tf.scale.toFixed(3) + ')';
      nd.meta.style.opacity = tf.textAlpha.toFixed(2);
    }
  }

  function stepPhysics(ts) {
    if (!overlay) return;
    var dt = S.lastFrameTs ? Math.min(0.05, (ts - S.lastFrameTs) / 1000) : 1 / 60;
    S.lastFrameTs = ts;
    var d60 = dt * 60;

    var maxScroll = Math.max(0, S.cards.length - 1);

    // 1) Scroll physics: programmatic glide OR inertial momentum + rubber-band bounds
    if (!S.dragging && !S.pinching) {
      if (S.targetScroll !== null) {
        var diff = S.targetScroll - S.scroll;
        S.scroll += diff * (1 - Math.pow(0.78, d60));
        if (Math.abs(diff) < 0.004) {
          S.scroll = S.targetScroll;
          S.targetScroll = null;
        }
      } else {
        S.scroll += S.vel * d60;
        S.vel *= Math.pow(0.924, d60);
        if (Math.abs(S.vel) < 0.0008) S.vel = 0;

        // Critically-damped spring back from overscroll at top/bottom of deck
        if (S.scroll < 0) {
          S.scroll *= Math.pow(0.80, d60);
          S.vel *= Math.pow(0.65, d60);
          if (Math.abs(S.scroll) < 0.002) S.scroll = 0;
        } else if (S.scroll > maxScroll) {
          S.scroll = maxScroll + (S.scroll - maxScroll) * Math.pow(0.80, d60);
          S.vel *= Math.pow(0.65, d60);
          if (Math.abs(S.scroll - maxScroll) < 0.002) S.scroll = maxScroll;
        }
      }
    }

    // Haptic tick when focal integer card changes during active scroll
    var curInt = clamp(Math.round(S.scroll), 0, maxScroll);
    if (curInt !== S.lastIntIdx) {
      if (S.dragging || Math.abs(S.vel) > 0.04) haptic('selection');
      S.lastIntIdx = curInt;
      loadNearbyCloudAssets();
    }

    // 2) Zoom physics: spring back when pinched < 1.0 (like 00:15 in video!) or > 3.55, or animate preset
    if (!S.pinching) {
      if (S.targetZoom !== null) {
        var zd = S.targetZoom - S.zoom;
        S.zoom += zd * (1 - Math.pow(0.80, d60));
        if (Math.abs(zd) < 0.004) {
          S.zoom = S.targetZoom;
          S.targetZoom = null;
        }
        updateHudLabels();
      } else if (S.zoom < 1.0) {
        // Underdamped elastic bounce back to 1.0 matching the end of the video!
        var force = (1.0 - S.zoom) * 0.22;
        S.zoomVel = (S.zoomVel + force * d60) * Math.pow(0.76, d60);
        S.zoom += S.zoomVel * d60;
        if (Math.abs(1.0 - S.zoom) < 0.002 && Math.abs(S.zoomVel) < 0.002) {
          S.zoom = 1.0;
          S.zoomVel = 0;
        }
        updateHudLabels();
      } else if (S.zoom > 3.55) {
        S.zoom = 3.55 + (S.zoom - 3.55) * Math.pow(0.80, d60);
        if (Math.abs(S.zoom - 3.55) < 0.003) S.zoom = 3.55;
        updateHudLabels();
      }
    }

    // 3) Subtle two-finger twist relaxation
    S.twist += (S.twistTarget - S.twist) * (1 - Math.pow(0.82, d60));
    if (!S.pinching) S.twistTarget *= Math.pow(0.88, d60);

    renderFrame();
    rafId = requestAnimationFrame(stepPhysics);
  }

  // =========================================================================
  // Multi-Touch (1-Finger Scroll + 2-Finger Pinch/Spread/Twist) & Desktop Input
  // =========================================================================
  function rubberZoom(raw) {
    if (raw < 1.0) {
      // Smooth compression down to ~0.64 matching frames 058-063
      return 1.0 - 0.36 * (1 - Math.exp(-(1.0 - raw) * 2.4));
    }
    if (raw > 3.55) {
      return 3.55 + 0.45 * (1 - Math.exp(-(raw - 3.55) * 1.4));
    }
    return raw;
  }

  function deltaToScroll(dx, dy) {
    // Project finger motion onto curve tangent blended with vertical axis so both vertical
    // swipes AND diagonal swipes along the unfurled S-ribbon / Helix feel 100% natural!
    var tf = evalCardTransform(1.5, S.zoom, S.twist, S.vw, S.vh, S.unit);
    var len = Math.hypot(tf.tx, tf.ty) || 1;
    var ux = tf.tx / len;
    var uy = tf.ty / len;
    var u = clamp((S.zoom - 1.0) / 2.4, 0, 1);
    var bx = lerp(0, ux, u * 0.68);
    var by = lerp(1, uy, u * 0.68);
    var norm = Math.hypot(bx, by) || 1;
    var proj = (dx * bx + dy * by) / norm;
    var pxPerCard = lerp(33, 66, u) * S.unit;
    return -proj / pxPerCard;
  }

  function applyScrollDelta(ds) {
    var maxScroll = Math.max(0, S.cards.length - 1);
    var resist = (S.scroll < 0 && ds < 0) || (S.scroll > maxScroll && ds > 0) ? 0.32 : 1.0;
    S.scroll += ds * resist;
  }

  function wakeHud() {
    if (!hudEl) return;
    hudEl.classList.remove('mhc-hud-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (hudEl) hudEl.classList.add('mhc-hud-idle');
    }, 2400);
  }

  function bindInteractions(rootEl) {
    var samples = [];
    var pointerDown = false;
    var startX = 0, startY = 0;
    var lastX = 0, lastY = 0;
    var movedDist = 0;
    var downCardEl = null;

    // Pinch tracking
    var pinchStartDist = 0;
    var pinchStartZoom = 1;
    var pinchStartAngle = 0;
    var pinchLastMidX = 0;
    var pinchLastMidY = 0;

    function pushSample(ds) {
      var now = performance.now();
      samples.push({ t: now, ds: ds });
      while (samples.length > 1 && now - samples[0].t > 90) samples.shift();
    }

    function computeReleaseVelocity() {
      var now = performance.now();
      while (samples.length && now - samples[0].t > 100) samples.shift();
      if (samples.length < 2) return 0;
      var dt = (samples[samples.length - 1].t - samples[0].t) / 1000;
      if (dt < 0.008) return 0;
      var total = 0;
      for (var i = 1; i < samples.length; i++) total += samples[i].ds;
      // Convert cards/sec to weighted cards/16.67ms frame
      return clamp((total / dt) / 72, -0.88, 0.88);
    }

    function handleCardTap(cardEl) {
      if (!cardEl) return;
      var idx = Number(cardEl.dataset.idx);
      if (!Number.isFinite(idx) || !S.cards[idx]) return;
      var card = S.cards[idx];
      var distFromFocus = Math.abs(S.scroll - idx);

      // If card isn't at focal slot yet, smoothly glide it to focus!
      if (distFromFocus > 0.42) {
        haptic('light');
        S.vel = 0;
        S.targetScroll = idx;
        return;
      }

      // Focused card tapped -> open Minest native Card Detail Modal!
      if (card.isDemo) {
        showHint('Showing Demo Cards — tap pill top-left to switch Board Lists');
        return;
      }
      var board = getActiveBoard();
      if (board && window.MinestAI) {
        haptic('medium');
        if (window.MinestAI.openCardIn && card.columnId) {
          window.MinestAI.openCardIn(board.id, card.columnId, card.id);
        } else if (window.MinestAI.openCard) {
          window.MinestAI.openCard(card.id);
        }
      }
    }

    // --- Touch Events (iOS 1-finger scroll + 2-finger pinch/spread/twist) ---
    rootEl.addEventListener('touchstart', function (e) {
      if (e.target.closest('.mhc-hud')) return;
      e.preventDefault();
      S.targetScroll = null;
      S.targetZoom = null;
      S.vel = 0;
      S.zoomVel = 0;
      rootEl.classList.add('mhc-touching');

      if (e.touches.length >= 2) {
        S.pinching = true;
        S.dragging = false;
        var t0 = e.touches[0], t1 = e.touches[1];
        pinchStartDist = Math.max(18, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        pinchStartZoom = S.zoom;
        pinchStartAngle = Math.atan2(t1.clientY - t0.clientY, t1.clientX - t0.clientX);
        pinchLastMidX = (t0.clientX + t1.clientX) * 0.5;
        pinchLastMidY = (t0.clientY + t1.clientY) * 0.5;
        movedDist = 999;
        samples.length = 0;
        haptic('light');
      } else if (e.touches.length === 1) {
        S.dragging = true;
        S.pinching = false;
        var t = e.touches[0];
        startX = lastX = t.clientX;
        startY = lastY = t.clientY;
        movedDist = 0;
        samples.length = 0;
        pushSample(0);
        downCardEl = e.target.closest('.mhc-card');
      }
    }, { passive: false });

    rootEl.addEventListener('touchmove', function (e) {
      if (e.target.closest('.mhc-hud')) return;
      e.preventDefault();

      if (e.touches.length >= 2) {
        var t0 = e.touches[0], t1 = e.touches[1];
        var dist = Math.max(12, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        var midX = (t0.clientX + t1.clientX) * 0.5;
        var midY = (t0.clientY + t1.clientY) * 0.5;
        var ang = Math.atan2(t1.clientY - t0.clientY, t1.clientX - t0.clientX);

        if (!S.pinching) {
          S.pinching = true;
          S.dragging = false;
          pinchStartDist = dist;
          pinchStartZoom = S.zoom;
          pinchStartAngle = ang;
          pinchLastMidX = midX;
          pinchLastMidY = midY;
          return;
        }

        // Responsive power curve so one natural finger spread unfurls the spine smoothly
        var ratio = Math.pow(dist / pinchStartDist, 1.38);
        S.zoom = rubberZoom(pinchStartZoom * ratio);

        // Subtle live ribbon twist from two-finger rotation
        var dAng = ang - pinchStartAngle;
        if (dAng > Math.PI) dAng -= Math.PI * 2;
        if (dAng < -Math.PI) dAng += Math.PI * 2;
        S.twistTarget = clamp(dAng * 0.45, -0.42, 0.42);

        // Simultaneous midpoint pan along the spine
        var mdx = midX - pinchLastMidX;
        var mdy = midY - pinchLastMidY;
        pinchLastMidX = midX;
        pinchLastMidY = midY;
        var ds = deltaToScroll(mdx, mdy);
        applyScrollDelta(ds);
        pushSample(ds);
        updateHudLabels();
      } else if (e.touches.length === 1 && S.dragging) {
        var tc = e.touches[0];
        var dx = tc.clientX - lastX;
        var dy = tc.clientY - lastY;
        lastX = tc.clientX;
        lastY = tc.clientY;
        movedDist += Math.hypot(dx, dy);
        var ds1 = deltaToScroll(dx, dy);
        applyScrollDelta(ds1);
        pushSample(ds1);
      }
    }, { passive: false });

    function onTouchEnd(e) {
      if (e.touches.length === 1 && S.pinching) {
        // Transition seamlessly from 2-finger pinch to 1-finger scroll without jumping!
        S.pinching = false;
        S.dragging = true;
        lastX = e.touches[0].clientX;
        lastY = e.touches[0].clientY;
        samples.length = 0;
        pushSample(0);
        return;
      }
      if (e.touches.length === 0) {
        var wasTap = !S.pinching && movedDist < 10 && downCardEl;
        S.dragging = false;
        S.pinching = false;
        rootEl.classList.remove('mhc-touching');
        wakeHud();
        if (wasTap) {
          handleCardTap(downCardEl);
        } else {
          S.vel = computeReleaseVelocity();
        }
        downCardEl = null;
      }
    }
    rootEl.addEventListener('touchend', onTouchEnd, { passive: true });
    rootEl.addEventListener('touchcancel', onTouchEnd, { passive: true });

    // --- Mouse Drag & Click (Desktop / macOS) ---
    rootEl.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || e.target.closest('.mhc-hud')) return;
      e.preventDefault();
      pointerDown = true;
      S.dragging = true;
      S.targetScroll = null;
      S.vel = 0;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      movedDist = 0;
      samples.length = 0;
      pushSample(0);
      downCardEl = e.target.closest('.mhc-card');
      rootEl.classList.add('mhc-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!pointerDown || !overlay) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      if (e.shiftKey || e.altKey) {
        // Shift/Alt + drag on desktop scrubs zoom!
        S.targetZoom = null;
        S.pinching = true;
        S.zoom = rubberZoom(S.zoom * Math.exp(-dy * 0.008));
        updateHudLabels();
        return;
      }
      var ds = deltaToScroll(dx, dy);
      applyScrollDelta(ds);
      pushSample(ds);
    });

    window.addEventListener('mouseup', function () {
      if (!pointerDown) return;
      pointerDown = false;
      var wasTap = movedDist < 7 && downCardEl;
      S.dragging = false;
      S.pinching = false;
      if (overlay) overlay.classList.remove('mhc-dragging');
      wakeHud();
      if (wasTap) {
        handleCardTap(downCardEl);
      } else {
        S.vel = computeReleaseVelocity();
      }
      downCardEl = null;
    });

    // --- Wheel & Trackpad Pinch (ctrlKey + wheel on macOS/Chrome/Safari) ---
    rootEl.addEventListener('wheel', function (e) {
      e.preventDefault();
      e.stopPropagation();
      wakeHud();
      if (e.ctrlKey || e.metaKey) {
        S.targetZoom = null;
        S.pinching = true;
        S.zoom = rubberZoom(S.zoom * Math.exp(-e.deltaY * 0.011));
        updateHudLabels();
        clearTimeout(wheelSnapTimer);
        wheelSnapTimer = setTimeout(function () {
          S.pinching = false;
        }, 140);
        return;
      }
      S.targetScroll = null;
      var ds = deltaToScroll(-e.deltaX * 0.7, -e.deltaY * 0.7);
      applyScrollDelta(ds);
      S.vel = clamp(ds * 0.35, -0.9, 0.9);
    }, { passive: false });

    // Safari native gesture events
    var gStartZoom = 1;
    rootEl.addEventListener('gesturestart', function (e) {
      e.preventDefault();
      S.pinching = true;
      S.targetZoom = null;
      gStartZoom = S.zoom;
    }, { passive: false });
    rootEl.addEventListener('gesturechange', function (e) {
      e.preventDefault();
      S.zoom = rubberZoom(gStartZoom * Math.pow(e.scale || 1, 1.25));
      updateHudLabels();
    }, { passive: false });
    rootEl.addEventListener('gestureend', function (e) {
      e.preventDefault();
      S.pinching = false;
    }, { passive: false });
  }

  function onKeyDown(e) {
    if (!overlay) return;
    // Do not intercept keys if a Minest Card Modal or input is open on top
    if (document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    var maxScroll = Math.max(0, S.cards.length - 1);
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      S.vel = 0;
      S.targetScroll = clamp(Math.round((S.targetScroll != null ? S.targetScroll : S.scroll) + 1), 0, maxScroll);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      S.vel = 0;
      S.targetScroll = clamp(Math.round((S.targetScroll != null ? S.targetScroll : S.scroll) - 1), 0, maxScroll);
    } else if (e.key === '=' || e.key === '+') {
      e.preventDefault();
      S.targetZoom = clamp((S.targetZoom != null ? S.targetZoom : S.zoom) + 0.55, 1.0, 3.4);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      S.targetZoom = clamp((S.targetZoom != null ? S.targetZoom : S.zoom) - 0.55, 1.0, 3.4);
    } else if (e.key === '0') {
      e.preventDefault();
      S.targetZoom = 1.0;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      var idx = clamp(Math.round(S.scroll), 0, maxScroll);
      if (S.nodes[idx]) {
        var c = S.cards[idx];
        var board = getActiveBoard();
        if (board && !c.isDemo && window.MinestAI && window.MinestAI.openCardIn) {
          window.MinestAI.openCardIn(board.id, c.columnId, c.id);
        }
      }
    }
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

  var unsubBridge = null;

  function cycleListScope() {
    if (window.MinestBoardBridge && listBtnEl) {
      window.MinestBoardBridge.openPicker(listBtnEl, {
        useDemo: useDemoMode,
        scopeListId: scopeListId,
        onChange: function (st) {
          useDemoMode = st.useDemo;
          scopeListId = st.scopeListId;
          refreshCards(true);
        }
      });
      return;
    }
    var board = getActiveBoard();
    if (!board || !Array.isArray(board.columns) || !board.columns.length) {
      useDemoMode = !useDemoMode;
      refreshCards(true);
      return;
    }
    var options = ['all'].concat(board.columns.filter(function (c) { return c.cards && c.cards.length; }).map(function (c) { return String(c.id); })).concat(['__demo__']);
    var cur = useDemoMode ? '__demo__' : (scopeListId === '__auto__' ? 'all' : String(scopeListId));
    var next = options[(options.indexOf(cur) + 1) % options.length];
    if (next === '__demo__') {
      useDemoMode = true;
    } else {
      useDemoMode = false;
      scopeListId = next;
    }
    haptic('light');
    refreshCards(true);
  }

  function cycleZoomPreset() {
    haptic('light');
    var z = S.targetZoom != null ? S.targetZoom : S.zoom;
    // Cycles: 1.0x Spine -> 2.08x Sweeping S-Ribbon -> 3.15x Full 3D Helix -> 1.0x
    if (z < 1.35) {
      S.targetZoom = 2.08;
      showHint('Sweeping S-Curve · Pinch or drag to explore');
    } else if (z < 2.65) {
      S.targetZoom = 3.15;
      showHint('Full 3D Orbital Helix');
    } else {
      S.targetZoom = 1.0;
      showHint('Compact 3D Spine');
    }
  }

  function refreshCards(resetScroll) {
    if (!overlay) return;
    var prevId = S.cards[Math.round(S.scroll)] && S.cards[Math.round(S.scroll)].id;
    S.cards = collectCards();
    buildCardNodes();
    if (resetScroll) {
      S.scroll = 0;
      S.vel = 0;
      S.targetScroll = null;
    } else if (prevId) {
      var found = S.cards.findIndex(function (c) { return c.id === prevId; });
      if (found >= 0) S.scroll = found;
      else S.scroll = clamp(S.scroll, 0, Math.max(0, S.cards.length - 1));
    }
    updateHudLabels();
    loadNearbyCloudAssets();
    renderFrame();
  }

  var wasHostModalOpen = false;
  // Watch if Minest's native Card Detail Modal opens inside #root so Helix yields cleanly and refreshes edits on close
  function checkHostModal() {
    if (!overlay) return;
    var modalOpen = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (modalOpen !== wasHostModalOpen) {
      wasHostModalOpen = modalOpen;
      document.documentElement.classList.toggle('mhc-modal-above', modalOpen);
      if (!modalOpen) {
        // Card modal just closed -> refresh cards in case title/color/cover/complete changed!
        refreshCards(false);
      }
    }
  }

  // =========================================================================
  // Public Lifecycle: open() / close() / toggle()
  // =========================================================================
  function open(opts) {
    if (overlay) {
      if (opts && typeof opts.zoom === 'number') S.targetZoom = clamp(opts.zoom, 0.7, 3.55);
      return;
    }
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(true);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);
    opts = opts || {};
    // Dismiss Duo Quick Glance if open so it never sits over #root modals or top-right controls
    try {
      var duoFullBtn = document.querySelector('[data-duo-full]');
      if (duoFullBtn && duoFullBtn.offsetParent !== null) duoFullBtn.click();
    } catch (e) {}
    wasHostModalOpen = false;
    priorFocus = document.activeElement;
    useDemoMode = !!opts.demo;
    scopeListId = opts.listId || '__auto__';

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', '3D Helix Dynamic Cards');

    var vig = document.createElement('div');
    vig.className = 'mhc-vignette';

    stageEl = document.createElement('div');
    stageEl.className = 'mhc-stage';

    hudEl = document.createElement('header');
    hudEl.className = 'mhc-hud';

    var leftGroup = document.createElement('div');
    leftGroup.className = 'mhc-hud-group';

    listBtnEl = document.createElement('button');
    listBtnEl.type = 'button';
    listBtnEl.className = 'mhc-pill-btn';
    listBtnEl.title = 'Tap to switch List / All Board Cards / Demo';
    listBtnEl.setAttribute('aria-label', 'Switch card list');
    listBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeHud();
      cycleListScope();
    });
    leftGroup.appendChild(listBtnEl);

    var rightGroup = document.createElement('div');
    rightGroup.className = 'mhc-hud-group';

    zoomBtnEl = document.createElement('button');
    zoomBtnEl.type = 'button';
    zoomBtnEl.className = 'mhc-pill-btn';
    zoomBtnEl.title = 'Tap to cycle Spine -> S-Curve -> 3D Helix (or pinch with two fingers)';
    zoomBtnEl.setAttribute('aria-label', 'Cycle Helix zoom mode');
    zoomBtnEl.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeHud();
      cycleZoomPreset();
    });

    var viewsBtn = document.createElement('button');
    viewsBtn.type = 'button';
    viewsBtn.className = 'mhc-pill-btn mhc-icon-btn';
    viewsBtn.title = 'Views';
    viewsBtn.setAttribute('aria-label', 'Open Views menu');
    viewsBtn.innerHTML = HELIX_ICON;
    viewsBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      wakeHud();
      if (window.MinestImageViews && window.MinestImageViews.openSwitcher) {
        window.MinestImageViews.openSwitcher(viewsBtn);
      } else {
        close();
      }
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.title = 'Exit Helix Cards (Esc)';
    closeBtn.setAttribute('aria-label', 'Close Helix Cards');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      close();
    });

    var midGroup = document.createElement('div');
    midGroup.className = 'mhc-mode-seg';
    midGroup.setAttribute('role', 'tablist');
    midGroup.setAttribute('aria-label', 'Dynamic Card Effects');
    [['helix', 'Helix'], ['prism', 'Prism'], ['archive', 'Archive'], ['blueprint', 'Blueprint'], ['globes', 'Globes'], ['popbook', 'Popbook'], ['eurorack', 'Rack']].forEach(function (m) {
      var sb = document.createElement('button');
      sb.type = 'button';
      sb.role = 'tab';
      sb.className = 'mhc-seg-btn' + (m[0] === 'helix' ? ' on' : '');
      sb.setAttribute('aria-selected', String(m[0] === 'helix'));
      sb.textContent = m[1];
      sb.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'helix') return;
        var dm = useDemoMode;
        close(true);
        if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dm });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: dm });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: dm });
        else if (m[0] === 'globes' && window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: dm });
        else if (m[0] === 'popbook' && window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: dm });
        else if (m[0] === 'eurorack' && window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: dm });
      });
      midGroup.appendChild(sb);
    });

    rightGroup.appendChild(zoomBtnEl);
    rightGroup.appendChild(closeBtn);

    hudEl.appendChild(leftGroup);
    hudEl.appendChild(midGroup);
    hudEl.appendChild(rightGroup);

    hintEl = document.createElement('div');
    hintEl.className = 'mhc-hint';

    overlay.appendChild(vig);
    overlay.appendChild(stageEl);
    overlay.appendChild(hudEl);
    overlay.appendChild(hintEl);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    // Initialize state from selected card if any
    S.zoom = typeof opts.zoom === 'number' ? clamp(opts.zoom, 0.7, 3.55) : 1.0;
    S.zoomVel = 0;
    S.targetZoom = null;
    S.twist = 0;
    S.twistTarget = 0;
    S.vel = 0;
    S.targetScroll = null;
    S.dragging = false;
    S.pinching = false;
    S.lastFrameTs = 0;

    measureStage();
    S.cards = collectCards();

    // Sync initial card selection with MinestImageViews if present
    var startIdx = 0;
    try {
      var b = getActiveBoard();
      var selId = b && window.MinestImageViews && window.MinestImageViews.state(b.id).selected;
      if (selId != null) {
        var found = S.cards.findIndex(function (c) { return String(c.id) === String(selId); });
        if (found >= 0) startIdx = found;
      }
    } catch (e) {}
    S.scroll = startIdx;
    S.lastIntIdx = startIdx;

    buildCardNodes();
    updateHudLabels();
    loadNearbyCloudAssets();
    bindInteractions(overlay);
    renderFrame();

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown, true);
    modalWatchTimer = setInterval(checkHostModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || useDemoMode) return;
        refreshCards(false);
      });
    }

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('mhc-entered');
    });
    wakeHud();
    showHint('Swipe to scroll · Pinch 2 fingers to unfurl 3D Helix');
    rafId = requestAnimationFrame(stepPhysics);
    haptic('light');
  }

  function onResize() {
    if (!overlay) return;
    measureStage();
    renderFrame();
  }

  function close(immediate) {
    if (!overlay) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
    clearTimeout(idleTimer);
    clearInterval(modalWatchTimer);
    if (unsubBridge) { unsubBridge(); unsubBridge = null; }
    if (window.MinestBoardBridge) window.MinestBoardBridge.closePicker();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKeyDown, true);

    // Sync current card back to Minest selection
    try {
      var b = getActiveBoard();
      var cur = S.cards[clamp(Math.round(S.scroll), 0, Math.max(0, S.cards.length - 1))];
      if (b && cur && !cur.isDemo && window.MinestImageViews && window.MinestImageViews.select) {
        window.MinestImageViews.select(b.id, cur.id, 'helix');
      }
    } catch (e) {}

    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');
    var el = overlay;
    overlay = stageEl = hudEl = listBtnEl = zoomBtnEl = hintEl = null;
    S.nodes = [];

    if (immediate) {
      el.remove();
    } else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 230);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) {
      try { priorFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function toggle(opts) {
    if (overlay) close();
    else open(opts);
  }

  // =========================================================================
  // Seamless Integration with Minest Views Fan, Looks Fan, Card FX & URL
  // =========================================================================
  function injectFanItem(fan, opts) {
    var attrVal = opts.attrVal || 'true';
    if (!fan || fan.querySelector('[' + opts.attr + '="' + attrVal + '"]')) return;
    var items = Array.from(fan.querySelectorAll('.miv-fan-item'));
    if (!items.length) return;

    var dir = fan.dataset.dir || 'up';
    var last = items[items.length - 1];
    var lx = parseFloat(last.style.getPropertyValue('--x')) || innerWidth / 2;
    var ly = parseFloat(last.style.getPropertyValue('--y')) || innerHeight / 2;
    var lr = parseFloat(last.style.getPropertyValue('--r')) || 0;
    var dx = parseFloat(last.style.getPropertyValue('--dx')) || 0;
    var dy = parseFloat(last.style.getPropertyValue('--dy')) || 0;

    var nx, ny, nr;
    if (dir === 'up' || dir === 'down') {
      var sg = dir === 'up' ? -1 : 1;
      var k = items.length + 1;
      nx = clamp(lx + 2.6 * (2 * k - 1), 36, innerWidth - 36);
      var rawY = ly + sg * 58;
      // If fanning up near top of viewport, shift existing items down slightly so all 5 stay cleanly separated
      if (rawY < 34) {
        var shift = 34 - rawY;
        items.forEach(function (it) {
          var iy = parseFloat(it.style.getPropertyValue('--y')) || 0;
          var idy = parseFloat(it.style.getPropertyValue('--dy')) || 0;
          it.style.setProperty('--y', (iy + shift) + 'px');
          it.style.setProperty('--dy', (idy - shift) + 'px');
        });
        rawY = 34;
      } else if (rawY > innerHeight - 34) {
        var shiftUp = rawY - (innerHeight - 34);
        items.forEach(function (it) {
          var iy2 = parseFloat(it.style.getPropertyValue('--y')) || 0;
          var idy2 = parseFloat(it.style.getPropertyValue('--dy')) || 0;
          it.style.setProperty('--y', (iy2 - shiftUp) + 'px');
          it.style.setProperty('--dy', (idy2 + shiftUp) + 'px');
        });
        rawY = innerHeight - 34;
      }
      ny = rawY;
      nr = lr + (sg * -1.2);
    } else {
      // Vertical side dock: place cleanly along the vertical column, shifting down if near top edge
      var topItem = items.reduce(function (a, b) {
        return (parseFloat(a.style.getPropertyValue('--y')) || 0) < (parseFloat(b.style.getPropertyValue('--y')) || 0) ? a : b;
      }, items[0]);
      var ty = parseFloat(topItem.style.getPropertyValue('--y')) || ly;
      var tx = parseFloat(topItem.style.getPropertyValue('--x')) || lx;
      nx = tx;
      var rawSideY = ty - 56;
      if (rawSideY < 34) {
        var sideShift = 34 - rawSideY;
        items.forEach(function (it) {
          var sy = parseFloat(it.style.getPropertyValue('--y')) || 0;
          var sdy = parseFloat(it.style.getPropertyValue('--dy')) || 0;
          it.style.setProperty('--y', (sy + sideShift) + 'px');
          it.style.setProperty('--dy', (sdy - sideShift) + 'px');
        });
        rawSideY = 34;
      }
      ny = rawSideY;
      nr = 0;
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'miv-fan-item';
    btn.setAttribute('role', opts.role || 'menuitem');
    btn.setAttribute(opts.attr, attrVal);
    if (opts.checked != null) btn.setAttribute('aria-checked', String(!!opts.checked));
    btn.title = opts.title;
    btn.style.setProperty('--x', nx + 'px');
    btn.style.setProperty('--y', ny + 'px');
    btn.style.setProperty('--r', nr + 'deg');
    btn.style.setProperty('--dx', (dx - (nx - lx)) + 'px');
    btn.style.setProperty('--dy', (dy - (ny - ly)) + 'px');
    btn.style.setProperty('--d', (items.length * 36) + 'ms');
    btn.style.setProperty('--dc', '0ms');
    btn.innerHTML = '<span class="miv-fan-ic">' + (opts.icon || HELIX_ICON) + '</span><span class="miv-fan-label">' + opts.label + '</span>';

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      if (window.MinestImageViews && window.MinestImageViews.closeSwitcher) {
        window.MinestImageViews.closeSwitcher();
      }
      fan.classList.remove('miv-fan-open');
      fan.classList.add('miv-fan-closing');
      setTimeout(function () { if (fan.parentNode) fan.remove(); }, 220);
      opts.onPick();
    });

    fan.appendChild(btn);
  }

  function closeAllDynamicCards(immediate) {
    if (overlay) close(immediate);
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(immediate);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(immediate);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(immediate);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(immediate);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(immediate);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(immediate);
  }

  function enhanceViewsFan(fan) {
    var isHelix = !!overlay;
    var isPrism = !!(window.MinestPrismCards && window.MinestPrismCards.isOpen());
    var isArchive = !!(window.MinestArchiveCards && window.MinestArchiveCards.isOpen());
    var isBlueprint = !!(window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen());
    var isGlobes = !!(window.MinestGlobesCards && window.MinestGlobesCards.isOpen());
    var isPopbook = !!(window.MinestPopbookCards && window.MinestPopbookCards.isOpen());
    var isRack = !!(window.MinestEurorackCards && window.MinestEurorackCards.isOpen());
    if (isHelix || isPrism || isArchive || isBlueprint || isGlobes || isPopbook || isRack) {
      fan.querySelectorAll('.miv-fan-item[aria-checked="true"]').forEach(function (b) {
        b.setAttribute('aria-checked', 'false');
      });
    }
    fan.querySelectorAll('.miv-fan-item[data-view-mode]').forEach(function (b) {
      if (['helix', 'prism', 'archive', 'blueprint', 'globes', 'popbook', 'eurorack'].indexOf(b.dataset.viewMode) !== -1 || b.dataset.mhcBound) return;
      b.dataset.mhcBound = '1';
      b.addEventListener('click', function () {
        closeAllDynamicCards(true);
      }, true);
    });

    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'helix',
      role: 'menuitemradio',
      checked: isHelix,
      icon: HELIX_ICON,
      title: '3D Helix Dynamic Cards · 螺旋动态卡片',
      label: 'Helix',
      onPick: function () { open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'prism',
      role: 'menuitemradio',
      checked: isPrism,
      icon: PRISM_ICON,
      title: 'Prism Waterfall Cards · 棱镜瀑布卡片',
      label: 'Prism',
      onPick: function () { if (window.MinestPrismCards) window.MinestPrismCards.open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'archive',
      role: 'menuitemradio',
      checked: isArchive,
      icon: ARCHIVE_ICON,
      title: 'Mini Archive Booklet · 磨砂藏品夹',
      label: 'Archive',
      onPick: function () { if (window.MinestArchiveCards) window.MinestArchiveCards.open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'blueprint',
      role: 'menuitemradio',
      checked: isBlueprint,
      icon: BLUEPRINT_ICON,
      title: 'Blueprint 3D Pop-Up Cards · 蓝图立体卡片',
      label: 'Blueprint',
      onPick: function () { if (window.MinestBlueprintCards) window.MinestBlueprintCards.open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'globes',
      role: 'menuitemradio',
      checked: isGlobes,
      icon: GLOBES_ICON,
      title: 'Globes 3D Snow Globes · 水晶球卡片架',
      label: 'Globes',
      onPick: function () { if (window.MinestGlobesCards) window.MinestGlobesCards.open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'popbook',
      role: 'menuitemradio',
      checked: isPopbook,
      icon: POPBOOK_ICON,
      title: 'Popbook 3D Crayon Pop-Up Book · 蜡笔立体书卡片',
      label: 'Popbook',
      onPick: function () { if (window.MinestPopbookCards) window.MinestPopbookCards.open(); }
    });
    injectFanItem(fan, {
      attr: 'data-view-mode',
      attrVal: 'eurorack',
      role: 'menuitemradio',
      checked: isRack,
      icon: RACK_ICON,
      title: 'Rack 3D Modular Synth Patchbay · 合成器跳线机架',
      label: 'Rack',
      onPick: function () { if (window.MinestEurorackCards) window.MinestEurorackCards.open(); }
    });
  }

  function enhanceLooksFan(fan) {
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'helix',
      role: 'menuitem',
      icon: HELIX_ICON,
      title: 'Helix Cards · 动态螺旋卡片',
      label: overlay ? '退出螺旋卡片' : '螺旋卡片 FX',
      onPick: function () { toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'prism',
      role: 'menuitem',
      icon: PRISM_ICON,
      title: 'Prism Waterfall · 棱镜瀑布卡片',
      label: (window.MinestPrismCards && window.MinestPrismCards.isOpen()) ? '退出棱镜瀑布' : '棱镜瀑布 FX',
      onPick: function () { if (window.MinestPrismCards) window.MinestPrismCards.toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'archive',
      role: 'menuitem',
      icon: ARCHIVE_ICON,
      title: 'Mini Archive · 磨砂藏品夹卡片',
      label: (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) ? '退出藏品夹' : '磨砂藏品夹 FX',
      onPick: function () { if (window.MinestArchiveCards) window.MinestArchiveCards.toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'blueprint',
      role: 'menuitem',
      icon: BLUEPRINT_ICON,
      title: 'Blueprint 3D Cards · 蓝图弹出立体卡片',
      label: (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) ? '退出蓝图立体卡' : '蓝图立体卡 FX',
      onPick: function () { if (window.MinestBlueprintCards) window.MinestBlueprintCards.toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'globes',
      role: 'menuitem',
      icon: GLOBES_ICON,
      title: 'Globes · 3D 水晶球卡片架',
      label: (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) ? '退出水晶球' : '水晶球 FX',
      onPick: function () { if (window.MinestGlobesCards) window.MinestGlobesCards.toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'popbook',
      role: 'menuitem',
      icon: POPBOOK_ICON,
      title: 'Popbook · 3D 蜡笔折页立体书',
      label: (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) ? '退出立体书' : '蜡笔立体书 FX',
      onPick: function () { if (window.MinestPopbookCards) window.MinestPopbookCards.toggle(); }
    });
    injectFanItem(fan, {
      attr: 'data-mhc-looks',
      attrVal: 'eurorack',
      role: 'menuitem',
      icon: RACK_ICON,
      title: 'Rack · 3D 模块化合成器机架',
      label: (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) ? '退出合成器架' : '合成器机架 FX',
      onPick: function () { if (window.MinestEurorackCards) window.MinestEurorackCards.toggle(); }
    });
  }

  // Also hook Card FX cycle: on Board after 'list-wallet' and on 3D Cover Flow after 'smash'
  var interceptNextBoardCycle = false;
  var interceptNextCoverCycle = false;
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    // Board Card FX button: cycle includes Helix right after List Wallet!
    var boardBtn = t.closest('.card-mode-btn.board-mode-btn');
    if (boardBtn) {
      if (boardBtn.classList.contains('list-wallet') && !overlay) {
        interceptNextBoardCycle = true;
      }
      if (interceptNextBoardCycle) {
        interceptNextBoardCycle = false;
        setTimeout(function () {
          var lw = document.querySelector('.apple-wallet-overlay.list-wallet');
          if (lw) lw.remove();
          open();
        }, 40);
      }
      return;
    }

    // Cover Flow Card FX floating button: cycle includes Helix right after smash!
    var coverFxBtn = t.closest('.student-cover-float-btn[title^="Card FX:"]');
    if (coverFxBtn) {
      var title = coverFxBtn.getAttribute('title') || '';
      if (/Card FX:\s*smash/i.test(title) && !overlay) {
        interceptNextCoverCycle = true;
      }
      if (interceptNextCoverCycle) {
        interceptNextCoverCycle = false;
        setTimeout(function () { open(); }, 40);
      }
    }
  }, true);

  // Watch for Views Fan & Looks Fan menus appearing in DOM
  if (document.documentElement) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (!n || n.nodeType !== 1 || !n.classList) continue;
          if (n.classList.contains('miv-fan') && n.getAttribute('aria-label') === 'Views') {
            enhanceViewsFan(n);
          } else if (n.classList.contains('mn-looks-fan')) {
            enhanceLooksFan(n);
          }
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // Hidden trigger button for Dock More menu integration
  function ensureTrigger() {
    if (!document.body || document.getElementById('mn-helixcards-trigger')) return;
    var tr = document.createElement('button');
    tr.id = 'mn-helixcards-trigger';
    tr.type = 'button';
    tr.hidden = true;
    tr.setAttribute('aria-label', '螺旋卡片');
    tr.innerHTML = HELIX_ICON;
    tr.onclick = function () { toggle(); };
    document.body.appendChild(tr);
  }
  if (document.body) ensureTrigger();
  else window.addEventListener('DOMContentLoaded', ensureTrigger);

  // Support URL launch (?mode=helix | prism | archive)
  function checkUrlAutoOpen() {
    try {
      var sp = new URLSearchParams(location.search);
      var m = (sp.get('mode') || sp.get('fx') || '').toLowerCase();
      var demoParam = sp.get('demo') === '1' ? true : (sp.get('demo') === '0' ? false : undefined);
      if (m === 'helix' || m === 'spine' || location.hash === '#helix') {
        var zParam = parseFloat(sp.get('zoom') || '');
        setTimeout(function () {
          open({ zoom: Number.isFinite(zParam) ? zParam : 1.0, demo: !!demoParam });
        }, 280);
      } else if (m === 'prism' || m === 'waterfall' || m === 'obscura' || location.hash === '#prism') {
        setTimeout(function () {
          if (window.MinestPrismCards) window.MinestPrismCards.open({ demo: !!demoParam });
        }, 280);
      } else if (m === 'archive' || m === 'booklet' || m === 'stamp' || location.hash === '#archive') {
        setTimeout(function () {
          if (window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: demoParam });
        }, 280);
      } else if (m === 'blueprint' || m === 'popup' || m === '3dcard' || location.hash === '#blueprint') {
        setTimeout(function () {
          if (window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: !!demoParam });
        }, 280);
      } else if (m === 'globes' || m === 'globe' || m === 'snowglobe' || location.hash === '#globes') {
        var viewParam = sp.get('view') || '';
        setTimeout(function () {
          if (window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: demoParam, view: viewParam });
        }, 280);
      } else if (m === 'popbook' || m === 'crayon' || m === 'papercraft' || location.hash === '#popbook') {
        var tourParam = sp.get('tour') === '1';
        var pageParam = parseInt(sp.get('page') || '0', 10) || 0;
        setTimeout(function () {
          if (window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: demoParam, tour: tourParam, index: pageParam });
        }, 280);
      } else if (m === 'eurorack' || m === 'rack' || m === 'synth' || m === 'patchbay' || location.hash === '#rack') {
        var rTour = sp.get('tour') === '0' ? false : true;
        var rWall = sp.get('wall') === '1' || sp.get('overview') === '1';
        var rSlot = parseInt(sp.get('slot') || '0', 10) || 0;
        setTimeout(function () {
          if (window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: demoParam, tour: rTour, overview: rWall, index: rSlot });
        }, 280);
      }
    } catch (e) {}
  }
  if (document.readyState === 'complete' || document.readyState === 'interactive') checkUrlAutoOpen();
  else window.addEventListener('DOMContentLoaded', checkUrlAutoOpen);

  window.MinestHelixCards = {
    open: open,
    close: close,
    toggle: toggle,
    refresh: function () { refreshCards(false); },
    setZoom: function (z, instant) {
      if (!overlay) open({ zoom: z });
      else if (instant) { S.zoom = z; S.targetZoom = null; updateHudLabels(); renderFrame(); }
      else { S.targetZoom = z; }
    },
    setScroll: function (s, instant) {
      if (!overlay) return;
      if (instant) { S.scroll = s; S.targetScroll = null; S.vel = 0; renderFrame(); }
      else { S.vel = 0; S.targetScroll = s; }
    },
    isOpen: function () { return !!overlay; },
    state: function () {
      return { open: !!overlay, scroll: S.scroll, zoom: S.zoom, count: S.cards.length };
    },
    version: '1.0.0'
  };
})();
