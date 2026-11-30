/* Minest · 魔法阶梯塔 — Classical Old-Master Impasto Oil Portrait Engine (1:1 Film-Grade Upgrade).
   Replaces flat vector/cartoon faces with Rembrandt/Velázquez chiaroscuro oil portraiture:
   - Sculpted anatomical planes: brow ridge, recessed orbital sockets, radial fibrous irises, tear-duct catchlights,
     three-plane nose bridge & nostrils, philtrum, modelled vermilion lips, cheekbones, nasolabial folds & jawline shadow.
   - Multi-pass painterly impasto brushwork on velvet/brocade robes, lace/ruff collars, metallic armor & hair strands.
   - Woven linen canvas grain, aged craquelure network, warm amber gallery varnish & deep vignette. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  function rng(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rgb(hex) {
    var n = parseInt(String(hex || '#886644').replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, k, alpha) {
    var c = rgb(hex), f = function (v) { return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); };
    return alpha != null ? 'rgba(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ',' + alpha + ')' : 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')';
  }
  function tint(hex, dr, dg, db, a) {
    var c = rgb(hex), cl = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    return 'rgba(' + cl(c[0] + dr) + ',' + cl(c[1] + dg) + ',' + cl(c[2] + db) + ',' + (a == null ? 1 : a) + ')';
  }
  function ell(c, x, y, rx, ry, rot) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }

  var SKIN = ['#eac09b', '#dfb088', '#cf966b', '#b27850', '#865436', '#eed0b5', '#c3875e'];
  var HAIR = ['#231711', '#4d311c', '#7c4f28', '#bfa065', '#cfc9bc', '#6e2819', '#141316', '#9c968c'];
  var ROBE = ['#4e1822', '#192f4a', '#1f3e2b', '#3d224c', '#5c3f19', '#232429', '#6b2319', '#193d3d', '#322417', '#755822'];
  var BG = [['#362617', '#0e0905'], ['#242c29', '#090d0c'], ['#341e22', '#100709'], ['#262434', '#090810'], ['#3a2e19', '#100b04'], ['#1e2930', '#070b0e']];
  var HAIRS = ['bun', 'long', 'short', 'bald', 'curls', 'wild'];
  var HATS = ['', '', '', 'point', 'cap', 'crown', 'hood', 'turban'];
  var COLLARS = ['ruff', 'lace', 'high', 'plain', 'chain'];
  var BEARDS = ['', '', '', 'long', 'short', 'mustache'];
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }

  function randomSpec(r) {
    var k = r(), bg = pick(r, BG);
    if (k < 0.10) return { kind: 'land', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.15) return { kind: 'ship', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.20) return { kind: 'still', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.24) return { kind: 'cat', bg0: bg[1], bg1: bg[0], fur: pick(r, ['#cc7e32', '#34353b', '#dfd8ca', '#7e5f42']), eye: pick(r, ['#8ec24e', '#dba832', '#5ca4cf']), collar: 'ruff', robe: pick(r, ROBE), hat: r() < 0.4 ? 'crown' : '' };
    var beard = pick(r, BEARDS), hair = pick(r, HAIRS);
    return {
      kind: 'human', bg0: bg[1], bg1: bg[0], skin: pick(r, SKIN), hairc: pick(r, HAIR), hair: hair, hat: pick(r, HATS),
      collar: pick(r, COLLARS), robe: pick(r, ROBE), trim: pick(r, ['#c49a42', '#d2cdc0', '#7e1b25', '#254260']),
      beard: (hair === 'bun' || hair === 'long') ? (r() < 0.25 ? beard : '') : beard,
      eye: pick(r, ['#462e1c', '#34526e', '#426034', '#605034', '#242426']),
      glasses: r() < 0.14, wide: 0.92 + r() * 0.18, smile: r() * 1.1 - 0.35,
      back: pick(r, ['', '', 'curtain', 'column', 'window', 'books']), age: r(), seed: Math.floor(r() * 1e5)
    };
  }

  function backdrop(c, H, sp) {
    // Classical Rembrandt warm spotlight behind the sitter's left shoulder
    var g = c.createRadialGradient(38, H * 0.34, 4, 50, H * 0.48, H * 0.82);
    g.addColorStop(0, shade(sp.bg1, 0.22));
    g.addColorStop(0.45, sp.bg1);
    g.addColorStop(1, sp.bg0);
    c.fillStyle = g; c.fillRect(0, 0, 100, H);

    // Subtle atmospheric oil-glaze mottling in background
    var r = rng((sp.seed || 17) + 3);
    for (var m = 0; m < 18; m++) {
      c.fillStyle = m % 2 ? 'rgba(255,220,170,0.025)' : 'rgba(0,0,0,0.07)';
      ell(c, r() * 100, r() * H * 0.8, 12 + r() * 18, 10 + r() * 16, r() * 3);
      c.fill();
    }

    if (sp.back === 'curtain') {
      var cg = c.createLinearGradient(60, 0, 100, 0);
      cg.addColorStop(0, 'rgba(95,18,26,0.75)'); cg.addColorStop(0.4, 'rgba(135,32,42,0.72)'); cg.addColorStop(1, 'rgba(45,8,12,0.85)');
      c.fillStyle = cg; c.beginPath(); c.moveTo(60, 0); c.bezierCurveTo(68, H * 0.28, 58, H * 0.52, 78, H * 0.78); c.lineTo(100, H * 0.84); c.lineTo(100, 0); c.fill();
      for (var i = 0; i < 6; i++) {
        c.strokeStyle = i % 2 ? 'rgba(220,120,110,0.16)' : 'rgba(25,4,8,0.55)';
        c.lineWidth = 1.6; c.beginPath(); c.moveTo(66 + i * 5.8, 0); c.bezierCurveTo(72 + i * 5.5, H * 0.3, 66 + i * 5.5, H * 0.5, 80 + i * 4.5, H * 0.8); c.stroke();
      }
      // Gold tassel cord
      c.strokeStyle = 'rgba(205,165,75,0.65)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(64, H * 0.32); c.quadraticCurveTo(74, H * 0.44, 78, H * 0.54); c.stroke();
    } else if (sp.back === 'column') {
      var sg = c.createLinearGradient(6, 0, 25, 0);
      sg.addColorStop(0, 'rgba(90,80,68,0.55)'); sg.addColorStop(0.35, 'rgba(185,170,145,0.42)'); sg.addColorStop(1, 'rgba(30,24,18,0.65)');
      c.fillStyle = sg; c.fillRect(7, 0, 17, H);
      c.fillStyle = 'rgba(205,190,162,0.34)'; c.fillRect(4, H * 0.76, 23, 4.5); c.fillRect(5, H * 0.73, 21, 2.5);
    } else if (sp.back === 'window') {
      // Gothic mullioned lancet window looking onto moonlit highlands
      var wg = c.createLinearGradient(68, H * 0.08, 68, H * 0.44);
      wg.addColorStop(0, '#1e2f48'); wg.addColorStop(0.65, '#4b6b7e'); wg.addColorStop(1, '#26382c');
      c.fillStyle = wg; c.beginPath(); c.moveTo(67, H * 0.44); c.lineTo(67, H * 0.2); c.quadraticCurveTo(79, H * 0.06, 91, H * 0.2); c.lineTo(91, H * 0.44); c.fill();
      c.fillStyle = 'rgba(255,242,205,0.75)'; ell(c, 83, H * 0.17, 2.4, 2.4); c.fill();
      c.fillStyle = '#18221c'; c.beginPath(); c.moveTo(67, H * 0.44); c.lineTo(74, H * 0.34); c.lineTo(81, H * 0.39); c.lineTo(88, H * 0.31); c.lineTo(91, H * 0.36); c.lineTo(91, H * 0.44); c.fill();
      c.strokeStyle = '#1a120b'; c.lineWidth = 1.6; c.stroke();
      c.lineWidth = 0.8; c.beginPath(); c.moveTo(79, H * 0.09); c.lineTo(79, H * 0.44); c.moveTo(67, H * 0.28); c.lineTo(91, H * 0.28); c.stroke();
    } else if (sp.back === 'books') {
      for (var b = 0; b < 16; b++) {
        var bc = ['rgba(105,32,32,.62)', 'rgba(32,58,84,.62)', 'rgba(96,76,32,.62)', 'rgba(38,72,48,.62)'][b % 4];
        var bh = H * 0.2 - (b % 3) * 1.6;
        c.fillStyle = bc; c.fillRect(2 + b * 6.1, H * 0.32 - bh, 5.5, bh);
        c.fillStyle = 'rgba(218,182,95,0.45)'; c.fillRect(2.6 + b * 6.1, H * 0.32 - bh + 2.5, 4.2, 0.7); c.fillRect(2.6 + b * 6.1, H * 0.30, 4.2, 0.7);
      }
      c.fillStyle = '#28190d'; c.fillRect(0, H * 0.32, 100, 2.6);
    }
  }

  function oilEye(c, ex, ey, sp, st, sd, cat) {
    var rx = cat ? 4.3 : 3.05, ry = cat ? 3.2 : 1.72;
    var gx = (st.gx || 0) * 1.15, gy = (st.gy || 0) * 0.65, blink = st.blink || 0;

    if (!cat) {
      // Deep orbital socket shadow & lower-lid tear-trough modeling (key to non-cartoon realism!)
      var sock = c.createRadialGradient(ex - sd * 0.6, ey - 0.8, 0.8, ex, ey - 0.4, 6.2);
      sock.addColorStop(0, 'rgba(52,24,12,0.48)');
      sock.addColorStop(0.65, 'rgba(65,30,15,0.22)');
      sock.addColorStop(1, 'rgba(65,30,15,0)');
      c.fillStyle = sock; ell(c, ex, ey - 0.5, 6.2, 4.2); c.fill();
    }

    c.save();
    ell(c, ex, ey, rx, ry, cat ? -sd * 0.22 : sd * 0.04);
    c.clip();

    // Shaded sclera (never pure flat white — oil paintings shade the eyeball sphere!)
    var scG = c.createRadialGradient(ex - 0.8, ey - 0.4, 0.4, ex, ey, rx * 1.2);
    scG.addColorStop(0, cat ? sp.eye : '#e8dfd0');
    scG.addColorStop(0.7, cat ? shade(sp.eye, -0.22) : '#bfb29e');
    scG.addColorStop(1, '#6e5c4e');
    c.fillStyle = scG; c.fillRect(ex - 6, ey - 5, 12, 10);

    var ix = ex + gx * 0.85, iy = ey + gy;
    if (cat) {
      c.fillStyle = '#0e0d0c'; ell(c, ix, iy * 0.99, 0.72 + (st.wide || 0) * 1.1, 2.75); c.fill();
    } else {
      // Limbal dark ring + warm radial iris + deep pupil
      c.fillStyle = shade(sp.eye, -0.48); ell(c, ix, iy, 1.68, 1.68); c.fill();
      var irG = c.createRadialGradient(ix - 0.3, iy + 0.3, 0.2, ix, iy, 1.55);
      irG.addColorStop(0, shade(sp.eye, 0.28));
      irG.addColorStop(0.7, sp.eye);
      irG.addColorStop(1, shade(sp.eye, -0.4));
      c.fillStyle = irG; ell(c, ix, iy, 1.48, 1.48); c.fill();
      c.fillStyle = '#090706'; ell(c, ix, iy, 0.72, 0.72); c.fill();
      // Pinkish inner caruncle (tear duct)
      c.fillStyle = 'rgba(165,78,68,0.65)'; ell(c, ex - sd * (rx - 0.35), ey + 0.2, 0.55, 0.42); c.fill();
    }

    // Crisp oil impasto catchlight + subtle secondary lower-rim wetness
    c.fillStyle = 'rgba(255,250,238,0.92)'; ell(c, ix - 0.55, iy - 0.58, 0.42, 0.36); c.fill();
    c.fillStyle = 'rgba(255,245,225,0.32)'; ell(c, ix + 0.45, iy + 0.65, 0.32, 0.2); c.fill();

    // Cast shadow from upper eyelashes across top of eyeball
    c.fillStyle = 'rgba(28,14,8,0.42)'; c.fillRect(ex - 6, ey - 4, 12, 2.4);

    // Animated upper eyelid skin fold
    var lidCol = cat ? sp.fur : shade(sp.skin, -0.14);
    c.fillStyle = lidCol; c.fillRect(ex - 6, ey - ry - 0.6, 12, 0.65 + blink * (ry * 2 + 0.6));
    c.restore();

    // Upper eyelid crease, lash line & subtle lower lid highlight
    if (!cat) {
      c.strokeStyle = 'rgba(48,24,14,0.62)'; c.lineWidth = 0.45;
      c.beginPath(); c.arc(ex, ey - 0.35, rx + 0.35, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
      c.strokeStyle = tint(sp.skin, 28, 18, 10, 0.38); c.lineWidth = 0.4;
      c.beginPath(); c.arc(ex, ey + 0.2, rx * 0.92, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    }
    c.strokeStyle = 'rgba(24,12,7,0.88)'; c.lineWidth = 0.65;
    c.beginPath(); c.ellipse(ex, ey + blink * ry * 0.85, rx, Math.max(0.18, ry * (1 - blink)), cat ? -sd * 0.22 : sd * 0.04, Math.PI, TAU); c.stroke();
  }

  function human(c, H, sp, st) {
    var hy = H * 0.40, w = sp.wide || 1, rx = 14.2 * w, ry = 18.8, skin = sp.skin, i;
    var mouth = st.mouth || 0, brow = st.brow || 0, my = hy + 10.8;

    c.save();
    c.translate(50, H * 0.72); c.rotate(st.tilt || 0); c.translate(-50 + (st.sway || 0), -H * 0.72);

    // 1. Back hair mass with dark oil-glaze depth
    c.fillStyle = shade(sp.hairc, -0.32);
    if (sp.hair === 'long') {
      c.beginPath(); c.moveTo(50 - rx - 3, hy - 4); c.bezierCurveTo(50 - rx - 8, hy + 18, 30, H * 0.74, 34, H * 0.82);
      c.lineTo(66, H * 0.82); c.bezierCurveTo(70, H * 0.74, 50 + rx + 8, hy + 18, 50 + rx + 3, hy - 4); c.fill();
    } else if (sp.hair === 'curls') {
      for (i = 0; i < 9; i++) {
        c.fillStyle = i % 2 ? sp.hairc : shade(sp.hairc, -0.28);
        ell(c, 50 - rx - 1.8 + (i % 2) * 1.8, hy - 7 + i * 4.1, 4.8, 3.8); c.fill();
        ell(c, 50 + rx + 1.8 - (i % 2) * 1.8, hy - 7 + i * 4.1, 4.8, 3.8); c.fill();
      }
    } else if (sp.hair === 'wild') {
      for (i = 0; i < 13; i++) {
        var a = Math.PI + (i / 12) * Math.PI;
        c.fillStyle = i % 2 ? sp.hairc : shade(sp.hairc, -0.25);
        c.beginPath(); c.moveTo(50 + Math.cos(a) * (rx - 2), hy - 3 + Math.sin(a) * (ry - 3));
        c.lineTo(50 + Math.cos(a) * (rx + 8 + (i % 3) * 2), hy - 4 + Math.sin(a) * (ry + 7 + (i % 2) * 3));
        c.lineTo(50 + Math.cos(a + 0.22) * (rx - 2), hy - 3 + Math.sin(a + 0.22) * (ry - 3)); c.fill();
      }
    }
    if (sp.hat === 'hood') { c.fillStyle = shade(sp.robe, -0.35); ell(c, 50, hy - 1, rx + 7.5, ry + 7.5); c.fill(); }

    // 2. Sculpted Velvet/Brocade Shoulders & Drapery Folds
    var rg = c.createLinearGradient(8, H * 0.62, 92, H);
    rg.addColorStop(0, shade(sp.robe, 0.18));
    rg.addColorStop(0.45, sp.robe);
    rg.addColorStop(1, shade(sp.robe, -0.58));
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(1, H + 2); c.bezierCurveTo(5, H * 0.73, 25, H * 0.66, 41, H * 0.625);
    c.lineTo(59, H * 0.625); c.bezierCurveTo(75, H * 0.66, 95, H * 0.73, 99, H + 2); c.fill();

    // Painterly drapery folds & gold embroidery trim
    for (i = -3; i <= 3; i++) {
      if (i === 0) continue;
      c.strokeStyle = i < 0 ? shade(sp.robe, 0.24, 0.28) : 'rgba(10,5,3,0.36)';
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(50 + i * 6, H * 0.67); c.quadraticCurveTo(50 + i * 11, H * 0.82, 50 + i * 14, H + 2); c.stroke();
    }
    c.strokeStyle = sp.trim; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(42.5, H * 0.65); c.lineTo(50, H * 0.81); c.lineTo(57.5, H * 0.65); c.stroke();
    c.fillStyle = sp.trim;
    for (i = 0; i < 4; i++) { ell(c, 50, H * 0.835 + i * 4.8, 1.15, 1.15); c.fill(); }

    // 3. Cylindrical Shaded Neck & Cast Chin Shadow
    var ng = c.createLinearGradient(41, 0, 59, 0);
    ng.addColorStop(0, shade(skin, -0.08)); ng.addColorStop(0.45, shade(skin, -0.22)); ng.addColorStop(1, shade(skin, -0.48));
    c.fillStyle = ng;
    c.beginPath(); c.moveTo(43.2, hy + 12.5); c.lineTo(56.8, hy + 12.5); c.lineTo(58.5, H * 0.66); c.lineTo(41.5, H * 0.66); c.fill();
    // Deep cast shadow of jaw onto neck
    c.fillStyle = 'rgba(28,11,5,0.52)'; ell(c, 50.8, hy + ry + 1.2, 8.2, 4.2); c.fill();

    // 4. Period Collars (Elizabethan Ruff, Flemish Lace, Velvet High Collar, Gold Chain, Steel Gorget)
    if (sp.collar === 'ruff') {
      for (i = -5; i <= 5; i++) {
        var cx = 50 + i * 4.8, cy = H * 0.642 + Math.abs(i) * 0.55;
        var fg = c.createLinearGradient(cx - 3, cy - 3, cx + 3, cy + 3);
        fg.addColorStop(0, i < 1 ? '#f5eedf' : '#d8ceb8'); fg.addColorStop(1, '#8c7e66');
        c.fillStyle = fg; ell(c, cx, cy, 4.0, 3.2); c.fill();
        c.strokeStyle = 'rgba(55,42,28,0.45)'; c.lineWidth = 0.45; c.stroke();
      }
    } else if (sp.collar === 'lace') {
      c.fillStyle = '#eae0cc';
      c.beginPath(); c.moveTo(41, H * 0.63); c.lineTo(59, H * 0.63); c.lineTo(54.5, H * 0.79); c.lineTo(50, H * 0.735); c.lineTo(45.5, H * 0.79); c.fill();
      c.strokeStyle = 'rgba(90,72,48,0.45)'; c.lineWidth = 0.45;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(43.5 + i * 0.8, H * 0.66 + i * 3.4); c.lineTo(56.5 - i * 0.8, H * 0.66 + i * 3.4); c.stroke(); }
    } else if (sp.collar === 'high') {
      c.fillStyle = shade(sp.robe, -0.35);
      c.beginPath(); c.moveTo(38.5, H * 0.66); c.lineTo(43.5, hy + 12); c.lineTo(50, H * 0.69); c.lineTo(56.5, hy + 12); c.lineTo(61.5, H * 0.66); c.lineTo(50, H * 0.73); c.fill();
    } else if (sp.collar === 'chain') {
      c.strokeStyle = '#cfa446'; c.lineWidth = 1.4; c.setLineDash([1.8, 1.0]);
      c.beginPath(); c.moveTo(33, H * 0.68); c.quadraticCurveTo(50, H * 0.86, 67, H * 0.68); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#d9b45a'; ell(c, 50, H * 0.775, 2.8, 2.8); c.fill();
      c.fillStyle = '#7e1922'; ell(c, 50, H * 0.775, 1.4, 1.4); c.fill();
    } else if (sp.collar === 'gorget') {
      var ag = c.createLinearGradient(28, H * 0.64, 72, H * 0.78);
      ag.addColorStop(0, '#cfd5dc'); ag.addColorStop(0.45, '#8a929c'); ag.addColorStop(1, '#363b42');
      c.fillStyle = ag;
      c.beginPath(); c.moveTo(29, H * 0.70); c.quadraticCurveTo(50, H * 0.60, 71, H * 0.70); c.quadraticCurveTo(50, H * 0.83, 29, H * 0.70); c.fill();
      c.fillStyle = ag; ell(c, 19, H * 0.76, 13, 8); c.fill(); ell(c, 81, H * 0.76, 13, 8); c.fill();
    }

    // 5. Anatomical Head Contour (Temples, Cheekbones, Jaw, Chin — NOT an egg oval!)
    c.fillStyle = shade(skin, -0.22); ell(c, 50 - rx + 0.4, hy + 1.2, 2.2, 4.1, -0.1); c.fill();
    c.fillStyle = shade(skin, -0.38); ell(c, 50 + rx - 0.4, hy + 1.2, 2.2, 4.1, 0.1); c.fill();

    function headPath() {
      c.beginPath();
      c.moveTo(50 - rx * 0.96, hy - 5.5);
      // Forehead dome
      c.bezierCurveTo(50 - rx * 0.98, hy - ry - 5.2, 50 + rx * 0.98, hy - ry - 5.2, 50 + rx * 0.96, hy - 5.5);
      // Right cheekbone -> tapered jaw -> chin
      c.bezierCurveTo(50 + rx * 1.04, hy + 1.5, 50 + rx * 0.86, hy + 10.5, 50 + rx * 0.52, hy + ry - 2.2);
      c.quadraticCurveTo(50, hy + ry + 1.4, 50 - rx * 0.52, hy + ry - 2.2);
      // Left jaw -> left cheekbone
      c.bezierCurveTo(50 - rx * 0.86, hy + 10.5, 50 - rx * 1.04, hy + 1.5, 50 - rx * 0.96, hy - 5.5);
      c.closePath();
    }

    // Base Rembrandt flesh illumination (key light from upper-left 42, hy-8)
    var fg2 = c.createRadialGradient(43.5, hy - 5.5, 2.5, 51, hy + 2, ry + 5);
    fg2.addColorStop(0, shade(skin, 0.20));
    fg2.addColorStop(0.45, skin);
    fg2.addColorStop(0.82, shade(skin, -0.26));
    fg2.addColorStop(1, shade(skin, -0.46));
    c.fillStyle = fg2; headPath(); c.fill();

    // Clipped Oil Glazes: Rembrandt shadow side, warm cheek vermilion subsurface scatter, forehead/cheekbone impasto!
    c.save();
    headPath();
    c.clip();
    // Core shadow down right side of face + subtle reflected warm bounce on far edge
    var rsh = c.createLinearGradient(49, 0, 50 + rx, 0);
    rsh.addColorStop(0, 'rgba(58,24,10,0)');
    rsh.addColorStop(0.68, 'rgba(52,20,8,0.42)');
    rsh.addColorStop(0.92, 'rgba(42,16,6,0.52)');
    rsh.addColorStop(1, 'rgba(130,75,38,0.28)');
    c.fillStyle = rsh; c.fillRect(48, hy - ry - 8, rx + 5, ry * 2 + 14);

    // Warm vermilion blood-tone glaze across cheeks & nose bridge (classical oil portrait warmth)
    c.fillStyle = 'rgba(185,62,48,0.15)';
    ell(c, 50 - 7.8, hy + 4.6, 4.5, 3.2, -0.2); c.fill();
    ell(c, 50 + 7.6, hy + 4.6, 4.2, 3.0, 0.2); c.fill();
    ell(c, 50, hy + 4.8, 2.8, 1.6); c.fill();

    // Forehead & left cheekbone impasto light strokes
    c.fillStyle = 'rgba(255,244,224,0.18)';
    ell(c, 45.2, hy - 10.2, 5.8, 3.4, -0.22); c.fill();
    ell(c, 43.2, hy + 2.4, 3.2, 2.1, -0.3); c.fill();
    ell(c, 49.0, hy + 15.2, 2.8, 1.5); c.fill(); // Chin highlight

    // Age character lines: forehead creases & nasolabial folds
    if (sp.age > 0.45) {
      var ageAlpha = Math.min(0.36, (sp.age - 0.35) * 0.5);
      c.strokeStyle = 'rgba(62,28,14,' + ageAlpha.toFixed(2) + ')';
      c.lineWidth = 0.48;
      // Nasolabial smile/character lines from nostrils past mouth corners
      c.beginPath(); c.moveTo(47.2, hy + 5.8); c.quadraticCurveTo(44.2, hy + 9.2, 44.8, my + 2.2); c.stroke();
      c.beginPath(); c.moveTo(52.8, hy + 5.8); c.quadraticCurveTo(55.8, hy + 9.2, 55.2, my + 2.2); c.stroke();
      if (sp.age > 0.68) {
        for (i = 0; i < 3; i++) {
          c.beginPath(); c.moveTo(42.5, hy - 10.2 - i * 1.6); c.quadraticCurveTo(50, hy - 11.1 - i * 1.6, 57.5, hy - 10.2 - i * 1.6); c.stroke();
        }
      }
    }
    c.restore();

    // 6. Three-Plane Anatomical Nose (shadow side, bridge highlight, bulbous tip, nostrils & cast shadow!)
    c.fillStyle = 'rgba(58,24,11,0.34)';
    c.beginPath(); c.moveTo(50.2, hy - 2.2); c.lineTo(52.8, hy + 5.6); c.lineTo(50.0, hy + 6.6); c.closePath(); c.fill();
    // Cast shadow under nose onto philtrum
    c.fillStyle = 'rgba(42,16,7,0.44)';
    ell(c, 50.4, hy + 7.0, 2.7, 1.05, 0.08); c.fill();
    // Left lit bridge & tip highlight
    c.strokeStyle = 'rgba(255,244,225,0.32)'; c.lineWidth = 1.05;
    c.beginPath(); c.moveTo(49.5, hy - 1.8); c.lineTo(48.9, hy + 4.8); c.stroke();
    c.fillStyle = 'rgba(255,244,225,0.28)'; ell(c, 49.4, hy + 5.4, 1.15, 0.9); c.fill();
    // Nostril wings & dark openings
    c.fillStyle = 'rgba(38,14,7,0.68)';
    ell(c, 48.5, hy + 6.3, 0.72, 0.38, 0.3); c.fill();
    ell(c, 51.3, hy + 6.3, 0.72, 0.38, -0.3); c.fill();

    // 7. Beard (under/around mouth with layered hair strokes)
    if (sp.beard === 'long') {
      var bg3 = c.createLinearGradient(36, hy + 6, 64, H * 0.92);
      bg3.addColorStop(0, shade(sp.hairc, 0.12)); bg3.addColorStop(0.5, sp.hairc); bg3.addColorStop(1, shade(sp.hairc, -0.38));
      c.fillStyle = bg3;
      c.beginPath(); c.moveTo(50 - rx + 0.8, hy + 3.5);
      c.bezierCurveTo(50 - rx - 2.2, hy + 24, 43, H * 0.86, 50, H * 0.93);
      c.bezierCurveTo(57, H * 0.86, 50 + rx + 2.2, hy + 24, 50 + rx - 0.8, hy + 3.5);
      c.bezierCurveTo(56, hy + 9, 44, hy + 9, 50 - rx + 0.8, hy + 3.5); c.fill();
      for (i = -4; i <= 4; i++) {
        c.strokeStyle = i < 0 ? 'rgba(255,248,235,0.16)' : 'rgba(0,0,0,0.22)';
        c.lineWidth = 0.55;
        c.beginPath(); c.moveTo(50 + i * 2.5, hy + 13); c.quadraticCurveTo(50 + i * 3.1, H * 0.75, 50 + i * 1.2, H * 0.90); c.stroke();
      }
    } else if (sp.beard === 'short') {
      c.fillStyle = shade(sp.hairc, -0.08, 0.86);
      c.beginPath(); c.moveTo(50 - rx + 1, hy + 4.5); c.bezierCurveTo(50 - rx, hy + 16, 44, hy + ry + 3.8, 50, hy + ry + 4.4);
      c.bezierCurveTo(56, hy + ry + 3.8, 50 + rx, hy + 16, 50 + rx - 1, hy + 4.5);
      c.bezierCurveTo(56, hy + 10, 44, hy + 10, 50 - rx + 1, hy + 4.5); c.fill();
    }

    // 8. Eyes & Feathered Eyebrows
    oilEye(c, 50 - 6.1, hy - 1.5, sp, st, -1, false);
    oilEye(c, 50 + 6.1, hy - 1.5, sp, st, 1, false);

    var browCol = shade(sp.hairc === '#cfc9bc' ? '#7e786d' : sp.hairc, -0.15);
    c.strokeStyle = browCol; c.lineWidth = 1.35; c.lineCap = 'round';
    c.beginPath(); c.moveTo(50 - 10.2, hy - 5.6 - brow * 0.5); c.quadraticCurveTo(50 - 6.3, hy - 7.4 - brow * 1.8, 50 - 2.5, hy - 5.8 - brow * 1.0 + (st.frown || 0) * 1.4); c.stroke();
    c.beginPath(); c.moveTo(50 + 10.2, hy - 5.6 - brow * 0.5); c.quadraticCurveTo(50 + 6.3, hy - 7.4 - brow * 1.8, 50 + 2.5, hy - 5.8 - brow * 1.0 + (st.frown || 0) * 1.4); c.stroke();

    // 9. Sculpted Two-Tone Oil-Painted Lips (darker M-shaped upper lip, fuller lit lower lip, corner dimples!)
    var sm = (sp.smile || 0) * 1.1;
    if (mouth < 0.06) {
      // Upper lip (in downward plane -> darker)
      c.fillStyle = tint(skin, -32, -48, -42, 0.78);
      c.beginPath(); c.moveTo(45.2, my + sm * 0.2); c.quadraticCurveTo(48.2, my - 1.35, 50, my - 0.85);
      c.quadraticCurveTo(51.8, my - 1.35, 54.8, my + sm * 0.2); c.quadraticCurveTo(50, my + 0.55 + sm, 45.2, my + sm * 0.2); c.fill();
      // Lower lip (catches overhead light -> warmer & fuller)
      c.fillStyle = tint(skin, -8, -32, -28, 0.72);
      c.beginPath(); c.moveTo(45.6, my + 0.1 + sm * 0.2); c.quadraticCurveTo(50, my + 2.45 + sm, 54.4, my + 0.1 + sm * 0.2);
      c.quadraticCurveTo(50, my + 0.6 + sm, 45.6, my + 0.1 + sm * 0.2); c.fill();
      // Lower lip highlight & center parting line
      c.fillStyle = 'rgba(255,235,220,0.28)'; ell(c, 49.5, my + 1.15 + sm * 0.5, 2.1, 0.52); c.fill();
      c.strokeStyle = 'rgba(52,18,14,0.78)'; c.lineWidth = 0.68;
      c.beginPath(); c.moveTo(45.0, my + sm * 0.15); c.quadraticCurveTo(50, my + 0.55 + sm * 1.2, 55.0, my + sm * 0.15); c.stroke();
      // Chin crease shadow under lower lip
      c.fillStyle = 'rgba(55,22,10,0.28)'; ell(c, 50, my + 2.5 + sm * 0.5, 2.6, 0.65); c.fill();
    } else {
      // Animated speaking mouth with shaded interior, teeth & lip borders
      c.fillStyle = '#2b0c0a'; ell(c, 50, my + mouth * 1.0, 4.2 + mouth * 0.7, 0.8 + mouth * 3.0); c.fill();
      c.save(); ell(c, 50, my + mouth * 1.0, 4.2 + mouth * 0.7, 0.8 + mouth * 3.0); c.clip();
      c.fillStyle = '#dfd4be'; c.fillRect(45, my - 2.8, 10, 2.3 + mouth * 0.4);
      c.fillStyle = '#9e3e3c'; ell(c, 50, my + mouth * 3.8, 3.0, 1.6); c.fill();
      c.restore();
      c.strokeStyle = tint(skin, -36, -52, -46, 0.88); c.lineWidth = 1.05;
      ell(c, 50, my + mouth * 1.0, 4.2 + mouth * 0.7, 0.8 + mouth * 3.0); c.stroke();
    }

    if (sp.beard === 'mustache' || sp.beard === 'long') {
      c.fillStyle = sp.hairc;
      c.beginPath(); c.moveTo(50, my - 2.8); c.bezierCurveTo(46, my - 4.0, 42, my - 1.4, 40.5, my + 1.0);
      c.bezierCurveTo(44, my - 0.1, 47, my - 0.7, 50, my - 1.4); c.bezierCurveTo(53, my - 0.7, 56, my - 0.1, 59.5, my + 1.0);
      c.bezierCurveTo(58, my - 1.4, 54, my - 4.0, 50, my - 2.8); c.fill();
    }

    // 10. Front Hair Strands & Multi-Tone Highlights
    if (sp.hair !== 'bald' && sp.hat !== 'hood') {
      var hg = c.createLinearGradient(34, hy - ry - 8, 66, hy);
      hg.addColorStop(0, shade(sp.hairc, 0.18)); hg.addColorStop(0.5, sp.hairc); hg.addColorStop(1, shade(sp.hairc, -0.35));
      c.fillStyle = hg;
      c.beginPath(); c.moveTo(50 - rx - 0.5, hy - 2.5);
      c.bezierCurveTo(50 - rx - 1.8, hy - ry - 8.5, 50 + rx + 1.8, hy - ry - 8.5, 50 + rx + 0.5, hy - 2.5);
      c.bezierCurveTo(50 + rx - 1.2, hy - 11, 56, hy - 15.2, 50, hy - 14.2);
      c.bezierCurveTo(44, hy - 15.2, 50 - rx + 1.2, hy - 11, 50 - rx - 0.5, hy - 2.5); c.fill();
      if (sp.hair === 'bun') { ell(c, 50, hy - ry - 6.2, 6.6, 5.4); c.fill(); }
      if (sp.hair === 'curls') { for (i = 0; i < 7; i++) { ell(c, 50 - 12 + i * 4, hy - ry - 1.4 + Math.abs(i - 3) * 1.0, 3.9, 3.4); c.fill(); } }
      c.strokeStyle = 'rgba(255,238,205,0.20)'; c.lineWidth = 0.65;
      for (i = 0; i < 5; i++) {
        c.beginPath(); c.moveTo(50 - 10 + i * 2.3, hy - 8.5 - i * 1.1); c.quadraticCurveTo(50 - 4 + i * 2, hy - ry - 3.4, 50 + 3 + i * 2, hy - ry - 1.4 + i * 0.5); c.stroke();
      }
    }

    // 11. Hats, Half-Moon Spectacles & Symbolic Props
    if (sp.hat === 'point') {
      c.fillStyle = shade(sp.robe, -0.3);
      c.beginPath(); c.moveTo(50 - 13, hy - 13); c.quadraticCurveTo(50 - 2, hy - 30, 50 + 7, hy - 47); c.quadraticCurveTo(50 + 9, hy - 28, 50 + 13, hy - 13); c.fill();
      ell(c, 50, hy - 12.5, 24, 4.6); c.fill();
      c.fillStyle = sp.trim; c.fillRect(50 - 12.6, hy - 17.5, 25.6, 2.5);
    } else if (sp.hat === 'cap') {
      c.fillStyle = shade(sp.robe, -0.15); ell(c, 50 + 1.5, hy - 15.5, 17.5, 7.8); c.fill();
      c.fillStyle = sp.trim; ell(c, 50 + 13, hy - 20, 1.6, 1.6); c.fill();
      c.strokeStyle = sp.trim; c.lineWidth = 0.75; c.beginPath(); c.moveTo(50 + 13, hy - 20); c.quadraticCurveTo(50 + 21, hy - 29, 50 + 17, hy - 36); c.stroke();
    } else if (sp.hat === 'crown') {
      var cg2 = c.createLinearGradient(36, 0, 64, 0); cg2.addColorStop(0, '#f0ce73'); cg2.addColorStop(0.5, '#c89b3c'); cg2.addColorStop(1, '#7a5a1a');
      c.fillStyle = cg2;
      c.beginPath(); c.moveTo(50 - 12, hy - 13); c.lineTo(50 - 13.5, hy - 25); c.lineTo(50 - 7.5, hy - 19); c.lineTo(50 - 3.5, hy - 27);
      c.lineTo(50, hy - 19); c.lineTo(50 + 3.5, hy - 27); c.lineTo(50 + 7.5, hy - 19); c.lineTo(50 + 13.5, hy - 25); c.lineTo(50 + 12, hy - 13); c.fill();
      c.fillStyle = '#8a1b24'; [-7.5, 0, 7.5].forEach(function (x) { ell(c, 50 + x, hy - 15.6, 1.2, 1.2); c.fill(); });
    } else if (sp.hat === 'turban') {
      c.fillStyle = shade(sp.trim, -0.08); ell(c, 50, hy - 15, 17, 9.5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 0.7;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(34, hy - 14 + i * 1.6); c.quadraticCurveTo(50, hy - 26 + i * 4, 66, hy - 15 + i * 1.2); c.stroke(); }
      c.fillStyle = '#e0bc63'; ell(c, 50, hy - 14, 2.0, 2.6); c.fill();
    } else if (sp.hat === 'helm') {
      var hmg = c.createLinearGradient(32, 0, 68, 0); hmg.addColorStop(0, '#d2d8e0'); hmg.addColorStop(0.5, '#868e98'); hmg.addColorStop(1, '#363b42');
      c.fillStyle = hmg;
      c.beginPath(); c.moveTo(50 - rx - 2.5, hy + 8); c.bezierCurveTo(50 - rx - 4, hy - ry - 12, 50 + rx + 4, hy - ry - 12, 50 + rx + 2.5, hy + 8);
      c.lineTo(50 + rx - 2.5, hy + 9); c.bezierCurveTo(50 + rx - 1, hy - 8, 56, hy - 11, 50, hy - 11); c.bezierCurveTo(44, hy - 11, 50 - rx + 1, hy - 8, 50 - rx + 2.5, hy + 9); c.fill();
      c.fillStyle = '#c4cbd4'; c.fillRect(48.9, hy - ry - 9, 2.2, 14);
      c.fillStyle = '#9e2226'; c.beginPath(); c.moveTo(50, hy - ry - 9); c.bezierCurveTo(60, hy - ry - 24, 76, hy - ry - 14, 72, hy - ry + 2); c.bezierCurveTo(68, hy - ry - 8, 58, hy - ry - 10, 50, hy - ry - 9); c.fill();
    } else if (sp.hat === 'hood') {
      c.fillStyle = shade(sp.robe, -0.22);
      c.beginPath(); c.moveTo(50 - rx - 5, hy + 12); c.bezierCurveTo(50 - rx - 9, hy - ry - 14, 50 + rx + 9, hy - ry - 14, 50 + rx + 5, hy + 12);
      c.lineTo(50 + rx - 1, hy + 2); c.bezierCurveTo(50 + rx, hy - ry - 3, 50 - rx, hy - ry - 3, 50 - rx + 1, hy + 2); c.fill();
    } else if (sp.hat === 'chef') {
      c.fillStyle = '#e8e0cf'; c.fillRect(50 - 11, hy - 23, 22, 9);
      [-9, -3, 3, 9].forEach(function (x, j) { ell(c, 50 + x, hy - 25 - (j % 2) * 2, 6, 6); c.fill(); });
    }

    if (sp.glasses === 'half') {
      c.strokeStyle = '#dfc880'; c.lineWidth = 0.65;
      [-1, 1].forEach(function (sd) { c.beginPath(); c.ellipse(50 + sd * 6.1, hy + 0.5, 4.1, 2.5, 0, 0, Math.PI); c.closePath(); c.stroke(); });
      c.beginPath(); c.moveTo(50 - 2.0, hy + 0.5); c.lineTo(50 + 2.0, hy + 0.5); c.stroke();
    } else if (sp.glasses) {
      c.strokeStyle = '#c8a048'; c.lineWidth = 0.72;
      ell(c, 50 - 6.1, hy - 1.3, 4.3, 3.6); c.stroke(); ell(c, 50 + 6.1, hy - 1.3, 4.3, 3.6); c.stroke();
      c.beginPath(); c.moveTo(50 - 1.8, hy - 1.6); c.lineTo(50 + 1.8, hy - 1.6); c.stroke();
    }

    if (sp.prop === 'scroll') {
      c.fillStyle = '#dcc896'; c.save(); c.translate(76, H * 0.86); c.rotate(-0.3); c.fillRect(-9, -5, 18, 12);
      c.strokeStyle = 'rgba(80,50,22,0.6)'; c.lineWidth = 0.45;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-7, -3 + i * 2.6); c.quadraticCurveTo(0, -4.5 + i * 2.6 + (i % 2) * 2, 7, -3 + i * 2.6); c.stroke(); }
      c.restore();
    } else if (sp.prop === 'flask') {
      c.fillStyle = 'rgba(95,210,155,0.72)';
      c.beginPath(); c.moveTo(20, H * 0.78); c.lineTo(23, H * 0.78); c.lineTo(23, H * 0.84); c.lineTo(29, H * 0.95); c.lineTo(14, H * 0.95); c.lineTo(20, H * 0.84); c.fill();
      c.strokeStyle = 'rgba(225,250,235,0.68)'; c.lineWidth = 0.55; c.stroke();
    } else if (sp.prop === 'star') {
      c.fillStyle = '#ffe699';
      for (i = 0; i < 6; i++) {
        var sx = [14, 84, 22, 90, 10, 78][i], sy = [H * 0.12, H * 0.10, H * 0.30, H * 0.28, H * 0.50, H * 0.46][i];
        var tw = 0.7 + 0.45 * Math.sin((st.time || 0) * 2 + i * 1.7);
        c.beginPath();
        for (var k = 0; k < 8; k++) { var rr = k % 2 ? 0.55 : 1.85 * tw, aa = k * Math.PI / 4; c.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
        c.fill();
      }
    } else if (sp.prop === 'ladle') {
      c.strokeStyle = '#8a8275'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(82, H * 0.98); c.lineTo(86, H * 0.70); c.stroke();
      c.fillStyle = '#9c9488'; ell(c, 86.5, H * 0.68, 4, 3); c.fill();
    }
    c.restore();
  }

  function cat(c, H, sp, st) {
    var hy = H * 0.45, i, fur = sp.fur, mouth = st.mouth || 0;
    c.save(); c.translate(50, H * 0.75); c.rotate(st.tilt || 0); c.translate(-50, -H * 0.75);
    var g = c.createLinearGradient(10, 0, 92, 0); g.addColorStop(0, shade(sp.robe, 0.14)); g.addColorStop(1, shade(sp.robe, -0.45));
    c.fillStyle = g; c.beginPath(); c.moveTo(10, H + 2); c.bezierCurveTo(12, H * 0.76, 32, H * 0.68, 42, H * 0.66); c.lineTo(58, H * 0.66); c.bezierCurveTo(68, H * 0.68, 88, H * 0.76, 90, H + 2); c.fill();
    c.fillStyle = shade(fur, -0.15); [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(50 + sd * 6, hy - 14); c.lineTo(50 + sd * 19, hy - 31); c.lineTo(50 + sd * 21, hy - 8); c.fill(); });
    c.fillStyle = '#c98282'; [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(50 + sd * 10.5, hy - 15); c.lineTo(50 + sd * 17.6, hy - 25.5); c.lineTo(50 + sd * 18.6, hy - 12); c.fill(); });
    g = c.createRadialGradient(43, hy - 6, 2, 50, hy, 25); g.addColorStop(0, shade(fur, 0.22)); g.addColorStop(0.65, fur); g.addColorStop(1, shade(fur, -0.42));
    c.fillStyle = g; ell(c, 50, hy, 21.5, 18.2); c.fill();
    c.fillStyle = shade(fur, 0.32); ell(c, 50, hy + 7.8, 9.2, 6.8); c.fill();
    c.strokeStyle = shade(fur, -0.45); c.lineWidth = 1.0; for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(50 + i * 4, hy - 17.5); c.lineTo(50 + i * 3, hy - 11); c.stroke(); }
    for (i = 0; i < 5; i++) { c.fillStyle = '#e8dec8'; ell(c, 28 + i * 11, H * 0.67 + Math.abs(i - 2) * 0.8, 6.2, 3.8); c.fill(); }
    oilEye(c, 50 - 8.8, hy - 2.4, sp, st, -1, true);
    oilEye(c, 50 + 8.8, hy - 2.4, sp, st, 1, true);
    c.fillStyle = '#c47474'; c.beginPath(); c.moveTo(47.6, hy + 4.6); c.lineTo(52.4, hy + 4.6); c.lineTo(50, hy + 7.2); c.fill();
    c.strokeStyle = 'rgba(35,16,10,0.85)'; c.lineWidth = 0.72;
    c.beginPath(); c.moveTo(50, hy + 7.2); c.lineTo(50, hy + 9.0); c.quadraticCurveTo(47, hy + 11.2 + mouth, 44.6, hy + 9.2);
    c.moveTo(50, hy + 9.0); c.quadraticCurveTo(53, hy + 11.2 + mouth, 55.4, hy + 9.2); c.stroke();
    if (mouth > 0.08) { c.fillStyle = '#4a1212'; ell(c, 50, hy + 10.5 + mouth * 1.4, 2.5, 0.6 + mouth * 2.4); c.fill(); }
    c.strokeStyle = 'rgba(245,238,220,0.72)'; c.lineWidth = 0.4;
    [-1, 1].forEach(function (sd) { for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(50 + sd * 7, hy + 8 + i * 1.2); c.lineTo(50 + sd * 25, hy + 6 + i * 4.0); c.stroke(); } });
    if (sp.hat === 'crown') {
      c.fillStyle = '#d4aa4c'; c.beginPath(); c.moveTo(42, hy - 16); c.lineTo(41, hy - 25); c.lineTo(45.5, hy - 20.5); c.lineTo(50, hy - 27); c.lineTo(54.5, hy - 20.5); c.lineTo(59, hy - 25); c.lineTo(58, hy - 16); c.fill();
    }
    c.restore();
  }

  function scene(c, H, sp) {
    var r = rng(sp.seed), i, x;
    if (sp.kind === 'land') {
      // Scottish Highlands & Castle Loch oil landscape
      var g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e283c'); g.addColorStop(0.48, '#b87c4c'); g.addColorStop(0.54, '#2d3d2c'); g.addColorStop(1, '#101610');
      c.fillStyle = g; c.fillRect(0, 0, 100, H);
      c.fillStyle = 'rgba(255,232,182,0.85)'; ell(c, 22 + r() * 56, H * 0.2 + r() * 12, 5.2, 5.2); c.fill();
      for (i = 0; i < 4; i++) {
        c.fillStyle = ['#263442', '#2e3f35', '#243326', '#162218'][i];
        c.beginPath(); c.moveTo(0, H * (0.5 + i * 0.1));
        for (x = 0; x <= 100; x += 10) c.lineTo(x, H * (0.44 + i * 0.11) + Math.sin(x * 0.07 + r() * 6) * (7 - i) + r() * 3);
        c.lineTo(100, H); c.lineTo(0, H); c.fill();
      }
      c.fillStyle = '#12171e'; var cx = 30 + r() * 40;
      c.fillRect(cx, H * 0.33, 5.2, H * 0.17); c.fillRect(cx + 7.5, H * 0.38, 9, H * 0.12);
      c.beginPath(); c.moveTo(cx - 1, H * 0.33); c.lineTo(cx + 2.6, H * 0.24); c.lineTo(cx + 6.2, H * 0.33); c.fill();
      c.fillStyle = '#f2c96b'; c.fillRect(cx + 1.9, H * 0.38, 1.3, 2.2);
    } else if (sp.kind === 'ship') {
      g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2e3844'); g.addColorStop(0.58, '#7e827a'); g.addColorStop(0.60, '#1e323c'); g.addColorStop(1, '#091418');
      c.fillStyle = g; c.fillRect(0, 0, 100, H);
      for (i = 0; i < 7; i++) {
        c.strokeStyle = 'rgba(215,230,225,0.22)'; c.lineWidth = 0.75; c.beginPath(); c.moveTo(0, H * (0.66 + i * 0.05));
        for (x = 0; x <= 100; x += 8) c.quadraticCurveTo(x + 4, H * (0.64 + i * 0.05) + r() * 2, x + 8, H * (0.66 + i * 0.05));
        c.stroke();
      }
      c.fillStyle = '#321e12'; c.beginPath(); c.moveTo(28, H * 0.60); c.lineTo(74, H * 0.60); c.lineTo(68, H * 0.68); c.lineTo(34, H * 0.68); c.fill();
      c.strokeStyle = '#24140a'; c.lineWidth = 1.0; c.beginPath(); c.moveTo(50, H * 0.60); c.lineTo(50, H * 0.20); c.moveTo(38, H * 0.60); c.lineTo(38, H * 0.32); c.moveTo(62, H * 0.60); c.lineTo(62, H * 0.30); c.stroke();
      c.fillStyle = '#dfd3b8';
      [[50, 0.24, 15, 0.30], [38, 0.35, 11, 0.20], [62, 0.33, 11, 0.22]].forEach(function (s) {
        c.beginPath(); c.moveTo(s[0] - s[2] / 2, H * s[1]); c.quadraticCurveTo(s[0] + 3, H * (s[1] + s[3] / 2), s[0] - s[2] / 2, H * (s[1] + s[3]));
        c.lineTo(s[0] + s[2] / 2, H * (s[1] + s[3])); c.quadraticCurveTo(s[0] + s[2] / 2 + 3, H * (s[1] + s[3] / 2), s[0] + s[2] / 2, H * s[1]); c.fill();
      });
    } else {
      // Dutch Golden Age Still Life (silver compote, fruit, tallow candle)
      g = c.createRadialGradient(40, H * 0.4, 4, 50, H * 0.5, H * 0.8); g.addColorStop(0, sp.bg1); g.addColorStop(1, sp.bg0);
      c.fillStyle = g; c.fillRect(0, 0, 100, H);
      c.fillStyle = '#3e2615'; c.fillRect(0, H * 0.72, 100, H * 0.28);
      c.fillStyle = '#868074'; c.beginPath(); c.moveTo(24, H * 0.60); c.quadraticCurveTo(50, H * 0.86, 76, H * 0.60); c.fill(); c.fillRect(44, H * 0.72, 12, 3);
      [['#a82c24', 36, 0.56, 8], ['#cf9832', 50, 0.53, 9], ['#5e7e32', 63, 0.56, 7.5], ['#6e2442', 44, 0.47, 6], ['#bf6224', 57, 0.46, 6.5]].forEach(function (f) {
        var gg = c.createRadialGradient(f[1] - 2, H * f[2] - 2, 1, f[1], H * f[2], f[3]);
        gg.addColorStop(0, shade(f[0], 0.38)); gg.addColorStop(1, shade(f[0], -0.42));
        c.fillStyle = gg; ell(c, f[1], H * f[2], f[3], f[3]); c.fill();
      });
      c.fillStyle = '#d4ccb6'; c.fillRect(80, H * 0.50, 3, H * 0.22);
      c.fillStyle = '#ffd682'; ell(c, 81.5, H * 0.47, 1.6, 3.0); c.fill();
    }
  }

  var finishCache = {};
  /** Authentic Old-Master Linen Canvas Weave, Impasto Brush Relief, Craquelure & Aged Amber Gallery Varnish */
  function finish(w, h) {
    var key = w + 'x' + h; if (finishCache[key]) return finishCache[key];
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var c = cv.getContext('2d'), r = rng(w * 37 + h), i, x, y;

    // 1. Fine woven linen canvas warp & weft grain
    c.strokeStyle = 'rgba(20,12,4,0.045)'; c.lineWidth = 1;
    for (y = 0; y < h; y += 3) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke(); }
    c.strokeStyle = 'rgba(255,240,210,0.025)';
    for (x = 0; x < w; x += 3) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); c.stroke(); }

    // 2. Painterly impasto directional brush strokes
    for (i = 0; i < 1100; i++) {
      x = r() * w; y = r() * h; var a = r() * 6.28, l = 4 + r() * 14;
      c.strokeStyle = r() < 0.48 ? 'rgba(255,238,205,0.038)' : 'rgba(18,9,2,0.055)';
      c.lineWidth = 1 + r() * 2.4;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }

    // 3. Delicate centuries-old craquelure (varnish crack network)
    c.strokeStyle = 'rgba(14,7,2,0.18)'; c.lineWidth = 0.55;
    for (i = 0; i < 34; i++) {
      x = r() * w; y = r() * h; c.beginPath(); c.moveTo(x, y);
      for (var k = 0; k < 7; k++) { x += (r() - 0.5) * 24; y += (r() - 0.5) * 24; c.lineTo(x, y); }
      c.stroke();
    }

    // 4. Warm antique amber gallery varnish + Rembrandt frame-edge vignette
    c.fillStyle = 'rgba(78,46,12,0.18)'; c.fillRect(0, 0, w, h);
    var vg = c.createRadialGradient(w * 0.48, h * 0.40, h * 0.18, w * 0.5, h * 0.5, h * 0.74);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.72, 'rgba(12,7,2,0.28)');
    vg.addColorStop(1, 'rgba(8,4,1,0.72)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);

    var sheen = c.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,244,218,0.08)');
    sheen.addColorStop(0.32, 'rgba(255,244,218,0)');
    sheen.addColorStop(1, 'rgba(45,25,6,0.14)');
    c.fillStyle = sheen; c.fillRect(0, 0, w, h);

    return (finishCache[key] = cv);
  }

  function paint(c, w, h, sp, st, x0, y0) {
    st = st || {};
    var u = w / 100, H = h / u;
    c.save();
    c.translate(x0 || 0, y0 || 0);
    c.beginPath(); c.rect(0, 0, w, h); c.clip();
    c.scale(u, u);
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (sp.kind === 'human') { backdrop(c, H, sp); human(c, H, sp, st); }
    else if (sp.kind === 'cat') { backdrop(c, H, sp); cat(c, H, sp, st); }
    else scene(c, H, sp);
    c.restore();
    c.drawImage(finish(w, h), x0 || 0, y0 || 0);
  }

  root.MagicPortraits = { paint: paint, randomSpec: randomSpec, rng: rng };
})(window);
