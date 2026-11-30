/* Minest · 魔法大礼堂 (The Great Hall) — floor plan, collision, 4 House Hourglasses & Owl Lectern challenges.
   Pure logic module with zero DOM/WebGL dependencies; loads in Node for unit tests. */
(function (root) {
  'use strict';

  // Film-proportioned Norman/Gothic Great Hall: 19.2m wide (halfX=9.6) x 40m long (z = -20..+20), 16.5m tall hammerbeam ceiling!
  var HALL = { halfX: 9.6, minZ: -20.0, maxZ: 20.0, daisZ: -13.2, daisY: 0.66, eyeY: 1.70 };

  // Four House Long Tables along the nave (z = -9.5 to +14.5, length 24m)
  var TABLES = [
    { id: 'h0', x: -5.5, z0: -9.5, z1: 14.5, houseIdx: 0 },
    { id: 'h1', x: -2.0, z0: -9.5, z1: 14.5, houseIdx: 1 },
    { id: 'h2', x:  2.0, z0: -9.5, z1: 14.5, houseIdx: 2 },
    { id: 'h3', x:  5.5, z0: -9.5, z1: 14.5, houseIdx: 3 }
  ];

  var DEFAULT_HOUSES = [
    { id: 'valor',   name: '赤狮院', en: 'Lion House',   gem: '红宝石', primary: '#8a141c', accent: '#e5b53a', gemHex: '#e62e3a' },
    { id: 'serpent', name: '银蛇院', en: 'Serpent House',gem: '祖母绿', primary: '#14452b', accent: '#c8d0d8', gemHex: '#28cc78' },
    { id: 'eagle',   name: '青鹰院', en: 'Eagle House',  gem: '蓝宝石', primary: '#193264', accent: '#c49648', gemHex: '#3888f5' },
    { id: 'badger',  name: '金獾院', en: 'Badger House', gem: '黄水晶', primary: '#d9a420', accent: '#1e1f22', gemHex: '#f5c428' }
  ];

  // Key interactive landmarks: Golden Owl Lectern (center of High Table dais), 4 Giant Gem Hourglasses (NW corner), South Double Doors
  var LECTERN = { x: 0.0, z: -13.6, y: 0.66 };
  var HOURGLASSES = { x: -6.8, z: -12.6, y: 0.66 };
  var DOOR_STAIRS = { x: 0.0, z: 19.6 };

  var SKIES = [
    { id: 'starry', name: '星云满月', bg: 0x090d1e, moon: 1.0, clouds: 0.25, storm: 0 },
    { id: 'aurora', name: '极光星河', bg: 0x071922, moon: 0.7, clouds: 0.35, storm: 0 },
    { id: 'storm',  name: '雷云闪电', bg: 0x0b0e16, moon: 0.2, clouds: 0.85, storm: 1 },
    { id: 'dusk',   name: '晚霞金穹', bg: 0x241428, moon: 0.5, clouds: 0.45, storm: 0 }
  ];

  var WATER_CARDS = [
    ['蒸发', 'evaporation', '水受热变成水蒸气，升到空中'],
    ['凝结', 'condensation', '水蒸气遇冷变回小水滴，聚成云'],
    ['降水', 'precipitation', '云里的水落回地面：雨、雪或冰雹'],
    ['汇集', 'collection', '水流进河流、湖泊和大海，聚在一起'],
    ['太阳', 'sun', '给水的旅行提供热和能量'],
    ['云朵', 'cloud', '无数小水滴聚在空中'],
    ['河流', 'river', '把水带向大海的路'],
    ['大海', 'ocean', '地球上最大的水的家'],
    ['水循环', 'water cycle', '水在天空、陆地和海洋之间不停地旅行']
  ];

  function rng(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildQuestions(cards, seed) {
    var r = rng(seed || 20261131);
    var valid = (cards || []).filter(function (c) { return c && c.term && (c.meaning || c.en); });
    if (valid.length < 4) valid = WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; });
    var out = [];
    valid.forEach(function (c, i) {
      var mode = i % 3, ask, right, pool;
      if (mode === 0 && c.en) {
        ask = '「' + c.term + '」对应的英文词条是哪一个？'; right = c.en; pool = valid.map(function (x) { return x.en || x.meaning; });
      } else if (mode === 1 && c.meaning) {
        ask = '哪一个词条的意思是「' + c.meaning + '」？'; right = c.term; pool = valid.map(function (x) { return x.term; });
      } else {
        ask = '「' + (c.en || c.term) + '」的准确释义是什么？'; right = c.meaning || c.term; pool = valid.map(function (x) { return x.meaning || x.term; });
      }
      var others = shuffle(pool.filter(function (x, k, a) { return x && x !== right && a.indexOf(x) === k; }), r).slice(0, 3);
      out.push({ ask: ask, right: right, options: shuffle(others.concat([right]), r), term: c.term });
    });
    return shuffle(out, r);
  }

  function inside(x, z) {
    if (Math.abs(x) > HALL.halfX - 0.85 || z < HALL.minZ + 1.1 || z > HALL.maxZ - 0.7) return false;
    // Four long tables + benches along nave
    for (var i = 0; i < TABLES.length; i++) {
      var tb = TABLES[i];
      if (Math.abs(x - tb.x) < 1.05 && z > tb.z0 - 0.35 && z < tb.z1 + 0.35) return false;
    }
    // Staff High Table across North dais (z = -16.2, x = -6.8..+6.8)
    if (Math.abs(x) < 7.0 && z > -17.1 && z < -15.3) return false;
    // Owl Lectern & Hourglass rack collision
    if (Math.hypot(x - LECTERN.x, z - LECTERN.z) < 0.75) return false;
    if (Math.abs(x - HOURGLASSES.x) < 1.8 && Math.abs(z - HOURGLASSES.z) < 0.75) return false;
    return true;
  }

  function floorY(z) {
    if (z <= HALL.daisZ - 0.9) return HALL.daisY;
    if (z < HALL.daisZ) return HALL.daisY * ((HALL.daisZ - z) / 0.9);
    return 0;
  }

  function move(st, dx, dz) {
    var nx = st.x + dx, nz = st.z + dz;
    if (inside(nx, nz)) { st.x = nx; st.z = nz; }
    else if (inside(nx, st.z)) { st.x = nx; }
    else if (inside(st.x, nz)) { st.z = nz; }
    return st;
  }

  var api = {
    HALL: HALL,
    TABLES: TABLES,
    DEFAULT_HOUSES: DEFAULT_HOUSES,
    LECTERN: LECTERN,
    HOURGLASSES: HOURGLASSES,
    DOOR_STAIRS: DOOR_STAIRS,
    SKIES: SKIES,
    waterCards: function () { return WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; }); },
    buildQuestions: buildQuestions,
    inside: inside,
    floorY: floorY,
    move: move,
    rng: rng
  };

  root.MagicHallPlan = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
