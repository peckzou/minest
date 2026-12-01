/* Minest · 地下魔药课教室 (Potions Dungeon) — room bounds, collision & card-driven potion recipes.
   Pure logic module with zero DOM/WebGL dependencies; loads directly in Node for unit tests. */
(function (root) {
  'use strict';

  var ROOM = { halfX: 8.2, minZ: -10.8, maxZ: 10.8, ceilY: 6.2, eyeY: 1.66 };

  // Six student brewing tables + Master's front lectern dais + central stone pillars
  var CAULDRONS = [
    { id: 'c1', x: -3.2, z:  4.2, station: '一号坩埚' },
    { id: 'c2', x:  3.2, z:  4.2, station: '二号坩埚' },
    { id: 'c3', x: -3.2, z:  0.2, station: '三号坩埚' },
    { id: 'c4', x:  3.2, z:  0.2, station: '四号坩埚' },
    { id: 'c5', x: -3.2, z: -3.8, station: '五号坩埚' },
    { id: 'c6', x:  3.2, z: -3.8, station: '六号坩埚' }
  ];

  // Obstacles: worktables, stone columns, front master desk, side apothecary cabinets
  var SOLIDS = [
    { x: -3.2, z:  4.2, rx: 1.55, rz: 0.95 },
    { x:  3.2, z:  4.2, rx: 1.55, rz: 0.95 },
    { x: -3.2, z:  0.2, rx: 1.55, rz: 0.95 },
    { x:  3.2, z:  0.2, rx: 1.55, rz: 0.95 },
    { x: -3.2, z: -3.8, rx: 1.55, rz: 0.95 },
    { x:  3.2, z: -3.8, rx: 1.55, rz: 0.95 },
    { x:  0.0, z: -7.8, rx: 2.35, rz: 1.05 }, // Master's desk & master cauldron
    { x: -5.8, z:  6.2, r: 0.65 }, { x:  5.8, z:  6.2, r: 0.65 },
    { x: -5.8, z:  2.2, r: 0.65 }, { x:  5.8, z:  2.2, r: 0.65 },
    { x: -5.8, z: -1.8, r: 0.65 }, { x:  5.8, z: -1.8, r: 0.65 },
    { x: -5.8, z: -5.8, r: 0.65 }, { x:  5.8, z: -5.8, r: 0.65 }
  ];

  var DOOR_STAIRS = { x: 0, z: 10.65 }; // South arched iron-studded door back up to the Grand Staircase!

  var POTION_META = [
    { id: 'emerald',  name: '翡翠澄明剂', en: 'Draught of Clarity',     liquid: '#22c984', glow: '#4df5a8', note: '翠绿荧光，令思绪如泉水般清澈' },
    { id: 'amethyst', name: '紫晶宁神露', en: 'Amethyst Slumber Brew',   liquid: '#8e44ec', glow: '#c48aff', note: '幽紫微光，收束躁动的蒸汽与魔力' },
    { id: 'liquidgold',name:'流金福灵剂', en: 'Liquid Gold Elixir',     liquid: '#e6a822', glow: '#ffe270', note: '如熔金般跳跃，诸事顺遂之药' },
    { id: 'moonmist', name: '月华凝露饮', en: 'Moonmist Infusion',      liquid: '#38a8e8', glow: '#8ae0ff', note: '银蓝雾气盘旋于坩埚之上' },
    { id: 'crimson',  name: '绯红暖阳剂', en: 'Crimson Vitality Tonic', liquid: '#d93848', glow: '#ff7a88', note: '温暖如炉火，驱散地窖寒意' },
    { id: 'starlight',name: '星辉洞察水', en: 'Starlight Essence',      liquid: '#4ad4c8', glow: '#9efcf2', note: '泛着湖底星芒般的青碧色泽' }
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

  /** Build 6 3-step potion recipes from vocabulary cards [{ term, en?, meaning }].
      Each step asks the student to add the right reagent bottle (4 choices, 1 exact match). */
  function buildRecipes(cards, seed) {
    var r = rng(seed || 20261130);
    var valid = (cards || []).filter(function (c) { return c && c.term && (c.meaning || c.en); });
    if (valid.length < 4) {
      valid = WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; });
    }
    var actions = ['投入主材 · 第一味', '文火顺时针搅入 · 第二味', '滴入定色精粹 · 收尾'];
    return POTION_META.map(function (meta, idx) {
      var steps = [];
      for (var s = 0; s < 3; s++) {
        var c = valid[(idx * 3 + s) % valid.length];
        var mode = (idx + s) % 3;
        var prompt, right, pool;
        if (mode === 0 && c.en) {
          prompt = actions[s] + '：请投入写有「' + c.term + '」英文名的药材瓶';
          right = c.en;
          pool = valid.map(function (x) { return x.en || x.meaning; });
        } else if (mode === 1 && c.meaning) {
          prompt = actions[s] + '：哪一瓶药材对应「' + c.meaning + '」？';
          right = c.term;
          pool = valid.map(function (x) { return x.term; });
        } else {
          prompt = actions[s] + '：请选出「' + (c.en || c.term) + '」对应的释义精粹';
          right = c.meaning || c.term;
          pool = valid.map(function (x) { return x.meaning || x.term; });
        }
        var uniq = pool.filter(function (x, i, a) { return x && x !== right && a.indexOf(x) === i; });
        var distractors = shuffle(uniq, r).slice(0, 3);
        var options = shuffle(distractors.concat([right]), r);
        steps.push({ step: s + 1, action: actions[s], prompt: prompt, right: right, options: options, term: c.term });
      }
      return {
        id: meta.id,
        cauldronId: CAULDRONS[idx].id,
        station: CAULDRONS[idx].station,
        name: meta.name,
        en: meta.en,
        liquid: meta.liquid,
        glow: meta.glow,
        note: meta.note,
        steps: steps
      };
    });
  }

  function inside(x, z) {
    if (Math.abs(x) > ROOM.halfX - 0.65 || z < ROOM.minZ + 0.7 || z > ROOM.maxZ - 0.65) return false;
    for (var i = 0; i < SOLIDS.length; i++) {
      var o = SOLIDS[i];
      if (o.r) {
        if (Math.hypot(x - o.x, z - o.z) < o.r + 0.35) return false;
      } else {
        if (Math.abs(x - o.x) < o.rx + 0.35 && Math.abs(z - o.z) < o.rz + 0.35) return false;
      }
    }
    return true;
  }

  function move(st, dx, dz) {
    var nx = st.x + dx, nz = st.z + dz;
    if (inside(nx, nz)) { st.x = nx; st.z = nz; }
    else if (inside(nx, st.z)) { st.x = nx; }
    else if (inside(st.x, nz)) { st.z = nz; }
    return st;
  }

  var api = {
    ROOM: ROOM,
    CAULDRONS: CAULDRONS,
    SOLIDS: SOLIDS,
    DOOR_STAIRS: DOOR_STAIRS,
    POTION_META: POTION_META,
    waterCards: function () { return WATER_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; }); },
    buildRecipes: buildRecipes,
    inside: inside,
    move: move,
    rng: rng
  };

  root.MagicPotionsPlan = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
