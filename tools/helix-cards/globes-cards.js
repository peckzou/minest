/* Minest Effect #5: "Globes" — 3D Glass Snow Globe Shelf, Exploded Customizer & Blizzard Cards (globes-cards.js)
 * Complete Three.js + iOS UI replication of the "Globes" specification from the reference video:
 *  1) Photoreal 3D Snow Globe Model (reused across Shelf thumbnails, Camera, Exploded Editor & Assembled View):
 *     - Fresnel refractive glass sphere with curved top-left specular highlight streak & bottom-right bounce
 *     - Upright cut-out subject / Minest Card standing on a lumpy sparkly snow/sand/grass/leaves mound
 *     - Thin matching metal platter rim under the snow
 *     - 150 gently drifting flakes + 550-flake turbulent 3D vortex blizzard on drag-tip or shake!
 *     - Custom-engraved metal ring (Gold, Silver, Black + Gold text, Rose Gold)
 *     - Sculpted rounded capsule-drum base with recessed green felt (#255544) in 6 procedural materials
 *       (Walnut, Pink Marble, White Carrara Marble, Light Oak, Matte Black, Burgundy)
 *  2) All 4 Screens & Exact Transitions:
 *     - Shelf Screen: floating white shelves (3 globes per shelf), top gear/badge capsule + '+' button, bottom Shelf|Gifts glass pill
 *     - New Globe Camera Sheet: live camera / handheld wood-table clay figurines feed inside glass lens, Scene|Subject toggle, shutter subject-lift dissolve
 *     - Exploded View Editor: vertical dotted axis, swipeable Ring & Base 3D carousels with peeking neighbors, tap Ring to Engrave, '✓' spring assembly
 *     - Assembled Interactive View: drag to rotate (±35°) & whip snow into a swirling blizzard, '✎' re-edits in exploded view, Share / Open Minest Card!
 */
