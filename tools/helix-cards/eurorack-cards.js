/* Minest Effect #7: "Rack" — 3D Modular Synth Eurorack Patchbay Cards (eurorack-cards.js)
 * Complete Three.js replication of the Teenage Engineering / Dieter Rams Eurorack Patchbay video:
 *  - Pastel studio backdrop (#E3B5B8 -> #D7B2BE), oak wood end-cheeks, rubber feet, M3 perforated rails
 *  - Top 1U Master CLI Console ("claude code · fable 5.2" / "minest rack · patchbay 5.2") with live
 *    typewriter `> /add <slug>█` -> `✓ patched · XX/NN`, master coral encoder knob & CV output jack
 *  - Boustrophedon (snake-order) multi-column rack slots starting as brushed-aluminum louvered blank plates
 *  - 4-Stage Patch Choreography per card:
 *      1) Brushed aluminum blank plate flips/snaps into powder-coated synth module card
 *      2) 3D pastel silicone patch cable (TubeGeometry + molded plugs + cast shadow) arcs from previous
 *         module's output jack into this module's input jack!
 *      3) Recessed OLED boots (`STANDBY` -> `BOOT · XX ... 100%`) as 3D rotary knobs twist into position
 *      4) Locks `✓ patched` & runs live animated OLED visualizers (all 15 iconic video modules in Demo mode,
 *         plus live interactive card scopes & cover monitors for real Minest Board Cards!)
 *  - Interactive raycasted 3D knobs (drag to turn!), chrome toggle switches, Overview zoom & Auto-Patch tour!
 */
