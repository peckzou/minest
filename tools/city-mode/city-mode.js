/* Minest · City mode (2026-12-01): an island of My World has a little city of its own, built with My World's console.
   A 🏘 City key in the levels console's left column (aside.wf .wf-acts) opens it: the town (school-city/, adapted from
   Little City, MIT: school-city/LICENSE.txt) above or beside, the console — the levels console's own look — with every
   piece, colours, length, undo, turn and zoom. The first time it asks which town to start with.

   The town runs in a frame and keeps nothing itself (little-city/src/app/console.ts is its side of the messages): in
   the app this page runs from the app's files and the town from the web site, so they share no storage. Every change
   comes here at once and is written to IndexedDB (minest-city); to MinestKnowledge ('uv:city:<board>', synced with the
   rest of My World) when the city is left, when the page is hidden, and every half minute while building —
   a MinestKnowledge write stores all of it again. A building can be gone into: its room (city-room/) shows cards of the
   island, bound to one of its lists; the rooms are kept with the town ({ c: town, r: rooms }). Of the two, the newer one opens. 'prev:<board>' is the town that
   the last new one took the place of.

   In the pages by tools/city-mode/patch_city_mode.py. Keys never carry title / aria-label in the levels console: other
   modules find their own keys by those.

   🏛 My World: My World's buildings and the Almanac's, set down whole (little-city/src/minest: they are roles of the town's
   own rules, so Auto and hand-placed pieces make them too). 🎨 Paint: a coat for the whole picture, the season, the weather
   and the hour. ↺ Original: the town as upstream's Little City shows it, and back; nothing of the town changes. */
