/* Minest · 魔法阶梯塔 — the paintings. Everything is painted here with canvas strokes: no photograph, no film still, no
   likeness of anyone. paint() draws one picture from a description (who: skin, hair, hat, collar, robe … or a
   landscape, a ship, a bowl of fruit, a cat) and a state (where the eyes look, how far the lids and the mouth are
   open, the tilt of the head), so the same call paints the hundreds of still pictures once and the living ones
   again and again as they blink, follow you with their eyes and speak. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  function rng(seed) { var a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = function (v) { return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); }; return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); }
  var SKIN = ['#f0c9a4', '#e8b88f', '#d9a074', '#b97f55', '#8d5a3b', '#f4d6bc', '#c98f66'], HAIR = ['#2b1d16', '#5a3a22', '#8a5a2e', '#c9a25a', '#d9d4c8', '#7a2e1e', '#111114', '#a8a39a'],
    ROBE = ['#5a1f2a', '#1f3a5a', '#274a34', '#4a2a5a', '#6a4a1e', '#2a2a30', '#7a2a1e', '#1f4a4a', '#3a2a1a', '#8a6a2a'], BG = [['#3a2a1c', '#120c08'], ['#2a3230', '#0c1110'], ['#3a2428', '#140a0c'], ['#2c2a3a', '#0c0b14'], ['#40341e', '#140f06'], ['#243038', '#0a0f12']];
  var HAIRS = ['bun', 'long', 'short', 'bald', 'curls', 'wild'], HATS = ['', '', '', 'point', 'cap', 'crown', 'hood', 'turban'], COLLARS = ['ruff', 'lace', 'high', 'plain', 'chain'], BEARDS = ['', '', '', 'long', 'short', 'mustache'];
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  /** a description of a picture nobody has seen before */
  function randomSpec(r) {
    var k = r(), bg = pick(r, BG);
    if (k < 0.09) return { kind: 'land', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.14) return { kind: 'ship', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.19) return { kind: 'still', bg0: bg[1], bg1: bg[0], seed: Math.floor(r() * 1e6) };
    if (k < 0.23) return { kind: 'cat', bg0: bg[1], bg1: bg[0], fur: pick(r, ['#d98a3a', '#3a3a40', '#e8e2d6', '#8a6a4a']), eye: pick(r, ['#9acb5a', '#e0b23a', '#6ab0d9']), collar: 'ruff', robe: pick(r, ROBE), hat: r() < 0.4 ? 'crown' : '' };
    var beard = pick(r, BEARDS), hair = pick(r, HAIRS);
    return { kind: 'human', bg0: bg[1], bg1: bg[0], skin: pick(r, SKIN), hairc: pick(r, HAIR), hair: hair, hat: pick(r, HATS), collar: pick(r, COLLARS), robe: pick(r, ROBE), trim: pick(r, ['#c9a14a', '#d9d4c8', '#8a1f2a', '#2a4a6a']),
      beard: hair === 'bun' || hair === 'long' ? (r() < 0.25 ? beard : '') : beard, eye: pick(r, ['#4a3220', '#3a5a7a', '#4a6a3a', '#6a5a3a', '#2a2a2a']), glasses: r() < 0.14, wide: 0.92 + r() * 0.2, smile: r() * 1.4 - 0.3, back: pick(r, ['', '', 'curtain', 'column', 'window', 'books']), age: r() };
  }
  function backdrop(c, H, sp) {
    var g = c.createRadialGradient(46, H * 0.36, 4, 50, H * 0.5, H * 0.8); g.addColorStop(0, sp.bg1); g.addColorStop(1, sp.bg0); c.fillStyle = g; c.fillRect(0, 0, 100, H);
    if (sp.back === 'curtain') { c.fillStyle = 'rgba(120,30,40,.55)'; c.beginPath(); c.moveTo(62, 0); c.bezierCurveTo(70, H * 0.3, 60, H * 0.5, 78, H * 0.75); c.lineTo(100, H * 0.8); c.lineTo(100, 0); c.fill(); c.strokeStyle = 'rgba(40,8,12,.5)'; c.lineWidth = 0.7; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(70 + i * 6.5, 0); c.bezierCurveTo(76 + i * 6, H * 0.3, 70 + i * 6, H * 0.5, 82 + i * 5, H * 0.78); c.stroke(); } }
    else if (sp.back === 'column') { c.fillStyle = 'rgba(190,175,150,.32)'; c.fillRect(8, 0, 15, H); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(19, 0, 4, H); c.fillStyle = 'rgba(210,195,170,.3)'; c.fillRect(5, H * 0.78, 21, 5); }
    else if (sp.back === 'window') { c.fillStyle = 'rgba(110,150,180,.5)'; c.fillRect(66, H * 0.1, 26, H * 0.34); c.fillStyle = 'rgba(60,90,70,.6)'; c.beginPath(); c.moveTo(66, H * 0.44); c.quadraticCurveTo(78, H * 0.3, 92, H * 0.44); c.fill(); c.strokeStyle = 'rgba(30,20,12,.9)'; c.lineWidth = 1.3; c.strokeRect(66, H * 0.1, 26, H * 0.34); c.beginPath(); c.moveTo(79, H * 0.1); c.lineTo(79, H * 0.44); c.stroke(); }
    else if (sp.back === 'books') { for (var b = 0; b < 16; b++) { c.fillStyle = ['rgba(120,40,40,.5)', 'rgba(40,70,100,.5)', 'rgba(110,90,40,.5)', 'rgba(50,90,60,.5)'][b % 4]; c.fillRect(2 + b * 6.1, H * 0.12 + (b % 3) * 1.5, 5.4, H * 0.2 - (b % 3) * 1.5); } c.fillStyle = 'rgba(40,26,14,.8)'; c.fillRect(0, H * 0.32, 100, 2.2); }
  }
  function eye(c, ex, ey, sp, st, sd, cat) {
    var rx = cat ? 4.3 : 3.0, ry = cat ? 3.2 : 1.8, gx = (st.gx || 0) * 1.25, gy = (st.gy || 0) * 0.7, blink = st.blink || 0;
    c.save(); ell(c, ex, ey, rx, ry, cat ? -sd * 0.25 : 0); c.clip();
    c.fillStyle = cat ? sp.eye : '#f4efe4'; c.fillRect(ex - 6, ey - 5, 12, 10);
    if (cat) { c.fillStyle = '#121212'; ell(c, ex + gx, ey + gy * 0.6, 0.75 + (st.wide || 0) * 1.2, 2.7); c.fill(); }
    else { c.fillStyle = sp.eye; ell(c, ex + gx * 0.85, ey + gy, 1.6, 1.6); c.fill(); c.fillStyle = '#0c0a08'; ell(c, ex + gx * 0.85, ey + gy, 0.75, 0.75); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; ell(c, ex + gx - 0.6, ey + gy - 0.7, 0.42, 0.42); c.fill();
    c.fillStyle = 'rgba(40,20,10,.22)'; c.fillRect(ex - 6, ey - 5, 12, 3.4);
    c.fillStyle = cat ? sp.fur : shade(sp.skin, -0.08); c.fillRect(ex - 6, ey - ry - 0.5, 12, 0.7 + blink * (ry * 2 + 0.4));
    c.restore();
    c.strokeStyle = cat ? 'rgba(20,12,8,.9)' : 'rgba(50,28,18,.85)'; c.lineWidth = 0.55; c.beginPath(); c.ellipse(ex, ey + blink * ry * 0.9, rx, Math.max(0.2, ry * (1 - blink)), cat ? -sd * 0.25 : 0, Math.PI, TAU); c.stroke();
  }
  function human(c, H, sp, st) {
    var hy = H * 0.4, w = sp.wide || 1, rx = 14.6 * w, ry = 18.6, skin = sp.skin, i, mouth = st.mouth || 0, brow = st.brow || 0, my = hy + 10.6;
    c.save(); c.translate(50, H * 0.72); c.rotate(st.tilt || 0); c.translate(-50 + (st.sway || 0), -H * 0.72);
    /* hair behind */
    c.fillStyle = sp.hairc;
    if (sp.hair === 'long') { ell(c, 50, hy + 9, rx + 6, 30); c.fill(); }
    if (sp.hair === 'curls') for (i = 0; i < 9; i++) { ell(c, 50 - rx - 2 + (i % 2) * 2, hy - 8 + i * 4.2, 5, 4); c.fill(); ell(c, 50 + rx + 2 - (i % 2) * 2, hy - 8 + i * 4.2, 5, 4); c.fill(); }
    if (sp.hair === 'wild') for (i = 0; i < 13; i++) { var a = Math.PI + i / 12 * Math.PI; c.beginPath(); c.moveTo(50 + Math.cos(a) * (rx - 2), hy - 3 + Math.sin(a) * (ry - 3)); c.lineTo(50 + Math.cos(a) * (rx + 9 + (i % 3) * 2), hy - 4 + Math.sin(a) * (ry + 8 + (i % 2) * 3)); c.lineTo(50 + Math.cos(a + 0.2) * (rx - 2), hy - 3 + Math.sin(a + 0.2) * (ry - 3)); c.fill(); }
    if (sp.hat === 'hood') { c.fillStyle = shade(sp.robe, -0.15); ell(c, 50, hy - 1, rx + 7, ry + 7); c.fill(); }
    /* shoulders */
    var g = c.createLinearGradient(10, 0, 92, 0); g.addColorStop(0, shade(sp.robe, 0.12)); g.addColorStop(0.55, sp.robe); g.addColorStop(1, shade(sp.robe, -0.45));
    c.fillStyle = g; c.beginPath(); c.moveTo(2, H + 2); c.bezierCurveTo(5, H * 0.74, 26, H * 0.67, 41, H * 0.63); c.lineTo(59, H * 0.63); c.bezierCurveTo(74, H * 0.67, 95, H * 0.74, 98, H + 2); c.fill();
    c.strokeStyle = sp.trim; c.lineWidth = 1.5; c.beginPath(); c.moveTo(43, H * 0.66); c.lineTo(50, H * 0.8); c.lineTo(57, H * 0.66); c.stroke();
    c.fillStyle = sp.trim; for (i = 0; i < 4; i++) { ell(c, 50, H * 0.83 + i * 5, 1.1, 1.1); c.fill(); }
    /* neck */
    c.fillStyle = shade(skin, -0.2); c.beginPath(); c.moveTo(43.5, hy + 13); c.lineTo(56.5, hy + 13); c.lineTo(58, H * 0.66); c.lineTo(42, H * 0.66); c.fill();
    /* collar */
    if (sp.collar === 'ruff') { for (i = -5; i <= 5; i++) { c.fillStyle = '#efe9da'; ell(c, 50 + i * 4.9, H * 0.64 + Math.abs(i) * 0.55, 4.1, 3.3); c.fill(); c.strokeStyle = 'rgba(90,80,60,.5)'; c.lineWidth = 0.4; c.stroke(); } }
    else if (sp.collar === 'lace') { c.fillStyle = '#efe9da'; c.beginPath(); c.moveTo(42, H * 0.635); c.lineTo(58, H * 0.635); c.lineTo(54, H * 0.79); c.lineTo(50, H * 0.74); c.lineTo(46, H * 0.79); c.fill(); c.strokeStyle = 'rgba(90,80,60,.5)'; c.lineWidth = 0.4; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(44 + i * 0.8, H * 0.66 + i * 3.6); c.lineTo(56 - i * 0.8, H * 0.66 + i * 3.6); c.stroke(); } }
    else if (sp.collar === 'high') { c.fillStyle = shade(sp.robe, -0.3); c.beginPath(); c.moveTo(39, H * 0.66); c.lineTo(44, hy + 12); c.lineTo(50, H * 0.69); c.lineTo(56, hy + 12); c.lineTo(61, H * 0.66); c.lineTo(50, H * 0.73); c.fill(); }
    else if (sp.collar === 'chain') { c.strokeStyle = '#d9b45a'; c.lineWidth = 1.2; c.setLineDash([1.6, 1]); c.beginPath(); c.moveTo(34, H * 0.68); c.quadraticCurveTo(50, H * 0.86, 66, H * 0.68); c.stroke(); c.setLineDash([]); c.fillStyle = '#d9b45a'; ell(c, 50, H * 0.775, 2.6, 2.6); c.fill(); c.fillStyle = '#8a1f2a'; ell(c, 50, H * 0.775, 1.3, 1.3); c.fill(); }
    else if (sp.collar === 'gorget') { c.fillStyle = '#9aa0a8'; c.beginPath(); c.moveTo(30, H * 0.7); c.quadraticCurveTo(50, H * 0.6, 70, H * 0.7); c.quadraticCurveTo(50, H * 0.82, 30, H * 0.7); c.fill(); c.strokeStyle = '#5a6068'; c.lineWidth = 0.6; c.stroke(); c.fillStyle = '#8a9098'; ell(c, 20, H * 0.76, 13, 8); c.fill(); ell(c, 80, H * 0.76, 13, 8); c.fill(); }
    /* ears, head */
    c.fillStyle = shade(skin, -0.12); ell(c, 50 - rx + 0.5, hy + 1, 2.4, 4); c.fill(); ell(c, 50 + rx - 0.5, hy + 1, 2.4, 4); c.fill();
    g = c.createRadialGradient(44, hy - 6, 2, 50, hy, ry + 3); g.addColorStop(0, shade(skin, 0.14)); g.addColorStop(0.6, skin); g.addColorStop(1, shade(skin, -0.3));
    function head() { c.beginPath(); c.moveTo(50 - rx, hy - 4); c.bezierCurveTo(50 - rx, hy - ry - 6, 50 + rx, hy - ry - 6, 50 + rx, hy - 4); c.bezierCurveTo(50 + rx, hy + 9, 50 + rx * 0.62, hy + ry, 50, hy + ry + 0.6); c.bezierCurveTo(50 - rx * 0.62, hy + ry, 50 - rx, hy + 9, 50 - rx, hy - 4); }
    c.fillStyle = 'rgba(40,15,5,.38)'; ell(c, 51, hy + ry + 1.6, 8.5, 3.2); c.fill();
    c.fillStyle = g; head(); c.fill();
    c.save(); head(); c.clip(); var sh = c.createLinearGradient(50 - 2, 0, 50 + rx, 0); sh.addColorStop(0, 'rgba(70,28,12,0)'); sh.addColorStop(1, 'rgba(70,28,12,.42)'); c.fillStyle = sh; c.fillRect(50 - 2, hy - ry - 8, rx + 4, ry * 2 + 12);
    sh = c.createLinearGradient(0, hy + 8, 0, hy + ry + 1); sh.addColorStop(0, 'rgba(70,28,12,0)'); sh.addColorStop(1, 'rgba(70,28,12,.3)'); c.fillStyle = sh; c.fillRect(50 - rx, hy + 8, rx * 2, ry); c.fillStyle = 'rgba(255,240,220,.16)'; ell(c, 44.5, hy - 9, 5.5, 3.2, -0.3); c.fill(); ell(c, 48.6, hy + 3.2, 1, 3, 0); c.fill(); c.restore();
    c.fillStyle = 'rgba(200,80,70,.16)'; ell(c, 50 - 8, hy + 5.5, 3.6, 2.6); c.fill(); ell(c, 50 + 8, hy + 5.5, 3.6, 2.6); c.fill();
    if (sp.age > 0.7) { c.strokeStyle = 'rgba(70,40,25,.28)'; c.lineWidth = 0.4; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(42, hy - 10 - i * 1.7); c.quadraticCurveTo(50, hy - 11 - i * 1.7, 58, hy - 10 - i * 1.7); c.stroke(); } }
    /* beard under the mouth */
    if (sp.beard === 'long') { c.fillStyle = sp.hairc; c.beginPath(); c.moveTo(50 - rx + 1, hy + 4); c.bezierCurveTo(50 - rx - 2, hy + 24, 44, H * 0.86, 50, H * 0.92); c.bezierCurveTo(56, H * 0.86, 50 + rx + 2, hy + 24, 50 + rx - 1, hy + 4); c.bezierCurveTo(56, hy + 9, 44, hy + 9, 50 - rx + 1, hy + 4); c.fill(); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 0.45; for (i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(50 + i * 3, hy + 14); c.quadraticCurveTo(50 + i * 3.4, H * 0.75, 50 + i * 1.4, H * 0.88); c.stroke(); } }
    else if (sp.beard === 'short') { c.fillStyle = sp.hairc; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(50 - rx + 1, hy + 5); c.bezierCurveTo(50 - rx, hy + 16, 44, hy + ry + 4, 50, hy + ry + 4.5); c.bezierCurveTo(56, hy + ry + 4, 50 + rx, hy + 16, 50 + rx - 1, hy + 5); c.bezierCurveTo(56, hy + 10, 44, hy + 10, 50 - rx + 1, hy + 5); c.fill(); c.globalAlpha = 1; }
    /* eyes, brows, nose */
    eye(c, 50 - 6.3, hy - 1.6, sp, st, -1); eye(c, 50 + 6.3, hy - 1.6, sp, st, 1);
    c.strokeStyle = shade(sp.hairc === '#d9d4c8' ? '#8a857a' : sp.hairc, -0.1); c.lineWidth = 1.15; c.lineCap = 'round';
    c.beginPath(); c.moveTo(50 - 10.4, hy - 6.2 - brow * 0.6); c.quadraticCurveTo(50 - 6.5, hy - 8 - brow * 2, 50 - 2.6, hy - 6.4 - brow * 1.2 + (st.frown || 0) * 1.5); c.stroke();
    c.beginPath(); c.moveTo(50 + 10.4, hy - 6.2 - brow * 0.6); c.quadraticCurveTo(50 + 6.5, hy - 8 - brow * 2, 50 + 2.6, hy - 6.4 - brow * 1.2 + (st.frown || 0) * 1.5); c.stroke();
    c.strokeStyle = 'rgba(90,45,30,.55)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(50.6, hy - 1); c.quadraticCurveTo(47.2, hy + 5.2, 49, hy + 6.4); c.quadraticCurveTo(50.5, hy + 7, 52.4, hy + 6.2); c.stroke();
    /* mouth */
    if (mouth < 0.07) { c.strokeStyle = '#8a3a34'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(45, my); c.quadraticCurveTo(50, my + 1 + (sp.smile || 0) * 2.2, 55, my); c.stroke(); }
    else { c.fillStyle = '#3a1210'; ell(c, 50, my + mouth * 1.1, 4.3 + mouth * 0.9, 0.9 + mouth * 3.3); c.fill(); c.save(); c.clip(); c.fillStyle = '#efe6d6'; c.fillRect(44, my - 3, 12, 2.5 + mouth * 0.5); c.fillStyle = '#b84a48'; ell(c, 50, my + mouth * 4.2, 3.2, 1.8); c.fill(); c.restore(); c.strokeStyle = '#9a4640'; c.lineWidth = 0.9; ell(c, 50, my + mouth * 1.1, 4.3 + mouth * 0.9, 0.9 + mouth * 3.3); c.stroke(); }
    if (sp.beard === 'mustache' || sp.beard === 'long') { c.fillStyle = sp.hairc; c.beginPath(); c.moveTo(50, my - 3.2); c.bezierCurveTo(46, my - 4.4, 42, my - 1.5, 40.5, my + 1); c.bezierCurveTo(44, my - 0.2, 47, my - 0.8, 50, my - 1.6); c.bezierCurveTo(53, my - 0.8, 56, my - 0.2, 59.5, my + 1); c.bezierCurveTo(58, my - 1.5, 54, my - 4.4, 50, my - 3.2); c.fill(); }
    /* hair in front */
    c.fillStyle = sp.hairc;
    if (sp.hair !== 'bald' && sp.hat !== 'hood') { c.beginPath(); c.moveTo(50 - rx - 0.6, hy - 2); c.bezierCurveTo(50 - rx - 1.5, hy - ry - 9, 50 + rx + 1.5, hy - ry - 9, 50 + rx + 0.6, hy - 2); c.bezierCurveTo(50 + rx - 1, hy - 11, 56, hy - 15.5, 50, hy - 14.5); c.bezierCurveTo(44, hy - 15.5, 50 - rx + 1, hy - 11, 50 - rx - 0.6, hy - 2); c.fill(); }
    if (sp.hair === 'bun') { ell(c, 50, hy - ry - 6.5, 6.5, 5.5); c.fill(); }
    if (sp.hair !== 'bald' && sp.hat !== 'hood') { c.strokeStyle = 'rgba(255,235,200,.16)'; c.lineWidth = 0.7; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(50 - 10 + i * 2.4, hy - 9 - i * 1.3); c.quadraticCurveTo(50 - 4 + i * 2, hy - ry - 3.5, 50 + 3 + i * 2, hy - ry - 1.5 + i * 0.6); c.stroke(); } c.fillStyle = sp.hairc; }
    if (sp.hair === 'curls') for (i = 0; i < 7; i++) { ell(c, 50 - 12 + i * 4, hy - ry - 1.5 + Math.abs(i - 3) * 1.1, 4, 3.6); c.fill(); }
    /* hats */
    if (sp.hat === 'point') { c.fillStyle = shade(sp.robe, -0.25); c.beginPath(); c.moveTo(50 - 13, hy - 13); c.quadraticCurveTo(50 - 2, hy - 30, 50 + 7, hy - 47); c.quadraticCurveTo(50 + 9, hy - 28, 50 + 13, hy - 13); c.fill(); ell(c, 50, hy - 12.5, 24, 4.6); c.fill(); c.fillStyle = sp.trim; c.fillRect(50 - 12.6, hy - 17.5, 25.6, 2.6); for (i = 0; i < 4; i++) { ell(c, 50 - 4 + i * 3.5, hy - 24 - i * 4.6, 0.7, 0.7); c.fill(); } }
    else if (sp.hat === 'cap') { c.fillStyle = shade(sp.robe, -0.1); ell(c, 50 + 2, hy - 15.5, 17.5, 8); c.fill(); c.fillStyle = sp.trim; ell(c, 50 + 13, hy - 20, 1.6, 1.6); c.fill(); c.strokeStyle = sp.trim; c.lineWidth = 0.7; c.beginPath(); c.moveTo(50 + 13, hy - 20); c.quadraticCurveTo(50 + 22, hy - 30, 50 + 17, hy - 37); c.stroke(); }
    else if (sp.hat === 'crown') { c.fillStyle = '#d9b45a'; c.beginPath(); c.moveTo(50 - 12, hy - 13); c.lineTo(50 - 13.5, hy - 25); c.lineTo(50 - 7.5, hy - 19); c.lineTo(50 - 3.5, hy - 27); c.lineTo(50, hy - 19); c.lineTo(50 + 3.5, hy - 27); c.lineTo(50 + 7.5, hy - 19); c.lineTo(50 + 13.5, hy - 25); c.lineTo(50 + 12, hy - 13); c.fill(); c.fillStyle = '#8a1f2a'; [-7.5, 0, 7.5].forEach(function (x) { ell(c, 50 + x, hy - 15.6, 1.2, 1.2); c.fill(); }); }
    else if (sp.hat === 'turban') { c.fillStyle = shade(sp.trim, -0.05); ell(c, 50, hy - 15, 17, 9.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.6; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(34, hy - 14 + i * 1.6); c.quadraticCurveTo(50, hy - 26 + i * 4, 66, hy - 15 + i * 1.2); c.stroke(); } c.fillStyle = '#d9b45a'; ell(c, 50, hy - 14, 2, 2.6); c.fill(); }
    else if (sp.hat === 'helm') { c.fillStyle = '#8f96a0'; c.beginPath(); c.moveTo(50 - rx - 2.5, hy + 8); c.bezierCurveTo(50 - rx - 4, hy - ry - 12, 50 + rx + 4, hy - ry - 12, 50 + rx + 2.5, hy + 8); c.lineTo(50 + rx - 2.5, hy + 9); c.bezierCurveTo(50 + rx - 1, hy - 8, 56, hy - 11, 50, hy - 11); c.bezierCurveTo(44, hy - 11, 50 - rx + 1, hy - 8, 50 - rx + 2.5, hy + 9); c.fill(); c.strokeStyle = '#5a6068'; c.lineWidth = 0.6; c.stroke(); c.fillStyle = '#b8bec6'; c.fillRect(48.8, hy - ry - 9, 2.4, 14); c.fillStyle = '#a82a2a'; c.beginPath(); c.moveTo(50, hy - ry - 9); c.bezierCurveTo(60, hy - ry - 24, 76, hy - ry - 14, 72, hy - ry + 2); c.bezierCurveTo(68, hy - ry - 8, 58, hy - ry - 10, 50, hy - ry - 9); c.fill(); }
    else if (sp.hat === 'hood') { c.fillStyle = shade(sp.robe, -0.15); c.beginPath(); c.moveTo(50 - rx - 5, hy + 12); c.bezierCurveTo(50 - rx - 9, hy - ry - 14, 50 + rx + 9, hy - ry - 14, 50 + rx + 5, hy + 12); c.lineTo(50 + rx - 1, hy + 2); c.bezierCurveTo(50 + rx, hy - ry - 3, 50 - rx, hy - ry - 3, 50 - rx + 1, hy + 2); c.fill(); }
    else if (sp.hat === 'chef') { c.fillStyle = '#f2ede2'; c.fillRect(50 - 11, hy - 23, 22, 9); [-9, -3, 3, 9].forEach(function (x, j) { ell(c, 50 + x, hy - 25 - (j % 2) * 2, 6, 6); c.fill(); }); c.strokeStyle = 'rgba(90,80,60,.4)'; c.lineWidth = 0.4; c.strokeRect(50 - 11, hy - 17.5, 22, 3.5); }
    if (sp.glasses === 'half') { c.strokeStyle = '#d9c88a'; c.lineWidth = 0.6; [-1, 1].forEach(function (sd) { c.beginPath(); c.ellipse(50 + sd * 6.3, hy + 0.6, 4.2, 2.6, 0, 0, Math.PI); c.closePath(); c.stroke(); }); c.beginPath(); c.moveTo(50 - 2.1, hy + 0.6); c.lineTo(50 + 2.1, hy + 0.6); c.stroke(); }
    else if (sp.glasses) { c.strokeStyle = '#c9a14a'; c.lineWidth = 0.7; ell(c, 50 - 6.3, hy - 1.4, 4.4, 3.7); c.stroke(); ell(c, 50 + 6.3, hy - 1.4, 4.4, 3.7); c.stroke(); c.beginPath(); c.moveTo(50 - 1.9, hy - 1.8); c.lineTo(50 + 1.9, hy - 1.8); c.stroke(); }
    if (sp.prop === 'scroll') { c.fillStyle = '#e6d6a8'; c.save(); c.translate(76, H * 0.86); c.rotate(-0.3); c.fillRect(-9, -5, 18, 12); c.strokeStyle = 'rgba(90,60,30,.6)'; c.lineWidth = 0.4; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-7, -3 + i * 2.6); c.quadraticCurveTo(0, -4.5 + i * 2.6 + (i % 2) * 2, 7, -3 + i * 2.6); c.stroke(); } c.restore(); }
    if (sp.prop === 'flask') { c.fillStyle = 'rgba(120,220,170,.75)'; c.beginPath(); c.moveTo(20, H * 0.78); c.lineTo(23, H * 0.78); c.lineTo(23, H * 0.84); c.lineTo(29, H * 0.95); c.lineTo(14, H * 0.95); c.lineTo(20, H * 0.84); c.fill(); c.strokeStyle = 'rgba(230,250,240,.7)'; c.lineWidth = 0.5; c.stroke(); for (i = 0; i < 3; i++) { c.fillStyle = 'rgba(230,255,240,.6)'; ell(c, 21.5 + (i % 2) * 1.5, H * 0.74 - i * 4 - ((st.time || 0) * 3 % 4), 0.8 + i * 0.3, 0.8 + i * 0.3); c.fill(); } }
    if (sp.prop === 'star') { c.fillStyle = '#ffe9a6'; for (i = 0; i < 6; i++) { var sx = [14, 84, 22, 90, 10, 78][i], sy = [H * 0.12, H * 0.1, H * 0.3, H * 0.28, H * 0.5, H * 0.46][i], tw = 0.7 + 0.5 * Math.sin((st.time || 0) * 2 + i * 1.7); c.beginPath(); for (var k = 0; k < 8; k++) { var rr = k % 2 ? 0.6 : 1.9 * tw, aa = k * Math.PI / 4; c.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); } c.fill(); } }
    if (sp.prop === 'ladle') { c.strokeStyle = '#8a857a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(82, H * 0.98); c.lineTo(86, H * 0.7); c.stroke(); c.fillStyle = '#9a958a'; ell(c, 86.5, H * 0.68, 4, 3); c.fill(); for (i = 0; i < 3; i++) { c.strokeStyle = 'rgba(240,240,240,' + (0.35 - i * 0.08) + ')'; c.lineWidth = 0.7; c.beginPath(); var oy = ((st.time || 0) * 4 + i * 5) % 14; c.moveTo(86 + i * 1.5, H * 0.64 - oy); c.quadraticCurveTo(89 + i, H * 0.6 - oy, 86 + i, H * 0.56 - oy); c.stroke(); } }
    c.restore();
  }
  function cat(c, H, sp, st) {
    var hy = H * 0.45, i, fur = sp.fur, mouth = st.mouth || 0;
    c.save(); c.translate(50, H * 0.75); c.rotate(st.tilt || 0); c.translate(-50, -H * 0.75);
    var g = c.createLinearGradient(10, 0, 92, 0); g.addColorStop(0, shade(sp.robe, 0.12)); g.addColorStop(1, shade(sp.robe, -0.4)); c.fillStyle = g; c.beginPath(); c.moveTo(10, H + 2); c.bezierCurveTo(12, H * 0.76, 32, H * 0.68, 42, H * 0.66); c.lineTo(58, H * 0.66); c.bezierCurveTo(68, H * 0.68, 88, H * 0.76, 90, H + 2); c.fill();
    c.fillStyle = fur; [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(50 + sd * 6, hy - 14); c.lineTo(50 + sd * 19, hy - 31); c.lineTo(50 + sd * 21, hy - 8); c.fill(); }); c.fillStyle = '#e8a0a0'; [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(50 + sd * 10.5, hy - 15); c.lineTo(50 + sd * 17.6, hy - 25.5); c.lineTo(50 + sd * 18.6, hy - 12); c.fill(); });
    g = c.createRadialGradient(44, hy - 6, 2, 50, hy, 26); g.addColorStop(0, shade(fur, 0.18)); g.addColorStop(1, shade(fur, -0.25)); c.fillStyle = g; ell(c, 50, hy, 22, 18.5); c.fill();
    c.fillStyle = shade(fur, 0.35); ell(c, 50, hy + 8, 9.5, 7); c.fill();
    c.strokeStyle = shade(fur, -0.4); c.lineWidth = 0.9; for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(50 + i * 4, hy - 17.5); c.lineTo(50 + i * 3, hy - 11); c.stroke(); }
    for (i = 0; i < 5; i++) c.fillStyle = '#efe9da', ell(c, 28 + i * 11, H * 0.67 + Math.abs(i - 2) * 0.8, 6.4, 4), c.fill();
    eye(c, 50 - 9, hy - 2.5, sp, st, -1, true); eye(c, 50 + 9, hy - 2.5, sp, st, 1, true);
    c.fillStyle = '#d98a8a'; c.beginPath(); c.moveTo(47.6, hy + 4.6); c.lineTo(52.4, hy + 4.6); c.lineTo(50, hy + 7.4); c.fill();
    c.strokeStyle = 'rgba(40,20,14,.8)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(50, hy + 7.4); c.lineTo(50, hy + 9.2); c.quadraticCurveTo(47, hy + 11.5 + mouth, 44.6, hy + 9.4); c.moveTo(50, hy + 9.2); c.quadraticCurveTo(53, hy + 11.5 + mouth, 55.4, hy + 9.4); c.stroke();
    if (mouth > 0.08) { c.fillStyle = '#5a1a1a'; ell(c, 50, hy + 10.6 + mouth * 1.4, 2.6, 0.6 + mouth * 2.6); c.fill(); c.fillStyle = '#e88a8a'; ell(c, 50, hy + 11.6 + mouth * 2.6, 1.6, 1); c.fill(); }
    c.strokeStyle = 'rgba(250,245,235,.8)'; c.lineWidth = 0.35; [-1, 1].forEach(function (sd) { for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(50 + sd * 7, hy + 8 + i * 1.2); c.lineTo(50 + sd * 25, hy + 6 + i * 4.2); c.stroke(); } });
    if (sp.hat === 'crown') { c.fillStyle = '#d9b45a'; c.beginPath(); c.moveTo(42, hy - 16); c.lineTo(41, hy - 25); c.lineTo(45.5, hy - 20.5); c.lineTo(50, hy - 27); c.lineTo(54.5, hy - 20.5); c.lineTo(59, hy - 25); c.lineTo(58, hy - 16); c.fill(); c.fillStyle = '#8a1f2a'; ell(c, 50, hy - 18.4, 1.2, 1.2); c.fill(); }
    c.restore();
  }
  function scene(c, H, sp) {
    var r = rng(sp.seed), i;
    if (sp.kind === 'land') {
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#26324a'); g.addColorStop(0.55, '#c98a5a'); g.addColorStop(0.56, '#3a4a34'); g.addColorStop(1, '#151c14'); c.fillStyle = g; c.fillRect(0, 0, 100, H);
      c.fillStyle = 'rgba(255,236,190,.9)'; ell(c, 20 + r() * 60, H * 0.2 + r() * 12, 5, 5); c.fill();
      for (i = 0; i < 4; i++) { c.fillStyle = ['#2c3a4a', '#34463c', '#2a3a2c', '#1c2a1e'][i]; c.beginPath(); c.moveTo(0, H * (0.5 + i * 0.1)); for (var x = 0; x <= 100; x += 10) c.lineTo(x, H * (0.44 + i * 0.11) + Math.sin(x * 0.07 + r() * 6) * (7 - i) + r() * 3); c.lineTo(100, H); c.lineTo(0, H); c.fill(); }
      c.fillStyle = '#141a22'; var cx = 30 + r() * 40; c.fillRect(cx, H * 0.34, 5, H * 0.16); c.fillRect(cx + 8, H * 0.39, 9, H * 0.11); c.beginPath(); c.moveTo(cx - 1, H * 0.34); c.lineTo(cx + 2.5, H * 0.26); c.lineTo(cx + 6, H * 0.34); c.fill(); c.fillStyle = '#f2c96b'; c.fillRect(cx + 1.8, H * 0.39, 1.2, 2);
    } else if (sp.kind === 'ship') {
      g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a4654'); g.addColorStop(0.6, '#8a8f8a'); g.addColorStop(0.61, '#243a44'); g.addColorStop(1, '#0c1a20'); c.fillStyle = g; c.fillRect(0, 0, 100, H);
      for (i = 0; i < 7; i++) { c.strokeStyle = 'rgba(220,235,235,.25)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, H * (0.66 + i * 0.05)); for (x = 0; x <= 100; x += 8) c.quadraticCurveTo(x + 4, H * (0.64 + i * 0.05) + r() * 2, x + 8, H * (0.66 + i * 0.05)); c.stroke(); }
      c.fillStyle = '#3a2416'; c.beginPath(); c.moveTo(28, H * 0.6); c.lineTo(74, H * 0.6); c.lineTo(68, H * 0.68); c.lineTo(34, H * 0.68); c.fill(); c.strokeStyle = '#2a180e'; c.lineWidth = 1; c.beginPath(); c.moveTo(50, H * 0.6); c.lineTo(50, H * 0.2); c.moveTo(38, H * 0.6); c.lineTo(38, H * 0.32); c.moveTo(62, H * 0.6); c.lineTo(62, H * 0.3); c.stroke();
      c.fillStyle = '#e6dcc4'; [[50, 0.24, 15, 0.3], [38, 0.35, 11, 0.2], [62, 0.33, 11, 0.22]].forEach(function (s) { c.beginPath(); c.moveTo(s[0] - s[2] / 2, H * s[1]); c.quadraticCurveTo(s[0] + 3, H * (s[1] + s[3] / 2), s[0] - s[2] / 2, H * (s[1] + s[3])); c.lineTo(s[0] + s[2] / 2, H * (s[1] + s[3])); c.quadraticCurveTo(s[0] + s[2] / 2 + 3, H * (s[1] + s[3] / 2), s[0] + s[2] / 2, H * s[1]); c.fill(); });
    } else {
      g = c.createRadialGradient(40, H * 0.4, 4, 50, H * 0.5, H * 0.8); g.addColorStop(0, sp.bg1); g.addColorStop(1, sp.bg0); c.fillStyle = g; c.fillRect(0, 0, 100, H);
      c.fillStyle = '#4a2e1a'; c.fillRect(0, H * 0.72, 100, H * 0.28); c.fillStyle = '#8a857a'; c.beginPath(); c.moveTo(24, H * 0.6); c.quadraticCurveTo(50, H * 0.86, 76, H * 0.6); c.fill(); c.fillRect(44, H * 0.72, 12, 3);
      [['#b8322a', 36, 0.56, 8], ['#d9a23a', 50, 0.53, 9], ['#6a8a3a', 63, 0.56, 7.5], ['#7a2a4a', 44, 0.47, 6], ['#c96a2a', 57, 0.46, 6.5]].forEach(function (f) { var gg = c.createRadialGradient(f[1] - 2, H * f[2] - 2, 1, f[1], H * f[2], f[3]); gg.addColorStop(0, shade(f[0], 0.4)); gg.addColorStop(1, shade(f[0], -0.35)); c.fillStyle = gg; ell(c, f[1], H * f[2], f[3], f[3]); c.fill(); });
      c.fillStyle = '#d9d2bc'; c.fillRect(80, H * 0.5, 3, H * 0.22); c.fillStyle = '#ffd98a'; ell(c, 81.5, H * 0.47, 1.6, 3); c.fill();
    }
  }
  var finishCache = {};
  /** what age does to a painting: a dark edge, brush marks, fine cracks, a sheen of varnish. One sheet per size, laid over each picture */
  function finish(w, h) {
    var key = w + 'x' + h; if (finishCache[key]) return finishCache[key];
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var c = cv.getContext('2d'), r = rng(w * 31 + h), i;
    var g = c.createRadialGradient(w / 2, h * 0.42, h * 0.2, w / 2, h / 2, h * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,2,.62)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (i = 0; i < 900; i++) { var x = r() * w, y = r() * h, a = r() * 6.3, l = 4 + r() * 12; c.strokeStyle = r() < 0.5 ? 'rgba(255,240,210,.035)' : 'rgba(20,10,0,.05)'; c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.strokeStyle = 'rgba(15,8,2,.16)'; c.lineWidth = 0.6; for (i = 0; i < 26; i++) { x = r() * w; y = r() * h; c.beginPath(); c.moveTo(x, y); for (var k = 0; k < 6; k++) { x += (r() - 0.5) * 26; y += (r() - 0.5) * 26; c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(86,52,14,.2)'; c.fillRect(0, 0, w, h);
    g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,245,220,.09)'); g.addColorStop(0.35, 'rgba(255,245,220,0)'); g.addColorStop(1, 'rgba(60,35,10,.12)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    return (finishCache[key] = cv);
  }
  function paint(c, w, h, sp, st, x0, y0) {
    st = st || {}; var u = w / 100, H = h / u;
    c.save(); c.translate(x0 || 0, y0 || 0); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(u, u); c.lineCap = 'round'; c.lineJoin = 'round';
    if (sp.kind === 'human') { backdrop(c, H, sp); human(c, H, sp, st); } else if (sp.kind === 'cat') { backdrop(c, H, sp); cat(c, H, sp, st); } else scene(c, H, sp);
    c.restore(); c.drawImage(finish(w, h), x0 || 0, y0 || 0);
  }
  root.MagicPortraits = { paint: paint, randomSpec: randomSpec, rng: rng };
})(window);