(function () {
  'use strict';
  if (window.MinestGlobesCards) return;

  var RINGS = [
    { id: 'gold', label: 'Gold', color: '#d8b45a', rim: '#cfa84c', metalness: 0.86, roughness: 0.22, textFill: '#5c4512' },
    { id: 'silver', label: 'Silver', color: '#d8dce2', rim: '#c8cdd4', metalness: 0.88, roughness: 0.20, textFill: '#4a4f57' },
    { id: 'black', label: 'Black Lacquer', color: '#1e1f23', rim: '#25262b', metalness: 0.35, roughness: 0.26, textFill: '#dfb95b' },
    { id: 'rose', label: 'Rose Gold', color: '#dfb0a2', rim: '#d49f90', metalness: 0.84, roughness: 0.23, textFill: '#5e382d' }
  ];

  var BASES = [
    { id: 'walnut', label: 'Walnut', kind: 'wood', c1: '#6e472b', c2: '#4a2d19', roughness: 0.52 },
    { id: 'pink-marble', label: 'Pink Marble', kind: 'marble', c1: '#f2ccd4', c2: '#bf6b7e', roughness: 0.26 },
    { id: 'white-marble', label: 'Carrara Marble', kind: 'marble', c1: '#f4f2ee', c2: '#9a9c9e', roughness: 0.24 },
    { id: 'oak', label: 'Light Oak', kind: 'wood', c1: '#cfb089', c2: '#a8865c', roughness: 0.56 },
    { id: 'black', label: 'Matte Black', kind: 'solid', c1: '#232428', c2: '#141518', roughness: 0.48 },
    { id: 'burgundy', label: 'Burgundy', kind: 'solid', c1: '#6c222d', c2: '#46121a', roughness: 0.40 }
  ];

  var FILLS = [
    { id: 'snow', label: 'Snow', ground: '#f8fafc', shade: '#dfe6ef', flake: '#ffffff' },
    { id: 'sand', label: 'Golden Sand', ground: '#ebd09a', shade: '#cfa968', flake: '#fff2c2' },
    { id: 'grass', label: 'Green Grass', ground: '#5c8d4c', shade: '#3e6932', flake: '#f7d969' },
    { id: 'autumn', label: 'Autumn Leaves', ground: '#d67c3c', shade: '#a8521e', flake: '#f26430' },
    { id: 'pink-snow', label: 'Pink Snow', ground: '#f8dce4', shade: '#e2b6c4', flake: '#fff0f5' }
  ];

  // Exact 12 fixture globes on 4 shelf rows + Xmas clay trio from the video specification!
  var FIXTURE_GLOBES = [
    { id: 'fx-fox', engrave: 'FOX', ring: 0, base: 0, fill: 0, art: 'fox', title: 'Red Fox' },
    { id: 'fx-harbour', engrave: 'HARBOUR', ring: 1, base: 3, fill: 0, art: 'lighthouse', title: 'Harbour Lighthouse' },
    { id: 'fx-cactus', engrave: 'DESK CACTUS', ring: 0, base: 2, fill: 1, art: 'cactus', title: 'Barrel Cactus' },
    { id: 'fx-miso', engrave: 'MISO', ring: 1, base: 5, fill: 0, art: 'kitten', title: 'Miso Kitten' },
    { id: 'fx-tea', engrave: 'TEA', ring: 2, base: 4, fill: 2, art: 'teapot', title: 'Cast-Iron Teapot' },
    { id: 'fx-forest', engrave: 'FOREST FLOOR', ring: 0, base: 0, fill: 3, art: 'mushrooms', title: 'Toadstools' },
    { id: 'fx-cabin', engrave: 'CABIN', ring: 0, base: 4, fill: 0, art: 'cabin', title: 'Pine Cabin' },
    { id: 'fx-bun', engrave: 'BUN', ring: 3, base: 1, fill: 4, art: 'bunny', title: 'Plush Bunny' },
    { id: 'fx-juniper', engrave: 'JUNIPER', ring: 1, base: 0, fill: 0, art: 'bonsai', title: 'Juniper Bonsai' },
    { id: 'fx-soldier', engrave: 'SOLDIER', ring: 0, base: 5, fill: 0, art: 'soldier', title: 'Nutcracker' },
    { id: 'fx-beach', engrave: 'BEACH DAY', ring: 3, base: 1, fill: 1, art: 'shell', title: 'Pink Conch' },
    { id: 'fx-pepper', engrave: 'PEPPER', ring: 0, base: 3, fill: 3, art: 'gingerbread', title: 'Gingerbread House' }
  ];

  var PREFS_KEY = 'minest.globes.custom.v1';
  var thumbCache = new Map();
  var baseTexCache = new Map();

  var overlay = null;
  var rootInner = null;
  var hudSwitchEl = null;
  var stageCanvas = null;
  var rafId = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;
  var liveStream = null;
  var liveVideoEl = null;

  var G = {
    useDemo: false,
    scopeListId: '__auto__',
    tab: 'shelf',        // 'shelf' | 'gifts'
    screen: 'shelf',     // 'shelf' | 'camera' | 'exploded' | 'assembled'
    items: [],
    customCreated: [],
    activeItem: null,
    editDraft: null,     // { id, engrave, ring, base, fill, art, thumb, title, sub, columnId, isNew }
    sceneMode: false,    // false = Subject lift, true = Scene full photo
    camFreeze: false,
    camLifting: false,
    camLiftT: 0,
    camOpenTs: 0,
    camSampleArt: 'xmas-trio',
    // Three.js live stage state (used in camera / exploded / assembled)
    renderer: null,
    scene: null,
    camera: null,
    rig: null,
    neighborRig: null,
    carouselPart: null,  // 'ring' | 'base'
    carouselOffset: 0,
    explodeT: 1,         // 1 = exploded layout, 0 = assembled layout
    targetExplodeT: 1,
    rotY: 0,
    rotX: 0,
    velRotY: 0,
    velRotX: 0,
    blizzardEnergy: 0,   // 0..1 turbulence intensity
    snowData: [],
    snowMesh: null,
    lastTs: 0,
    vw: 393,
    vh: 852
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1); return t * t * (3 - 2 * t); }
  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function haptic(k) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

  function formatTodayEngrave() {
    var d = new Date();
    var months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return d.getDate() + '. ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }
  function formatHeaderDate() {
    var d = new Date();
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + '. ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  function loadCustomMap() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomEntry(id, data) {
    try {
      var m = loadCustomMap();
      m[id] = data;
      localStorage.setItem(PREFS_KEY, JSON.stringify(m));
    } catch (e) {}
  }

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

  function collectGlobeItems() {
    var saved = loadCustomMap();
    if (G.useDemo) {
      return G.customCreated.concat(FIXTURE_GLOBES).map(function (f) {
        var ov = saved[f.id] || {};
        return Object.assign({}, f, ov, { isDemo: true });
      });
    }

    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(G.scopeListId);
      if (res.cards.length) {
        var mapped0 = res.cards.slice(0, 36).map(function (c, i) {
          var ov = saved['card-' + c.id] || {};
          return Object.assign({
            id: 'card-' + c.id,
            cardId: c.cardId,
            columnId: c.columnId,
            columnTitle: c.columnTitle,
            boardTitle: c.boardTitle,
            title: c.title,
            sub: c.desc || c.columnTitle,
            engrave: c.title.toUpperCase().slice(0, 14),
            ring: i % RINGS.length,
            base: i % BASES.length,
            fill: (i % 5 === 2 ? 1 : (i % 7 === 4 ? 2 : 0)),
            art: 'board-card',
            coverColor: c.coverColor,
            hasExplicitCoverColor: !!c.hasExplicitCoverColor,
            isDemo: false
          }, ov);
        });
        return G.customCreated.concat(mapped0);
      }
    }

    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) {
      return G.customCreated.concat(FIXTURE_GLOBES).map(function (f) { return Object.assign({}, f, { isDemo: true }); });
    }

    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = G.scopeListId === '__auto__' ? 'all' : G.scopeListId;
    if (G.scopeListId === '__auto__' && hf && hf !== 'all') {
      var cm = b.columns.find(function (c) { return String(c.id) === String(hf); });
      if (cm && cm.cards && cm.cards.length >= 3) eff = hf;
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
      return G.customCreated.concat(FIXTURE_GLOBES).map(function (f) { return Object.assign({}, f, { isDemo: true }); });
    }

    var artPool = ['fox', 'lighthouse', 'cactus', 'kitten', 'teapot', 'mushrooms', 'cabin', 'bunny', 'bonsai', 'soldier', 'shell', 'gingerbread'];
    var mapped = raw.slice(0, 30).map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var t = plain(c.title) || 'CARD';
      var shortEngrave = t.toUpperCase().slice(0, 14);
      var ov = saved['card-' + c.id] || {};
      return Object.assign({
        id: 'card-' + c.id,
        cardId: String(c.id),
        columnId: c.columnId,
        columnTitle: plain(c.columnTitle) || 'Shelf',
        title: t,
        sub: plain(c.meaning || c.desc || c.columnTitle || ''),
        engrave: shortEngrave,
        ring: i % RINGS.length,
        base: i % BASES.length,
        fill: (i % 5 === 2 ? 1 : (i % 7 === 4 ? 2 : 0)),
        art: im.thumb ? 'card-photo' : 'card-plaque',
        fallbackArt: artPool[i % artPool.length],
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        isDemo: false
      }, ov);
    });
    return G.customCreated.concat(mapped);
  }

  // =========================================================================
  // Procedural Materials: Wood Grain, Veined Marble, Engraved Ring & Figurines
  // =========================================================================
  function getBaseMaterialTexture(THREE, baseDef) {
    if (baseTexCache.has(baseDef.id)) return baseTexCache.get(baseDef.id);
    var W = 512, H = 256;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    ctx.fillStyle = baseDef.c1;
    ctx.fillRect(0, 0, W, H);

    if (baseDef.kind === 'wood') {
      for (var y = 0; y < H; y += 2) {
        var wave = Math.sin(y * 0.09) * 12;
        ctx.strokeStyle = y % 6 === 0 ? baseDef.c2 : 'rgba(255,255,255,0.04)';
        ctx.globalAlpha = 0.16 + (y % 11) * 0.02;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var x = 0; x <= W; x += 24) {
          var yy = y + Math.sin((x + wave) * 0.025) * 4;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (baseDef.kind === 'marble') {
      // Soft cloudy patches + natural Carrara / Rose marble veins
      for (var p = 0; p < 18; p++) {
        var gx = (p * 73) % W, gy = (p * 47) % H;
        var rg = ctx.createRadialGradient(gx, gy, 4, gx, gy, 95);
        rg.addColorStop(0, baseDef.c2);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = baseDef.c2;
      for (var v = 0; v < 9; v++) {
        ctx.lineWidth = (v % 3 === 0) ? 2.4 : 1.1;
        ctx.beginPath();
        var vx = (v * 64) % W, vy = 0;
        ctx.moveTo(vx, vy);
        for (var st = 1; st <= 8; st++) {
          vx += Math.sin(v * 2.1 + st * 0.9) * 28 + 14;
          vy = (st / 8) * H;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    setTexSRGB(THREE, tex);
    baseTexCache.set(baseDef.id, tex);
    return tex;
  }

  function makeEngravedRingTexture(THREE, ringDef, text) {
    var W = 1024, H = 160;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // Brushed metallic band gradient
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0.0, ringDef.color);
    g.addColorStop(0.35, ringDef.color);
    g.addColorStop(0.48, ringDef.id === 'black' ? '#34363d' : '#fff7e2');
    g.addColorStop(0.62, ringDef.color);
    g.addColorStop(1.0, ringDef.color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle horizontal brushed-metal lines
    ctx.strokeStyle = 'rgba(0,0,0,0.05)';
    for (var y = 6; y < H; y += 5) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Engraved spaced uppercase text centered on front face (supports both CJK & Latin titles!)
    var label = String(text || '28. NOV 2026').toUpperCase().slice(0, 18);
    ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "PingFang SC", Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Subtle top highlight for debossed engraving look
    if (ringDef.id !== 'black') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(label.split('').join('\u200A'), W * 0.5, H * 0.5 + 2);
    }
    ctx.fillStyle = ringDef.textFill;
    ctx.fillText(label.split('').join('\u200A'), W * 0.5, H * 0.5);

    var tex = new THREE.CanvasTexture(cv);
    return setTexSRGB(THREE, tex);
  }

  // High-DPI pure sculptural typography & figurine painter (768 x 768)
  var INK_PALETTES = [
    { top: '#232938', bot: '#10131c', side: '#7a6843', rim: '#fffdf9' },
    { top: '#193b6e', bot: '#0c1f3d', side: '#8a6f3e', rim: '#fffdf9' },
    { top: '#164a39', bot: '#0a261d', side: '#6e6240', rim: '#fffdf9' },
    { top: '#611b30', bot: '#340b18', side: '#875860', rim: '#fffdf9' },
    { top: '#4d2b18', bot: '#261309', side: '#855c3d', rim: '#fffdf9' },
    { top: '#362361', bot: '#1b1036', side: '#666b80', rim: '#fffdf9' }
  ];

  function parseHexRgb(hex) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbHex(r, g, b) {
    function c(v) { var s = clamp(Math.round(v), 0, 255).toString(16); return s.length < 2 ? '0' + s : s; }
    return '#' + c(r) + c(g) + c(b);
  }

  function pickTitleInkPalette(item) {
    var rgb = item && item.hasExplicitCoverColor ? parseHexRgb(item.coverColor) : null;
    if (rgb) {
      // Deepen any bright cover color into a rich, high-contrast jewel ink so text is always crisp against white snow!
      var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
      var kTop = lum > 0.42 ? (0.38 / lum) : 0.92;
      var kBot = kTop * 0.54;
      return {
        top: rgbHex(rgb[0] * kTop, rgb[1] * kTop, rgb[2] * kTop),
        bot: rgbHex(rgb[0] * kBot, rgb[1] * kBot, rgb[2] * kBot),
        side: rgbHex(rgb[0] * kTop * 0.68 + 54, rgb[1] * kTop * 0.68 + 46, rgb[2] * kTop * 0.68 + 34),
        rim: '#fffdf9'
      };
    }
    var idx = Math.abs(((item && item.ring) || 0) * 2 + ((item && item.base) || 0)) % INK_PALETTES.length;
    return INK_PALETTES[idx];
  }

  function tokenizeTitleForGlobe(str) {
    // Split into CJK characters or contiguous Latin/number words (keeping short hyphen/slash compounds breakable if needed)
    var raw = String(str || '').replace(/\s+/g, ' ').trim();
    if (!raw) return ['Untitled'];
    var out = [];
    var m = raw.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]|[^\s\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]+/g) || [raw];
    m.forEach(function (tk) {
      if (tk.length > 12 && /[\/\-_]/.test(tk)) {
        tk.split(/([\/\-_])/).forEach(function (p) { if (p) out.push(p); });
      } else {
        out.push(tk);
      }
    });
    return out;
  }

  function joinGlobeTokens(tokens, start, end) {
    var s = '';
    for (var i = start; i < end; i++) {
      var cur = tokens[i];
      if (!s) {
        s = cur;
      } else {
        var prev = tokens[i - 1];
        var prevCJK = /[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af\/\-_]$/.test(prev);
        var curCJK = /^[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af\/\-_]/.test(cur);
        s += (prevCJK || curCJK) ? cur : (' ' + cur);
      }
    }
    return s;
  }

  // Balanced multi-line partition (minimizes max line width so stacked words fill the round crystal dome evenly!)
  function partitionBalancedLines(ctx, tokens, lineCount) {
    var n = tokens.length;
    var k = Math.min(lineCount, n);
    if (k <= 1) return [joinGlobeTokens(tokens, 0, n)];

    var widthMemo = {};
    function segW(i, j) {
      var key = i + ':' + j;
      if (widthMemo[key] != null) return widthMemo[key];
      var w = ctx.measureText(joinGlobeTokens(tokens, i, j)).width;
      widthMemo[key] = w;
      return w;
    }

    // DP: dp[c][i] = min possible max-line-width partitioning tokens[0..i) into c lines
    var dp = [], choice = [];
    for (var c = 0; c <= k; c++) {
      dp[c] = new Array(n + 1).fill(Infinity);
      choice[c] = new Array(n + 1).fill(0);
    }
    for (var i1 = 1; i1 <= n; i1++) {
      dp[1][i1] = segW(0, i1);
      choice[1][i1] = 0;
    }
    for (var c2 = 2; c2 <= k; c2++) {
      for (var i2 = c2; i2 <= n; i2++) {
        for (var p = c2 - 1; p < i2; p++) {
          var worst = Math.max(dp[c2 - 1][p], segW(p, i2));
          if (worst < dp[c2][i2]) {
            dp[c2][i2] = worst;
            choice[c2][i2] = p;
          }
        }
      }
    }
    var lines = [];
    var curEnd = n;
    for (var cc = k; cc >= 1; cc--) {
      var st = choice[cc][curEnd];
      lines.unshift(joinGlobeTokens(tokens, st, curEnd));
      curEnd = st;
    }
    return lines;
  }

  function computePureTitleLayout(ctx, rawTitle, S) {
    var clean = plain(rawTitle) || 'Untitled';
    if (clean.length > 42) clean = clean.slice(0, 41).replace(/\s+$/, '') + '…';
    var tokens = tokenizeTitleForGlobe(clean);
    var cjkCount = (clean.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    var visualUnits = cjkCount * 1.85 + (clean.length - cjkCount);

    var fontStack = '"SF Pro Rounded", "SF Pro Display", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    var cy = S * 0.445;        // Optical center of clear crystal dome above snow mound!
    var sphereCy = S * 0.526;  // Projected sphere equator Y on subject plane
    var safeR = S * 0.442;     // Safe inner glass sphere radius (leaves breathing room inside glass rim)
    var maxBlockH = S * 0.51;  // Never touch top glass apex or bottom snow mound

    var candidateLineCounts = [1];
    if (tokens.length >= 2 && visualUnits > 7.2) candidateLineCounts = [1, 2];
    if (tokens.length >= 3 && visualUnits > 12) candidateLineCounts = [2, 3];
    if (tokens.length >= 4 && visualUnits > 22) candidateLineCounts = [2, 3, 4];
    // Single long token fallback
    if (tokens.length === 1 && clean.length > 10) {
      var mid = Math.ceil(clean.length / 2);
      tokens = [clean.slice(0, mid), clean.slice(mid)];
      candidateLineCounts = [1, 2];
    }

    var best = null;
    candidateLineCounts.forEach(function (lc) {
      ctx.font = '800 100px ' + fontStack;
      var lines = partitionBalancedLines(ctx, tokens, lc);
      var lineHFactor = lines.length === 1 ? 1.12 : (lines.length === 2 ? 1.15 : 1.16);

      // Find largest font size (52..154px) that fits circular glass chord at every line Y!
      var lo = 46, hi = lines.length === 1 ? 156 : (lines.length === 2 ? 136 : (lines.length === 3 ? 112 : 88));
      var fitSize = lo;
      while (lo <= hi) {
        var midSz = Math.floor((lo + hi) * 0.5);
        ctx.font = '800 ' + midSz + 'px ' + fontStack;
        var lh = midSz * lineHFactor;
        var totalH = lines.length * lh;
        var ok = totalH <= maxBlockH;
        if (ok) {
          var padStroke = midSz * 0.22;
          for (var li = 0; li < lines.length; li++) {
            var lineCenterY = cy + (li - (lines.length - 1) * 0.5) * lh;
            var dyTop = Math.abs((lineCenterY - midSz * 0.42) - sphereCy);
            var dyBot = Math.abs((lineCenterY + midSz * 0.42) - sphereCy);
            var dyWorst = Math.max(dyTop, dyBot);
            if (dyWorst >= safeR * 0.96) { ok = false; break; }
            var chordW = 2 * Math.sqrt(Math.max(0, safeR * safeR - dyWorst * dyWorst));
            var lw = ctx.measureText(lines[li]).width + padStroke;
            if (lw > chordW) { ok = false; break; }
          }
        }
        if (ok) {
          fitSize = midSz;
          lo = midSz + 1;
        } else {
          hi = midSz - 1;
        }
      }

      // Slightly favor compact 2-3 balanced lines over a wide skinny 1-line strip inside a round globe
      var score = fitSize * (lines.length === 2 ? 1.08 : (lines.length === 3 ? 1.05 : 1.0));
      if (!best || score > best.score) {
        best = { lines: lines, fontSize: fitSize, lineH: fitSize * lineHFactor, cy: cy, fontStack: fontStack, score: score };
      }
    });
    return best;
  }

  function drawPureTitleSubject(ctx, item, S, mode) {
    // mode: 'front' (full sculpted enamel face + porcelain contour) | 'extrude' (solid 3D depth slice)
    var lay = computePureTitleLayout(ctx, item.title || item.engrave || 'Untitled', S);
    var pal = pickTitleInkPalette(item);
    var fs = lay.fontSize;
    var lh = lay.lineH;
    var lines = lay.lines;
    var cx = S * 0.5;

    ctx.save();
    ctx.font = '800 ' + fs + 'px ' + lay.fontStack;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.miterLimit = 2;

    var blockTop = lay.cy - (lines.length * lh) * 0.5;
    var blockBot = lay.cy + (lines.length * lh) * 0.5;

    if (mode === 'extrude') {
      // Crisp opaque 3D side-wall slice for real rotational thickness inside the globe
      var rimW = Math.max(6, fs * 0.095);
      ctx.strokeStyle = pal.side;
      ctx.fillStyle = pal.side;
      ctx.lineWidth = rimW;
      lines.forEach(function (ln, li) {
        var yy = lay.cy + (li - (lines.length - 1) * 0.5) * lh;
        ctx.strokeText(ln, cx, yy);
        ctx.fillText(ln, cx, yy);
      });
      ctx.restore();
      return;
    }

    // 1) Soft ambient depth shadow + crisp warm-porcelain outer halo rim so snow/glass never muddies strokes
    var haloW = Math.max(8, fs * 0.115);
    ctx.save();
    ctx.shadowColor = 'rgba(16, 18, 26, 0.24)';
    ctx.shadowBlur = Math.max(10, fs * 0.14);
    ctx.shadowOffsetY = Math.max(4, fs * 0.055);
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = haloW;
    lines.forEach(function (ln, li) {
      var yy = lay.cy + (li - (lines.length - 1) * 0.5) * lh;
      ctx.strokeText(ln, cx, yy);
    });
    ctx.restore();

    // 2) Tactile 3D lower bevel step inside the porcelain rim (gives instant depth even straight-on on the Shelf!)
    var bevShift = Math.max(2.5, fs * 0.036);
    ctx.fillStyle = pal.side;
    lines.forEach(function (ln, li) {
      var yy = lay.cy + (li - (lines.length - 1) * 0.5) * lh;
      ctx.fillText(ln, cx + bevShift * 0.55, yy + bevShift);
    });

    // 3) Crisp porcelain inner collar cleanup
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = Math.max(4.5, fs * 0.065);
    lines.forEach(function (ln, li) {
      var yy = lay.cy + (li - (lines.length - 1) * 0.5) * lh;
      ctx.strokeText(ln, cx, yy);
    });

    // 4) Rich high-contrast jewel/obsidian ink face fill
    var faceGrad = ctx.createLinearGradient(0, blockTop, 0, blockBot);
    faceGrad.addColorStop(0, pal.top);
    faceGrad.addColorStop(1, pal.bot);
    ctx.fillStyle = faceGrad;
    lines.forEach(function (ln, li) {
      var yy = lay.cy + (li - (lines.length - 1) * 0.5) * lh;
      ctx.fillText(ln, cx, yy);
    });

    ctx.restore();
  }

  function isPureTitleGlobeItem(item) {
    if (!item) return false;
    var art = item.art || '';
    if (art === 'camera-photo') return false;
    if (art === 'board-card' || art === 'card-photo' || art === 'card-plaque') return true;
    return !item.isDemo && !art;
  }

  function renderSubjectCanvas(item, opts) {
    opts = opts || {};
    var pureText = isPureTitleGlobeItem(item);
    var S = pureText ? 768 : 512;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, S, S);

    // Optional wood-table camera background before subject-lift dissolves it!
    if (opts.woodBackdropAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = opts.woodBackdropAlpha;
      var wg = ctx.createLinearGradient(0, 0, 0, S);
      wg.addColorStop(0, '#c8ae8c');
      wg.addColorStop(0.55, '#dcc3a1');
      wg.addColorStop(1, '#cfa97e');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(130, 92, 52, 0.18)';
      ctx.lineWidth = 3;
      for (var wy = 18; wy < S; wy += 16) {
        ctx.beginPath();
        ctx.moveTo(0, wy + Math.sin(wy * 0.1) * 4);
        ctx.lineTo(S, wy + Math.cos(wy * 0.08) * 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    var dy = opts.offsetY || 0;
    ctx.save();
    ctx.translate(0, dy);

    var art = item.art || 'xmas-trio';
    if (pureText) {
      // Pure sculptural 3D Title Typography inside the snow globe (no card box, no cover image!)
      drawPureTitleSubject(ctx, item, S, opts.extrudeSlice ? 'extrude' : 'front');
    } else if (art === 'camera-photo' && opts.loadedImg) {
      var im = opts.loadedImg;
      var r = 186;
      ctx.save();
      ctx.beginPath();
      ctx.arc(S * 0.5, S * 0.52, r, 0, Math.PI * 2);
      ctx.clip();
      var sc = Math.max((r * 2) / (im.naturalWidth || im.width || 1), (r * 2) / (im.naturalHeight || im.height || 1));
      var dw = (im.naturalWidth || im.width || 1) * sc, dh = (im.naturalHeight || im.height || 1) * sc;
      ctx.drawImage(im, S * 0.5 - dw * 0.5, S * 0.52 - dh * 0.5, dw, dh);
      ctx.restore();
    } else {
      drawFigurineCutout(ctx, art);
    }

    ctx.restore();
    return cv;
  }

  function drawFigurineCutout(ctx, kind) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (kind === 'xmas-trio') {
      // Exact polymer-clay trio from the spec: Santa holding little tree (left), Reindeer in teal beanie & blue scarf (center), Snowman with "Xmas" sign (right)!
      // 1) Center Reindeer
      ctx.fillStyle = '#8b4e2f';
      ctx.beginPath(); ctx.ellipse(258, 355, 48, 62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(258, 256, 46, 0, Math.PI * 2); ctx.fill();
      // Antlers
      ctx.strokeStyle = '#5c331c'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(232, 214); ctx.lineTo(216, 182); ctx.moveTo(224, 198); ctx.lineTo(208, 196); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(284, 214); ctx.lineTo(300, 182); ctx.moveTo(292, 198); ctx.lineTo(308, 196); ctx.stroke();
      // Teal knit beanie + pompom
      ctx.fillStyle = '#3a8b8e';
      ctx.beginPath(); ctx.arc(258, 232, 42, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#cde6e8'; ctx.beginPath(); ctx.arc(258, 184, 13, 0, Math.PI * 2); ctx.fill();
      // Pale blue scarf
      ctx.fillStyle = '#89b9dc';
      roundRect(ctx, 214, 290, 88, 24, 11); ctx.fill();
      roundRect(ctx, 266, 304, 22, 46, 9); ctx.fill();
      // Eyes & red nose
      ctx.fillStyle = '#1e1815';
      ctx.beginPath(); ctx.arc(242, 256, 4.5, 0, Math.PI * 2); ctx.arc(274, 256, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d94838'; ctx.beginPath(); ctx.arc(258, 268, 9, 0, Math.PI * 2); ctx.fill();

      // 2) Left Santa holding little green tree
      ctx.fillStyle = '#d1362b';
      ctx.beginPath(); ctx.ellipse(142, 368, 50, 56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7d5b8';
      ctx.beginPath(); ctx.arc(142, 278, 40, 0, Math.PI * 2); ctx.fill();
      // White clay beard
      ctx.fillStyle = '#faf8f5';
      ctx.beginPath(); ctx.ellipse(142, 308, 42, 30, 0, 0, Math.PI * 2); ctx.fill();
      // Santa hat
      ctx.fillStyle = '#d1362b';
      ctx.beginPath(); ctx.moveTo(100, 262); ctx.quadraticCurveTo(142, 200, 184, 262); ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 98, 254, 88, 16, 8); ctx.fill();
      ctx.beginPath(); ctx.arc(110, 226, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1815';
      ctx.beginPath(); ctx.arc(129, 274, 4, 0, Math.PI * 2); ctx.arc(155, 274, 4, 0, Math.PI * 2); ctx.fill();
      // Little green pine tree in Santa's hand
      ctx.fillStyle = '#2d7244';
      ctx.beginPath(); ctx.moveTo(118, 316); ctx.lineTo(94, 368); ctx.lineTo(142, 368); ctx.closePath(); ctx.fill();

      // 3) Right Snowman with red hat & "Xmas" sign
      ctx.fillStyle = '#f8f8fa';
      ctx.beginPath(); ctx.arc(370, 376, 48, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(370, 294, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d1362b';
      ctx.beginPath(); ctx.arc(370, 274, 36, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(370, 234, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1815';
      ctx.beginPath(); ctx.arc(357, 290, 4, 0, Math.PI * 2); ctx.arc(383, 290, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e87328'; ctx.beginPath(); ctx.arc(370, 300, 6, 0, Math.PI * 2); ctx.fill();
      // Red "Xmas" sign
      ctx.fillStyle = '#c92e25';
      roundRect(ctx, 334, 336, 74, 34, 8); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.font = '700 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Xmas', 371, 359);
    } else if (kind === 'fox') {
      // Sitting red fox
      ctx.fillStyle = '#d45a2a';
      ctx.beginPath(); ctx.ellipse(256, 356, 56, 78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(256, 238, 52, 0, Math.PI * 2); ctx.fill();
      // Ears
      ctx.beginPath(); ctx.moveTo(208, 206); ctx.lineTo(220, 152); ctx.lineTo(246, 194); ctx.fill();
      ctx.beginPath(); ctx.moveTo(304, 206); ctx.lineTo(292, 152); ctx.lineTo(266, 194); ctx.fill();
      // White chest & cheeks & tail tip
      ctx.fillStyle = '#faf5ee';
      ctx.beginPath(); ctx.ellipse(256, 336, 30, 46, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(320, 392, 46, 24, -0.3, 0, Math.PI * 2); ctx.fillStyle = '#d45a2a'; ctx.fill();
      ctx.fillStyle = '#faf5ee'; ctx.beginPath(); ctx.arc(356, 382, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1a18';
      ctx.beginPath(); ctx.arc(238, 236, 5, 0, Math.PI * 2); ctx.arc(274, 236, 5, 0, Math.PI * 2); ctx.arc(256, 254, 6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'lighthouse') {
      // Red-and-white striped lighthouse with grey sea backdrop circle
      ctx.fillStyle = 'rgba(155, 168, 178, 0.55)';
      ctx.beginPath(); ctx.arc(256, 286, 148, 0, Math.PI * 2); ctx.fill();
      for (var st = 0; st < 5; st++) {
        ctx.fillStyle = st % 2 === 0 ? '#cc342b' : '#f7f5f0';
        ctx.beginPath();
        var y0 = 180 + st * 46, w0 = 28 + st * 6, w1 = 34 + st * 6;
        ctx.moveTo(256 - w0, y0); ctx.lineTo(256 + w0, y0);
        ctx.lineTo(256 + w1, y0 + 46); ctx.lineTo(256 - w1, y0 + 46);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#262b33';
      ctx.fillRect(226, 152, 60, 28);
      ctx.fillStyle = '#ffe57f';
      ctx.fillRect(236, 158, 40, 18);
      ctx.fillStyle = '#cc342b';
      ctx.beginPath(); ctx.moveTo(220, 152); ctx.lineTo(256, 122); ctx.lineTo(292, 152); ctx.fill();
    } else if (kind === 'cactus') {
      // Barrel cactus in terracotta pot
      ctx.fillStyle = '#c4623e';
      ctx.beginPath(); ctx.moveTo(196, 326); ctx.lineTo(316, 326); ctx.lineTo(298, 424); ctx.lineTo(214, 424); ctx.closePath(); ctx.fill();
      ctx.fillRect(188, 312, 136, 22);
      ctx.fillStyle = '#3d7c47';
      ctx.beginPath(); ctx.ellipse(256, 246, 64, 78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2b5c33'; ctx.lineWidth = 4;
      [-32, 0, 32].forEach(function (dx) {
        ctx.beginPath(); ctx.moveTo(256 + dx, 172); ctx.quadraticCurveTo(256 + dx * 1.4, 246, 256 + dx, 312); ctx.stroke();
      });
      ctx.fillStyle = '#f2849e'; ctx.beginPath(); ctx.arc(256, 166, 16, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'kitten') {
      ctx.fillStyle = '#8b8e94';
      ctx.beginPath(); ctx.ellipse(256, 358, 52, 70, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(256, 248, 48, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(212, 220); ctx.lineTo(218, 172); ctx.lineTo(248, 206); ctx.fill();
      ctx.beginPath(); ctx.moveTo(300, 220); ctx.lineTo(294, 172); ctx.lineTo(264, 206); ctx.fill();
      ctx.fillStyle = '#23262b';
      ctx.beginPath(); ctx.arc(238, 248, 5, 0, Math.PI * 2); ctx.arc(274, 248, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e898a2'; ctx.beginPath(); ctx.arc(256, 260, 5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'teapot') {
      // Green cast-iron teapot with bamboo handle
      ctx.strokeStyle = '#9e7844'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(256, 286, 82, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.fillStyle = '#3c5e42';
      ctx.beginPath(); ctx.ellipse(256, 336, 94, 68, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(334, 326); ctx.lineTo(384, 286); ctx.lineTo(392, 304); ctx.lineTo(344, 352); ctx.fill();
      ctx.fillStyle = '#2b4530';
      ctx.beginPath(); ctx.ellipse(256, 270, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(256, 254, 12, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'mushrooms') {
      // Red-capped toadstool mushrooms
      [[222, 310, 74, 110], [308, 348, 52, 76]].forEach(function (m) {
        ctx.fillStyle = '#f2eadc';
        roundRect(ctx, m[0] - m[2] * 0.24, m[1], m[2] * 0.48, m[3], 12); ctx.fill();
        ctx.fillStyle = '#d43b2c';
        ctx.beginPath(); ctx.arc(m[0], m[1] + 8, m[2], Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#faf6ee';
        [[-0.45, -0.35], [0, -0.55], [0.42, -0.3], [-0.18, -0.2], [0.25, -0.15]].forEach(function (pt) {
          ctx.beginPath(); ctx.arc(m[0] + pt[0] * m[2], m[1] + pt[1] * m[2], 7, 0, Math.PI * 2); ctx.fill();
        });
      });
    } else if (kind === 'cabin') {
      ctx.fillStyle = '#203329';
      ctx.beginPath(); ctx.arc(256, 288, 148, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e4528';
      ctx.fillRect(176, 286, 160, 110);
      ctx.fillStyle = '#4a2c17';
      ctx.beginPath(); ctx.moveTo(156, 290); ctx.lineTo(256, 206); ctx.lineTo(356, 290); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffcf5c';
      ctx.fillRect(204, 318, 36, 36); ctx.fillRect(272, 318, 36, 36);
    } else if (kind === 'bunny') {
      ctx.fillStyle = '#efb8c8';
      ctx.beginPath(); ctx.ellipse(234, 192, 18, 56, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(278, 192, 18, 56, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(256, 362, 56, 66, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(256, 272, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c2226';
      ctx.beginPath(); ctx.arc(238, 270, 5, 0, Math.PI * 2); ctx.arc(274, 270, 5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'bonsai') {
      ctx.fillStyle = '#6b5f58';
      ctx.beginPath(); ctx.ellipse(256, 396, 76, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6e4a2e'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.moveTo(246, 386); ctx.quadraticCurveTo(216, 312, 268, 246); ctx.stroke();
      ctx.fillStyle = '#386b42';
      [[216, 256, 54, 28], [286, 224, 62, 30], [248, 186, 50, 26]].forEach(function (c) {
        ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], c[3], 0, 0, Math.PI * 2); ctx.fill();
      });
    } else if (kind === 'soldier') {
      ctx.fillStyle = '#22242a';
      roundRect(ctx, 218, 152, 76, 68, 10); ctx.fill();
      ctx.fillStyle = '#f5cfa8';
      ctx.beginPath(); ctx.arc(256, 248, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c92e28';
      roundRect(ctx, 212, 282, 88, 106, 12); ctx.fill();
      ctx.fillStyle = '#e6be53';
      ctx.fillRect(212, 332, 88, 12);
    } else if (kind === 'shell') {
      ctx.fillStyle = '#efa8b8';
      ctx.beginPath(); ctx.ellipse(256, 312, 78, 96, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9768e';
      ctx.beginPath(); ctx.ellipse(268, 326, 42, 64, 0.25, 0, Math.PI * 2); ctx.fill();
    } else {
      // Gingerbread house
      ctx.fillStyle = '#a86434';
      ctx.fillRect(168, 268, 176, 138);
      ctx.beginPath(); ctx.moveTo(148, 274); ctx.lineTo(256, 172); ctx.lineTo(364, 274); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(152, 272); ctx.lineTo(256, 176); ctx.lineTo(360, 272); ctx.stroke();
      ctx.fillStyle = '#683819';
      roundRect(ctx, 234, 328, 44, 78, 22); ctx.fill();
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // =========================================================================
  // Reusable 3D Snow Globe Rig Builder (Sphere + Mound + Subject + Snow + Ring + Base)
  // =========================================================================
  function createFresnelGlassMaterial(THREE) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {},
      vertexShader: [
        'varying vec3 vNormal;',
        'varying vec3 vViewPos;',
        'void main() {',
        '  vNormal = normalize(normalMatrix * normal);',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vViewPos = -mvPos.xyz;',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec3 vNormal;',
        'varying vec3 vViewPos;',
        'void main() {',
        '  vec3 N = normalize(vNormal);',
        '  vec3 V = normalize(vViewPos);',
        '  float ndv = clamp(dot(N, V), 0.0, 1.0);',
        '  // Soft white Fresnel rim brighter at grazing angles, crystal clear in center',
        '  float fresnel = pow(1.0 - ndv, 2.9);',
        '  // Curved top-left studio softbox specular streak',
        '  vec3 L1 = normalize(vec3(-0.56, 0.68, 0.47));',
        '  vec3 H1 = normalize(L1 + V);',
        '  float spec1 = smoothstep(0.942, 0.994, max(0.0, dot(N, H1)));',
        '  float softGlow1 = pow(max(0.0, dot(N, H1)), 28.0) * 0.16;',
        '  // Soft bottom-right secondary bounce highlight',
        '  vec3 L2 = normalize(vec3(0.55, -0.58, 0.60));',
        '  vec3 H2 = normalize(L2 + V);',
        '  float spec2 = pow(max(0.0, dot(N, H2)), 18.0) * 0.16;',
        '  float alpha = clamp(0.022 + fresnel * 0.42 + spec1 * 0.58 + softGlow1 + spec2, 0.0, 0.84);',
        '  vec3 col = mix(vec3(0.95, 0.97, 0.99), vec3(1.0), clamp(spec1 + fresnel * 0.5, 0.0, 1.0));',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  function makeBaseDrumGeometry(THREE) {
    // Smooth sculpted rounded capsule-drum profile wider than the ring, with recessed well on top!
    var pts = [
      new THREE.Vector2(0.00, -0.34),
      new THREE.Vector2(1.16, -0.34),
      new THREE.Vector2(1.28, -0.30),
      new THREE.Vector2(1.34, -0.18),
      new THREE.Vector2(1.34, -0.04),
      new THREE.Vector2(1.25, 0.08),
      new THREE.Vector2(1.06, 0.15),
      new THREE.Vector2(1.02, 0.25),
      new THREE.Vector2(0.92, 0.27),
      new THREE.Vector2(0.88, 0.14),
      new THREE.Vector2(0.00, 0.14)
    ];
    return new THREE.LatheGeometry(pts, 48);
  }

  function makeSnowCapGeometry(THREE, radius) {
    // Spherical cap filling bottom of sphere (phi from 1.98 rad to PI) with bumpy snow-drift top!
    var geo = new THREE.SphereGeometry(radius * 0.968, 40, 24, 0, Math.PI * 2, 2.02, Math.PI - 2.02);
    // Close top of snow mound with slightly domed bumpy disc at y = radius * 0.968 * cos(2.02) ~ -0.42 * R
    var topY = radius * 0.968 * Math.cos(2.02);
    var topR = radius * 0.968 * Math.sin(2.02);
    var topCap = new THREE.CircleGeometry(topR, 40);
    topCap.rotateX(-Math.PI * 0.5);
    var pos = topCap.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vz = pos.getZ(i);
      var dist = Math.hypot(vx, vz) / (topR || 1);
      var dome = (1 - dist * dist) * 0.16 + Math.sin(vx * 3.8) * Math.cos(vz * 3.4) * 0.035 * (1 - dist * 0.5);
      pos.setY(i, topY + dome);
    }
    topCap.computeVertexNormals();
    return { bowl: geo, surface: topCap, topY: topY };
  }

  function makeSoftShadowTexture(THREE) {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var ctx = cv.getContext('2d');
    var rg = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    rg.addColorStop(0, 'rgba(20, 18, 15, 0.38)');
    rg.addColorStop(0.55, 'rgba(20, 18, 15, 0.15)');
    rg.addColorStop(1, 'rgba(20, 18, 15, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  }

  function buildGlobeRig(THREE, item, opts) {
    opts = opts || {};
    var R = 1.32;
    var root = new THREE.Group();

    var ringDef = RINGS[item.ring % RINGS.length] || RINGS[0];
    var baseDef = BASES[item.base % BASES.length] || BASES[0];
    var fillDef = FILLS[item.fill % FILLS.length] || FILLS[0];

    // ---- 1) UPPER GLOBE ASSEMBLY (Glass Sphere + Snow Mound + Subject Card + Platter Rim + Snowflakes) ----
    var globeGroup = new THREE.Group();

    // Snow mound inside bottom of sphere
    var snowGeos = makeSnowCapGeometry(THREE, R);
    var snowMat = new THREE.MeshStandardMaterial({
      color: fillDef.ground,
      roughness: 0.85,
      metalness: 0.02
    });
    var snowBowl = new THREE.Mesh(snowGeos.bowl, snowMat);
    var snowTop = new THREE.Mesh(snowGeos.surface, snowMat);
    globeGroup.add(snowBowl, snowTop);

    // Thin metal platter rim right under the snow mound matching the ring's material!
    var platterMat = new THREE.MeshStandardMaterial({
      color: ringDef.rim,
      metalness: ringDef.metalness,
      roughness: ringDef.roughness
    });
    var platter = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.88, 0.11, 44), platterMat);
    platter.position.y = -1.16;
    var platterLip = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.032, 12, 44), platterMat);
    platterLip.rotation.x = Math.PI * 0.5;
    platterLip.position.y = -1.11;
    globeGroup.add(platter, platterLip);

    // Upright 3D Pure Title Typography (or Demo Figurine) standing inside the crystal dome
    var pureTextMode = isPureTitleGlobeItem(item);
    var subjCv = renderSubjectCanvas(item, {
      woodBackdropAlpha: opts.woodBackdropAlpha || 0,
      offsetY: opts.subjOffsetY || 0,
      loadedImg: opts.loadedImg || null
    });
    var subjTex = setTexSRGB(THREE, new THREE.CanvasTexture(subjCv));
    var subjMat = new THREE.MeshBasicMaterial({
      map: subjTex,
      transparent: true,
      alphaTest: 0.04,
      side: pureTextMode ? THREE.FrontSide : THREE.DoubleSide
    });
    var subjW = opts.woodBackdropAlpha > 0.01 ? (R * 1.92) : (pureTextMode ? (R * 1.68) : (R * 1.38));
    var subjPlane;
    if (pureTextMode && !(opts.woodBackdropAlpha > 0.01)) {
      var textGroup = new THREE.Group();
      textGroup.position.set(0, 0.06, 0.02);
      var planeGeo = new THREE.PlaneGeometry(subjW, subjW);

      // 3D Carved-Letter Extrusion Slices behind front face (gives real physical thickness on ±35° rotation!)
      var extCv = renderSubjectCanvas(item, { extrudeSlice: true });
      var extTex = setTexSRGB(THREE, new THREE.CanvasTexture(extCv));
      var extMat = new THREE.MeshBasicMaterial({
        map: extTex,
        transparent: true,
        alphaTest: 0.08,
        side: THREE.DoubleSide
      });
      var sliceCount = opts.interactiveSnow ? 5 : 3;
      for (var si = 0; si < sliceCount; si++) {
        var zOff = lerp(-0.032, 0.016, si / Math.max(1, sliceCount - 1));
        var sl = new THREE.Mesh(planeGeo, extMat);
        sl.position.z = zOff;
        sl.renderOrder = 2;
        textGroup.add(sl);
      }

      var frontFace = new THREE.Mesh(planeGeo, subjMat);
      frontFace.position.z = 0.026;
      frontFace.renderOrder = 2;
      textGroup.add(frontFace);

      subjPlane = textGroup;
      globeGroup.add(textGroup);
    } else {
      subjPlane = new THREE.Mesh(new THREE.PlaneGeometry(subjW, subjW), subjMat);
      subjPlane.position.set(0, 0.12, 0.02);
      subjPlane.renderOrder = 2;
      globeGroup.add(subjPlane);
    }

    // Faint soft contact shadow under subject on the snow
    var subjShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(pureTextMode ? 1.32 : 1.15, pureTextMode ? 0.44 : 0.55),
      new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(THREE), transparent: true, opacity: pureTextMode ? 0.42 : 0.55, depthWrite: false })
    );
    subjShadow.rotation.x = -Math.PI * 0.5;
    subjShadow.position.set(0, snowGeos.topY + 0.16, 0.05);
    globeGroup.add(subjShadow);

    // Snow / Sparkle Particles strictly clipped inside sphere radius!
    var flakeCount = opts.interactiveSnow ? 520 : 96;
    var flakePositions = new Float32Array(flakeCount * 3);
    var snowMeta = [];
    for (var i = 0; i < flakeCount; i++) {
      // First 150 flakes always gently drift; remaining 370 activate on shake/drag blizzard!
      var rr = Math.pow(Math.random(), 0.45) * (R * 0.88);
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      var fx = rr * Math.sin(ph) * Math.cos(th);
      var fy = Math.max(snowGeos.topY + 0.12, rr * Math.cos(ph));
      var fz = rr * Math.sin(ph) * Math.sin(th);
      // In static Shelf thumbnails, keep front-center zone clear so flakes never speck over letter strokes!
      if (!opts.interactiveSnow && fz > -0.02 && Math.abs(fx) < 0.78 && fy > -0.22 && fy < 0.72) {
        fz = -Math.abs(fz) - 0.14;
      }
      flakePositions[i * 3] = fx;
      flakePositions[i * 3 + 1] = fy;
      flakePositions[i * 3 + 2] = fz;
      snowMeta.push({
        x: fx, y: fy, z: fz,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -0.22 - Math.random() * 0.28,
        vz: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * 6.28,
        ambient: i < 150
      });
    }
    var snowBufGeo = new THREE.BufferGeometry();
    snowBufGeo.setAttribute('position', new THREE.BufferAttribute(flakePositions, 3));
    // Round soft flake sprite texture
    var fcv = document.createElement('canvas'); fcv.width = 32; fcv.height = 32;
    var fctx = fcv.getContext('2d');
    var frg = fctx.createRadialGradient(16, 16, 2, 16, 16, 15);
    frg.addColorStop(0, '#ffffff');
    frg.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = frg; fctx.fillRect(0, 0, 32, 32);

    var snowPtsMat = new THREE.PointsMaterial({
      color: fillDef.flake,
      map: new THREE.CanvasTexture(fcv),
      size: opts.interactiveSnow ? 0.062 : 0.056,
      transparent: true,
      opacity: 0.90,
      depthWrite: false
    });
    var snowPoints = new THREE.Points(snowBufGeo, snowPtsMat);
    snowPoints.renderOrder = 3;
    if (opts.interactiveSnow) snowBufGeo.setDrawRange(0, 150);
    globeGroup.add(snowPoints);

    // Photoreal Outer Glass Sphere (rendered last with renderOrder = 5)
    var glassMat = createFresnelGlassMaterial(THREE);
    var glassSphere = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 36), glassMat);
    glassSphere.renderOrder = 5;
    globeGroup.add(glassSphere);

    // ---- 2) FLOATING ENGRAVED METAL RING ----
    var ringGroup = new THREE.Group();
    var ringTex = makeEngravedRingTexture(THREE, ringDef, item.engrave);
    var ringBandMat = new THREE.MeshStandardMaterial({
      map: ringTex,
      metalness: ringDef.metalness,
      roughness: ringDef.roughness
    });
    // Open cylinder so inside of ring is visible in Exploded View (just like f_011!)
    var ringOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.30, 56, 1, true), ringBandMat);
    ringOuter.rotation.y = Math.PI; // center UV 0.5 faces +Z camera!
    var ringInnerMat = new THREE.MeshStandardMaterial({
      color: ringDef.rim,
      metalness: ringDef.metalness * 0.9,
      roughness: ringDef.roughness + 0.1,
      side: THREE.BackSide
    });
    var ringInner = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.30, 48, 1, true), ringInnerMat);
    var ringTopLip = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.026, 12, 52), platterMat);
    ringTopLip.rotation.x = Math.PI * 0.5;
    ringTopLip.position.y = 0.15;
    var ringBotLip = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.026, 12, 52), platterMat);
    ringBotLip.rotation.x = Math.PI * 0.5;
    ringBotLip.position.y = -0.15;
    ringGroup.add(ringOuter, ringInner, ringTopLip, ringBotLip);

    // ---- 3) SCULPTED BASE WITH RECESSED GREEN FELT TOP (#255544) ----
    var baseGroup = new THREE.Group();
    var baseTex = getBaseMaterialTexture(THREE, baseDef);
    var baseMat = new THREE.MeshStandardMaterial({
      map: baseTex,
      roughness: baseDef.roughness,
      metalness: 0.04
    });
    var baseDrum = new THREE.Mesh(makeBaseDrumGeometry(THREE), baseMat);
    // Recessed dark-green felt pad on top (#255544 per video spec!)
    var feltMat = new THREE.MeshStandardMaterial({ color: '#255544', roughness: 0.92, metalness: 0.0 });
    var feltDisc = new THREE.Mesh(new THREE.CircleGeometry(0.89, 40), feltMat);
    feltDisc.rotation.x = -Math.PI * 0.5;
    feltDisc.position.y = 0.145;
    // Soft floor contact shadow
    var floorShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.25, 3.25),
      new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(THREE), transparent: true, opacity: 0.78, depthWrite: false })
    );
    floorShadow.rotation.x = -Math.PI * 0.5;
    floorShadow.position.y = -0.338;
    baseGroup.add(baseDrum, feltDisc, floorShadow);

    // Vertical dotted axis line shown during Exploded View!
    var axisGroup = new THREE.Group();
    var dotMat = new THREE.MeshBasicMaterial({ color: '#9c968d', transparent: true, opacity: 0.65 });
    for (var d = 0; d < 14; d++) {
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), dotMat);
      dot.position.y = -1.65 + d * 0.14;
      axisGroup.add(dot);
    }

    root.add(axisGroup, baseGroup, ringGroup, globeGroup);

    // Load async photo ONLY for custom camera-captured globes (board cards use pure 3D title typography!)
    if (!pureTextMode && item.art === 'camera-photo' && item.thumb) {
      var camImg = new Image();
      if (!/^data:|^blob:/i.test(item.thumb)) camImg.crossOrigin = 'anonymous';
      camImg.onload = function () {
        var cv2 = renderSubjectCanvas(item, { loadedImg: camImg });
        subjMat.map = setTexSRGB(THREE, new THREE.CanvasTexture(cv2));
        subjMat.needsUpdate = true;
      };
      camImg.src = item.thumb;
    }

    var rigObj = {
      root: root,
      globeGroup: globeGroup,
      ringGroup: ringGroup,
      baseGroup: baseGroup,
      axisGroup: axisGroup,
      platterMat: platterMat,
      ringBandMat: ringBandMat,
      ringInnerMat: ringInnerMat,
      baseMat: baseMat,
      snowMat: snowMat,
      snowPtsMat: snowPtsMat,
      subjMat: subjMat,
      subjPlane: subjPlane,
      snowPoints: snowPoints,
      snowMeta: snowMeta,
      dotMat: dotMat,
      radius: R,
      snowTopY: snowGeos.topY,
      setExplode: function (t) {
        // t = 0: Assembled Snow Globe centered cleanly at middle-lower screen
        // t = 1: Exploded View matching f_011 (Globe at top third, Ring at 58%, Base at 78%)!
        globeGroup.position.y = lerp(0.56, 1.32, t);
        ringGroup.position.y = lerp(-0.62, -0.58, t);
        baseGroup.position.y = lerp(-0.82, -1.68, t);
        var sc = lerp(0.90, 0.94, t);
        root.scale.set(sc, sc, sc);
        root.position.y = lerp(-0.18, 0.14, t);
        axisGroup.visible = t > 0.04;
        dotMat.opacity = 0.65 * clamp(t, 0, 1);
      }
    };
    rigObj.setExplode(opts.exploded ? 1 : 0);
    return rigObj;
  }

  // Shared high-DPI offscreen thumbnail baker so all Shelf globes render pure-title 3D globes with 0 extra WebGL contexts!
  var thumbBaker = null;
  function renderShelfThumbnail(THREE, item) {
    var key = ['v2-pure', item.id, item.ring, item.base, item.fill, item.engrave, item.title, item.coverColor || ''].join('|');
    if (thumbCache.has(key)) return thumbCache.get(key);

    if (!thumbBaker) {
      var r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(390, 435, false);
      if ('outputColorSpace' in r && THREE.SRGBColorSpace) r.outputColorSpace = THREE.SRGBColorSpace;
      else if ('outputEncoding' in r && THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
      var sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight('#ffffff', '#c8c2ba', 0.96));
      var dl = new THREE.DirectionalLight('#fffaf0', 0.95);
      dl.position.set(-3, 5, 5);
      sc.add(dl);
      var cam = new THREE.PerspectiveCamera(30, 390 / 435, 0.5, 25);
      cam.position.set(0, 0.04, 5.82);
      cam.lookAt(0, -0.09, 0);
      thumbBaker = { r: r, sc: sc, cam: cam };
    }

    var rig = buildGlobeRig(THREE, item, { exploded: false, interactiveSnow: false });
    rig.setExplode(0);
    thumbBaker.sc.add(rig.root);
    thumbBaker.r.render(thumbBaker.sc, thumbBaker.cam);
    var dataUrl = thumbBaker.r.domElement.toDataURL('image/png');
    thumbBaker.sc.remove(rig.root);
    thumbCache.set(key, dataUrl);
    return dataUrl;
  }

  // =========================================================================
  // Screen Renderers: Shelf | Camera ("New globe") | Exploded Editor | Assembled
  // =========================================================================
  function buildModeSwitchPill() {
    var wrap = document.createElement('div');
    wrap.className = 'mhc-mode-seg mgl-top-seg';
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
      b.className = 'mhc-seg-btn' + (m[0] === 'globes' ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === 'globes'));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'globes') return;
        var dm = G.useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: dm });
        else if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dm });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: dm });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: dm });
        else if (m[0] === 'popbook' && window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: dm });
        else if (m[0] === 'eurorack' && window.MinestEurorackCards) window.MinestEurorackCards.open({ demo: dm });
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  var stageGestureCleanup = null;

  function stopLiveStage() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (stageGestureCleanup) {
      stageGestureCleanup();
      stageGestureCleanup = null;
    }
    if (liveStream) {
      liveStream.getTracks().forEach(function (t) { t.stop(); });
      liveStream = null;
    }
    if (G.renderer) {
      try { G.renderer.dispose(); } catch (e) {}
      G.renderer = null;
    }
    G.scene = G.camera = G.rig = G.neighborRig = null;
    stageCanvas = null;
  }

  function renderShelfScreen() {
    stopLiveStage();
    G.screen = 'shelf';
    G.items = collectGlobeItems();
    if (!rootInner) return;
    rootInner.innerHTML = '';
    rootInner.className = 'mgl-screen mgl-shelf-screen';

    // Top bar matching Original phone in f_001: left capsule (gear + badge), center mode switcher, right '+' & close
    var header = document.createElement('header');
    header.className = 'mgl-shelf-head';

    var topRow = document.createElement('div');
    topRow.className = 'mgl-shelf-toprow';

    var leftPill = document.createElement('div');
    leftPill.className = 'mgl-top-capsule';
    var gearBtn = document.createElement('button');
    gearBtn.type = 'button';
    gearBtn.title = 'Switch between Minest Board Cards & Original Fixture Globes';
    gearBtn.setAttribute('aria-label', 'Switch Shelf source');
    gearBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
    gearBtn.onclick = function () {
      if (window.MinestBoardBridge) {
        window.MinestBoardBridge.openPicker(gearBtn, {
          useDemo: G.useDemo,
          scopeListId: G.scopeListId,
          onChange: function (st) {
            G.useDemo = st.useDemo;
            G.scopeListId = st.scopeListId;
            renderShelfScreen();
          }
        });
        return;
      }
      G.useDemo = !G.useDemo;
      haptic('light');
      renderShelfScreen();
    };

    var sealBtn = document.createElement('button');
    sealBtn.type = 'button';
    sealBtn.title = 'Exit Globes';
    sealBtn.setAttribute('aria-label', 'Close Globes');
    sealBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 2.8l2.4 1.6 2.9-.3 1.2 2.6 2.5 1.5-.6 2.8 1.4 2.5-2 2.1.2 2.9-2.8.8-1.5 2.5-2.7-1-2.7 1-1.5-2.5-2.8-.8.2-2.9-2-2.1 1.4-2.5-.6-2.8 2.5-1.5 1.2-2.6 2.9.3z"/></svg>';
    sealBtn.onclick = function () { close(); };
    leftPill.appendChild(gearBtn);
    leftPill.appendChild(sealBtn);

    var rightActions = document.createElement('div');
    rightActions.style.cssText = 'display:flex;align-items:center;gap:8px';

    var plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'mgl-circle-btn';
    plusBtn.setAttribute('aria-label', 'New globe');
    plusBtn.title = 'Create New Snow Globe';
    plusBtn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>';
    plusBtn.onclick = function () {
      haptic('light');
      renderCameraScreen();
    };

    var xBtn = document.createElement('button');
    xBtn.type = 'button';
    xBtn.className = 'mgl-circle-btn';
    xBtn.setAttribute('aria-label', 'Close');
    xBtn.title = 'Exit Globes (Esc)';
    xBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    xBtn.onclick = function () { close(); };

    rightActions.appendChild(plusBtn);
    rightActions.appendChild(xBtn);

    topRow.appendChild(leftPill);
    topRow.appendChild(buildModeSwitchPill());
    topRow.appendChild(rightActions);

    var titleRow = document.createElement('div');
    titleRow.className = 'mgl-shelf-titlerow';
    var h1 = document.createElement('h1');
    h1.textContent = G.tab === 'shelf' ? 'Shelf' : 'Gifts';
    var badge = document.createElement('span');
    badge.className = 'mgl-source-tag';
    if (G.useDemo) {
      badge.textContent = 'Demo · ' + G.items.length;
    } else if (window.MinestBoardBridge) {
      var bInfo = window.MinestBoardBridge.collectCards(G.scopeListId);
      badge.textContent = bInfo.cards.length ? bInfo.label : ('Board · ' + G.items.length);
    } else {
      badge.textContent = 'Board · ' + G.items.length;
    }
    badge.onclick = function () {
      if (window.MinestBoardBridge) {
        window.MinestBoardBridge.openPicker(badge, {
          useDemo: G.useDemo,
          scopeListId: G.scopeListId,
          onChange: function (st) {
            G.useDemo = st.useDemo;
            G.scopeListId = st.scopeListId;
            renderShelfScreen();
          }
        });
      } else {
        G.useDemo = !G.useDemo;
        renderShelfScreen();
      }
    };
    titleRow.appendChild(h1);
    titleRow.appendChild(badge);

    header.appendChild(topRow);
    header.appendChild(titleRow);
    rootInner.appendChild(header);

    // Scrollable Shelf Rows (3 globes per floating white shelf board!)
    var scroll = document.createElement('div');
    scroll.className = 'mgl-shelf-scroll';

    if (G.tab === 'gifts') {
      var giftsList = document.createElement('div');
      giftsList.className = 'mgl-gifts-list';
      G.items.forEach(function (it) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'mgl-gift-row';
        card.innerHTML =
          '<img class="mgl-gift-thumb" data-globe-id="' + esc(it.id) + '" alt=""/>' +
          '<div class="mgl-gift-meta"><strong>' + esc(it.title || it.engrave) + '</strong><span>' +
          esc(RINGS[it.ring % RINGS.length].label + ' · ' + BASES[it.base % BASES.length].label) + '</span></div>' +
          '<span class="mgl-gift-open">Open ›</span>';
        card.onclick = function () { openGlobeDetail(it, false); };
        giftsList.appendChild(card);
      });
      scroll.appendChild(giftsList);
    } else {
      for (var r = 0; r < G.items.length; r += 3) {
        var rowItems = G.items.slice(r, r + 3);
        var rowWrap = document.createElement('div');
        rowWrap.className = 'mgl-shelf-unit';

        var trio = document.createElement('div');
        trio.className = 'mgl-shelf-trio';
        rowItems.forEach(function (it) {
          var slot = document.createElement('button');
          slot.type = 'button';
          slot.className = 'mgl-globe-slot';
          slot.setAttribute('aria-label', it.title || it.engrave);
          slot.innerHTML =
            '<div class="mgl-globe-thumb-wrap">' +
              '<img class="mgl-globe-thumb" data-globe-id="' + esc(it.id) + '" alt="' + esc(it.title || it.engrave) + '"/>' +
              '<span class="mgl-mini-snow"></span>' +
            '</div>';
          slot.onclick = function () {
            haptic('light');
            openGlobeDetail(it, false);
          };
          trio.appendChild(slot);
        });

        var boardPlank = document.createElement('div');
        boardPlank.className = 'mgl-shelf-plank';

        rowWrap.appendChild(trio);
        rowWrap.appendChild(boardPlank);
        scroll.appendChild(rowWrap);
      }
    }
    rootInner.appendChild(scroll);

    // Bottom Liquid Glass Capsule Tab Bar: Shelf | Gifts
    var tabBar = document.createElement('nav');
    tabBar.className = 'mgl-tab-pill';
    tabBar.setAttribute('aria-label', 'Globes navigation');
    [
      ['shelf', 'Shelf', '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><rect x="4" y="4" width="3.5" height="13" rx="1"/><rect x="9" y="5.5" width="3.5" height="11.5" rx="1"/><rect x="14.5" y="4.5" width="3.5" height="12.5" rx="1" transform="rotate(-8 16 11)"/><rect x="3" y="18.5" width="18" height="2.2" rx="1"/></svg>'],
      ['gifts', 'Gifts', '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><rect x="3.5" y="9" width="17" height="4" rx="1.2"/><path d="M5 14h6v6.5H6.5A1.5 1.5 0 0 1 5 19v-5zm8 0h6v5a1.5 1.5 0 0 1-1.5 1.5H13V14z"/><path d="M12 9c-2.2 0-4-1.3-4-2.8S9.4 4 10.8 4c1 0 1.8.8 2.2 2 .4-1.2 1.2-2 2.2-2 1.4 0 2.8.7 2.8 2.2S14.2 9 12 9z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>']
    ].forEach(function (tb) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mgl-tab-item' + (G.tab === tb[0] ? ' active' : '');
      btn.innerHTML = tb[2] + '<span>' + tb[1] + '</span>';
      btn.onclick = function () {
        if (G.tab === tb[0]) return;
        G.tab = tb[0];
        haptic('selection');
        renderShelfScreen();
      };
      tabBar.appendChild(btn);
    });
    rootInner.appendChild(tabBar);

    // Bake 3D Three.js thumbnails progressively on next animation frames
    ensureThree(function (THREE) {
      if (!rootInner || G.screen !== 'shelf') return;
      var imgs = Array.from(rootInner.querySelectorAll('img[data-globe-id]'));
      var idx = 0;
      function bakeNext() {
        if (!rootInner || G.screen !== 'shelf' || idx >= imgs.length) return;
        var batchEnd = Math.min(imgs.length, idx + 3);
        for (; idx < batchEnd; idx++) {
          var imEl = imgs[idx];
          var gid = imEl.getAttribute('data-globe-id');
          var item = G.items.find(function (x) { return x.id === gid; });
          if (item) {
            imEl.src = renderShelfThumbnail(THREE, item);
          }
        }
        if (idx < imgs.length) requestAnimationFrame(bakeNext);
      }
      bakeNext();
    });
  }

  // ---- Screen 2: "New globe" Camera & Subject-Lift Dissolve ----
  function renderCameraScreen() {
    stopLiveStage();
    G.screen = 'camera';
    G.camFreeze = false;
    G.camLifting = false;
    G.camLiftT = 0;
    G.sceneMode = false; // 'Subject' selected by default per spec!
    G.camSampleArt = 'xmas-trio';
    G.camOpenTs = performance.now();

    rootInner.innerHTML = '';
    rootInner.className = 'mgl-screen mgl-camera-screen';

    var topBar = document.createElement('header');
    topBar.className = 'mgl-editor-top';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mgl-circle-btn mgl-frosted-btn';
    closeBtn.setAttribute('aria-label', 'Cancel new globe');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.onclick = function () {
      if (G.camFreeze) {
        G.camFreeze = false;
        G.camLifting = false;
        renderCameraScreen();
      } else {
        renderShelfScreen();
      }
    };

    var title = document.createElement('span');
    title.className = 'mgl-nav-title';
    title.textContent = 'New globe';

    var camTools = document.createElement('div');
    camTools.className = 'mgl-top-capsule mgl-frosted-btn';
    camTools.innerHTML =
      '<button type="button" aria-label="Toggle flash" title="Flash"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/><path d="M3 3l18 18"/></svg></button>' +
      '<button type="button" aria-label="Switch subject sample" title="Cycle sample subject"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 7h-3l-2-2H9L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2"/></svg></button>';
    var sampleCycle = ['xmas-trio', 'fox', 'lighthouse', 'gingerbread', 'bunny'];
    camTools.children[1].onclick = function () {
      var ni = (sampleCycle.indexOf(G.camSampleArt) + 1) % sampleCycle.length;
      G.camSampleArt = sampleCycle[ni];
      G.camOpenTs = performance.now() - 1200;
      haptic('selection');
    };

    topBar.appendChild(closeBtn);
    topBar.appendChild(title);
    topBar.appendChild(camTools);
    rootInner.appendChild(topBar);

    // Four white focus-corner brackets overlaid on sphere center!
    var brackets = document.createElement('div');
    brackets.className = 'mgl-focus-brackets';
    brackets.innerHTML = '<i></i><i></i><i></i><i></i>';
    rootInner.appendChild(brackets);

    // Bottom controls: Scene | Subject pill + Gallery button + 64pt Shutter button + Spinner
    var bottomWrap = document.createElement('div');
    bottomWrap.className = 'mgl-cam-bottom';

    var seg = document.createElement('div');
    seg.className = 'mgl-scene-seg';
    var btnScene = document.createElement('button');
    btnScene.type = 'button';
    btnScene.textContent = 'Scene';
    var btnSubj = document.createElement('button');
    btnSubj.type = 'button';
    btnSubj.className = 'active';
    btnSubj.textContent = 'Subject';
    btnScene.onclick = function () { G.sceneMode = true; btnScene.className = 'active'; btnSubj.className = ''; };
    btnSubj.onclick = function () { G.sceneMode = false; btnSubj.className = 'active'; btnScene.className = ''; };
    seg.appendChild(btnScene);
    seg.appendChild(btnSubj);

    var shutterRow = document.createElement('div');
    shutterRow.className = 'mgl-shutter-row';

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.hidden = true;

    var galBtn = document.createElement('button');
    galBtn.type = 'button';
    galBtn.className = 'mgl-gallery-btn';
    galBtn.setAttribute('aria-label', 'Choose photo from gallery');
    galBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2.6"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 15-4.5-4.5L7 19"/></svg>';
    galBtn.onclick = function () { fileInput.click(); };

    var shutterBtn = document.createElement('button');
    shutterBtn.type = 'button';
    shutterBtn.className = 'mgl-shutter-btn';
    shutterBtn.setAttribute('aria-label', 'Capture snow globe');

    var spinner = document.createElement('div');
    spinner.className = 'mgl-cam-spinner';
    spinner.hidden = true;

    function triggerCapture(uploadedImg) {
      G.camFreeze = true;
      haptic('medium');
      brackets.style.opacity = '0';
      seg.style.opacity = '0';
      galBtn.style.opacity = '0';
      shutterBtn.hidden = true;
      camTools.style.opacity = '0';
      spinner.hidden = false;

      // Freeze -> ~0.85s spinner -> 0.7s subject lift dissolve -> Exploded Editor!
      setTimeout(function () {
        if (G.screen !== 'camera') return;
        spinner.hidden = true;
        G.camLifting = true;
        var liftStart = performance.now();
        function animLift(now) {
          if (G.screen !== 'camera') return;
          var t = clamp((now - liftStart) / 680, 0, 1);
          G.camLiftT = t;
          if (t < 1) {
            requestAnimationFrame(animLift);
          } else {
            var draft = {
              id: 'custom-' + Date.now(),
              engrave: formatTodayEngrave(),
              ring: 0,
              base: 0,
              fill: 0,
              art: uploadedImg ? 'camera-photo' : G.camSampleArt,
              thumb: uploadedImg ? uploadedImg.src : '',
              title: formatHeaderDate(),
              isNew: true
            };
            openGlobeDetail(draft, true);
          }
        }
        requestAnimationFrame(animLift);
      }, 820);
    }

    shutterBtn.onclick = function () { triggerCapture(null); };
    fileInput.onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var url = URL.createObjectURL(f);
      var im = new Image();
      im.onload = function () {
        if (G.rig && window.THREE) {
          var cv = renderSubjectCanvas({ art: 'camera-photo', title: formatHeaderDate() }, { loadedImg: im });
          G.rig.subjMat.map = setTexSRGB(window.THREE, new window.THREE.CanvasTexture(cv));
          G.rig.subjMat.needsUpdate = true;
        }
        triggerCapture(im);
      };
      im.src = url;
    };

    shutterRow.appendChild(galBtn);
    shutterRow.appendChild(shutterBtn);
    shutterRow.appendChild(spinner);
    shutterRow.appendChild(document.createElement('span'));
    bottomWrap.appendChild(seg);
    bottomWrap.appendChild(shutterRow);
    bottomWrap.appendChild(fileInput);
    rootInner.appendChild(bottomWrap);

    ensureThree(function (THREE) {
      if (!rootInner || G.screen !== 'camera') return;
      mountThreeStage(THREE, {
        id: 'new',
        engrave: formatTodayEngrave(),
        ring: 0,
        base: 0,
        fill: 0,
        art: G.camSampleArt
      }, { cameraMode: true });
    });
  }

  // ---- Screen 3 & 4: Exploded Customizer & Assembled Interactive Blizzard ----
  function openGlobeDetail(item, startExploded) {
    stopLiveStage();
    G.activeItem = item;
    G.editDraft = Object.assign({}, item);
    G.screen = startExploded ? 'exploded' : 'assembled';
    G.explodeT = startExploded ? 1 : 0;
    G.targetExplodeT = startExploded ? 1 : 0;
    G.rotX = G.rotY = G.velRotX = G.velRotY = 0;
    G.blizzardEnergy = startExploded ? 0 : 0.25;

    rootInner.innerHTML = '';
    rootInner.className = 'mgl-screen mgl-studio-screen';

    // Top bar: '<' back left, Date/Title center, Check '✓' (exploded) OR Pencil '✎' (assembled) right!
    var topBar = document.createElement('header');
    topBar.className = 'mgl-editor-top';

    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'mgl-circle-btn mgl-frosted-btn';
    backBtn.setAttribute('aria-label', 'Back to Shelf');
    backBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
    backBtn.onclick = function () {
      haptic('light');
      renderShelfScreen();
    };

    var navTitle = document.createElement('span');
    navTitle.className = 'mgl-nav-title';
    navTitle.textContent = G.editDraft.isDemo ? formatHeaderDate() : (G.editDraft.title || formatHeaderDate());

    var actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'mgl-circle-btn mgl-frosted-btn';

    // Bottom hint (Exploded) & Bottom Share / Open Card pills (Assembled)
    var hintBox = document.createElement('div');
    hintBox.className = 'mgl-exploded-hint';
    hintBox.innerHTML = '<span>↔ Swipe a part to change it.</span><span>Tap the ring to engrave it.</span>';

    var shareRow = document.createElement('div');
    shareRow.className = 'mgl-share-row';

    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'mgl-share-pill';
    shareBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>Share</span>';
    shareBtn.onclick = function () {
      haptic('medium');
      // Trigger celebratory blizzard + share/download snapshot!
      G.blizzardEnergy = 1.0;
      if (stageCanvas && navigator.share) {
        stageCanvas.toBlob(function (blob) {
          if (!blob) return;
          var file = new File([blob], (G.editDraft.engrave || 'snow-globe') + '.png', { type: 'image/png' });
          navigator.share({ files: [file], title: G.editDraft.engrave }).catch(function () {});
        });
      }
    };
    shareRow.appendChild(shareBtn);

    if (G.editDraft.cardId) {
      var cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      cardBtn.className = 'mgl-share-pill';
      cardBtn.innerHTML = '<span>Open Card ›</span>';
      cardBtn.onclick = function () {
        var b = getBoard();
        if (b && window.MinestAI) {
          haptic('medium');
          if (window.MinestAI.openCardIn && G.editDraft.columnId) {
            window.MinestAI.openCardIn(b.id, G.editDraft.columnId, G.editDraft.cardId);
          } else if (window.MinestAI.openCard) {
            window.MinestAI.openCard(G.editDraft.cardId);
          }
        }
      };
      shareRow.appendChild(cardBtn);
    }

    function syncActionUI() {
      var isExp = G.targetExplodeT > 0.5;
      G.screen = isExp ? 'exploded' : 'assembled';
      actionBtn.setAttribute('aria-label', isExp ? 'Assemble snow globe' : 'Edit snow globe');
      actionBtn.innerHTML = isExp
        ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5 9.5-10"/></svg>'
        : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
      hintBox.style.opacity = isExp ? '1' : '0';
      hintBox.style.pointerEvents = isExp ? 'auto' : 'none';
      shareRow.style.opacity = isExp ? '0' : '1';
      shareRow.style.pointerEvents = isExp ? 'none' : 'auto';
    }

    actionBtn.onclick = function () {
      haptic('medium');
      if (G.targetExplodeT > 0.5) {
        // Assemble! Save customized ring/base/fill/engraving to Shelf!
        G.targetExplodeT = 0;
        saveGlobeEdits();
      } else {
        // Re-open Exploded Editor!
        G.targetExplodeT = 1;
        G.rotX = G.rotY = 0;
      }
      syncActionUI();
    };

    topBar.appendChild(backBtn);
    topBar.appendChild(navTitle);
    topBar.appendChild(actionBtn);
    rootInner.appendChild(topBar);
    rootInner.appendChild(hintBox);
    rootInner.appendChild(shareRow);
    syncActionUI();

    ensureThree(function (THREE) {
      if (!rootInner || (G.screen !== 'exploded' && G.screen !== 'assembled')) return;
      mountThreeStage(THREE, G.editDraft, { cameraMode: false });
    });
  }

  function saveGlobeEdits() {
    var d = G.editDraft;
    if (!d) return;
    if (d.isNew) {
      d.isNew = false;
      G.customCreated.unshift(Object.assign({}, d));
    } else {
      saveCustomEntry(d.id, { ring: d.ring, base: d.base, fill: d.fill, engrave: d.engrave });
      thumbCache.clear();
    }
  }

  function openEngraveSheet() {
    if (!rootInner || rootInner.querySelector('.mgl-engrave-backdrop')) return;
    var bd = document.createElement('div');
    bd.className = 'mgl-engrave-backdrop';
    bd.innerHTML =
      '<form class="mgl-engrave-sheet">' +
        '<h3>Engrave Ring</h3>' +
        '<input type="text" maxlength="18" aria-label="Ring engraving text" value="' + esc(G.editDraft.engrave || '') + '"/>' +
        '<div class="mgl-engrave-btns">' +
          '<button type="button" class="mgl-eng-cancel">Cancel</button>' +
          '<button type="submit" class="mgl-eng-save">Engrave</button>' +
        '</div>' +
      '</form>';
    var inp = bd.querySelector('input');
    bd.querySelector('.mgl-eng-cancel').onclick = function () { bd.remove(); };
    bd.onclick = function (e) { if (e.target === bd) bd.remove(); };
    bd.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var val = inp.value.trim().toUpperCase() || formatTodayEngrave();
      G.editDraft.engrave = val;
      if (G.rig && window.THREE) {
        var rDef = RINGS[G.editDraft.ring % RINGS.length];
        G.rig.ringBandMat.map = makeEngravedRingTexture(window.THREE, rDef, val);
        G.rig.ringBandMat.needsUpdate = true;
        if (G.neighborRig && G.neighborRig.sync) G.neighborRig.sync(G.editDraft);
      }
      haptic('medium');
      bd.remove();
    };
    rootInner.appendChild(bd);
    setTimeout(function () { inp.focus(); inp.select(); }, 40);
  }

  // =========================================================================
  // Live 60/120fps Three.js Stage (Camera Lens, Exploded Carousel & Blizzard!)
  // =========================================================================
  function mountThreeStage(THREE, item, opts) {
    G.vw = rootInner.clientWidth || window.innerWidth || 393;
    G.vh = rootInner.clientHeight || window.innerHeight || 852;

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(G.vw, G.vh, false);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.domElement.className = 'mgl-stage-canvas';
    rootInner.insertBefore(renderer.domElement, rootInner.firstChild);
    stageCanvas = renderer.domElement;
    G.renderer = renderer;

    var scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#cfc7bc', 0.96));
    var dir = new THREE.DirectionalLight('#fffaf0', 0.92);
    dir.position.set(-3.5, 6.0, 5.5);
    scene.add(dir);
    G.scene = scene;

    var aspect = G.vw / Math.max(1, G.vh);
    var fov = aspect < 0.72 ? 36 : 31;
    var cam = new THREE.PerspectiveCamera(fov, aspect, 0.4, 30);
    cam.position.set(0, 0.08, aspect < 0.72 ? 7.65 : 6.85);
    cam.lookAt(0, 0.0, 0);
    G.camera = cam;

    var rig = buildGlobeRig(THREE, item, {
      exploded: G.explodeT > 0.5,
      interactiveSnow: true,
      woodBackdropAlpha: opts.cameraMode ? 1.0 : 0
    });
    if (opts.cameraMode) {
      rig.ringGroup.visible = false;
      rig.baseGroup.visible = false;
      rig.axisGroup.visible = false;
      rig.globeGroup.position.set(0, 0.12, 0);
      rig.root.scale.set(1.14, 1.14, 1.14);
    } else {
      rig.setExplode(G.explodeT);
    }
    scene.add(rig.root);
    G.rig = rig;

    // Build peeking left & right neighbor Rings & Bases for Exploded View carousel (matching f_011!)
    if (!opts.cameraMode) {
      var nbGroup = new THREE.Group();
      function makeNeighborRing(ringIdx, xPos) {
        var rd = RINGS[(ringIdx + RINGS.length) % RINGS.length];
        var g = new THREE.Group();
        var bm = new THREE.MeshStandardMaterial({
          map: makeEngravedRingTexture(THREE, rd, item.engrave),
          metalness: rd.metalness,
          roughness: rd.roughness
        });
        var pm = new THREE.MeshStandardMaterial({ color: rd.rim, metalness: rd.metalness, roughness: rd.roughness });
        var ro = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.30, 44, 1, true), bm);
        ro.rotation.y = Math.PI;
        var ri = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.30, 36, 1, true),
          new THREE.MeshStandardMaterial({ color: rd.rim, metalness: rd.metalness * 0.9, roughness: rd.roughness + 0.1, side: THREE.BackSide }));
        var tl = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.026, 10, 40), pm);
        tl.rotation.x = Math.PI * 0.5; tl.position.y = 0.15;
        var bl = new THREE.Mesh(new THREE.TorusGeometry(0.925, 0.026, 10, 40), pm);
        bl.rotation.x = Math.PI * 0.5; bl.position.y = -0.15;
        g.add(ro, ri, tl, bl);
        g.position.set(xPos, -0.58 * 0.94 + 0.14, -0.18);
        g.scale.set(0.88, 0.88, 0.88);
        return { group: g, bandMat: bm, lipMat: pm };
      }
      function makeNeighborBase(baseIdx, xPos) {
        var bd = BASES[(baseIdx + BASES.length) % BASES.length];
        var g = new THREE.Group();
        var bm = new THREE.MeshStandardMaterial({
          map: getBaseMaterialTexture(THREE, bd),
          roughness: bd.roughness,
          metalness: 0.04
        });
        var drum = new THREE.Mesh(makeBaseDrumGeometry(THREE), bm);
        var felt = new THREE.Mesh(new THREE.CircleGeometry(0.89, 32), new THREE.MeshStandardMaterial({ color: '#255544', roughness: 0.92 }));
        felt.rotation.x = -Math.PI * 0.5; felt.position.y = 0.145;
        g.add(drum, felt);
        g.position.set(xPos, -1.68 * 0.94 + 0.14, -0.18);
        g.scale.set(0.88, 0.88, 0.88);
        return { group: g, mat: bm };
      }
      var rPrev = makeNeighborRing((item.ring || 0) - 1, -2.52);
      var rNext = makeNeighborRing((item.ring || 0) + 1,  2.52);
      var bPrev = makeNeighborBase((item.base || 0) - 1, -2.76);
      var bNext = makeNeighborBase((item.base || 0) + 1,  2.76);
      nbGroup.add(rPrev.group, rNext.group, bPrev.group, bNext.group);
      nbGroup.visible = G.explodeT > 0.35;
      scene.add(nbGroup);
      G.neighborRig = {
        group: nbGroup,
        rPrev: rPrev, rNext: rNext,
        bPrev: bPrev, bNext: bNext,
        sync: function (draft) {
          [[-1, rPrev], [1, rNext]].forEach(function (pair) {
            var rd = RINGS[(draft.ring + pair[0] + RINGS.length) % RINGS.length];
            pair[1].bandMat.map = makeEngravedRingTexture(THREE, rd, draft.engrave);
            pair[1].bandMat.metalness = rd.metalness;
            pair[1].bandMat.roughness = rd.roughness;
            pair[1].bandMat.needsUpdate = true;
            pair[1].lipMat.color.set(rd.rim);
          });
          [[-1, bPrev], [1, bNext]].forEach(function (pair) {
            var bd = BASES[(draft.base + pair[0] + BASES.length) % BASES.length];
            pair[1].mat.map = getBaseMaterialTexture(THREE, bd);
            pair[1].mat.roughness = bd.roughness;
            pair[1].mat.needsUpdate = true;
          });
        }
      };
    }

    bindStageGestures(THREE, renderer.domElement, opts.cameraMode);
    G.lastTs = 0;
    rafId = requestAnimationFrame(function (ts) { tickStage(THREE, ts, opts.cameraMode); });
  }

  function stepPartCarousel(THREE, part, dir) {
    if (!G.editDraft || !G.rig) return;
    haptic('selection');
    if (part === 'ring') {
      G.editDraft.ring = (G.editDraft.ring + dir + RINGS.length) % RINGS.length;
      var rDef = RINGS[G.editDraft.ring];
      G.rig.ringBandMat.map = makeEngravedRingTexture(THREE, rDef, G.editDraft.engrave);
      G.rig.ringBandMat.metalness = rDef.metalness;
      G.rig.ringBandMat.roughness = rDef.roughness;
      G.rig.ringBandMat.needsUpdate = true;
      G.rig.ringInnerMat.color.set(rDef.rim);
      G.rig.platterMat.color.set(rDef.rim);
      G.rig.platterMat.metalness = rDef.metalness;
      G.rig.platterMat.roughness = rDef.roughness;
      G.rig.ringGroup.position.x = dir * 1.65;
    } else if (part === 'base') {
      G.editDraft.base = (G.editDraft.base + dir + BASES.length) % BASES.length;
      var bDef = BASES[G.editDraft.base];
      G.rig.baseMat.map = getBaseMaterialTexture(THREE, bDef);
      G.rig.baseMat.roughness = bDef.roughness;
      G.rig.baseMat.needsUpdate = true;
      G.rig.baseGroup.position.x = dir * 1.85;
    } else if (part === 'globe') {
      G.editDraft.fill = (G.editDraft.fill + dir + FILLS.length) % FILLS.length;
      var fDef = FILLS[G.editDraft.fill];
      G.rig.snowMat.color.set(fDef.ground);
      G.rig.snowPtsMat.color.set(fDef.flake);
      G.rig.globeGroup.position.x = dir * 1.35;
    }
    if (G.neighborRig && G.neighborRig.sync) G.neighborRig.sync(G.editDraft);
  }

  function bindStageGestures(THREE, el, isCameraMode) {
    if (isCameraMode) return;
    var down = false, sx = 0, sy = 0, lx = 0, ly = 0, moved = 0, zone = 'globe', relX0 = 0.5;

    el.addEventListener('pointerdown', function (e) {
      down = true;
      sx = lx = e.clientX;
      sy = ly = e.clientY;
      moved = 0;
      var rect = el.getBoundingClientRect();
      var relY = (e.clientY - rect.top) / rect.height;
      relX0 = (e.clientX - rect.left) / rect.width;
      zone = relY < 0.49 ? 'globe' : (relY < 0.67 ? 'ring' : 'base');
    });

    function onMove(e) {
      if (!down || !G.rig) return;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.hypot(dx, dy);

      if (G.targetExplodeT > 0.5) {
        // Exploded View: live drag preview of horizontal part carousel!
        var dragX = clamp((e.clientX - sx) / 140, -1.2, 1.2);
        if (zone === 'ring') G.rig.ringGroup.position.x = dragX;
        else if (zone === 'base') G.rig.baseGroup.position.x = dragX;
        else G.rig.globeGroup.position.x = dragX * 0.65;
      } else {
        // Assembled View: drag globe to rotate up to ±35° (0.61 rad), tip slightly, and whip up snow blizzard!
        G.rotY = clamp(G.rotY + dx * 0.0085, -0.62, 0.62);
        G.rotX = clamp(G.rotX + dy * 0.0055, -0.26, 0.26);
        var speed = Math.hypot(dx, dy);
        if (speed > 3.5) {
          G.blizzardEnergy = clamp(G.blizzardEnergy + speed * 0.014, 0, 1.0);
        }
      }
    }

    function onUp(e) {
      if (!down) return;
      down = false;
      if (!G.rig) return;
      var totalDx = (e.clientX || lx) - sx;
      if (G.targetExplodeT > 0.5) {
        if (moved < 9) {
          // Tapping left/right peeking neighbor steps carousel; tapping center ring opens Engraving!
          if ((zone === 'ring' || zone === 'base') && relX0 < 0.19) {
            stepPartCarousel(THREE, zone, -1);
          } else if ((zone === 'ring' || zone === 'base') && relX0 > 0.81) {
            stepPartCarousel(THREE, zone, 1);
          } else if (zone === 'ring') {
            openEngraveSheet();
          }
        } else if (Math.abs(totalDx) > 38) {
          stepPartCarousel(THREE, zone, totalDx < 0 ? 1 : -1);
        }
      } else if (moved < 8) {
        // Gentle tap on assembled globe gives a playful snow swirl!
        G.blizzardEnergy = clamp(G.blizzardEnergy + 0.65, 0, 1.0);
        G.velRotY = 0.14;
        haptic('light');
      }
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    stageGestureCleanup = function () {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }

  function tickStage(THREE, ts, isCameraMode) {
    if (!overlay || !G.renderer || !G.scene || !G.camera || !G.rig) return;
    var dt = G.lastTs ? Math.min(0.05, (ts - G.lastTs) / 1000) : 1 / 60;
    G.lastTs = ts;
    var d60 = dt * 60;
    var rig = G.rig;

    if (isCameraMode) {
      // Simulate authentic handheld live camera easing up from wood grain onto the clay figurines + subject lift dissolve!
      var elapsed = (ts - G.camOpenTs) / 1000;
      var easeUp = smoothstep(0.25, 1.35, elapsed);
      var wobbleX = G.camFreeze ? 0 : Math.sin(ts * 0.0023) * 0.025;
      var wobbleY = G.camFreeze ? 0 : Math.cos(ts * 0.0019) * 0.022;
      var woodAlpha = G.sceneMode ? 1.0 : (G.camLifting ? (1.0 - G.camLiftT) : 1.0);
      var subjOffY = lerp(195, 0, easeUp);

      if (!G.camFreeze || G.camLifting) {
        var cv = renderSubjectCanvas({ art: G.camSampleArt }, {
          woodBackdropAlpha: woodAlpha,
          offsetY: subjOffY
        });
        rig.subjMat.map = setTexSRGB(THREE, new THREE.CanvasTexture(cv));
        rig.subjMat.needsUpdate = true;
        var w = lerp(rig.radius * 1.40, rig.radius * 1.92, woodAlpha);
        rig.subjPlane.scale.set(w / (rig.radius * 1.92), w / (rig.radius * 1.92), 1);
      }
      rig.globeGroup.rotation.y = wobbleX;
      rig.globeGroup.rotation.x = wobbleY;
    } else {
      // Spring explode <-> assemble transition (~0.85s spring)
      G.explodeT += (G.targetExplodeT - G.explodeT) * (1 - Math.pow(0.82, d60));
      if (Math.abs(G.targetExplodeT - G.explodeT) < 0.002) G.explodeT = G.targetExplodeT;
      rig.setExplode(G.explodeT);
      if (G.neighborRig && G.neighborRig.group) {
        G.neighborRig.group.visible = G.explodeT > 0.18;
        var outPush = (1 - G.explodeT) * 1.45;
        G.neighborRig.rPrev.group.position.x = -2.52 - outPush + rig.ringGroup.position.x * 0.45;
        G.neighborRig.rNext.group.position.x =  2.52 + outPush + rig.ringGroup.position.x * 0.45;
        G.neighborRig.bPrev.group.position.x = -2.76 - outPush + rig.baseGroup.position.x * 0.45;
        G.neighborRig.bNext.group.position.x =  2.76 + outPush + rig.baseGroup.position.x * 0.45;
      }

      // Spring carousel parts back to center axis X = 0
      rig.ringGroup.position.x *= Math.pow(0.78, d60);
      rig.baseGroup.position.x *= Math.pow(0.78, d60);
      rig.globeGroup.position.x *= Math.pow(0.78, d60);
      rig.ringGroup.rotation.y = rig.ringGroup.position.x * 0.35;

      // Spring globe rotation back to 0 when released
      G.rotY = (G.rotY + G.velRotY * d60) * Math.pow(0.88, d60);
      G.rotX = (G.rotX + G.velRotX * d60) * Math.pow(0.88, d60);
      G.velRotY *= Math.pow(0.85, d60);
      G.velRotX *= Math.pow(0.85, d60);
      rig.root.rotation.y = G.rotY;
      rig.root.rotation.x = G.rotX;
    }

    // Update 3D Snow / Blizzard Vortex Particles inside glass sphere!
    G.blizzardEnergy = Math.max(0, G.blizzardEnergy - dt * 0.32); // settles smoothly over ~3.1s!
    var eBliz = G.blizzardEnergy;
    var activeFlakes = Math.round(lerp(150, rig.snowMeta.length, smoothstep(0.02, 0.35, eBliz)));
    rig.snowPoints.geometry.setDrawRange(0, activeFlakes);

    var posAttr = rig.snowPoints.geometry.attributes.position;
    var arr = posAttr.array;
    var maxR = rig.radius * 0.90;
    var floorY = rig.snowTopY + 0.12;

    for (var i = 0; i < activeFlakes; i++) {
      var m = rig.snowMeta[i];
      if (eBliz > 0.02) {
        // Swirling vortex turbulence inside sphere!
        var swirl = eBliz * 4.2;
        var swirlVx = -m.z * swirl + Math.sin(ts * 0.008 + m.phase) * 1.4 * eBliz;
        var swirlVz =  m.x * swirl + Math.cos(ts * 0.007 + m.phase) * 1.4 * eBliz;
        var liftVy = Math.sin(m.phase * 3.1 + ts * 0.006) * 2.2 * eBliz;
        m.x += (m.vx + swirlVx) * dt;
        m.y += (m.vy * (1 - 0.5 * eBliz) + liftVy) * dt;
        m.z += (m.vz + swirlVz) * dt;
      } else {
        m.x += (m.vx + Math.sin(ts * 0.0015 + m.phase) * 0.08) * dt;
        m.y += m.vy * dt;
        m.z += (m.vz + Math.cos(ts * 0.0014 + m.phase) * 0.08) * dt;
      }

      // Respawn flakes that reach the snow mound back into the upper dome
      if (m.y < floorY) {
        m.y = rig.radius * (0.55 + Math.random() * 0.32);
        var nr = Math.sqrt(Math.max(0.02, maxR * maxR - m.y * m.y)) * Math.sqrt(Math.random());
        var na = Math.random() * Math.PI * 2;
        m.x = nr * Math.cos(na);
        m.z = nr * Math.sin(na);
      }

      // Strictly clip inside glass sphere radius
      var rLen = Math.hypot(m.x, m.y, m.z);
      if (rLen > maxR) {
        var sc = maxR / rLen;
        m.x *= sc; m.y *= sc; m.z *= sc;
      }

      arr[i * 3] = m.x;
      arr[i * 3 + 1] = m.y;
      arr[i * 3 + 2] = m.z;
    }
    posAttr.needsUpdate = true;

    G.renderer.render(G.scene, G.camera);
    rafId = requestAnimationFrame(function (tNext) { tickStage(THREE, tNext, isCameraMode); });
  }

  function onResize() {
    if (!overlay || !G.renderer || !G.camera || !rootInner) return;
    G.vw = rootInner.clientWidth || window.innerWidth || 393;
    G.vh = rootInner.clientHeight || window.innerHeight || 852;
    var aspect = G.vw / Math.max(1, G.vh);
    G.camera.aspect = aspect;
    G.camera.fov = aspect < 0.72 ? 36 : 31;
    G.camera.position.z = aspect < 0.72 ? 7.65 : 6.85;
    G.camera.updateProjectionMatrix();
    G.renderer.setSize(G.vw, G.vh, false);
  }

  function onDeviceMotion(e) {
    if (!overlay || G.screen !== 'assembled') return;
    var acc = e.accelerationIncludingGravity || e.acceleration;
    if (!acc) return;
    var mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
    if (mag > 18) {
      G.blizzardEnergy = 1.0;
    }
  }

  function onKey(e) {
    if (!overlay || document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (G.screen !== 'shelf') renderShelfScreen();
      else close();
    } else if (e.key === ' ' && G.screen === 'assembled') {
      e.preventDefault();
      G.blizzardEnergy = 1.0;
      G.velRotY = 0.16;
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && G.screen === 'exploded' && window.THREE) {
      e.preventDefault();
      stepPartCarousel(window.THREE, 'ring', e.key === 'ArrowRight' ? 1 : -1);
    }
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo && G.screen === 'shelf') {
        thumbCache.clear();
        renderShelfScreen();
      }
    }
  }

  function open(opts) {
    if (overlay) return;
    if (window.MinestHelixCards && window.MinestHelixCards.isOpen()) window.MinestHelixCards.close(true);
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(true);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);
    if (window.MinestEurorackCards && window.MinestEurorackCards.isOpen()) window.MinestEurorackCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    // Default to iconic fixture shelf if demo != false on URL ?demo=1, otherwise show user's Board cards (or fixtures if empty)
    G.useDemo = opts.demo != null ? !!opts.demo : false;
    G.tab = 'shelf';
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mgl-root';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Globes 3D Snow Globe Cards');

    rootInner = document.createElement('div');
    rootInner.className = 'mgl-screen';
    overlay.appendChild(rootInner);
    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    G.items = collectGlobeItems();
    var viewParam = opts.view || '';
    if (viewParam === 'new' || viewParam === 'camera') {
      renderCameraScreen();
    } else if (viewParam === 'exploded' && G.items[0]) {
      openGlobeDetail(G.items[0], true);
    } else if (viewParam === 'assembled' && G.items[0]) {
      openGlobeDetail(G.items[0], false);
    } else {
      renderShelfScreen();
    }

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('devicemotion', onDeviceMotion);
    modalTimer = setInterval(checkModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || G.useDemo || G.screen !== 'shelf') return;
        renderShelfScreen();
      });
    }

    requestAnimationFrame(function () {
      if (overlay) overlay.classList.add('mhc-entered');
    });
    haptic('light');
  }

  function close(immediate) {
    if (!overlay) return;
    stopLiveStage();
    clearInterval(modalTimer);
    if (unsubBridge) { unsubBridge(); unsubBridge = null; }
    if (window.MinestBoardBridge) window.MinestBoardBridge.closePicker();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('devicemotion', onDeviceMotion);
    document.documentElement.classList.remove('mhc-open', 'mhc-modal-above');

    var el = overlay;
    overlay = rootInner = null;
    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestGlobesCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    shake: function () { G.blizzardEnergy = 1.0; G.velRotY = 0.18; },
    isOpen: function () { return !!overlay; },
    state: function () { return { open: !!overlay, screen: G.screen, count: G.items.length, blizzard: G.blizzardEnergy }; },
    version: '1.0.0'
  };
})();
