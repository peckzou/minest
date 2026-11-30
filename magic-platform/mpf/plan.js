/* Minest · 国王十字车站 9&10 岛式月台 -> 9¾ 魔法站台 (1:1 Film-Accurate Island Platform Layout)
   - Zone A ('muggle'): True King's Cross Island Platform!
     - Left side (x = -6.8): Track 9 with a full British InterCity Train parked right beside the platform!
     - Right side (x = +6.8): Track 10 with a second British InterCity Train parked right beside the platform!
     - Center spine (x = 0): Row of massive Victorian soot-stained brick arch piers dividing Platform 9 & Platform 10
       at z = 14, z = 6, z = -2 (THE ENCHANTED BARRIER PIER between arches 3 & 4!), z = -10.
     - Overhead: Iconic dark-green Victorian cast-iron lattice footbridge & twin glazed arched train-shed roofs!
   - Running with your trolley into the Barrier Pier face (z <= 0.45, |x| <= 1.25) at >= 4.0 m/s seamlessly crosses into
     Zone B ('magic'): Platform 9¾ with the billowing Scarlet 5972 Steam Express parked right on Track 9¾! */
(function (root) {
  'use strict';

  var BOUNDS = {
    muggle: { minX: -4.2, maxX: 4.2, minZ: -12.0, maxZ: 21.0 },
    magic:  { minX: -4.8, maxX: 3.1, minZ: -31.5, maxZ: 6.0 }
  };

  // Brick piers running down the spine (x = 0) of King's Cross Island Platform 9/10:
  // Pier 0 at z = 15.0, Pier 1 at z = 7.5, Pier 2 (THE PORTAL BARRIER!) at z = -0.8, Pier 3 at z = -9.0
  var MUGGLE_PIERS = [
    { z: 15.0, halfX: 1.35, halfZ: 1.15, portal: false },
    { z:  7.5, halfX: 1.35, halfZ: 1.15, portal: false },
    { z: -0.8, halfX: 1.45, halfZ: 1.25, portal: true }, // <- Run straight into the South face (z ~ +0.55) of this brick pier!
    { z: -9.0, halfX: 1.35, halfZ: 1.15, portal: false }
  ];

  var BARRIER = { x: 0, zFace: 0.55, halfW: 1.25, minRunSpeed: 4.0 };

  var TRAIN_DOORS = [
    { id: 'd1', x: 3.15, z: -13.5, label: '一号包厢门 · 前往魔法大礼堂', target: 'hall' },
    { id: 'd2', x: 3.15, z: -21.5, label: '二号包厢门 · 前往大阶梯塔',   target: 'stairs' },
    { id: 'd3', x: 3.15, z: -28.0, label: '三号包厢门 · 前往魔药课教室', target: 'potions' }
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
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function buildTicketQuestions(cards, seed) {
    var r = rng(seed || 20261133);
    var valid = (cards || []).filter(function (c) { return c && c.term && (c.meaning || c.en); });
    if (valid.length < 4) valid = WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; });
    return valid.map(function (c, i) {
      var ask = i % 2 === 0
        ? '列车长检票口令：「' + c.term + '」对应的英文词条是？'
        : '列车长检票口令：哪一项对应「' + c.meaning + '」？';
      var right = i % 2 === 0 ? (c.en || c.meaning) : c.term;
      var pool = valid.map(function (x) { return i % 2 === 0 ? (x.en || x.meaning) : x.term; });
      var wrong = shuffle(pool.filter(function (x, k, a) { return x && x !== right && a.indexOf(x) === k; }), r).slice(0, 3);
      return { ask: ask, right: right, options: shuffle(wrong.concat([right]), r) };
    });
  }

  function step(st, dx, dz, dt) {
    var instSpeed = dt > 0.0001 ? Math.hypot(dx, dz) / dt : 0;
    st.speed = instSpeed;
    var nx = st.x + dx, nz = st.z + dz;

    if (st.zone === 'muggle') {
      // Check the Portal Brick Pier at z = -0.8 (South face at z = +0.55) first!
      if (nz <= BARRIER.zFace && nz >= -2.1 && Math.abs(nx) <= BARRIER.halfW) {
        if (instSpeed >= BARRIER.minRunSpeed || st.charging) {
          st.x = Math.max(-1.8, Math.min(1.8, nx));
          st.z = -2.2;
          st.zone = 'magic';
          st.charging = false;
          return 'crossed';
        }
        st.z = BARRIER.zFace + 0.12;
        return 'bounced';
      }
      // Collide cleanly with the non-portal brick piers along the center spine so you can walk down Platform 9 (left) or Platform 10 (right)!
      for (var i = 0; i < MUGGLE_PIERS.length; i++) {
        var pr = MUGGLE_PIERS[i];
        if (pr.portal && Math.abs(nx) <= BARRIER.halfW && nz >= pr.z) continue; // Let trolley run right up to the Portal Brick Face!
        if (Math.abs(nx) < pr.halfX + 0.35 && Math.abs(nz - pr.z) < pr.halfZ + 0.35) {
          if (Math.abs(st.x) >= pr.halfX + 0.35) nx = st.x;
          else if (Math.abs(st.z - pr.z) >= pr.halfZ + 0.35) nz = st.z;
        }
      }
      var bm = BOUNDS.muggle;
      st.x = Math.max(bm.minX, Math.min(bm.maxX, nx));
      st.z = Math.max(bm.minZ, Math.min(bm.maxZ, nz));
      return null;
    }

    // Inside Platform 9¾: walking South back into the brick portal pier at z >= -0.55 returns to King's Cross!
    if (nz >= -0.55 && Math.abs(nx) <= BARRIER.halfW) {
      st.x = nx;
      st.z = 2.4;
      st.zone = 'muggle';
      return 'returned';
    }
    var bg = BOUNDS.magic;
    st.x = Math.max(bg.minX, Math.min(bg.maxX, nx));
    st.z = Math.max(bg.minZ, Math.min(bg.maxZ, nz));
    return null;
  }

  root.MagicPlatformPlan = {
    BOUNDS: BOUNDS,
    MUGGLE_PIERS: MUGGLE_PIERS,
    BARRIER: BARRIER,
    TRAIN_DOORS: TRAIN_DOORS,
    waterCards: function () { return WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; }); },
    buildTicketQuestions: buildTicketQuestions,
    step: step,
    rng: rng
  };
  if (typeof module !== 'undefined') module.exports = root.MagicPlatformPlan;
})(typeof window !== 'undefined' ? window : globalThis);
