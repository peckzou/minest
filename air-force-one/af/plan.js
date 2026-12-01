/* Minest · 空军一号总统办公区 (VC-25A, main deck forward) — cabin plan, walking, hotspots & the daily brief.
   Pure logic: no DOM, no WebGL, loads in Node for the tests.
   Axes: x across the aircraft (-x port / left, +x starboard / right), z along it (-z toward the nose), y up, metres. */
(function (root) {
  'use strict';

  // Fuselage section of a 747-200 main deck (cabin about 6.1 m wide at the shoulder, flat ceiling at 2.30 m).
  // Starboard half; the port half is the mirror. Index 4 -> 5 is the window band.
  var PROFILE = [
    [2.78, 0.00], [2.86, 0.25], [2.93, 0.55], [2.98, 0.85], [3.00, 1.00],
    [3.00, 1.42], [2.97, 1.65], [2.88, 1.88], [2.74, 2.08], [2.58, 2.22], [2.45, 2.30]
  ];
  var WIN_BAND = [4, 5];

  var CABIN = {
    fwd: -6.0,          // forward bulkhead: the presidential suite is beyond it, in the nose
    aft: 3.4,           // aft bulkhead: medical suite and senior staff beyond it
    corridorX: -1.7,    // the corridor runs down the port side; the rooms are to starboard
    officeAft: -2.2,    // partition between the President's office and the conference / dining room
    ceilY: 2.30,
    eyeY: 1.62,
    seatEyeY: 1.18
  };

  var DOORS = {
    office: { z0: -3.4, z1: -2.5, h: 2.0 },      // corridor -> office
    conference: { z0: -1.2, z1: -0.3, h: 2.0 },  // corridor -> conference room
    suite: { x: -2.2, z: CABIN.fwd },            // forward, closed
    aft: { x: -2.2, z: CABIN.aft }               // aft, closed
  };

  // Windows: 20-inch (0.508 m) frame pitch as on the 747; opening 0.26 x 0.36 m in the bezel.
  var WIN = { pitch: 0.508, z0: -5.6, count: 18, hole: { w: 0.34, h: 0.42 }, open: { w: 0.26, h: 0.36 }, yC: 1.21 };
  function windows() {
    var out = [];
    [-1, 1].forEach(function (side) {
      for (var k = 0; k < WIN.count; k++) {
        var z = WIN.z0 + k * WIN.pitch;
        if (z > CABIN.aft - 0.3) continue;
        if (side > 0 && Math.abs(z - CABIN.officeAft) < 0.3) continue; // the partition meets the starboard wall here
        out.push({ side: side, z: +z.toFixed(3), room: side < 0 ? 'corridor' : z < CABIN.officeAft ? 'office' : 'conference' });
      }
    });
    return out;
  }

  var R = 0.27; // walker radius
  // Where the walker's centre may be (rooms already shrunk by the radius).
  var AREAS = [
    { id: 'corridor', x0: -2.50, x1: CABIN.corridorX - 0.05 - R, z0: CABIN.fwd + R + 0.05, z1: CABIN.aft - R - 0.05 },
    { id: 'office', x0: CABIN.corridorX + 0.05 + R, x1: 2.45, z0: CABIN.fwd + R + 0.05, z1: CABIN.officeAft - 0.05 - R },
    { id: 'conference', x0: CABIN.corridorX + 0.05 + R, x1: 2.45, z0: CABIN.officeAft + 0.05 + R, z1: CABIN.aft - R - 0.05 },
    { id: 'door-office', x0: -2.3, x1: -1.2, z0: DOORS.office.z0 + R, z1: DOORS.office.z1 - R },
    { id: 'door-conference', x0: -2.3, x1: -1.2, z0: DOORS.conference.z0 + R, z1: DOORS.conference.z1 - R }
  ];

  // Furniture. Rectangles are centre + half sizes; circles have r.
  var FURN = {
    desk: { x: 0.55, z: -4.55, hx: 0.95, hz: 0.43, h: 0.76 },
    chair: { x: 0.55, z: -5.32, r: 0.34 },                 // the President's chair, facing aft across the desk
    credenzaFwd: { x: 0.55, z: -5.82, hx: 1.15, hz: 0.18, h: 0.66 },
    guests: [{ x: 0.05, z: -3.42, r: 0.33 }, { x: 1.05, z: -3.42, r: 0.33 }],
    sofa: { x: 2.38, z: -4.25, hx: 0.42, hz: 1.02 },        // under the starboard windows, facing the desk
    endTable: { x: 2.42, z: -2.86, hx: 0.25, hz: 0.25 },
    mediaWall: { x: -1.47, z: -4.75, hx: 0.22, hz: 1.05, h: 0.78 },
    table: { x: 0.65, z: 0.65, hx: 0.6, hz: 1.62, h: 0.75 },
    confChairs: [
      { x: -0.2, z: -0.35 }, { x: -0.2, z: 0.65 }, { x: -0.2, z: 1.65 },
      { x: 1.5, z: -0.35 }, { x: 1.5, z: 0.65 }, { x: 1.5, z: 1.65 },
      { x: 0.65, z: -1.38 }, { x: 0.65, z: 2.68 }
    ],
    buffet: { x: -1.48, z: 1.75, hx: 0.2, hz: 0.95, h: 0.86 }
  };

  var SOLIDS = [
    { x: FURN.desk.x, z: FURN.desk.z, rx: FURN.desk.hx, rz: FURN.desk.hz },
    { x: FURN.chair.x, z: FURN.chair.z, r: FURN.chair.r },
    { x: FURN.credenzaFwd.x, z: FURN.credenzaFwd.z, rx: FURN.credenzaFwd.hx, rz: FURN.credenzaFwd.hz },
    { x: FURN.guests[0].x, z: FURN.guests[0].z, r: FURN.guests[0].r },
    { x: FURN.guests[1].x, z: FURN.guests[1].z, r: FURN.guests[1].r },
    { x: FURN.sofa.x, z: FURN.sofa.z, rx: FURN.sofa.hx, rz: FURN.sofa.hz },
    { x: FURN.endTable.x, z: FURN.endTable.z, rx: FURN.endTable.hx, rz: FURN.endTable.hz },
    { x: FURN.mediaWall.x, z: FURN.mediaWall.z, rx: FURN.mediaWall.hx, rz: FURN.mediaWall.hz },
    { x: FURN.table.x, z: FURN.table.z, rx: FURN.table.hx, rz: FURN.table.hz },
    { x: FURN.buffet.x, z: FURN.buffet.z, rx: FURN.buffet.hx, rz: FURN.buffet.hz }
  ].concat(FURN.confChairs.map(function (c) { return { x: c.x, z: c.z, r: 0.28 }; }));

  function inArea(x, z) {
    for (var i = 0; i < AREAS.length; i++) {
      var a = AREAS[i];
      if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) return a.id;
    }
    return null;
  }
  function inside(x, z) {
    if (!inArea(x, z)) return false;
    for (var i = 0; i < SOLIDS.length; i++) {
      var o = SOLIDS[i];
      if (o.r) { if (Math.hypot(x - o.x, z - o.z) < o.r + R) return false; }
      else if (Math.abs(x - o.x) < o.rx + R && Math.abs(z - o.z) < o.rz + R) return false;
    }
    return true;
  }
  function move(st, dx, dz) {
    var nx = st.x + dx, nz = st.z + dz;
    if (inside(nx, nz)) { st.x = nx; st.z = nz; }
    else if (inside(nx, st.z)) st.x = nx;
    else if (inside(st.x, nz)) st.z = nz;
    return st;
  }
  function roomAt(x, z) {
    var a = inArea(x, z);
    if (!a) return null;
    if (a.indexOf('door-') === 0) return a.slice(5);
    return a;
  }

  // The VC-25A, from the Air Force fact sheet.
  var FACTS = {
    type: 'Boeing VC-25A（747-200B 改装）',
    tails: '28000 · 29000',
    base: '安德鲁斯联合基地（马里兰州）',
    floor: '三层共约 4,000 平方英尺（约 370 m²）',
    engines: '4 台通用电气 CF6-80C2B1，每台推力 56,700 磅',
    length: '70.7 m（231 英尺 10 英寸）',
    span: '59.6 m（195 英尺 8 英寸）',
    height: '19.3 m（63 英尺 5 英寸）',
    speed: '630 英里/小时（马赫 0.92）',
    ceiling: '45,100 英尺',
    range: '7,800 英里，可空中加油',
    crew: '机组 26 人，载客 102 人',
    galleys: '两个厨房，一次可为 100 人供餐'
  };

  // What you can look at. kind: 'info' opens a card, 'sit' takes the President's chair, 'brief' opens the daily brief.
  var HOTSPOTS = [
    { id: 'desk', kind: 'info', room: 'office', x: 0.55, y: 0.8, z: -4.55, r: 1.45,
      title: '总统办公桌', sub: 'The President\'s desk',
      text: ['机上的“椭圆形办公室”。整块木纹贴面的行政办公桌固定在地板滑轨上，颠簸和重着陆时也不会移动。',
        '桌上是两部多线保密电话、显示屏、皮面记事板和每天早上送来的《总统每日简报》。总统在这里批阅文件、开电话会、接见随行人员。'] },
    { id: 'chair', kind: 'sit', room: 'office', x: 0.55, y: 0.9, z: -5.32, r: 1.25,
      title: '总统座椅', sub: '坐下 · 从总统的位置看这间办公室' },
    { id: 'brief', kind: 'brief', room: 'office', x: 0.2, y: 0.8, z: -4.45, r: 1.35,
      title: '总统每日简报', sub: 'The President\'s Daily Brief' },
    { id: 'phones', kind: 'info', room: 'office', x: 1.2, y: 0.85, z: -4.7, r: 1.3,
      title: '保密电话', sub: 'Secure lines',
      text: ['全机装有几十部电话和多套多频段无线电，可以打普通电话，也可以走加密线路联络白宫、五角大楼和各国领导人。',
        '因此它也是空中指挥所：遇到紧急状态，总统在机上就能指挥。'] },
    { id: 'seal', kind: 'info', room: 'office', x: 0.55, y: 1.55, z: -5.95, r: 2.6,
      title: '总统徽章', sub: 'Seal of the President of the United States',
      text: ['白头海雕一爪握橄榄枝、一爪握 13 支箭，头朝向橄榄枝一侧，口衔写有 E PLURIBUS UNUM 的绶带，外圈 50 颗星代表 50 个州。',
        '徽章出现在机上很多地方：办公室的隔板、靠枕、餐巾、记事本，甚至招待客人的 M&M 巧克力盒。'] },
    { id: 'clocks', kind: 'info', room: 'office', x: -1.62, y: 1.75, z: -4.75, r: 2.2,
      title: '时区钟', sub: 'Washington · Local',
      text: ['左边始终是华盛顿时间，右边是飞机所在地或目的地的当地时间。跨越多个时区的出访中，日程都按这两块钟来对。'] },
    { id: 'map', kind: 'info', room: 'office', x: -1.62, y: 1.25, z: -4.75, r: 2.2,
      title: '航图显示屏', sub: 'Moving map',
      text: ['显示航线、飞行高度、地速和剩余时间。办公室和会议室都有屏幕，可以看新闻和视频会议。'] },
    { id: 'sofa', kind: 'info', room: 'office', x: 2.38, y: 0.5, z: -4.25, r: 1.4,
      title: '办公室沙发', sub: 'Office sofa',
      text: ['靠着右舷舷窗的长沙发，客人和幕僚在这里与总统谈话。靠枕上绣有总统徽章。'] },
    { id: 'window', kind: 'info', room: 'office', x: 2.95, y: 1.21, z: -3.04, r: 1.45, stand: { x: 1.62, z: -3.0, yaw: -Math.PI / 2, pitch: -0.3 },
      title: '舷窗', sub: '39,000 ft',
      text: ['巡航高度约 3.5 万到 4 万英尺，云层在脚下。每扇舷窗都有可以拉下的遮光板（右上角“遮光板”按钮）。'] },
    { id: 'table', kind: 'info', room: 'conference', x: 0.65, y: 0.8, z: 0.65, r: 1.9,
      title: '会议室 / 餐厅', sub: 'Conference & dining room',
      text: ['长木桌可坐 8 人，开会时是会议室，用餐时是餐厅。墙上的大屏幕可以开视频会议。',
        '每个座位前有印着徽章的记事本，桌中间是会议电话。'] },
    { id: 'mms', kind: 'info', room: 'conference', x: 0.65, y: 0.8, z: 0.15, r: 1.5,
      title: '总统 M&M 巧克力', sub: 'Presidential M&M\'s',
      text: ['印着总统徽章的小盒 M&M 巧克力是机上的传统纪念品，送给随行的客人。'] },
    { id: 'confTv', kind: 'info', room: 'conference', x: 0.65, y: 1.4, z: 3.35, r: 2.6,
      title: '会议室大屏', sub: 'Video teleconference',
      text: ['开会时显示视频会议画面和简报材料，平时显示航图。'] },
    { id: 'wing', kind: 'info', room: 'conference', x: 2.95, y: 1.21, z: 2.6, r: 1.25, stand: { x: 2.2, z: 2.45, yaw: -2.5, pitch: -0.3 },
      title: '右侧机翼', sub: 'Starboard wing',
      text: ['从会议室后排的舷窗能看到右侧机翼和 3、4 号发动机。机翼后掠 37.5°，翼展 59.6 m。'] },
    { id: 'suite', kind: 'info', room: 'corridor', x: -2.2, y: 1.1, z: -5.95, r: 1.5,
      title: '总统套房（机头）', sub: 'Presidential suite',
      text: ['门后就是机头，总统的私人套房：卧室里两张沙发可以放平成床，有带淋浴的卫生间、更衣间和健身器材。',
        '这扇门不对访客开放。'] },
    { id: 'aftDoor', kind: 'info', room: 'corridor', x: -2.2, y: 1.1, z: 3.35, r: 1.5,
      title: '往后舱', sub: 'Medical · Senior staff · Guests · Press',
      text: ['走廊继续向后依次是：医疗室（可做手术，随机有医生）、高级幕僚区、幕僚和秘书工作区、两个厨房、客人区、特勤局区，最后是记者区。',
        '记者从机尾登机，总统和客人从机头的前门登机。'] },
    { id: 'aircraft', kind: 'facts', room: 'corridor', x: -1.78, y: 1.4, z: -1.85, r: 1.4,
      title: 'VC-25A 档案', sub: 'Air Force One fact sheet' }
  ];

  // Default deck for the brief: the aircraft itself.
  var AF1_CARDS = [
    ['空军一号', 'Air Force One', '总统乘坐的空军飞机所用的无线电呼号'],
    ['VC-25A', 'VC-25A', '由波音 747-200B 改装的两架总统专机的空军型号'],
    ['安德鲁斯', 'Joint Base Andrews', '两架总统专机的驻地，在马里兰州'],
    ['空中加油', 'aerial refueling', '让专机在空中补充燃油、不必落地'],
    ['机头前门', 'forward door', '总统和客人登机的入口'],
    ['机尾后门', 'aft door', '随行记者登机的入口'],
    ['医疗室', 'medical suite', '可以做手术、随机有医生的舱室'],
    ['会议室', 'conference room', '可坐 8 人、也当餐厅用的舱室'],
    ['总统徽章', 'presidential seal', '海雕、橄榄枝与 13 支箭组成的总统标志']
  ];
  function af1Cards() { return AF1_CARDS.map(function (w) { return { term: w[0], en: w[1], meaning: w[2] }; }); }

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

  /** The daily brief: five items, each a question with four answers and exactly one right one.
      cards: [{ term, en?, meaning }]; fewer than four usable cards falls back to the aircraft deck. */
  function buildBrief(cards, seed) {
    var r = rng(seed || 20261201);
    var valid = (cards || []).filter(function (c) { return c && c.term && (c.meaning || c.en); });
    if (valid.length < 4) valid = af1Cards();
    var picks = shuffle(valid, r).slice(0, Math.min(5, valid.length));
    var heads = ['一 · 要情', '二 · 要情', '三 · 要情', '四 · 要情', '五 · 要情'];
    return picks.map(function (c, i) {
      var mode = c.meaning ? (c.en && c.en !== c.term && i % 2 ? 'en' : 'meaning') : 'en';
      var prompt, right, pool;
      if (mode === 'meaning') {
        prompt = '「' + c.meaning + '」说的是哪一项？'; right = c.term;
        pool = valid.map(function (x) { return x.term; });
      } else {
        prompt = '「' + c.term + '」的英文是？'; right = c.en;
        pool = valid.map(function (x) { return x.en || x.term; });
      }
      var others = shuffle(pool.filter(function (x, k, a) { return x && x !== right && a.indexOf(x) === k; }), r).slice(0, 3);
      return { head: heads[i], term: c.term, prompt: prompt, right: right, options: shuffle(others.concat([right]), r) };
    });
  }

  /** Flight readout at time t (seconds): a gentle wander around cruise so the numbers feel alive. */
  function flight(t) {
    var alt = 39000 + Math.round(Math.sin(t / 97) * 40 / 10) * 10;
    var gs = 548 + Math.round(Math.sin(t / 41) * 6);
    var oat = -57 + Math.round(Math.sin(t / 133));
    return { alt: alt, fl: 'FL' + Math.round(alt / 100), gs: gs, mach: 0.84, oat: oat, hdg: 268 };
  }

  var api = {
    PROFILE: PROFILE, WIN_BAND: WIN_BAND, CABIN: CABIN, DOORS: DOORS, WIN: WIN, AREAS: AREAS, FURN: FURN, SOLIDS: SOLIDS,
    HOTSPOTS: HOTSPOTS, FACTS: FACTS, RADIUS: R,
    windows: windows, inside: inside, move: move, roomAt: roomAt,
    af1Cards: af1Cards, buildBrief: buildBrief, flight: flight, rng: rng
  };
  root.AF1Plan = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