(function (root) {
  'use strict';
  var KEEP = 'uv:city:', SKILLS = 'uv:city:skills', LANG = 'minest.city.lang', BIG = 60000, SYNC_MS = 30000;

  /* ---- pure (tests/city-mode) */
  function town(x) { return x && typeof x.c === 'string' && x.c && typeof x.at === 'number' && isFinite(x.at) ? { c: x.c, at: x.at, r: rooms(x.r), l: look(x.l), d: decor(x.d) } : null; }
  function decor(d) { return (Array.isArray(d) ? d : []).filter(function (r) { return Array.isArray(r) && (r.length === 6 || r.length === 7) && typeof r[0] === 'string' && /^[\w-]{2,80}$/.test(r[0]) && r.slice(1).every(function (n) { return typeof n === 'number' && isFinite(n); }); }).slice(0, 160); }   // what is set out from the backpack: [model, x, y, z, eighth turns, scale]
  /* the models that answer a search in a category */
  function found(list, kind, cat, q) { q = String(q || '').trim().toLowerCase(); return list.filter(function (m) { return (q || m.k === kind) && (q || !cat || m.c === cat) && (!q || (m.n + ' ' + m.s + ' ' + m.c).toLowerCase().indexOf(q) >= 0); }); }
  function look(l) { var out = {}; ['coat', 'time', 'season', 'weather', 'original'].forEach(function (k) { if (l && typeof l[k] === 'string' && /^[a-z]{2,12}$/.test(l[k])) out[k] = l[k]; }); return out; }   // how the town is painted and lit
  function rooms(r) {   // the rooms of a town, by the cell they were entered from
    var out = {}; if (!r || typeof r !== 'object') return out;
    Object.keys(r).forEach(function (k) {
      var x = r[k]; if (!/^\d+$/.test(k) || !x || typeof x !== 'object') return; var sl = {};
      Object.keys(x.slots && typeof x.slots === 'object' ? x.slots : {}).forEach(function (id) { var e = x.slots[id]; if (/^[blrf]\d{1,2}$/.test(id) && e && typeof e === 'object') sl[id] = { k: String(e.k || ''), ref: typeof e.ref === 'string' ? e.ref : '' }; });
      out[k] = { kind: String(x.kind || 'house'), role: String(x.role || ''), size: /^[sml]$/.test(x.size) ? x.size : 'm', src: typeof x.src === 'string' ? x.src : '', theme: String(x.theme || 'paper'), slots: sl };
      if (typeof x.name === 'string' && x.name) { out[k].name = x.name.slice(0, 80); out[k].zh = String(x.zh || '').slice(0, 80); }
    });
    return out;
  }
  function roomOf(all, b) {   // the room of a building: its first cell's, or any other of its cells' (the building grew or lost a piece)
    if (all[b.cell]) return String(b.cell); var c = (Array.isArray(b.cells) ? b.cells : []).filter(function (x) { return all[x]; })[0]; return c == null ? null : String(c);
  }
  var ROLE = { university: ['University', '大学'], 'high-school': ['High school', '中学'], 'primary-school': ['Primary school', '小学'], kindergarten: ['Kindergarten', '幼儿园'], chapel: ['Music school', '音乐学院'], lighthouse: ['Lighthouse', '灯塔'], windmill: ['Windmill', '风车'], tower: ['Tower', '塔楼'], house: ['House', '房子'], marble: ['Hall', '大理石厅'], shop: ['Shop', '商店'], bakery: ['Bakery', '面包房'], museum: ['Museum', '博物馆'], bank: ['Bank', '银行'], library: ['Library', '图书馆'], cafe: ['Café', '咖啡馆'], cinema: ['Cinema', '电影院'], 'fire-station': ['Fire station', '消防站'], factory: ['Factory', '工厂'], hospital: ['Hospital', '医院'], hotel: ['Hotel', '酒店'], skyscraper: ['Skyscraper', '摩天楼'], 'tea-house': ['Tea house', '茶室'], aquarium: ['Aquarium', '水族馆'], station: ['Railway station', '火车站'], 'blue-dome': ['Blue-domed house', '蓝顶白屋'], pagoda: ['Pagoda', '宝塔'], pyramid: ['Pyramid', '金字塔'] };
  function roomName(x, zh) { if (x.name) return zh && x.zh ? x.zh : x.name; var r = ROLE[x.role] || (x.role ? null : ROLE[x.kind]); return r ? r[zh ? 1 : 0] : x.role ? x.role.charAt(0).toUpperCase() + x.role.slice(1).replace(/-/g, ' ') : ROLE.house[zh ? 1 : 0]; }
  function pic(c) { var v = [c.image, c.img, c.imageUrl, c.thumb, c.cover && (c.cover.url || c.cover.value), typeof c.cover === 'string' ? c.cover : ''].filter(function (u) { return typeof u === 'string' && /^(https?:|data:image\/)/.test(u); })[0]; return v || ''; }
  function plain(s) { return String(s || '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[*_#>`\[\]]+/g, '').replace(/\s+/g, ' ').trim(); }
  function thing(c, ref) { return { ref: ref, t: plain(c.title).slice(0, 80), z: plain(c.titleZh).slice(0, 60), d: plain(c.meaning || c.desc || c.note || c.text).slice(0, 600), img: pic(c) }; }
  /* what can be shown: every column's cards that are things themselves, and every list (a card with a stack) */
  function sources(board, isHeading) {
    var out = [];
    ((board && board.columns) || []).forEach(function (col) {
      var own = [];
      (col.cards || []).forEach(function (c) {
        if (!c || !c.id || (isHeading && isHeading(c.id))) return;
        var st = (c.stack || []).filter(function (i) { return i && i.id && i.title; });
        if (st.length) out.push({ id: 'l:' + c.id, t: plain(c.title).slice(0, 60), things: st.map(function (i) { return thing(i, c.id + '/' + i.id); }) });
        else if (c.title && !(c.stack && c.isList)) own.push(thing(c, c.id));
      });
      if (own.length) out.push({ id: 'c:' + col.id, t: plain(col.title).slice(0, 60), things: own });
    });
    return out;
  }
  function newest(a, b) { a = town(a); b = town(b); return !a ? b : !b ? a : b.at > a.at ? b : a; }
  function shape(w, h, folded) { return folded ? 'fold' : w >= 820 && w > h ? 'side' : 'sheet'; }
  function colour(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c)) ? c : '#888'; }
  function buildings(list) {   // what can be set down in one press
    return (Array.isArray(list) ? list : []).filter(function (b) { return b && /^[a-z][a-z0-9-]*$/.test(b.id); }).map(function (b) { return { id: b.id, name: String(b.name || b.id).slice(0, 40), how: String(b.how || '').slice(0, 300), own: !!b.own, mw: (Array.isArray(b.mw) ? b.mw : []).filter(function (k) { return typeof k === 'string'; }) }; });
  }
  /* the buildings an island of My World has (pieces: [{ k }]) that the town has too: how many of each */
  function fromIsland(list, pieces) {
    var n = {}; (Array.isArray(pieces) ? pieces : []).forEach(function (p) { var k = p && p.k, b = list.filter(function (x) { return x.mw.indexOf(k) >= 0; })[0]; if (b) n[b.id] = (n[b.id] || 0) + 1; });
    return list.filter(function (b) { return n[b.id]; }).map(function (b) { return { b: b, n: n[b.id] }; });
  }
  function drawers(list) {   // what the town says can be held, as plain strings
    return (Array.isArray(list) ? list : []).filter(function (d) { return d && typeof d.id === 'string'; }).map(function (d) {
      return { id: d.id, label: String(d.label || d.id).slice(0, 24), items: (Array.isArray(d.items) ? d.items : []).filter(function (i) { return i && typeof i.id === 'string'; }).map(function (i) {
        return { id: i.id, label: String(i.label || i.id).slice(0, 24), icon: typeof i.icon === 'string' ? i.icon : '' };
      }) };
    });
  }
  if (typeof module === 'object' && module.exports) { module.exports = { look: look, decor: decor, found: found, buildings: buildings, fromIsland: fromIsland, rooms: rooms, roomOf: roomOf, roomName: roomName, sources: sources, plain: plain, town: town, newest: newest, shape: shape, colour: colour, drawers: drawers, KEEP: KEEP }; return; }
  if (root.MinestCityMode) return;

  var R = document.documentElement, HTTP = /^https?:$/.test(location.protocol), SITE = 'https://minest-app.vercel.app/';
  var PAGE = HTTP ? new URL('school-city/index.html', location.href).href : SITE + 'school-city/index.html', ORIGIN = new URL(PAGE).origin;
  var ROOM = HTTP ? new URL('city-room/index.html', location.href).href : SITE + 'city-room/index.html';
  var DI = { build: '🏠', ground: '🧱', nature: '🌳', tools: '🔧', mischief: '💥' };
  var T = {
    city: ['City', '小城'], island: ['Island', '小岛'], neu: ['New', '新建'], undo: ['Undo', '撤销'], redo: ['Redo', '重做'], whole: ['Whole', '全景'], turnl: ['Turn', '左转'], turnr: ['Turn', '右转'],
    zin: ['Closer', '拉近'], zout: ['Further', '拉远'], schools: ['Schools', '学校'], look: ['Look', '浏览'], colour: ['Colour', '颜色'], auto: ['Auto', '自动'], length: ['Length', '长度'], brush: ['Brush', '笔刷'],
    start: ['Start a city on this island', '在这座岛上新建小城'], school: ['School City', '学校之城'], schoolD: ['A town with twelve schools, ready to change', '十二所学校的小镇，可以随意改建'],
    blank: ['Empty island', '空岛'], blankD: ['A new island, all yours to build', '一座新岛，从零开始建'], prev: ['Bring back the last city', '恢复上一座小城'], prevD: ['The one that was here before this', '被现在这座替换掉的那座'],
    sure: ['Press again: it takes the place of the city here (kept, to bring back)', '再按一次：会替换现在的小城（旧的会留着，可恢复）'], loading: ['Drawing the town…', '正在画小城…'], hint: ['Tap the scene to place · drag to turn · pinch to zoom', '点画面放置 · 拖动转视角 · 双指缩放'],
    off: ['The town could not be opened. It needs the internet.', '小城打不开，需要联网。'], again: ['Try again', '再试一次'], bad: ['This town could not be read by this version. It is kept as it is; nothing will be saved over it.', '这个版本读不了这座小城。原样留着，不会被覆盖。'],
    enter: ['Go in', '进屋'], enterD: ['Tap a building in the scene: the little person goes in', '点画面里的一栋楼，小人就走进去'], enterNo: ['No building there', '那里没有楼'], roomsH: ['Rooms', '已有的房间'], cards: ['Cards', '卡片'], list: ['List', '列表'], smart: ['Fill', '一键布展'], theme: ['Room', '装修'], clear: ['Clear', '清空'], out: ['Leave', '出门'], walk: ['Walk', '步行'],
    pick: ['Choose what this building shows', '选这栋楼展出哪个列表'], none: ['No cards on this island yet', '这座岛还没有卡片'], place: ['Tap a place in the room, then a card', '先点房间里的位置，再点一张卡'], empty: ['Empty place', '空展位'], stand: ['Stand', '展架'], remove: ['Take away', '取下'], more: ['More', '更多'], shown: ['shown', '件展出'],
    frame: ['Frame', '画框'], shelf: ['Shelf', '搁板'], banner: ['Banner', '挂轴'], pedestal: ['Pedestal', '展台'], 'case': ['Glass case', '玻璃柜'], easel: ['Easel', '画架'],
    paper: ['Cream', '米色'], mint: ['Mint', '薄荷'], sky: ['Sky', '天蓝'], rose: ['Rose', '玫瑰'], night: ['Night', '夜蓝'], lemon: ['Lemon', '柠檬'], roomHint: ['Tap the floor to walk · drag to look · pinch to zoom', '点地板走动 · 拖动看四周 · 双指缩放'],
    mw: ['My World', 'My World'], mwD: ['Tap the scene to set it down. The pieces are ordinary ones: the same arrangement made by hand, or with Auto, is the same building.', '点画面就放下。用的都是普通方块：自己照样摆，或用 Auto 摆，也会变成同一种建筑。'], mwHere: ['On this island', '这座岛上有的'], mwOwn: ['My World buildings', 'My World 的建筑'], mwLc: ['Almanac buildings', '图鉴里的建筑'], almanac: ['Almanac', '图鉴'], pack: ['Backpack', '背包'], packD: ['Pick one, then tap the scene. Tap what stands there to turn, size, move or take it away.', '选一件，再点画面放下。点已经摆出的可以转、改大小、移动或收回。'], search: ['Search', '搜索'], setOut: ['set out', '件已摆出'], models: ['models', '件模型'], turn: ['Turn', '旋转'], size: ['Size', '大小'], move: ['Move', '移动'], take: ['Take away', '收回'], all: ['All', '全部'],
    nfull: ['No more can be set out here', '这座城摆满了'], nmissing: ['This one could not be loaded', '这件没有加载出来'],
    k_building: ['Buildings', '建筑'], k_object: ['Objects', '物件'], k_fixture: ['Furniture', '家具陈列'], k_diorama: ['Interiors', '室内'], k_subisland: ['Islands', '小岛'], k_world: ['Worlds', '世界'], k_center: ['Centre styles', '中心岛'],
    paint: ['Paint', '画风'], original: ['Original', '原版'], minest: ['Minest', 'Minest 版'], origD: ['Little City as it was made: no coat, no My World or school buildings, its own tools. Your city is unchanged.', 'Little City 原版：没有涂层、没有 My World 和学校建筑，用原作工具栏。你的城市没有变。'], coat: ['Coat', '涂层'], time: ['Time', '时间'], season: ['Season', '季节'], weather: ['Weather', '天气'],
    nlevel: ['It needs level ground', '需要平地'], ntaken: ['Something is in the way', '那里被占了'], noutside: ['No room for it there', '那里放不下'],
    lost: ['The city could not be saved on this device', '小城没能保存到这台设备'],
    land: ['Terrain', '地形'], landD: ['My World\'s terrain tools on the town\'s own land: what stands on it moves with it, and Undo takes it back.', 'My World 的地形工具，改的是小城自己的地面：上面的东西跟着动，撤销可还原。'],
    smart: ['Smart terrain', '智能地形'], smartD: ['hills, a river and a lake in the free land', '在空地上生成山丘、河流和湖'], again2: ['Another landscape', '换一种地貌'], again2D: ['new hills, a new river', '新的山丘和河流'],
    brushH: ['Brush · tap or drag on the town above', '笔刷 · 在上面的画面点或拖'], b_raise: ['Hill', '山丘'], b_lower: ['Lower', '降低'], b_river: ['River', '河流'], b_lake: ['Lake', '湖泊'], b_erase: ['Flatten', '铲平'],
    moreL: ['More land', '扩充土地'], ring: ['A ring all round', '四周扩一圈'], ringD: ['one column of new land on every shore', '每条海岸往外长出一格新地'], dbl: ['Double the land', '土地翻倍'], dblD: ['rings all round until there is twice the ground', '一圈圈往外扩，直到地面翻倍'],
    walk: ['Walk', '漫步'], walkD: ['Tap the ground: the little person walks there. Tap a building: it walks to the door and goes in, to what is on display there. Places it passes are found.', '点地面，小人就走过去；点一栋楼，小人走到门口进去，看里面陈列的东西。路过的地点会被发现。'],
    follow: ['Follow', '跟随'], here: ['Put here', '放到这里'], hereD: ['in the middle of the picture', '画面正中'], find: ['Find', '找小人'], placesH: ['Places found', '已发现地点'], nwalk: ['The little person cannot stand there', '小人站不到那里'],
    nedge: ['No more room: this is the edge of the map', '扩不了了：已到地图边缘'], nfree: ['No free land for hills or water. More land first', '没有空地造山造水，先扩充土地']
  };
  var S = null, mem = {}, lang = 'en';
  try { lang = localStorage.getItem(LANG) === 'zh' ? 'zh' : 'en'; } catch (e) {}
  function t(k) { return T[k][lang === 'zh' ? 1 : 0]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(m) { try { GlassUI.toast(m); } catch (e) {} }
  function hap() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function KN() { return window.MinestKnowledge || null; }
  function bidNow() {
    var b = null; try { b = window.MinestDuoWorld && MinestDuoWorld.board ? MinestDuoWorld.board() : null; } catch (e) {}
    return b && !/^tile:/.test(b) ? b : null;
  }
  function titleOf(bid) { try { var b = (MinestAI.boards() || []).filter(function (x) { return x.id === bid; })[0]; return b ? String(b.title || '').replace(/^my\s+/i, '') : t('island'); } catch (e) { return t('island'); } }

  /* ---- keeping */
  var dbP = null;
  function db() {
    return dbP || (dbP = new Promise(function (res, rej) {
      var q = indexedDB.open('minest-city', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('towns'); };
      q.onsuccess = function () { res(q.result); }; q.onerror = function () { dbP = null; rej(q.error); };
    }));
  }
  function idb(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var tx = d.transaction('towns', mode), r = fn(tx.objectStore('towns')); tx.oncomplete = function () { res(r && r.result); }; tx.onerror = tx.onabort = function () { rej(tx.error); }; }); }); }
  function idbGet(k) { return idb('readonly', function (s) { return s.get(k); }).catch(function () { return null; }); }
  function idbPut(k, v) { return idb('readwrite', function (s) { return s.put(v, k); }); }
  function knGet(k) { try { return KN() ? KN().get(k) : null; } catch (e) { return null; } }
  function knSet(k, v) { try { if (KN()) KN().set(k, v, true); return !!KN(); } catch (e) { return false; } }
  function load(bid) { return idbGet(bid).then(function (local) { return newest(newest(mem[bid], local), knGet(KEEP + bid)); }); }
  function keep(s, code) {
    var v = { c: code, at: Date.now(), r: s.rooms || {}, l: s.look || {}, d: s.decor || [] }; mem[s.bid] = v; s.code = code; s.dirty = true;
    idbPut(s.bid, v).catch(function () { if (!s.told) { s.told = true; if (!KN()) toast(t('lost')); } });
    if (!s.timer) s.timer = setTimeout(function () { s.timer = 0; sync(s); }, SYNC_MS);
  }
  function sync(s) { if (!s || !s.dirty) return; var v = mem[s.bid]; if (!v || JSON.stringify(v).length > BIG) return; if (knSet(KEEP + s.bid, v)) s.dirty = false; }
  function keepPrev(bid, code, r, l, d) { if (code) idbPut('prev:' + bid, { c: code, at: Date.now(), r: r || {}, l: l || {}, d: d || [] }).catch(function () {}); }
  function keepRooms(s) { var v = town(mem[s.bid]); keep(s, (v && v.c) || s.code); }

  /* ---- the look: the levels console's own (tools/live-perf/world_fold.css) */
  function css() {
    if (document.getElementById('mn-cty-css')) return;
    var st = document.createElement('style'); st.id = 'mn-cty-css';
    var F = 'var(--pc-font,system-ui)';
    st.textContent = [
      '#mn-cty{position:fixed;inset:0;z-index:2147483570;display:grid;background:#f2ede3;color:#fff;font-family:' + F + ';-webkit-user-select:none;user-select:none;touch-action:manipulation}',
      '#mn-cty[data-shape=fold]{grid-template-rows:minmax(0,1fr) 50%}',
      '#mn-cty[data-shape=sheet]{grid-template-rows:minmax(0,1fr) min(392px,50%)}',
      '#mn-cty[data-shape=side]{grid-template-columns:minmax(0,1fr) 372px}',
      '#mn-cty[data-mini]{grid-template-rows:minmax(0,1fr) auto!important}#mn-cty[data-mini][data-shape=side]{grid-template-columns:minmax(0,1fr)!important}#mn-cty[data-mini] .ct-main{display:none!important}',
      '#mn-cty[data-plain] .ct{padding-top:6px}#mn-cty .ct-h .on{background:#f2c13d;color:#1b1b1b}','#mn-cty .ct-scene{position:relative;min-width:0;min-height:0;overflow:hidden}#mn-cty iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}',
      '#mn-cty .ct-wait{position:absolute;inset:0;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;background:#f2ede3;color:#3a2f2a;font:700 15px/1.4 ' + F + ';text-align:center;padding:20px}#mn-cty .ct-wait[hidden]{display:none}',
      '#mn-cty .ct{min-width:0;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:#3b3b3b;border-top:3px solid #000;box-shadow:0 -4px 0 #5a5a5a inset;overflow:hidden}',
      '#mn-cty[data-shape=side] .ct{border-top:0;border-left:3px solid #000;padding-top:calc(8px + env(safe-area-inset-top))}',
      '#mn-cty button{font-family:inherit;cursor:pointer;border:2px solid #000;border-radius:0;background:#4a4a4a;color:#fff;margin:0;-webkit-tap-highlight-color:transparent}#mn-cty button:disabled{opacity:.4;cursor:default}',
      '#mn-cty button:focus-visible{outline:3px solid #f2c13d;outline-offset:-1px}',
      '#mn-cty .ct-h{flex:none;display:flex;align-items:center;gap:6px}#mn-cty .ct-h nav{flex:1;min-width:0;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}',
      '#mn-cty .ct-h button{flex:none;min-width:44px;height:44px;padding:0 10px;font:800 13px/1 ' + F + '}#mn-cty .ct-h .up,#mn-cty .ct-h .x{background:#5a5a5a;box-shadow:0 3px 0 #000;font-size:20px}#mn-cty .ct-h nav button{flex:0 1 auto;min-width:56px;max-width:170px;overflow:hidden;text-overflow:ellipsis}#mn-cty .ct-h nav .on{flex:0 2 auto;min-width:84px;text-align:left}#mn-cty .ct-h nav{flex:1 1 0}#mn-cty .ct-h nav .on{background:#f2c13d;color:#1b1b1b}',
      '#mn-cty .ct-main{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:76px minmax(0,1fr) 76px;gap:8px}',
      '#mn-cty .ct-col{display:flex;flex-direction:column;gap:6px;min-height:0;overflow-y:auto;scrollbar-width:none}#mn-cty .ct-col.two{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(44px,1fr)}',
      '#mn-cty .ct-col button{flex:1 1 0;min-height:44px;max-height:74px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:3px 2px;box-shadow:inset 0 -3px 0 #0005,inset 0 2px 0 #ffffff26;font:800 10.5px/1.1 ' + F + ';text-align:center;min-width:0}',
      '#mn-cty .ct-col i{font-style:normal;font-size:19px;line-height:1}#mn-cty .ct-acts .on{background:#3c8527;box-shadow:0 0 0 2px #f2c13d inset}',
      '#mn-cty .ct-c{min-width:0;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:8px;padding:2px 2px 6px;scrollbar-width:thin}',
      '#mn-cty .ct-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:6px}#mn-cty .ct-grid button{min-height:68px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 2px;background:#ece4d4;color:#3a2f2a;font:800 11px/1.1 ' + F + '}#mn-cty .ct-grid img{width:34px;height:34px;display:block;pointer-events:none}#mn-cty .ct-grid .on{background:#ffe08a;box-shadow:0 0 0 3px #f2c13d}',
      '#mn-cty .ct-grid.ct-mw{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}#mn-cty .ct-grid img.wide{width:88px;height:66px}',
      '#mn-cty .ct-c>*{flex:none}#mn-cty .ct-bp i{width:72px;height:72px;background-size:720px 720px;display:block}#mn-cty .ct-bp span{max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#mn-cty .ct-grid.ct-bp{grid-template-columns:repeat(auto-fill,minmax(88px,1fr))}#mn-cty input[type=search]{flex:1;min-width:120px;height:44px;box-sizing:border-box;padding:0 10px;border:2px solid #000;border-radius:0;background:#262626;color:#fff;font:700 16px/1 ' + F + ';-webkit-user-select:text;user-select:text}#mn-cty .ct-row .no{background:#8a2c2c}#mn-cty .ct-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}#mn-cty .ct-chips button{flex:none;white-space:nowrap}#mn-cty .ct-chips .on{background:#3c8527}',
      '#mn-cty .ct-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#mn-cty .ct-row b{font:900 11px/1 ' + F + ';color:#f2c13d;min-width:44px}#mn-cty .ct-row button{min-width:44px;height:44px;padding:0 10px;font:800 13px/1 ' + F + '}#mn-cty .ct-row .sw{min-width:44px;padding:0}#mn-cty .ct-row .on{box-shadow:0 0 0 3px #f2c13d}#mn-cty .ct-row output{min-width:28px;text-align:center;font:900 15px/1 ' + F + '}',
      '#mn-cty .ct-new{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}#mn-cty .ct-new button{min-height:72px;padding:8px 10px;text-align:left;font:700 12px/1.3 ' + F + '}#mn-cty .ct-new button b{display:block;font:900 15px/1.2 ' + F + '}#mn-cty .ct-new button.sure{background:#8a2c2c}#mn-cty .ct-new .main{background:#3c8527}',
      '#mn-cty .ct-scene .ct-room{z-index:1}#mn-cty .ct-wait{z-index:2}',
      '#mn-cty .ct-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px}#mn-cty .ct-cards button{min-height:48px;padding:5px 8px;font:700 12px/1.2 ' + F + ';text-align:left;overflow:hidden}#mn-cty .ct-cards .on{background:#3c8527}',
      '#mn-cty .ct-read{background:#2b2b2b;border:2px solid #f2c13d;padding:8px 10px;display:flex;flex-direction:column;gap:6px}#mn-cty .ct-read>b{font:900 15px/1.2 ' + F + '}#mn-cty .ct-read p{margin:0;font:500 13px/1.45 ' + F + ';max-height:8.7em;overflow:auto}#mn-cty .ct-menu .on{background:#2e4a7a;box-shadow:0 0 0 2px #f2c13d inset}',
      '#mn-cty h4{margin:2px 0 0;font:900 12px/1.2 ' + F + ';color:#f2c13d}#mn-cty .ct-hint{margin:0;color:#cfcfcf;font:600 12px/1.35 ' + F + '}',
      'html.mn-cty-on{overflow:hidden}html' + new Array(13).join('.mn-cty-on') + ' body .mn-bdock.mn-bdock.mn-bdock,html.mn-cty-on #minest-mini-pet-p0{display:none!important}'   /* the Dock (its system keys too) insists on being shown in My World */
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---- the console */
  function isOriginal(s) { return !!(s.look && s.look.original === 'on'); }
  function key(act, icon, label, off, extra) { return '<button type="button" data-ct="' + act + '"' + (off ? ' disabled' : '') + (extra || '') + '><i aria-hidden="true">' + icon + '</i><span>' + esc(label) + '</span></button>'; }
  function draw() {
    var s = S; if (!s) return; var st = s.state, on = !!st && !s.choosing;
    s.el.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : 'en');
    s.head.innerHTML = '<button type="button" class="up" data-ct="' + (s.room ? 'out' : 'close') + '" aria-label="' + esc(t(s.room ? 'city' : 'island')) + '">‹</button><nav><button type="button" data-ct="close">🏝 ' + esc(s.title) + '</button><button type="button"' + (s.room ? '' : ' class="on"') + ' data-ct="' + (s.room ? 'out' : 'pieces') + '">🏘 ' + esc(t('city')) + '</button>' + (s.room ? '<button type="button" class="on" data-ct="tab:cards">🚪 ' + esc(roomName(s.room.x, lang === 'zh')) + '</button>' : '') + '</nav>' +
      (isOriginal(s) ? '<button type="button" class="on" data-ct="original">✦ ' + esc(t('minest')) + '</button>' : '') + '<button type="button" data-ct="lang" lang="' + (lang === 'zh' ? 'en' : 'zh-Hans') + '">' + (lang === 'zh' ? 'EN' : '中文') + '</button><button type="button" class="x" data-ct="mini" aria-expanded="' + !s.mini + '" aria-label="Console">' + (s.mini ? '▴' : '▾') + '</button>';
    if (s.room) return drawRoom(s);
    if (isOriginal(s)) { s.el.setAttribute('data-plain', ''); } else s.el.removeAttribute('data-plain');
    var acts = s.drawers.map(function (d) { return key('drawer:' + d.id, DI[d.id] || '▫', d.label, !st, on && !st.entering && !st.walking && !s.mw && !s.pack && !s.paint && !s.land && st.drawer === d.id ? ' class="on"' : ''); }).join('') + key('mw', '🏛', t('mw'), !st, on && s.mw ? ' class="on"' : '') + key('pack', '🎒', t('pack'), !st, on && s.pack ? ' class="on"' : '') + key('paint', '🎨', t('paint'), !st, on && s.paint ? ' class="on"' : '') + key('land', '⛰', t('land'), !st, on && s.land ? ' class="on"' : '') + (st && st.walking !== null && st.walking !== undefined ? key('walk', '🚶', t('walk'), !st, on && st.walking ? ' class="on"' : '') : '') + key('enter', '🚪', t('enter'), !st, on && st.entering ? ' class="on"' : '') + key('new', '＋', t('neu'), false, s.choosing ? ' class="on"' : '');
    var menu = key('undo', '↶', t('undo'), !on || !st.canUndo) + key('redo', '↷', t('redo'), !on || !st.canRedo) + key('turn:-1', '⟲', t('turnl'), !on) + key('turn:1', '⟳', t('turnr'), !on) + key('zoom:1', '＋', t('zin'), !on) + key('zoom:-1', '－', t('zout'), !on) + key('home', '⛶', t('whole'), !on) + key('schools', '🏫', t('schools'), !on) + key('almanac', '📖', t('almanac'), !on) + key('original', '↺', t('original'), !on);
    set(s.acts, acts); set(s.menu, menu); set(s.center, s.choosing ? chooser(s) : on ? (st.entering ? doors(s) : s.pack ? pack(s) : s.mw ? shelf(s) : s.paint ? paints(s) : s.land ? lands(s) : st.walking ? walker(s) : pieces(s)) : '<p class="ct-hint">' + esc(t('loading')) + '</p>');
    fit();
  }
  function set(el, html) { var f = document.activeElement; if (el.__h === html || (f && el.contains(f) && f.hasAttribute('data-ct-q') && S && S.pack && S.state && !S.state.chosen)) return;   // the search box keeps its focus
    var y = el.scrollTop; el.innerHTML = el.__h = html; el.scrollTop = y; }
  function pieces(s) {
    var st = s.state, d = s.drawers.filter(function (x) { return x.id === st.drawer; })[0] || { items: [] };
    var h = '<div class="ct-grid">' + d.items.map(function (i) { var held = !st.idle && st.item === i.id; return '<button type="button" data-ct="select:' + esc(i.id) + '" aria-pressed="' + held + '"' + (held ? ' class="on"' : '') + '>' + (i.icon ? '<img alt="" src="data:image/svg+xml,' + encodeURIComponent(i.icon) + '">' : '') + '<span>' + esc(i.label) + '</span></button>'; }).join('') +
      '<button type="button" data-ct="idle" aria-pressed="' + !!st.idle + '"' + (st.idle ? ' class="on"' : '') + '><i style="font-style:normal;font-size:24px">👁</i><span>' + esc(t('look')) + '</span></button></div>';
    if (st.length != null && !st.idle) h += '<div class="ct-row"><b>' + esc(t(/^(raise|dig|level)$/.test(st.item) ? 'brush' : 'length')) + '</b><button type="button" data-ct="length:-1"' + (st.length <= 1 ? ' disabled' : '') + '>−</button><output>' + (+st.length || 1) + '</output><button type="button" data-ct="length:1"' + (st.length >= st.maxLength ? ' disabled' : '') + '>＋</button></div>';
    if (!st.idle && (st.drawer === 'build' || st.item === 'paint')) h += '<div class="ct-row"><b>' + esc(t('colour')) + '</b><button type="button" data-ct="swatch:auto"' + (st.swatch === 'auto' ? ' class="on"' : '') + '>' + esc(t('auto')) + '</button>' + (Array.isArray(st.colors) ? st.colors : []).map(function (c, i) { return '<button type="button" class="sw' + (st.swatch === i ? ' on' : '') + '" data-ct="swatch:' + i + '" aria-label="' + esc(t('colour')) + ' ' + (i + 1) + '" style="background:' + colour(c) + '"></button>'; }).join('') + '</div>';
    return h + '<p class="ct-hint">' + esc(t('hint')) + '</p>';
  }
  function pieceList() { try { var st = MinestDisplay.state(); var p = st && st.pc; return Array.isArray(p) ? p : p ? Object.keys(p).map(function (k) { return p[k]; }) : []; } catch (e) { return []; } }
  function shelf(s) {
    var st = s.state, A = new URL('guide/', PAGE).href;
    function card(b, n) { return '<button type="button" data-ct="stamp:' + b.id + '" title="' + esc(b.how) + '"' + (st.stamping === b.id ? ' class="on"' : '') + '><img class="wide" alt="" loading="lazy" src="' + A + b.id + '.webp"><span>' + esc(b.name) + (n ? ' ×' + n : '') + '</span></button>'; }
    function group(h, L) { return L.length ? '<h4>' + esc(h) + '</h4><div class="ct-grid ct-mw">' + L.join('') + '</div>' : ''; }
    var held = s.buildings.filter(function (b) { return b.id === st.stamping; })[0];
    return '<p class="ct-hint">' + esc(held ? held.name + ' · ' + held.how : t('mwD')) + '</p>' + group(t('mwHere'), fromIsland(s.buildings, s.pieces).map(function (x) { return card(x.b, x.n); })) +
      group(t('mwOwn'), s.buildings.filter(function (b) { return b.own; }).map(function (b) { return card(b); })) + group(t('mwLc'), s.buildings.filter(function (b) { return !b.own; }).map(function (b) { return card(b); }));
  }
  var SKYW = { run: ['Running', '流动'], auto: ['Auto', '自动'], dawn: ['Dawn', '黎明'], day: ['Day', '白天'], dusk: ['Dusk', '黄昏'], night: ['Night', '夜晚'], spring: ['Spring', '春'], summer: ['Summer', '夏'], autumn: ['Autumn', '秋'], winter: ['Winter', '冬'], festival: ['Festival', '节庆'], clear: ['Clear', '晴'], cloudy: ['Cloudy', '多云'], wind: ['Wind', '风'], fog: ['Mist', '雾'], rain: ['Rain', '雨'], storm: ['Storm', '雷雨'], snow: ['Snow', '雪'] };
  function paints(s) {
    var st = s.state, zh = lang === 'zh';
    return '<h4>' + esc(t('coat')) + '</h4><div class="ct-row">' + s.coats.map(function (c) { return '<button type="button" data-ct="look:coat=' + c.id + '"' + (st.coat === c.id ? ' class="on"' : '') + '>' + esc(zh ? c.zh : c.name) + '</button>'; }).join('') + '</div>' +
      ['season', 'weather', 'time'].map(function (w) { return '<h4>' + esc(t(w)) + '</h4><div class="ct-row">' + (s.sky[w] || []).map(function (v) { var n = SKYW[v] || [v, v]; return '<button type="button" data-ct="look:' + w + '=' + v + '"' + (st.sky && st.sky[w] === v ? ' class="on"' : '') + '>' + esc(n[zh ? 1 : 0]) + '</button>'; }).join('') + '</div>'; }).join('');
  }
  /* 🚶 Walk: the little person explores the town (little-city/src/ui/console-keys.ts setWalking) */
  function walker(s) {
    var st = s.state || {}, pl = st.places;
    return '<p class="ct-hint">' + esc(t('walkD')) + '</p><div class="ct-row"><button type="button" data-ct="hw:follow" aria-pressed="' + !!st.follow + '"' + (st.follow ? ' class="on"' : '') + '>👁 ' + esc(t('follow')) + '</button><button type="button" data-ct="hw:here">📍 ' + esc(t('here')) + '</button><button type="button" data-ct="hw:find">🔎 ' + esc(t('find')) + '</button></div>' +
      (pl ? '<h4>' + esc(t('placesH')) + '</h4><div class="ct-row"><b>' + pl[0] + ' / ' + pl[1] + '</b><button type="button" data-ct="schools">🏫 ' + esc(t('schools')) + '</button></div>' : '');
  }
  /* ⛰ Terrain: My World's terrain panel (iPhoneDuo.html terrPanel), working the town's land (little-city/src/minest/landscape.ts) */
  var BRUSHES = [['raise', '⛰'], ['lower', '⛏'], ['river', '〰'], ['lake', '💧'], ['erase', '▭']];
  function lands(s) {
    var st = s.state || {};
    function card(k, d, act) { return '<button type="button" data-ct="' + act + '"><b>' + esc(t(k)) + '</b>' + esc(t(d)) + '</button>'; }
    return '<p class="ct-hint">' + esc(t('landD')) + '</p><div class="ct-new">' + card('smart', 'smartD', 'tp:smart') + card('again2', 'again2D', 'tp:again') + '</div>' +
      '<h4>' + esc(t('brushH')) + '</h4><div class="ct-row ct-brush">' + BRUSHES.map(function (b) { return '<button type="button" data-ct="tb:' + b[0] + '"' + (st.terrain === b[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + b[1] + ' ' + esc(t('b_' + b[0])) + '</button>'; }).join('') + '</div>' +
      (st.terrain && st.length != null ? '<div class="ct-row"><b>' + esc(t('brush')) + '</b><button type="button" data-ct="length:-1"' + (st.length <= 1 ? ' disabled' : '') + '>−</button><b>' + st.length + '</b><button type="button" data-ct="length:1"' + (st.length >= st.maxLength ? ' disabled' : '') + '>＋</button></div>' : '') +
      '<h4>' + esc(t('moreL')) + '</h4><div class="ct-new">' + card('ring', 'ringD', 'tp:ring') + card('dbl', 'dblD', 'tp:double') + '</div>';
  }
  var KINDS = ['building', 'object', 'fixture', 'diorama', 'subisland', 'world', 'center'];
  function packRes(s) {
    var p = s.pk, L = found(s.models, p.kind, p.cat, p.q), n = p.page * 48, A = new URL('models/sheets/', PAGE).href, st = s.state || {};
    return (L.length ? '<div class="ct-grid ct-bp">' + L.slice(0, n).map(function (m) { var i = m.i, x = i % 10, y = Math.floor(i % 100 / 10); return '<button type="button" data-ct="set:' + esc(m.id) + '"' + (st.setting === m.id ? ' class="on"' : '') + '><i style="background-image:url(' + A + Math.floor(i / 100) + '.webp);background-position:' + (-x * 72) + 'px ' + (-y * 72) + 'px"></i><span>' + esc(lang === 'zh' && m.z ? m.z : m.n) + '</span></button>'; }).join('') + '</div>' : '<p class="ct-hint">—</p>') + (L.length > n ? '<div class="ct-row"><button type="button" data-ct="packmore">' + esc(t('more')) + ' · ' + (L.length - n) + '</button></div>' : '');
  }
  function pack(s) {
    var p = s.pk, st = s.state, c = st.chosen, h = '';
    if (c) { var m = s.models.filter(function (x) { return x.id === c.id; })[0] || { n: c.id };
      h += '<div class="ct-read"><b>' + esc(lang === 'zh' && m.z ? m.z : m.n) + '</b><div class="ct-row"><b>' + esc(t('turn')) + '</b><button type="button" data-ct="chosen:turn=-1">⟲</button><button type="button" data-ct="chosen:turn=1">⟳</button><b>' + esc(t('size')) + '</b><button type="button" data-ct="chosen:size=-1"' + (c.s <= .5 ? ' disabled' : '') + '>−</button><output>' + c.s + '×</output><button type="button" data-ct="chosen:size=1"' + (c.s >= 3 ? ' disabled' : '') + '>＋</button></div><div class="ct-row"><b>' + esc(t('move')) + '</b><button type="button" data-ct="chosen:move=-1,0">←</button><button type="button" data-ct="chosen:move=0,-1">↑</button><button type="button" data-ct="chosen:move=0,1">↓</button><button type="button" data-ct="chosen:move=1,0">→</button><button type="button" class="no" data-ct="chosen:remove=0">' + esc(t('take')) + '</button></div></div>'; }
    h += '<p class="ct-hint">' + esc(t('packD')) + ' · ' + (st.decor || 0) + ' ' + esc(t('setOut')) + ' · ' + s.models.length + ' ' + esc(t('models')) + '</p>';
    h += '<div class="ct-row"><input type="search" data-ct-q placeholder="' + esc(t('search')) + '" aria-label="' + esc(t('search')) + '" value="' + esc(p.q) + '"></div><div class="ct-row ct-chips">' + KINDS.map(function (k) { return '<button type="button" data-ct="kind1:' + k + '"' + (!p.q && p.kind === k ? ' class="on"' : '') + '>' + esc(t('k_' + k)) + '</button>'; }).join('') + '</div>';
    var cats = []; s.models.forEach(function (m) { if (m.k === p.kind && m.c && cats.indexOf(m.c) < 0) cats.push(m.c); });
    if (!p.q && cats.length > 1 && cats.length <= 24) h += '<div class="ct-row ct-chips">' + ['<button type="button" data-ct="cat1:"' + (p.cat ? '' : ' class="on"') + '>' + esc(t('all')) + '</button>'].concat(cats.map(function (c) { return '<button type="button" data-ct="cat1:' + esc(c) + '"' + (p.cat === c ? ' class="on"' : '') + '>' + esc(c) + '</button>'; })).join('') + '</div>';
    return h + '<div data-ct-res>' + packRes(s) + '</div>';
  }
  function doors(s) {
    var L = Object.keys(s.rooms || {});
    return '<h4>🚪 ' + esc(t('enterD')) + '</h4>' + (L.length ? '<h4>' + esc(t('roomsH')) + '</h4><div class="ct-new">' + L.map(function (k) { var x = s.rooms[k], n = Object.keys(x.slots).filter(function (i) { return x.slots[i].ref; }).length, src = srcOf(s, x.src); return '<button type="button" data-ct="goin:' + k + '"><b>' + esc(roomName(x, lang === 'zh')) + '</b>' + esc((src ? src.t + ' · ' : '') + n + ' ' + t('shown')) + '</button>'; }).join('') + '</div>' : '');
  }
  function chooser(s) {
    function card(k, d, act, cls) { var sure = s.sure === act; return '<button type="button" data-ct="' + act + '" class="' + (sure ? 'sure' : cls || '') + '"><b>' + esc(t(k)) + '</b>' + esc(sure ? t('sure') : t(d)) + '</button>'; }
    return '<h4>' + esc(t('start')) + '</h4><div class="ct-new">' + card('school', 'schoolD', 'start:school', 'main') + card('blank', 'blankD', 'start:island') + (s.prev ? card('prev', 'prevD', 'start:prev') : '') + '</div>';
  }
  /* ---- a room */
  function board(s) { try { return (MinestAI.boards() || []).filter(function (b) { return b.id === s.bid; })[0] || null; } catch (e) { return null; } }
  function srcs(s) { if (!s.srcs) { var K = KN(); s.srcs = sources(board(s), K && K.isHeading ? function (id) { return K.isHeading(id); } : null); s.byRef = {}; s.srcs.forEach(function (q) { q.things.forEach(function (x) { s.byRef[x.ref] = x; }); }); } return s.srcs; }
  function srcOf(s, id) { return srcs(s).filter(function (q) { return q.id === id; })[0] || null; }
  function cardOf(s, ref) { srcs(s); return ref ? s.byRef[ref] || null : null; }
  var SLOTS = { s: [3, 1, [3]], m: [4, 2, [2, 2]], l: [5, 3, [4, 3]] };   // city-room/plan.js (a test keeps the two in step)
  function slotIds(size) { var d = SLOTS[size], out = [], i; for (i = 0; i < d[0]; i++) out.push('b' + i); for (i = 0; i < d[1]; i++) out.push('l' + i, 'r' + i); d[2].forEach(function (n, r) { for (var k = 0; k < n; k++) out.push('f' + r + k); }); return out; }
  function kindsOf(id) { return id.charAt(0) === 'f' ? ['pedestal', 'case', 'easel'] : ['frame', 'shelf', 'banner']; }
  function rpost(s, m) { try { s.room.frame.contentWindow.postMessage(Object.assign({ type: 'minest-room' }, m), ORIGIN); } catch (e) {} }
  function rsend(s) {
    var r = s.room, x = r.x, sl = {}; slotIds(x.size).forEach(function (id) { var e = x.slots[id]; if (!e) return; var c = cardOf(s, e.ref); sl[id] = { k: e.k, card: c ? { t: c.t, z: c.z, d: c.d.slice(0, 160), img: c.img } : null }; });
    var src = srcOf(s, x.src); rpost(s, { op: 'room', name: roomName(x, lang === 'zh') + (src ? ' · ' + src.t : ''), size: x.size, theme: x.theme, lang: lang, css: (s.coats.filter(function (c) { return s.state && c.id === s.state.coat; })[0] || {}).css || '', slots: sl });
  }
  function enterRoom(s, b) {   // b: a building, or { key } of a room there is
    var k = b.key || roomOf(s.rooms, b), x = k != null ? s.rooms[k] : null;
    if (!x) { k = String(b.cell); x = s.rooms[k] = { kind: String(b.kind || 'house'), role: String(b.role || ''), size: '', src: '', theme: 'paper', slots: {} }; }
    if (b.columns) { x.size = b.columns <= 2 ? 's' : b.columns <= 6 ? 'm' : 'l'; x.kind = String(b.kind || x.kind); x.role = String(b.role || ''); if (b.name) { x.name = String(b.name).slice(0, 80); x.zh = String(b.zh || '').slice(0, 80); } }
    s.srcs = null; doIt('enter', { on: false });
    var f = document.createElement('iframe'); f.title = roomName(x, lang === 'zh'); f.className = 'ct-room';
    var go = function () { if (S !== s || !s.room || s.room.frame !== f) return; f.src = ROOM; s.scene.appendChild(f); s.scene.appendChild(s.wait); };
    s.room = { k: k, x: x, frame: f, tab: x.src ? 'cards' : 'list', slot: null, undo: [], redo: [], page: 1, mode: 'whole' };
    setTimeout(go, b.key ? 0 : 750);   // the town's camera goes up to the door first
    draw();
  }
  function leaveRoom(s) { var r = s.room; if (!r) return; s.room = null; r.frame.remove(); doIt('rest', { on: false }); doIt('home'); if (r.langTo && s.state && s.state.lang !== lang) doIt('lang', { lang: lang }); if (!Object.keys(r.x.slots).length && !r.x.src) delete s.rooms[r.k]; draw(); }
  function change(s, fn) { var r = s.room, was = JSON.stringify(r.x); fn(r.x); if (JSON.stringify(r.x) === was) return; r.undo.push(was); if (r.undo.length > 40) r.undo.shift(); r.redo = []; keepRooms(s); rsend(s); draw(); }
  function step(s, a, b) { var r = s.room, v = a.pop(); if (!v) return; b.push(JSON.stringify(r.x)); r.x = s.rooms[r.k] = JSON.parse(v); keepRooms(s); rsend(s); draw(); }
  function at(x, ref) { return Object.keys(x.slots).filter(function (id) { return x.slots[id].ref === ref && slotIds(x.size).indexOf(id) >= 0; })[0] || null; }
  function free(x, s) { return slotIds(x.size).filter(function (id) { return !x.slots[id] || !cardOf(s, x.slots[id].ref); }); }
  function put(x, id, ref) { x.slots[id] = { k: (x.slots[id] && x.slots[id].k) || kindsOf(id)[0], ref: ref }; }
  function choose(s, id) { s.room.slot = id; s.room.tab = 'cards'; rpost(s, { op: 'select', slot: id }); draw(); }
  function roomAct(s, a, v) {
    var r = s.room, x = r.x;
    if (a === 'out') return rpost(s, { op: 'leave' }), r.ready ? undefined : leaveRoom(s);
    if (a === 'tab') { r.tab = v; r.page = 1; return draw(); }
    if (a === 'src') return change(s, function (q) { q.src = v; }), r.tab = 'cards', r.page = 1, draw();
    if (a === 'theme') return change(s, function (q) { q.theme = v; });
    if (a === 'pick') {
      var on = at(x, v); if (on && on !== r.slot) { if (r.slot) return change(s, function (q) { var was = q.slots[r.slot] && q.slots[r.slot].ref; put(q, r.slot, v); put(q, on, was || ''); }); choose(s, on); return rpost(s, { op: 'go', slot: on }); }
      var to = r.slot || free(x, s)[0]; if (!to) return; change(s, function (q) { put(q, to, v); }); r.slot = r.slot ? (free(x, s)[0] || null) : null; rpost(s, { op: 'select', slot: r.slot }); return draw();
    }
    if (a === 'kind') return r.slot && change(s, function (q) { var L = kindsOf(r.slot), e = q.slots[r.slot] || { k: L[0], ref: '' }; q.slots[r.slot] = { k: v, ref: e.ref }; });
    if (a === 'remove') return r.slot && change(s, function (q) { delete q.slots[r.slot]; });
    if (a === 'clear') return change(s, function (q) { q.slots = {}; });
    if (a === 'smart') { var src = srcOf(s, x.src); if (!src) { r.tab = 'list'; return draw(); } return change(s, function (q) { var L = src.things.filter(function (c) { return !at(q, c.ref); }); L.sort(function (m, n) { return (n.img ? 1 : 0) - (m.img ? 1 : 0); }); free(q, s).forEach(function (id, i) { if (L[i]) put(q, id, L[i].ref); }); }), r.tab = 'cards', draw(); }
    if (a === 'more') { r.page++; return draw(); }
    if (a === 'undo') return step(s, r.undo, r.redo);
    if (a === 'redo') return step(s, r.redo, r.undo);
    if (a === 'walk') { r.mode = r.mode === 'walk' ? 'whole' : 'walk'; rpost(s, { op: 'mode', mode: r.mode }); return draw(); }
    if (a === 'home') { r.mode = 'whole'; rpost(s, { op: 'home' }); return draw(); }
    if (a === 'turn' || a === 'zoom') return rpost(s, { op: a, by: +v });
    if (a === 'lang') { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem(LANG, lang); } catch (e) {} r.langTo = true; rsend(s); return draw(); }
  }
  function drawRoom(s) {
    var r = s.room, x = r.x, ok = !!r.ready;
    set(s.acts, [['cards', '🃏'], ['list', '📚'], ['theme', '🎨']].map(function (d) { return key('tab:' + d[0], d[1], t(d[0]), !ok, r.tab === d[0] ? ' class="on"' : ''); }).join('') + key('smart', '✨', t('smart'), !ok) + key('clear', '🧹', t('clear'), !ok || !Object.keys(x.slots).length) + key('out', '🚪', t('out')));
    set(s.menu, key('undo', '↶', t('undo'), !r.undo.length) + key('redo', '↷', t('redo'), !r.redo.length) + key('turn:-1', '⟲', t('turnl'), !ok) + key('turn:1', '⟳', t('turnr'), !ok) + key('zoom:1', '＋', t('zin'), !ok) + key('zoom:-1', '－', t('zout'), !ok) + key('home', '⛶', t('whole'), !ok) + key('walk', '🚶', t('walk'), !ok, r.mode === 'walk' ? ' class="on"' : ''));
    var h = '';
    if (r.tab === 'theme') h = '<h4>' + esc(t('theme')) + '</h4><div class="ct-row">' + [['paper', '#f7ecd6'], ['mint', '#b9dcbd'], ['sky', '#b7d2ea'], ['rose', '#f0c1bd'], ['night', '#3d4460'], ['lemon', '#f3db8e']].map(function (d) { return '<button type="button" data-ct="theme:' + d[0] + '"' + (x.theme === d[0] ? ' class="on"' : '') + ' style="background:' + d[1] + ';color:' + (d[0] === 'night' ? '#fff' : '#3a2f2a') + '">' + esc(t(d[0])) + '</button>'; }).join('') + '</div>';
    else if (r.tab === 'list') h = '<h4>' + esc(t('pick')) + '</h4>' + (srcs(s).length ? '<div class="ct-new">' + srcs(s).map(function (q) { return '<button type="button" data-ct="src:' + esc(q.id) + '" class="' + (x.src === q.id ? 'main' : '') + '"><b>' + esc(q.t) + '</b>' + q.things.length + '</button>'; }).join('') + '</div>' : '<p class="ct-hint">' + esc(t('none')) + '</p>');
    else {
      var e = r.slot && x.slots[r.slot], c = e && cardOf(s, e.ref), src = srcOf(s, x.src);
      if (r.slot) h += '<div class="ct-read"><b>' + esc(c ? (lang === 'zh' && c.z ? c.z + ' · ' + c.t : c.t + (c.z ? ' · ' + c.z : '')) : t('empty')) + '</b>' + (c && c.d ? '<p>' + esc(c.d) + '</p>' : '') + '<div class="ct-row"><b>' + esc(t('stand')) + '</b>' + kindsOf(r.slot).map(function (k, i) { var on = e && e.k ? e.k === k : i === 0; return '<button type="button" data-ct="kind:' + k + '"' + (on ? ' class="on"' : '') + '>' + esc(t(k)) + '</button>'; }).join('') + (c ? '<button type="button" data-ct="remove">' + esc(t('remove')) + '</button>' : '') + '</div></div>';
      else h += '<p class="ct-hint">' + esc(t('place')) + ' · ' + esc(t('roomHint')) + '</p>';
      if (src) { var L = src.things, n = r.page * 48; h += '<h4>' + esc(src.t) + '</h4><div class="ct-cards">' + L.slice(0, n).map(function (q) { var on = at(x, q.ref); return '<button type="button" data-ct="pick:' + esc(q.ref) + '"' + (on ? ' class="on"' : '') + '>' + (on ? '✓ ' : '') + esc(lang === 'zh' && q.z ? q.z : q.t) + '</button>'; }).join('') + '</div>' + (L.length > n ? '<div class="ct-row"><button type="button" data-ct="more">' + esc(t('more')) + '</button></div>' : ''); }
    }
    set(s.center, h); fit();
  }
  function fit() {
    var s = S; if (!s) return; var sh = shape(innerWidth, innerHeight, R.classList.contains('duo-tall') && R.classList.contains('duo-halfopen'));
    if (s.el.getAttribute('data-shape') !== sh) s.el.setAttribute('data-shape', sh);
    s.el.toggleAttribute('data-mini', !!s.mini || (isOriginal(s) && !s.room && !s.choosing));
    var h = s.menu.clientHeight, n = s.menu.children.length, two = h > 0 && n * 44 + (n - 1) * 6 > h;   // two columns when one would overflow
    s.menu.classList.toggle('two', two);
    var k = s.acts.children.length, left = h > 0 && s.main.clientWidth >= 600 && k * 44 + (k - 1) * 6 > h;   // the left keys too, where there is room across; else they scroll
    s.acts.classList.toggle('two', left); s.main.style.gridTemplateColumns = (left ? '124px' : '76px') + ' minmax(0,1fr) ' + (two ? '104px' : '76px');
  }

  /* ---- the town */
  function post(s, m) { try { s.frame.contentWindow.postMessage(Object.assign({ type: 'minest-city' }, m), ORIGIN); } catch (e) {} }
  function doIt(act, extra) { if (S && S.frame && S.state) post(S, Object.assign({ op: 'do', act: act }, extra || {})); }
  function show(s, code, start) {
    s.choosing = false; s.sure = ''; s.state = null; s.code = code; s.start = start; s.bad = false;
    s.wait.hidden = false; s.wait.textContent = t('loading');
    if (s.frame) s.frame.remove();
    var f = s.frame = document.createElement('iframe'); f.title = t('city'); f.setAttribute('allow', 'fullscreen');
    f.src = PAGE + '?console=1&lang=' + lang + (isOriginal(s) ? '&original=1' : ''); s.scene.insertBefore(f, s.wait);
    clearTimeout(s.fail); s.fail = setTimeout(function () { if (S !== s || s.state) return; s.wait.innerHTML = '<span>' + esc(t('off')) + '</span><button type="button" data-ct="retry">' + esc(t('again')) + '</button>'; }, 25000);
    draw();
  }
  var sessions = [];
  window.addEventListener('message', function (e) {
    var m = e.data, s = S; if (!m || m.type !== 'minest-room' || e.origin !== ORIGIN || !s || !s.room || s.room.frame.contentWindow !== e.source) return;
    if (m.op === 'hello') rsend(s);
    else if (m.op === 'ready') { s.room.ready = true; doIt('rest', { on: true }); draw(); }
    else if (m.op === 'tap') { if (slotIds(s.room.x.size).indexOf(m.slot) >= 0) choose(s, m.slot); }
    else if (m.op === 'door') leaveRoom(s);
  });
  window.addEventListener('message', function (e) {
    var m = e.data; if (!m || m.type !== 'minest-city' || e.origin !== ORIGIN) return;
    var s = sessions.filter(function (x) { return x.frame && x.frame.contentWindow === e.source; })[0]; if (!s) return;
    if (m.op === 'hello') {   // also after the page reloads itself in another language: the town as it is now
      var now = s.hello ? town(mem[s.bid]) : null; s.hello = true;
      post(s, { op: 'start', town: now ? now.c : s.code || '', start: s.start, answers: knGet(SKILLS) || '', look: s.look || {}, decor: s.decor || [] });
    }
    else if (m.op === 'ready') { s.drawers = drawers(m.drawers); s.buildings = buildings(m.buildings); s.coats = (Array.isArray(m.coats) ? m.coats : []).filter(function (c) { return c && /^[a-z]+$/.test(c.id); }).map(function (c) { return { id: c.id, name: String(c.name), zh: String(c.zh), css: /^[a-z0-9 ().-]*$/i.test(c.css) ? c.css : '' }; }); s.sky = {}; ['time', 'season', 'weather'].forEach(function (w) { s.sky[w] = ((m.sky && m.sky[w]) || []).filter(function (v) { return SKYW[v]; }); }); clearTimeout(s.fail); s.wait.hidden = true; if (S === s) draw(); }
    else if (m.op === 'state') { s.state = m; s.wait.hidden = true; if (S === s && !s.room) draw(); }
    else if (m.op === 'building') { if (S === s && !s.room && typeof m.cell === 'number') enterRoom(s, m); }
    else if (m.op === 'look') { var o = s.look.original; s.look = look(m); if (o) s.look.original = o; keepRooms(s); }
    else if (m.op === 'models') { s.models = (Array.isArray(m.list) ? m.list : []).map(function (x, i) { return { i: i, id: String(x.id), k: String(x.k), n: String(x.n), s: String(x.s || ''), c: String(x.c || ''), z: (String(x.s || '').match(/^[^·(（]*[\u4e00-\u9fff][^·(（]*/) || [''])[0].trim() }; }).filter(function (x) { return /^[\w-]{2,80}$/.test(x.id); }); if (S === s && s.pack) draw(); }
    else if (m.op === 'decor') { s.decor = decor(m.rows); keepRooms(s); }
    else if (m.op === 'noland') toast(t('n' + (m.why === 'edge' ? 'edge' : 'free')));
    else if (m.op === 'landed') hap();
    else if (m.op === 'nowalk') toast(t('nwalk'));
    else if (m.op === 'nodecor') toast(t('n' + (T['n' + m.why] ? m.why : 'outside')));
    else if (m.op === 'stamped') hap();
    else if (m.op === 'nostamp') toast(t('n' + (T['n' + m.why] ? m.why : 'outside')));
    else if (m.op === 'nobuilding') toast(t('enterNo'));
    else if (m.op === 'save') { if (typeof m.town === 'string' && m.town && !s.bad) keep(s, m.town); }
    else if (m.op === 'replace') { if (typeof m.town === 'string') { keepPrev(s.bid, m.town, s.rooms, s.look, s.decor); s.prev = { c: m.town, at: Date.now(), r: s.rooms }; s.rooms = {}; } }
    else if (m.op === 'answers') { if (typeof m.value === 'string' && m.value.length < 20000) knSet(SKILLS, m.value); }
    else if (m.op === 'lang') { lang = m.lang === 'zh' ? 'zh' : 'en'; try { localStorage.setItem(LANG, lang); } catch (x) {} s.state = null; s.wait.hidden = false; s.wait.textContent = t('loading'); if (S === s) draw(); }
    else if (m.op === 'trouble') { s.bad = true; toast(t('bad')); }
  });

  /* ---- the School City's learner (little-city/src/app/learner-link.ts): any School City frame of this page — City
     mode, or full() on the web — asks for the learner kept with the account and sends it back, merged, after a change.
     Kept in MinestKnowledge 'uv:school:learner' (synced with the rest of My World when signed in); like the towns, it
     is written at most every half minute, and when the page is hidden. */
  var LEARNER = 'uv:school:learner', learnerNext = null, learnerTimer = 0;
  function ourFrame(w) { var fs = document.querySelectorAll('iframe'); for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === w) return true; return false; }
  function learnerFlush() { clearTimeout(learnerTimer); learnerTimer = 0; if (learnerNext !== null && knSet(LEARNER, learnerNext)) learnerNext = null; }
  window.addEventListener('message', function (e) {
    var m = e.data; if (!m || m.type !== 'minest-school' || e.origin !== ORIGIN || !e.source || !ourFrame(e.source)) return;
    if (m.op === 'hello') { var v = learnerNext !== null ? learnerNext : knGet(LEARNER); try { e.source.postMessage({ type: 'minest-school', op: 'learner', data: typeof v === 'string' ? v : '' }, ORIGIN); } catch (x) {} }
    else if (m.op === 'save') { if (typeof m.data !== 'string' || !m.data || m.data.length > BIG) return; learnerNext = m.data; if (!learnerTimer) learnerTimer = setTimeout(learnerFlush, SYNC_MS); }
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') learnerFlush(); });
  window.addEventListener('pagehide', learnerFlush);

  function begin(s, what) {
    var had = town(mem[s.bid]) || s.had;
    if (had && s.sure !== 'start:' + what) { s.sure = 'start:' + what; return draw(); }
    var back = what === 'prev' ? town(s.prev) : null; if (what === 'prev' && !back) return;
    if (had) { keepPrev(s.bid, had.c, s.rooms, s.look, s.decor); s.prev = town({ c: had.c, at: had.at, r: s.rooms, l: s.look, d: s.decor }); }
    s.rooms = back ? back.r : {}; s.look = back ? back.l : {}; s.decor = back ? back.d : [];
    s.had = null; delete mem[s.bid]; s.hello = false;
    if (back) keep(s, back.c);
    show(s, back ? back.c : '', what === 'island' ? 'island' : 'school');
  }
  function act(a) {
    var s = S; if (!s) return; hap(); var i = a.indexOf(':'), v = i < 0 ? '' : a.slice(i + 1); a = i < 0 ? a : a.slice(0, i);
    if (a !== 'start') s.sure = '';
    if (a === 'mini' && s.room) { s.mini = !s.mini; return draw(); }
    if (s.room && a !== 'close') return roomAct(s, a, v);
    if (a === 'close') return close();
    if (a === 'mini') { s.mini = !s.mini; return draw(); }
    if (a === 'new') { s.choosing = s.frame ? !s.choosing : true; s.mini = false; return draw(); }
    if (a !== 'land' && a !== 'tb' && a !== 'tp' && a !== 'length' && a !== 'undo' && a !== 'redo' && a !== 'turn' && a !== 'zoom' && a !== 'home' && a !== 'tilt' && s.land && /^(pieces|mw|pack|paint|enter|drawer|select|new|original)$/.test(a)) { s.land = false; doIt('terrain', { what: 'off' }); }
    if (a === 'walk') { s.choosing = s.mw = s.pack = s.paint = false; if (s.land) { s.land = false; doIt('terrain', { what: 'off' }); } doIt('stamp', { id: null }); doIt('decor', { id: null, on: false }); return doIt('hero', { what: 'walk', on: !(s.state && s.state.walking) }); }
    if (a === 'hw') return doIt('hero', { what: v });
    if (s.state && s.state.walking && /^(pieces|mw|pack|paint|land|enter|drawer|select|new|original)$/.test(a)) doIt('hero', { what: 'walk', on: false });
    if (a === 'land') { s.choosing = s.mw = s.pack = s.paint = false; s.land = !s.land; doIt('enter', { on: false }); doIt('stamp', { id: null }); if (!s.land) doIt('terrain', { what: 'off' }); return draw(); }
    if (a === 'tb') return doIt('terrain', s.state && s.state.terrain === v ? { what: 'off' } : { tool: v });
    if (a === 'tp') return doIt('terrain', { what: v });
    if (a === 'pieces') { if (s.frame) s.choosing = false; s.mw = s.paint = s.pack = false; doIt('enter', { on: false }); return draw(); }
    if (a === 'start') return begin(s, v);
    if (a === 'retry') { s.hello = false; return show(s, s.code, s.start); }
    if (a === 'lang') { if (s.frame && s.state) return doIt('lang', { lang: lang === 'zh' ? 'en' : 'zh' }); lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem(LANG, lang); } catch (e) {} return draw(); }
    if (a === 'mw') { s.choosing = false; s.paint = s.pack = false; s.mw = !s.mw; s.pieces = pieceList(); if (!s.mw) doIt('stamp', { id: null }); else doIt('enter', { on: false }); return draw(); }
    if (a === 'original') {   // Little City as it is upstream, and back: the same town read again, nothing of it changed
      doIt('flush'); s.paint = s.mw = s.pack = s.choosing = false;
      return setTimeout(function () { if (S !== s) return; s.look = look(s.look); if (isOriginal(s)) delete s.look.original; else { s.look.original = 'on'; toast(t('origD')); } keepRooms(s); var now = town(mem[s.bid]); s.hello = false; show(s, now ? now.c : s.code, s.start); }, 250);
    }
    if (a === 'pack') { s.choosing = s.mw = s.paint = false; s.pack = !s.pack; doIt('enter', { on: false }); doIt('decor', { id: null, on: s.pack }); return draw(); }
    if (a === 'set') return doIt('decor', { id: s.state && s.state.setting === v ? null : v, on: true });
    if (a === 'kind1') { s.pk.kind = v; s.pk.cat = s.pk.q = ''; s.pk.page = 1; return draw(); }
    if (a === 'cat1') { s.pk.cat = v; s.pk.page = 1; return draw(); }
    if (a === 'packmore') { s.pk.page++; return draw(); }
    if (a === 'chosen') { var w = v.split('='), d = w[1].split(','); return doIt('chosen', { what: w[0], by: +w[1], dx: +d[0], dz: +d[1] }); }
    if (a === 'paint') { s.choosing = s.mw = s.pack = false; s.paint = !s.paint; doIt('enter', { on: false }); return draw(); }
    if (a === 'look') return doIt('look', { what: v.split('=')[0], value: v.split('=')[1] });
    if (a === 'stamp') return doIt('stamp', { id: s.state && s.state.stamping === v ? null : v });
    if (a === 'enter') { s.choosing = s.mw = s.paint = s.pack = false; s.srcs = null; doIt('enter', { on: !(s.state && s.state.entering) }); return; }
    if (a === 'goin') return s.rooms[v] ? enterRoom(s, { key: v }) : undefined;
    if (a === 'drawer' || a === 'select') { s.mw = s.paint = s.pack = false; doIt('enter', { on: false }); }
    if (a === 'drawer') { s.choosing = false; doIt('drawer', { drawer: v }); return draw(); }
    if (a === 'select') return doIt('select', { item: v });
    if (a === 'idle') return doIt('idle', { on: !(s.state && s.state.idle) });
    if (a === 'swatch') return doIt('swatch', { swatch: v === 'auto' ? v : +v });
    if (a === 'length' || a === 'turn' || a === 'zoom') return doIt(a, { by: +v });
    doIt(a);
  }
  /* A tap: pressed and let go on the same key without moving. Not 'click': Minest's page-wide touch handlers can take
     the pointer between the two, and the click never lands. A key press (Enter, Space) does come as a click. */
  function taps(el) {
    var d = null;
    el.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('[data-ct]'); d = b && !b.disabled && e.isPrimary !== false ? { a: b.getAttribute('data-ct'), x: e.clientX, y: e.clientY, id: e.pointerId } : null; e.stopPropagation(); });
    window.addEventListener('pointerup', function (e) { if (!d || e.pointerId !== d.id) return; var p = d; d = null; if (S && S.el === el && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) act(p.a); }, true);
    window.addEventListener('pointercancel', function (e) { if (d && e.pointerId === d.id) d = null; }, true);
    el.addEventListener('click', function (e) { e.stopPropagation(); if (e.detail !== 0) return; var b = e.target.closest('[data-ct]'); if (b && !b.disabled) act(b.getAttribute('data-ct')); });
    el.addEventListener('input', function (e) { var q = e.target.closest && e.target.closest('[data-ct-q]'); if (!q || !S) return; S.pk.q = q.value; S.pk.page = 1; var r = el.querySelector('[data-ct-res]'); if (r) r.innerHTML = packRes(S); S.center.__h = ''; e.stopPropagation(); });
    ['touchstart', 'touchmove', 'touchend', 'wheel', 'keydown', 'mousedown', 'dblclick', 'contextmenu'].forEach(function (k) { el.addEventListener(k, function (e) { if (k === 'keydown' && e.key === 'Escape') { e.preventDefault(); close(); } e.stopPropagation(); }, { passive: k !== 'keydown' }); });
  }

  function open(bid) {
    bid = bid || bidNow(); if (!bid) return false; if (S) { if (S.bid === bid) return true; close(); }
    css();
    var el = document.createElement('section'); el.id = 'mn-cty'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('city'));
    el.innerHTML = '<div class="ct-scene"><div class="ct-wait"></div></div><aside class="ct"><header class="ct-h"></header><div class="ct-main"><nav class="ct-col ct-acts"></nav><div class="ct-c"></div><nav class="ct-col ct-menu"></nav></div></aside>';
    var q = function (x) { return el.querySelector(x); };
    var s = S = { bid: bid, el: el, title: titleOf(bid), scene: q('.ct-scene'), wait: q('.ct-wait'), head: q('.ct-h'), main: q('.ct-main'), acts: q('.ct-acts'), center: q('.ct-c'), menu: q('.ct-menu'), drawers: [], buildings: [], pieces: [], coats: [], sky: {}, look: {}, decor: [], models: [], pk: { kind: 'building', cat: '', q: '', page: 1 }, state: null, frame: null, focus: document.activeElement };
    sessions.push(s); taps(el); document.body.appendChild(el); R.classList.add('mn-cty-on'); s.wait.textContent = ''; draw();
    Promise.all([load(bid), idbGet('prev:' + bid)]).then(function (r) {
      if (S !== s) return; s.had = town(r[0]); s.prev = town(r[1]); s.rooms = s.had ? s.had.r : {}; s.look = s.had ? s.had.l : {}; s.decor = s.had ? s.had.d : [];
      if (s.had) show(s, s.had.c, 'school'); else { s.choosing = true; s.wait.textContent = '🏘 ' + t('start'); draw(); }
    });
    return true;
  }
  function close() {
    var s = S; if (!s) return; S = null; R.classList.remove('mn-cty-on');
    s.el.style.display = 'none'; clearTimeout(s.fail); if (s.room) { s.room.frame.remove(); s.room = null; }
    if (s.frame && s.state) post(s, { op: 'do', act: 'flush' });
    setTimeout(function () { sync(s); clearTimeout(s.timer); s.timer = 0; s.el.remove(); s.frame = null; sessions = sessions.filter(function (x) { return x !== s; }); }, 500);   // the last change comes back first
    try { if (s.focus && s.focus.isConnected) s.focus.focus({ preventScroll: true }); } catch (e) {}
  }
  window.addEventListener('resize', function () { fit(); });
  new MutationObserver(function () { if (S) fit(); }).observe(R, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && S) { if (S.state) post(S, { op: 'do', act: 'flush' }); sync(S); } });
  window.addEventListener('pagehide', function () { sync(S); });

  /* ---- the key in the levels console, and its first layer: every mode of the island in one row
     Level 1 of the console has a row of modes over its three columns: Island · City · Voxel World · 3D Display · Interiors ·
     Live view · Run · … The keys other features add to the left column stay there, hidden at this level, so those features
     keep finding them; the row has a stand-in for each and presses the original. A key this list does not know comes last. */
  var MODES = [['[data-mncity]'], ['[data-console-voxel]'], ['[data-vf3d]'], ['[data-mnint]'], ['[data-console-dynamic]'], ['[data-console-run]'], ['[data-holo-lab]']];
  var OWN = '[data-wfhud],[data-wfter],[data-wfview],[data-wfpop],[data-wfpack],[data-wfact],[role="tab"]';
  function modeKeys(acts) {
    var ext = [].filter.call(acts.children, function (b) { return b.tagName === 'BUTTON' && !b.matches(OWN); });
    var rank = function (b) { for (var k = 0; k < MODES.length; k++) if (b.matches(MODES[k][0])) return k; return MODES.length; };
    return ext.map(function (b, k) { return [rank(b), k, b]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
  }
  function modeLabel(b) { var i = b.querySelector('i'), tx = b.textContent.trim(), ic = i ? i.textContent.trim() : ''; return [ic, (ic && tx.indexOf(ic) === 0 ? tx.slice(ic.length) : tx).trim()]; }
  function modesCss() {
    if (document.getElementById('mn-cty-modes-css')) return; var st = document.createElement('style'); st.id = 'mn-cty-modes-css';
    st.textContent = 'html body aside.wf.wfm>.wf-h{order:-2}html body aside.wf.wfm>.wf-modes{order:-1}' +   // over the tool row, which comes back late after a redraw: the row of modes stays where it is
      'html body aside.wf .wf-modes{flex:0 0 auto;display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;overscroll-behavior:contain;padding:1px}' +
      'html body aside.wf .wf-modes::-webkit-scrollbar{display:none}' +
      'html body aside.wf .wf-modes>button{flex:1 0 auto;min-width:62px;height:46px;padding:2px 6px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#5a5a5a;color:#fff;border:2px solid #000;box-shadow:inset 2px 2px 0 #ffffff2e,inset -2px -2px 0 #0005;font:800 10.5px/1.1 var(--pc-font,system-ui);white-space:nowrap;cursor:pointer;touch-action:manipulation}' +
      'html body aside.wf .wf-modes>button>i{font-style:normal;font-size:17px;line-height:1}' +
      'html body aside.wf .wf-modes>button.on{background:#f2c13d;color:#1b1b1b}html body aside.wf .wf-modes>button.city{background:#3c8527}' +
      '@media(max-width:700px){html body aside.wf.wf3.wfm .wf-acts button i .pxi,html body aside.wf.wf3.wfm .wf-menu button i .pxi{width:20px;height:20px}html body aside.wf.wf3.wfm .wf-acts button,html body aside.wf.wf3.wfm .wf-menu button{gap:1px;padding:2px}html body aside.wf.wf3.wfm .wf-acts button i,html body aside.wf.wf3.wfm .wf-menu button i{font-size:17px}}' +
      'html body aside.wf.wfm .wf-acts>button.wfm-src,html body aside.wf.wfm .wf-pop [data-wfext]{display:none!important}';
    document.head.appendChild(st);
  }
  function modes() {
    var c = document.querySelector('aside.wf'), acts = c && c.querySelector('.wf-acts'); if (!acts) return;
    var bid = bidNow(), row = c.querySelector('.wf-modes'), lv = c.querySelector('.wf-lv'), one = !!bid && !!lv && /^Level 1\b/.test(lv.getAttribute('title') || '') && !acts.matches('[role="tablist"]');
    if (bid && !acts.querySelector('[data-mncity]')) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-mncity', '');
      b.innerHTML = '<i>🏘</i><span>City</span>'; b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
      acts.appendChild(b);
    }
    if (c.classList.contains('wfm') !== one) c.classList.toggle('wfm', one);
    if (!one) { if (row) row.remove(); return; }
    modesCss();
    var keys = modeKeys(acts); keys.forEach(function (k) { if (!k.classList.contains('wfm-src')) k.classList.add('wfm-src'); });
    // the column's keys come back one by one after the console is redrawn: the row stays whole meanwhile, so no key moves under a finger
    if (MD.bid !== bid) MD = { bid: bid, list: [], row: null };
    var more = false; keys.forEach(function (k) { var id = modeId(k); if (!MD.list.some(function (m) { return m.id === id; })) { more = true; MD.list.push({ id: id, l: modeLabel(k), rank: modeRank(k), own: k.hasAttribute('data-mncity') }); } });
    if (more) MD.list.sort(function (a, b) { return a.rank - b.rank; });
    if (!MD.row || more) {
      var r = document.createElement('nav'); r.className = 'wf-modes'; r.setAttribute('aria-label', 'Modes');
      var put = function (ic, tx, cls, run) {
        var x = document.createElement('button'), a = document.createElement('i'), n = document.createElement('span'); x.type = 'button'; if (cls) x.className = cls; a.textContent = ic; n.textContent = tx; x.appendChild(a); x.appendChild(n);
        x.addEventListener('pointerdown', function (e) { if (e.isPrimary !== false) MT = { run: run, x: e.clientX, y: e.clientY, id: e.pointerId }; });
        x.addEventListener('click', function (e) { e.stopPropagation(); if (e.detail === 0) run(); }); r.appendChild(x); return x;   // a key press; a finger is taken at pointerup
      };
      put('🏝', 'Island', 'on', function () { var f = document.querySelector('.mn-dsp [data-cam="fit"]'); if (f) f.click(); }).setAttribute('aria-current', 'page');
      MD.list.forEach(function (m) { put(m.l[0], m.own ? 'Little City' : m.l[1], m.own ? 'city' : '', function () { if (m.own) open(); else press(m.id, 0); }); });
      var was = MD.row ? MD.row.scrollLeft : 0; MD.row = r; if (row) { row.replaceWith(r); row = r; } r.scrollLeft = was;
    }
    if (row !== MD.row) { if (row) row.remove(); var h = c.querySelector('.wf-h'); c.insertBefore(MD.row, h && h.parentNode === c ? h.nextSibling : c.firstChild); }
  }
  var MD = { bid: null, list: [], row: null };
  // a finger counts when it lifts where it came down, even if the console was redrawn in between (a click would be lost)
  var MT = null;
  window.addEventListener('pointerup', function (e) { var m = MT; if (!m || e.pointerId !== m.id) return; MT = null; if (Math.hypot(e.clientX - m.x, e.clientY - m.y) < 10) setTimeout(m.run, 0); }, true);
  window.addEventListener('pointercancel', function (e) { if (MT && e.pointerId === MT.id) MT = null; }, true);
  function modeRank(b) { for (var k = 0; k < MODES.length; k++) if (b.matches(MODES[k][0])) return k; return MODES.length; }
  function modeId(b) { var k = modeRank(b); return k < MODES.length ? MODES[k][0] : modeLabel(b).join(' '); }
  function press(id, n) {   // the original, as soon as it is back in the column
    var acts = document.querySelector('aside.wf .wf-acts'), src = acts && modeKeys(acts).filter(function (q) { return modeId(q) === id; })[0];
    if (src) src.click(); else if (acts && n < 25) setTimeout(function () { press(id, n + 1); }, 100);
  }
  var modesQ = false;
  function modesSoon() { if (!modesQ) { modesQ = true; Promise.resolve().then(function () { modesQ = false; modes(); }); } }   // before the next picture: a redrawn console never shows without its row
  new MutationObserver(function (ms) {   // the console redrawn in place, or put in whole: either way its row is back before the next picture
    for (var i = 0; i < ms.length; i++) { var g = ms[i].target, ad = ms[i].addedNodes; if (g.closest && g.closest('aside.wf')) return modesSoon(); for (var k = 0; k < ad.length; k++) if (ad[k].nodeType === 1 && (ad[k].matches('aside.wf') || ad[k].querySelector('aside.wf'))) return modesSoon(); }
  }).observe(R, { childList: true, subtree: true });
  setInterval(modes, 1200);

  root.MinestCityMode = { open: open, close: close, isOpen: function () { return !!S; }, version: '1.0' };
})(typeof window === 'undefined' ? globalThis : window);
