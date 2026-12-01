
/* Minest · Spatial Home — voxel kit.
   Boxes with baked face shading and a shared 16×16 pixel grain (the same idea as santorini-world/textures.js:
   near-white pixel tiles tinted by vertex colour), merged into one BufferGeometry per part.
   Palette = the "aegean" theme of the voxel exhibition engine (ui/world-displays.js), so the room reads as the same
   world as the Santorini island. */
(function (root) {
  'use strict';
  var THREE = root.THREE;

  var PAL = {
    plaster: '#f3efe6', plaster2: '#e9e3d6', blue: '#2f6fd6', blueDeep: '#234fa6', blueSoft: '#8fb6ee', ink: '#1d2b4f',
    gold: '#f2c13d', brass: '#c79a3a', wood: '#8f5f3d', woodLight: '#b98a5a', woodDark: '#5d3f2a', metal: '#c9ced6',
    paper: '#fbf7ee', stone: '#d8d0c0', stone2: '#c9c0ae', grout: '#a79f8f', terracotta: '#c8744a', leaf: '#5f9a4a',
    leaf2: '#7fb35a', leafDark: '#3f7a3c', pink: '#e2569a', pink2: '#f08cbb', coral: '#ef7d6a', cork: '#d6b384',
    mint: '#9fc9b7', mintDark: '#7fae9b', dark: '#2b2f36', cream: '#f6ead0', straw: '#d9bb7c', sea: '#2b7fc4',
    red: '#d9463e', cyan: '#63e6ff', octo: '#f08aa8'
  };

  function rng(seed) {
    var a = seed | 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  var colCache = {};
  function lin(c) {
    if (colCache[c]) return colCache[c];
    var k = new THREE.Color(PAL[c] || c); k.convertSRGBToLinear();
    return (colCache[c] = [k.r, k.g, k.b]);
  }

  /* corner order per face is counter-clockwise seen from outside */
  var FACES = [
    { v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], n: [1, 0, 0], s: 0.90, u: 2, w: 1 },
    { v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], n: [-1, 0, 0], s: 0.86, u: 2, w: 1 },
    { v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], n: [0, 1, 0], s: 1.00, u: 0, w: 2 },
    { v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], n: [0, -1, 0], s: 0.66, u: 0, w: 2 },
    { v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], n: [0, 0, 1], s: 0.95, u: 0, w: 1 },
    { v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], n: [0, 0, -1], s: 0.82, u: 0, w: 1 }
  ];
  var TILE = 0.4;   // one 16 px grain tile per 0.4 m → 2.5 cm pixels

  function VB(seed) { this.p = []; this.n = []; this.c = []; this.uv = []; this.i = []; this.r = rng(seed || 7); }
  /* box by two corners; colour = palette name or hex; jit = brightness jitter (0…1) */
  VB.prototype.box = function (x0, y0, z0, x1, y1, z1, colour, jit) {
    var t;
    if (x0 > x1) { t = x0; x0 = x1; x1 = t; } if (y0 > y1) { t = y0; y0 = y1; y1 = t; } if (z0 > z1) { t = z0; z0 = z1; z1 = t; }
    var c = lin(colour), j = jit ? 1 + (this.r() - 0.5) * jit : 1, lo = [x0, y0, z0], hi = [x1, y1, z1];
    for (var f = 0; f < 6; f++) {
      var F = FACES[f], base = this.p.length / 3, s = F.s * j;
      for (var k = 0; k < 4; k++) {
        var q = F.v[k], px = q[0] ? hi[0] : lo[0], py = q[1] ? hi[1] : lo[1], pz = q[2] ? hi[2] : lo[2], P = [px, py, pz];
        this.p.push(px, py, pz); this.n.push(F.n[0], F.n[1], F.n[2]); this.c.push(c[0] * s, c[1] * s, c[2] * s);
        this.uv.push(P[F.u] / TILE, P[F.w] / TILE);
      }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  };
  /* box by centre of its base: (cx, y0, cz) with size w × h × d */
  VB.prototype.cb = function (cx, y0, cz, w, h, d, colour, jit) {
    return this.box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, colour, jit);
  };
  /* a stepped voxel ball / dome: cells of size s inside radius r around (cx, cy, cz); half = keep the upper half */
  VB.prototype.ball = function (cx, cy, cz, r, s, colour, jit, half, pick) {
    var n = Math.ceil(r / s);
    for (var ix = -n; ix <= n; ix++) for (var iy = half ? 0 : -n; iy <= n; iy++) for (var iz = -n; iz <= n; iz++) {
      var x = (ix + 0.5) * s, y = (iy + 0.5) * s, z = (iz + 0.5) * s, d = Math.sqrt(x * x + y * y + z * z);
      if (d > r) continue;
      if (d < r - s * 1.6) continue;                      // shell only — the inside is never seen
      var col = pick ? pick(this.r, x, y, z) : colour; if (!col) continue;
      this.box(cx + x - s / 2, cy + y - s / 2, cz + z - s / 2, cx + x + s / 2, cy + y + s / 2, cz + z + s / 2, col, jit);
    }
    return this;
  };
  VB.prototype.geometry = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  VB.prototype.mesh = function (material, noShadow) {
    var m = new THREE.Mesh(this.geometry(), material || MAT.solid());
    if (!noShadow) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };

  var grainTex = null;
  function grain() {
    if (grainTex) return grainTex;
    var c = document.createElement('canvas'); c.width = c.height = 16;
    var g = c.getContext('2d'), r = rng(4242), d = g.createImageData(16, 16);
    for (var i = 0; i < 256; i++) {
      var v = 0.93 + r() * 0.07; if (r() < 0.06) v -= 0.06; if (r() < 0.04) v += 0.03;
      var b = Math.max(0, Math.min(255, Math.round(v * 255)));
      d.data[i * 4] = b; d.data[i * 4 + 1] = b; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    grainTex = new THREE.CanvasTexture(c);
    grainTex.magFilter = THREE.NearestFilter; grainTex.minFilter = THREE.LinearMipMapLinearFilter;
    grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.encoding = THREE.sRGBEncoding;
    return grainTex;
  }
  var MAT = {
    solid: function () { return new THREE.MeshLambertMaterial({ vertexColors: true, map: grain() }); },
    glow: function (opacity) {
      return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: opacity != null && opacity < 1, opacity: opacity == null ? 1 : opacity, fog: false });
    },
    holo: function (opacity) {
      return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    }
  };

  root.SpatialVoxel = { VB: VB, PAL: PAL, MAT: MAT, rng: rng, lin: lin, get grainMap() { return grainTex; } };
})(window);

/* Minest · Spatial Home — block-style pixel icons (2026-11-13). Original 16×16 pixel art in a blocky voxel-game look,
   drawn as crisp SVG (one <rect> per run of pixels), so the room's buttons match the voxel room instead of emoji.
   Each icon: 16 rows × 16 characters, '.' = empty, other letters = colours from its palette (k = outline). */
(function (root) {
  'use strict';
  var P0 = { k: '#1b1b1f', w: '#f4f1e8', W: '#ffffff', g: '#7d7d84', G: '#4b4b52', d: '#2f2f35', s: '#b9b9bf',
    b: '#7a4a26', B: '#5a3418', o: '#c98a4a', y: '#f2c13d', Y: '#ffe27a', r: '#d0463a', R: '#8f2a22', p: '#f08cb0', P: '#c45b86',
    c: '#4fd2ff', C: '#1f8fc4', n: '#62c84a', N: '#2f7a2a', u: '#4a7fd6', U: '#2b4f9a', v: '#9a6bff', t: '#3a2a1a', a: '#e8d2a0' };
  var I = {
    typewriter: [
      '................', '................', '....kkkkkkkk....', '....kwwwwwwk....', '....kwkkkkwk....', '..kkkkkkkkkkkk..',
      '.kddddddddddddk.', '.kdGGGGGGGGGGdk.', '.kdGsGsGsGsGGdk.', '.kdGGGGGGGGGGdk.', '.kdGGsGsGsGsGdk.', '.kdGGGGGGGGGGdk.',
      '.kdGGGsssssGGdk.', '.kddddddddddddk.', '..kkkkkkkkkkkk..', '................'],
    planner: [
      '................', '...kkkkkkkkkk...', '..kUuuuuuuuuuk..', '..kUuwwwwwwwuk..', '.ksUuwkkkkkwuk..', '..kUuwwwwwwwuk..',
      '.ksUuwkkkkwwuk..', '..kUuwwwwwwwuk..', '.ksUuwkkkkkwuk..', '..kUuwwwwwwwuk..', '.ksUuwkkkwwwuk..', '..kUuwwwwwwwuk..',
      '..kUuuuuuuuuuk..', '..kUUUUUUUUUUk..', '...kkkkkkkkkk...', '................'],
    board: [
      '................', 'kkkkkkkkkkkkkkkk', 'kBBBBBBBBBBBBBBk', 'kBooooooooooooBk', 'kBoowwwoorooooBk', 'kBoowwwooaaaaoBk',
      'kBoowwwooaaaaoBk', 'kBooooooaaaaooBk', 'kBorooooooooooBk', 'kBoyyyyoowwwooBk', 'kBoyyyyoowwwooBk', 'kBoyyyyooooouoBk',
      'kBooooooooooooBk', 'kBBBBBBBBBBBBBBk', 'kkkkkkkkkkkkkkkk', '......kk.kk.....'],
    album: [
      '................', '..kkkkkkkkkkk...', '..kRrrrrrrrrrk..', '..kRrrrryrrrrk..', '..kRrrryyyrrrk..', '..kRryyyyyyyrk..',
      '..kRrryyyyyrrk..', '..kRrryyryyrrk..', '..kRrrrrrrrrrk..', '..kRrrrrrrrrrk..', '..kRaaaaaaaaak..', '..kRwwwwwwwwwk..',
      '..kRaaaaaaaaak..', '..kkkkkkkkkkkk..', '................', '................'],
    projector: [
      '................', '.......cc.......', '......cWWc......', '.....cWccWc.....', '......cWWc......', '.......cc.......',
      '......c..c......', '.....c....c.....', '....c......c....', '...kkkkkkkkkk...', '..kgggggggggggk.', '..kgsscccccssgk.',
      '..kGGGGGGGGGGGk.', '..kdddddddddddk.', '...kk.......kk..', '................'],
    ornament: [
      '................', '.....kkkkkk.....', '...kkcWccccckk..', '..kcWcccccccck..', '..kcWcnnncccck..', '.kccccnnnnccccck',
      '.kcccnnnnnncccck', '.kccNNnnnnNNccck', '..kcNNNNNNNNcck.', '..kccccccccccck.', '...kkkkkkkkkkk..', '....kyyyyyyyk...',
      '...kyYyyyyyYyk..', '...kkkkkkkkkkk..', '................', '................'],
    backpack: [
      '................', '.....kkkkkk.....', '....kBk..kBk....', '...kkkkkkkkkk...', '..kbbbbbbbbbbk..', '..kbooooooooBk..',
      '..kbooooooooBk..', '..kbkkkkkkkkBk..', '..kbbbbyybbbBk..', '..kbbbbyybbbBk..', '..kbooooooooBk..', '..kbobbbbbboBk..',
      '..kbobbbbbboBk..', '..kBBBBBBBBBBk..', '...kkkkkkkkkk...', '................'],
    gramophone: [
      '..........kkkk..', '........kkyyyk..', '.......kyyYYyk..', '......kyyYYyk...', '.....kyyyyk.....', '....kyyyk.......',
      '...kyyk.........', '...kk...........', '...k............', '.kkkkkkkkkkkk...', '.kdddddddddddk..', '.kbbbbbbbbbbbk..',
      '.kbooooyoooobk..', '.kbbbbbbbbbbbk..', '.kkkkkkkkkkkkk..', '................'],
    film: [
      '................', '..kkkk....kkkk..', '.kGggGk..kGggGk.', '.kgkkgk..kgkkgk.', '.kGggGk..kGggGk.', '..kkkk....kkkk..',
      '....k......k....', '..kkkkkkkkkkkk..', '..kddddddddddkkk', '..kdGGGGGGGGdkck', '..kdGGGGGGGGdkck', '..kddddddddddkkk',
      '..kkkkkkkkkkkk..', '.....k....k.....', '....kk....kk....', '................'],
    portal: [
      '.....kkkkkk.....', '...kkrrrrrrkk...', '..krrkkkkkkrrk..', '.krrkuuuuuukrrk.', '.krkuucccpuukrk.', 'krrkuccccppukrrk',
      'krkuuyyuuppuukrk', 'krkuuyyunnuuukrk', 'krkuuuuunnuuukrk', 'krkuurruuuuuukrk', 'krkuurruuucccukr', 'krkuuuuuuucccukr',
      'krkyyyyyyyyyyykr', 'krkdddddddddddkr', 'kkkkkkkkkkkkkkkk', '................'],
    holo: [
      '................', '....cc....cc....', '...c..cccc..c...', '..c..cWWWWc..c..', '...cccWccWccc...', '..c..cWWWWc..c..',
      '...c..cccc..c...', '....cc....cc....', '.......cc.......', '..kkkkkkkkkkkk..', '.kssssssssssssk.', '.kgggggggggggggk',
      '..kkkkkggkkkkk..', '......kggk......', '....kkkkkkkk....', '................'],
    scenicWindow: [
      'kkkkkkkkkkkkkkkk', 'kuuuuuuuuuuuuuuk', 'kuuoooouuuuuuuuk', 'kuoyyyyouuuuuuuk', 'kuuoooouuuwwuuuk', 'kuuuuuuuwwwwwuuk',
      'kuuuwwuwwGwwwwuk', 'kuwwGwwwGGGwwwwk', 'kwGGGGGGGGGGGwwk', 'knnnnoonnnnnnnnk', 'knyyoyyynnoynnnk', 'kCCCCCwrCCCCCCCk',
      'kCcCCCwwCCCcCCCk', 'kCCCcCCCCCCCcCCk', 'kkkkkkkkkkkkkkkk', '.k............k.'],
    aquarium: [
      '................', '.kkkkkkkkkkkkkk.', '.kccccccccccccck', '.kcCCCCCCCCCCCck', '.kcCCCCppppCCCck', '.kcCCCpPpPppCCck',
      '.kcCCCppppppCCck', '.kcCnCCpCpCpCCck', '.kcnnCpCpCpCpCck', '.kcnnCCCCCCCCCck', '.kcyyyyyyyyyyyck', '.kkkkkkkkkkkkkkk',
      '..kbbbbbbbbbbbk.', '..kBBBBBBBBBBBk.', '..k.k.......k.k.', '................'],
    quill: [
      '.............kk.', '............kWWk', '...........kWwwk', '..........kWwwk.', '.........kWwwk..', '........kWwwk...',
      '.......kWwwk....', '......kWwwk.....', '.....kWwwk......', '....kWwwk.......', '...kwwwk........', '...kwwk.........',
      '..kkkk..........', '..kk............', '.kk.............', '.k..............'],
    mochi: [
      '................', '................', '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '.kwwwwwwwwwwwwk.',
      '.kwwkkwwwwkkwwk.', '.kwwkkwwwwkkwwk.', '.kwpwwwwwwwwpwk.', '.kwwwwwkkwwwwwk.', '.kwwwwwwwwwwwwk.', '..kwwwwwwwwwwk..',
      '...kkkkkkkkkk...', '................', '................', '................'],
    key: [
      '................', '................', '..kkkk..........', '.kyyyyk.........', 'kyykkyyk........', 'kykkkkykkkkkkkk.',
      'kykkkkyyyyyyyyyk', 'kyykkyykkkykkykk', '.kyyyyk...kk.kk.', '..kkkk..........', '................', '................',
      '................', '................', '................', '................'],
    medal: [
      '................', '...kkk....kkk...', '...kuuk..kurk...', '....kuukkurk....', '.....kuurrk.....', '......kurk......',
      '.....kkkkkk.....', '....kyyyyyyk....', '...kyYYyyyyyk...', '...kyYyykyyyk...', '...kyyyykkyyk...', '...kyyykyyyyk...',
      '...kyyyyyyyyk...', '....kyyyyyyk....', '.....kkkkkk.....', '................'],
    bookstand: [
      '................', '................', '.kkkkkkk.kkkkkkk', 'kwwwwwwkkwwwwwwk', 'kwkkkkwkkwkkkkwk', 'kwwwwwwkkwwwwwwk',
      'kwkkkwwkkwkkkkwk', 'kwwwwwwkkwwwwwwk', 'kkkkkkkkkkkkkkkk', '.....kbbbbk.....', '......kbbk......', '......kbbk......',
      '......kbbk......', '....kkbbbbkk....', '...kBBBBBBBBk...', '...kkkkkkkkkk...'],
    car: [
      '................', '................', '................', '.....kkkkkk.....', '....kRrrrrRk....', '...kRkcckcckRk..',
      '..kRrkcckcckrRk.', '.kkrrrrrrrrrrrkk', 'kRrrrrrrrrrrrrrk', 'kryrrrrrrrrrrryk', 'kRrrrrrrrrrrrrRk', 'kkkkkkkkkkkkkkkk',
      '..kddk....kddk..', '..kGGk....kGGk..', '...kk......kk...', '................'],
    globe: [
      '................', '.....kkkkkk.....', '...kkuuuuuukk...', '..kuunnnuuuuuk..', '.kunnnnnuuuuuuk.', '.kunnnnuuuunnuk.',
      'kuuunnuuuunnnnuk', 'kuuuuuuuuunnnuuk', 'kuunnuuuuuunuuuk', 'kunnnnnuuuuuuuuk', '.kunnnnnuuuuuuk.', '.kuunnnuuuunnuk.',
      '..kuuuuuuunnuk..', '...kkuuuuuukk...', '.....kkkkkk.....', '................'],
    window: [
      '................', 'kkkkkkkkkkkkkkkk', 'kbbbbbbbbbbbbbbk', 'kbccccccbcccccbk', 'kbccWcccbcccccbk', 'kbcWWcccbcccccbk',
      'kbccccccbcccccbk', 'kbbbbbbbbbbbbbbk', 'kbnnccccbcccnnbk', 'kbnnnnccbccnnnbk', 'kbNnnnnnbnnnnNbk', 'kbNNnnnnbnnnNNbk',
      'kbbbbbbbbbbbbbbk', 'kkkkkkkkkkkkkkkk', '................', '................'],
    chair: [
      '................', '...kkkkkkkkk....', '...kbbbbbbbk....', '...kboooooBk....', '...kboooooBk....', '...kboooooBk....',
      '...kbbbbbbbk....', '...kbk...kbk....', '..kkkkkkkkkkkk..', '..kbbbbbbbbbbk..', '..kBBBBBBBBBBk..', '..kkkkkkkkkkkk..',
      '...kbk....kbk...', '...kbk....kbk...', '...kkk....kkk...', '................'],
    person: [
      '................', '.....kkkkkk.....', '.....kttttk.....', '.....kaaaak.....', '.....kakkak.....', '.....kaaaak.....',
      '.....kkkkkk.....', '...kkuuuuuukk...', '...kauuuuuuak...', '...kauuuuuuak...', '...kkuuuuuukk...', '.....kUUUUk.....',
      '.....kUkkUk.....', '.....kUkkUk.....', '.....kkkkkk.....', '................'],
    gear: [
      '................', '......kkkk......', '...kk.kggk.kk...', '..kggkkggkkggk..', '..kgggggggggggk.', '...kggGkkGggk...',
      '.kkggGk..kGggkk.', '.kgggk....kgggk.', '.kgggk....kgggk.', '.kkggGk..kGggkk.', '...kggGkkGggk...', '..kgggggggggggk.',
      '..kggkkggkkggk..', '...kk.kggk.kk...', '......kkkk......', '................'],
    menu: [
      '................', '................', '................', '..kkkkkkkkkkkk..', '..kWWWWWWWWWWk..', '..kkkkkkkkkkkk..',
      '................', '..kkkkkkkkkkkk..', '..kWWWWWWWWWWk..', '..kkkkkkkkkkkk..', '................', '..kkkkkkkkkkkk..',
      '..kWWWWWWWWWWk..', '..kkkkkkkkkkkk..', '................', '................'],
    close: [
      '................', '................', '..kkk......kkk..', '..kWWk....kWWk..', '...kWWk..kWWk...', '....kWWkkWWk....',
      '.....kWWWWk.....', '......kWWk......', '.....kWWWWk.....', '....kWWkkWWk....', '...kWWk..kWWk...', '..kWWk....kWWk..',
      '..kkk......kkk..', '................', '................', '................'],
    rotate: [
      '................', '.....kkkkkk.....', '...kkWWWWWWkk...', '..kWWkkkkkkWWk..', '.kWWk......kWk..', '.kWk........k...',
      '.kWk......kkkkk.', '.kWk.......kWWk.', '.kWk......kWWWk.', '.kWWk....kWWWk..', '..kWWkkkkWWk....', '...kkWWWWkk.....',
      '.....kkkk.......', '................', '................', '................'],
  };
  var ALIAS = { projector16: 'film', tsqPortal: 'portal', holoDesk: 'holo', carkey: 'key', medals: 'medal', carmodel: 'car', pack: 'backpack',
    env: 'globe', views: 'window', sit: 'chair', view: 'person', set: 'gear', exit: 'close' };
  var cache = {};
  function svg(name) {
    name = ALIAS[name] || name; if (cache[name]) return cache[name];
    var rows = I[name]; if (!rows) return '';
    var out = '';
    rows.forEach(function (row, y) {
      row = (row + '................').slice(0, 16);
      for (var x = 0; x < 16;) { var ch = row[x]; if (ch === '.') { x++; continue; } var x0 = x; while (x < 16 && row[x] === ch) x++;
        out += '<rect x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1" fill="' + (P0[ch] || '#f0f') + '"/>'; }
    });
    return (cache[name] = '<svg class="px" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>');
  }
  root.SpatialPixIcons = { svg: svg, has: function (n) { return !!I[ALIAS[n] || n]; }, names: function () { return Object.keys(I); } };
})(window);

/* Minest · Spatial Home — period furniture for the King's Hall showroom (2026-11-13). Clean models made here to replace
   the scanned table and chairs (the scan's furniture is fused into the room mesh and full of holes): the same size and
   place as the originals (measured from the scan: table top 0.86 × 1.51 m at 0.80 m; high-back chairs, two a side).
   They are Magical Backpack fixtures ('kh-table', 'kh-chair'): move them, turn them, put things on the table top. */