(function () {
  'use strict';
  if (window.MinestEurorackCards) return;

  var MOD_W = 3.92;
  var MOD_H = 2.26;
  var RAIL_H = 0.22;
  var COL_GAP = 0.06;

  // 7 Teenage-Engineering / Braun Powder-Coated Faceplate Themes
  var FACE_THEMES = [
    { id: 'apricot', bg: '#ecd0b4', fg: '#232220', sub: '#49443e', accent: '#df5a3c', dark: false, k1: '#f5f4f0', k2: '#484745', k3: '#f5f4f0', cable: '#f1a796' },
    { id: 'offwhite', bg: '#efeee7', fg: '#202120', sub: '#4a4b48', accent: '#76a765', dark: false, k1: '#494947', k2: '#e27c60', k3: '#3c3c3a', cable: '#a6dab4' },
    { id: 'pistachio', bg: '#dce9ba', fg: '#1f241c', sub: '#444d3e', accent: '#6ca85e', dark: false, k1: '#464844', k2: '#f5f5f2', k3: '#3a3c38', cable: '#a4dbb8' },
    { id: 'stealth', bg: '#252628', fg: '#f4f4f2', sub: '#c2c2be', accent: '#5fa059', dark: true,  k1: '#f2f1ed', k2: '#e27b5e', k3: '#f2f1ed', cable: '#9ee0bc' },
    { id: 'lilac', bg: '#dfd4ee', fg: '#211f26', sub: '#4b4654', accent: '#67b868', dark: false, k1: '#f6f5f2', k2: '#38373b', k3: '#f6f5f2', cable: '#a8e2be' },
    { id: 'butter', bg: '#ece896', fg: '#23231c', sub: '#4d4c3e', accent: '#79a85b', dark: false, k1: '#353533', k2: '#f6f5f2', k3: '#353533', cable: '#a8dfc0' },
    { id: 'putty', bg: '#d7cabf', fg: '#22201f', sub: '#4c4744', accent: '#42b892', dark: false, k1: '#f5f4f0', k2: '#393837', k3: '#f5f4f0', cable: '#9be0c8' }
  ];

  // Exact 15 modules from the reference video!
  var DEMO_MODULES = [
    { id: 'rk-01', title: 'reanimate', sub: 'copies any animation frame by frame', slug: 'reanimate', viz: 'reanimate', theme: 0, lightScr: false },
    { id: 'rk-02', title: 'motion-design-skill', sub: 'timing, easing and the 12 principles', slug: 'motion-design-skill', viz: 'easing', theme: 1, lightScr: true },
    { id: 'rk-03', title: 'mg-styles-15', sub: '15 motion styles, each from one prompt', slug: 'mg-styles-15', viz: 'mgstyles', theme: 2, lightScr: false },
    { id: 'rk-04', title: 'huashu-art-motion', sub: '35 art styles that make paintings move', slug: 'huashu-art-motion', viz: 'inkwash', theme: 3, lightScr: true },
    { id: 'rk-05', title: 'anidoodle', sub: 'illustrations and loops written as code', slug: 'anidoodle', viz: 'anidoodle', theme: 4, lightScr: true },
    { id: 'rk-06', title: 'Manim', sub: 'animated diagrams and equations', slug: 'Manim', viz: 'manim', theme: 5, lightScr: false },
    { id: 'rk-07', title: 'blender-skills', sub: 'pro Blender workflows for your agent', slug: 'blender-skills', viz: 'blender', theme: 0, lightScr: false },
    { id: 'rk-08', title: 'three.quarks', sub: 'particle trails and VFX', slug: 'three.quarks', viz: 'quarks', theme: 5, lightScr: false, cable: '#cbb3f4' },
    { id: 'rk-09', title: 'react-postprocessing', sub: 'bloom, depth of field and film looks', slug: 'react-postprocessing', viz: 'postproc', theme: 6, lightScr: false, cable: '#cbb3f4' },
    { id: 'rk-10', title: 'Tweakpane', sub: 'live sliders for every parameter', slug: 'Tweakpane', viz: 'tweakpane', theme: 0, lightScr: false, cable: '#e7ef68' },
    { id: 'rk-11', title: 'EffectCraft', sub: 'open-source compositing, written in Rust', slug: 'EffectCraft', viz: 'effectcraft', theme: 3, lightScr: false, cable: '#ece268' },
    { id: 'rk-12', title: 'papercraft-rig', sub: 'layered 2.39:1 camera scenes from code', slug: 'papercraft-rig', viz: 'aspect', theme: 2, lightScr: false, cable: '#ece268' },
    { id: 'rk-13', title: 'motionmaxxing', sub: 'turns AI slop into designer-grade motion', slug: 'motionmaxxing', viz: 'motionmax', theme: 5, lightScr: true, cable: '#ece268' },
    { id: 'rk-14', title: 'Openverse', sub: 'free sound effects, ambience and music', slug: 'Openverse', viz: 'openverse', theme: 2, lightScr: true, cable: '#96deca' },
    { id: 'rk-15', title: 'librosa', sub: 'beat detection for music-synced motion', slug: 'librosa', viz: 'librosa', theme: 6, lightScr: false, cable: '#96deca' }
  ];

  var overlay = null;
  var stageHost = null;
  var hudSourceBtn = null;
  var hudTourBtn = null;
  var hudZoomBtn = null;
  var bottomBar = null;
  var rafId = 0;
  var modalTimer = 0;
  var wasModalOpen = false;
  var priorFocus = null;
  var gestureCleanup = null;
  var blankPlateTex = null;
  var woodCheekTex = null;

  var R = {
    useDemo: false,
    scopeListId: '__auto__',
    items: [],
    rowsPerCol: 6,
    numCols: 3,
    activeIdx: 0,
    overview: false,
    autoPatch: true,
    autoTimer: 0,
    camX: 0,
    camY: 0,
    camZ: 6.2,
    targetCamX: 0,
    targetCamY: 0,
    targetCamZ: 6.2,
    tiltX: 0,
    tiltY: 0,
    renderer: null,
    scene: null,
    camera: null,
    sunLight: null,
    headerConsole: null,
    slots: [],
    knobPickables: [],
    togglePickables: [],
    screenPickables: [],
    vw: 393,
    vh: 852,
    lastTs: 0
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0 || 1), 0, 1); return t * t * (3 - 2 * t); }
  function plain(s) { return s ? String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function haptic(k) { try { if (window.MinestNative && MinestNative.haptic) MinestNative.haptic(k || 'light'); } catch (e) {} }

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
    if (R.useDemo) {
      return DEMO_MODULES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }
    if (window.MinestBoardBridge) {
      var res = window.MinestBoardBridge.collectCards(R.scopeListId);
      if (res.cards.length) {
        return res.cards.slice(0, 30).map(function (c, i) {
          var slug = c.title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-').replace(/^-|-$/g, '') || ('card-' + (i + 1));
          return {
            id: 'card-' + c.id,
            cardId: c.cardId,
            columnId: c.columnId,
            columnTitle: c.columnTitle,
            boardTitle: c.boardTitle,
            title: c.title,
            sub: (c.desc || (c.boardTitle + ' · ' + c.columnTitle)).slice(0, 44),
            slug: slug.slice(0, 20),
            viz: 'board-card',
            coverColor: c.coverColor,
            theme: i % FACE_THEMES.length,
            lightScr: false,
            thumb: c.thumb,
            full: c.full,
            asset: c.asset,
            complete: c.complete,
            isDemo: false
          };
        });
      }
    }
    var b = getBoard();
    if (!b || !Array.isArray(b.columns)) {
      return DEMO_MODULES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }
    var hf = 'all';
    try { if (window.MinestAI && window.MinestAI.listFilter) hf = window.MinestAI.listFilter() || 'all'; } catch (e) {}
    var eff = R.scopeListId === '__auto__' ? 'all' : R.scopeListId;
    if (R.scopeListId === '__auto__' && hf && hf !== 'all') {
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
      return DEMO_MODULES.map(function (d) { return Object.assign({}, d, { isDemo: true }); });
    }

    var vizPool = ['manim', 'tweakpane', 'librosa', 'easing', 'quarks', 'postproc', 'reanimate', 'inkwash'];
    return raw.slice(0, 24).map(function (c, i) {
      var im = window.MinestImageViews && window.MinestImageViews.image
        ? window.MinestImageViews.image(c)
        : { thumb: (c.cover && c.cover.type === 'image' && c.cover.value) || '', asset: null };
      var title = plain(c.title) || ('module-' + pad2(i + 1));
      var sub = plain(c.meaning || c.desc || c.columnTitle || 'Minest synthesizer card module');
      var slug = title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-').replace(/^-|-$/g, '') || ('card-' + (i + 1));
      return {
        id: 'card-' + c.id,
        cardId: String(c.id),
        columnId: c.columnId,
        columnTitle: plain(c.columnTitle) || 'Rack',
        title: title.slice(0, 22),
        sub: sub.slice(0, 44),
        slug: slug.slice(0, 22),
        viz: im.thumb ? 'card-photo' : vizPool[i % vizPool.length],
        theme: i % FACE_THEMES.length,
        lightScr: i % 3 === 1,
        thumb: im.thumb || im.full || '',
        asset: im.asset || null,
        isDemo: false
      };
    });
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

  // =========================================================================
  // Procedural Hardware Textures: Brushed Aluminum Blank Plate, Faceplate & OLED
  // =========================================================================
  function getBlankAluminumTexture(THREE) {
    if (blankPlateTex) return blankPlateTex;
    var W = 640, H = 368;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#d8d9db');
    g.addColorStop(0.5, '#cecfd2');
    g.addColorStop(1, '#c3c4c7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Fine horizontal brushed-aluminum hairline grain
    for (var y = 0; y < H; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(0, y, W, 1);
    }

    // 4 corner M3 countersunk screws
    [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]].forEach(function (pt) {
      ctx.fillStyle = '#aeb0b4';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a3b3e';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.8, 0, Math.PI * 2); ctx.fill();
    });

    // 3 rows x 16 embossed pill-shaped Braun ventilation louvers in center!
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 16; c++) {
        var lx = 176 + c * 18, ly = 148 + r * 24;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        roundRect(ctx, lx + 1, ly + 1, 10, 16, 5); ctx.fill();
        ctx.fillStyle = 'rgba(95,97,102,0.28)';
        roundRect(ctx, lx, ly, 10, 16, 5); ctx.fill();
        ctx.fillStyle = '#cccdcf';
        roundRect(ctx, lx + 1, ly + 1, 8, 14, 4); ctx.fill();
      }
    }

    // Subtle anodized bevel border
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    blankPlateTex = setTexSRGB(THREE, new THREE.CanvasTexture(cv));
    return blankPlateTex;
  }

  function getWoodCheekTexture(THREE) {
    if (woodCheekTex) return woodCheekTex;
    var W = 128, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#a4714d';
    ctx.fillRect(0, 0, W, H);
    for (var x = 0; x < W; x += 3) {
      ctx.fillStyle = x % 9 === 0 ? 'rgba(68,38,18,0.22)' : 'rgba(255,225,195,0.08)';
      ctx.fillRect(x, 0, 1.5, H);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    woodCheekTex = setTexSRGB(THREE, tex);
    return woodCheekTex;
  }

  // Paints the full synth module faceplate + live recessed OLED display + CLI status bar!
  function drawModuleFaceplate(ctx, W, H, item, slotNum, phase, bootPct, animT, knobVal, invertMode, loadedImg) {
    var th = FACE_THEMES[item.theme % FACE_THEMES.length];

    // Powder-coated matte metal faceplate background
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle top edge highlight & bottom bezel lip
    ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 0, W, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, H - 3, W, 3);

    // 4 Corner M3 Screws
    [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]].forEach(function (pt) {
      ctx.fillStyle = th.dark ? '#56585c' : '#b8b6ae';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#252629';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.2, 0, Math.PI * 2); ctx.fill();
    });

    // Top-left Input Jack silk-screen triangle & colored signal bus bar
    ctx.fillStyle = th.sub;
    ctx.beginPath(); ctx.moveTo(68, 18); ctx.lineTo(78, 18); ctx.lineTo(73, 25); ctx.closePath(); ctx.fill();
    ctx.fillStyle = th.accent;
    roundRect(ctx, 84, 18, 76, 6, 3); ctx.fill();

    // Top-right dual status LEDs (glowing once patched/booting!)
    var ledActive = phase !== 'standby';
    ctx.fillStyle = ledActive ? th.accent : 'rgba(120,120,120,0.35)';
    ctx.beginPath(); ctx.arc(W - 72, 21, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(W - 48, 21, 6, 0, Math.PI * 2); ctx.fill();

    // Bold Swiss Grotesque Title & 1-line Subtitle
    ctx.fillStyle = th.fg;
    var titleStr = String(item.title);
    var tSize = titleStr.length > 18 ? 44 : (titleStr.length > 13 ? 50 : 58);
    ctx.font = '800 ' + tSize + 'px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(titleStr, 26, 86);

    ctx.fillStyle = th.sub;
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.fillText(String(item.sub || ''), 28, 118);

    // Rotary knob tick rings silk-screened on right side of faceplate!
    var knobCenters = [[532, 184, 42], [612, 184, 42], [612, 276, 28]];
    ctx.strokeStyle = th.dark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.24)';
    ctx.lineWidth = 2;
    knobCenters.forEach(function (kc) {
      for (var t = -4; t <= 4; t++) {
        var ang = -Math.PI * 0.5 + t * 0.42;
        ctx.beginPath();
        ctx.moveTo(kc[0] + Math.cos(ang) * (kc[2] + 3), kc[1] + Math.sin(ang) * (kc[2] + 3));
        ctx.lineTo(kc[0] + Math.cos(ang) * (kc[2] + 8), kc[1] + Math.sin(ang) * (kc[2] + 8));
        ctx.stroke();
      }
    });

    // Bottom-right 2-digit Slot Index ("01", "02", ...)
    ctx.fillStyle = th.fg;
    ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(pad2(slotNum), W - 36, H - 15);
    ctx.textAlign = 'left';

    // Bottom-left Output Jack triangle marker + Recessed Mini-CLI Pill (`> /add ...  ✓ patched`)
    ctx.strokeStyle = th.sub;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(68, H - 16); ctx.lineTo(74, H - 26); ctx.lineTo(80, H - 16); ctx.closePath(); ctx.stroke();

    var cliX = 92, cliY = H - 40, cliW = 378, cliH = 29;
    ctx.fillStyle = '#202124';
    roundRect(ctx, cliX, cliY, cliW, cliH, 5);
    ctx.fill();

    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    var cmdFull = '> /add ' + item.slug;
    if (phase === 'standby') {
      var chars = Math.max(6, Math.floor((animT * 18) % (cmdFull.length + 4)));
      var shown = cmdFull.slice(0, Math.min(cmdFull.length, chars));
      ctx.fillStyle = '#d8dadf';
      ctx.fillText(shown, cliX + 10, cliY + 20);
      ctx.fillStyle = '#e26a48';
      ctx.fillRect(cliX + 12 + shown.length * 9.1, cliY + 7, 7, 15);
    } else if (phase === 'boot') {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(cmdFull, cliX + 10, cliY + 20);
      if (Math.floor(animT * 6) % 2 === 0) {
        ctx.fillStyle = '#e26a48';
        ctx.fillRect(cliX + 12 + cmdFull.length * 9.1, cliY + 7, 7, 15);
      }
    } else {
      ctx.fillStyle = '#aeb2ba';
      ctx.fillText(cmdFull.slice(0, 26), cliX + 10, cliY + 20);
      ctx.fillStyle = '#72d572';
      ctx.textAlign = 'right';
      ctx.fillText('✓ patched', cliX + cliW - 10, cliY + 20);
      ctx.textAlign = 'left';
    }

    // ---- Recessed Beveled Glass OLED Display (Left 68% of module) ----
    var sx = 24, sy = 136, sw = 448, sh = 168;
    // Outer dark bezel
    ctx.fillStyle = '#34363a';
    roundRect(ctx, sx - 5, sy - 5, sw + 10, sh + 10, 12);
    ctx.fill();

    var useLight = invertMode ? !item.lightScr : !!item.lightScr;
    var scrBg = (phase === 'boot') ? '#1c1e20' : (useLight ? '#e4e3dc' : '#1b1d1f');
    ctx.save();
    roundRect(ctx, sx, sy, sw, sh, 8);
    ctx.fillStyle = scrBg;
    ctx.fill();
    ctx.clip();

    // Subtle CRT / OLED grid lines
    ctx.strokeStyle = useLight && phase !== 'boot' ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (var gx = sx; gx < sx + sw; gx += 22) { ctx.beginPath(); ctx.moveTo(gx, sy); ctx.lineTo(gx, sy + sh); ctx.stroke(); }
    for (var gy = sy; gy < sy + sh; gy += 22) { ctx.beginPath(); ctx.moveTo(sx, gy); ctx.lineTo(sx + sw, gy); ctx.stroke(); }

    if (phase === 'standby') {
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.arc(sx + 18, sy + 20, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = useLight ? '#7c7d78' : '#767980';
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillText('STANDBY', sx + 28, sy + 24);
      ctx.textAlign = 'right';
      ctx.fillText(pad2(slotNum), sx + sw - 14, sy + 24);
      ctx.font = '800 30px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = useLight ? 'rgba(30,30,30,0.25)' : 'rgba(255,255,255,0.22)';
      ctx.fillText(titleStr.slice(0, 20), sx + sw * 0.5, sy + sh * 0.56);
    } else if (phase === 'boot') {
      ctx.fillStyle = th.accent;
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillText('BOOT · ' + pad2(slotNum), sx + 16, sy + 24);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8e9299';
      ctx.fillText(Math.round(bootPct * 100) + '%', sx + sw - 14, sy + 24);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f3f4f6';
      ctx.font = '800 30px -apple-system, sans-serif';
      ctx.fillText(titleStr.slice(0, 20), sx + sw * 0.5, sy + sh * 0.54);
      // Boot progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      roundRect(ctx, sx + 88, sy + 114, sw - 176, 6, 3); ctx.fill();
      ctx.fillStyle = th.accent;
      roundRect(ctx, sx + 88, sy + 114, (sw - 176) * clamp(bootPct, 0.04, 1), 6, 3); ctx.fill();
    } else {
      // LIVE ANIMATED SYNTHESIZER / MOTION VISUALIZER!
      drawLiveOledViz(ctx, sx, sy, sw, sh, item, th, useLight, animT * (0.6 + knobVal * 1.4), knobVal, loadedImg);
    }

    // Subtle glass screen diagonal reflection sheen
    var sheen = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.01)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = sheen;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.restore();
  }

  function drawLiveOledViz(ctx, sx, sy, sw, sh, item, th, useLight, t, knobVal, loadedImg) {
    var v = item.viz;
    ctx.textAlign = 'left';

    if (loadedImg) {
      // Minest Card Cover Photo inside Teenage-Engineering Broadcast OLED Monitor!
      var iw = loadedImg.naturalWidth || loadedImg.width || 1;
      var ih = loadedImg.naturalHeight || loadedImg.height || 1;
      var sc = Math.max(sw / iw, sh / ih);
      ctx.drawImage(loadedImg, sx + (sw - iw * sc) * 0.5, sy + (sh - ih * sc) * 0.5, iw * sc, ih * sc);
      ctx.fillStyle = 'rgba(16, 18, 22, 0.58)';
      ctx.fillRect(sx, sy + sh - 40, sw, 40);
      // Card Title + Live reactive synth waveform along bottom of OLED!
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(String(item.title || '').slice(0, 22), sx + 12, sy + sh - 15);
      ctx.strokeStyle = '#72f29b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var wx = sw * 0.56; wx < sw - 10; wx += 4) {
        var wy = sy + sh - 20 + Math.sin(wx * 0.08 + t * 5) * (5 + knobVal * 6);
        if (wx === sw * 0.56) ctx.moveTo(sx + wx, wy); else ctx.lineTo(sx + wx, wy);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(20, 24, 28, 0.72)';
      roundRect(ctx, sx + 10, sy + 10, 112, 22, 11); ctx.fill();
      ctx.fillStyle = '#72f29b'; ctx.font = '700 11px -apple-system, sans-serif';
      ctx.fillText(String(item.columnTitle || 'MINEST').slice(0, 10), sx + 20, sy + 25);
      return;
    }

    if (v === 'board-card') {
      // Real Minest Board Card without an image URL: render its Cover Color gradient card + Title + Live Waveform!
      var cHex = item.coverColor || th.accent || '#3b5bdb';
      var cg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
      cg.addColorStop(0, cHex);
      cg.addColorStop(1, '#181c26');
      ctx.fillStyle = cg;
      ctx.fillRect(sx, sy, sw, sh);

      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      roundRect(ctx, sx + 14, sy + 12, 124, 22, 11); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(String(item.columnTitle || 'CARD').slice(0, 11), sx + 26, sy + 27);

      ctx.font = '800 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      var bLines = (window.MinestBoardBridge && window.MinestBoardBridge.wrapText)
        ? window.MinestBoardBridge.wrapText(ctx, item.title, sw - 36, 2)
        : [String(item.title || '').slice(0, 20)];
      bLines.forEach(function (ln, li) {
        ctx.fillText(ln, sx + 18, sy + 72 + li * 34);
      });

      // Live knob-reactive harmonic synthesizer waveform at bottom of card cover
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var bxw = 14; bxw < sw - 14; bxw += 4) {
        var byw = sy + sh - 22 + Math.sin(bxw * 0.055 + t * 4.2) * (6 + knobVal * 8);
        if (bxw === 14) ctx.moveTo(sx + bxw, byw); else ctx.lineTo(sx + bxw, byw);
      }
      ctx.stroke();
      return;
    }

    if (v === 'reanimate') {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.moveTo(sx + sw * 0.48, sy + 10); ctx.lineTo(sx + sw * 0.48, sy + sh - 10); ctx.stroke();
      ctx.fillStyle = '#e5e7eb'; roundRect(ctx, sx + 12, sy + 12, 68, 18, 9); ctx.fill();
      ctx.fillStyle = '#1b1d1f'; ctx.font = '800 10px sans-serif'; ctx.fillText('REFERENCE', sx + 20, sy + 24);
      ctx.fillStyle = '#e5e7eb'; roundRect(ctx, sx + sw * 0.52, sy + 12, 68, 18, 9); ctx.fill();
      ctx.fillStyle = '#1b1d1f'; ctx.fillText('CODE COPY', sx + sw * 0.52 + 8, sy + 24);
      ctx.fillStyle = '#6ce07a'; roundRect(ctx, sx + sw - 84, sy + 12, 72, 18, 9); ctx.fill();
      ctx.fillStyle = '#122615'; ctx.fillText('MATCH 100%', sx + sw - 78, sy + 24);

      var bounceY = sy + 88 + Math.sin(t * 4.2) * 28;
      [sx + 92, sx + sw * 0.72].forEach(function (bx, bi) {
        if (bi === 1) {
          for (var g = 1; g <= 3; g++) {
            ctx.strokeStyle = 'rgba(226,106,72,' + (0.35 - g * 0.08) + ')';
            roundRect(ctx, bx - 14, sy + 88 + Math.sin(t * 4.2 - g * 0.35) * 28 - 14, 28, 28, 6); ctx.stroke();
          }
        }
        ctx.fillStyle = '#e26a48';
        roundRect(ctx, bx - 14, bounceY - 14, 28, 28, 6); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '800 16px sans-serif'; ctx.fillText('+', bx - 5, bounceY + 6);
      });
      for (var k = 0; k < 10; k++) {
        ctx.fillStyle = '#e26a48';
        ctx.fillRect(sx + sw * 0.53 + k * 19, sy + sh - 18, 14, 5);
      }
    } else if (v === 'easing') {
      ctx.fillStyle = '#252629'; roundRect(ctx, sx + 14, sy + 16, 48, 16, 8); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 9px sans-serif'; ctx.fillText('LINEAR', sx + 22, sy + 27);
      ctx.strokeStyle = '#666'; roundRect(ctx, sx + 14, sy + 92, 48, 16, 8); ctx.stroke();
      ctx.fillStyle = '#333'; ctx.fillText('EASED', sx + 23, sy + 103);

      var cyc = (t * 0.65) % 1;
      var ez = smoothstep(0, 1, cyc);
      ctx.fillStyle = '#7b7d80'; ctx.beginPath(); ctx.arc(sx + 32 + cyc * 195, sy + 56, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#df5a3c'; roundRect(ctx, sx + 22 + ez * 195, sy + 118, 24, 15, 7.5); ctx.fill();

      // Bezier curve box on right
      var bx0 = sx + 280, by0 = sy + 26, bw = 144, bh = 118;
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.strokeRect(bx0, by0, bw, bh);
      ctx.strokeStyle = '#df5a3c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(bx0, by0 + bh); ctx.bezierCurveTo(bx0 + bw * 0.65, by0 + bh, bx0 + bw * 0.35, by0, bx0 + bw, by0); ctx.stroke();
      ctx.fillStyle = '#1f2024';
      ctx.beginPath(); ctx.arc(bx0 + cyc * bw, by0 + bh - ez * bh, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'tweakpane') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, sx + 10, sy + 10, 186, sh - 20, 6); ctx.fill();
      ctx.fillStyle = '#aeb2ba'; ctx.font = '700 11px sans-serif'; ctx.fillText('Parameters', sx + 20, sy + 28);
      [['color', '#34d399'], ['size', 0.72], ['speed', knobVal]].forEach(function (row, ri) {
        var ry = sy + 52 + ri * 28;
        ctx.fillStyle = '#8b9098'; ctx.font = '600 11px ui-monospace, monospace'; ctx.fillText(row[0], sx + 20, ry);
        if (ri === 0) {
          ctx.fillStyle = row[1]; roundRect(ctx, sx + 74, ry - 10, 22, 13, 3); ctx.fill();
          ctx.fillStyle = '#c8ccd2'; ctx.fillText('#34D399', sx + 104, ry);
        } else {
          ctx.fillStyle = '#383c44'; roundRect(ctx, sx + 74, ry - 6, 86, 5, 2.5); ctx.fill();
          ctx.fillStyle = '#748ffc'; roundRect(ctx, sx + 74, ry - 6, 86 * row[1], 5, 2.5); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx + 74 + 86 * row[1], ry - 3.5, 5, 0, Math.PI * 2); ctx.fill();
        }
      });
      // Spinning glowing 7-petal emerald flower on right!
      ctx.save();
      ctx.translate(sx + 322, sy + sh * 0.52);
      ctx.rotate(t * 1.1);
      for (var p = 0; p < 7; p++) {
        ctx.save(); ctx.rotate((p / 7) * Math.PI * 2);
        ctx.fillStyle = '#2ee585';
        ctx.beginPath(); ctx.ellipse(0, -24, 9, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#d8ffe8'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (v === 'manim') {
      ctx.fillStyle = '#f1f3f5'; ctx.font = 'italic 700 22px Georgia, serif';
      ctx.fillText('y = sin(x)', sx + 24, sy + 36);
      var ox = sx + 148, oy = sy + 96, wSpan = 268;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ox - 12, oy); ctx.lineTo(ox + wSpan, oy); ctx.moveTo(ox, sy + 28); ctx.lineTo(ox, sy + sh - 18); ctx.stroke();
      ctx.strokeStyle = '#3bc9db'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (var x = 0; x <= wSpan; x += 4) {
        var yy = oy - Math.sin((x / wSpan) * Math.PI * 2.2 + t * 2.2) * 42;
        if (x === 0) ctx.moveTo(ox + x, yy); else ctx.lineTo(ox + x, yy);
      }
      ctx.stroke();
      var dx = ((t * 0.35) % 1) * wSpan;
      var dy = oy - Math.sin((dx / wSpan) * Math.PI * 2.2 + t * 2.2) * 42;
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(ox + dx, dy, 6, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'anidoodle') {
      ctx.fillStyle = '#212326'; roundRect(ctx, sx + 12, sy + 12, 146, sh - 24, 8); ctx.fill();
      ctx.font = '600 11px ui-monospace, monospace';
      ['draw(head)', 'draw(eyes)', 'draw(smile)', 'draw(arms)', 'loop(0.8s)'].forEach(function (ln, li) {
        ctx.fillStyle = li === 4 ? '#fcc419' : '#ced4da';
        ctx.fillText(ln, sx + 22, sy + 36 + li * 25);
      });
      // Cute waving line-art bean character
      var cx = sx + 300, cy = sy + 86;
      ctx.strokeStyle = '#212529'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, 32, 38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#212529';
      ctx.beginPath(); ctx.arc(cx - 10, cy - 6, 3, 0, Math.PI * 2); ctx.arc(cx + 10, cy - 6, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy + 4, 10, 0.2, Math.PI - 0.2); ctx.stroke();
      var waveY = cy - 18 + Math.sin(t * 6) * 14;
      ctx.beginPath(); ctx.moveTo(cx + 31, cy - 2); ctx.lineTo(cx + 54, waveY); ctx.moveTo(cx - 31, cy + 2); ctx.lineTo(cx - 48, cy + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 12, cy + 38); ctx.lineTo(cx - 14, cy + 58); ctx.moveTo(cx + 12, cy + 38); ctx.lineTo(cx + 14, cy + 58); ctx.stroke();
    } else if (v === 'librosa' || v === 'openverse') {
      var waveCol = v === 'librosa' ? '#4ad6a8' : '#5c6470';
      var midY = sy + sh * 0.52;
      for (var b = 0; b < 74; b++) {
        var bx2 = sx + 16 + b * 5.7;
        var amp = (Math.sin(b * 0.45) * 0.5 + 0.5) * (b % 9 < 3 ? 42 : 14);
        ctx.fillStyle = (bx2 - sx) / sw < ((t * 0.28) % 1) ? waveCol : 'rgba(130,140,150,0.35)';
        ctx.fillRect(bx2, midY - amp * 0.5, 3.5, Math.max(3, amp));
      }
      var playX = sx + 16 + ((t * 0.28) % 1) * (sw - 32);
      ctx.fillStyle = useLight ? '#222' : '#ffffff';
      ctx.fillRect(playX, sy + 20, 2, sh - 40);
    } else if (v === 'quarks' || v === 'postproc' || v === 'effectcraft') {
      // Glowing orbital particle / bloom synthesizer scope
      var px = sx + sw * 0.5 + Math.cos(t * 2.1) * 115;
      var py = sy + sh * 0.5 + Math.sin(t * 3.1) * 44;
      for (var tr = 12; tr >= 1; tr--) {
        var tt = t - tr * 0.045;
        var tx2 = sx + sw * 0.5 + Math.cos(tt * 2.1) * 115;
        var ty2 = sy + sh * 0.5 + Math.sin(tt * 3.1) * 44;
        ctx.fillStyle = v === 'postproc' ? 'rgba(240,101,149,' + (1 - tr / 13) * 0.65 + ')' : 'rgba(81,207,102,' + (1 - tr / 13) * 0.75 + ')';
        ctx.beginPath(); ctx.arc(tx2, ty2, (13 - tr) * 1.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff9db'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'motionmax') {
      ctx.fillStyle = '#df5a3c'; ctx.font = '700 11px ui-monospace, monospace'; ctx.fillText('NEW · 2.0', sx + 22, sy + 34);
      ctx.fillStyle = '#1f2022'; ctx.font = 'italic 600 30px Georgia, serif'; ctx.fillText('Made to move.', sx + 22, sy + 76);
      ctx.font = '500 12px sans-serif'; ctx.fillStyle = '#5c5d60'; ctx.fillText('Every frame, eased and layered.', sx + 22, sy + 106);
      var gCard = ctx.createLinearGradient(sx + 278, sy + 36, sx + 412, sy + 132);
      gCard.addColorStop(0, '#f4b095'); gCard.addColorStop(1, '#df7656');
      ctx.fillStyle = gCard; roundRect(ctx, sx + 278, sy + 38, 128, 86, 10); ctx.fill();
    } else {
      // Ink-wash / mgstyles / Minest Card Harmonic Scope + Live Title Readout
      ctx.strokeStyle = useLight ? '#2b2d30' : '#74c0fc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var ix = 0; ix <= sw; ix += 6) {
        var iy = sy + sh * 0.62 - Math.sin(ix * 0.032 + t * 2.4) * 26 - Math.cos(ix * 0.07 - t * 1.6) * 12;
        if (ix === 0) ctx.moveTo(sx + ix, iy); else ctx.lineTo(sx + ix, iy);
      }
      ctx.stroke();
      ctx.fillStyle = useLight ? '#222428' : '#f1f3f5';
      ctx.font = '800 22px -apple-system, sans-serif';
      ctx.fillText(String(item.columnTitle || item.title).slice(0, 22), sx + 20, sy + 40);
    }
  }

  // =========================================================================
  // 3D Hardware Sub-Components: Fluted Knobs, Hex Jacks, Switches & Cables
  // =========================================================================
  function buildRotaryKnob(THREE, capHex, radius, height) {
    var g = new THREE.Group();
    var skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.08, radius * 1.14, height * 0.36, 28),
      new THREE.MeshStandardMaterial({ color: '#e6e4de', roughness: 0.45 })
    );
    skirt.rotation.x = Math.PI * 0.5;
    skirt.position.z = height * 0.18;

    var cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.03, height * 0.72, 28),
      new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.38, metalness: 0.05 })
    );
    cap.rotation.x = Math.PI * 0.5;
    cap.position.z = height * 0.58;
    cap.castShadow = true;

    var isDarkCap = /^#[1234]/.test(capHex);
    var ptr = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.15, radius * 0.68, 0.03),
      new THREE.MeshBasicMaterial({ color: isDarkCap ? '#f8f9fa' : '#212529' })
    );
    ptr.position.set(0, radius * 0.30, height * 0.95);

    var dial = new THREE.Group();
    dial.add(cap, ptr);
    g.add(skirt, dial);
    return { root: g, dial: dial, hitMesh: cap };
  }

  function buildHexJack(THREE) {
    var g = new THREE.Group();
    var nut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.05, 6),
      new THREE.MeshStandardMaterial({ color: '#dcdde0', metalness: 0.75, roughness: 0.28 })
    );
    nut.rotation.x = Math.PI * 0.5;
    nut.position.z = 0.025;
    var hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.048, 16),
      new THREE.MeshBasicMaterial({ color: '#111214' })
    );
    hole.position.z = 0.052;
    g.add(nut, hole);
    return g;
  }

  function buildToggleSwitch(THREE) {
    var g = new THREE.Group();
    var nut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.045, 6),
      new THREE.MeshStandardMaterial({ color: '#e2e3e6', metalness: 0.78, roughness: 0.25 })
    );
    nut.rotation.x = Math.PI * 0.5;
    nut.position.z = 0.022;

    var leverPivot = new THREE.Group();
    leverPivot.position.z = 0.04;
    var bat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.018, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: '#f4f5f7', metalness: 0.85, roughness: 0.18 })
    );
    bat.rotation.x = Math.PI * 0.5;
    bat.position.z = 0.11;
    bat.castShadow = true;
    leverPivot.add(bat);
    leverPivot.rotation.x = -0.36;
    g.add(nut, leverPivot);
    return { root: g, lever: leverPivot, hitMesh: bat };
  }

  function buildPatchCable(THREE, pStart, pEnd, cableHex) {
    var g = new THREE.Group();
    var mid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    var span = pStart.distanceTo(pEnd);
    // Natural Eurorack cable drape: arcs outward in +Z and bows slightly left/down!
    var bowX = span < 1.5 ? -0.42 : 0.0;
    var bowZ = Math.min(1.15, 0.42 + span * 0.16);
    var c1 = new THREE.Vector3(pStart.x, pStart.y, pStart.z + 0.26);
    var c2 = new THREE.Vector3(mid.x + bowX, mid.y - 0.06, Math.max(pStart.z, pEnd.z) + bowZ);
    var c3 = new THREE.Vector3(pEnd.x, pEnd.y, pEnd.z + 0.26);

    var curve = new THREE.CatmullRomCurve3([pStart, c1, c2, c3, pEnd]);
    var tubeGeo = new THREE.TubeGeometry(curve, 36, 0.046, 12, false);
    var totalIndices = tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count;
    var mat = new THREE.MeshStandardMaterial({ color: cableHex, roughness: 0.48, metalness: 0.02 });
    var tube = new THREE.Mesh(tubeGeo, mat);
    tube.castShadow = true;
    g.add(tube);

    // Molded cylindrical jack plugs at start & end
    var plugGeo = new THREE.CylinderGeometry(0.072, 0.062, 0.24, 16);
    plugGeo.rotateX(Math.PI * 0.5);
    var plugA = new THREE.Mesh(plugGeo, mat);
    plugA.position.copy(pStart).add(new THREE.Vector3(0, 0, 0.12));
    plugA.castShadow = true;
    var plugB = new THREE.Mesh(plugGeo, mat);
    plugB.position.copy(pEnd).add(new THREE.Vector3(0, 0, 0.12));
    plugB.castShadow = true;
    g.add(plugA, plugB);

    g.visible = false;
    return {
      group: g,
      tubeGeo: tubeGeo,
      totalIndices: totalIndices,
      plugB: plugB,
      setProgress: function (t) {
        t = clamp(t, 0, 1);
        if (t <= 0.01) {
          g.visible = false;
          return;
        }
        g.visible = true;
        var count = Math.floor((totalIndices * t) / 3) * 3;
        tubeGeo.setDrawRange(0, Math.max(3, count));
        plugB.visible = t > 0.90;
      }
    };
  }

  // =========================================================================
  // Master 1U CLI Console Header & Full Cabinet Builder
  // =========================================================================
  function buildMasterHeader(THREE, cabinetW, topY, leftX) {
    var g = new THREE.Group();
    g.position.set(0, topY, 0);

    var W = 1024, H = 200;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var tex = setTexSRGB(THREE, new THREE.CanvasTexture(cv));

    var panel = new THREE.Mesh(
      new THREE.BoxGeometry(cabinetW, 1.38, 0.12),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.15 })
    );
    panel.receiveShadow = true;
    g.add(panel);

    // Master CV Output Jack at bottom-left of header (x relative to center)
    var outJackPos = new THREE.Vector3(leftX + 0.34, topY - 0.44, 0.065);
    var outJack = buildHexJack(THREE);
    outJack.position.set(leftX + 0.34, -0.44, 0.06);
    g.add(outJack);

    // Far-right Large Coral Master Encoder Knob + Toggle Switch
    var enc = buildRotaryKnob(THREE, '#e3775b', 0.34, 0.24);
    enc.root.position.set(-leftX - 0.95, 0.04, 0.06);
    enc.dial.rotation.z = 0.2;
    g.add(enc.root);

    var sw = buildToggleSwitch(THREE);
    sw.root.position.set(-leftX - 0.34, 0.22, 0.06);
    g.add(sw.root);

    function paintHeader(activeItem, patchedCount, totalCount, animT) {
      ctx.fillStyle = '#232426';
      ctx.fillRect(0, 0, W, H);
      // Orange silk-screen bar on left
      ctx.fillStyle = '#df5a3c';
      roundRect(ctx, 20, 96, 56, 6, 3); ctx.fill();
      ctx.fillStyle = '#f1f3f5';
      ctx.beginPath(); ctx.arc(48, 64, 7, 0, Math.PI * 2); ctx.fill();

      // Recessed wide OLED CLI window
      var sx = 98, sy = 22, sw = W - 260, sh = H - 44;
      ctx.fillStyle = '#141517';
      roundRect(ctx, sx, sy, sw, sh, 10); ctx.fill();
      ctx.strokeStyle = '#383a3f'; ctx.lineWidth = 3;
      roundRect(ctx, sx, sy, sw, sh, 10); ctx.stroke();

      ctx.fillStyle = '#e26a48';
      ctx.beginPath(); ctx.arc(sx + 22, sy + 28, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a3a7b0';
      ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(R.useDemo ? 'claude code · fable 5.2' : 'minest rack · patchbay 5.2', sx + 38, sy + 35);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#c8ccd4';
      ctx.fillText(pad2(patchedCount) + ' / ' + pad2(totalCount), sx + sw - 22, sy + 35);
      ctx.textAlign = 'left';

      var curSlug = activeItem ? activeItem.slug : 'module';
      ctx.fillStyle = '#6ee787';
      ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      if (patchedCount > 0) {
        ctx.fillText('✓ patched · ' + pad2(patchedCount) + '/' + pad2(totalCount), sx + 22, sy + 82);
      }
      var cmd = '> /add ' + curSlug;
      ctx.fillStyle = '#f8f9fa';
      ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(cmd, sx + 22, sy + 126);
      if (Math.floor(animT * 4) % 2 === 0) {
        ctx.fillStyle = '#e26a48';
        ctx.fillRect(sx + 28 + cmd.length * 16.8, sy + 101, 14, 29);
      }
      tex.needsUpdate = true;
    }

    paintHeader(R.items[0], 0, R.items.length, 0);
    return { group: g, outJackPos: outJackPos, paint: paintHeader, encoder: enc };
  }

  function disposeScene() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (gestureCleanup) { gestureCleanup(); gestureCleanup = null; }
    if (R.renderer) {
      try { R.renderer.dispose(); } catch (e) {}
      R.renderer = null;
    }
    R.scene = R.camera = R.sunLight = R.headerConsole = null;
    R.slots = [];
    R.knobPickables = [];
    R.togglePickables = [];
    R.screenPickables = [];
    blankPlateTex = null;
  }

  function mountEurorack(THREE) {
    disposeScene();
    if (!stageHost) return;
    stageHost.innerHTML = '';

    R.vw = stageHost.clientWidth || window.innerWidth || 393;
    R.vh = stageHost.clientHeight || window.innerHeight || 852;

    var n = R.items.length;
    R.rowsPerCol = n <= 6 ? Math.max(2, Math.min(6, n)) : 6;
    R.numCols = Math.max(2, Math.ceil(n / R.rowsPerCol));

    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(R.vw, R.vh, false);
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'mer-canvas';
    stageHost.appendChild(renderer.domElement);
    R.renderer = renderer;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfaeb4');
    R.scene = scene;

    var aspect = R.vw / Math.max(1, R.vh);
    var camera = new THREE.PerspectiveCamera(aspect < 0.72 ? 42 : 35, aspect, 0.4, 60);
    R.camera = camera;

    scene.add(new THREE.HemisphereLight('#fff8f4', '#b8949a', 0.92));
    var sun = new THREE.DirectionalLight('#fff5e8', 0.78);
    sun.position.set(-2.5, 4.5, 6.8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 25;
    sun.shadow.camera.left = -6.5;
    sun.shadow.camera.right = 6.5;
    sun.shadow.camera.top = 6.5;
    sun.shadow.camera.bottom = -6.5;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    scene.add(sun.target);
    R.sunLight = sun;

    var stepX = MOD_W + COL_GAP;
    var stepY = MOD_H + RAIL_H;
    var cabinetW = R.numCols * stepX - COL_GAP;
    var leftX = -cabinetW * 0.5;
    var col0X = leftX + MOD_W * 0.5;
    var topHeaderY = 0.85 * stepY;

    // Soft pastel studio backdrop wall
    var wall = new THREE.Mesh(
      new THREE.PlaneGeometry(cabinetW + 30, R.rowsPerCol * stepY + 28),
      new THREE.MeshBasicMaterial({ color: '#e2b4b9' })
    );
    wall.position.set(0, -R.rowsPerCol * stepY * 0.45, -0.8);
    scene.add(wall);

    // Cabinet Backing & Off-White Perforated Eurorack Horizontal Rails (#f4f3ee)
    var totalCabH = (R.rowsPerCol + 1) * stepY + 0.4;
    var centerCabY = topHeaderY - totalCabH * 0.5 + 0.85;
    var backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(cabinetW + 0.24, totalCabH, 0.22),
      new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.65 })
    );
    backBoard.position.set(0, centerCabY, -0.14);
    scene.add(backBoard);

    // Rail texture with precision M3 screw holes
    var rcv = document.createElement('canvas'); rcv.width = 512; rcv.height = 36;
    var rctx = rcv.getContext('2d');
    rctx.fillStyle = '#f4f3ee'; rctx.fillRect(0, 0, 512, 36);
    rctx.fillStyle = '#58595c';
    for (var hx = 8; hx < 512; hx += 16) {
      rctx.beginPath(); rctx.arc(hx, 18, 2.3, 0, Math.PI * 2); rctx.fill();
    }
    var railTex = new THREE.CanvasTexture(rcv);
    railTex.wrapS = THREE.RepeatWrapping;
    railTex.repeat.set(R.numCols * 2, 1);
    setTexSRGB(THREE, railTex);
    var railMat = new THREE.MeshStandardMaterial({ map: railTex, roughness: 0.48 });

    for (var rr = -1; rr <= R.rowsPerCol; rr++) {
      var ry = rr === -1 ? (topHeaderY + 0.80) : (-rr * stepY + MOD_H * 0.5 + RAIL_H * 0.5);
      var rail = new THREE.Mesh(new THREE.BoxGeometry(cabinetW + 0.20, RAIL_H, 0.16), railMat);
      rail.position.set(0, ry, 0.01);
      rail.receiveShadow = true;
      scene.add(rail);
    }

    // Oak Wooden End-Cheeks + Black Tapered Rubber Feet!
    var cheekMat = new THREE.MeshStandardMaterial({ map: getWoodCheekTexture(THREE), roughness: 0.58 });
    var footMat = new THREE.MeshStandardMaterial({ color: '#232427', roughness: 0.7 });
    [-1, 1].forEach(function (side) {
      var cx = side * (cabinetW * 0.5 + 0.24);
      var cheek = new THREE.Mesh(new THREE.BoxGeometry(0.32, totalCabH + 0.26, 0.52), cheekMat);
      cheek.position.set(cx, centerCabY, -0.04);
      cheek.castShadow = true;
      scene.add(cheek);

      var foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 18), footMat);
      foot.position.set(cx, centerCabY - totalCabH * 0.5 - 0.26, -0.04);
      scene.add(foot);
    });

    // Top Master 1U CLI Console
    R.headerConsole = buildMasterHeader(THREE, cabinetW, topHeaderY, leftX);
    scene.add(R.headerConsole.group);

    // Build Boustrophedon (Snake-Order) Grid Coordinates for all Cols x Rows!
    var totalCells = R.numCols * R.rowsPerCol;
    var blankMat = new THREE.MeshStandardMaterial({
      map: getBlankAluminumTexture(THREE),
      roughness: 0.36,
      metalness: 0.32
    });

    var prevOutPos = R.headerConsole.outJackPos;

    for (var sIdx = 0; sIdx < totalCells; sIdx++) {
      var col = Math.floor(sIdx / R.rowsPerCol);
      var inCol = sIdx % R.rowsPerCol;
      // Snake order: even columns go TOP -> DOWN (0..5), odd columns go BOTTOM -> UP (5..0)!
      var row = (col % 2 === 0) ? inCol : (R.rowsPerCol - 1 - inCol);
      var sx = col0X + col * stepX;
      var sy = -row * stepY;

      if (sIdx >= R.items.length) {
        // Pure static Brushed-Aluminum Blank Filler Plate for unused rack bays
        var filler = new THREE.Mesh(new THREE.BoxGeometry(MOD_W, MOD_H, 0.08), blankMat);
        filler.position.set(sx, sy, 0);
        filler.receiveShadow = true;
        scene.add(filler);
        continue;
      }

      var slotObj = createModuleSlot(THREE, R.items[sIdx], sIdx, sx, sy, blankMat, prevOutPos);
      scene.add(slotObj.root);
      scene.add(slotObj.cable.group);
      R.slots.push(slotObj);
      prevOutPos = slotObj.outJackWorld;
    }

    R.activeIdx = clamp(R.activeIdx, 0, Math.max(0, R.slots.length - 1));
    focusCameraOnSlot(R.activeIdx, true);
    triggerSlotPatch(R.activeIdx, true);
    bindGestures(THREE, renderer.domElement);
    R.lastTs = 0;
    rafId = requestAnimationFrame(function (ts) { tick(THREE, ts); });
  }

  function createModuleSlot(THREE, item, idx, sx, sy, blankMat, prevOutPos) {
    var root = new THREE.Group();
    root.position.set(sx, sy, 0);

    // 1) Brushed Aluminum Blank Plate (visible before module snaps in!)
    var blankMesh = new THREE.Mesh(new THREE.BoxGeometry(MOD_W, MOD_H, 0.08), blankMat);
    blankMesh.receiveShadow = true;
    root.add(blankMesh);

    // 2) Active Synth Module Group (flips in smoothly on X-axis when patched!)
    var modGroup = new THREE.Group();
    modGroup.visible = false;
    root.add(modGroup);

    var W = 680, H = 392;
    var faceCv = document.createElement('canvas');
    faceCv.width = W; faceCv.height = H;
    var faceCtx = faceCv.getContext('2d');
    var faceTex = setTexSRGB(THREE, new THREE.CanvasTexture(faceCv));

    var faceMesh = new THREE.Mesh(
      new THREE.BoxGeometry(MOD_W, MOD_H, 0.09),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.52, metalness: 0.06 })
    );
    faceMesh.receiveShadow = true;
    modGroup.add(faceMesh);

    var th = FACE_THEMES[item.theme % FACE_THEMES.length];

    // Input Hex Jack (top-left) & Output Hex Jack (bottom-left)
    var inJackLocal = new THREE.Vector3(-MOD_W * 0.5 + 0.30, MOD_H * 0.5 - 0.14, 0.045);
    var outJackLocal = new THREE.Vector3(-MOD_W * 0.5 + 0.30, -MOD_H * 0.5 + 0.15, 0.045);
    var inJack = buildHexJack(THREE);
    inJack.position.copy(inJackLocal);
    var outJack = buildHexJack(THREE);
    outJack.position.copy(outJackLocal);
    modGroup.add(inJack, outJack);

    // 3 Tactile 3D Rotary Knobs + 1 Chrome Toggle Switch on right third!
    var k1 = buildRotaryKnob(THREE, th.k1, 0.22, 0.18);
    k1.root.position.set(MOD_W * 0.5 - 0.86, 0.08, 0.045);
    var k2 = buildRotaryKnob(THREE, th.k2, 0.22, 0.18);
    k2.root.position.set(MOD_W * 0.5 - 0.39, 0.08, 0.045);
    var k3 = buildRotaryKnob(THREE, th.k3, 0.145, 0.15);
    k3.root.position.set(MOD_W * 0.5 - 0.39, -0.46, 0.045);
    modGroup.add(k1.root, k2.root, k3.root);

    var sw = buildToggleSwitch(THREE);
    sw.root.position.set(MOD_W * 0.5 - 0.86, -0.46, 0.045);
    modGroup.add(sw.root);

    // 3D Silicone Patch Cable from prevOutPos -> this module's Input Jack!
    var inWorld = new THREE.Vector3(sx + inJackLocal.x, sy + inJackLocal.y, 0.055);
    var outWorld = new THREE.Vector3(sx + outJackLocal.x, sy + outJackLocal.y, 0.055);
    var cableColor = item.cable || th.cable;
    var cable = buildPatchCable(THREE, prevOutPos, inWorld, cableColor);

    var slotState = {
      idx: idx,
      item: item,
      sx: sx,
      sy: sy,
      root: root,
      blankMesh: blankMesh,
      modGroup: modGroup,
      faceMesh: faceMesh,
      faceCv: faceCv,
      faceCtx: faceCtx,
      faceTex: faceTex,
      knobs: [k1, k2, k3],
      targetKnobAngles: [0.45 - (idx % 3) * 0.35, -0.55 + (idx % 4) * 0.32, 0.15],
      knobVal: 0.55,
      toggle: sw,
      invertMode: false,
      cable: cable,
      inJackWorld: inWorld,
      outJackWorld: outWorld,
      loadedImg: null,
      phase: 'blank', // 'blank' | 'standby' | 'boot' | 'patched'
      patchStartTs: -1,
      lastDrawTs: 0
    };

    // Register interactive 3D raycast targets
    [k1, k2, k3].forEach(function (kn, ki) {
      kn.hitMesh.userData = { slot: slotState, knobIdx: ki };
      R.knobPickables.push(kn.hitMesh);
    });
    sw.hitMesh.userData = { slot: slotState };
    R.togglePickables.push(sw.hitMesh);
    faceMesh.userData = { slot: slotState, isModule: true };
    blankMesh.userData = { slot: slotState, isBlank: true };
    R.screenPickables.push(faceMesh, blankMesh);

    // Load async card cover photo via shared MinestBoardBridge cache if available
    var cachedIm = window.MinestBoardBridge && window.MinestBoardBridge.getCachedCover(item);
    if (cachedIm) {
      slotState.loadedImg = cachedIm;
    } else if (window.MinestBoardBridge && (item.thumb || item.asset)) {
      window.MinestBoardBridge.loadCover(item, function (im) {
        slotState.loadedImg = im;
        slotState.lastDrawTs = 0;
      });
    } else if (item.thumb) {
      var im0 = new Image();
      if (!/^data:|^blob:/i.test(item.thumb)) im0.crossOrigin = 'anonymous';
      im0.onload = function () { slotState.loadedImg = im0; slotState.lastDrawTs = 0; };
      im0.src = item.thumb;
    }

    return slotState;
  }

  function focusCameraOnSlot(idx, instant) {
    if (!R.slots.length) return;
    idx = clamp(idx, 0, R.slots.length - 1);
    var sl = R.slots[idx];
    var aspect = R.vw / Math.max(1, R.vh);

    if (R.overview) {
      var stepX = MOD_W + COL_GAP;
      var stepY = MOD_H + RAIL_H;
      R.targetCamX = 0;
      R.targetCamY = -(R.rowsPerCol - 1) * stepY * 0.42;
      var spanW = R.numCols * stepX + 1.2;
      var spanH = (R.rowsPerCol + 1.2) * stepY + 1.2;
      R.targetCamZ = Math.max(spanH * 1.15, (spanW / Math.max(0.45, aspect)) * 0.92);
    } else {
      // Frame active module cleanly (and on Slot 0 show Top Master CLI Console right above it!)
      R.targetCamX = sl.sx;
      R.targetCamY = idx === 0 ? (sl.sy + 0.62) : sl.sy;
      R.targetCamZ = aspect < 0.72 ? 6.55 : 5.45;
    }

    if (instant) {
      R.camX = R.targetCamX;
      R.camY = R.targetCamY;
      R.camZ = R.targetCamZ;
    }
  }

  function triggerSlotPatch(idx, patchPriorInstantly) {
    if (!R.slots.length) return;
    idx = clamp(idx, 0, R.slots.length - 1);
    R.activeIdx = idx;
    focusCameraOnSlot(idx, false);

    var now = performance.now();
    // Ensure earlier daisy-chained slots up to idx-1 are already patched so the signal chain is continuous!
    if (patchPriorInstantly) {
      for (var i = 0; i < idx; i++) {
        var ps = R.slots[i];
        ps.phase = 'patched';
        ps.patchStartTs = now - 3000;
        ps.blankMesh.visible = false;
        ps.modGroup.visible = true;
        ps.modGroup.rotation.x = 0;
        ps.cable.setProgress(1);
      }
    }

    var cur = R.slots[idx];
    cur.phase = 'standby';
    cur.patchStartTs = now;
    syncBottomBar();
  }

  function tick(THREE, ts) {
    if (!overlay || !R.renderer || !R.scene || !R.camera) return;
    var dt = R.lastTs ? Math.min(0.05, (ts - R.lastTs) / 1000) : 1 / 60;
    R.lastTs = ts;
    var d60 = dt * 60;
    var animSec = ts * 0.001;

    // Auto-Patch Tour: walks the boustrophedon rack patching one module every 2.05s!
    if (R.autoPatch && R.slots.length > 1) {
      R.autoTimer += dt;
      if (R.autoTimer > 2.05) {
        R.autoTimer = 0;
        var next = R.activeIdx + 1;
        if (next >= R.slots.length) {
          // Reset rack to brushed-aluminum blanks and start fresh!
          R.slots.forEach(function (s) {
            s.phase = 'blank';
            s.patchStartTs = -1;
            s.blankMesh.visible = true;
            s.blankMesh.rotation.x = 0;
            s.modGroup.visible = false;
            s.cable.setProgress(0);
          });
          next = 0;
        }
        triggerSlotPatch(next, true);
      }
    }

    // Smooth damped studio camera glide
    R.camX += (R.targetCamX - R.camX) * (1 - Math.pow(0.84, d60));
    R.camY += (R.targetCamY - R.camY) * (1 - Math.pow(0.84, d60));
    R.camZ += (R.targetCamZ - R.camZ) * (1 - Math.pow(0.84, d60));
    R.camera.position.set(R.camX + R.tiltX * 0.55, R.camY + R.tiltY * 0.45, R.camZ);
    R.camera.lookAt(R.camX, R.camY, 0);

    if (R.sunLight) {
      R.sunLight.position.set(R.camX - 2.2, R.camY + 3.6, 6.2);
      R.sunLight.target.position.set(R.camX, R.camY, 0);
      R.sunLight.target.updateMatrixWorld();
    }

    var patchedTotal = 0;
    R.slots.forEach(function (sl) {
      if (sl.patchStartTs < 0) return;
      var el = (ts - sl.patchStartTs) / 1000;

      // 1) 0.00s..0.28s: Blank brushed-aluminum plate flips away & Synth Module snaps in!
      if (el < 0.14) {
        sl.blankMesh.visible = true;
        sl.blankMesh.rotation.x = (el / 0.14) * (Math.PI * 0.5);
        sl.modGroup.visible = false;
      } else if (el < 0.30) {
        sl.blankMesh.visible = false;
        sl.modGroup.visible = true;
        sl.modGroup.rotation.x = -(1 - (el - 0.14) / 0.16) * (Math.PI * 0.45);
      } else {
        sl.blankMesh.visible = false;
        sl.modGroup.visible = true;
        sl.modGroup.rotation.x = 0;
      }

      // 2) 0.22s..0.58s: 3D Silicone Patch Cable arcs out & plugs into Input Jack!
      var cProg = clamp((el - 0.22) / 0.36, 0, 1);
      sl.cable.setProgress(smoothstep(0, 1, cProg));

      // 3) Lifecycle phase: standby -> boot (0.50..0.98s) -> patched (0.98s+)
      var bootPct = 0;
      if (el < 0.50) {
        sl.phase = 'standby';
      } else if (el < 0.98) {
        sl.phase = 'boot';
        bootPct = clamp((el - 0.50) / 0.48, 0, 1);
      } else {
        sl.phase = 'patched';
        patchedTotal++;
      }

      // Smoothly twist 3D rotary knobs to calibrated positions once plugged in
      if (el > 0.45) {
        sl.knobs.forEach(function (kn, ki) {
          kn.dial.rotation.z += (sl.targetKnobAngles[ki] - kn.dial.rotation.z) * (1 - Math.pow(0.84, d60));
        });
      }

      // Throttle canvas texture redraws for offscreen/distant slots to keep 60fps silky smooth!
      var dist = Math.hypot(sl.sx - R.camX, sl.sy - R.camY);
      var interval = dist < 4.8 ? 30 : (R.overview ? 95 : 250);
      if (ts - sl.lastDrawTs >= interval || el < 1.15) {
        sl.lastDrawTs = ts;
        drawModuleFaceplate(
          sl.faceCtx, sl.faceCv.width, sl.faceCv.height,
          sl.item, sl.idx + 1, sl.phase, bootPct, animSec,
          sl.knobVal, sl.invertMode, sl.loadedImg
        );
        sl.faceTex.needsUpdate = true;
      }
    });

    if (R.headerConsole) {
      R.headerConsole.encoder.dial.rotation.z = Math.sin(animSec * 1.4) * 0.35;
      var curItem = R.slots[R.activeIdx] ? R.slots[R.activeIdx].item : null;
      R.headerConsole.paint(curItem, patchedTotal, R.slots.length, animSec);
    }

    R.renderer.render(R.scene, R.camera);
    rafId = requestAnimationFrame(function (tNext) { tick(THREE, tNext); });
  }

  // =========================================================================
  // Interactive Raycasted 3D Knobs, Toggle Switches, Pan & Zoom
  // =========================================================================
  function bindGestures(THREE, el) {
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var down = false, sx = 0, sy = 0, lx = 0, ly = 0, moved = 0;
    var activeKnob = null; // { slot, knobIdx, startAngle, startVal }

    function setNDC(e) {
      var rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    }

    el.addEventListener('pointerdown', function (e) {
      down = true;
      sx = lx = e.clientX;
      sy = ly = e.clientY;
      moved = 0;
      activeKnob = null;

      if (!R.camera) return;
      setNDC(e);
      raycaster.setFromCamera(pointer, R.camera);
      var khits = raycaster.intersectObjects(R.knobPickables, false);
      if (khits.length > 0) {
        var ud = khits[0].object.userData;
        if (ud && ud.slot) {
          activeKnob = {
            slot: ud.slot,
            knobIdx: ud.knobIdx,
            startAng: ud.slot.targetKnobAngles[ud.knobIdx],
            startVal: ud.slot.knobVal
          };
          R.autoPatch = false;
          syncHudButtons();
          haptic('selection');
        }
      }
    });

    function onMove(e) {
      var rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        R.tiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
        R.tiltY = ((e.clientY - rect.top) / rect.height - 0.5) * -0.45;
      }
      if (!down) return;
      var dx = e.clientX - lx;
      var dy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      moved += Math.hypot(dx, dy);

      if (activeKnob) {
        // Turn the 3D rotary knob & modulate live OLED waveform speed/intensity!
        var delta = (-dy + dx) * 0.014;
        activeKnob.slot.targetKnobAngles[activeKnob.knobIdx] = clamp(activeKnob.startAng - (-dy + dx) * 0.018, -2.1, 2.1);
        activeKnob.slot.knobVal = clamp(activeKnob.startVal + delta * 0.5, 0.1, 1.5);
        activeKnob.slot.lastDrawTs = 0;
      } else if (moved > 8) {
        R.autoPatch = false;
        syncHudButtons();
        var panScale = R.camZ * 0.0016;
        R.targetCamX -= dx * panScale;
        R.targetCamY += dy * panScale;
      }
    }

    function onUp(e) {
      if (!down) return;
      down = false;
      if (activeKnob) {
        activeKnob = null;
        return;
      }
      if (moved < 9 && R.camera) {
        setNDC(e);
        raycaster.setFromCamera(pointer, R.camera);

        // 1) Check 3D Toggle Switch click!
        var thits = raycaster.intersectObjects(R.togglePickables, false);
        if (thits.length > 0 && thits[0].object.userData.slot) {
          var tSlot = thits[0].object.userData.slot;
          tSlot.invertMode = !tSlot.invertMode;
          tSlot.toggle.lever.rotation.x = tSlot.invertMode ? 0.36 : -0.36;
          tSlot.lastDrawTs = 0;
          haptic('medium');
          return;
        }

        // 2) Check Module / Blank Plate click!
        var mhits = raycaster.intersectObjects(R.screenPickables, false);
        if (mhits.length > 0 && mhits[0].object.userData.slot) {
          var clickedSlot = mhits[0].object.userData.slot;
          R.autoPatch = false;
          syncHudButtons();
          if (clickedSlot.idx !== R.activeIdx || clickedSlot.phase === 'blank') {
            R.overview = false;
            syncHudButtons();
            haptic('selection');
            triggerSlotPatch(clickedSlot.idx, true);
          } else if (clickedSlot.item.cardId) {
            openHostCard(clickedSlot.item);
          } else {
            // Replay patch + boot animation on tap!
            haptic('light');
            triggerSlotPatch(clickedSlot.idx, false);
          }
        }
      }
    }

    var wheelLock = 0;
    function onWheel(e) {
      e.preventDefault();
      var now = performance.now();
      if (now - wheelLock < 260) return;
      var delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 12) return;
      wheelLock = now;
      R.autoPatch = false;
      R.overview = false;
      syncHudButtons();
      var ni = clamp(R.activeIdx + (delta > 0 ? 1 : -1), 0, R.slots.length - 1);
      if (ni !== R.activeIdx) {
        haptic('selection');
        triggerSlotPatch(ni, true);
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
  // HUD & 7-Mode Switcher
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
      b.className = 'mhc-seg-btn' + (m[0] === 'eurorack' ? ' on' : '');
      b.setAttribute('aria-selected', String(m[0] === 'eurorack'));
      b.textContent = m[1];
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (m[0] === 'eurorack') return;
        var dm = R.useDemo;
        close(true);
        if (m[0] === 'helix' && window.MinestHelixCards) window.MinestHelixCards.open({ demo: dm });
        else if (m[0] === 'prism' && window.MinestPrismCards) window.MinestPrismCards.open({ demo: dm });
        else if (m[0] === 'archive' && window.MinestArchiveCards) window.MinestArchiveCards.open({ demo: dm });
        else if (m[0] === 'blueprint' && window.MinestBlueprintCards) window.MinestBlueprintCards.open({ demo: dm });
        else if (m[0] === 'globes' && window.MinestGlobesCards) window.MinestGlobesCards.open({ demo: dm });
        else if (m[0] === 'popbook' && window.MinestPopbookCards) window.MinestPopbookCards.open({ demo: dm });
      });
      wrap.appendChild(b);
    });
    setTimeout(function () {
      var onBtn = wrap.querySelector('.mhc-seg-btn.on');
      if (onBtn && onBtn.scrollIntoView) {
        try { onBtn.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
      }
    }, 30);
    return wrap;
  }

  function syncHudButtons() {
    if (hudTourBtn) hudTourBtn.textContent = R.autoPatch ? '❚❚ Patch' : '▶ Patch';
    if (hudZoomBtn) hudZoomBtn.textContent = R.overview ? 'Focus' : 'Wall';
  }

  function syncBottomBar() {
    if (!bottomBar) return;
    var cur = R.items[R.activeIdx];
    bottomBar.innerHTML = '';

    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'mer-pill-btn';
    prevBtn.textContent = '‹';
    prevBtn.disabled = R.activeIdx <= 0;
    prevBtn.onclick = function () {
      R.autoPatch = false; R.overview = false; syncHudButtons();
      if (R.activeIdx > 0) triggerSlotPatch(R.activeIdx - 1, true);
    };

    var patchBtn = document.createElement('button');
    patchBtn.type = 'button';
    patchBtn.className = 'mer-pill-btn mer-pill-cli';
    patchBtn.innerHTML = '<span class="mer-dot"></span><span>/add ' +
      plain(cur ? cur.slug : 'module').slice(0, 14) + ' · ' +
      pad2(R.activeIdx + 1) + '/' + pad2(Math.max(1, R.items.length)) + '</span>';
    patchBtn.title = 'Re-patch current module (or drag 3D knobs to modulate!)';
    patchBtn.onclick = function () {
      haptic('medium');
      triggerSlotPatch(R.activeIdx, false);
    };

    bottomBar.appendChild(prevBtn);
    bottomBar.appendChild(patchBtn);

    if (cur && cur.cardId) {
      var openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'mer-pill-btn mer-pill-open';
      openBtn.textContent = 'Card ›';
      openBtn.onclick = function () { openHostCard(cur); };
      bottomBar.appendChild(openBtn);
    }

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'mer-pill-btn';
    nextBtn.textContent = '›';
    nextBtn.disabled = R.activeIdx >= R.items.length - 1;
    nextBtn.onclick = function () {
      R.autoPatch = false; R.overview = false; syncHudButtons();
      if (R.activeIdx < R.items.length - 1) triggerSlotPatch(R.activeIdx + 1, true);
    };
    bottomBar.appendChild(nextBtn);
  }

  function rebuildRack() {
    R.items = collectItems();
    R.activeIdx = clamp(R.activeIdx, 0, Math.max(0, R.items.length - 1));
    if (hudSourceBtn) {
      if (R.useDemo) {
        hudSourceBtn.textContent = 'Demo · ' + R.items.length;
      } else if (window.MinestBoardBridge) {
        var info = window.MinestBoardBridge.collectCards(R.scopeListId);
        hudSourceBtn.textContent = info.cards.length ? info.label : ('Board · ' + R.items.length);
      } else {
        hudSourceBtn.textContent = 'Board · ' + R.items.length;
      }
    }
    ensureThree(function (THREE) {
      if (!overlay) return;
      mountEurorack(THREE);
    });
  }

  function onResize() {
    if (!overlay || !R.renderer || !R.camera || !stageHost) return;
    R.vw = stageHost.clientWidth || window.innerWidth || 393;
    R.vh = stageHost.clientHeight || window.innerHeight || 852;
    var aspect = R.vw / Math.max(1, R.vh);
    R.camera.aspect = aspect;
    R.camera.fov = aspect < 0.72 ? 42 : 35;
    R.camera.updateProjectionMatrix();
    R.renderer.setSize(R.vw, R.vh, false);
    focusCameraOnSlot(R.activeIdx, false);
  }

  function onKey(e) {
    if (!overlay || document.documentElement.classList.contains('mhc-modal-above')) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      close();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      R.autoPatch = false; R.overview = false; syncHudButtons();
      if (R.activeIdx < R.slots.length - 1) triggerSlotPatch(R.activeIdx + 1, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      R.autoPatch = false; R.overview = false; syncHudButtons();
      if (R.activeIdx > 0) triggerSlotPatch(R.activeIdx - 1, true);
    } else if (e.key === ' ') {
      e.preventDefault();
      R.overview = !R.overview;
      syncHudButtons();
      focusCameraOnSlot(R.activeIdx, false);
    }
  }

  function checkModal() {
    if (!overlay) return;
    var mo = !!document.querySelector('#root .fixed.inset-0.z-50, #root [role="dialog"], .mn-cardsheet');
    if (mo !== wasModalOpen) {
      wasModalOpen = mo;
      document.documentElement.classList.toggle('mhc-modal-above', mo);
      if (!mo) rebuildRack();
    }
  }

  function open(opts) {
    if (overlay) return;
    if (window.MinestHelixCards && window.MinestHelixCards.isOpen()) window.MinestHelixCards.close(true);
    if (window.MinestPrismCards && window.MinestPrismCards.isOpen()) window.MinestPrismCards.close(true);
    if (window.MinestArchiveCards && window.MinestArchiveCards.isOpen()) window.MinestArchiveCards.close(true);
    if (window.MinestBlueprintCards && window.MinestBlueprintCards.isOpen()) window.MinestBlueprintCards.close(true);
    if (window.MinestGlobesCards && window.MinestGlobesCards.isOpen()) window.MinestGlobesCards.close(true);
    if (window.MinestPopbookCards && window.MinestPopbookCards.isOpen()) window.MinestPopbookCards.close(true);

    opts = opts || {};
    try {
      var df = document.querySelector('[data-duo-full]');
      if (df && df.offsetParent !== null) df.click();
    } catch (e) {}

    R.useDemo = opts.demo != null ? !!opts.demo : false;
    R.autoPatch = opts.tour != null ? !!opts.tour : true;
    R.overview = !!opts.overview;
    R.autoTimer = 0;
    R.activeIdx = opts.index || 0;
    wasModalOpen = false;
    priorFocus = document.activeElement;

    overlay = document.createElement('section');
    overlay.className = 'mhc-overlay mer-root';
    overlay.setAttribute('role', 'region');
    overlay.setAttribute('aria-label', 'Rack 3D Modular Synth Patchbay Cards');

    stageHost = document.createElement('div');
    stageHost.className = 'mer-stage';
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
          useDemo: R.useDemo,
          scopeListId: R.scopeListId,
          onChange: function (st) {
            R.useDemo = st.useDemo;
            R.scopeListId = st.scopeListId;
            R.activeIdx = 0;
            R.autoTimer = 0;
            rebuildRack();
          }
        });
        return;
      }
      R.useDemo = !R.useDemo;
      R.activeIdx = 0;
      R.autoTimer = 0;
      haptic('light');
      rebuildRack();
    };
    leftG.appendChild(hudSourceBtn);

    var rightG = document.createElement('div');
    rightG.className = 'mhc-hud-group';

    hudZoomBtn = document.createElement('button');
    hudZoomBtn.type = 'button';
    hudZoomBtn.className = 'mhc-pill-btn';
    hudZoomBtn.title = 'Toggle full Eurorack wall overview vs close-up';
    hudZoomBtn.onclick = function () {
      R.overview = !R.overview;
      syncHudButtons();
      focusCameraOnSlot(R.activeIdx, false);
      haptic('selection');
    };

    hudTourBtn = document.createElement('button');
    hudTourBtn.type = 'button';
    hudTourBtn.className = 'mhc-pill-btn';
    hudTourBtn.title = 'Toggle automatic daisy-chain patching sequence';
    hudTourBtn.onclick = function () {
      R.autoPatch = !R.autoPatch;
      R.autoTimer = 0;
      syncHudButtons();
      haptic('selection');
    };
    syncHudButtons();

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mhc-pill-btn mhc-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close Rack');
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.onclick = function () { close(); };

    rightG.appendChild(hudZoomBtn);
    rightG.appendChild(hudTourBtn);
    rightG.appendChild(closeBtn);

    hud.appendChild(leftG);
    hud.appendChild(buildModeSwitchPill());
    hud.appendChild(rightG);
    overlay.appendChild(hud);

    bottomBar = document.createElement('div');
    bottomBar.className = 'mer-bottom-bar';
    overlay.appendChild(bottomBar);

    document.body.appendChild(overlay);
    document.documentElement.classList.add('mhc-open');

    rebuildRack();

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey, true);
    modalTimer = setInterval(checkModal, 180);
    if (window.MinestBoardBridge) {
      unsubBridge = window.MinestBoardBridge.subscribe(function () {
        if (!overlay || R.useDemo) return;
        rebuildRack();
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
    overlay = stageHost = hudSourceBtn = hudTourBtn = hudZoomBtn = bottomBar = null;
    if (immediate) el.remove();
    else {
      el.classList.remove('mhc-entered');
      el.classList.add('mhc-closing');
      setTimeout(function () { el.remove(); }, 220);
    }
    haptic('light');
    if (priorFocus && priorFocus.focus) { try { priorFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.MinestEurorackCards = {
    open: open,
    close: close,
    toggle: function (o) { if (overlay) close(); else open(o); },
    patchSlot: function (i) { triggerSlotPatch(i, true); },
    isOpen: function () { return !!overlay; },
    state: function () {
      return { open: !!overlay, activeIdx: R.activeIdx, count: R.slots.length, demo: R.useDemo, overview: R.overview, autoPatch: R.autoPatch };
    },
    version: '1.0.0'
  };
})();
