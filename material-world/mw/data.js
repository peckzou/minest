/* Minest · 我的物质世界 (My Material World) — fifty things a person uses from the day they are born, where each one
   stands on the Marble archipelago, and what it can teach. Seventeen of them live in eight architectural brand houses
   (Apple, Tesla, Coca-Cola, LEGO, Nike, IKEA, Nintendo, Pampers); the rest stand along winding coastal paths, harbour
   decks, and hillside gardens in the order life brings them. Loads in node for tests. */
(function (root) {
  'use strict';
  var SUBJECTS = [
    ['earth', '地球与天空', 'Earth and sky', '#3f7fd9'], ['history', '历史与地方', 'History and places', '#d9663f'], ['care', '爱护世界', 'Caring for the world', '#2fa56b'], ['art', '艺术与音乐', 'Art and music', '#e0a81f'],
    ['words', '文字与故事', 'Words and stories', '#d94f7a'], ['life', '生命', 'Living things', '#6aa82f'], ['math', '数学', 'Maths', '#7a5fd0'], ['make', '制造与动手', 'Making', '#c2452f']
  ].map(function (s) { return { id: s[0], name: s[1], en: s[2], color: s[3] }; });
  var STAGES = [['出生', '0–1 岁'], ['幼儿', '1–5 岁'], ['上学', '6–12 岁'], ['少年', '13–18 岁'], ['成家', '成年 · 家里'], ['远行', '成年 · 工作与出行']].map(function (s, i) { return { id: i, name: s[0], age: s[1] }; });
  var NODES = [
    ['plastic', 'make', '塑料', '从石油里做出来的材料，轻、便宜、很难消失。'], ['glass', 'make', '玻璃', '沙子烧熔后冷却成的透明固体。'], ['metal', 'make', '金属', '从矿石里炼出来，能导电、能弯、能回收。'], ['paper', 'make', '纸', '把木头的纤维打散再压平。'],
    ['wheel', 'make', '轮子', '把拖变成滚，省下大部分力气。'], ['factory', 'make', '流水线', '一件东西分成许多步，每步只做一件事。'],
    ['cotton', 'life', '棉与布', '植物的纤维纺成线、织成布。'], ['wood', 'life', '木头', '树长出来的材料，能再长。'], ['rubber', 'life', '橡胶', '有弹性的材料，最早来自橡胶树的汁。'], ['body', 'life', '身体', '东西是照着人的手、脚、眼睛做的。'], ['food', 'life', '吃与喝', '身体要的水、糖、盐和蛋白质。'], ['sleep', 'life', '睡眠', '长身体和记东西都在睡着的时候。'],
    ['electric', 'earth', '电', '电子在导线里流动，带着能量。'], ['battery', 'earth', '电池', '把电存成化学能，要用时再放出来。'], ['pressure', 'earth', '压强与气', '气体被挤在小地方，就会往外推。'], ['light', 'earth', '光', '走直线、会反射、能被镜片弯折。'], ['gravity', 'earth', '重力与平衡', '东西往下掉，站稳要靠重心。'],
    ['number', 'math', '数与计数', '一个一个地数，再学会一组一组地数。'], ['time', 'math', '时间', '把一天切成小时、分、秒。'], ['measure', 'math', '测量', '长度、重量、温度：和一个标准比。'], ['chip', 'math', '芯片与计算', '几十亿个开关，只会 0 和 1。'], ['shape', 'math', '形状与结构', '三角形稳，圆能滚，凸点能咬合。'],
    ['sound', 'art', '声音', '空气的振动，快是高音，慢是低音。'], ['color', 'art', '颜色', '三种颜色的光能混出所有颜色。'], ['design', 'art', '设计', '好用和好看，是同一件事的两面。'], ['play', 'art', '玩', '规则、想象和一次次再来。'],
    ['alphabet', 'words', '文字', '把声音和意思画成符号。'], ['story', 'words', '故事', '有开头、有麻烦、有结尾。'], ['internet', 'words', '网络', '世界上的电脑互相传话。'], ['brand', 'words', '名字与品牌', '一个名字怎样让人记住一样东西。'],
    ['invent', 'history', '发明', '有人第一次把它做出来的那一天。'], ['trade', 'history', '贸易与钱', '我有的换你有的，后来有了钱。'], ['map', 'history', '地图与出行', '知道自己在哪儿，要去哪儿。'], ['home', 'history', '家', '人怎样把一个地方住成家。'],
    ['recycle', 'care', '回收', '用完的东西变回材料。'], ['energy', 'care', '能源', '动起来的力气从哪儿来，烧掉了什么。'], ['water', 'care', '水', '干净的水很少，用过要还回去。'], ['safety', 'care', '安全', '为了不受伤而想出来的办法。']
  ].map(function (n) { return { id: n[0], subject: n[1], name: n[2], about: n[3] }; });

  var BRANDS = [
    ['apple', 'Apple', '苹果', '#d6d9df', 'glass', '1976 年在车库里起步，把电脑做成人人会用的东西。'],
    ['tesla', 'Tesla', '特斯拉', '#d6303a', 'wing', '让电动车从玩具变成很多人想要的车。'],
    ['cocacola', 'Coca-Cola', '可口可乐', '#e0222b', 'round', '1886 年的一种糖水，靠一个瓶子的形状被全世界认出来。'],
    ['lego', 'LEGO', '乐高', '#f2be1a', 'block', '丹麦木匠做的积木：1958 年的砖和今天的还能拼在一起。'],
    ['nike', 'Nike', '耐克', '#f26a1b', 'wing', '从用华夫饼机压鞋底开始的跑鞋公司。'],
    ['ikea', 'IKEA', '宜家', '#1f5fbf', 'gable', '把家具拆成平板装箱，让你自己拧起来。'],
    ['nintendo', 'Nintendo', '任天堂', '#e4002b', 'kyoto', '1889 年做花札纸牌的小店，后来做了马力欧。'],
    ['pampers', 'Pampers', '帮宝适', '#24a89c', 'cottage', '1961 年，一位外公不想再洗尿布，做出了一次性纸尿裤。']
  ].map(function (b) { return { id: b[0], name: b[1], zh: b[2], color: b[3], roof: b[4], about: b[5] }; });

  var RAW = [
    ['diaper', '🧷', '纸尿裤', 'Diaper', 0, 'pampers', 'box', '#f4f1e6', ['plastic', 'water', 'invent'], '出生后第一件穿在身上的东西；里面的小颗粒能吸住自身重量几百倍的水。'],
    ['bottle', '🍼', '奶瓶', 'Baby bottle', 0, '', 'bottle', '#bfe3f5', ['pressure', 'food', 'measure'], '瓶身上的刻度，是人这辈子遇到的第一把尺。'],
    ['blanket', '🧣', '小毯子', 'Blanket', 0, '', 'box', '#f3c9d3', ['cotton', 'sleep', 'home'], '柔软、有熟悉的味道，很多人一直留到长大。'],
    ['crib', '🛏', '婴儿床', 'Crib', 0, 'ikea', 'bed', '#e8d2a8', ['wood', 'sleep', 'safety'], '栏杆的间距是量过的：伸得出手，卡不住头。'],
    ['stroller', '👶', '婴儿车', 'Stroller', 0, '', 'cart', '#5a6f8c', ['wheel', 'map', 'design'], '第一次出门看世界，是坐着被推出去的。'],
    ['pacifier', '😴', '安抚奶嘴', 'Pacifier', 0, '', 'ball', '#ffd27a', ['rubber', 'body', 'sleep'], '吸吮本身就能让婴儿安静下来。'],
    ['rattle', '🔔', '摇铃', 'Rattle', 0, '', 'ball', '#f08a5d', ['sound', 'play', 'body'], '摇一下就响：第一次发现「是我让它发生的」。'],
    ['carseat', '💺', '安全座椅', 'Car seat', 0, '', 'chair', '#444b59', ['safety', 'gravity', 'invent'], '刹车时，把一个小身体的冲力分散到最结实的地方。'],
    ['duplo', '🧱', '大颗粒积木', 'DUPLO bricks', 1, 'lego', 'brick', '#e23b3b', ['shape', 'play', 'number'], '比普通积木大一倍，小手抓得住，也吞不下去。'],
    ['picturebook', '📖', '绘本', 'Picture book', 1, '', 'book', '#f4a13a', ['story', 'paper', 'color'], '还不识字的时候，先学会了读图。'],
    ['crayon', '🖍', '蜡笔', 'Crayons', 1, '', 'stick', '#e4573d', ['color', 'play', 'invent'], '蜡加颜料：不用水，不会洒，画哪儿是哪儿。'],
    ['spoon', '🥄', '勺子', 'Spoon', 1, '', 'stick', '#c9ced6', ['metal', 'food', 'body'], '自己把饭送进嘴里，是很大的一步。'],
    ['cup', '🥤', '水杯', 'Cup', 1, '', 'cup', '#7cc4e8', ['water', 'gravity', 'recycle'], '端平了才不洒：用手学重力。'],
    ['toothbrush', '🪥', '牙刷', 'Toothbrush', 1, '', 'stick', '#55c2b0', ['body', 'plastic', 'time'], '每天两次、每次两分钟，是最早的「习惯」。'],
    ['shoes', '👟', '第一双鞋', 'First shoes', 1, '', 'shoe', '#f0d14a', ['rubber', 'body', 'measure'], '脚每几个月就长一号。'],
    ['ball', '⚽', '皮球', 'Ball', 1, '', 'ball', '#ffffff', ['pressure', 'play', 'shape'], '里面只是空气，却能弹起来。'],
    ['teddy', '🧸', '玩偶', 'Teddy bear', 1, '', 'ball', '#b9834f', ['cotton', 'story', 'sleep'], '给它起名字、替它说话：最早的讲故事。'],
    ['tricycle', '🚲', '三轮车', 'Tricycle', 1, '', 'cart', '#e23b3b', ['wheel', 'gravity', 'energy'], '三个轮子不会倒；第一次靠自己的腿走得比跑快。'],
    ['lego', '🧩', '乐高积木', 'LEGO bricks', 2, 'lego', 'brick', '#1f7fd6', ['shape', 'factory', 'design'], '每块砖的误差比头发丝还小，所以总能咬紧。'],
    ['pencil', '✏️', '铅笔', 'Pencil', 2, '', 'stick', '#f2c13d', ['wood', 'alphabet', 'invent'], '里面不是铅，是石墨和黏土。'],
    ['notebook', '📓', '作业本', 'Notebook', 2, '', 'book', '#3f7fd9', ['paper', 'alphabet', 'number'], '格子和横线，是帮手也是规矩。'],
    ['schoolbag', '🎒', '书包', 'School bag', 2, '', 'box', '#d94f7a', ['cotton', 'body', 'measure'], '装满时不该超过体重的十分之一。'],
    ['ruler', '📏', '尺子', 'Ruler', 2, '', 'stick', '#f4f1e6', ['measure', 'number', 'shape'], '一厘米在全世界都一样长，这件事并不简单。'],
    ['bicycle', '🚴', '自行车', 'Bicycle', 2, '', 'cart', '#2fa56b', ['wheel', 'gravity', 'energy'], '最省力的出行机器：同样的力气，能走步行的四五倍远。'],
    ['watch', '⌚', '手表', 'Watch', 2, '', 'watch', '#444b59', ['time', 'number', 'metal'], '学会看表，就学会了「等一会儿」是多久。'],
    ['switch', '🎮', 'Switch 游戏机', 'Nintendo Switch', 2, 'nintendo', 'console', '#e4002b', ['play', 'chip', 'story'], '能接电视也能拿着走的游戏机。'],
    ['basketball', '🏀', '篮球', 'Basketball', 2, 'nike', 'ball', '#e8742a', ['pressure', 'play', 'rubber'], '表面的小凸点，是为了让手抓得住。'],
    ['coke', '🥤', '可口可乐玻璃瓶', 'Coca-Cola bottle', 2, 'cocacola', 'bottle', '#7fb9a5', ['glass', 'brand', 'design'], '1915 年设计时的要求是：摸黑、打碎了也认得出来。'],
    ['can', '🥫', '易拉罐', 'Aluminium can', 2, 'cocacola', 'can', '#e0222b', ['metal', 'recycle', 'pressure'], '铝罐回收再做成新罐，大约只要两个月。'],
    ['glasses', '👓', '眼镜', 'Glasses', 3, '', 'watch', '#2b2f38', ['light', 'glass', 'body'], '两片弯曲的透明片，把光重新对到眼底。'],
    ['iphone', '📱', 'iPhone', 'iPhone', 3, 'apple', 'phone', '#1c1c1e', ['chip', 'glass', 'internet'], '2007 年把电话、音乐和上网放进一块玻璃。'],
    ['airpods', '🎧', 'AirPods', 'AirPods', 3, 'apple', 'box', '#ffffff', ['sound', 'battery', 'design'], '每只耳机里都有电池、芯片和麦克风。'],
    ['sneakers', '👟', '跑鞋', 'Running shoes', 3, 'nike', 'shoe', '#f26a1b', ['rubber', 'brand', 'factory'], '鞋底的气垫把落地的冲击变成回弹。'],
    ['jeans', '👖', '牛仔裤', 'Jeans', 3, '', 'box', '#3d5f9c', ['cotton', 'trade', 'water'], '做一条牛仔裤要用几千升水。'],
    ['guitar', '🎸', '吉他', 'Guitar', 3, '', 'stick', '#b9834f', ['sound', 'wood', 'play'], '弦越短越紧，声音越高。'],
    ['idcard', '🪪', '证件与钥匙', 'ID and keys', 3, '', 'phone', '#d9d2bf', ['trade', 'safety', 'home'], '第一把自己的钥匙：可以自己回家了。'],
    ['macbook', '💻', 'MacBook', 'MacBook', 3, 'apple', 'laptop', '#c9ced6', ['chip', 'metal', 'internet'], '外壳是用一整块铝铣出来的。'],
    ['bed', '🛌', '床与床垫', 'Bed', 4, '', 'bed', '#e9e4d6', ['sleep', 'home', 'body'], '人一生约三分之一的时间在它上面。'],
    ['billy', '📚', '毕利书架', 'BILLY bookcase', 4, 'ikea', 'shelf', '#f4f1e6', ['wood', 'factory', 'home'], '1979 年至今卖出了上亿个。'],
    ['chair', '🪑', '椅子', 'Chair', 4, 'ikea', 'chair', '#f2c13d', ['design', 'body', 'gravity'], '四条腿总有一条不着地，三条腿永远站得稳。'],
    ['fridge', '🧊', '冰箱', 'Refrigerator', 4, '', 'tower', '#dfe5ea', ['electric', 'food', 'energy'], '它不是在「制冷」，是在把热搬到外面去。'],
    ['washer', '🫧', '洗衣机', 'Washing machine', 4, '', 'tower', '#f4f6f8', ['water', 'electric', 'invent'], '有人说它是改变世界最多的发明：省下了无数小时。'],
    ['lightbulb', '💡', '电灯', 'Light bulb', 4, '', 'ball', '#ffe9a8', ['light', 'electric', 'energy'], 'LED 用白炽灯十分之一的电，发出一样亮的光。'],
    ['mug', '☕', '咖啡杯', 'Mug', 4, '', 'cup', '#ffffff', ['food', 'trade', 'design'], '杯子里的咖啡豆，多半来自赤道附近。'],
    ['pan', '🍳', '锅', 'Pan', 4, '', 'cup', '#3a3f47', ['metal', 'food', 'energy'], '铁、铝、铜：导热快慢决定了菜怎么熟。'],
    ['applewatch', '⌚', 'Apple Watch', 'Apple Watch', 4, 'apple', 'watch', '#2b2f38', ['body', 'chip', 'time'], '背面的绿光在数你的心跳。'],
    ['model3', '🚗', 'Model 3', 'Tesla Model 3', 5, 'tesla', 'car', '#d6303a', ['battery', 'energy', 'wheel'], '地板下面铺着几千节电池。'],
    ['charger', '🔌', '超级充电桩', 'Supercharger', 5, 'tesla', 'tower', '#ffffff', ['electric', 'map', 'energy'], '充电站连成网，电动车才能跑长途。'],
    ['suitcase', '🧳', '行李箱', 'Suitcase', 5, '', 'box', '#3f7fd9', ['wheel', 'map', 'invent'], '给箱子装轮子，是 1970 年才有人想到的。'],
    ['card', '💳', '银行卡', 'Bank card', 5, '', 'phone', '#2fa56b', ['trade', 'chip', 'number'], '一块塑料加一个芯片，代替了一袋硬币。']
  ];
  var THINGS = RAW.map(function (r, i) { return { num: i + 1, id: r[0], icon: r[1], name: r[2], en: r[3], stage: r[4], brand: r[5], shape: r[6], color: r[7], ideas: r[8], about: r[9] }; });
  function by(a) { var m = {}; a.forEach(function (x) { m[x.id] = x; }); return m; }
  var T = by(THINGS), N = by(NODES), B = by(BRANDS), S = by(SUBJECTS);

  /* Organic asymmetric Marble archipelago layout:
     - NW (-17, -18): Twin-peaked limestone crag & waterfall feeding a central turquoise lagoon (4, 4).
     - Eight brand houses nestled around the hillside meadows, harbour bay & coastalpromontories, facing local plazas.
     - 33 life-stage exhibits winding organically from Nursery Cove (SW) -> Meadow Village (SE) -> Harbour & East Bay ->
       North Orchard Terrace -> West Cliff Overlook. */
  var HOUSE_SITES = {
    pampers:  { x: -24.0, z:  21.0, face:  2.42 },
    lego:     { x:  -4.0, z:  29.5, face:  1.70 },
    cocacola: { x:  17.0, z:  25.0, face:  0.97 },
    nintendo: { x:  27.0, z:   9.5, face:  0.34 },
    apple:    { x:  27.0, z: -13.5, face: -0.46 },
    tesla:    { x:   6.0, z: -29.0, face: -1.37 },
    nike:     { x: -13.5, z: -31.5, face: -1.98 },
    ikea:     { x: -31.0, z:   0.5, face:  3.12 }
  };

  // 33 coastal exhibits placed along the outer shoreline promenade (r ~ 38..45), well outside all pavilion forecourts
  var COAST_PATH = (function () {
    var pts = [], N = 33;
    for (var i = 0; i < N; i++) {
      // Sweep around the island from SW Nursery Cove -> South Bay (skipping pier gap around a=1.48) -> East -> North -> West
      var t = i / N;
      var a = 2.05 + t * (Math.PI * 2 - 0.28);
      // Leave harbour channel open around a = 1.48 (x ~ 3.5, z ~ 42)
      var r = 40.8 + Math.sin(a * 2 + 0.4) * 2.2 + Math.cos(a * 3 - 0.9) * 1.4 + (i % 2) * 1.1;
      pts.push([+(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2)]);
    }
    return pts;
  })();

  function layout() {
    var out = { things: {}, houses: {}, nodes: {} };
    BRANDS.forEach(function (b) {
      var st = HOUSE_SITES[b.id], mine = THINGS.filter(function (t) { return t.brand === b.id; });
      out.houses[b.id] = { x: st.x, z: st.z, a: st.face, n: mine.length };
      mine.forEach(function (t, k) {
        var off = (k - (mine.length - 1) / 2) * 3.75;
        out.things[t.id] = {
          x: st.x - Math.sin(st.face) * off + Math.cos(st.face) * 1.65,
          z: st.z + Math.cos(st.face) * off + Math.sin(st.face) * 1.65,
          a: st.face,
          house: b.id
        };
      });
    });
    var free = THINGS.filter(function (t) { return !t.brand; });
    free.forEach(function (t, k) {
      var pt = COAST_PATH[k] || [Math.cos(k) * 36, Math.sin(k) * 36];
      var a = Math.atan2(pt[1], pt[0]);
      out.things[t.id] = { x: pt[0], z: pt[1], a: a, k: k, n: free.length };
    });
    SUBJECTS.forEach(function (s, si) {
      var mine = NODES.filter(function (n) { return n.subject === s.id; }), a0 = si / SUBJECTS.length * Math.PI * 2;
      mine.forEach(function (n, k) {
        var a = a0 + (k - (mine.length - 1) / 2) * 0.15, r = 22 + (k % 3) * 13 + si % 2 * 6;
        out.nodes[n.id] = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: -22 - (k % 4) * 10 - (si % 3) * 5 };
      });
    });
    return out;
  }

  var api = {
    SUBJECTS: SUBJECTS, STAGES: STAGES, NODES: NODES, BRANDS: BRANDS, THINGS: THINGS,
    thing: function (id) { return T[id] || null; }, node: function (id) { return N[id] || null; },
    brand: function (id) { return B[id] || null; }, subject: function (id) { return S[id] || null; },
    layout: layout,
    threads: function () { var n = 0; THINGS.forEach(function (t) { n += t.ideas.length; }); return n; },
    NOTE: '这五十件是一份挑选，不是量出来的排名：选的是多数人从出生到成年都会用到的东西。品牌名只用来说明它是谁家的产品。'
  };
  root.MaterialWorld = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