(function (root) {
  'use strict';
  var F = root.SpatialFurniture = root.SpatialFurniture || {};
  function mats(T) {
    if (F._m) return F._m;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };   // r128: material colours are linear
    return (F._m = {
      walnut: new T.MeshStandardMaterial({ color: L(0x4a2a18), roughness: 0.48, metalness: 0.05 }),
      walnutL: new T.MeshStandardMaterial({ color: L(0x7a4a2a), roughness: 0.42, metalness: 0.05 }),
      inlay: new T.MeshStandardMaterial({ color: L(0xa8743e), roughness: 0.38, metalness: 0.05 }),
      gold: new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.3, metalness: 0.85 }),
      velvet: new T.MeshStandardMaterial({ color: L(0x7a2e2e), roughness: 0.85, metalness: 0 })
    });
  }
  function box(T, g, m, x, y, z, w, h, d) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
  /* a turned leg: a lathe profile (bun foot, vase, ring, column, block) */
  function leg(T, g, m, x, z, h) {
    var p = [[0, 0], [0.045, 0], [0.05, 0.03], [0.035, 0.06], [0.03, 0.09], [0.045, 0.16], [0.05, 0.24], [0.04, 0.32], [0.026, 0.38], [0.034, 0.42], [0.024, 0.46],
      [0.022, h - 0.2], [0.03, h - 0.17], [0.032, h - 0.14], [0.032, h], [0, h]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    var l = new T.Mesh(new T.LatheGeometry(p, 14), m); l.position.set(x, 0, z); l.castShadow = true; g.add(l); return l;
  }
  F['kh-table'] = function (T) {
    var M = mats(T), g = new T.Group(), W = 0.86, D = 1.51, H = 0.80;
    box(T, g, M.walnut, 0, H - 0.025, 0, W, 0.05, D);                       // top
    box(T, g, M.inlay, 0, H + 0.0015, 0, W - 0.16, 0.003, D - 0.16);        // inlaid field
    box(T, g, M.walnutL, 0, H + 0.002, 0, W - 0.3, 0.003, D - 0.3);
    [[0, H - 0.002, W / 2 - 0.004, 0.012, 0.012, D], [0, H - 0.002, -W / 2 + 0.004, 0.012, 0.012, D]].forEach(function (q) { box(T, g, M.gold, q[2], q[1], 0, q[3], q[4], q[5]); });
    [[D / 2 - 0.004], [-D / 2 + 0.004]].forEach(function (q) { box(T, g, M.gold, 0, H - 0.002, q[0], W, 0.012, 0.012); });
    box(T, g, M.walnut, 0, H - 0.11, D / 2 - 0.06, W - 0.1, 0.12, 0.03);      // aprons
    box(T, g, M.walnut, 0, H - 0.11, -D / 2 + 0.06, W - 0.1, 0.12, 0.03);
    box(T, g, M.walnut, W / 2 - 0.06, H - 0.11, 0, 0.03, 0.12, D - 0.1);
    box(T, g, M.walnut, -W / 2 + 0.06, H - 0.11, 0, 0.03, 0.12, D - 0.1);
    box(T, g, M.gold, 0, H - 0.17, D / 2 - 0.045, 0.16, 0.03, 0.01);         // carved cartouches
    box(T, g, M.gold, 0, H - 0.17, -D / 2 + 0.045, 0.16, 0.03, 0.01);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { leg(T, g, M.walnutL, s[0] * (W / 2 - 0.08), s[1] * (D / 2 - 0.1), H - 0.05); });
    box(T, g, M.walnut, -(W / 2 - 0.08), 0.12, 0, 0.035, 0.035, D - 0.2);   // H-stretcher
    box(T, g, M.walnut, W / 2 - 0.08, 0.12, 0, 0.035, 0.035, D - 0.2);
    box(T, g, M.walnut, 0, 0.12, 0, W - 0.16, 0.035, 0.035);
    return { group: g, hb: [W, H, D], place: 'floor' };
  };
  F['kh-chair'] = function (T) {
    var M = mats(T), g = new T.Group(), S = 0.46, SH = 0.46, BH = 1.18;     // the seat faces +z
    box(T, g, M.walnut, 0, SH - 0.03, 0, S, 0.06, S);
    box(T, g, M.velvet, 0, SH + 0.02, 0.01, S - 0.05, 0.05, S - 0.06);      // the cushion
    [[-1, 1], [1, 1]].forEach(function (s) { leg(T, g, M.walnutL, s[0] * (S / 2 - 0.04), s[1] * (S / 2 - 0.04), SH - 0.03); });
    [[-1, -1], [1, -1]].forEach(function (s) { box(T, g, M.walnut, s[0] * (S / 2 - 0.04), BH / 2, -S / 2 + 0.03, 0.045, BH, 0.045); });   // back posts to the floor
    box(T, g, M.velvet, 0, (SH + BH) / 2 + 0.03, -S / 2 + 0.035, S - 0.14, BH - SH - 0.16, 0.035);   // upholstered back
    box(T, g, M.walnut, 0, BH - 0.04, -S / 2 + 0.03, S - 0.02, 0.07, 0.05);  // crest rail
    box(T, g, M.gold, 0, BH + 0.02, -S / 2 + 0.03, 0.14, 0.06, 0.03);        // carved crest
    box(T, g, M.gold, 0, SH + 0.07, -S / 2 + 0.035, S - 0.12, 0.012, 0.04);
    box(T, g, M.walnut, 0, 0.12, S / 2 - 0.04, S - 0.1, 0.03, 0.03);          // front stretcher
    [-1, 1].forEach(function (s) { box(T, g, M.walnut, s * (S / 2 - 0.04), 0.12, 0, 0.03, 0.03, S - 0.1); });
    return { group: g, hb: [S, BH, S], place: 'floor' };
  };

  /* ───────── the EC–6 Victorian Study set (2026-11-13): a pedestal desk with a tooled green-leather top, a buttoned
     leather desk chair. Mahogany, brass, gilt tooling — the study's own palette. */
  function vmats(T) {
    if (F._v) return F._v;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var c = document.createElement('canvas'); c.width = 1024; c.height = 576; var x = c.getContext('2d'), i;
    x.fillStyle = '#1f4a2e'; x.fillRect(0, 0, 1024, 576);
    for (i = 0; i < 9000; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '0,0,0' : '80,140,90') + ',' + (Math.random() * 0.08) + ')'; x.fillRect(Math.random() * 1024, Math.random() * 576, 2 + Math.random() * 4, 1 + Math.random() * 2); }
    x.strokeStyle = '#d9b46a'; x.lineWidth = 5; x.strokeRect(22, 22, 980, 532); x.lineWidth = 2; x.strokeRect(36, 36, 952, 504);
    x.setLineDash([6, 6]); x.strokeRect(48, 48, 928, 480); x.setLineDash([]);
    [[36, 36], [988, 36], [36, 540], [988, 540]].forEach(function (q) { x.fillStyle = '#d9b46a'; x.beginPath(); x.arc(q[0], q[1], 10, 0, 6.3); x.fill(); });
    var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
    return (F._v = {
      mahog: new T.MeshStandardMaterial({ color: L(0x4a1f12), roughness: 0.38, metalness: 0.05 }),
      mahogL: new T.MeshStandardMaterial({ color: L(0x6e3220), roughness: 0.34, metalness: 0.05 }),
      leather: new T.MeshStandardMaterial({ map: tx, roughness: 0.55, metalness: 0 }),
      oxblood: new T.MeshStandardMaterial({ color: L(0x5a1a18), roughness: 0.42, metalness: 0.02 }),
      brass: new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.26, metalness: 0.9 })
    });
  }
  F['vic-desk'] = function (T) {
    var M = vmats(T), g = new T.Group(), W = 1.7, D = 0.9, H = 0.78, PW = 0.44, i, s;   // the drawers face +z (the chair side)
    box(T, g, M.mahog, 0, H - 0.02, 0, W + 0.04, 0.04, D + 0.04);                         // the top, its moulded edge
    box(T, g, M.mahogL, 0, H - 0.045, 0, W + 0.01, 0.012, D + 0.01);
    var top = new T.Mesh(new T.PlaneGeometry(W - 0.14, D - 0.14), M.leather); top.rotation.x = -Math.PI / 2; top.position.y = H + 0.0008; top.receiveShadow = true; g.add(top);
    box(T, g, M.brass, 0, H - 0.003, D / 2 + 0.021, W + 0.04, 0.006, 0.004);
    [-1, 1].forEach(function (sd) {
      var cx = sd * (W / 2 - PW / 2 - 0.01);
      box(T, g, M.mahog, cx, 0.035, 0, PW + 0.04, 0.07, D + 0.02);                        // plinth
      box(T, g, M.mahog, cx, (0.07 + H - 0.05) / 2, 0, PW, H - 0.12, D - 0.04);           // the pedestal
      for (i = 0; i < 3; i++) {                                                           // three drawers, panelled, brass pulls
        var y0 = 0.1 + i * 0.19, y1 = y0 + 0.17, yc = (y0 + y1) / 2;
        box(T, g, M.mahogL, cx, yc, D / 2 - 0.015, PW - 0.05, 0.165, 0.012);
        box(T, g, M.mahog, cx, yc, D / 2 - 0.006, PW - 0.11, 0.115, 0.008);
        var pull = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), M.brass); pull.rotation.z = Math.PI; pull.position.set(cx, yc + 0.01, D / 2 + 0.004); g.add(pull);
        box(T, g, M.brass, cx, yc + 0.035, D / 2, 0.025, 0.035, 0.006);
      }
      box(T, g, M.mahogL, cx, (0.07 + H - 0.05) / 2, -D / 2 + 0.012, PW - 0.06, H - 0.24, 0.01);   // back panel
      [-1, 1].forEach(function (k) { box(T, g, M.mahogL, cx + k * (PW / 2 + 0.004), (0.07 + H - 0.05) / 2, 0, 0.01, H - 0.24, D - 0.18); });
    });
    box(T, g, M.mahog, 0, H - 0.1, 0, W - 2 * PW - 0.02, 0.1, D - 0.04);                  // the middle drawer over the kneehole
    box(T, g, M.mahogL, 0, H - 0.1, D / 2 - 0.015, W - 2 * PW - 0.08, 0.075, 0.012);
    var mp = new T.Mesh(new T.TorusGeometry(0.035, 0.006, 6, 14, Math.PI), M.brass); mp.rotation.z = Math.PI; mp.position.set(0, H - 0.095, D / 2 + 0.004); g.add(mp);
    box(T, g, M.mahog, 0, (0.07 + H - 0.15) / 2, -D / 2 + 0.03, W - 2 * PW - 0.02, H - 0.2, 0.02);   // modesty panel
    return { group: g, hb: [W, H, D], place: 'floor' };
  };
  F['vic-chair'] = function (T) {
    var M = vmats(T), g = new T.Group(), SH = 0.48, R = 0.27, i;                          // the seat faces +z
    var seat = new T.Mesh(new T.CylinderGeometry(R, R - 0.02, 0.09, 28), M.oxblood); seat.position.y = SH; seat.castShadow = true; g.add(seat);
    var rim = new T.Mesh(new T.CylinderGeometry(R + 0.01, R + 0.01, 0.03, 28), M.mahog); rim.position.y = SH - 0.055; g.add(rim);
    var back = new T.Mesh(new T.CylinderGeometry(R - 0.01, R - 0.01, 0.36, 28, 1, true, Math.PI - 1.25, 2.5), M.oxblood); back.material = M.oxblood; back.position.y = SH + 0.23; g.add(back);
    var inner = back.clone(); inner.scale.set(0.9, 1, 0.9); g.add(inner);
    var pts = []; for (i = 0; i <= 20; i++) { var a = Math.PI - 1.3 + 2.6 * i / 20; pts.push(new T.Vector3(Math.sin(a) * (R - 0.005), SH + 0.42, Math.cos(a) * (R - 0.005))); }
    var rail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, 0.032, 8, false), M.mahog); rail.castShadow = true; g.add(rail);
    pts.forEach(function (p, k) { if (k % 5) return; box(T, g, M.mahog, p.x, SH + 0.2, p.z, 0.03, 0.4, 0.03); });
    var btn = new T.SphereGeometry(0.009, 6, 4);
    for (var r = 0; r < 3; r++) for (i = 0; i < 7; i++) { var b2 = Math.PI - 0.95 + 1.9 * (i + (r % 2) * 0.5) / 7; if (b2 > Math.PI + 0.95) continue; var bm = new T.Mesh(btn, M.brass); bm.position.set(Math.sin(b2) * (R * 0.9 - 0.012), SH + 0.12 + r * 0.1, Math.cos(b2) * (R * 0.9 - 0.012)); g.add(bm); }
    var col = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, SH - 0.14, 12), M.mahog); col.position.y = (SH - 0.14) / 2 + 0.08; g.add(col);
    for (i = 0; i < 4; i++) { var a2 = i / 4 * Math.PI * 2 + Math.PI / 4, leg = new T.Mesh(new T.BoxGeometry(0.05, 0.04, 0.32), M.mahog); leg.position.set(Math.sin(a2) * 0.15, 0.08, Math.cos(a2) * 0.15); leg.rotation.y = a2; leg.rotation.x = 0.25; g.add(leg);
      var cs = new T.Mesh(new T.SphereGeometry(0.028, 10, 8), M.brass); cs.position.set(Math.sin(a2) * 0.29, 0.028, Math.cos(a2) * 0.29); g.add(cs); }
    return { group: g, hb: [0.58, SH + 0.45, 0.58], place: 'floor' };
  };
  var CAT = root.SpatialFurnitureCatalog = root.SpatialFurnitureCatalog || [];
  [{ id: 'vic-desk', name: '维多利亚书桌', en: 'Victorian pedestal desk', size: [1.7, 0.78, 0.9] }, { id: 'vic-chair', name: '维多利亚书桌椅', en: 'Victorian desk chair', size: [0.58, 0.93, 0.58] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: 'EC–6 维多利亚书房的家具' }); });

  /* ───────── the King's Hall set (2026-11-13): marble columns for the display things, a Savonnerie-style carpet under the
     table, gilt girandoles with candles at its head */
  function kmats(T) {
    if (F._k) return F._k;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), i;           // white marble, grey veins
    x.fillStyle = '#eee9df'; x.fillRect(0, 0, 256, 256);
    for (i = 0; i < 14; i++) { x.strokeStyle = 'rgba(120,115,110,' + (0.15 + Math.random() * 0.25) + ')'; x.lineWidth = 0.6 + Math.random() * 1.6; x.beginPath(); var px = Math.random() * 256, py = 0; x.moveTo(px, py); while (py < 256) { px += (Math.random() - 0.5) * 28; py += 10 + Math.random() * 16; x.lineTo(px, py); } x.stroke(); }
    var mt = new T.CanvasTexture(c); mt.encoding = T.sRGBEncoding; mt.wrapS = mt.wrapT = T.RepeatWrapping;
    return (F._k = {
      marble: new T.MeshStandardMaterial({ map: mt, roughness: 0.18, metalness: 0 }),
      verde: new T.MeshStandardMaterial({ color: L(0x1f3a30), roughness: 0.2, metalness: 0.05 }),
      gilt: new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.28, metalness: 0.88 }),
      wax: new T.MeshStandardMaterial({ color: L(0xf3ead6), roughness: 0.6 })
    });
  }
  function lathe(T, pts, m, seg) { return new T.Mesh(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 24), m); }
  F['kh-plinth'] = function (T) {                                                          // the same height and top as the pedestal it replaces (0.91)
    var M = kmats(T), g = new T.Group();
    box(T, g, M.verde, 0, 0.04, 0, 0.44, 0.08, 0.44); box(T, g, M.marble, 0, 0.1, 0, 0.38, 0.04, 0.38);
    var base = lathe(T, [[0, 0.12], [0.16, 0.12], [0.165, 0.14], [0.15, 0.16], [0.14, 0.18], [0, 0.18]], M.gilt); g.add(base);
    var shaft = lathe(T, [[0, 0.18], [0.125, 0.18], [0.13, 0.4], [0.12, 0.66], [0.11, 0.74], [0, 0.74]], M.marble); shaft.castShadow = true; g.add(shaft);
    var cap = lathe(T, [[0, 0.74], [0.12, 0.74], [0.13, 0.76], [0.12, 0.78], [0.15, 0.8], [0.17, 0.83], [0, 0.83]], M.gilt); g.add(cap);
    box(T, g, M.marble, 0, 0.855, 0, 0.38, 0.05, 0.38); box(T, g, M.gilt, 0, 0.83, 0, 0.39, 0.008, 0.39); box(T, g, M.verde, 0, 0.895, 0, 0.42, 0.03, 0.42);
    return { group: g, hb: [0.44, 0.91, 0.44], place: 'floor' };
  };
  F['kh-carpet'] = function (T) {
    if (!F._kc) {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 1408; var x = c.getContext('2d'), W = c.width, H = c.height, i;
      x.fillStyle = '#1e2a4a'; x.fillRect(0, 0, W, H);                                     // the border: deep blue, gold acanthus
      x.strokeStyle = '#c9a24a'; x.lineWidth = 8; x.strokeRect(16, 16, W - 32, H - 32); x.strokeRect(118, 118, W - 236, H - 236);
      for (i = 0; i < 96; i++) { var t = i / 96, P = 2 * (W - 134) + 2 * (H - 134), d = t * P, px, py;
        if (d < W - 134) { px = 67 + d; py = 67; } else if ((d -= W - 134) < H - 134) { px = W - 67; py = 67 + d; } else if ((d -= H - 134) < W - 134) { px = W - 67 - d; py = H - 67; } else { d -= W - 134; px = 67; py = H - 67 - d; }
        x.save(); x.translate(px, py); x.rotate(t * 40); x.fillStyle = i % 2 ? '#d9b46a' : '#a8323a'; x.beginPath(); x.ellipse(0, 0, 18, 7, 0, 0, 6.3); x.fill(); x.fillStyle = '#e8dcc0'; x.beginPath(); x.arc(0, 0, 3.5, 0, 6.3); x.fill(); x.restore(); }
      x.fillStyle = '#5e1e22'; x.fillRect(126, 126, W - 252, H - 252);                    // the field: aged ivory, a lattice of small flowers, rose garlands
      x.strokeStyle = 'rgba(201,162,74,.38)'; x.lineWidth = 2;
      for (var gx = 160; gx < W - 140; gx += 56) for (var gy = 160; gy < H - 140; gy += 56) { x.beginPath(); x.moveTo(gx - 9, gy); x.lineTo(gx, gy - 9); x.lineTo(gx + 9, gy); x.lineTo(gx, gy + 9); x.closePath(); x.stroke(); x.fillStyle = (gx + gy) % 112 ? 'rgba(232,220,192,.55)' : 'rgba(201,162,74,.6)'; x.beginPath(); x.arc(gx, gy, 3, 0, 6.3); x.fill(); }
      for (i = 0; i < 260; i++) { var fx = 150 + Math.random() * (W - 300), fy = 150 + Math.random() * (H - 300); x.fillStyle = ['rgba(232,220,192,.3)', 'rgba(110,140,90,.35)', 'rgba(201,162,74,.35)'][i % 3]; x.beginPath(); x.arc(fx, fy, 3 + Math.random() * 6, 0, 6.3); x.fill(); }
      function ring(r, col, lw) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.ellipse(W / 2, H / 2, r, r * 1.3, 0, 0, 6.3); x.stroke(); }
      x.fillStyle = '#e3d4b4'; x.beginPath(); x.ellipse(W / 2, H / 2, 260, 340, 0, 0, 6.3); x.fill(); x.fillStyle = '#1e2a4a'; x.beginPath(); x.ellipse(W / 2, H / 2, 170, 222, 0, 0, 6.3); x.fill();
      ring(260, '#b8903a', 8); ring(240, '#1e2a4a', 4); ring(150, 'rgba(201,162,74,.8)', 3);
      for (i = 0; i < 36; i++) { var b = i / 36 * Math.PI * 2; x.fillStyle = i % 2 ? '#b8903a' : '#e8dcc0'; x.beginPath(); x.arc(W / 2 + Math.cos(b) * 250, H / 2 + Math.sin(b) * 325, 5, 0, 6.3); x.fill(); }
      for (i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2; x.save(); x.translate(W / 2 + Math.cos(a) * 190, H / 2 + Math.sin(a) * 248); x.rotate(a); x.fillStyle = i % 2 ? '#c9a24a' : '#a8323a'; x.beginPath(); x.ellipse(0, 0, 26, 9, 0, 0, 6.3); x.fill(); x.restore(); }
      x.fillStyle = '#c9a24a'; x.beginPath(); x.ellipse(W / 2, H / 2, 90, 117, 0, 0, 6.3); x.fill(); x.fillStyle = '#1e2a4a'; x.beginPath(); x.ellipse(W / 2, H / 2, 50, 65, 0, 0, 6.3); x.fill();
      [[126, 126], [W - 126, 126], [126, H - 126], [W - 126, H - 126]].forEach(function (q) { x.fillStyle = '#1e2a4a'; x.beginPath(); x.arc(q[0], q[1], 110, 0, 6.3); x.fill(); x.strokeStyle = '#b8903a'; x.lineWidth = 4; x.beginPath(); x.arc(q[0], q[1], 92, 0, 6.3); x.stroke(); x.fillStyle = '#e3d4b4'; x.beginPath(); x.arc(q[0], q[1], 60, 0, 6.3); x.fill(); x.fillStyle = 'rgba(201,162,74,.8)'; x.beginPath(); x.arc(q[0], q[1], 18, 0, 6.3); x.fill(); });
      x.strokeStyle = '#c9a24a'; x.lineWidth = 8; x.strokeRect(118, 118, W - 236, H - 236);
      var im = x.getImageData(0, 0, W, H), D = im.data; for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 22 - ((i / 4 / W | 0) % 3 === 0 ? 7 : 0); D[i] = D[i] * 0.9 + n; D[i + 1] = D[i + 1] * 0.88 + n; D[i + 2] = D[i + 2] * 0.88 + n; } x.putImageData(im, 0, 0);
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; F._kc = new T.MeshStandardMaterial({ map: tx, roughness: 0.95 });
    }
    var g = new T.Group(), CW = 2.6, CD = 3.6, m = new T.Mesh(new T.BoxGeometry(CW, 0.012, CD), [F._kc.clone(), F._kc.clone(), F._kc, F._kc.clone(), F._kc.clone(), F._kc.clone()]);
    [0, 1, 3, 4, 5].forEach(function (k) { m.material[k] = new T.MeshStandardMaterial({ color: 0x1e2a4a, roughness: 1 }); });
    m.position.y = 0.055; m.receiveShadow = true; g.add(m);                         // the scanned floor stands ~5 cm proud
    return { group: g, hb: [CW, 0.07, CD], place: 'floor' };
  };
  F['kh-girandole'] = function (T) {                                                       // a gilt torchère, three candles
    var M = kmats(T), g = new T.Group(), i, flames = [];
    for (i = 0; i < 3; i++) { var a = i / 3 * Math.PI * 2, ft = new T.Mesh(new T.BoxGeometry(0.05, 0.03, 0.2), M.gilt); ft.position.set(Math.sin(a) * 0.1, 0.03, Math.cos(a) * 0.1); ft.rotation.y = a; ft.rotation.x = -0.35; g.add(ft); }
    var col = lathe(T, [[0, 0.04], [0.06, 0.04], [0.07, 0.1], [0.04, 0.16], [0.06, 0.3], [0.035, 0.5], [0.025, 0.9], [0.045, 0.98], [0.03, 1.08], [0.05, 1.18], [0.065, 1.22], [0, 1.22]], M.gilt, 16); col.castShadow = true; g.add(col);
    var fT = (function () { var c = document.createElement('canvas'); c.width = 32; c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(16, 46, 2, 16, 40, 30); gr.addColorStop(0, 'rgba(255,245,200,1)'); gr.addColorStop(0.4, 'rgba(255,190,90,.8)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(30, 40, 24, 60); x.lineTo(8, 60); x.quadraticCurveTo(2, 40, 16, 2); x.fill(); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
    var fm = new T.MeshBasicMaterial({ map: fT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    [[0, 0, 1.34], [-0.17, 0, 1.28], [0.17, 0, 1.28]].forEach(function (q, k) {
      if (k) { var arm = new T.Mesh(new T.TorusGeometry(0.085, 0.01, 6, 16, Math.PI), M.gilt); arm.position.set(q[0] / 2, 1.2, 0); arm.rotation.z = q[0] > 0 ? 0 : 0; arm.scale.y = 0.5; g.add(arm); }
      var cup = lathe(T, [[0, 0], [0.03, 0], [0.04, 0.025], [0, 0.025]], M.gilt, 12); cup.position.set(q[0], q[2] - 0.08, q[1]); g.add(cup);
      var cd = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.1, 10), M.wax); cd.position.set(q[0], q[2] - 0.03, q[1]); g.add(cd);
      var fl = new T.Mesh(new T.PlaneGeometry(0.035, 0.07), fm); fl.position.set(q[0], q[2] + 0.055, q[1]); g.add(fl); flames.push(fl);
      var fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; g.add(fl2); flames.push(fl2);
    });
    var light = new T.PointLight(0xffc27a, 0.35, 3.2, 2); light.position.set(0, 1.4, 0); g.add(light);
    return { group: g, hb: [0.3, 1.42, 0.3], place: 'floor',
      tick: function (t) { var f = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 4.3); light.intensity = 0.35 * f; flames.forEach(function (m, k) { m.scale.y = 0.85 + 0.2 * Math.sin(t * (9 + k) + k); }); } };
  };
  [{ id: 'kh-plinth', name: '大理石展示柱', en: 'Marble column', size: [0.44, 0.91, 0.44] }, { id: 'kh-carpet', name: '宫廷地毯', en: 'Savonnerie carpet', size: [2.6, 0.01, 3.6] }, { id: 'kh-girandole', name: '镀金烛台', en: 'Gilt girandole', size: [0.3, 1.42, 0.3] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: '国王大厅的家具' }); });

  /* ───────── the King's Hall presidential desk and its one chair (2026-11-13). A grand partners-style desk: two carved
     pedestals, a closed front with a gilt laurel-and-crown medallion (it faces the room), drawers and the kneehole on the
     chair side, a tooled leather top. The chair: a high-backed, buttoned crimson velvet armchair in walnut and gilt. */
  function emblem(T) {
    if (F._em) return F._em;
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), i;
    x.fillStyle = '#2a170d'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#d9b46a'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 118, 0, 6.3); x.stroke();
    for (var sd = -1; sd <= 1; sd += 2) for (i = 0; i < 9; i++) { var a = Math.PI / 2 + sd * (0.35 + i * 0.27), r = 92; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(a + sd * 0.9); x.fillStyle = '#c9a24a'; x.beginPath(); x.ellipse(0, 0, 15, 6, 0, 0, 6.3); x.fill(); x.restore(); }
    x.fillStyle = '#d9b46a'; x.beginPath(); x.moveTo(78, 150); x.lineTo(178, 150); x.lineTo(186, 92); x.lineTo(156, 118); x.lineTo(128, 78); x.lineTo(100, 118); x.lineTo(70, 92); x.closePath(); x.fill();
    x.fillRect(76, 152, 104, 14); [[70, 88], [128, 72], [186, 88]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 8, 0, 6.3); x.fill(); });
    x.fillStyle = '#8a1f2c'; x.beginPath(); x.arc(128, 132, 7, 0, 6.3); x.fill(); x.fillStyle = '#1f5ad0'; x.beginPath(); x.arc(100, 140, 5, 0, 6.3); x.arc(156, 140, 5, 0, 6.3); x.fill();
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (F._em = new T.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.5 }));
  }
  F['kh-desk'] = function (T) {
    var V = vmats(T), K = kmats(T), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var oak = F._oak || (F._oak = new T.MeshStandardMaterial({ color: L(0x3a2214), roughness: 0.36, metalness: 0.05 })), oakL = F._oakL || (F._oakL = new T.MeshStandardMaterial({ color: L(0x5c3820), roughness: 0.32, metalness: 0.05 }));
    var g = new T.Group(), W = 1.95, D = 1.1, H = 0.79, PW = 0.56, i;                        // the closed front faces +z (the room), the chair sits at −z
    box(T, g, oak, 0, 0.045, 0, W + 0.06, 0.09, D + 0.06); box(T, g, K.gilt, 0, 0.092, 0, W + 0.04, 0.008, D + 0.04);   // plinth
    box(T, g, oak, 0, (0.09 + H - 0.11) / 2, 0, W, H - 0.2, D);                            // the carcass
    box(T, g, oakL, 0, H - 0.075, 0, W + 0.02, 0.07, D + 0.02); box(T, g, K.gilt, 0, H - 0.11, 0, W + 0.025, 0.01, D + 0.025);   // frieze
    box(T, g, oak, 0, H - 0.022, 0, W + 0.1, 0.045, D + 0.1); box(T, g, oakL, 0, H - 0.05, 0, W + 0.07, 0.015, D + 0.07);         // the top, moulded
    var top = new T.Mesh(new T.PlaneGeometry(W - 0.12, D - 0.12), V.leather); top.rotation.x = -Math.PI / 2; top.position.y = H + 0.0008; top.receiveShadow = true; g.add(top);
    /* the front: two pedestal panels and a centre door with the medallion, pilasters between */
    var fz = D / 2 + 0.004;
    [-1, 1].forEach(function (sd) { var cx = sd * (W / 2 - PW / 2);
      box(T, g, oakL, cx, 0.4, fz, PW - 0.1, 0.46, 0.012); box(T, g, oak, cx, 0.4, fz + 0.008, PW - 0.2, 0.36, 0.01);
      [[0, 0.18], [0, -0.18]].forEach(function (q) { box(T, g, K.gilt, cx, 0.4 + q[1], fz + 0.014, PW - 0.2, 0.008, 0.004); }); [-1, 1].forEach(function (k) { box(T, g, K.gilt, cx + k * (PW - 0.2) / 2, 0.4, fz + 0.014, 0.008, 0.36, 0.004); });
      var ros = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.012, 16), K.gilt); ros.rotation.x = Math.PI / 2; ros.position.set(cx, 0.4, fz + 0.02); g.add(ros);
      [cx - sd * (PW / 2), sd * (W / 2)].forEach(function (px) { var pil = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, H - 0.22, 14), oakL); pil.position.set(px, (0.1 + H - 0.12) / 2, fz); g.add(pil);
        var cap = new T.Mesh(new T.CylinderGeometry(0.05, 0.035, 0.04, 14), K.gilt); cap.position.set(px, H - 0.135, fz); g.add(cap); var bs = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.03, 14), K.gilt); bs.position.set(px, 0.11, fz); g.add(bs); }); });
    var CW = W - 2 * PW - 0.08;
    box(T, g, oakL, 0, 0.38, fz, CW, 0.5, 0.012);
    var med = new T.Mesh(new T.CircleGeometry(0.16, 40), emblem(T)); med.position.set(0, 0.4, fz + 0.012); g.add(med);
    var ring = new T.Mesh(new T.TorusGeometry(0.165, 0.012, 8, 40), K.gilt); ring.position.set(0, 0.4, fz + 0.014); g.add(ring);
    [[0, 0.62], [0, 0.14]].forEach(function (q) { box(T, g, K.gilt, 0, q[1], fz + 0.008, CW - 0.06, 0.01, 0.006); });
    /* the chair side: drawers in the pedestals, a centre drawer over the kneehole */
    var bz = -D / 2 - 0.004;
    [-1, 1].forEach(function (sd) { var cx = sd * (W / 2 - PW / 2);
      for (i = 0; i < 3; i++) { var yc = 0.19 + i * 0.17; box(T, g, oakL, cx, yc, bz, PW - 0.08, 0.15, 0.012);
        var pull = new T.Mesh(new T.TorusGeometry(0.032, 0.006, 6, 14, Math.PI), V.brass); pull.rotation.z = Math.PI; pull.position.set(cx, yc + 0.01, bz - 0.006); g.add(pull); } });
    box(T, g, oak, 0, (0.09 + H - 0.2) / 2, 0, CW + 0.06, H - 0.31, D - 0.3);              // the kneehole is open at the back: carve it out visually with a dark recess
    var hole = new T.Mesh(new T.PlaneGeometry(CW - 0.02, H - 0.34), new T.MeshStandardMaterial({ color: 0x120a06, roughness: 1 })); hole.rotation.y = Math.PI; hole.position.set(0, (0.1 + H - 0.24) / 2, bz - 0.001); g.add(hole);
    box(T, g, oakL, 0, H - 0.165, bz, CW, 0.08, 0.012);
    return { group: g, hb: [W + 0.1, H, D + 0.1], place: 'floor' };
  };
  F['kh-exec'] = function (T) {
    var K = kmats(T), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, g = new T.Group(), i, j;
    var vel = F._vel || (F._vel = new T.MeshStandardMaterial({ color: L(0x7a1a22), roughness: 0.82 })), wal = F._oak || (F._oak = new T.MeshStandardMaterial({ color: L(0x3a2214), roughness: 0.36, metalness: 0.05 }));
    var SW = 0.66, SD = 0.6, SH = 0.47, BH = 1.36;                                          // the seat faces +z
    box(T, g, wal, 0, SH - 0.05, 0, SW, 0.08, SD); box(T, g, K.gilt, 0, SH - 0.09, SD / 2 - 0.002, SW, 0.012, 0.01);
    var cush = new T.Mesh(new T.BoxGeometry(SW - 0.06, 0.09, SD - 0.06), vel); cush.position.set(0, SH + 0.03, 0.01); g.add(cush);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { var lg = new T.Mesh(new T.LatheGeometry([[0, 0], [0.035, 0], [0.04, 0.03], [0.026, 0.1], [0.032, 0.2], [0.024, 0.3], [0.03, SH - 0.09], [0, SH - 0.09]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 12), wal);
      lg.position.set(q[0] * (SW / 2 - 0.05), 0, q[1] * (SD / 2 - 0.05)); g.add(lg); var ft = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), K.gilt); ft.position.set(q[0] * (SW / 2 - 0.05), 0.02, q[1] * (SD / 2 - 0.05)); g.add(ft); });
    var back = new T.Group(); back.position.set(0, SH, -SD / 2 + 0.04); back.rotation.x = -0.1; g.add(back);
    [-1, 1].forEach(function (sd) { box(T, back, wal, sd * (SW / 2 - 0.035), (BH - SH) / 2, 0, 0.06, BH - SH, 0.07); var fn = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), K.gilt); fn.position.set(sd * (SW / 2 - 0.035), BH - SH + 0.03, 0); back.add(fn); });
    box(T, back, wal, 0, BH - SH - 0.04, 0, SW, 0.09, 0.07); box(T, back, K.gilt, 0, BH - SH + 0.03, 0, 0.22, 0.07, 0.03);
    var pad = new T.Mesh(new T.BoxGeometry(SW - 0.1, BH - SH - 0.16, 0.06), vel); pad.position.set(0, (BH - SH) / 2 - 0.02, 0.02); back.add(pad);
    var btn = new T.SphereGeometry(0.01, 6, 4);
    for (i = 0; i < 4; i++) for (j = 0; j < 3 + (i % 2); j++) { var bm = new T.Mesh(btn, K.gilt); bm.position.set((j - (2 + (i % 2)) / 2) * 0.14, 0.18 + i * 0.17, 0.052); back.add(bm); }
    box(T, back, K.gilt, 0, 0.05, 0.055, SW - 0.1, 0.012, 0.01);
    [-1, 1].forEach(function (sd) { var ax = sd * (SW / 2 - 0.02);                      // the arms: padded rests on carved supports
      box(T, g, wal, ax, SH + 0.21, -0.02, 0.07, 0.04, SD - 0.06); var ap = new T.Mesh(new T.BoxGeometry(0.065, 0.04, SD - 0.2), vel); ap.position.set(ax, SH + 0.245, -0.04); g.add(ap);
      var sup = new T.Mesh(new T.CylinderGeometry(0.022, 0.028, 0.21, 10), wal); sup.position.set(ax, SH + 0.1, SD / 2 - 0.07); g.add(sup);
      var sc = new T.Mesh(new T.SphereGeometry(0.035, 12, 8), K.gilt); sc.position.set(ax, SH + 0.235, SD / 2 - 0.05); g.add(sc); });
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return { group: g, hb: [SW, BH, SD], place: 'floor' };
  };
  [{ id: 'kh-desk', name: '总统大书桌', en: 'Presidential desk', size: [2.05, 0.79, 1.2] }, { id: 'kh-exec', name: '高背御座椅', en: 'High-back chair', size: [0.66, 1.36, 0.6] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: '国王大厅的家具' }); });

  /* ───────── the King's Hall as a state study (after the oval-office arrangement the user showed): a great oval carpet
     with a crown-and-laurel emblem, two standards behind the desk, console tables with bronze busts either side */
  F['kh-oval'] = function (T) {
    if (!F._ov) {
      var c = document.createElement('canvas'); c.width = 1536; c.height = 1312; var x = c.getContext('2d'), W = c.width, H = c.height, cx = W / 2, cy = H / 2, i;
      x.clearRect(0, 0, W, H);
      function ell(rx, ry, col) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.3); x.fill(); }
      ell(W / 2 - 2, H / 2 - 2, '#c9a24a'); ell(W / 2 - 22, H / 2 - 22, '#1b2a5c'); ell(W / 2 - 40, H / 2 - 40, '#d9b46a'); ell(W / 2 - 50, H / 2 - 50, '#13204a');
      for (i = 0; i < 2600; i++) { var a = Math.random() * 6.3, r = Math.random(); x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.03) + ')'; x.fillRect(cx + Math.cos(a) * r * (W / 2 - 60), cy + Math.sin(a) * r * (H / 2 - 60), 3, 1); }
      x.strokeStyle = 'rgba(201,162,74,.5)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy, W / 2 - 90, H / 2 - 90, 0, 0, 6.3); x.stroke();
      for (i = 0; i < 72; i++) { var b = i / 72 * Math.PI * 2; x.save(); x.translate(cx + Math.cos(b) * (W / 2 - 70), cy + Math.sin(b) * (H / 2 - 70)); x.rotate(b + Math.PI / 2); x.fillStyle = '#c9a24a'; x.beginPath(); x.ellipse(0, 0, 9, 4, 0, 0, 6.3); x.fill(); x.restore(); }
      /* the emblem: a crimson ring, gold beads, a ring of stars, a laurel wreath round a crown */
      var R = 380; x.fillStyle = '#a8202c'; x.beginPath(); x.arc(cx, cy, R, 0, 6.3); x.fill();
      x.fillStyle = '#e0b850'; x.beginPath(); x.arc(cx, cy, R - 22, 0, 6.3); x.fill(); x.fillStyle = '#13204a'; x.beginPath(); x.arc(cx, cy, R - 40, 0, 6.3); x.fill();
      for (i = 0; i < 48; i++) { var g2 = i / 48 * Math.PI * 2; x.fillStyle = '#f4d77a'; x.beginPath(); x.arc(cx + Math.cos(g2) * (R - 31), cy + Math.sin(g2) * (R - 31), 8, 0, 6.3); x.fill(); }
      function star(px, py, r1, r2) { x.beginPath(); for (var k = 0; k < 10; k++) { var q = k / 10 * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r2 : r1; x.lineTo(px + Math.cos(q) * rr, py + Math.sin(q) * rr); } x.closePath(); x.fill(); }
      x.fillStyle = '#f2ecd8'; for (i = 0; i < 40; i++) { var st = i / 40 * Math.PI * 2; star(cx + Math.cos(st) * (R - 80), cy + Math.sin(st) * (R - 80), 15, 6); }
      for (var sd = -1; sd <= 1; sd += 2) for (i = 0; i < 13; i++) { var la = Math.PI / 2 + sd * (0.3 + i * 0.19), lr = R - 150; x.save(); x.translate(cx + Math.cos(la) * lr, cy + Math.sin(la) * lr); x.rotate(la + sd * 0.8); x.fillStyle = i % 2 ? '#5f8a3a' : '#7aa04a'; x.beginPath(); x.ellipse(0, 0, 30, 11, 0, 0, 6.3); x.fill(); x.restore(); }
      x.fillStyle = '#e0b850'; x.beginPath(); x.moveTo(cx - 120, cy + 70); x.lineTo(cx + 120, cy + 70); x.lineTo(cx + 140, cy - 70); x.lineTo(cx + 70, cy - 10); x.lineTo(cx, cy - 110); x.lineTo(cx - 70, cy - 10); x.lineTo(cx - 140, cy - 70); x.closePath(); x.fill();
      x.fillRect(cx - 125, cy + 72, 250, 34); x.fillStyle = '#f4e3a0'; [[cx - 140, cy - 78], [cx, cy - 122], [cx + 140, cy - 78]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 16, 0, 6.3); x.fill(); });
      x.fillStyle = '#a8202c'; x.beginPath(); x.arc(cx, cy + 89, 11, 0, 6.3); x.fill(); x.fillStyle = '#2f6fd6'; x.beginPath(); x.arc(cx - 60, cy + 89, 9, 0, 6.3); x.arc(cx + 60, cy + 89, 9, 0, 6.3); x.fill();
      x.fillStyle = '#a8202c'; x.beginPath(); x.moveTo(cx - 110, cy + 60); x.quadraticCurveTo(cx, cy - 40, cx + 110, cy + 60); x.closePath(); x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1;
      var im = x.getImageData(0, 0, W, H), D = im.data; for (i = 0; i < D.length; i += 4) { if (!D[i + 3]) continue; var n = (Math.random() - 0.5) * 14; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0);
      var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; F._ov = new T.MeshStandardMaterial({ map: tx, roughness: 0.95, transparent: true, alphaTest: 0.5 });
    }
    var g = new T.Group(), RW = 8.0, RD = 6.8, m = new T.Mesh(new T.PlaneGeometry(RW, RD), F._ov); m.rotation.x = -Math.PI / 2; m.position.y = 0.058; m.receiveShadow = true; g.add(m);
    return { group: g, hb: [RW, 0.07, RD], place: 'floor' };
  };
  function banner(T, col, trim) {
    var K = kmats(T), g = new T.Group(), i;
    for (i = 0; i < 3; i++) { var a = i / 3 * Math.PI * 2, ft = new T.Mesh(new T.BoxGeometry(0.05, 0.04, 0.26), K.gilt); ft.position.set(Math.sin(a) * 0.12, 0.03, Math.cos(a) * 0.12); ft.rotation.y = a; ft.rotation.x = -0.3; g.add(ft); }
    var pole = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 2.55, 10), K.gilt); pole.position.y = 1.3; g.add(pole);
    var orb = new T.Mesh(new T.SphereGeometry(0.045, 14, 10), K.gilt); orb.position.y = 2.62; g.add(orb); var sp = new T.Mesh(new T.ConeGeometry(0.03, 0.16, 8), K.gilt); sp.position.y = 2.74; g.add(sp);
    var c = document.createElement('canvas'); c.width = 256; c.height = 512; var x = c.getContext('2d');
    x.fillStyle = col; x.fillRect(0, 0, 256, 512); x.strokeStyle = trim; x.lineWidth = 10; x.strokeRect(14, 14, 228, 484);
    x.fillStyle = trim; x.beginPath(); x.moveTo(78, 280); x.lineTo(178, 280); x.lineTo(188, 210); x.lineTo(156, 236); x.lineTo(128, 190); x.lineTo(100, 236); x.lineTo(68, 210); x.closePath(); x.fill(); x.fillRect(76, 282, 104, 16);
    for (i = 0; i < 12; i++) { x.fillRect(16 + i * 20, 470, 10, 42); }
    var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    var geo = new T.PlaneGeometry(0.6, 1.2, 12, 1), pos = geo.attributes.position;          // the cloth hangs in soft folds
    for (i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) + 0.3) * 22) * 0.025);
    geo.computeVertexNormals();
    var cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, roughness: 0.75, side: T.DoubleSide })); cloth.position.set(0.33, 1.9, 0); g.add(cloth);
    var bar = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.66, 8), K.gilt); bar.rotation.z = Math.PI / 2; bar.position.set(0.33, 2.5, 0); g.add(bar);
    var tas = new T.Mesh(new T.ConeGeometry(0.03, 0.12, 8), K.gilt); tas.position.set(0.02, 2.4, 0.03); g.add(tas);
    return { group: g, hb: [0.7, 2.8, 0.3], place: 'floor' };
  }
  F['kh-banner'] = function (T) { return banner(T, '#8a1a24', '#e0b850'); };
  F['kh-banner2'] = function (T) { return banner(T, '#16245a', '#e0b850'); };
  F['kh-console'] = function (T) {                                                          // a carved pedestal table and a bronze bust on it
    var K = kmats(T), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, g = new T.Group();
    var oak = F._oak || (F._oak = new T.MeshStandardMaterial({ color: L(0x3a2214), roughness: 0.36, metalness: 0.05 })), bronze = F._brz || (F._brz = new T.MeshStandardMaterial({ color: L(0x4a3424), roughness: 0.35, metalness: 0.75 }));
    box(T, g, oak, 0, 0.8, 0, 0.95, 0.05, 0.42); box(T, g, oak, 0, 0.75, 0, 0.88, 0.06, 0.36); box(T, g, K.gilt, 0, 0.775, 0.183, 0.88, 0.008, 0.004);
    var col = new T.Mesh(new T.LatheGeometry([[0, 0.1], [0.09, 0.1], [0.1, 0.16], [0.05, 0.26], [0.08, 0.42], [0.045, 0.6], [0.06, 0.7], [0.08, 0.72], [0, 0.72]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 16), oak); g.add(col);
    for (var i = 0; i < 4; i++) { var a = i / 4 * Math.PI * 2 + Math.PI / 4, f = new T.Mesh(new T.BoxGeometry(0.06, 0.08, 0.34), oak); f.position.set(Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14); f.rotation.y = a; g.add(f);
      var paw = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), K.gilt); paw.position.set(Math.sin(a) * 0.29, 0.03, Math.cos(a) * 0.29); g.add(paw); }
    var bust = new T.Group(); bust.position.y = 0.825; g.add(bust);
    var pl = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 0.1, 16), bronze); pl.position.y = 0.05; bust.add(pl);
    var sh = new T.Mesh(new T.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), bronze); sh.scale.set(1.2, 0.8, 0.7); sh.position.y = 0.1; bust.add(sh);
    var nk = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.1, 12), bronze); nk.position.y = 0.2; bust.add(nk);
    var hd = new T.Mesh(new T.SphereGeometry(0.085, 18, 14), bronze); hd.scale.set(0.9, 1.12, 1); hd.position.y = 0.32; bust.add(hd);
    var hair = new T.Mesh(new T.SphereGeometry(0.088, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), bronze); hair.scale.set(0.95, 1.05, 1.05); hair.position.set(0, 0.335, -0.008); bust.add(hair);
    var nose = new T.Mesh(new T.ConeGeometry(0.014, 0.04, 6), bronze); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.31, 0.088); bust.add(nose);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return { group: g, hb: [0.95, 1.25, 0.42], place: 'floor' };
  };
  [{ id: 'kh-oval', name: '椭圆国事地毯', en: 'State oval carpet', size: [8, 0.07, 6.8] }, { id: 'kh-banner', name: '深红旗帜', en: 'Crimson standard', size: [0.7, 2.8, 0.3] }, { id: 'kh-banner2', name: '藏蓝旗帜', en: 'Navy standard', size: [0.7, 2.8, 0.3] }, { id: 'kh-console', name: '雕花边桌 · 铜像', en: 'Console with bust', size: [0.95, 1.25, 0.42] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: '国王大厅的家具' }); });

  /* the study's desk chair after the user's reference: a high buttoned (chesterfield) back in brown leather, rolled arms,
     brass nailheads, turned legs on castors */
  F['vic-exec'] = function (T) {
    var V = vmats(T), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, g = new T.Group(), i, j;
    var lea = F._lea || (F._lea = new T.MeshStandardMaterial({ color: L(0x5a3220), roughness: 0.45, metalness: 0.02 })), dark = F._leaD || (F._leaD = new T.MeshStandardMaterial({ color: L(0x3a1e12), roughness: 0.5 }));
    var SW = 0.68, SD = 0.62, SH = 0.48, BH = 1.3;                                          // the seat faces +z
    box(T, g, lea, 0, SH - 0.06, 0, SW, 0.12, SD); var cu = new T.Mesh(new T.BoxGeometry(SW - 0.12, 0.08, SD - 0.1), lea); cu.position.set(0, SH + 0.04, 0.03); g.add(cu);
    var back = new T.Mesh(new T.BoxGeometry(SW, BH - SH + 0.06, 0.16), lea); back.position.set(0, (SH + BH) / 2 - 0.02, -SD / 2 + 0.06); back.rotation.x = -0.08; g.add(back);
    var roll = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, SW, 16), lea); roll.rotation.z = Math.PI / 2; roll.position.set(0, BH, -SD / 2 + 0.03); g.add(roll);
    var btn = new T.SphereGeometry(0.012, 6, 4);
    for (i = 0; i < 5; i++) for (j = 0; j < 4 + (i % 2); j++) { var bm = new T.Mesh(btn, dark); bm.position.set((j - (3 + (i % 2)) / 2) * 0.13, SH + 0.12 + i * 0.14, -SD / 2 + 0.145 + i * 0.011); g.add(bm); }
    [-1, 1].forEach(function (sd) { var ax = sd * (SW / 2 + 0.03);
      box(T, g, lea, ax, SH + 0.1, -0.02, 0.1, 0.32, SD - 0.04);
      var ar = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, SD - 0.02, 14), lea); ar.rotation.x = Math.PI / 2; ar.position.set(ax + sd * 0.01, SH + 0.27, -0.02); g.add(ar);
      for (i = 0; i < 12; i++) { var nh = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), V.brass); nh.position.set(ax + sd * 0.05, SH - 0.03, -SD / 2 + 0.05 + i * (SD - 0.1) / 11); g.add(nh); } });
    for (i = 0; i < 16; i++) { var nf = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), V.brass); nf.position.set(-SW / 2 + 0.04 + i * (SW - 0.08) / 15, SH - 0.03, SD / 2 + 0.002); g.add(nf); }
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { var lg = new T.Mesh(new T.CylinderGeometry(0.03, 0.022, SH - 0.12, 10), dark); lg.position.set(q[0] * (SW / 2 - 0.06), (SH - 0.12) / 2 + 0.03, q[1] * (SD / 2 - 0.06)); g.add(lg);
      var cs = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), V.brass); cs.position.set(q[0] * (SW / 2 - 0.06), 0.03, q[1] * (SD / 2 - 0.06)); g.add(cs); });
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return { group: g, hb: [SW + 0.2, BH + 0.08, SD], place: 'floor' };
  };
  if (!CAT.some(function (x) { return x.id === 'vic-exec'; })) CAT.push({ id: 'vic-exec', name: '皮质高背椅', en: 'Buttoned leather chair', icon: '▣', place: 'floor', size: [0.88, 1.38, 0.62], note: 'EC–6 维多利亚书房的家具' });

  /* ───────── after the user's second reference photo (2026-11-13): an executive study desk and a tufted executive chair ─────────
     Desk: dark espresso walnut, double pedestal. The side the visitor (and the home view) sees has raised panels — two
     on each pedestal, one on each outer side — fluted corner pilasters, a carved frieze over a panelled modesty board,
     a moulded top with an ogee edge and a stepped plinth. The chair side has the drawers with brass bail pulls.
     Chair: brown leather, a tall camel-back with deep diamond tufting (buttons and the creases between them), rolled
     arms, brass nailheads round the back, the arms and the seat, turned legs on brass castors. */
  function emats(T) {
    if (F._e) return F._e;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var c = document.createElement('canvas'); c.width = 256; c.height = 1024; var x = c.getContext('2d'), i;   // a quiet walnut grain
    x.fillStyle = '#3a2214'; x.fillRect(0, 0, 256, 1024);
    for (i = 0; i < 140; i++) { x.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '20,10,4' : '96,58,32') + ',' + (0.08 + Math.random() * 0.12) + ')'; x.lineWidth = 1 + Math.random() * 3;
      var x0 = Math.random() * 256; x.beginPath(); x.moveTo(x0, 0); x.bezierCurveTo(x0 + (Math.random() - 0.5) * 40, 340, x0 + (Math.random() - 0.5) * 40, 680, x0 + (Math.random() - 0.5) * 30, 1024); x.stroke(); }
    var g = new T.CanvasTexture(c); g.encoding = T.sRGBEncoding; g.wrapS = g.wrapT = T.RepeatWrapping; g.anisotropy = 4;
    return (F._e = {
      wood: new T.MeshStandardMaterial({ color: L(0xb08a70), map: g, roughness: 0.42, metalness: 0.04 }),
      woodD: new T.MeshStandardMaterial({ color: L(0x8a6a56), map: g, roughness: 0.46, metalness: 0.04 }),
      woodL: new T.MeshStandardMaterial({ color: L(0xd0a888), map: g, roughness: 0.36, metalness: 0.04 }),
      groove: new T.MeshStandardMaterial({ color: L(0x1c0f08), roughness: 0.6 }),
      brass: new T.MeshStandardMaterial({ color: L(0xc79a48), roughness: 0.28, metalness: 0.9 }),
      blotter: new T.MeshStandardMaterial({ color: L(0x2a1a12), roughness: 0.55 }),
      leather: new T.MeshStandardMaterial({ color: L(0x6a3a22), roughness: 0.38, metalness: 0.03 }),
      leatherD: new T.MeshStandardMaterial({ color: L(0x3c1e10), roughness: 0.5, metalness: 0.02 }),
      crease: new T.MeshStandardMaterial({ color: L(0x2a1208), roughness: 0.6 })
    });
  }
  /* a raised panel on a face: a frame of stiles and rails, a bevelled field, a raised centre. axis 'z': the face is a
     plane z = f (out = ±1 is the outward side); axis 'x': plane x = f. (u, v) is the panel centre along the face. */
  function rpanel(T, g, E, axis, f, out, u, v, w, h) {
    var t = 0.012, rw = 0.035;
    function put(m, du, dv, ww, hh, dd, off) {
      var b = new T.Mesh(new T.BoxGeometry(axis === 'z' ? ww : dd, hh, axis === 'z' ? dd : ww), m);
      if (axis === 'z') b.position.set(u + du, v + dv, f + out * off); else b.position.set(f + out * off, v + dv, u + du);
      b.castShadow = true; b.receiveShadow = true; g.add(b); return b;
    }
    put(E.woodL, 0, h / 2 - rw / 2, w, rw, t, t / 2); put(E.woodL, 0, -h / 2 + rw / 2, w, rw, t, t / 2);              // rails
    put(E.woodL, -w / 2 + rw / 2, 0, rw, h - 2 * rw, t, t / 2); put(E.woodL, w / 2 - rw / 2, 0, rw, h - 2 * rw, t, t / 2);   // stiles
    put(E.groove, 0, 0, w - 2 * rw, h - 2 * rw, 0.004, 0.002);                                                    // the shadow line
    put(E.woodD, 0, 0, w - 2 * rw - 0.02, h - 2 * rw - 0.02, t * 0.8, t * 0.4);                                   // bevelled field
    put(E.wood, 0, 0, w - 2 * rw - 0.08, h - 2 * rw - 0.08, t * 1.4, t * 0.7);                                    // raised centre
  }
  F['vic-exec-desk'] = function (T) {
    var E = emats(T), g = new T.Group(), W = 2.1, D = 1.05, H = 0.78, PW = 0.6, PB = 0.1, i;   // drawers face +z (the chair side); the front is −z
    function bx(m, x, y, z, w, h, d) { return box(T, g, m, x, y, z, w, h, d); }
    /* the top: a slab with an ogee edge (two steps), a leather blotter */
    bx(E.wood, 0, H - 0.022, 0, W + 0.08, 0.044, D + 0.08);
    bx(E.woodD, 0, H - 0.055, 0, W + 0.04, 0.024, D + 0.04);
    bx(E.woodL, 0, H - 0.071, 0, W + 0.01, 0.01, D + 0.01);
    var bl = new T.Mesh(new T.BoxGeometry(0.95, 0.004, 0.55), E.blotter); bl.position.set(0, H + 0.002, 0.12); bl.receiveShadow = true; g.add(bl);
    [-1, 1].forEach(function (k) { bx(E.woodD, k * 0.49, H + 0.006, 0.12, 0.05, 0.012, 0.57); });          // blotter corners (leather-bound ends)
    var CH = H - 0.075;                                                                                     // carcase height (under the top)
    [-1, 1].forEach(function (sd) {
      var cx = sd * (W / 2 - PW / 2 - 0.01);
      /* plinth: a step and a moulding */
      bx(E.woodD, cx, PB / 2, 0, PW + 0.05, PB, D - 0.02);
      bx(E.woodL, cx, PB + 0.008, 0, PW + 0.03, 0.016, D - 0.04);
      /* the pedestal body */
      bx(E.wood, cx, (PB + CH) / 2, 0, PW, CH - PB, D - 0.08);
      /* front (−z): two raised panels, fluted pilasters at the corners */
      var fz = -(D - 0.08) / 2, ph = CH - PB - 0.06;
      rpanel(T, g, E, 'z', fz, -1, cx, PB + 0.03 + ph * 0.79, PW - 0.14, ph * 0.38);
      rpanel(T, g, E, 'z', fz, -1, cx, PB + 0.03 + ph * 0.3, PW - 0.14, ph * 0.56);
      [-1, 1].forEach(function (k) {
        var px = cx + k * (PW / 2 - 0.025);
        bx(E.woodL, px, (PB + CH) / 2, fz - 0.012, 0.05, CH - PB - 0.02, 0.024);
        for (var f = -1; f <= 1; f++) bx(E.groove, px + f * 0.013, (PB + CH) / 2, fz - 0.025, 0.004, CH - PB - 0.12, 0.004);
        bx(E.woodD, px, CH - 0.02, fz - 0.016, 0.062, 0.03, 0.032); bx(E.woodD, px, PB + 0.04, fz - 0.016, 0.062, 0.03, 0.032);   // capital, base
      });
      /* the outer side: two raised panels */
      var sx = cx + sd * PW / 2;
      rpanel(T, g, E, 'x', sx, sd, 0, PB + 0.03 + ph * 0.79, D - 0.24, ph * 0.38);
      rpanel(T, g, E, 'x', sx, sd, 0, PB + 0.03 + ph * 0.3, D - 0.24, ph * 0.56);
      /* the chair side (+z): three drawers, brass bail pulls */
      var bz = (D - 0.08) / 2, dh = (CH - PB - 0.04) / 3;
      for (i = 0; i < 3; i++) {
        var yc = PB + 0.02 + dh * (i + 0.5);
        bx(E.woodL, cx, yc, bz + 0.006, PW - 0.06, dh - 0.02, 0.012);
        var bail = new T.Mesh(new T.TorusGeometry(0.035, 0.005, 6, 16, Math.PI), E.brass); bail.rotation.z = Math.PI; bail.position.set(cx, yc - 0.005, bz + 0.024); g.add(bail);
        [-1, 1].forEach(function (k) { bx(E.brass, cx + k * 0.035, yc + 0.008, bz + 0.016, 0.018, 0.026, 0.008); });
      }
    });
    /* between the pedestals: the frieze (a drawer at the back, a carved band at the front) and the modesty board */
    var MW = W - 2 * PW - 0.02, fz2 = -(D - 0.08) / 2;
    bx(E.wood, 0, CH - 0.065, 0, MW, 0.13, D - 0.08);
    bx(E.woodL, 0, CH - 0.065, fz2 - 0.008, MW - 0.04, 0.09, 0.016);
    for (i = 0; i < 9; i++) bx(E.woodD, -MW / 2 + 0.06 + i * (MW - 0.12) / 8, CH - 0.065, fz2 - 0.018, 0.026, 0.06, 0.01);   // carved dentils
    bx(E.brass, 0, CH - 0.065, fz2 - 0.02, 0.07, 0.03, 0.006);                                                  // a small cartouche
    bx(E.woodL, 0, CH - 0.065, (D - 0.08) / 2 + 0.006, MW - 0.06, 0.09, 0.012);                                 // the centre drawer (chair side)
    var cb = new T.Mesh(new T.TorusGeometry(0.04, 0.005, 6, 16, Math.PI), E.brass); cb.rotation.z = Math.PI; cb.position.set(0, CH - 0.07, (D - 0.08) / 2 + 0.024); g.add(cb);
    var mz = fz2 + 0.1;                                                                                         // the modesty board, set back a little
    bx(E.wood, 0, (PB + CH - 0.13) / 2 + 0.01, mz, MW, CH - 0.13 - PB, 0.03);
    rpanel(T, g, E, 'z', mz - 0.015, -1, 0, (PB + CH - 0.13) / 2 + 0.01, MW - 0.12, CH - 0.13 - PB - 0.1);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { group: g, hb: [W + 0.08, H, D + 0.08], place: 'floor' };
  };
  F['vic-tufted'] = function (T) {
    var E = emats(T), g = new T.Group(), SW = 0.76, SD = 0.66, SH = 0.49, i, j;   // the seat faces +z
    function bx(m, x, y, z, w, h, d) { return box(T, g, m, x, y, z, w, h, d); }
    /* turned legs on brass castors, a seat rail with nailheads */
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) {
      var p = [[0, 0], [0.03, 0], [0.032, 0.03], [0.022, 0.07], [0.03, 0.12], [0.026, 0.18], [0.034, 0.22], [0.034, SH - 0.17], [0, SH - 0.17]].map(function (r) { return new T.Vector2(r[0], r[1]); });
      var lg = new T.Mesh(new T.LatheGeometry(p, 12), E.woodD); lg.position.set(q[0] * (SW / 2 - 0.07), 0.04, q[1] * (SD / 2 - 0.07)); g.add(lg);
      var cs = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), E.brass); cs.position.set(q[0] * (SW / 2 - 0.07), 0.035, q[1] * (SD / 2 - 0.07)); g.add(cs);
    });
    bx(E.leather, 0, SH - 0.1, 0, SW, 0.14, SD);                                                                 // the seat box
    var cu = new T.Mesh(new T.BoxGeometry(SW - 0.16, 0.09, SD - 0.12), E.leather); cu.position.set(0, SH + 0.01, 0.04); g.add(cu);
    var roll = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, SW - 0.16, 16), E.leather); roll.rotation.z = Math.PI / 2; roll.position.set(0, SH - 0.005, SD / 2 - 0.02); g.add(roll);   // the cushion's front roll
    /* the back: a camel-back outline, extruded and bevelled, leaning back a little */
    var BW = SW + 0.04, BH = 0.86, sh = new T.Shape(), r = 0.12;
    sh.moveTo(-BW / 2, 0); sh.lineTo(BW / 2, 0); sh.lineTo(BW / 2, BH - 0.2);
    sh.bezierCurveTo(BW / 2, BH - 0.08, BW / 4, BH - 0.1, 0.12, BH - 0.02); sh.quadraticCurveTo(0, BH + 0.03, -0.12, BH - 0.02);
    sh.bezierCurveTo(-BW / 4, BH - 0.1, -BW / 2, BH - 0.08, -BW / 2, BH - 0.2); sh.lineTo(-BW / 2, 0);
    var bg = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 4, curveSegments: 18 });
    var back = new T.Group(); back.position.set(0, SH - 0.02, -SD / 2 + 0.02); back.rotation.x = -0.1; g.add(back);
    var bm = new T.Mesh(bg, E.leather); bm.position.z = -0.08; back.add(bm);
    /* diamond tufting on the front face: buttons on a staggered grid, the creases between them */
    var fzb = 0.08, cols = 6, rows = 6, dx = (BW - 0.16) / cols, dy = (BH - 0.22) / rows, pts = [];
    for (i = 0; i <= rows; i++) for (j = 0; j <= cols; j++) {
      if ((i + j) % 2) continue; var x = -BW / 2 + 0.08 + j * dx, y = 0.1 + i * dy;
      var limit = BH - 0.2 + (1 - Math.min(1, Math.abs(x) / (BW / 2))) * 0.12; if (y > limit - 0.04) continue;
      pts.push([x, y]); var bt = new T.Mesh(new T.SphereGeometry(0.014, 8, 6), E.leatherD); bt.position.set(x, y, fzb + 0.008); back.add(bt);
    }
    pts.forEach(function (a) { pts.forEach(function (b) {
      var ddx = b[0] - a[0], ddy = b[1] - a[1]; if (ddy <= 0 || Math.abs(Math.abs(ddx) - dx) > 1e-3 || Math.abs(ddy - dy) > 1e-3) return;
      var L = Math.hypot(ddx, ddy), cr = new T.Mesh(new T.BoxGeometry(0.006, L, 0.004), E.crease); cr.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, fzb + 0.004);
      cr.rotation.z = -Math.atan2(ddx, ddy); back.add(cr);
    }); });
    /* nailheads round the back's outline */
    sh.getSpacedPoints(70).forEach(function (q, k) { if (q.y < 0.02) return; var n = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), E.brass); n.position.set(q.x * 0.985, q.y * 0.985, fzb + 0.012); back.add(n); });
    /* rolled arms with scroll fronts and a row of nailheads */
    [-1, 1].forEach(function (sd) {
      var ax = sd * (SW / 2 + 0.04);
      bx(E.leather, ax, SH + 0.08, -0.02, 0.1, 0.3, SD - 0.06);
      var ar = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, SD - 0.04, 16), E.leather); ar.rotation.x = Math.PI / 2; ar.position.set(ax + sd * 0.015, SH + 0.25, -0.02); g.add(ar);
      var sc = new T.Mesh(new T.CylinderGeometry(0.078, 0.078, 0.02, 16), E.leatherD); sc.rotation.x = Math.PI / 2; sc.position.set(ax + sd * 0.015, SH + 0.25, SD / 2 - 0.04); g.add(sc);
      for (i = 0; i < 12; i++) { var nh = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), E.brass); nh.position.set(ax + sd * 0.052, SH - 0.06, -SD / 2 + 0.06 + i * (SD - 0.12) / 11); g.add(nh); }
    });
    for (i = 0; i < 18; i++) { var nf = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), E.brass); nf.position.set(-SW / 2 + 0.04 + i * (SW - 0.08) / 17, SH - 0.13, SD / 2 + 0.002); g.add(nf); }
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { group: g, hb: [SW + 0.22, SH + BH, SD + 0.1], place: 'floor' };
  };
  [{ id: 'vic-exec-desk', name: '大班桌', en: 'Executive pedestal desk', size: [2.18, 0.78, 1.13] },
   { id: 'vic-tufted', name: '拉扣高背大班椅', en: 'Tufted executive chair', size: [0.98, 1.35, 0.76] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: 'EC–6 维多利亚书房的家具' }); });

  /* ───────── the study's collection (2026-11-13, the user's list): a grand piano, the Thinker in marble, a Gothic
     armour, a floor globe, a longcase clock. Front: +z. ───────── */
  function dmats(T) {
    if (F._d) return F._d;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var v = document.createElement('canvas'); v.width = 256; v.height = 256; var x = v.getContext('2d'), i;   // a marble with faint grey veins
    x.fillStyle = '#f1eee8'; x.fillRect(0, 0, 256, 256);
    for (i = 0; i < 14; i++) { x.strokeStyle = 'rgba(120,118,112,' + (0.06 + Math.random() * 0.12) + ')'; x.lineWidth = 0.6 + Math.random() * 1.6; x.beginPath(); var a = Math.random() * 256, b = Math.random() * 256; x.moveTo(a, b);
      for (var k = 0; k < 6; k++) { a += (Math.random() - 0.3) * 60; b += (Math.random() - 0.5) * 50; x.lineTo(a, b); } x.stroke(); }
    var mt = new T.CanvasTexture(v); mt.encoding = T.sRGBEncoding; mt.wrapS = mt.wrapT = T.RepeatWrapping;
    return (F._d = {
      gloss: new T.MeshStandardMaterial({ color: L(0x0b0b0d), roughness: 0.1, metalness: 0.15, envMapIntensity: 1.4 }),
      ivory: new T.MeshStandardMaterial({ color: L(0xf4efe2), roughness: 0.3 }),
      ebony: new T.MeshStandardMaterial({ color: L(0x111012), roughness: 0.25 }),
      felt: new T.MeshStandardMaterial({ color: L(0x7a1420), roughness: 0.9 }),
      plate: new T.MeshStandardMaterial({ color: L(0xb8913c), roughness: 0.35, metalness: 0.8 }),
      sound: new T.MeshStandardMaterial({ color: L(0xd9b47a), roughness: 0.55 }),
      wire: new T.MeshStandardMaterial({ color: L(0xd8d8d8), roughness: 0.2, metalness: 1 }),
      marble: new T.MeshStandardMaterial({ map: mt, color: 0xffffff, roughness: 0.32, metalness: 0 }),
      statue: new T.MeshStandardMaterial({ color: L(0xf3f0ea), roughness: 0.38, metalness: 0 }),
      steel: new T.MeshStandardMaterial({ color: L(0xc6cad0), roughness: 0.2, metalness: 1.0, envMapIntensity: 1.3 }),
      steelD: new T.MeshStandardMaterial({ color: L(0x8a8f96), roughness: 0.3, metalness: 1.0 }),
      dark: new T.MeshStandardMaterial({ color: L(0x101010), roughness: 0.8 }),
      paper: new T.MeshStandardMaterial({ color: L(0xf2ead6), roughness: 0.85 }),
      glass: new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.3, depthWrite: false })
    });
  }
  /* a cylinder from a to b (radius r0 at a, r1 at b), and a ball at each end */
  function limb(T, g, m, a, b, r0, r1, balls) {
    var A = new T.Vector3().fromArray(a), B = new T.Vector3().fromArray(b), d = B.clone().sub(A), L = d.length();
    var c = new T.Mesh(new T.CylinderGeometry(r1, r0, L, 14), m); c.position.copy(A).add(B).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c);
    if (balls) [[A, r0], [B, r1]].forEach(function (q) { var s = new T.Mesh(new T.SphereGeometry(q[1], 14, 10), m); s.position.copy(q[0]); g.add(s); });
    return c;
  }
  function ball(T, g, m, p, r, sc) { var s = new T.Mesh(new T.SphereGeometry(r, 20, 14), m); s.position.fromArray(p); if (sc) s.scale.fromArray(sc); s.castShadow = true; g.add(s); return s; }

  /* 1 · a concert grand in black gloss: the bent rim, the lid up on its stick (gold plate, strings and soundboard inside),
     the keyboard (52 white, 36 black), a music desk with a score, three turned legs, the pedal lyre, a bench */
  F['vic-piano'] = function (T) {
    var M = dmats(T), E = emats(T), root0 = new T.Group(), g = new T.Group(); root0.add(g); g.position.z = 0.42;
    var sh = new T.Shape(); sh.moveTo(-0.74, 0); sh.lineTo(0.74, 0); sh.lineTo(0.74, 0.42);
    sh.bezierCurveTo(0.74, 0.86, 0.12, 0.9, 0.06, 1.3); sh.bezierCurveTo(0.0, 1.72, -0.3, 1.92, -0.52, 1.9); sh.bezierCurveTo(-0.7, 1.88, -0.74, 1.78, -0.74, 1.6); sh.lineTo(-0.74, 0);
    function slab(shape, depth, m, y) { var ge = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: 40 }); var me = new T.Mesh(ge, m); me.rotation.x = -Math.PI / 2; me.position.y = y; me.castShadow = true; me.receiveShadow = true; g.add(me); return me; }
    var rim = new T.Shape(); rim.curves = sh.curves.slice(); rim.holes.push(new T.Path(sh.getPoints(60).map(function (p) { return new T.Vector2(p.x * 0.955, 0.03 + p.y * 0.955); })));
    slab(rim, 0.34, M.gloss, 0.62); slab(sh, 0.03, M.gloss, 0.62);                                       // the rim, the bottom
    var inner = new T.Shape(sh.getPoints(60).map(function (p) { return new T.Vector2(p.x * 0.95, 0.035 + p.y * 0.95); }));
    slab(inner, 0.01, M.sound, 0.66);                                                                   // the soundboard
    var pl = new T.Shape(sh.getPoints(60).map(function (p) { return new T.Vector2(p.x * 0.88, 0.08 + p.y * 0.86); }));
    slab(pl, 0.02, M.plate, 0.86);                                                                      // the gold iron plate
    for (var si = 0; si < 44; si++) { var sx = -0.62 + si * 0.028, len = 0.5 + 1.25 * (1 - si / 44) * (1 - si / 44) + 0.25; var st = new T.Mesh(new T.BoxGeometry(0.003, 0.003, len), M.wire); st.position.set(sx, 0.885, -0.12 - len / 2); g.add(st); }
    [0.3, 0.65, 1.0].forEach(function (zz) { var hole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.022, 20), M.dark); hole.position.set(0.1 - zz * 0.2, 0.882, -zz); g.add(hole); });
    /* the lid, hinged on the straight side, up on its stick */
    var lidG = new T.Group(); lidG.position.set(-0.74, 0.965, 0); lidG.rotation.z = 0.62; g.add(lidG);
    var lid = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false, curveSegments: 40 }), M.gloss); lid.rotation.x = -Math.PI / 2; lid.position.x = 0.74; lidG.add(lid);
    limb(T, g, M.gloss, [0.5, 0.96, -0.85], [0.42, 1.78, -0.85], 0.012, 0.01);
    /* the keyboard */
    box(T, g, M.gloss, 0, 0.66, 0.15, 1.48, 0.08, 0.3);                                                 // the keybed
    [-1, 1].forEach(function (s) { box(T, g, M.gloss, s * 0.7, 0.74, 0.15, 0.08, 0.1, 0.3); });          // the cheeks
    /* the keys, one by one (2026-11-20, the user: a real, playable grand with magic light) — 52 white + 36 black,
       A0..C8; each its own material, so a pressed key sinks and glows */
    var pat = [1, 1, 0, 1, 1, 1, 0], wk = 1.3 / 52, KEYS = [], STEP = [2, 1, 2, 2, 1, 2, 2], midi = 21;   // A→B→C→D→E→F→G→A
    var cyan = new T.Color(0x22c8ff).convertSRGBToLinear(), cyanKey = new T.Color(0x0870d8).convertSRGBToLinear();   // linear, like the room's materials (a plain hex read as linear came out near white)
    for (var w = 0; w < 52; w++) {
      var wm = M.ivory.clone(); wm.emissive = new T.Color(0x000000); wm.userData = { c0: wm.color.clone() };
      var kw = box(T, g, wm, -0.65 + (w + 0.5) * wk, 0.712, 0.17, wk * 0.93, 0.018, 0.24);
      KEYS.push({ mesh: kw, midi: midi, y0: 0.712, white: true, glow: 0, down: 0 }); kw.userData.pianoKey = midi;
      midi += STEP[w % 7];
    }
    for (var k = 0; k < 51; k++) if (pat[(k + 5) % 7]) {
      var bm = M.ebony.clone(); bm.emissive = new T.Color(0x000000); bm.userData = { c0: bm.color.clone() };
      var kb = box(T, g, bm, -0.65 + (k + 1) * wk, 0.73, 0.125, wk * 0.55, 0.022, 0.15);
      var wmid = KEYS[k].midi + 1; KEYS.push({ mesh: kb, midi: wmid, y0: 0.73, white: false, glow: 0, down: 0 }); kb.userData.pianoKey = wmid;
    }
    var BY = {}; KEYS.forEach(function (q) { BY[q.midi] = q; });
    /* the magic: a ribbon of light along the keys' front, a cyan light over them, sparks rising from a struck key */
    var ribbon = new T.Mesh(new T.PlaneGeometry(1.34, 0.012), new T.MeshBasicMaterial({ color: 0x5fe3ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    ribbon.position.set(0, 0.705, 0.292); g.add(ribbon);
    var halo = new T.Mesh(new T.PlaneGeometry(1.5, 0.5), new T.MeshBasicMaterial({ color: 0x39b8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(0, 0.74, 0.16); g.add(halo);
    var lamp = new T.PointLight(0x46d2ff, 0, 2.6, 2); lamp.position.set(0, 1.05, 0.25); g.add(lamp);
    var NP = 900, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), PS = [];
    for (var pi = 0; pi < NP; pi++) { pPos[pi * 3 + 1] = -99; PS.push({ life: 0 }); }
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pPos, 3)); pg.setAttribute('color', new T.BufferAttribute(pCol, 3));
    var spr = document.createElement('canvas'); spr.width = spr.height = 64; var sx = spr.getContext('2d'), sgr = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sgr.addColorStop(0, 'rgba(255,255,255,1)'); sgr.addColorStop(0.25, 'rgba(160,240,255,.85)'); sgr.addColorStop(1, 'rgba(60,180,255,0)'); sx.fillStyle = sgr; sx.fillRect(0, 0, 64, 64);
    var pts = new T.Points(pg, new T.PointsMaterial({ size: 0.024, map: new T.CanvasTexture(spr), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
    pts.frustumCulled = false; g.add(pts);
    var pNext = 0, energy = 0, lastT = 0;
    var bc = document.createElement('canvas'); bc.width = 8; bc.height = 128; var bx = bc.getContext('2d'), bgr = bx.createLinearGradient(0, 128, 0, 0);
    bgr.addColorStop(0, 'rgba(200,250,255,1)'); bgr.addColorStop(0.25, 'rgba(90,220,255,.75)'); bgr.addColorStop(1, 'rgba(40,160,255,0)'); bx.fillStyle = bgr; bx.fillRect(0, 0, 8, 128);
    var beamTex = new T.CanvasTexture(bc), BEAMS = [], bNext = 0;
    for (var bi = 0; bi < 24; bi++) {
      var bmsh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      bmsh.visible = false; g.add(bmsh); BEAMS.push({ m: bmsh, life: 0 });
    }
    function beam(q) {
      var B = BEAMS[bNext]; bNext = (bNext + 1) % BEAMS.length;
      B.life = 1; B.h = 0.35 + Math.random() * 0.35; B.w = q.white ? wk * 0.8 : wk * 0.5; B.x = q.mesh.position.x; B.z = q.white ? 0.12 : 0.09; B.y0 = q.y0 + 0.01; B.m.visible = true;
    }
    function burst(q) {
      beam(q);
      var x = q.mesh.position.x, z = q.white ? 0.13 : 0.1, n = q.white ? 26 : 22;
      for (var i = 0; i < n; i++) {
        var P = PS[pNext]; pNext = (pNext + 1) % NP;
        P.x = x + (Math.random() - 0.5) * wk * 0.8; P.y = q.y0 + 0.02; P.z = z + (Math.random() - 0.5) * 0.06;
        P.vx = (Math.random() - 0.5) * 0.04; P.vy = 0.25 + Math.random() * 0.55; P.vz = (Math.random() - 0.5) * 0.05 - 0.04;
        P.life = 1; P.max = 0.9 + Math.random() * 1.1; P.c = Math.random();
      }
    }
    /* the sound: a few partials, a hammer's knock, decay longer in the bass, a soft hall; released keys are damped */
    var AU = window.__mnPianoAudio || (window.__mnPianoAudio = { ac: null, out: null, v: {} });
    function audio() {
      if (AU.ac) { if (AU.ac.state === 'suspended') AU.ac.resume(); return AU.ac; }
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      var ac = AU.ac = new AC(), out = AU.out = ac.createGain(); out.gain.value = 0.7;
      var comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; out.connect(comp); comp.connect(ac.destination);
      var len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      var cv = ac.createConvolver(); cv.buffer = ir; var wet = ac.createGain(); wet.gain.value = 0.22; out.connect(cv); cv.connect(wet); wet.connect(comp);
      return ac;
    }
    function noteOn(m, vel) {
      var q = BY[m]; if (!q) return; vel = vel == null ? 0.8 : vel;
      var ac = audio();
      if (ac && AU.v[m]) noteOff(m, 0.04);   // the same note again: the old one stops, this one sounds
      q.down = 1; q.glow = 1; energy = Math.min(1.6, energy + 0.35); burst(q);
      if (!ac) return;
      var t = ac.currentTime, f = 440 * Math.pow(2, (m - 69) / 12), lo = (m - 21) / 87, dec = 3.4 - lo * 2.4;
      var vg = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(16000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(600, f * 2.2), t + dec * 0.6);
      vg.gain.setValueAtTime(0.0001, t); vg.gain.exponentialRampToValueAtTime(0.32 * vel, t + 0.006); vg.gain.exponentialRampToValueAtTime(0.11 * vel, t + 0.35); vg.gain.exponentialRampToValueAtTime(0.0006, t + dec);
      lp.connect(vg); vg.connect(AU.out);
      var osc = [[1, 1, 'sine'], [2, 0.42, 'sine'], [3, 0.2, 'sine'], [4, 0.11, 'sine'], [5.02, 0.05, 'sine'], [1.002, 0.35, 'triangle']].map(function (h) {
        var o = ac.createOscillator(), og = ac.createGain(); o.type = h[2]; o.frequency.value = f * h[0]; og.gain.value = h[1] * (h[0] > 3 ? (1 - lo * 0.6) : 1); o.connect(og); og.connect(lp); o.start(t); o.stop(t + dec + 0.1); return o; });
      var nb = ac.createBuffer(1, ac.sampleRate * 0.03, ac.sampleRate), nd = nb.getChannelData(0); for (var i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
      var ns = ac.createBufferSource(), ng = ac.createGain(), nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = Math.min(5000, f * 3); ng.gain.value = 0.06 * vel; ns.buffer = nb; ns.connect(nf); nf.connect(ng); ng.connect(AU.out); ns.start(t);
      AU.v[m] = { g: vg, o: osc, end: t + dec };
    }
    function noteOff(m, rel) {
      var q = BY[m]; if (q) q.down = 0;
      var v = AU.v[m]; if (!v || !AU.ac) return; delete AU.v[m];
      var t = AU.ac.currentTime; if (t >= v.end) return;
      try { v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(Math.max(0.0005, v.g.gain.value), t); v.g.gain.exponentialRampToValueAtTime(0.0004, t + (rel || 0.32)); v.o.forEach(function (o) { o.stop(t + (rel || 0.32) + 0.05); }); } catch (e) {}
    }
    function tick(TT, now) {
      var dt = lastT ? Math.min(0.05, now - lastT) : 0.016; lastT = now;
      energy *= Math.pow(0.35, dt);
      KEYS.forEach(function (q) {
        var ty = q.y0 - (q.down ? 0.0035 : 0); q.mesh.position.y += (ty - q.mesh.position.y) * Math.min(1, dt * 30);
        var mt = q.mesh.material;
        if (q.glow > 0.002) { q.glow *= q.down ? Math.pow(0.7, dt) : Math.pow(0.05, dt); mt.emissive.copy(cyan).multiplyScalar(q.glow * (q.white ? 0.9 : 2.4)); mt.color.copy(mt.userData.c0).lerp(cyanKey, Math.min(1, q.glow * 1.25)); }
        else if (q.glow) { q.glow = 0; mt.emissive.setRGB(0, 0, 0); mt.color.copy(mt.userData.c0); }
      });
      ribbon.material.opacity = Math.min(0.95, energy * 0.8 + 0.05 * (energy > 0.01 ? 1 : 0)); halo.material.opacity = Math.min(0.35, energy * 0.22); lamp.intensity = energy * 2.2;
      BEAMS.forEach(function (B) {
        if (B.life <= 0) { if (B.m.visible) B.m.visible = false; return; }
        B.life -= dt / 1.1; var a = Math.max(0, B.life), grow = 1 - a * a, h = B.h * (0.4 + 0.6 * grow);
        B.m.scale.set(B.w * (1 + (1 - a) * 0.6), h, 1); B.m.position.set(B.x, B.y0 + h / 2, B.z); B.m.material.opacity = a * 0.9;
        B.m.rotation.y = 0;
      });
      var any = false;
      for (var i = 0; i < NP; i++) {
        var P = PS[i], j = i * 3; if (P.life <= 0) { if (pPos[j + 1] !== -99) { pPos[j + 1] = -99; any = true; } continue; }
        any = true; P.life -= dt / P.max; P.vy *= Math.pow(0.7, dt); P.vx += Math.sin(now * 3 + i) * 0.02 * dt;
        P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
        pPos[j] = P.x; pPos[j + 1] = P.y; pPos[j + 2] = P.z;
        var a = Math.max(0, P.life); pCol[j] = (0.35 + P.c * 0.4) * a; pCol[j + 1] = (0.8 + P.c * 0.2) * a; pCol[j + 2] = a;
      }
      if (any) { pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true; }
    }
    box(T, g, M.gloss, 0, 0.7, 0.305, 1.4, 0.05, 0.012);                                                // the key slip
    box(T, g, M.felt, 0, 0.724, 0.045, 1.3, 0.01, 0.012);
    var fb = box(T, g, M.gloss, 0, 0.8, 0.03, 1.32, 0.13, 0.02); fb.rotation.x = -0.3;                  // the fallboard, open
    var desk = new T.Group(); desk.position.set(0, 0.97, -0.08); desk.rotation.x = -0.28; g.add(desk);
    box(T, desk, M.gloss, 0, 0.15, 0, 0.82, 0.3, 0.02); box(T, desk, M.gloss, 0, 0.0, 0.03, 0.82, 0.02, 0.06);
    box(T, desk, M.paper, -0.12, 0.15, 0.013, 0.21, 0.28, 0.003); box(T, desk, M.paper, 0.1, 0.15, 0.013, 0.21, 0.28, 0.003);
    for (var ln = 0; ln < 9; ln++) [-0.12, 0.1].forEach(function (px) { box(T, desk, M.dark, px, 0.27 - ln * 0.027, 0.016, 0.18, 0.0015, 0.001); });
    /* legs, castors, the lyre and pedals */
    [[-0.62, 0.12], [0.62, 0.12], [-0.42, -1.66]].forEach(function (q) {
      var lg = lathe(T, [[0, 0], [0.04, 0], [0.05, 0.06], [0.035, 0.12], [0.05, 0.3], [0.042, 0.48], [0.06, 0.55], [0.06, 0.62], [0, 0.62]], M.gloss, 20); lg.position.set(q[0], 0, q[1]); lg.castShadow = true; g.add(lg);
      var cs = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.025, 14), E.brass); cs.rotation.z = Math.PI / 2; cs.position.set(q[0], 0.02, q[1]); g.add(cs); });
    box(T, g, M.gloss, 0, 0.62, -0.32, 0.36, 0.04, 0.12);
    [-1, 1].forEach(function (s) { limb(T, g, M.gloss, [s * 0.12, 0.6, -0.32], [s * 0.06, 0.12, -0.32], 0.018, 0.018); });
    box(T, g, M.gloss, 0, 0.1, -0.3, 0.26, 0.06, 0.12);
    [-0.06, 0, 0.06].forEach(function (px) { var pd = box(T, g, E.brass, px, 0.1, -0.2, 0.026, 0.012, 0.11); pd.rotation.x = 0.15; });
    /* the bench */
    var bench = new T.Group(); bench.position.set(0, 0, 0.82); g.add(bench);
    box(T, bench, M.gloss, 0, 0.44, 0, 0.8, 0.07, 0.36); box(T, bench, E.leather, 0, 0.5, 0, 0.76, 0.05, 0.33);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var bl = lathe(T, [[0, 0], [0.025, 0], [0.032, 0.05], [0.022, 0.2], [0.03, 0.38], [0.03, 0.42], [0, 0.42]], M.gloss, 14); bl.position.set(q[0] * 0.34, 0, q[1] * 0.14); g.add(bl); bench.add(bl); });
    return { group: root0, hb: [1.56, 1.85, 2.9], place: 'floor', tick: tick,
      piano: { keys: KEYS, noteOn: noteOn, noteOff: noteOff, body: g, keyboard: { y: 0.72, z: 0.17 + 0.42, w: 1.3 } } };
  };

  /* 2 · the Thinker, a white marble replica about 76 cm high, on a veined marble pedestal */
  F['vic-thinker'] = function (T) {
    var M = dmats(T), g = new T.Group(), H = 1.0, i;
    box(T, g, M.marble, 0, 0.05, 0, 0.6, 0.1, 0.6); box(T, g, M.marble, 0, 0.13, 0, 0.54, 0.06, 0.54);
    box(T, g, M.marble, 0, 0.55, 0, 0.44, 0.78, 0.44);
    [-1, 1].forEach(function (s) { box(T, g, M.statue, s * 0.221, 0.55, 0, 0.004, 0.62, 0.32); box(T, g, M.statue, 0, 0.55, s * 0.221, 0.32, 0.62, 0.004); });
    box(T, g, M.marble, 0, 0.96, 0, 0.54, 0.05, 0.54); box(T, g, M.marble, 0, 0.99, 0, 0.58, 0.03, 0.58);
    var s = new T.Group(); s.position.y = H; s.scale.setScalar(1.8); g.add(s);                      // 1.8×: about 76 cm, readable across the room
    box(T, s, M.statue, 0, 0.015, 0.02, 0.2, 0.03, 0.26);                                             // its own base
    var rock = new T.Mesh(new T.DodecahedronGeometry(0.075, 1), M.statue); rock.scale.set(1.15, 1.0, 1.3); rock.position.set(0, 0.095, -0.02); rock.castShadow = true; s.add(rock);
    var J = { hipL: [-0.035, 0.16, 0], hipR: [0.035, 0.16, 0], kneeL: [-0.045, 0.17, 0.12], kneeR: [0.045, 0.165, 0.11], ftL: [-0.05, 0.04, 0.13], ftR: [0.05, 0.04, 0.1],
      shL: [-0.062, 0.29, 0.055], shR: [0.062, 0.29, 0.055], elR: [-0.025, 0.19, 0.115], hdR: [0.0, 0.305, 0.13], elL: [-0.085, 0.215, 0.085], hdL: [-0.058, 0.18, 0.155] };
    limb(T, s, M.statue, J.hipL, J.kneeL, 0.026, 0.02, true); limb(T, s, M.statue, J.hipR, J.kneeR, 0.026, 0.02, true);
    limb(T, s, M.statue, J.kneeL, J.ftL, 0.019, 0.013, true); limb(T, s, M.statue, J.kneeR, J.ftR, 0.019, 0.013, true);
    [J.ftL, J.ftR].forEach(function (f) { var ft = new T.Mesh(new T.BoxGeometry(0.026, 0.016, 0.06), M.statue); ft.position.set(f[0], f[1] - 0.006, f[2] + 0.02); s.add(ft); });
    var torso = ball(T, s, M.statue, [0, 0.235, 0.035], 0.07, [0.95, 1.2, 0.68]); torso.rotation.x = 0.45;
    ball(T, s, M.statue, [0, 0.17, 0.01], 0.055, [1.1, 0.7, 0.9]);
    limb(T, s, M.statue, J.shL, J.shR, 0.024, 0.024, true);
    limb(T, s, M.statue, J.shR, J.elR, 0.017, 0.014, true); limb(T, s, M.statue, J.elR, J.hdR, 0.014, 0.012, true);
    limb(T, s, M.statue, J.shL, J.elL, 0.017, 0.014, true); limb(T, s, M.statue, J.elL, J.hdL, 0.014, 0.012, true);
    ball(T, s, M.statue, [J.hdR[0], J.hdR[1] - 0.004, J.hdR[2] + 0.004], 0.016, [1, 1.2, 0.8]); ball(T, s, M.statue, J.hdL, 0.015, [1, 0.8, 1.2]);
    limb(T, s, M.statue, [0, 0.3, 0.07], [0, 0.322, 0.1], 0.016, 0.015);
    var head = ball(T, s, M.statue, [0, 0.345, 0.122], 0.031, [0.92, 1.08, 1.0]); head.rotation.x = 0.5;
    ball(T, s, M.statue, [0, 0.36, 0.11], 0.031, [0.95, 0.8, 0.95]);                                    // the hair's cap
    return { group: g, hb: [0.62, 1.8, 0.62], place: 'floor' };
  };

  /* 3 · a 15th-century Gothic armour: sallet and bevor, fluted breastplate, fauld and tassets, pauldrons with couters,
     gauntlets, cuisses, poleyns with fans, greaves, pointed sabatons — bright steel, on a walnut stand */
  F['vic-armour'] = function (T) {
    var M = dmats(T), E = emats(T), g = new T.Group(), i;
    box(T, g, E.woodD, 0, 0.03, 0, 0.6, 0.06, 0.46); box(T, g, E.brass, 0, 0.061, 0.231, 0.6, 0.006, 0.004);
    [-1, 1].forEach(function (s) {
      var x = s * 0.1;
      var sab = new T.Mesh(new T.ConeGeometry(0.045, 0.32, 12), M.steel); sab.rotation.x = Math.PI / 2; sab.scale.set(1, 1, 0.55); sab.position.set(x, 0.09, 0.1); g.add(sab);
      for (i = 0; i < 4; i++) { var lm = new T.Mesh(new T.CylinderGeometry(0.048 - i * 0.006, 0.05 - i * 0.006, 0.02, 14, 1, false, -Math.PI / 2, Math.PI), M.steelD); lm.rotation.x = Math.PI / 2 - 0.2; lm.position.set(x, 0.1, 0.0 + i * 0.05); g.add(lm); }
      limb(T, g, M.steel, [x, 0.14, 0], [x, 0.52, 0.0], 0.046, 0.058);                                  // greave
      ball(T, g, M.steel, [x, 0.56, 0.025], 0.068, [1, 1, 0.9]);                                         // poleyn
      var fan = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.008, 18, 1, false, 0, Math.PI), M.steel); fan.rotation.z = Math.PI / 2; fan.rotation.y = s > 0 ? 0 : Math.PI; fan.position.set(x + s * 0.06, 0.56, 0.0); g.add(fan);
      limb(T, g, M.steel, [x, 0.6, 0.0], [x * 1.05, 0.93, 0.0], 0.062, 0.078);                           // cuisse
      for (i = 0; i < 3; i++) { var ts = new T.Mesh(new T.CylinderGeometry(0.1, 0.11, 0.05, 16, 1, true, -0.9, 1.8), M.steel); ts.position.set(x * 0.9, 0.97 - i * 0.045, 0.02); ts.material = M.steel; ts.rotation.y = 0; g.add(ts); }   // tassets
      /* the arm */
      var sh = [s * 0.21, 1.42, 0], el = [s * 0.27, 1.13, 0.06], wr = [s * 0.235, 0.9, 0.14];
      ball(T, g, M.steel, [s * 0.2, 1.43, 0], 0.105, [1, 0.85, 1.05]);                                  // pauldron
      ball(T, g, M.steelD, [s * 0.215, 1.38, 0], 0.09, [1, 0.6, 1.0]);
      limb(T, g, M.steel, sh, el, 0.045, 0.04); ball(T, g, M.steel, el, 0.05);
      var cf = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.008, 18, 1, false, 0, Math.PI), M.steel); cf.rotation.z = Math.PI / 2; cf.position.set(el[0] + s * 0.04, el[1], el[2]); g.add(cf);
      limb(T, g, M.steel, el, wr, 0.04, 0.034);
      var cuff = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 0.07, 14, 1, true), M.steel); cuff.position.set(wr[0], wr[1] - 0.02, wr[2]); g.add(cuff);
      var gnt = box(T, g, M.steel, wr[0], wr[1] - 0.1, wr[2] + 0.01, 0.06, 0.11, 0.04); gnt.rotation.x = 0.15;
      for (i = 0; i < 4; i++) box(T, g, M.steelD, wr[0] + (i - 1.5) * 0.014, wr[1] - 0.17, wr[2] + 0.02, 0.012, 0.05, 0.03);
    });
    /* the body */
    for (i = 0; i < 3; i++) { var fa = new T.Mesh(new T.CylinderGeometry(0.175 + i * 0.01, 0.185 + i * 0.01, 0.045, 24, 1, true), M.steel); fa.material.side = T.DoubleSide; fa.position.set(0, 1.08 - i * 0.04, 0.0); fa.scale.z = 0.75; g.add(fa); }
    var br = ball(T, g, M.steel, [0, 1.27, 0.0], 0.2, [0.95, 1.12, 0.72]);                              // breast and back
    var plack = ball(T, g, M.steel, [0, 1.17, 0.045], 0.15, [1.0, 0.75, 0.72]);
    for (i = -3; i <= 3; i++) { var fl = new T.Mesh(new T.TorusGeometry(0.2, 0.004, 4, 24, 1.4), M.steelD); fl.rotation.set(0, Math.PI / 2, Math.PI / 2 - 0.7); fl.scale.set(1.12, 1, 0.72); fl.position.set(i * 0.035, 1.27, 0.0); g.add(fl); }
    box(T, g, M.steelD, 0, 1.3, 0.143, 0.012, 0.3, 0.012);                                            // the medial ridge
    var gor = new T.Mesh(new T.TorusGeometry(0.075, 0.03, 10, 24), M.steel); gor.rotation.x = Math.PI / 2; gor.position.y = 1.49; g.add(gor);
    /* the sallet with its long tail, the bevor, the sight */
    var hel = new T.Mesh(new T.SphereGeometry(0.12, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M.steel); hel.scale.set(0.95, 1.05, 1.15); hel.position.set(0, 1.6, -0.01); g.add(hel);
    var tail = new T.Mesh(new T.CylinderGeometry(0.11, 0.15, 0.09, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), M.steel); tail.material.side = T.DoubleSide; tail.position.set(0, 1.56, -0.02); g.add(tail);
    box(T, g, M.steelD, 0, 1.74, -0.02, 0.012, 0.03, 0.24);                                           // the comb
    var bev = new T.Mesh(new T.SphereGeometry(0.1, 20, 12, -Math.PI * 0.45, Math.PI * 0.9, Math.PI * 0.45, Math.PI * 0.4), M.steel); bev.position.set(0, 1.56, 0.03); bev.scale.set(1, 1, 1.1); g.add(bev);
    box(T, g, M.dark, 0, 1.62, 0.13, 0.15, 0.014, 0.02);                                              // the sight
    return { group: g, hb: [0.66, 1.8, 0.5], place: 'floor' };
  };

  // A complete bookcase swings on its concealed hinge; the armor is its hidden latch.
  F['vic-secret-shelf'] = function (T) {
    var g = new T.Group(), M = mats(T), state = root.MinestStudySecret = root.MinestStudySecret || { open: false, progress: 0 };
    var wood = new T.MeshStandardMaterial({ color: new T.Color(0x3c2118).convertSRGBToLinear(), roughness: 0.43, metalness: 0.04 });
    var trim = new T.MeshStandardMaterial({ color: new T.Color(0x643b27).convertSRGBToLinear(), roughness: 0.38, metalness: 0.05 });
    // A central spindle lets the entire leaf reverse in its own bay instead of swinging into the next bay.
    var pivot = new T.Group(); g.add(pivot);
    var leaf = new T.Group(); pivot.add(leaf);
    box(T, leaf, wood, 0, 1.36, -0.11, 1.44, 2.72, 0.12);
    [-0.72, 0.72].forEach(function (x) { box(T, leaf, trim, x, 1.36, 0.02, 0.1, 2.72, 0.38); });
    [0.12, 0.76, 1.40, 2.04, 2.68].forEach(function (y) { box(T, leaf, trim, 0, y, 0.02, 1.54, 0.08, 0.4); });
    box(T, leaf, trim, 0, 2.79, 0.03, 1.64, 0.14, 0.44);
    [0.08, 2.73].forEach(function (y) { box(T, leaf, M.gold, 0, y, 0.235, 1.44, 0.012, 0.012); });
    var cols = [0x53201a, 0x202d3a, 0x334330, 0x6b4a2c];
    [0.80, 1.44, 2.08].forEach(function (y, row) { for (var i = 0; i < 12; i++) {
      var h = 0.40 + (i % 3) * 0.035, mat = new T.MeshStandardMaterial({ color: new T.Color(cols[(i + row) % cols.length]).convertSRGBToLinear(), roughness: 0.8 });
      box(T, leaf, mat, -0.60 + i * 0.108, y + h / 2, 0.10, 0.09, h, 0.23);
      box(T, leaf, M.gold, -0.60 + i * 0.108, y + 0.08, 0.219, 0.065, 0.008, 0.008);
    } });
    var front = leaf.children.slice();   // the stand-in face, until the room's own bay is copied onto it (see skin)
    // The reverse carries the actual existing Times Square portal, including its live billboard and ticker.
    var oldPortal = root.SpatialEntries && root.SpatialEntries.portal ? root.SpatialEntries.portal() : null;
    if (oldPortal) { oldPortal.group.scale.setScalar(0.84); oldPortal.group.rotation.y = Math.PI; oldPortal.group.position.set(0,0.22,-0.25); leaf.add(oldPortal.group); }
    // The jambs line the opening from the bookcase front (z 0.23, the leaf's face) back into the wall; nothing stands
    // proud of the bookcases. Behind them a dark stone passage: the leaf sinks into it and turns there (2026-11-19).
    var frameFrom = g.children.length;
    [-1,1].forEach(function (side) {
      box(T, g, wood, side*0.89, 1.50, -0.28, 0.12, 3.0, 1.02);
      box(T, g, trim, side*0.94, 1.50, 0.18, 0.12, 3.06, 0.10);
    });
    box(T, g, wood, 0, 2.97, -0.28, 1.90, 0.10, 1.02);
    box(T, g, wood, 0, 0.04, -0.28, 1.90, 0.08, 1.02);
    box(T, g, trim, 0, 3.01, 0.18, 2.02, 0.12, 0.10);
    box(T, g, trim, 0, 0.05, 0.18, 2.02, 0.10, 0.10);
    var frame = g.children.slice(frameFrom);
    var stone = new T.MeshStandardMaterial({ color: new T.Color(0x2a2420).convertSRGBToLinear(), roughness: 0.95, side: T.BackSide });
    var passage = new T.Mesh(new T.BoxGeometry(2.5, 2.96, 2.3), stone); passage.position.set(0, 1.50, -1.93); passage.receiveShadow = true; g.add(passage);   // open towards the room (its back faces are culled from here)
    [0.03,2.78].forEach(function (y) { var spindle = new T.Mesh(new T.CylinderGeometry(0.045,0.045,0.08,16),M.gold); spindle.position.set(0,y,0); pivot.add(spindle); });
    var latch = box(T,g,M.gold,0.78,1.28,0.05,0.16,0.04,0.045); frame.push(latch);
    /* disguise (2026-11-19, the user: "it must not look like a door"): once the room has copied a bookcase bay (env-glb
       liftBay), the leaf wears it — the same books, shelves and carving as the bays round it — and the frame, trims and
       latch that gave it away go. Shut, it is one more bay of the bookcase. */
    var skinned = 0, backPanel = null;
    function skin() {
      var tw = state.twin; if (!tw || skinned === state.twinId || !g.parent) return;
      var pp = pivot.position.clone(), pr = pivot.rotation.y, lp = leaf.position.clone(), lr = leaf.rotation.z;
      pivot.position.set(0, 0, 0); pivot.rotation.y = 0; leaf.position.set(0, 0, 0); leaf.rotation.z = 0;
      g.updateWorldMatrix(true, true);
      var inv = leaf.matrixWorld.clone().invert(), bb = new T.Box3();
      leaf.children.filter(function (c) { return c.userData.twin; }).forEach(function (c) { leaf.remove(c); c.geometry.dispose(); });
      tw.children.forEach(function (m) { var c = new T.Mesh(m.geometry.clone().applyMatrix4(inv), m.material); c.userData.twin = true; c.castShadow = m.castShadow; c.receiveShadow = true; c.geometry.computeBoundingBox(); bb.union(c.geometry.boundingBox); leaf.add(c); });
      pivot.position.copy(pp); pivot.rotation.y = pr; leaf.position.copy(lp); leaf.rotation.z = lr;
      if (bb.isEmpty()) return;
      front.forEach(function (c) { c.visible = false; }); frame.forEach(function (c) { c.visible = false; });
      if (!backPanel) { backPanel = new T.Mesh(new T.BoxGeometry(1, 1, 0.03), wood); leaf.add(backPanel); }
      backPanel.scale.set(bb.max.x - bb.min.x, bb.max.y - bb.min.y, 1); backPanel.position.set((bb.max.x + bb.min.x) / 2, (bb.max.y + bb.min.y) / 2, bb.min.z - 0.02);
      if (oldPortal) oldPortal.group.position.z = Math.min(-0.25, bb.min.z - 0.05);
      skinned = state.twinId;
    }
    var phase = state.open ? 1 : 0, last = null, prev = phase;
    function smooth(x) { x = Math.max(0,Math.min(1,x)); return x*x*x*(x*(x*6-15)+10); }
    function clamp01(x) { return Math.max(0, Math.min(1, x)); }
    function bump(x, a, b) { return Math.sin(Math.PI * clamp01((x - a) / (b - a))); }   // 0 → 1 → 0 between a and b
    /* the mechanism, made visible (2026-11-19): a hairline of warm light round the leaf when the latch gives, light from
       the passage behind spilling out in shafts while it turns, a little dust in the light, the leaf overshooting and
       settling, the portal on its back coming up with a pulse — and its sounds (synthesised: latch, stone, clunk) */
    function glow(c) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); }
    var seamM = glow(0xffc66b), seam = new T.Group(); g.add(seam);
    [[-0.80, 1.50, 0.025, 2.84], [0.80, 1.50, 0.025, 2.84], [0, 2.90, 1.62, 0.025], [0, 0.10, 1.62, 0.025]].forEach(function (q) { var m = new T.Mesh(new T.PlaneGeometry(q[2], q[3]), seamM); m.position.set(q[0], q[1], 0.17); seam.add(m); });
    var backL = new T.PointLight(0xffb45a, 0, 4.5, 2); backL.position.set(0, 1.9, -2.6); g.add(backL);   // a lamp down the passage
    var beamTex = (function () { var c = document.createElement('canvas'); c.width = 64; c.height = 256; var x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,200,120,0)'); gr.addColorStop(0.5, 'rgba(255,214,150,1)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
      var fade = x.createLinearGradient(0, 0, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.15, 'rgba(0,0,0,0)'); fade.addColorStop(0.85, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = fade; x.fillRect(0, 0, 64, 256); return new T.CanvasTexture(c); })();
    var rayM = new T.MeshBasicMaterial({ map: beamTex, color: 0xffd9a0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }), rays = new T.Group();
    rays.position.set(0, 1.45, 0.25); g.add(rays);
    [[-0.55, -0.5], [0, 0], [0.55, 0.5]].forEach(function (q) { var m = new T.Mesh(new T.PlaneGeometry(0.55, 2.7), rayM); m.position.set(q[0], 0, 0.45); m.rotation.y = q[1]; m.rotation.x = -0.12; rays.add(m); });
    var N = 90, dp = new Float32Array(N * 3), dv = [], dustG = new T.BufferGeometry();
    function seed(i, fresh) { dp[i * 3] = (Math.random() * 2 - 1) * 0.8; dp[i * 3 + 1] = 0.2 + Math.random() * 2.6; dp[i * 3 + 2] = fresh ? Math.random() * 1.1 : 0.05; dv[i] = [(Math.random() - 0.5) * 0.06, 0.02 + Math.random() * 0.05, 0.08 + Math.random() * 0.18]; }
    for (var di = 0; di < N; di++) seed(di, true);
    dustG.setAttribute('position', new T.BufferAttribute(dp, 3));
    var dustM = new T.PointsMaterial({ color: 0xffe3b0, size: 0.022, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }), dust = new T.Points(dustG, dustM); dust.frustumCulled = false; g.add(dust);
    /* its sounds, made in the browser (nothing recorded); quiet, and only once the page may play sound */
    var AC = null;
    function ac() { if (state.sound === false) return null; try { AC = AC || new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
    function noise(a, len) { var b = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = b.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { l = (l + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = l * 3.2; } var s = a.createBufferSource(); s.buffer = b; return s; }
    function env(a, peak, at, hold, rel) { var g2 = a.createGain(), t0 = a.currentTime; g2.gain.setValueAtTime(0.0001, t0); g2.gain.exponentialRampToValueAtTime(peak, t0 + at); g2.gain.setValueAtTime(peak, t0 + at + hold); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + at + hold + rel); g2.connect(a.destination); return g2; }
    function click() { var a = ac(); if (!a) return; var o = a.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(1900, a.currentTime); o.frequency.exponentialRampToValueAtTime(700, a.currentTime + 0.05); o.connect(env(a, 0.05, 0.002, 0.01, 0.06)); o.start(); o.stop(a.currentTime + 0.1);
      var n = noise(a, 0.08), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; n.connect(f); f.connect(env(a, 0.12, 0.002, 0.01, 0.05)); n.start(); }
    function grind(len) { var a = ac(); if (!a) return; var n = noise(a, len + 0.3), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; var lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 11; lg.gain.value = 90; lfo.connect(lg); lg.connect(f.frequency);
      n.connect(f); f.connect(env(a, 0.22, 0.25, len - 0.6, 0.45)); n.start(); lfo.start(); lfo.stop(a.currentTime + len + 0.3); }
    function clunk() { var a = ac(); if (!a) return; var o = a.createOscillator(); o.frequency.setValueAtTime(95, a.currentTime); o.frequency.exponentialRampToValueAtTime(42, a.currentTime + 0.35); o.connect(env(a, 0.3, 0.004, 0.02, 0.45)); o.start(); o.stop(a.currentTime + 0.55);
      var n = noise(a, 0.2), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; n.connect(f); f.connect(env(a, 0.18, 0.003, 0.02, 0.15)); n.start(); }
    function thud() { var a = ac(); if (!a) return; var o = a.createOscillator(); o.frequency.setValueAtTime(70, a.currentTime); o.frequency.exponentialRampToValueAtTime(38, a.currentTime + 0.25); o.connect(env(a, 0.16, 0.01, 0.02, 0.3)); o.start(); o.stop(a.currentTime + 0.4); }
    function buzz(k) { try { if (root.MinestNative && root.MinestNative.haptic) root.MinestNative.haptic(k); } catch (e) {} }
    g.scale.x = 0.86;   // v20: one bay wide (1.73 m between the uprights of the west bookcases)
    return { group: g, hb: [1.6,3.0,0.8], place: 'wall',
      tick: function (t, realTime) {
        var now = typeof realTime === 'number' ? realTime : t;
        if (skinned !== state.twinId) try { skin(); } catch (e) { skinned = state.twinId; }
        var dt = last === null ? 0 : Math.max(0,now-last); last=now;
        var target = state.open ? 1 : 0;
        prev = phase;
        phase = state.reduced ? target : Math.max(0,Math.min(1,phase + Math.sign(target-phase)*dt/4.2));
        var up = phase > prev, down = phase < prev;
        /* the beats: latch (0.02) · sinks into the wall (0.06–0.22) · turns inside it (0.22–0.80, a few degrees past, settling
           by 0.90) · comes forward flush (0.86–0.98). It never stands out of the bookcases. */
        if ((up && prev < 0.02 && phase >= 0.02) || (down && prev > 0.98 && phase <= 0.98)) { click(); buzz('light'); }
        if ((up && prev < 0.06 && phase >= 0.06) || (down && prev > 0.97 && phase <= 0.97)) grind(3.4);
        if ((up && prev < 0.22 && phase >= 0.22) || (down && prev > 0.86 && phase <= 0.86)) { thud(); buzz('medium'); }
        if ((up && prev < 0.97 && phase >= 0.97) || (down && prev > 0.06 && phase <= 0.06)) { clunk(); buzz('heavy'); }
        var turn = smooth((phase-0.24)/0.56), rotation = turn + 0.045*bump(phase, 0.78, 0.93);   // a few degrees past half a turn, and back
        var sink = smooth((phase-0.06)/0.16)*(1-smooth((phase-0.84)/0.13));                       // 0 → 1 → 0: into the wall and out again
        var jolt = -0.02*bump(phase, 0.01, 0.06);                                                     // the latch gives
        pivot.position.z = -1.1*sink + jolt; pivot.position.y = 0.012*smooth(phase/0.12)*(1-smooth((phase-0.92)/0.08));
        pivot.rotation.y = Math.PI*rotation;
        var moving = phase > 0 && phase < 1, shake = moving ? (0.003*bump(phase, 0.06, 0.82) + 0.005*bump(phase, 0.93, 0.99)) * Math.sin(now*57) : 0;
        leaf.position.x = shake; leaf.rotation.z = shake * 0.4;
        latch.position.x = 0.78+0.10*smooth(phase/0.08)*(1-smooth((phase-0.94)/0.06));
        /* light: the seam, the passage behind, the shafts, the dust, a pulse when it is home */
        seamM.opacity = 0.9*smooth(phase/0.05)*(1-smooth((phase-0.16)/0.08)) + 0.5*bump(phase, 0.93, 1.0);
        var spill = Math.sin(Math.PI*clamp01(turn));
        backL.intensity = 2.0*spill + 1.4*sink + 1.2*bump(phase, 0.02, 0.2) + 1.6*bump(phase, 0.93, 1.0);
        rayM.opacity = 0.42*spill; rays.visible = rayM.opacity > 0.005;
        var dl = bump(phase, 0.08, 0.95); dustM.opacity = 0.75*dl; dust.visible = dl > 0.01;
        if (dust.visible) { for (var i = 0; i < N; i++) { dp[i*3] += dv[i][0]*dt; dp[i*3+1] += dv[i][1]*dt*(0.5+0.5*Math.sin(now+i)); dp[i*3+2] += dv[i][2]*dt; if (dp[i*3+2] > 1.3 || dp[i*3+1] > 3) seed(i, false); } dustG.attributes.position.needsUpdate = true; }
        state.progress=phase; state.angle=pivot.rotation.y; state.moving=moving;
        if (oldPortal) { oldPortal.group.visible = rotation>0.52; oldPortal.set(smooth((rotation-0.52)/0.48)); oldPortal.idle(t); }
      },
      press: function () { if (state.open && phase>=0.999) { root.dispatchEvent(new CustomEvent('spatial:secret-enter')); return ''; } return state.moving ? '机关正在转动，请稍候。' : '书架严丝合缝。'; }
    };
  };

  /* the study board's levers (2026-11-19, after the user): one brass lever for each sliding panel — the EC–6 board,
     blackboard 1, blackboard 2 — on the upright beside the board. Up = that panel is up; a tap throws the lever (a clack)
     and sends the panel along its rails (MinestStudyBoard.slide, with its own sound). */
  [['布告栏', 0], ['黑板 1', 1], ['黑板 2', 2]].forEach(function (q) {
    F['vic-board-lever-' + q[1]] = function (T) {
      var M = mats(T), g = new T.Group(), i = q[1];
      var brass = new T.MeshStandardMaterial({ color: new T.Color(0xc9a24a).convertSRGBToLinear(), roughness: 0.28, metalness: 0.9 });
      var dark = new T.MeshStandardMaterial({ color: new T.Color(0x2a1a10).convertSRGBToLinear(), roughness: 0.6 });
      box(T, g, brass, 0, 0.11, 0.004, 0.11, 0.2, 0.008);                      // the escutcheon
      box(T, g, dark, 0, 0.11, 0.009, 0.026, 0.14, 0.004);                      // its slot
      var lab = document.createElement('canvas'); lab.width = 256; lab.height = 64; var x = lab.getContext('2d');
      x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#2a1a10'; x.font = '600 34px "PingFang SC","Songti SC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[0], 128, 34);
      var lt = new T.CanvasTexture(lab); lt.encoding = T.sRGBEncoding;
      var plate = new T.Mesh(new T.PlaneGeometry(0.11, 0.028), new T.MeshStandardMaterial({ map: lt, roughness: 0.35, metalness: 0.6 })); plate.position.set(0, -0.012, 0.009); g.add(plate);
      var arm = new T.Group(); arm.position.set(0, 0.11, 0.012); g.add(arm);
      var stem = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.075, 10), brass); stem.position.y = 0.0375; arm.add(stem);
      var knob = new T.Mesh(new T.SphereGeometry(0.016, 14, 10), new T.MeshStandardMaterial({ color: new T.Color(0x1d1410).convertSRGBToLinear(), roughness: 0.3 })); knob.position.y = 0.08; arm.add(knob);
      var hub = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.012, 14), brass); hub.rotation.x = Math.PI / 2; arm.add(hub);
      var ac = null, cur = null;
      function clack() { try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); var t0 = ac.currentTime, o = ac.createOscillator(), gg = ac.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(1400, t0); o.frequency.exponentialRampToValueAtTime(380, t0 + 0.05); gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(0.08, t0 + 0.004); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        o.connect(gg); gg.connect(ac.destination); o.start(); o.stop(t0 + 0.12); } catch (e) {} }
      function up() { var b = root.MinestStudyBoard; return !!(b && b.up && b.up[i]); }
      g.scale.setScalar(1.35);   // big enough to find and tap
      return { group: g, hb: [0.18, 0.32, 0.1], place: 'wall',
        tick: function () { var want = up() ? 0.55 : -0.55 + Math.PI; if (cur === null) cur = want; cur += (want - cur) * 0.25; arm.rotation.z = cur; },
        press: function () { var b = root.MinestStudyBoard; if (!b || !b.slide) return '布告栏还没准备好。'; clack(); var u = b.slide(i); return q[0] + (u ? ' 推上去了' : ' 拉下来了'); } };
    };
  });

  /* 4 · a library floor globe: an old map on the ball, a brass meridian at 23.5°, a carved mahogany horizon ring on four
     turned legs joined by a cross stretcher with a compass */
  F['vic-globe'] = function (T) {
    var E = emats(T), g = new T.Group(), Y = 0.74, i;
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d');
    x.fillStyle = '#c9c8a0'; x.fillRect(0, 0, 1024, 512);
    function P(lon, lat) { return [(lon + 180) / 360 * 1024, (90 - lat) / 180 * 512]; }
    var land = [[[-168, 66], [-140, 70], [-95, 72], [-75, 62], [-60, 50], [-80, 25], [-97, 18], [-105, 22], [-117, 32], [-125, 48], [-140, 60]],
      [[-80, 10], [-60, 8], [-35, -7], [-40, -22], [-58, -38], [-70, -55], [-75, -40], [-70, -15], [-81, -5]],
      [[-17, 15], [-5, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [32, -29], [20, -35], [12, -18], [9, 4], [-8, 5]],
      [[-10, 36], [-9, 44], [0, 50], [5, 58], [20, 70], [60, 70], [100, 77], [140, 72], [170, 66], [160, 58], [140, 50], [130, 35], [120, 22], [105, 10], [100, 2], [95, 15], [80, 8], [72, 20], [57, 25], [50, 30], [35, 36], [28, 41], [15, 38]],
      [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [135, -34], [115, -34]], [[-55, 60], [-20, 70], [-30, 83], [-60, 80]]];
    land.forEach(function (poly) { x.beginPath(); poly.forEach(function (q, k) { var p = P(q[0], q[1]); if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath();
      x.fillStyle = '#d8bf86'; x.fill(); x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.stroke(); });
    x.fillStyle = '#e2d6b0'; x.fillRect(0, 470, 1024, 42);
    x.strokeStyle = 'rgba(110,80,40,.35)'; x.lineWidth = 1; for (i = 1; i < 12; i++) { x.beginPath(); x.moveTo(i * 1024 / 12, 0); x.lineTo(i * 1024 / 12, 512); x.stroke(); } for (i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 512 / 6); x.lineTo(1024, i * 512 / 6); x.stroke(); }
    x.fillStyle = 'rgba(90,60,30,.85)'; x.font = 'italic 22px Georgia, serif'; x.fillText('TERRESTRIAL GLOBE', 380, 300); x.font = 'italic 14px Georgia, serif'; x.fillText('Atlantic Ocean', 300, 230); x.fillText('Pacific Ocean', 60, 270); x.fillText('Indian Ocean', 700, 330);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    var tilt = new T.Group(); tilt.position.y = Y; tilt.rotation.z = 0.41; g.add(tilt);
    var sph = new T.Mesh(new T.SphereGeometry(0.27, 40, 28), new T.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0 })); sph.rotation.y = 1.6; sph.castShadow = true; tilt.add(sph);
    var mer = new T.Mesh(new T.TorusGeometry(0.285, 0.01, 8, 64), E.brass); mer.rotation.y = Math.PI / 2; tilt.add(mer);
    [-1, 1].forEach(function (s) { var pin = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.04, 8), E.brass); pin.position.y = s * 0.29; tilt.add(pin); });
    var ring = lathe(T, [[0.3, 0], [0.42, 0], [0.43, 0.015], [0.42, 0.035], [0.3, 0.035]], E.wood, 48); ring.position.y = Y - 0.02; g.add(ring);
    var paper = new T.Mesh(new T.RingGeometry(0.31, 0.41, 48), new T.MeshStandardMaterial({ color: new T.Color(0xe8dcb8).convertSRGBToLinear(), roughness: 0.7 })); paper.rotation.x = -Math.PI / 2; paper.position.y = Y + 0.016; g.add(paper);
    for (i = 0; i < 72; i++) { var tk = new T.Mesh(new T.BoxGeometry(0.002, 0.001, i % 6 ? 0.02 : 0.05), E.groove); var a = i / 72 * Math.PI * 2; tk.position.set(Math.cos(a) * 0.395, Y + 0.017, Math.sin(a) * 0.395); tk.rotation.y = -a + Math.PI / 2; g.add(tk); }
    for (i = 0; i < 4; i++) {
      var a2 = Math.PI / 4 + i * Math.PI / 2, lx = Math.cos(a2) * 0.37, lz = Math.sin(a2) * 0.37;
      var lg = lathe(T, [[0, 0], [0.04, 0], [0.045, 0.05], [0.025, 0.12], [0.04, 0.28], [0.022, 0.46], [0.035, 0.6], [0.035, 0.72], [0, 0.72]], E.wood, 16); lg.position.set(lx, 0, lz); lg.castShadow = true; g.add(lg);
      var str = new T.Mesh(new T.BoxGeometry(0.37, 0.04, 0.04), E.woodD); str.position.set(lx / 2, 0.16, lz / 2); str.rotation.y = -a2; g.add(str);
    }
    var hub = lathe(T, [[0, 0.13], [0.09, 0.13], [0.1, 0.16], [0.09, 0.19], [0, 0.19]], E.wood, 24); g.add(hub);
    var cm = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.01, 24), E.brass); cm.position.y = 0.195; g.add(cm);
    var col = lathe(T, [[0, 0.19], [0.05, 0.19], [0.03, 0.3], [0.045, 0.42], [0.025, 0.5], [0, 0.5]], E.woodD, 18); g.add(col);
    return { group: g, hb: [0.9, 1.04, 0.9], place: 'floor', tick: function (T0) { sph.rotation.y = 1.6 + T0 * 0.03; } };
  };

  /* 5 · a longcase clock, after an English 19th-century tall case: ogee bracket feet, a panelled plinth with gilt scrolls,
     a trunk with quarter columns and a glazed arched door under Gothic fretwork (lit softly inside, so the brass shows),
     a lyre pendulum and three polished weights on chains, a hood with turned columns, an engraved brass dial with a silver
     chapter ring, a seconds dial and the real moon in the arch, a broken-arch crest with three flame finials.
     It keeps real time: the hands follow the device clock (the seconds hand steps once a second), and the seconds
     pendulum swings in step with it — one beat a second, a full swing every two. */
  F['vic-clock'] = function (T) {
    var E = emats(T), M = dmats(T), g = new T.Group(), i, W = 0.56, D = 0.3;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var brassP = new T.MeshStandardMaterial({ color: L(0xe8bf62), roughness: 0.14, metalness: 1.0, envMapIntensity: 1.5 });
    var blued = new T.MeshStandardMaterial({ color: L(0x1b2440), roughness: 0.25, metalness: 0.8 });
    /* the base */
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      var ft = lathe(T, [[0, 0], [0.05, 0], [0.058, 0.02], [0.045, 0.05], [0.06, 0.08], [0, 0.08]], E.woodD, 16); ft.position.set(sx * (W / 2 - 0.03), 0, sz * (D / 2 - 0.02)); g.add(ft); }); });
    box(T, g, E.woodD, 0, 0.1, 0, W + 0.06, 0.04, D + 0.06);
    box(T, g, E.wood, 0, 0.4, 0, W, 0.56, D);
    rpanel(T, g, E, 'z', D / 2, 1, 0, 0.4, W - 0.12, 0.42);
    [-1, 1].forEach(function (s) { var sc = new T.Mesh(new T.TorusGeometry(0.05, 0.007, 6, 16, Math.PI * 1.4), brassP); sc.position.set(s * 0.09, 0.4, D / 2 + 0.03); sc.rotation.z = s > 0 ? 0.6 : Math.PI - 0.6 - Math.PI * 0.4; g.add(sc); });
    ball(T, g, brassP, [0, 0.4, D / 2 + 0.03], 0.018, [1, 1, 0.5]);
    box(T, g, E.woodD, 0, 0.7, 0, W + 0.05, 0.035, D + 0.05); box(T, g, E.woodL, 0, 0.725, 0, W + 0.02, 0.02, D + 0.02);
    /* the trunk: carcase, quarter columns, the arched glazed door with its fretwork, the lit back */
    var TY0 = 0.74, TY1 = 1.66, TH = TY1 - TY0, TC = (TY0 + TY1) / 2, TW = W - 0.08, FZ = (D - 0.04) / 2;
    box(T, g, E.wood, -TW / 2 + 0.03, TC, 0, 0.06, TH, D - 0.04); box(T, g, E.wood, TW / 2 - 0.03, TC, 0, 0.06, TH, D - 0.04);
    box(T, g, E.wood, 0, TC, -FZ + 0.01, TW, TH, 0.02);
    [-1, 1].forEach(function (s) {
      var col = lathe(T, [[0, 0], [0.022, 0], [0.022, 0.03], [0.016, 0.05], [0.016, TH - 0.05], [0.022, TH - 0.03], [0.022, TH], [0, TH]], E.woodL, 16); col.position.set(s * (TW / 2 + 0.005), TY0, FZ + 0.005); g.add(col);
      ball(T, g, brassP, [s * (TW / 2 + 0.005), TY1 - 0.015, FZ + 0.005], 0.02, [1, 0.6, 1]); ball(T, g, brassP, [s * (TW / 2 + 0.005), TY0 + 0.015, FZ + 0.005], 0.02, [1, 0.6, 1]);
    });
    var OW = TW - 0.14, OH = TH - 0.16, OR = OW / 2;
    function archShape(sh, w, h, r) { sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - r); sh.absarc(0, h - r, r, 0, Math.PI, false); sh.lineTo(-w / 2, 0); return sh; }
    var dr = new T.Shape(); dr.moveTo(-TW / 2 + 0.02, 0); dr.lineTo(TW / 2 - 0.02, 0); dr.lineTo(TW / 2 - 0.02, TH); dr.lineTo(-TW / 2 + 0.02, TH); dr.lineTo(-TW / 2 + 0.02, 0);
    dr.holes.push(archShape(new T.Path(), OW, OH, OR));
    var door = new T.Mesh(new T.ExtrudeGeometry(dr, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 }), E.wood); door.position.set(0, TY0 + 0.0, FZ - 0.01); door.geometry.translate(0, 0, 0); g.add(door);
    door.position.y = TY0; door.geometry.translate(0, 0, 0);
    var bead = new T.Shape(); archShape(bead, OW + 0.02, OH + 0.01, OR + 0.01); bead.holes.push(archShape(new T.Path(), OW, OH, OR));
    var bm = new T.Mesh(new T.ExtrudeGeometry(bead, { depth: 0.008, bevelEnabled: false, curveSegments: 20 }), brassP); bm.position.set(0, TY0 + 0.08 - 0.005, FZ + 0.02); g.add(bm);
    var glass = new T.Mesh(new T.ShapeGeometry(archShape(new T.Shape(), OW, OH, OR), 20), M.glass); glass.position.set(0, TY0 + 0.08, FZ + 0.004); g.add(glass);
    /* Gothic fretwork over the top of the glass: a pointed arch, two lancets, a quatrefoil */
    var fy = TY0 + 0.08 + OH - OR;
    [-1, 1].forEach(function (s) { var a = new T.Mesh(new T.TorusGeometry(OR * 0.92, 0.006, 6, 20, Math.PI / 2), E.woodL); a.position.set(-s * OR * 0.3, fy - 0.02, FZ + 0.008); a.rotation.z = s > 0 ? 0 : Math.PI / 2; g.add(a); });
    [-1, 1].forEach(function (s) { var a = new T.Mesh(new T.TorusGeometry(OR * 0.45, 0.005, 6, 16, Math.PI), E.woodL); a.position.set(s * OR * 0.48, fy - 0.12, FZ + 0.008); g.add(a);
      box(T, g, E.woodL, s * OR * 0.48 + OR * 0.45, fy - 0.2, FZ + 0.008, 0.01, 0.16, 0.008); box(T, g, E.woodL, s * OR * 0.48 - OR * 0.45, fy - 0.2, FZ + 0.008, 0.01, 0.16, 0.008); });
    for (i = 0; i < 4; i++) { var q = new T.Mesh(new T.TorusGeometry(0.022, 0.004, 6, 16), E.woodL); var qa = i * Math.PI / 2; q.position.set(Math.cos(qa) * 0.024, fy + 0.05 + Math.sin(qa) * 0.024, FZ + 0.008); g.add(q); }
    box(T, g, E.woodL, 0, fy - 0.2, FZ + 0.008, 0.01, 0.2, 0.008);
    var keyh = box(T, g, brassP, TW / 2 - 0.05, TC, FZ + 0.03, 0.02, 0.035, 0.004);
    var backC = document.createElement('canvas'); backC.width = 64; backC.height = 256; var bx = backC.getContext('2d'), bgr = bx.createLinearGradient(0, 0, 0, 256);
    bgr.addColorStop(0, '#6a3a20'); bgr.addColorStop(0.45, '#8a5230'); bgr.addColorStop(1, '#3a1e10'); bx.fillStyle = bgr; bx.fillRect(0, 0, 64, 256);
    var bt = new T.CanvasTexture(backC); bt.encoding = T.sRGBEncoding;
    var back = new T.Mesh(new T.PlaneGeometry(TW - 0.12, TH - 0.04), new T.MeshStandardMaterial({ map: bt, roughness: 0.55 })); back.position.set(0, TC, -FZ + 0.025); g.add(back);
    var inL = new T.PointLight(0xffd9a0, 0.45, 1.1, 2); inL.position.set(0, TY1 - 0.12, 0.02); g.add(inL);
    /* the weights and their chains, the pendulum */
    [-0.085, 0, 0.085].forEach(function (wx, k) {
      var wy = TY1 - 0.32 - k * 0.07;
      limb(T, g, brassP, [wx, wy, -0.05], [wx, wy - 0.24, -0.05], 0.026, 0.026);
      [0, -0.24].forEach(function (dy) { var cap = new T.Mesh(new T.TorusGeometry(0.026, 0.004, 6, 18), brassP); cap.rotation.x = Math.PI / 2; cap.position.set(wx, wy + dy, -0.05); g.add(cap); });
      var hook = new T.Mesh(new T.TorusGeometry(0.008, 0.002, 4, 10), brassP); hook.position.set(wx, wy + 0.012, -0.05); g.add(hook);
      for (var c = wy + 0.02; c < TY1 + 0.02; c += 0.018) { var ln = new T.Mesh(new T.TorusGeometry(0.0055, 0.0013, 4, 8), M.wire); ln.position.set(wx, c, -0.05); ln.rotation.y = (Math.round(c / 0.018) % 2) * Math.PI / 2; ln.scale.y = 1.5; g.add(ln); }
    });
    var pend = new T.Group(); pend.position.set(0, TY1 + 0.05, 0.03); g.add(pend);
    box(T, pend, brassP, 0, -0.33, 0, 0.012, 0.66, 0.003);
    [-1, 1].forEach(function (s) { var ly = new T.Mesh(new T.TorusGeometry(0.06, 0.004, 6, 20, Math.PI * 0.9), brassP); ly.position.set(s * 0.03, -0.42, 0); ly.rotation.z = s > 0 ? -0.15 : Math.PI + 0.15 - Math.PI * 0.9 + Math.PI * 0.9; ly.scale.y = 1.8; g.add(ly); pend.add(ly); });
    var bob = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.02, 40), brassP); bob.rotation.x = Math.PI / 2; bob.position.y = -0.7; pend.add(bob);
    [0.085, 0.06, 0.035].forEach(function (r) { var rg = new T.Mesh(new T.TorusGeometry(r, 0.0025, 6, 40), E.brass); rg.position.set(0, -0.7, 0.011); pend.add(rg); });
    ball(T, pend, brassP, [0, -0.7, 0.012], 0.012, [1, 1, 0.4]);
    /* the hood */
    var HY0 = 1.7, HY1 = 2.26, HC = (HY0 + HY1) / 2;
    box(T, g, E.woodD, 0, 1.685, 0, W + 0.06, 0.04, D + 0.06);
    box(T, g, E.wood, 0, HC, -0.01, W + 0.02, HY1 - HY0, D);
    [-1, 1].forEach(function (s) {
      var c2 = lathe(T, [[0, 0], [0.02, 0], [0.02, 0.025], [0.014, 0.04], [0.016, 0.2], [0.012, 0.42], [0.02, 0.44], [0.02, 0.48], [0, 0.48]], E.woodL, 16); c2.position.set(s * (W / 2 + 0.005), HY0 + 0.02, D / 2 + 0.01); g.add(c2);
      ball(T, g, brassP, [s * (W / 2 + 0.005), HY0 + 0.5, D / 2 + 0.01], 0.022, [1, 0.7, 1]); ball(T, g, brassP, [s * (W / 2 + 0.005), HY0 + 0.04, D / 2 + 0.01], 0.02, [1, 0.7, 1]);
    });
    /* the dial: a gilt plate with an engraved centre, a silver chapter ring, gilt spandrels, a seconds dial, the moon */
    var DW = 0.4, DH = 0.5, dc = document.createElement('canvas'); dc.width = 800; dc.height = 1000; var x = dc.getContext('2d');
    var CX = 400, CY = 600, RR = 330;
    function plate() {
      var gr = x.createLinearGradient(0, 0, 800, 1000); gr.addColorStop(0, '#f0cf7a'); gr.addColorStop(0.5, '#c79a40'); gr.addColorStop(1, '#e9c56c'); x.fillStyle = gr; x.fillRect(0, 0, 800, 1000);
      x.strokeStyle = 'rgba(120,80,20,.25)'; x.lineWidth = 1; for (var r = 20; r < 240; r += 6) { x.beginPath(); x.arc(CX, CY, r, 0, Math.PI * 2); x.stroke(); }   // the engraved centre
      [[70, 330], [730, 330], [70, 930], [730, 930]].forEach(function (c) {                   // spandrels
        x.fillStyle = '#d6aa4c'; x.strokeStyle = '#8a6420'; x.lineWidth = 2;
        for (var k = 0; k < 5; k++) { x.beginPath(); x.ellipse(c[0] + (k - 2) * 14 * (c[0] < 400 ? 1 : -1), c[1] + (k % 2 ? -14 : 14) * (c[1] < 600 ? 1 : -1), 22 - k * 2, 10, k * 0.6, 0, Math.PI * 2); x.fill(); x.stroke(); }
      });
      x.fillStyle = '#e8e6e0'; x.beginPath(); x.arc(CX, CY, RR, 0, Math.PI * 2); x.arc(CX, CY, RR - 80, 0, Math.PI * 2, true); x.fill();    // the silver ring
      x.strokeStyle = '#2a2420'; x.lineWidth = 2; [RR, RR - 22, RR - 80].forEach(function (r) { x.beginPath(); x.arc(CX, CY, r, 0, Math.PI * 2); x.stroke(); });
      for (var m = 0; m < 60; m++) { var a = m / 60 * Math.PI * 2 - Math.PI / 2, r0 = RR - (m % 5 ? 10 : 22); x.lineWidth = m % 5 ? 2 : 4; x.beginPath(); x.moveTo(CX + Math.cos(a) * RR, CY + Math.sin(a) * RR); x.lineTo(CX + Math.cos(a) * r0, CY + Math.sin(a) * r0); x.stroke(); }
      x.fillStyle = '#1a1612'; x.font = '600 50px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach(function (n, k) { var a = k / 12 * Math.PI * 2 - Math.PI / 2; x.save(); x.translate(CX + Math.cos(a) * (RR - 52), CY + Math.sin(a) * (RR - 52)); x.rotate(a + Math.PI / 2); x.fillText(n, 0, 0); x.restore(); });
      x.fillStyle = '#e8e6e0'; x.beginPath(); x.arc(CX, CY - 150, 62, 0, Math.PI * 2); x.fill(); x.stroke();   // the seconds dial
      for (var sm = 0; sm < 60; sm++) { var sa = sm / 60 * Math.PI * 2 - Math.PI / 2; x.lineWidth = sm % 5 ? 1 : 2.5; x.beginPath(); x.moveTo(CX + Math.cos(sa) * 60, CY - 150 + Math.sin(sa) * 60); x.lineTo(CX + Math.cos(sa) * (sm % 5 ? 52 : 46), CY - 150 + Math.sin(sa) * (sm % 5 ? 52 : 46)); x.stroke(); }
      x.font = 'italic 34px Georgia, serif'; x.fillStyle = '#2a2016'; x.fillText('Minest · London', CX, CY + 150);
    }
    function moon() {                                                                                  // the arch: a night sky and the moon as it is tonight
      var syn = 29.530588853, ph = (((Date.now() / 86400000) - 10962.76) % syn + syn) % syn / syn;    // 0 new … 0.5 full
      x.save(); x.beginPath(); x.arc(CX, 230, 205, Math.PI, 0); x.closePath(); x.clip();
      var sk = x.createLinearGradient(0, 30, 0, 230); sk.addColorStop(0, '#0e1a3a'); sk.addColorStop(1, '#27406e'); x.fillStyle = sk; x.fillRect(0, 0, 800, 240);
      x.fillStyle = '#f4ecc0'; for (var k = 0; k < 40; k++) { x.beginPath(); x.arc(220 + ((k * 97) % 360), 60 + ((k * 53) % 150), 1.5 + (k % 3), 0, 6.3); x.fill(); }
      var mx = CX, my = 140, mr = 62;
      x.fillStyle = '#2a3048'; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f2e8c0'; x.beginPath();
      var k2 = Math.cos(ph * Math.PI * 2);                                                           // the lit part: a half disc and an ellipse
      if (ph < 0.5) { x.arc(mx, my, mr, -Math.PI / 2, Math.PI / 2, false); x.ellipse(mx, my, Math.abs(k2) * mr, mr, 0, Math.PI / 2, -Math.PI / 2, k2 > 0); }
      else { x.arc(mx, my, mr, Math.PI / 2, -Math.PI / 2, false); x.ellipse(mx, my, Math.abs(k2) * mr, mr, 0, -Math.PI / 2, Math.PI / 2, k2 > 0); }
      x.fill(); x.restore();
      x.strokeStyle = '#8a6420'; x.lineWidth = 4; x.beginPath(); x.arc(CX, 230, 205, Math.PI, 0); x.stroke();
    }
    plate(); moon();
    var dt = new T.CanvasTexture(dc); dt.encoding = T.sRGBEncoding; dt.anisotropy = 4;
    var dial = new T.Mesh(new T.PlaneGeometry(DW, DH), new T.MeshStandardMaterial({ map: dt, roughness: 0.3, metalness: 0.35 })); dial.position.set(0, HC, D / 2 - 0.005); g.add(dial);
    var hood = new T.Shape(); hood.moveTo(-W / 2 + 0.005, 0); hood.lineTo(W / 2 - 0.005, 0); hood.lineTo(W / 2 - 0.005, HY1 - HY0); hood.lineTo(-W / 2 + 0.005, HY1 - HY0); hood.lineTo(-W / 2 + 0.005, 0);
    hood.holes.push(archShape(new T.Path(), DW - 0.02, DH - 0.03, (DW - 0.02) / 2));
    var hd = new T.Mesh(new T.ExtrudeGeometry(hood, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2, curveSegments: 24 }), E.wood); hd.position.set(0, HY0 + 0.015, D / 2 - 0.004); g.add(hd);
    var hb2 = new T.Shape(); archShape(hb2, DW, DH - 0.02, DW / 2); hb2.holes.push(archShape(new T.Path(), DW - 0.02, DH - 0.03, (DW - 0.02) / 2));
    var hbm = new T.Mesh(new T.ExtrudeGeometry(hb2, { depth: 0.006, bevelEnabled: false, curveSegments: 24 }), brassP); hbm.position.set(0, HY0 + 0.015, D / 2 + 0.02); g.add(hbm);
    var hg = new T.Mesh(new T.ShapeGeometry(archShape(new T.Shape(), DW - 0.02, DH - 0.03, (DW - 0.02) / 2), 24), M.glass); hg.position.set(0, HY0 + 0.015, D / 2 + 0.012); g.add(hg);
    /* the hands: blued steel, spade hour hand, a long minute hand, a fine seconds hand */
    var px = function (v) { return v / 800 * DW; }, cX = 0, cY = HC + DH / 2 - px(CY), cZ = D / 2 + 0.002;
    function handShape(len, w, spade) {
      var sh = new T.Shape(); sh.moveTo(-w * 0.6, -len * 0.18); sh.lineTo(w * 0.6, -len * 0.18); sh.lineTo(w * 0.35, len * 0.6);
      if (spade) { sh.bezierCurveTo(w * 2.6, len * 0.66, w * 2.2, len * 0.86, 0, len); sh.bezierCurveTo(-w * 2.2, len * 0.86, -w * 2.6, len * 0.66, -w * 0.35, len * 0.6); }
      else { sh.lineTo(w * 0.2, len * 0.95); sh.lineTo(0, len); sh.lineTo(-w * 0.2, len * 0.95); sh.lineTo(-w * 0.35, len * 0.6); }
      sh.lineTo(-w * 0.6, -len * 0.18); return new T.ShapeGeometry(sh, 12);
    }
    var hh = new T.Mesh(handShape(px(205), px(10), true), blued), mh = new T.Mesh(handShape(px(300), px(7), false), blued);
    hh.position.set(cX, cY, cZ + 0.001); mh.position.set(cX, cY, cZ + 0.0025); g.add(hh); g.add(mh);
    ball(T, g, brassP, [cX, cY, cZ + 0.004], 0.009, [1, 1, 0.5]);
    var sY = cY + px(150), sh2 = new T.Mesh(handShape(px(56), px(3), false), blued); sh2.position.set(cX, sY, cZ + 0.001); g.add(sh2);
    ball(T, g, brassP, [cX, sY, cZ + 0.002], 0.004, [1, 1, 0.5]);
    /* the crest: a broken arch of two scrolls, pierced fretwork, three flame finials */
    box(T, g, E.woodD, 0, HY1 + 0.02, -0.01, W + 0.1, 0.05, D + 0.06); box(T, g, E.woodL, 0, HY1 + 0.05, -0.01, W + 0.06, 0.015, D + 0.03);
    var fret = new T.Shape(); fret.moveTo(-W / 2, 0); fret.lineTo(W / 2, 0); fret.lineTo(W / 2, 0.06); fret.bezierCurveTo(W / 2 - 0.05, 0.16, 0.08, 0.2, 0.05, 0.14); fret.lineTo(-0.05, 0.14); fret.bezierCurveTo(-0.08, 0.2, -W / 2 + 0.05, 0.16, -W / 2, 0.06); fret.lineTo(-W / 2, 0);
    for (i = -2; i <= 2; i++) if (i) { var hl = new T.Path(); hl.absellipse(i * 0.09, 0.055, 0.025, 0.03, 0, Math.PI * 2, false); fret.holes.push(hl); }
    var fm = new T.Mesh(new T.ExtrudeGeometry(fret, { depth: 0.02, bevelEnabled: false, curveSegments: 16 }), E.wood); fm.position.set(0, HY1 + 0.058, D / 2 - 0.03); g.add(fm);
    [-1, 1].forEach(function (s) { var sc = new T.Mesh(new T.TorusGeometry(0.035, 0.012, 8, 16, Math.PI * 1.5), E.woodL); sc.position.set(s * 0.085, HY1 + 0.19, D / 2 - 0.02); sc.rotation.z = s > 0 ? -0.4 : Math.PI + 0.4 - Math.PI * 0.5; g.add(sc); });
    [[-W / 2 + 0.02, 0], [0, 0.11], [W / 2 - 0.02, 0]].forEach(function (q) {
      var fin = lathe(T, [[0, 0], [0.026, 0], [0.03, 0.02], [0.016, 0.035], [0.028, 0.06], [0.03, 0.08], [0.014, 0.1], [0.02, 0.12], [0.006, 0.17], [0, 0.18]], brassP, 18); fin.position.set(q[0], HY1 + 0.058 + q[1], 0.05); g.add(fin); });
    var lastMoon = Date.now();
    return { group: g, hb: [0.66, 2.55, 0.42], place: 'floor', tick: function () {
      var now = Date.now(), d = new Date(now), sec = d.getSeconds(), ms = d.getMilliseconds(), t = now / 1000;
      pend.rotation.z = 0.075 * Math.cos(Math.PI * t);                                                // one beat a second: at each end of its swing the seconds hand steps
      var snap = ms < 90 ? 1 - Math.pow(1 - ms / 90, 2) : 1;                                          // the escapement lets the seconds hand go
      sh2.rotation.z = -((sec - 1 + snap) / 60) * Math.PI * 2;
      var m = d.getMinutes() + (sec + ms / 1000) / 60, h = (d.getHours() % 12) + m / 60;
      mh.rotation.z = -m / 60 * Math.PI * 2; hh.rotation.z = -h / 12 * Math.PI * 2;
      if (now - lastMoon > 3600000) { lastMoon = now; plate(); moon(); dt.needsUpdate = true; }
    } };
  };

  /* 6 · a Victorian push-button light switch: a chased brass plate, two mother-of-pearl buttons (on above, off below),
     for the study's two chandeliers. A tap presses it; the room listens for 'spatial:chandeliers'. */
  F['vic-lightswitch'] = function (T) {
    var E = emats(T), g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var brassP = new T.MeshStandardMaterial({ color: L(0xe8bf62), roughness: 0.16, metalness: 1.0, envMapIntensity: 1.5 });
    var pearl = new T.MeshStandardMaterial({ color: L(0xf4eee0), roughness: 0.18, metalness: 0.1, emissive: L(0x221a10) });
    var ebon = new T.MeshStandardMaterial({ color: L(0x15100c), roughness: 0.3 });
    var plate = new T.Shape(); var w = 0.045, h = 0.07, r = 0.012;
    plate.moveTo(-w + r, -h); plate.lineTo(w - r, -h); plate.quadraticCurveTo(w, -h, w, -h + r); plate.lineTo(w, h - r); plate.quadraticCurveTo(w, h, w - r, h); plate.lineTo(-w + r, h); plate.quadraticCurveTo(-w, h, -w, h - r); plate.lineTo(-w, -h + r); plate.quadraticCurveTo(-w, -h, -w + r, -h);
    var pm = new T.Mesh(new T.ExtrudeGeometry(plate, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3 }), brassP); g.add(pm);
    var bk = new T.Mesh(new T.BoxGeometry(0.11, 0.165, 0.008), E.woodD); bk.position.z = -0.004; g.add(bk);
    [[0, 0.06], [0, -0.06]].forEach(function (q) { var sc = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.004, 10), brassP); sc.rotation.x = Math.PI / 2; sc.position.set(q[0], q[1], 0.011); g.add(sc); });
    var btn = [], ON = 0.022;
    [ON, -ON].forEach(function (y, k) {
      var ring = new T.Mesh(new T.TorusGeometry(0.013, 0.003, 8, 20), brassP); ring.position.set(0, y, 0.011); g.add(ring);
      var b = new T.Mesh(new T.CylinderGeometry(0.0095, 0.0095, 0.012, 20), k ? ebon : pearl); b.rotation.x = Math.PI / 2; b.position.set(0, y, 0.014); g.add(b); btn.push(b);
    });
    var st = function () { try { return localStorage.getItem('minest.study.chandeliers') === '1'; } catch (e) { return false; } };
    function show(on) { btn[0].position.z = on ? 0.009 : 0.014; btn[1].position.z = on ? 0.014 : 0.009; }
    show(st());
    root.addEventListener('spatial:chandeliers', function (e) { show(!!(e.detail && e.detail.on)); });
    g.position.y = 0;
    return { group: g, hb: [0.14, 0.2, 0.08], hbY: 0, place: 'floor', press: function () {
      var on = !st(); try { localStorage.setItem('minest.study.chandeliers', on ? '1' : '0'); } catch (e) {}
      show(on); root.dispatchEvent(new CustomEvent('spatial:chandeliers', { detail: { on: on } }));
      return on ? '吊灯点亮了 · 再按一下熄灭' : '吊灯熄灭了';
    } };
  };
  /* 7 · the curtain pull: a brass rosette on the wall, a green silk cord and a gold tassel. A tap draws the study's curtains
     back or across; the window listens for 'spatial:curtains' (kept in minest.study.curtains: 1 = open). */
  F['vic-curtaincord'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var brassP = new T.MeshStandardMaterial({ color: L(0xe8bf62), roughness: 0.16, metalness: 1.0, envMapIntensity: 1.5 });
    var silk = new T.MeshStandardMaterial({ color: L(0x1f5a3c), roughness: 0.55 }), gold = new T.MeshStandardMaterial({ color: L(0xc9a24a), roughness: 0.4, metalness: 0.5 });
    var ros = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.03, 20), brassP); ros.rotation.x = Math.PI / 2; ros.position.z = 0.015; g.add(ros);
    var cord = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.62, 8), silk); cord.position.set(0, -0.32, 0.045); g.add(cord);
    var cap = new T.Mesh(new T.SphereGeometry(0.03, 12, 10), gold); cap.position.set(0, -0.66, 0.045); g.add(cap);
    var tas = new T.Mesh(new T.ConeGeometry(0.036, 0.15, 14), silk); tas.rotation.x = Math.PI; tas.position.set(0, -0.76, 0.045); g.add(tas);
    var fr = new T.Mesh(new T.CylinderGeometry(0.036, 0.04, 0.012, 14), gold); fr.position.set(0, -0.84, 0.045); g.add(fr);
    var st = function () { try { return localStorage.getItem('minest.study.curtains') === '1'; } catch (e) { return false; } };
    return { group: g, hb: [0.16, 0.95, 0.12], hbY: -0.42, place: 'floor', press: function () {
      var on = !st(); try { localStorage.setItem('minest.study.curtains', on ? '1' : '0'); } catch (e) {}
      root.dispatchEvent(new CustomEvent('spatial:curtains', { detail: { on: on } }));
      return on ? '窗帘拉开了 · 再拉一下合上' : '窗帘拉上了';
    } };
  };
  [{ id: 'vic-piano', name: '三角钢琴', en: 'Concert grand piano', size: [1.56, 1.85, 2.9] },
   { id: 'vic-thinker', name: '思想者（大理石复刻）', en: 'The Thinker, marble replica', size: [0.62, 1.8, 0.62] },
   { id: 'vic-armour', name: '哥特式骑士盔甲', en: 'Gothic armour', size: [0.66, 1.8, 0.5] },
   { id: 'vic-globe', name: '古典落地地球仪', en: 'Library floor globe', size: [0.9, 1.04, 0.9] },
   { id: 'vic-clock', name: '落地摆钟', en: 'Longcase clock', size: [0.66, 2.55, 0.42] },
   { id: 'vic-lightswitch', name: '吊灯开关', en: 'Chandelier switch', size: [0.14, 0.2, 0.08] },
   { id: 'vic-curtaincord', name: '窗帘拉绳', en: 'Curtain pull', size: [0.16, 0.95, 0.12] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: 'EC–6 维多利亚书房的陈设' }); });

  /* ───────── the outdoor office (Alpine Meadow, 2026-11-14): a round stone table, a stone chair, a stone bench, a MacBook
     (tap it: its screen opens over the meadow), a coffee cup, a leather notebook. Front: +z. ───────── */
  function omats(T) {
    if (F._o) return F._o;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), i;
    x.fillStyle = '#cfc8bb'; x.fillRect(0, 0, 256, 256);
    var im = x.getImageData(0, 0, 256, 256), D = im.data; for (i = 0; i < D.length; i += 4) { var n = (Math.random() - 0.5) * 26; D[i] += n; D[i + 1] += n; D[i + 2] += n * 0.9; } x.putImageData(im, 0, 0);
    for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '90,84,74' : '240,236,226') + ',' + (0.08 + Math.random() * 0.12) + ')'; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 0, 6.3); x.fill(); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping;
    var scr = document.createElement('canvas'); scr.width = 512; scr.height = 320; var y = scr.getContext('2d'), gr = y.createLinearGradient(0, 0, 512, 320);
    gr.addColorStop(0, '#2b5aa8'); gr.addColorStop(0.45, '#7a4fb0'); gr.addColorStop(0.75, '#e0648a'); gr.addColorStop(1, '#f2a65a'); y.fillStyle = gr; y.fillRect(0, 0, 512, 320);
    y.fillStyle = 'rgba(255,255,255,.18)'; y.fillRect(0, 0, 512, 12);
    y.fillStyle = 'rgba(255,255,255,.22)'; y.beginPath(); y.roundRect ? y.roundRect(156, 286, 200, 26, 8) : y.rect(156, 286, 200, 26); y.fill();
    ['#38c9b4', '#f6c465', '#e85a4f', '#5b8def', '#9b6bd8', '#f08a3e'].forEach(function (col, k) { y.fillStyle = col; y.beginPath(); y.arc(176 + k * 32, 299, 9, 0, 6.3); y.fill(); });
    y.fillStyle = 'rgba(255,255,255,.92)'; y.font = '600 26px -apple-system, Helvetica, sans-serif'; y.textAlign = 'center'; y.fillText('Minest', 256, 150); y.font = '15px -apple-system, Helvetica, sans-serif'; y.fillText('点我 · 在草甸上办公', 256, 178);
    var st = new T.CanvasTexture(scr); st.encoding = T.sRGBEncoding;
    return (F._o = {
      stone: new T.MeshStandardMaterial({ map: t, roughness: 0.88, color: L(0xe6dccb) }),
      stoneD: new T.MeshStandardMaterial({ map: t, roughness: 0.9, color: L(0xb9b1a3) }),
      alu: new T.MeshStandardMaterial({ color: L(0xb9bcc2), roughness: 0.32, metalness: 0.85, envMapIntensity: 1.2 }),
      aluD: new T.MeshStandardMaterial({ color: L(0x3a3c40), roughness: 0.45, metalness: 0.6 }),
      keys: new T.MeshStandardMaterial({ color: L(0x18191b), roughness: 0.6 }),
      glass: new T.MeshStandardMaterial({ color: L(0x0b0c0e), roughness: 0.08, metalness: 0.2 }),
      screen: new T.MeshBasicMaterial({ map: st, toneMapped: false }),
      white: new T.MeshStandardMaterial({ color: L(0xf4f1ea), roughness: 0.25 }),
      coffee: new T.MeshStandardMaterial({ color: L(0x3a2214), roughness: 0.2 }),
      leather: new T.MeshStandardMaterial({ color: L(0x6a3a22), roughness: 0.55 }),
      paper: new T.MeshStandardMaterial({ color: L(0xf1e9d6), roughness: 0.85 })
    });
  }
  F['out-stone-table'] = function (T) {
    var M = omats(T), g = new T.Group();
    var foot = lathe(T, [[0, 0], [0.34, 0], [0.34, 0.06], [0.28, 0.1], [0.2, 0.14], [0, 0.14]], M.stoneD, 32); g.add(foot);
    var col = lathe(T, [[0, 0.14], [0.13, 0.14], [0.1, 0.24], [0.085, 0.4], [0.1, 0.56], [0.15, 0.64], [0.22, 0.68], [0, 0.68]], M.stone, 28); g.add(col);
    var top = lathe(T, [[0, 0.68], [0.6, 0.68], [0.66, 0.7], [0.68, 0.73], [0.66, 0.762], [0, 0.762]], M.stone, 48); top.castShadow = top.receiveShadow = true; g.add(top);
    [foot, col].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; });
    return { group: g, hb: [1.36, 0.77, 1.36], place: 'floor' };
  };
  F['out-stone-chair'] = function (T) {
    var M = omats(T), g = new T.Group();
    box(T, g, M.stoneD, 0, 0.21, 0, 0.5, 0.42, 0.44); box(T, g, M.stone, 0, 0.45, 0.01, 0.56, 0.06, 0.5);           // the block, the seat
    var back = new T.Shape(); back.moveTo(-0.28, 0); back.lineTo(0.28, 0); back.lineTo(0.28, 0.42); back.quadraticCurveTo(0.28, 0.58, 0, 0.6); back.quadraticCurveTo(-0.28, 0.58, -0.28, 0.42); back.lineTo(-0.28, 0);
    var bm = new T.Mesh(new T.ExtrudeGeometry(back, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), M.stone); bm.position.set(0, 0.48, -0.25); bm.rotation.x = -0.08; bm.castShadow = true; g.add(bm);
    [-1, 1].forEach(function (s) { box(T, g, M.stone, s * 0.3, 0.6, 0.02, 0.07, 0.24, 0.42); box(T, g, M.stone, s * 0.3, 0.73, 0.03, 0.1, 0.04, 0.46); });
    return { group: g, hb: [0.66, 1.1, 0.56], place: 'floor' };
  };
  F['out-stone-bench'] = function (T) {
    var M = omats(T), g = new T.Group();
    [-1, 1].forEach(function (s) { box(T, g, M.stoneD, s * 0.5, 0.2, 0, 0.16, 0.4, 0.36); });
    var seat = box(T, g, M.stone, 0, 0.44, 0, 1.4, 0.08, 0.42); seat.castShadow = true;
    box(T, g, M.stoneD, 0, 0.395, 0, 1.36, 0.02, 0.38);
    return { group: g, hb: [1.42, 0.5, 0.44], place: 'floor' };
  };
  /* a 14-inch MacBook Pro, open: aluminium body, black keys, a glass display with its notch, the screen lit. A tap opens it. */
  F['out-macbook'] = function (T) {
    var M = omats(T), g = new T.Group(), W = 0.312, D = 0.221;
    var body = box(T, g, M.alu, 0, 0.0078, 0, W, 0.0155, D); body.castShadow = true;
    box(T, g, M.keys, 0, 0.0158, -0.025, W - 0.05, 0.001, 0.11);
    for (var r = 0; r < 6; r++) for (var c = 0; c < 14; c++) box(T, g, M.aluD, -0.122 + c * 0.0188, 0.0162, -0.075 + r * 0.019, 0.0155, 0.0012, 0.0155);
    box(T, g, M.aluD, 0, 0.0158, 0.063, 0.13, 0.0008, 0.08);                                            // the trackpad
    var lid = new T.Group(); lid.position.set(0, 0.0155, -D / 2 + 0.004); lid.rotation.x = -0.32; g.add(lid);    // open a little past upright
    var shell = box(T, lid, M.alu, 0, 0.105, -0.004, W, 0.214, 0.006); shell.castShadow = true;
    box(T, lid, M.glass, 0, 0.105, 0.0002, W - 0.004, 0.21, 0.001);
    var scr = new T.Mesh(new T.PlaneGeometry(W - 0.022, 0.19), M.screen); scr.position.set(0, 0.108, 0.0015); lid.add(scr);
    box(T, lid, M.glass, 0, 0.2085, 0.0018, 0.03, 0.007, 0.0008);                                       // the notch
    var logo = new T.Mesh(new T.CircleGeometry(0.011, 20), new T.MeshStandardMaterial({ color: 0xd9dbe0, roughness: 0.15, metalness: 1 })); logo.position.set(0, 0.11, -0.0072); logo.rotation.y = Math.PI; lid.add(logo);
    return { group: g, hb: [0.34, 0.26, 0.3], hbY: 0.12, place: 'floor',
      press: function () {
        if (!root.SpatialLaptop) return 'MacBook 还没有准备好';
        var at = null, cam = root.SpatialRoom && root.SpatialRoom.camera, R = root.SpatialRoom && root.SpatialRoom.renderer;
        try { var v = new T.Vector3(0, 0.11, -0.13); g.localToWorld(v); v.project(cam); var r = R.domElement.getBoundingClientRect(); at = { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } catch (e) {}
        root.SpatialLaptop.open({ at: at }); return null; } };
  };
  F['out-coffee'] = function (T) {
    var M = omats(T), g = new T.Group();
    var cup = lathe(T, [[0, 0], [0.032, 0], [0.036, 0.01], [0.042, 0.075], [0.04, 0.078], [0.036, 0.012], [0, 0.012]], M.white, 24); g.add(cup);
    var cof = new T.Mesh(new T.CircleGeometry(0.038, 24), M.coffee); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.066; g.add(cof);
    var h = new T.Mesh(new T.TorusGeometry(0.018, 0.005, 8, 16, Math.PI * 1.3), M.white); h.position.set(0.046, 0.042, 0); h.rotation.z = -Math.PI * 0.65; g.add(h);
    var sau = lathe(T, [[0, 0], [0.07, 0], [0.072, 0.006], [0, 0.004]], M.white, 28); g.add(sau);
    return { group: g, hb: [0.15, 0.09, 0.15], place: 'floor' };
  };
  F['out-notebook'] = function (T) {
    var M = omats(T), g = new T.Group();
    box(T, g, M.leather, 0, 0.004, 0, 0.15, 0.008, 0.21); box(T, g, M.paper, 0.004, 0.0105, 0, 0.142, 0.005, 0.202); box(T, g, M.leather, 0, 0.0145, 0, 0.15, 0.003, 0.21);
    var band = box(T, g, M.keys, 0.05, 0.0165, 0, 0.006, 0.001, 0.212);
    return { group: g, hb: [0.16, 0.03, 0.22], place: 'floor' };
  };

  /* two stones on the grass (the Alpine Meadow, after the user: no terrace here) — a flat-topped granite boulder for a table
     (its top at 0.71 m), a smaller rounded one to sit on; grey granite with lichen, rough all over, the tops worn smooth */
  function boulder(T, w, h, d, topY, seed) {
    var geo = new T.IcosahedronGeometry(1, 4), P = geo.attributes.position, col = new Float32Array(P.count * 3), v = new T.Vector3();
    function n3(x, y, z) { var a = Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed) + Math.sin(y * 4.3 + x * 1.7 + seed * 2) * 0.5; return a; }
    for (var i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); var r = 1 + n3(v.x, v.y, v.z) * 0.09 + (Math.sin(v.x * 9 + v.z * 7 + seed) * 0.02);
      var x = v.x * r * w / 2, y = (v.y * r * 0.5 + 0.5) * h, z = v.z * r * d / 2;
      if (topY && y > topY - 0.04) y = topY - 0.015 + Math.sin(x * 6 + seed) * 0.006 + Math.cos(z * 5) * 0.006;   // the worn flat top
      if (y < 0.02) y = 0.02 - (0.02 - y) * 0.3;
      P.setXYZ(i, x, y - 0.06, z);
      var g = 0.52 + n3(v.z * 3, v.x * 3, v.y * 3) * 0.08 + Math.random() * 0.05, lich = Math.max(0, Math.sin(v.x * 7 + seed) * Math.sin(v.z * 6 - seed) - 0.55) * 1.6 * (v.y > 0 ? 1 : 0.4);
      col[i * 3] = g + lich * 0.18; col[i * 3 + 1] = g + lich * 0.25; col[i * 3 + 2] = g * 0.96 - lich * 0.05;
      if (y < 0.12) { col[i * 3] *= 0.75; col[i * 3 + 1] *= 0.8; col[i * 3 + 2] *= 0.72; }   // earth and moss at the foot
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, color: new T.Color(0x8d877b).convertSRGBToLinear(), roughness: 0.95, metalness: 0 })); m.castShadow = true; m.receiveShadow = true; return m;   // grey-brown granite
  }
  F['out-rock-table'] = function (T) { var g = new T.Group(); g.add(boulder(T, 1.3, 0.78, 0.95, 0.6 + 0.06, 1.7)); return { group: g, hb: [1.25, 0.61, 0.92], place: 'floor' }; };   // its top 0.6 m above where it sits (on the painted grass, a little sunk in)
  /* the meadow's stone as an outcrop: it rises from below the view (its foot never in sight from where you can walk),
     only its worn, flat top at the bottom of the view — 6.83 m from its foot to its top */
  F['out-rock-tall'] = function (T) {
    var H = 6.83, geo = new T.CylinderGeometry(0.62, 1.1, H, 28, 24, false), P = geo.attributes.position, col = new Float32Array(P.count * 3), v = new T.Vector3();
    for (var i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); var y = v.y + H / 2, a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z);
      var n = 1 + Math.sin(a * 3 + y * 1.3) * 0.08 + Math.sin(a * 7 - y * 2.1) * 0.04 + Math.sin(a * 13 + y * 5) * 0.015;
      if (y > H - 0.12 && rr > 0.01) n *= 1 - (y - (H - 0.12)) * 1.6;   // the rounded lip of the top
      v.x *= n * 1.05; v.z *= n * 0.78; P.setXYZ(i, v.x, y, v.z);
      var g = 0.5 + Math.sin(a * 5 + y * 3) * 0.04 + Math.random() * 0.05, l = Math.max(0, Math.sin(a * 4 + y * 2) - 0.6) * 1.5;
      col[i * 3] = g + l * 0.16; col[i * 3 + 1] = g + l * 0.22; col[i * 3 + 2] = g * 0.95;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, color: new T.Color(0x8d877b).convertSRGBToLinear(), roughness: 0.95 })); m.castShadow = m.receiveShadow = true;
    var g2 = new T.Group(); g2.add(m); return { group: g2, hb: [1.3, H, 1.0], place: 'floor' };
  };
  F['out-rock-seat'] = function (T) { var g = new T.Group(); g.add(boulder(T, 0.62, 0.56, 0.52, 0.44 + 0.06, 4.2)); return { group: g, hb: [0.6, 0.45, 0.5], place: 'floor' }; };
  [{ id: 'out-stone-table', name: '圆石桌', en: 'Round stone table', size: [1.36, 0.77, 1.36] }, { id: 'out-stone-chair', name: '石椅', en: 'Stone chair', size: [0.66, 1.1, 0.56] },
   { id: 'out-stone-bench', name: '石凳', en: 'Stone bench', size: [1.42, 0.5, 0.44] }, { id: 'out-macbook', name: 'MacBook', en: 'MacBook Pro', size: [0.34, 0.26, 0.3] },
   { id: 'out-rock-table', name: '平顶大石（桌）', en: 'Flat-topped stone', size: [1.3, 0.72, 0.98] }, { id: 'out-rock-seat', name: '石头（座）', en: 'Stone seat', size: [0.6, 0.45, 0.5] },
   { id: 'out-coffee', name: '咖啡杯', en: 'Coffee cup', size: [0.15, 0.09, 0.15] }, { id: 'out-notebook', name: '皮面笔记本', en: 'Leather notebook', size: [0.16, 0.03, 0.22] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.en, icon: '▣', place: 'floor', size: c.size, note: '高山草甸 · 户外办公' }); });

  /* ───────── afternoon tea in the Royal Garden, and the terraces' table and chair (2026-11-14) ───────── */
  function tmats(T) {
    if (F._t) return F._t;
    var L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), i, j;      // a lace cloth
    x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(190,180,160,.55)'; x.lineWidth = 1.2;
    for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 10, 0, 6.3); x.stroke(); x.beginPath(); x.arc(16 + i * 32, 16 + j * 32, 4, 0, 6.3); x.stroke(); }
    var lace = new T.CanvasTexture(c); lace.encoding = T.sRGBEncoding; lace.wrapS = lace.wrapT = T.RepeatWrapping; lace.repeat.set(3, 3);
    var w = document.createElement('canvas'); w.width = 256; w.height = 64; var y = w.getContext('2d');                           // a bone-china band: white, gold lines, a blue garland
    y.fillStyle = '#fbfaf6'; y.fillRect(0, 0, 256, 64); y.fillStyle = '#c9a24a'; y.fillRect(0, 6, 256, 3); y.fillRect(0, 55, 256, 3);
    for (i = 0; i < 16; i++) { y.fillStyle = '#2d4f9a'; y.beginPath(); y.ellipse(8 + i * 16, 32, 5, 9, 0.5, 0, 6.3); y.fill(); y.fillStyle = '#6a8f4a'; y.beginPath(); y.ellipse(14 + i * 16, 28, 2.5, 5, -0.6, 0, 6.3); y.fill(); }
    var china = new T.CanvasTexture(w); china.encoding = T.sRGBEncoding; china.wrapS = T.RepeatWrapping;
    var wood = document.createElement('canvas'); wood.width = 128; wood.height = 512; var z = wood.getContext('2d'); z.fillStyle = '#b98a5a'; z.fillRect(0, 0, 128, 512);
    for (i = 0; i < 50; i++) { z.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '120,80,40' : '220,180,130') + ',' + (0.12 + Math.random() * 0.2) + ')'; z.lineWidth = 1 + Math.random() * 2; var gx = Math.random() * 128; z.beginPath(); z.moveTo(gx, 0); z.bezierCurveTo(gx + 8, 170, gx - 8, 340, gx + 4, 512); z.stroke(); }
    var oak = new T.CanvasTexture(wood); oak.encoding = T.sRGBEncoding; oak.wrapS = oak.wrapT = T.RepeatWrapping;
    return (F._t = {
      iron: new T.MeshStandardMaterial({ color: L(0xf2f0ea), roughness: 0.35, metalness: 0.5 }),
      lace: new T.MeshStandardMaterial({ map: lace, roughness: 0.85, side: T.DoubleSide }),
      china: new T.MeshStandardMaterial({ map: china, roughness: 0.18 }), white: new T.MeshStandardMaterial({ color: L(0xfbfaf6), roughness: 0.16 }),
      gold: new T.MeshStandardMaterial({ color: L(0xd4ad55), roughness: 0.25, metalness: 0.95 }), tea: new T.MeshStandardMaterial({ color: L(0x7a3c12), roughness: 0.15 }),
      scone: new T.MeshStandardMaterial({ color: L(0xd9a861), roughness: 0.8 }), cream: new T.MeshStandardMaterial({ color: L(0xfaf3df), roughness: 0.6 }), jam: new T.MeshStandardMaterial({ color: L(0x9a1c24), roughness: 0.3 }),
      bread: new T.MeshStandardMaterial({ color: L(0xf1e2c4), roughness: 0.8 }), cucumber: new T.MeshStandardMaterial({ color: L(0x7fae5a), roughness: 0.6 }),
      rose: new T.MeshStandardMaterial({ color: L(0xd8506a), roughness: 0.6 }), roseW: new T.MeshStandardMaterial({ color: L(0xf6e8e0), roughness: 0.6 }), leaf: new T.MeshStandardMaterial({ color: L(0x3e6a2e), roughness: 0.7 }),
      glass: new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1 }),
      oak: new T.MeshStandardMaterial({ map: oak, roughness: 0.6 }), oakD: new T.MeshStandardMaterial({ map: oak, roughness: 0.65, color: L(0xb09878) })
    });
  }
  var MAC = ['#f2b6c6', '#b6dcc2', '#f6e3a1', '#c9b6f2', '#f6c29a', '#a9cdf0'];
  F['tea-table'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var top = lathe(T, [[0, 0.72], [0.42, 0.72], [0.43, 0.735], [0.42, 0.75], [0, 0.75]], M.iron, 40); g.add(top);
    var cloth = lathe(T, [[0, 0.752], [0.43, 0.752], [0.47, 0.73], [0.5, 0.6], [0.505, 0.58]], M.lace, 48); cloth.castShadow = true; g.add(cloth);
    g.add(lathe(T, [[0, 0], [0.24, 0], [0.24, 0.02], [0.05, 0.05], [0.035, 0.2], [0.05, 0.36], [0.03, 0.55], [0.06, 0.7], [0, 0.72]], M.iron, 24));
    for (var i = 0; i < 3; i++) { var a = i * 2.094, sc = new T.Mesh(new T.TorusGeometry(0.12, 0.01, 6, 20, Math.PI), M.iron); sc.position.set(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12); sc.rotation.y = -a; g.add(sc); }
    return { group: g, hb: [1.0, 0.76, 1.0], place: 'floor' };
  };
  F['tea-chair'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var seat = lathe(T, [[0, 0.44], [0.21, 0.44], [0.22, 0.46], [0, 0.46]], M.iron, 28); g.add(seat);
    var cush = lathe(T, [[0, 0.46], [0.19, 0.46], [0.2, 0.48], [0.18, 0.5], [0, 0.5]], M.lace, 24); g.add(cush);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var lg = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.46, 8), M.iron); lg.position.set(q[0] * 0.15, 0.22, q[1] * 0.15); lg.rotation.set(q[1] * 0.08, 0, -q[0] * 0.08); g.add(lg); });
    var back = new T.Mesh(new T.TorusGeometry(0.2, 0.014, 8, 28, Math.PI), M.iron); back.position.set(0, 0.62, -0.2); back.scale.y = 1.1; g.add(back);
    for (var i = 0; i < 5; i++) { var sc = new T.Mesh(new T.TorusGeometry(0.045, 0.006, 6, 14), M.iron); sc.position.set(-0.13 + i * 0.065, 0.64, -0.2); g.add(sc); }
    [-0.2, 0.2].forEach(function (x) { var st = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.2, 8), M.iron); st.position.set(x, 0.54, -0.2); g.add(st); });
    return { group: g, hb: [0.5, 0.86, 0.5], place: 'floor' };
  };
  F['tea-stand'] = function (T) {
    var M = tmats(T), g = new T.Group(), i;
    var rod = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.42, 10), M.gold); rod.position.y = 0.21; g.add(rod);
    var ring = new T.Mesh(new T.TorusGeometry(0.03, 0.006, 8, 18), M.gold); ring.position.y = 0.44; g.add(ring);
    [[0.02, 0.13], [0.16, 0.105], [0.29, 0.08]].forEach(function (q, k) {
      var pl = lathe(T, [[0, q[0]], [q[1], q[0]], [q[1] + 0.012, q[0] + 0.015], [q[1] + 0.008, q[0] + 0.017], [q[1] - 0.004, q[0] + 0.006], [0, q[0] + 0.006]], M.china, 32); g.add(pl);
      var y = q[0] + 0.01, r = q[1] - 0.03;
      if (k === 0) for (i = 0; i < 6; i++) { var a = i * 1.047, sw = box(T, g, M.bread, Math.cos(a) * r * 0.7, y + 0.02, Math.sin(a) * r * 0.7, 0.05, 0.032, 0.035); sw.rotation.y = -a; var cu = box(T, g, M.cucumber, Math.cos(a) * r * 0.7, y + 0.02, Math.sin(a) * r * 0.7, 0.051, 0.006, 0.036); cu.rotation.y = -a; }
      else if (k === 1) for (i = 0; i < 4; i++) { var a2 = i * 1.571 + 0.4, sx = Math.cos(a2) * r * 0.6, sz = Math.sin(a2) * r * 0.6;
        var sco = lathe(T, [[0, 0], [0.026, 0], [0.028, 0.012], [0.022, 0.03], [0, 0.034]], M.scone, 14); sco.position.set(sx, y, sz); g.add(sco);
        ball(T, g, i % 2 ? M.jam : M.cream, [sx, y + 0.036, sz], 0.012, [1, 0.6, 1]); }
      else for (i = 0; i < 7; i++) { var a3 = i * 0.9, mm = new T.MeshStandardMaterial({ color: new T.Color(MAC[i % MAC.length]).convertSRGBToLinear(), roughness: 0.6 });
        [0, 0.014].forEach(function (dy) { var sh = lathe(T, [[0, 0], [0.016, 0], [0.018, 0.005], [0.012, 0.009], [0, 0.009]], mm, 12); sh.position.set(Math.cos(a3) * r * 0.55, y + dy, Math.sin(a3) * r * 0.55); g.add(sh); });
        ball(T, g, M.cream, [Math.cos(a3) * r * 0.55, y + 0.011, Math.sin(a3) * r * 0.55], 0.014, [1, 0.25, 1]); }
    });
    return { group: g, hb: [0.3, 0.46, 0.3], place: 'floor' };
  };
  F['tea-pot'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var body = lathe(T, [[0, 0], [0.05, 0], [0.068, 0.02], [0.078, 0.06], [0.072, 0.1], [0.05, 0.125], [0.038, 0.13], [0, 0.13]], M.china, 28); body.castShadow = true; g.add(body);
    var lid = lathe(T, [[0, 0.128], [0.04, 0.128], [0.034, 0.142], [0.012, 0.15], [0.01, 0.162], [0.014, 0.168], [0, 0.172]], M.white, 20); g.add(lid);
    ball(T, g, M.gold, [0, 0.172, 0], 0.008);
    var sp = new T.Mesh(new T.CylinderGeometry(0.008, 0.016, 0.1, 10), M.white); sp.position.set(0.09, 0.08, 0); sp.rotation.z = -0.9; g.add(sp);
    var h = new T.Mesh(new T.TorusGeometry(0.04, 0.008, 8, 18, Math.PI * 1.2), M.white); h.position.set(-0.08, 0.075, 0); h.rotation.z = Math.PI / 2 + 0.3; g.add(h);
    return { group: g, hb: [0.24, 0.18, 0.16], place: 'floor' };
  };
  F['tea-cup'] = function (T) {
    var M = tmats(T), g = new T.Group();
    g.add(lathe(T, [[0, 0], [0.06, 0], [0.068, 0.006], [0.066, 0.009], [0, 0.005]], M.china, 28));
    var cup = lathe(T, [[0, 0.008], [0.022, 0.008], [0.03, 0.02], [0.042, 0.05], [0.044, 0.056], [0.041, 0.056], [0.038, 0.052], [0.026, 0.02], [0, 0.016]], M.china, 26); g.add(cup);
    var t = new T.Mesh(new T.CircleGeometry(0.037, 22), M.tea); t.rotation.x = -Math.PI / 2; t.position.y = 0.047; g.add(t);
    var h = new T.Mesh(new T.TorusGeometry(0.014, 0.004, 8, 14, Math.PI * 1.3), M.white); h.position.set(0.045, 0.034, 0); h.rotation.z = -Math.PI * 0.6; g.add(h);
    var sp = new T.Mesh(new T.BoxGeometry(0.008, 0.002, 0.07), M.gold); sp.position.set(-0.03, 0.01, 0.02); sp.rotation.y = 0.5; g.add(sp);
    return { group: g, hb: [0.14, 0.07, 0.14], place: 'floor' };
  };
  F['tea-roses'] = function (T) {
    var M = tmats(T), g = new T.Group(), i;
    g.add(lathe(T, [[0, 0], [0.03, 0], [0.04, 0.03], [0.035, 0.08], [0.02, 0.11], [0.024, 0.13], [0, 0.13]], M.glass, 20));
    for (i = 0; i < 5; i++) { var a = i * 1.26, st = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.16, 6), M.leaf); st.position.set(Math.cos(a) * 0.012, 0.16, Math.sin(a) * 0.012); st.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); g.add(st);
      var bud = new T.Mesh(new T.IcosahedronGeometry(0.022, 1), i % 2 ? M.roseW : M.rose); bud.position.set(Math.cos(a) * 0.05, 0.245, Math.sin(a) * 0.05); bud.scale.y = 0.8; g.add(bud);
      var lf = new T.Mesh(new T.SphereGeometry(0.015, 6, 4), M.leaf); lf.scale.set(1, 0.3, 1.8); lf.position.set(Math.cos(a + 0.6) * 0.04, 0.2, Math.sin(a + 0.6) * 0.04); g.add(lf); }
    return { group: g, hb: [0.14, 0.28, 0.14], place: 'floor' };
  };
  F['out-wood-table'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var top = box(T, g, M.oak, 0, 0.73, 0, 1.2, 0.04, 0.72); top.castShadow = top.receiveShadow = true;
    box(T, g, M.oakD, 0, 0.69, 0, 1.08, 0.05, 0.6);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var l = box(T, g, M.oakD, q[0] * 0.53, 0.345, q[1] * 0.3, 0.05, 0.69, 0.05); l.rotation.set(q[1] * 0.05, 0, -q[0] * 0.05); });
    return { group: g, hb: [1.22, 0.76, 0.74], place: 'floor' };
  };
  F['out-wood-chair'] = function (T) {
    var M = tmats(T), g = new T.Group(), i;
    box(T, g, M.oak, 0, 0.45, 0, 0.46, 0.035, 0.44);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { box(T, g, M.oakD, q[0] * 0.2, 0.225, q[1] * 0.19, 0.035, 0.45, 0.035); });
    [-1, 1].forEach(function (s) { var p = box(T, g, M.oakD, s * 0.2, 0.68, -0.2, 0.035, 0.48, 0.035); p.rotation.x = -0.12; });
    for (i = 0; i < 3; i++) { var sl = box(T, g, M.oak, 0, 0.62 + i * 0.1, -0.21 - i * 0.012, 0.42, 0.05, 0.02); sl.rotation.x = -0.12; }
    return { group: g, hb: [0.5, 0.92, 0.5], place: 'floor' };
  };
  [{ id: 'tea-table', name: '白铁艺茶桌' }, { id: 'tea-chair', name: '白铁艺花园椅' }, { id: 'tea-stand', name: '三层点心架' }, { id: 'tea-pot', name: '骨瓷茶壶' }, { id: 'tea-cup', name: '茶杯' },
   { id: 'tea-roses', name: '玫瑰小花瓶' }, { id: 'out-wood-table', name: '木桌' }, { id: 'out-wood-chair', name: '木椅' }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: 'floor', size: [0.5, 0.5, 0.5], note: '户外办公 · 下午茶 / 露台' }); });

  /* the lakeside deck (Lake Bled): a low lounge chair — oak frame, slatted reclined back, flat arms, linen cushions — and a
     small round side table. Front: +z. */
  F['deck-lounge'] = function (T) {
    var M = tmats(T), g = new T.Group(), i, cu = new T.MeshStandardMaterial({ color: new T.Color(0xcfc6b4).convertSRGBToLinear(), roughness: 0.9 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { box(T, g, M.oakD, q[0] * 0.33, q[1] > 0 ? 0.29 : 0.2, q[1] * 0.3, 0.06, q[1] > 0 ? 0.58 : 0.4, 0.07); });
    box(T, g, M.oak, 0, 0.31, 0, 0.6, 0.05, 0.66); [-1, 1].forEach(function (s) { box(T, g, M.oakD, s * 0.33, 0.3, 0, 0.05, 0.09, 0.62); });
    var sc = box(T, g, cu, 0, 0.385, 0.02, 0.56, 0.1, 0.58); sc.castShadow = true;
    var back = new T.Group(); back.position.set(0, 0.34, -0.3); back.rotation.x = -0.38; g.add(back);
    [-1, 1].forEach(function (s) { box(T, back, M.oakD, s * 0.31, 0.3, 0, 0.05, 0.62, 0.05); });
    box(T, back, M.oak, 0, 0.6, 0, 0.67, 0.06, 0.05);
    for (i = 0; i < 7; i++) box(T, back, M.oak, -0.24 + i * 0.08, 0.3, -0.005, 0.05, 0.56, 0.02);
    var bc = box(T, back, cu, 0, 0.31, 0.06, 0.54, 0.5, 0.09); bc.castShadow = true;
    [-1, 1].forEach(function (s) { box(T, g, M.oak, s * 0.35, 0.59, 0.03, 0.09, 0.03, 0.66); });
    return { group: g, hb: [0.8, 0.95, 0.85], place: 'floor' };
  };
  F['deck-table'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var top = lathe(T, [[0, 0.47], [0.35, 0.47], [0.36, 0.485], [0.35, 0.5], [0, 0.5]], M.oak, 36); top.castShadow = top.receiveShadow = true; g.add(top);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.5, l = box(T, g, M.oakD, Math.cos(a) * 0.24, 0.235, Math.sin(a) * 0.24, 0.045, 0.47, 0.045); l.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); }
    box(T, g, M.oakD, 0, 0.2, 0, 0.42, 0.03, 0.04); box(T, g, M.oakD, 0, 0.2, 0, 0.04, 0.03, 0.42);
    return { group: g, hb: [0.74, 0.5, 0.74], place: 'floor' };
  };
  [{ id: 'deck-lounge', name: '湖畔休闲椅' }, { id: 'deck-table', name: '小圆桌' }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: 'floor', size: [0.8, 0.9, 0.8], note: '布莱德湖 · 湖畔木平台' }); });
  /* a tap on a lantern, a cowbell or the campfire turns the place's own sound on and off */
  function ambToggle() { var M = window.SpatialMedia; if (!M || !M.audio) return null; var q = M.audio.state(), on = !(q.playing && q.mode === 'ambient'); M.audio.set({ playing: on, mode: 'ambient' }); return on ? '环境声已打开 · ' + M.audio.ambience() : '环境声已关闭'; }
  /* Hobbiton · the garden by the pond: a round oak table on a turned pedestal, a three-legged stool, a brass lantern
     (its flame lit), a pumpkin. */
  F['hob-table'] = function (T) {
    var M = tmats(T), g = new T.Group(), i;
    var top = lathe(T, [[0, 0.69], [0.5, 0.69], [0.525, 0.705], [0.53, 0.73], [0.515, 0.75], [0, 0.75]], M.oak, 40); top.castShadow = top.receiveShadow = true; g.add(top);
    var ped = lathe(T, [[0, 0.06], [0.1, 0.06], [0.12, 0.12], [0.085, 0.2], [0.06, 0.32], [0.085, 0.44], [0.1, 0.52], [0.07, 0.6], [0.1, 0.66], [0.2, 0.69], [0, 0.69]], M.oakD, 24); ped.castShadow = true; g.add(ped);
    for (i = 0; i < 4; i++) { var a = i * Math.PI / 2 + 0.4, f = box(T, g, M.oakD, Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2, 0.44, 0.07, 0.08); f.rotation.y = -a; }
    return { group: g, hb: [1.06, 0.75, 1.06], place: 'floor' };
  };
  F['hob-stool'] = function (T) {
    var M = tmats(T), g = new T.Group();
    var seat = lathe(T, [[0, 0.41], [0.17, 0.41], [0.185, 0.425], [0.18, 0.45], [0, 0.455]], M.oak, 28); seat.castShadow = true; g.add(seat);
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.3; limb(T, g, M.oakD, [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], [Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1], 0.022, 0.028); }
    return { group: g, hb: [0.42, 0.46, 0.42], place: 'floor' };
  };
  F['hob-lantern'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var br = new T.MeshStandardMaterial({ color: L(0xb98a3a), roughness: 0.35, metalness: 0.85 }), gl = new T.MeshStandardMaterial({ color: L(0xfff0c8), transparent: true, opacity: 0.28, roughness: 0.05 }), fm = new T.MeshBasicMaterial({ color: 0xffc04a });
    g.add(lathe(T, [[0, 0], [0.06, 0], [0.065, 0.012], [0.05, 0.025], [0, 0.025]], br, 20));
    var gm = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.13, 16, 1, true), gl); gm.position.y = 0.09; g.add(gm);
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2; box(T, g, br, Math.cos(a) * 0.047, 0.09, Math.sin(a) * 0.047, 0.006, 0.13, 0.006); }
    g.add(lathe(T, [[0, 0.155], [0.058, 0.155], [0.05, 0.17], [0.02, 0.2], [0.012, 0.215], [0, 0.215]], br, 20));
    var ring = new T.Mesh(new T.TorusGeometry(0.03, 0.004, 6, 20), br); ring.position.y = 0.24; g.add(ring);
    var fl = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), fm); fl.scale.y = 1.8; fl.position.y = 0.075; g.add(fl);
    var lt = new T.PointLight(0xffc070, 0.5, 3.2, 2); lt.position.y = 0.09; g.add(lt);
    return { group: g, hb: [0.14, 0.27, 0.14], place: 'floor', press: ambToggle };
  };
  F['hob-pumpkin'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var pm = new T.MeshStandardMaterial({ color: L(0xe07a1c), roughness: 0.7 }), sm = new T.MeshStandardMaterial({ color: L(0x5a6b2a), roughness: 0.9 });
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; ball(T, g, pm, [Math.cos(a) * 0.075, 0.13, Math.sin(a) * 0.075], 0.12, [1, 1.08, 1]); }
    limb(T, g, sm, [0, 0.24, 0], [0.02, 0.33, 0.01], 0.022, 0.014);
    return { group: g, hb: [0.4, 0.32, 0.4], place: 'floor' };
  };
  [{ id: 'hob-table', name: '橡木圆桌', s: [1.06, 0.75, 1.06] }, { id: 'hob-stool', name: '三脚凳', s: [0.42, 0.46, 0.42] }, { id: 'hob-lantern', name: '铜提灯', s: [0.14, 0.27, 0.14] }, { id: 'hob-pumpkin', name: '南瓜', s: [0.4, 0.32, 0.4] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: c.pl || 'floor', size: c.s, note: '霍比屯 · 池塘边的花园' }); });
  /* Cambridge · the Backs: a stack of books and a straw boater for the table. */
  F['cam-books'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, pg = new T.MeshStandardMaterial({ color: L(0xf1ead8), roughness: 0.9 });
    [[0x7a1f2b, 0.17, 0.035, 0.24, 0.05], [0x1f3f6b, 0.16, 0.03, 0.22, -0.12], [0x2f5a3a, 0.14, 0.028, 0.2, 0.2]].reduce(function (y, b) {
      var c = box(T, g, new T.MeshStandardMaterial({ color: L(b[0]), roughness: 0.7 }), 0, y + b[2] / 2, 0, b[1], b[2], b[3]); c.rotation.y = b[4];
      var p = box(T, g, pg, 0.004, y + b[2] / 2, 0, b[1] - 0.004, b[2] - 0.008, b[3] - 0.008); p.rotation.y = b[4]; return y + b[2]; }, 0);
    return { group: g, hb: [0.2, 0.1, 0.26], place: 'floor' };
  };
  F['cam-boater'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var st = new T.MeshStandardMaterial({ color: L(0xe3cf95), roughness: 0.85 }), bd = new T.MeshStandardMaterial({ color: L(0x1c2c55), roughness: 0.7 });
    var brim = lathe(T, [[0, 0], [0.165, 0], [0.168, 0.006], [0.165, 0.012], [0, 0.012]], st, 36); brim.castShadow = true; g.add(brim);
    var crown = lathe(T, [[0.092, 0.012], [0.092, 0.085], [0.088, 0.09], [0, 0.09]], st, 36); crown.castShadow = true; g.add(crown);
    g.add(lathe(T, [[0.0935, 0.014], [0.0935, 0.045]], bd, 36));
    return { group: g, hb: [0.34, 0.1, 0.34], place: 'floor' };
  };
  [{ id: 'cam-books', name: '一摞书', s: [0.2, 0.1, 0.26] }, { id: 'cam-boater', name: '草编平顶帽', s: [0.34, 0.1, 0.34] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: 'floor', size: c.s, note: '剑桥 · 康河后园' }); });
  /* Santorini · the terrace above Oia: a small white round table and a blue taverna chair with a rush seat. Front: +z. */
  F['san-table'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, wh = new T.MeshStandardMaterial({ color: L(0xf7f5ef), roughness: 0.6 }), bl = new T.MeshStandardMaterial({ color: L(0x1f5fb4), roughness: 0.6 });
    var top = lathe(T, [[0, 0.69], [0.4, 0.69], [0.412, 0.7], [0.41, 0.72], [0, 0.72]], wh, 40); top.castShadow = top.receiveShadow = true; g.add(top);
    g.add(lathe(T, [[0.395, 0.672], [0.405, 0.672], [0.405, 0.69], [0.395, 0.69]], bl, 40));
    var ped = lathe(T, [[0, 0], [0.24, 0], [0.25, 0.02], [0.06, 0.05], [0.035, 0.1], [0.035, 0.62], [0.09, 0.69], [0, 0.69]], wh, 24); ped.castShadow = true; g.add(ped);
    return { group: g, hb: [0.84, 0.72, 0.84], place: 'floor' };
  };
  F['san-chair'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, bl = new T.MeshStandardMaterial({ color: L(0x1f66c4), roughness: 0.55 }), ru = new T.MeshStandardMaterial({ color: L(0xd9bf84), roughness: 0.95 }), i;
    box(T, g, ru, 0, 0.45, 0, 0.4, 0.03, 0.38);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { box(T, g, bl, q[0] * 0.19, q[1] < 0 ? 0.45 : 0.225, q[1] * 0.18, 0.035, q[1] < 0 ? 0.9 : 0.45, 0.035); });
    [[0.2, 0], [0.43, 0]].forEach(function (h) { [-1, 1].forEach(function (s) { box(T, g, bl, s * 0.19, h[0], 0, 0.02, 0.025, 0.36); }); box(T, g, bl, 0, h[0], 0.18, 0.38, 0.025, 0.02); box(T, g, bl, 0, h[0], -0.18, 0.38, 0.025, 0.02); });
    for (i = 0; i < 3; i++) box(T, g, bl, 0, 0.6 + i * 0.12, -0.18, 0.36, 0.05, 0.018);
    return { group: g, hb: [0.44, 0.9, 0.42], place: 'floor' };
  };
  [{ id: 'san-table', name: '白色小圆桌', s: [0.84, 0.72, 0.84] }, { id: 'san-chair', name: '蓝色木椅', s: [0.44, 0.9, 0.42] }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: 'floor', size: c.s, note: '圣托里尼 · 伊亚露台' }); });
  /* Lauterbrunnen · the chalet balcony: a brass cowbell on its leather strap. */
  F['swiss-bell'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var br = new T.MeshStandardMaterial({ color: L(0xc9973a), roughness: 0.35, metalness: 0.85 }), le = new T.MeshStandardMaterial({ color: L(0x5a3520), roughness: 0.85 }), rd = new T.MeshStandardMaterial({ color: L(0xc8102e), roughness: 0.7 });
    var bell = lathe(T, [[0, 0.1], [0.03, 0.1], [0.045, 0.085], [0.052, 0.04], [0.062, 0.008], [0.066, 0], [0.06, 0], [0.05, 0.03]], br, 24); bell.scale.z = 0.72; bell.castShadow = true; g.add(bell);
    var loop = new T.Mesh(new T.TorusGeometry(0.02, 0.006, 6, 16), br); loop.position.y = 0.11; g.add(loop);
    var st = new T.Mesh(new T.TorusGeometry(0.06, 0.004, 4, 28), le); st.scale.set(1, 1, 6); st.rotation.x = Math.PI / 2 - 0.5; st.position.set(0, 0.12, -0.04); g.add(st);
    box(T, g, rd, 0, 0.135, 0.002, 0.03, 0.03, 0.03);
    return { group: g, hb: [0.16, 0.18, 0.16], place: 'floor', press: ambToggle };
  };
  if (!CAT.some(function (x) { return x.id === 'swiss-bell'; })) CAT.push({ id: 'swiss-bell', name: '牛铃', en: 'swiss-bell', icon: '▣', place: 'floor', size: [0.16, 0.18, 0.16], note: '劳特布龙嫩 · 木屋阳台' });
  /* Mt Hood · the lake shore: a small campfire — a ring of stones, crossed logs, flames, sparks, its glow. A tap turns the
     place's sound on and off (the lake, the wind in the firs, birds, the fire itself from where it burns). */
  F['camp-fire'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, i, s = 4242, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    var stM = new T.MeshStandardMaterial({ color: L(0x4a4c49), roughness: 0.95, flatShading: true }), logM = new T.MeshStandardMaterial({ color: L(0x33241a), roughness: 0.95 }), emb = new T.MeshBasicMaterial({ color: 0xff5a1a });
    for (i = 0; i < 10; i++) { var a = i / 10 * 6.283, st = new T.Mesh(new T.IcosahedronGeometry(0.1 + rnd() * 0.04, 0), stM); st.position.set(Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4); st.scale.set(1, 0.7, 1.2); st.rotation.set(rnd(), rnd() * 6, rnd()); st.castShadow = true; g.add(st); }
    for (i = 0; i < 4; i++) { var lg = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 0.5, 8), logM); lg.rotation.set(Math.PI / 2 - 0.35, i * 1.571 + 0.4, 0); lg.position.set(Math.sin(i * 1.571 + 0.4) * 0.09, 0.1, Math.cos(i * 1.571 + 0.4) * 0.09); g.add(lg); }
    var eb = new T.Mesh(new T.CircleGeometry(0.2, 16), emb); eb.rotation.x = -Math.PI / 2; eb.position.y = 0.02; g.add(eb);
    var flames = [[0xff8a1e, 0.13, 0.42, 0, 0, 0.8], [0xff5a14, 0.1, 0.32, 0.07, 0.03, 0.85], [0xffc24a, 0.07, 0.3, -0.03, -0.02, 0.9], [0xff4a12, 0.09, 0.3, -0.04, 0.07, 0.8]].map(function (q, k) {
      var m = new T.MeshBasicMaterial({ color: q[0], transparent: true, opacity: q[5], depthWrite: false }), cg = new T.ConeGeometry(q[1], q[2], 8); cg.translate(0, q[2] / 2, 0);
      var f = new T.Mesh(cg, m); f.position.set(q[3], 0.08, q[4]); f.userData.k = k; g.add(f); return f; });
    var spM = new T.MeshBasicMaterial({ color: 0xffb24a }), sparks = []; for (i = 0; i < 7; i++) { var sp = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), spM); sp.userData = { o: rnd() * 3, x: (rnd() - 0.5) * 0.25, z: (rnd() - 0.5) * 0.25, v: 0.35 + rnd() * 0.3 }; g.add(sp); sparks.push(sp); }
    var glow = new T.PointLight(0xff8a3a, 1.3, 6, 2); glow.position.set(0, 0.45, 0); g.add(glow);
    return { group: g, hb: [1.0, 0.6, 1.0], place: 'floor',
      tick: function (t) {
        flames.forEach(function (f) { var k = f.userData.k; f.scale.set(1 + Math.sin(t * 9 + k * 2) * 0.12, 1 + Math.sin(t * 11 + k * 1.7) * 0.22 + Math.sin(t * 23 + k) * 0.08, 1 + Math.cos(t * 8 + k) * 0.12); f.rotation.z = Math.sin(t * 6 + k * 3) * 0.08; });
        sparks.forEach(function (p) { var u = ((t * p.userData.v + p.userData.o) % 1.6) / 1.6; p.position.set(p.userData.x * (0.3 + u) + Math.sin(t * 2 + p.userData.o * 5) * 0.04 * u, 0.25 + u * 1.1, p.userData.z * (0.3 + u)); p.visible = u < 0.9; p.scale.setScalar(1.2 - u); });
        glow.intensity = 1.25 + Math.sin(t * 13) * 0.18 + Math.sin(t * 29) * 0.1; },
      press: ambToggle };
  };
  if (!CAT.some(function (x) { return x.id === 'camp-fire'; })) CAT.push({ id: 'camp-fire', name: '篝火', en: 'camp-fire', icon: '▣', place: 'floor', size: [1.0, 0.6, 1.0], note: '胡德山 · 延龄湖畔 · 点一下开关环境声' });
  /* Neuschwanstein · the lookout: a brass spyglass on a wooden tripod. It points along −z. */
  F['spyglass'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); };
    var br = new T.MeshStandardMaterial({ color: L(0xc9973a), roughness: 0.3, metalness: 0.9 }), wd = new T.MeshStandardMaterial({ color: L(0x6a4526), roughness: 0.7 }), gl = new T.MeshStandardMaterial({ color: L(0x1c2a3a), roughness: 0.1, metalness: 0.6 });
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.5; limb(T, g, wd, [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], [Math.cos(a) * 0.03, 1.12, Math.sin(a) * 0.03], 0.016, 0.02); }
    var hd = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.08, 14), br); hd.position.y = 1.15; g.add(hd);
    var tube = new T.Group(); tube.position.y = 1.24; tube.rotation.x = 0.1; g.add(tube);
    [[0.045, 0.5, -0.2], [0.036, 0.36, 0.2], [0.028, 0.2, 0.46]].forEach(function (q) { var c = new T.Mesh(new T.CylinderGeometry(q[0], q[0], q[1], 20), br); c.rotation.x = Math.PI / 2; c.position.z = q[2]; c.castShadow = true; tube.add(c); });
    [-0.45, 0.02, 0.38].forEach(function (z, k) { var r = new T.Mesh(new T.TorusGeometry([0.048, 0.04, 0.031][k], 0.006, 6, 20), br); r.position.z = z; tube.add(r); });
    var lens = new T.Mesh(new T.CircleGeometry(0.042, 20), gl); lens.position.z = -0.452; lens.rotation.y = Math.PI; tube.add(lens);
    return { group: g, hb: [0.8, 1.35, 1.1], place: 'floor' };
  };
  if (!CAT.some(function (x) { return x.id === 'spyglass'; })) CAT.push({ id: 'spyglass', name: '黄铜望远镜', en: 'spyglass', icon: '▣', place: 'floor', size: [0.8, 1.35, 1.1], note: '新天鹅堡 · 日落观景台' });
  /* the outdoor scenes' own decorations, as things you can move, stash and put back: bougainvillea in a pot (Santorini),
     a window box of geraniums (Lauterbrunnen), the punt (Cambridge), a run of picket fence with flowers at its foot and
     the hobbit hole itself (Hobbiton). */
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function blobs(T, g, list, mat, detail, shadow) {                 // [x, y, z, r, colour?] as one instanced mesh
    var im = new T.InstancedMesh(new T.IcosahedronGeometry(1, detail), mat, list.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SC = new T.Vector3(), C = new T.Color();
    list.forEach(function (q, k) { M4.compose(V.set(q[0], q[1], q[2]), Q, SC.set(q[3], q[3] * (q[5] || 0.8), q[3])); im.setMatrixAt(k, M4); if (q[4] != null) im.setColorAt(k, C.set(q[4]).convertSRGBToLinear()); });
    im.castShadow = !!shadow; im.frustumCulled = false; g.add(im); return im;
  }
  F['san-bougainvillea'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, rnd = seeded(1907), k, LV = [], FL = [], pinks = [0xd81b7a, 0xe6399b, 0xc2185b, 0xf06bb0], s = 0.9;
    var pot = lathe(T, [[0, 0], [0.16 * s, 0], [0.2 * s, 0.06 * s], [0.24 * s, 0.34 * s], [0.27 * s, 0.38 * s], [0.25 * s, 0.4 * s], [0, 0.4 * s]], new T.MeshStandardMaterial({ color: L(0xc0693f), roughness: 0.9 }), 24); pot.castShadow = pot.receiveShadow = true; g.add(pot);
    for (k = 0; k < 60; k++) { var a = rnd() * 6.28, r = rnd() * 0.4 * s; LV.push([Math.cos(a) * r, (0.45 + rnd() * 0.8) * s, Math.sin(a) * r, (0.07 + rnd() * 0.06) * s]); }
    for (k = 0; k < 260; k++) { var a2 = rnd() * 6.28, r2 = (0.12 + rnd() * 0.4) * s; FL.push([Math.cos(a2) * r2, (0.42 + rnd() * 0.95) * s, Math.sin(a2) * r2, 0.018 + rnd() * 0.02, pinks[rnd() * 4 | 0], 1]); }
    blobs(T, g, LV, new T.MeshLambertMaterial({ color: L(0x3f7a33) }), 1, true); blobs(T, g, FL, new T.MeshLambertMaterial({ color: 0xffffff }), 1);
    return { group: g, hb: [0.9, 1.3, 0.9], place: 'floor' };
  };
  F['swiss-flowerbox'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, rnd = seeded(2718), k, q, LV = [], FL = [], reds = [0xe01b24, 0xc8102e, 0xf03a3a, 0xff5a6e];
    box(T, g, new T.MeshStandardMaterial({ color: L(0x6a4a30), roughness: 0.8 }), 0, 0.1, 0, 1.1, 0.2, 0.22);
    for (k = 0; k < 34; k++) LV.push([(rnd() - 0.5) * 1.05, 0.2 + rnd() * 0.12, (rnd() - 0.5) * 0.24, 0.05 + rnd() * 0.045, null, 0.7]);
    for (k = 0; k < 16; k++) { var fx = (rnd() - 0.5) * 1.0, fy = 0.3 + rnd() * 0.12, fz = (rnd() - 0.5) * 0.26, col = reds[rnd() * 4 | 0]; for (q = 0; q < 7; q++) FL.push([fx + (rnd() - 0.5) * 0.07, fy + (rnd() - 0.5) * 0.05, fz + (rnd() - 0.5) * 0.07, 0.018 + rnd() * 0.012, col, 1]); }
    blobs(T, g, LV, new T.MeshLambertMaterial({ color: L(0x3f7d2e) }), 1, true); blobs(T, g, FL, new T.MeshLambertMaterial({ color: 0xffffff }), 1);
    return { group: g, hb: [1.15, 0.5, 0.35], place: 'floor' };
  };
  /* the punt: flat-bottomed, square-ended, the till at the stern, seats, cushions, the pole laid along it. Its length runs along z; it rides the water. */
  F['cam-punt'] = function (T) {
    var g = new T.Group(), punt = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, i; g.add(punt);
    var v1 = new T.MeshStandardMaterial({ color: L(0x9a5526), roughness: 0.45 }), v2 = new T.MeshStandardMaterial({ color: L(0xc48a52), roughness: 0.6 }), cu = new T.MeshStandardMaterial({ color: L(0x8f2f2a), roughness: 0.9 }), po = new T.MeshStandardMaterial({ color: L(0xd9c08a), roughness: 0.6 });
    function pb(m, x, y, z, w, h, d, rx, rz) { var k = box(T, punt, m, x, y, z, w, h, d); if (rx) k.rotation.x = rx; if (rz) k.rotation.z = rz; return k; }
    var PL = 7.0, PW = 0.95;
    pb(v2, 0, 0.03, 0, PW - 0.04, 0.04, PL - 1.6);
    [-1, 1].forEach(function (s) { pb(v1, s * (PW / 2), 0.2, 0, 0.035, 0.36, PL - 0.3, 0, -s * 0.12); pb(v1, 0, 0.19, s * (PL / 2 - 0.02), PW - 0.1, 0.16, 0.04); });
    pb(v2, 0, 0.09, PL / 2 - 0.42, PW - 0.06, 0.035, 0.9, -0.17); pb(v2, 0, 0.09, -(PL / 2 - 0.42), PW - 0.06, 0.035, 0.9, 0.17);
    pb(v1, 0, 0.33, PL / 2 - 0.75, PW - 0.02, 0.03, 1.4);
    for (i = 0; i < 5; i++) pb(v1, 0, 0.345, PL / 2 - 1.35 + i * 0.28, PW - 0.1, 0.012, 0.03);
    [-1.9, -0.5, 0.9].forEach(function (z) { pb(v1, 0, 0.24, z, PW - 0.06, 0.03, 0.2); pb(v1, 0, 0.3, z - 0.34, PW - 0.1, 0.3, 0.03, 0.35); pb(cu, 0, 0.1, z - 0.02 + 0.45, PW - 0.2, 0.08, 0.7); pb(cu, 0, 0.3, z - 0.3, PW - 0.22, 0.26, 0.07, 0.35); });
    var pole = new T.Mesh(new T.CylinderGeometry(0.022, 0.026, 4.8, 10), po); pole.rotation.x = Math.PI / 2; pole.rotation.z = 0.02; pole.position.set(0.3, 0.42, 0.3); pole.castShadow = true; punt.add(pole);
    return { group: g, hb: [1.1, 0.6, 7.0], place: 'floor', tick: function (t) { punt.position.y = Math.sin(t * 0.9) * 0.012; punt.rotation.z = Math.sin(t * 0.6) * 0.012; punt.rotation.x = Math.sin(t * 0.45 + 1) * 0.004; } };
  };
  function hobGrass(T) {
    if (F._hg) return F._hg;
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'), i; x.fillStyle = '#7fa832'; x.fillRect(0, 0, 256, 256);
    for (i = 0; i < 1500; i++) { var gx = Math.random() * 256, gy = Math.random() * 256; x.strokeStyle = 'rgba(' + (60 + Math.random() * 110 | 0) + ',' + (120 + Math.random() * 90 | 0) + ',' + (20 + Math.random() * 40 | 0) + ',' + (0.25 + Math.random() * 0.4) + ')'; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (Math.random() - 0.5) * 3, gy - 3 - Math.random() * 6); x.stroke(); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(7, 2.4);
    return (F._hg = new T.MeshStandardMaterial({ map: t, roughness: 1, color: new T.Color(0xe2eabc).convertSRGBToLinear() }));
  }
  var HOBCOL = [0xffd23a, 0xffffff, 0xff7fa8, 0xff8a2a, 0xb07cff, 0xff4a3a];
  /* a run of picket fence, 2.6 m along x, flowers at its foot on the +z side */
  F['hob-fence'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, rnd = seeded(4711), k, pk = new T.MeshStandardMaterial({ color: L(0x9a7b54), roughness: 0.9 }), LEN = 2.6, n = Math.round(LEN / 0.17), FL = [], LV = [];
    [0.2, 0.42].forEach(function (h) { box(T, g, pk, 0, h, 0, LEN, 0.05, 0.03); });
    for (k = 0; k <= n; k++) { var post = k % 8 === 0, h = post ? 0.72 : 0.5 + Math.sin(k * 7.3) * 0.04, p = box(T, g, pk, -LEN / 2 + LEN * k / n, h / 2, 0, post ? 0.075 : 0.075, h, post ? 0.06 : 0.02); p.rotation.y = Math.sin(k * 3.1) * 0.05; }
    for (k = 0; k < 55; k++) { var px = (rnd() - 0.5) * LEN, pz = 0.12 + rnd() * 0.5; FL.push([px, 0.16 + rnd() * 0.3, pz, 0.035 + rnd() * 0.03, HOBCOL[rnd() * 6 | 0], 0.7]); if (k % 3 === 0) LV.push([px, 0.07 + rnd() * 0.06, pz, 0.08 + rnd() * 0.07, null, 0.75]); }
    blobs(T, g, LV, new T.MeshLambertMaterial({ color: L(0x4f8c34) }), 1, true); blobs(T, g, FL, new T.MeshLambertMaterial({ color: 0xffffff }), 0);
    return { group: g, hb: [2.7, 0.75, 0.8], place: 'floor' };
  };
  /* the hobbit hole: a grassy mound, a round front let into it (plaster, a timber ring, the green door with its brass knob,
     a lit round window and its box), stepping stones, a letter box, a brick chimney, flowers by the door. The door faces +z. */
  F['hob-house'] = function (T) {
    var g = new T.Group(), L = function (h) { return new T.Color(h).convertSRGBToLinear(); }, rnd = seeded(1937), i, gm = hobGrass(T);
    var mound = new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    var md = new T.Mesh(mound, gm); md.scale.set(2.5, 2.3, 2.4); md.position.y = -0.15; md.castShadow = md.receiveShadow = true; g.add(md);
    var md2 = new T.Mesh(mound, gm); md2.scale.set(2.6, 1.5, 2.3); md2.position.set(-3.0, -0.15, -1.4); md2.receiveShadow = true; g.add(md2);
    var fr = new T.Group(); fr.position.z = 2.4; g.add(fr);
    var plM = new T.MeshStandardMaterial({ color: L(0xe9dcb4), roughness: 0.95 }), stM = new T.MeshStandardMaterial({ color: L(0xb9a98a), roughness: 0.95 }), tim = new T.MeshStandardMaterial({ color: L(0x8a5a30), roughness: 0.75 }), timD = new T.MeshStandardMaterial({ color: L(0x5b3a1e), roughness: 0.8 }),
      doorM = new T.MeshStandardMaterial({ color: L(0x2f8a52), roughness: 0.55 }), brass = new T.MeshStandardMaterial({ color: L(0xe2b54a), roughness: 0.25, metalness: 0.9 }), glow = new T.MeshBasicMaterial({ color: 0xffd67a }), brick = new T.MeshStandardMaterial({ color: L(0xa85a3c), roughness: 0.95 });
    function add(par, geo, m, x, y, z) { var k = new T.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; par.add(k); return k; }
    var FY = 0.95, tun = add(fr, new T.CylinderGeometry(1.27, 1.27, 1.9, 40), gm, 0, FY, -0.86); tun.rotation.x = Math.PI / 2;
    add(fr, new T.CircleGeometry(1.2, 48), plM, 0, FY, 0.1); add(fr, new T.TorusGeometry(1.2, 0.09, 10, 56), tim, 0, FY, 0.1);
    var DX = -0.26, DY = 0.74, DR = 0.68, door = add(fr, new T.CylinderGeometry(DR, DR, 0.07, 48), doorM, DX, DY, 0.15); door.rotation.x = Math.PI / 2;
    add(fr, new T.TorusGeometry(DR + 0.03, 0.055, 8, 48), timD, DX, DY, 0.16);
    for (i = -3; i <= 3; i++) { var cx = i * 0.2; add(fr, new T.BoxGeometry(0.012, 2 * Math.sqrt(DR * DR - cx * cx) - 0.06, 0.01), timD, DX + cx, DY, 0.19).castShadow = false; }
    add(fr, new T.SphereGeometry(0.06, 16, 12), brass, DX, DY, 0.21); add(fr, new T.CylinderGeometry(0.085, 0.085, 0.015, 20), brass, DX, DY, 0.19).rotation.x = Math.PI / 2;
    var WX = 0.74, WY = 1.12, WR = 0.23;
    add(fr, new T.CircleGeometry(WR, 28), glow, WX, WY, 0.125).castShadow = false; add(fr, new T.TorusGeometry(WR, 0.04, 8, 32), timD, WX, WY, 0.13);
    add(fr, new T.BoxGeometry(WR * 2, 0.025, 0.02), timD, WX, WY, 0.14); add(fr, new T.BoxGeometry(0.025, WR * 2, 0.02), timD, WX, WY, 0.14); add(fr, new T.BoxGeometry(0.6, 0.05, 0.16), tim, WX, WY - WR - 0.07, 0.19);
    [[DX, 0.75, 0.42], [DX + 0.15, 1.5, 0.4], [DX + 0.5, 2.25, 0.38], [DX + 1.1, 3.0, 0.36]].forEach(function (q) { var s = add(fr, new T.CylinderGeometry(q[2], q[2] * 1.05, 0.07, 9), stM, q[0], 0.02, q[1]); s.rotation.y = q[1]; s.scale.z = 0.8; s.castShadow = false; });
    add(fr, new T.CylinderGeometry(0.035, 0.04, 1.0, 8), timD, 1.7, 0.5, 1.3); add(fr, new T.BoxGeometry(0.2, 0.17, 0.32), new T.MeshStandardMaterial({ color: L(0xc23b2a), roughness: 0.6 }), 1.7, 1.06, 1.3);
    add(g, new T.BoxGeometry(0.42, 0.9, 0.42), brick, 0.9, 2.35, -0.5); add(g, new T.BoxGeometry(0.52, 0.07, 0.52), stM, 0.9, 2.83, -0.5);
    [-0.1, 0.1].forEach(function (s) { add(g, new T.CylinderGeometry(0.08, 0.09, 0.2, 10), brick, 0.9 + s, 2.95, -0.5); });
    var FL = [], LV = [];
    [[-1.35, 0.6, 30, 0.9, 1.0], [1.4, 0.6, 46, 1.1, 1.2]].forEach(function (q) { for (var k = 0; k < q[2]; k++) { var x = q[0] + (rnd() - 0.5) * q[3], z = q[1] + (rnd() - 0.5) * q[4]; FL.push([x, 0.2 + rnd() * 0.5, z, 0.04 + rnd() * 0.03, HOBCOL[rnd() * 6 | 0], 0.7]); if (k % 2 === 0) LV.push([x, 0.1 + rnd() * 0.14, z, 0.1 + rnd() * 0.1, null, 0.75]); } });
    for (i = 0; i < 12; i++) FL.push([WX - 0.3 + i * 0.055, WY - WR + 0.02 + rnd() * 0.05, 0.21, 0.04, HOBCOL[i % 3 === 0 ? 5 : i % 3 === 1 ? 2 : 0], 0.7]);
    blobs(T, fr, LV, new T.MeshLambertMaterial({ color: L(0x4f8c34) }), 1, true); blobs(T, fr, FL, new T.MeshLambertMaterial({ color: 0xffffff }), 0);
    return { group: g, hb: [5.0, 2.6, 5.4], place: 'floor' };
  };
  [{ id: 'san-bougainvillea', name: '三角梅盆栽', s: [0.9, 1.3, 0.9], n: '圣托里尼 · 伊亚露台' }, { id: 'swiss-flowerbox', name: '天竺葵花箱', s: [1.15, 0.5, 0.35], n: '劳特布龙嫩 · 木屋阳台' }, { id: 'cam-punt', name: '撑篙船', s: [1.1, 0.6, 7.0], n: '剑桥 · 康河后园' },
   { id: 'hob-fence', name: '木栅栏与花', s: [2.7, 0.75, 0.8], n: '霍比屯 · 池塘边的花园' }, { id: 'hob-house', name: '霍比特洞屋', s: [5.0, 2.6, 5.4], n: '霍比屯 · 池塘边的花园' }].forEach(function (c) {
    if (!CAT.some(function (x) { return x.id === c.id; })) CAT.push({ id: c.id, name: c.name, en: c.id, icon: '▣', place: 'floor', size: c.s, note: c.n }); });
})(window);
