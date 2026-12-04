/* School City interiors — the words of the page (zh and en, as the School City has), the choice of language, and the
   learner's look. Pure: no DOM. The page does not load minest-lang.js: the School City passes ?lang=, and a page opened
   on its own falls back to the language the School City last used, then the browser's.
   cleanCharacter and its lists are a copy of little-city/src/school/character.ts, kept in step by a test. */
(function (root, make) { var W = make(); if (typeof module === 'object' && module.exports) module.exports = W; else root.SchoolInteriorWords = W; })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  var LANG_KEY = 'little-city.lang', CHARACTER_KEY = 'lc:school:character:v1', NAME_MAX = 12;
  var UI = {
    title: { zh: '走进学校', en: 'Inside the school' },
    leave: { zh: '离开学校', en: 'Leave the school' },
    close: { zh: '关上', en: 'Close' },
    look: { zh: '看看', en: 'Look' },
    enter: { zh: '进入', en: 'Go to' },
    outside: { zh: '回到学校之城', en: 'Back to School City' },
    closed: { zh: '这扇门今天不开', en: 'This way is closed today' },
    stairsUp: { zh: '楼上不对参观开放', en: 'Upstairs is not part of the visit' },
    representative: { zh: '示意空间：常见的那类房间，不是真实的平面图', en: 'A representative space — a common kind of room, not the real floor plan' },
    historic: { zh: '照公开的历史资料画的', en: 'Drawn from published historic material' },
    sources: { zh: '来源', en: 'Sources' },
    trySkill: { zh: '去练：', en: 'Practise: ' },
    skillHere: { zh: '在学校之城里练：', en: 'Practise in School City: ' },
    found: { zh: '发现 {n}/{all}', en: 'Found {n}/{all}' },
    recenter: { zh: '回到身后', en: 'Re-centre' },
    hint: { zh: '点地面走路 · 拖动转视角 · 走近亮点按 E', en: 'Tap the floor to walk · drag to look · go near a spark and press E' },
    hintTouch: { zh: '左下摇杆走路 · 点地面走过去 · 拖动转视角', en: 'Stick (bottom left) to walk · tap to go · drag to look' },
    stick: { zh: '走路摇杆', en: 'Walking stick' },
    missing: { zh: '这所学校里面还没建好', en: 'This school’s inside is not built yet' },
    noGL: { zh: '这台设备画不出 3D 场景', en: 'This device cannot draw the 3D scene' },
    canvas: { zh: '学校里面的 3D 场景', en: 'A 3D scene inside the school' },
    walkTo: { zh: '走到{x}', en: 'Walk to {x}' }
  };
  function t(lang, key, vars) {
    var e = UI[key], s = e ? (e[lang] || e.en) : key;
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }
  /* zh or en: the ?lang= the School City passes, then its saved choice, then the browser's languages; else en */
  function pickLang(o) {
    o = o || {}; var ok = function (v) { return v === 'zh' || v === 'en'; };
    if (ok(o.param)) return o.param;
    if (ok(o.chosen)) return o.chosen;
    var b = o.browser || []; for (var i = 0; i < b.length; i++) { var base = String(b[i]).toLowerCase().split(/[-_]/)[0]; if (ok(base)) return base; if (base) return 'en'; }
    return 'en';
  }
  function pick(lang, o) { return o ? (o[lang] || o.en || o.zh || '') : ''; }

  /* the learner's look — a copy of character.ts */
  var SKINS = ['#f6d2b4', '#efc29a', '#d9a47a', '#b97f55', '#8d5a3b', '#5f3b27'];
  var HAIRS = ['#2b2320', '#4a3a34', '#7a4b2a', '#c98a3d', '#e8cf8a', '#9a9a9a', '#c0503c', '#5b6bbf'];
  var TOPS = ['#fdfaf3', '#e56b58', '#f2b134', '#7cbf9b', '#6d8ccf', '#9a72c4', '#f4a3bf', '#3a2f2a'];
  var BOTTOMS = ['#5d6f96', '#3a2f2a', '#7a5a3a', '#6f8f5a', '#b04a4a', '#c8b89a'];
  var HAT_COLORS = ['#ffd96e', '#e56b58', '#6d8ccf', '#7cbf9b', '#fdfaf3'];
  var HAIR_STYLES = ['short', 'bob', 'bun', 'long', 'bald'];
  var HATS = ['none', 'cap', 'straw', 'bobble', 'helmet'];
  var DEFAULT_CHARACTER = { name: '', skin: '#f6d2b4', hair: '#4a3a34', hairStyle: 'short', top: '#fdfaf3', bottom: '#5d6f96', dress: false, hat: 'none', hatColor: '#ffd96e' };
  function one(v, list, d) { return typeof v === 'string' && list.indexOf(v) >= 0 ? v : d; }
  function cleanName(v) {
    if (typeof v !== 'string') return '';
    // eslint-disable-next-line no-control-regex
    return Array.from(v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()).slice(0, NAME_MAX).join('');
  }
  function cleanCharacter(v) {
    var o = v && typeof v === 'object' ? v : {}, d = DEFAULT_CHARACTER;
    return { name: cleanName(o.name), skin: one(o.skin, SKINS, d.skin), hair: one(o.hair, HAIRS, d.hair), hairStyle: one(o.hairStyle, HAIR_STYLES, d.hairStyle),
      top: one(o.top, TOPS, d.top), bottom: one(o.bottom, BOTTOMS, d.bottom), dress: o.dress === true, hat: one(o.hat, HATS, d.hat), hatColor: one(o.hatColor, HAT_COLORS, d.hatColor) };
  }
  function readCharacter(store) { try { var raw = store && store.getItem(CHARACTER_KEY); return cleanCharacter(raw ? JSON.parse(raw) : null); } catch (e) { return cleanCharacter(null); } }

  return { UI: UI, t: t, pick: pick, pickLang: pickLang, LANG_KEY: LANG_KEY, CHARACTER_KEY: CHARACTER_KEY, NAME_MAX: NAME_MAX,
    SKINS: SKINS, HAIRS: HAIRS, TOPS: TOPS, BOTTOMS: BOTTOMS, HAT_COLORS: HAT_COLORS, HAIR_STYLES: HAIR_STYLES, HATS: HATS,
    DEFAULT_CHARACTER: DEFAULT_CHARACTER, cleanName: cleanName, cleanCharacter: cleanCharacter, readCharacter: readCharacter };
});
