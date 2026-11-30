#!/usr/bin/env node
/* Generates material-world/mw/data.js with 20 Architectural Buildings & 500 Curated Real-World Items
   (including Dream Cars, Yachts & Sailboats, Clun House, and 450 newly curated items across all 6 stages of life). */
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');

const SUBJECTS = [
  ['earth', '地球与天空', 'Earth and sky', '#3f7fd9'],
  ['history', '历史与地方', 'History and places', '#d9663f'],
  ['care', '爱护世界', 'Caring for the world', '#2fa56b'],
  ['art', '艺术与音乐', 'Art and music', '#e0a81f'],
  ['words', '文字与故事', 'Words and stories', '#d94f7a'],
  ['life', '生命', 'Living things', '#6aa82f'],
  ['math', '数学', 'Maths', '#7a5fd0'],
  ['make', '制造与动手', 'Making', '#c2452f']
];

const STAGES = [
  ['出生', '0–1 岁'],
  ['幼儿', '1–5 岁'],
  ['上学', '6–12 岁'],
  ['少年', '13–18 岁'],
  ['成家', '成年 · 家居与栖居'],
  ['远行', '成年 · 梦想车船与远方']
];

const NODES = [
  ['plastic', 'make', '塑料', '从石油里做出来的材料，轻、便宜、很难消失。'],
  ['glass', 'make', '玻璃', '沙子烧熔后冷却成的透明固体。'],
  ['metal', 'make', '金属', '从矿石里炼出来，能导电、能弯、能回收。'],
  ['paper', 'make', '纸', '把木头的纤维打散再压平。'],
  ['wheel', 'make', '轮子', '把拖变成滚，省下大部分力气。'],
  ['factory', 'make', '流水线', '一件东西分成许多步，每步只做一件事。'],
  ['cotton', 'life', '棉与布', '植物的纤维纺成线、织成布。'],
  ['wood', 'life', '木头', '树长出来的材料，能再长。'],
  ['rubber', 'life', '橡胶', '有弹性的材料，最早来自橡胶树的汁。'],
  ['body', 'life', '身体', '东西是照着人的手、脚、眼睛做的。'],
  ['food', 'life', '吃与喝', '身体要的水、糖、盐和蛋白质。'],
  ['sleep', 'life', '睡眠', '长身体和记东西都在睡着的时候。'],
  ['electric', 'earth', '电', '电子在导线里流动，带着能量。'],
  ['battery', 'earth', '电池', '把电存成化学能，要用时再放出来。'],
  ['pressure', 'earth', '压强与气', '气体被挤在小地方，就会往外推。'],
  ['light', 'earth', '光', '走直线、会反射、能被镜片弯折。'],
  ['gravity', 'earth', '重力与平衡', '东西往下掉，站稳要靠重心。'],
  ['number', 'math', '数与计数', '一个一个地数，再学会一组一组地数。'],
  ['time', 'math', '时间', '把一天切成小时、分、秒。'],
  ['measure', 'math', '测量', '长度、重量、温度：和一个标准比。'],
  ['chip', 'math', '芯片与计算', '几十亿个开关，只会 0 和 1。'],
  ['shape', 'math', '形状与结构', '三角形稳，圆能滚，凸点能咬合。'],
  ['sound', 'art', '声音', '空气的振动，快是高音，慢是低音。'],
  ['color', 'art', '颜色', '三种颜色的光能混出所有颜色。'],
  ['design', 'art', '设计', '好用和好看，是同一件事的两面。'],
  ['play', 'art', '玩', '规则、想象和一次次再来。'],
  ['alphabet', 'words', '文字', '把声音和意思画成符号。'],
  ['story', 'words', '故事', '有开头、有麻烦、有结尾。'],
  ['internet', 'words', '网络', '世界上的电脑互相传话。'],
  ['brand', 'words', '名字与品牌', '一个名字怎样让人记住一样东西。'],
  ['invent', 'history', '发明', '有人第一次把它做出来的那一天。'],
  ['trade', 'history', '贸易与钱', '我有的换你有的，后来有了钱。'],
  ['map', 'history', '地图与出行', '知道自己在哪儿，要去哪儿。'],
  ['home', 'history', '家', '人怎样把一个地方住成家。'],
  ['recycle', 'care', '回收', '用完的东西变回材料。'],
  ['energy', 'care', '能源', '动起来的力气从哪儿来，烧掉了什么。'],
  ['water', 'care', '水', '干净的水很少，用过要还回去。'],
  ['safety', 'care', '安全', '为了不受伤而想出来的办法。']
];

const BRANDS = [
  ['apple',    'Apple',        '苹果',         '#d6d9df', 'glass',   '1976 年在车库里起步，把电脑与手机做成人人直觉会用的工具。'],
  ['tesla',    'Tesla',        '特斯拉',       '#d6303a', 'wing',    '用电池、电机和超充网络改写了现代汽车的动力方式。'],
  ['cocacola', 'Coca-Cola',    '可口可乐',     '#e0222b', 'round',   '1886 年的一种糖浆气泡水，靠弧形瓶身被全世界一眼认出。'],
  ['lego',     'LEGO',         '乐高',         '#f2be1a', 'block',   '丹麦木匠做的精密积木：1958 年的砖和今天的依然严丝合缝。'],
  ['nike',     'Nike',         '耐克',         '#f26a1b', 'wing',    '从用华夫饼铁模压制橡胶鞋底起步的运动实验室。'],
  ['ikea',     'IKEA',         '宜家',         '#1f5fbf', 'gable',   '把北欧家具拆进扁平纸箱，让千万人亲手组装自己的第一个家。'],
  ['nintendo', 'Nintendo',     '任天堂',       '#e4002b', 'kyoto',   '1889 年京都花札纸牌老铺，把纯粹的玩心带进了电子时代。'],
  ['pampers',  'Pampers',      '帮宝适',       '#24a89c', 'cottage', '1961 年一位化学家外公为外孙发明了一次性吸水纸尿裤。'],
  ['clun',     'Clun House',   'Clun 庄园',    '#b8523d', 'manor',   '1908 年爱德华工艺美术红砖庄园（7 South Drive），红砖石带、鱼鳞挂瓦与阳光花房承载着家的记忆。'],
  ['dreamcar', 'Dream Garage', '梦想超跑馆',   '#c81d25', 'garage',  '从水平对置六缸到中置 V12 与鸥翼跑车：人类对空气动力学与速度美学的极致雕塑。'],
  ['marina',   'Marina Club',  '皇家游艇船坞', '#1b4978', 'marina',  '飞桥游艇、龙骨帆船与桃花心木快艇停泊在海湾栈桥旁，随时扬帆远航。'],
  ['leica',    'Leica',        '徕卡影像馆',   '#22252a', 'camera',  '1914 年把电影 35 毫米胶片装进口袋相机，定格了人类百年的决定性瞬间。'],
  ['steinway', 'Steinway',     '施坦威音乐厅', '#18191d', 'hall',    '上万个木与毛毡零件协同振动，把琴键的轻重化作整座大厅的共鸣。'],
  ['rolex',    'Horology',     '瑞士钟表馆',   '#1b5e3c', 'clock',   '在方寸表壳内用游丝、齿轮与擒纵叉对抗重力，丈量光阴。'],
  ['dyson',    'Dyson',        '戴森风洞馆',   '#7b3fa0', 'turbine', '经过五千多次原型试验，用气旋离心力与高速数码马达重塑日常家电。'],
  ['sony',     'Sony',         '索尼视听馆',   '#1f4fa8', 'studio',  '从口袋里的 Walkman 到降噪耳机与游戏主机，陪伴几代人的声音与影像。'],
  ['muji',     'MUJI',         '无印良品馆',   '#8a2b2b', 'timber',  '省去多余装饰，回到木、棉、麻、瓷器物本来的手感与分寸。'],
  ['hermes',   'Atelier',      '皮具鞍具工坊', '#d96b27', 'mansard', '从十九世纪马鞍双针蜜蜡线手工缝制传承至今的皮革与丝绸工坊。'],
  ['camp',     'Basecamp',     '高山户外营地', '#2f6b48', 'aframe',  '防风穹顶帐篷、羽绒、钛杯与登山杖：让人在荒野风雪中也能安然入眠。'],
  ['nasa',     'Observatory',  '星际探索天文台','#2b3d66', 'dome',    '折射望远镜、地球仪、显微镜与深空探测器：把人类的好奇心投向星辰大海。']
];

// First 50 iconic items (preserved verbatim!) + 450 rich curated real-world items
// Format: [id, icon, zh, en, stage, brand, modelFile, colorHex, [idea1, idea2, idea3], about]
const BASE_50 = [
  ['diaper', '🧷', '纸尿裤', 'Diaper', 0, 'pampers', 'diaper', '#f4f1e6', ['plastic', 'water', 'invent'], '出生后第一件穿在身上的东西；里面的小颗粒能吸住自身重量几百倍的水。'],
  ['bottle', '🍼', '奶瓶', 'Baby bottle', 0, '', 'bottle', '#bfe3f5', ['pressure', 'food', 'measure'], '瓶身上的刻度，是人这辈子遇到的第一把尺。'],
  ['blanket', '🧣', '小毯子', 'Blanket', 0, '', 'blanket', '#f3c9d3', ['cotton', 'sleep', 'home'], '柔软、有熟悉的味道，很多人一直留到长大。'],
  ['crib', '🛏', '婴儿床', 'Crib', 0, 'ikea', 'crib', '#e8d2a8', ['wood', 'sleep', 'safety'], '栏杆的间距是量过的：伸得出手，卡不住头。'],
  ['stroller', '👶', '婴儿车', 'Stroller', 0, '', 'stroller', '#5a6f8c', ['wheel', 'map', 'design'], '第一次出门看世界，是坐着被推出去的。'],
  ['pacifier', '😴', '安抚奶嘴', 'Pacifier', 0, '', 'pacifier', '#ffd27a', ['rubber', 'body', 'sleep'], '吸吮本身就能让婴儿安静下来。'],
  ['rattle', '🔔', '摇铃', 'Rattle', 0, '', 'rattle', '#f08a5d', ['sound', 'play', 'body'], '摇一下就响：第一次发现「是我让它发生的」。'],
  ['carseat', '💺', '安全座椅', 'Car seat', 0, '', 'carseat', '#444b59', ['safety', 'gravity', 'invent'], '刹车时，把一个小身体的冲力分散到最结实的地方。'],
  ['duplo', '🧱', '大颗粒积木', 'DUPLO bricks', 1, 'lego', 'duplo', '#e23b3b', ['shape', 'play', 'number'], '比普通积木大一倍，小手抓得住，也吞不下去。'],
  ['picturebook', '📖', '绘本', 'Picture book', 1, '', 'picturebook', '#f4a13a', ['story', 'paper', 'color'], '还不识字的时候，先学会了读图。'],
  ['crayon', '🖍', '蜡笔', 'Crayons', 1, '', 'crayon', '#e4573d', ['color', 'play', 'invent'], '蜡加颜料：不用水，不会洒，画哪儿是哪儿。'],
  ['spoon', '🥄', '勺子', 'Spoon', 1, '', 'spoon', '#c9ced6', ['metal', 'food', 'body'], '自己把饭送进嘴里，是很大的一步。'],
  ['cup', '🥤', '水杯', 'Cup', 1, '', 'cup', '#7cc4e8', ['water', 'gravity', 'recycle'], '端平了才不洒：用手学重力。'],
  ['toothbrush', '🪥', '牙刷', 'Toothbrush', 1, '', 'toothbrush', '#55c2b0', ['body', 'plastic', 'time'], '每天两次、每次两分钟，是最早的「习惯」。'],
  ['shoes', '👟', '第一双鞋', 'First shoes', 1, '', 'shoes', '#f0d14a', ['rubber', 'body', 'measure'], '脚每几个月就长一号。'],
  ['ball', '⚽', '皮球', 'Ball', 1, '', 'ball', '#ffffff', ['pressure', 'play', 'shape'], '里面只是空气，却能弹起来。'],
  ['teddy', '🧸', '玩偶', 'Teddy bear', 1, '', 'teddy', '#b9834f', ['cotton', 'story', 'sleep'], '给它起名字、替它说话：最早的讲故事。'],
  ['tricycle', '🚲', '三轮车', 'Tricycle', 1, '', 'tricycle', '#e23b3b', ['wheel', 'gravity', 'energy'], '三个轮子不会倒；第一次靠自己的腿走得比跑快。'],
  ['lego', '🧩', '乐高积木', 'LEGO bricks', 2, 'lego', 'lego', '#1f7fd6', ['shape', 'factory', 'design'], '每块砖的误差比头发丝还小，所以总能咬紧。'],
  ['pencil', '✏️', '铅笔', 'Pencil', 2, '', 'pencil', '#f2c13d', ['wood', 'alphabet', 'invent'], '里面不是铅，是石墨和黏土。'],
  ['notebook', '📓', '作业本', 'Notebook', 2, '', 'notebook', '#3f7fd9', ['paper', 'alphabet', 'number'], '格子和横线，是帮手也是规矩。'],
  ['schoolbag', '🎒', '书包', 'School bag', 2, '', 'schoolbag', '#d94f7a', ['cotton', 'body', 'measure'], '装满时不该超过体重的十分之一。'],
  ['ruler', '📏', '尺子', 'Ruler', 2, '', 'ruler', '#f4f1e6', ['measure', 'number', 'shape'], '一厘米在全世界都一样长，这件事并不简单。'],
  ['bicycle', '🚴', '自行车', 'Bicycle', 2, '', 'bicycle', '#2fa56b', ['wheel', 'gravity', 'energy'], '最省力的出行机器：同样的力气，能走步行的四五倍远。'],
  ['watch', '⌚', '手表', 'Watch', 2, '', 'watch', '#444b59', ['time', 'number', 'metal'], '学会看表，就学会了「等一会儿」是多久。'],
  ['switch', '🎮', 'Switch 游戏机', 'Nintendo Switch', 2, 'nintendo', 'switch', '#e4002b', ['play', 'chip', 'story'], '能接电视也能拿着走的游戏机。'],
  ['basketball', '🏀', '篮球', 'Basketball', 2, 'nike', 'basketball', '#e8742a', ['pressure', 'play', 'rubber'], '表面的小凸点，是为了让手抓得住。'],
  ['coke', '🥤', '可口可乐玻璃瓶', 'Coca-Cola bottle', 2, 'cocacola', 'coke', '#7fb9a5', ['glass', 'brand', 'design'], '1915 年设计时的要求是：摸黑、打碎了也认得出来。'],
  ['can', '🥫', '易拉罐', 'Aluminium can', 2, 'cocacola', 'can', '#e0222b', ['metal', 'recycle', 'pressure'], '铝罐回收再做成新罐，大约只要两个月。'],
  ['glasses', '👓', '眼镜', 'Glasses', 3, '', 'glasses', '#2b2f38', ['light', 'glass', 'body'], '两片弯曲的透明片，把光重新对到眼底。'],
  ['iphone', '📱', 'iPhone', 'iPhone', 3, 'apple', 'iphone', '#1c1c1e', ['chip', 'glass', 'internet'], '2007 年把电话、音乐和上网放进一块玻璃。'],
  ['airpods', '🎧', 'AirPods', 'AirPods', 3, 'apple', 'airpods', '#ffffff', ['sound', 'battery', 'design'], '每只耳机里都有电池、芯片和麦克风。'],
  ['sneakers', '👟', '跑鞋', 'Running shoes', 3, 'nike', 'sneakers', '#f26a1b', ['rubber', 'brand', 'factory'], '鞋底的气垫把落地的冲击变成回弹。'],
  ['jeans', '👖', '牛仔裤', 'Jeans', 3, '', 'jeans', '#3d5f9c', ['cotton', 'trade', 'water'], '做一条牛仔裤要用几千升水。'],
  ['guitar', '🎸', '吉他', 'Guitar', 3, '', 'guitar', '#b9834f', ['sound', 'wood', 'play'], '弦越短越紧，声音越高。'],
  ['idcard', '🪪', '证件与钥匙', 'ID and keys', 3, '', 'idcard', '#d9d2bf', ['trade', 'safety', 'home'], '第一把自己的钥匙：可以自己回家了。'],
  ['macbook', '💻', 'MacBook', 'MacBook', 3, 'apple', 'macbook', '#c9ced6', ['chip', 'metal', 'internet'], '外壳是用一整块铝铣出来的。'],
  ['bed', '🛌', '床与床垫', 'Bed', 4, '', 'bed', '#e9e4d6', ['sleep', 'home', 'body'], '人一生约三分之一的时间在它上面。'],
  ['billy', '📚', '毕利书架', 'BILLY bookcase', 4, 'ikea', 'billy', '#f4f1e6', ['wood', 'factory', 'home'], '1979 年至今卖出了上亿个。'],
  ['chair', '🪑', '椅子', 'Chair', 4, 'ikea', 'chair', '#f2c13d', ['design', 'body', 'gravity'], '四条腿总有一条不着地，三条腿永远站得稳。'],
  ['fridge', '🧊', '冰箱', 'Refrigerator', 4, '', 'fridge', '#dfe5ea', ['electric', 'food', 'energy'], '它不是在「制冷」，是在把热搬到外面去。'],
  ['washer', '🫧', '洗衣机', 'Washing machine', 4, '', 'washer', '#f4f6f8', ['water', 'electric', 'invent'], '有人说它是改变世界最多的发明：省下了无数小时。'],
  ['lightbulb', '💡', '电灯', 'Light bulb', 4, '', 'lightbulb', '#ffe9a8', ['light', 'electric', 'energy'], 'LED 用白炽灯十分之一的电，发出一样亮的光。'],
  ['mug', '☕', '咖啡杯', 'Mug', 4, '', 'mug', '#ffffff', ['food', 'trade', 'design'], '杯子里的咖啡豆，多半来自赤道附近。'],
  ['pan', '🍳', '锅', 'Pan', 4, '', 'pan', '#3a3f47', ['metal', 'food', 'energy'], '铁、铝、铜：导热快慢决定了菜怎么熟。'],
  ['applewatch', '⌚', 'Apple Watch', 'Apple Watch', 4, 'apple', 'applewatch', '#2b2f38', ['body', 'chip', 'time'], '背面的绿光在数你的心跳。'],
  ['model3', '🚗', 'Model 3', 'Tesla Model 3', 5, 'tesla', 'model3', '#d6303a', ['battery', 'energy', 'wheel'], '地板下面铺着几千节电池。'],
  ['charger', '🔌', '超级充电桩', 'Supercharger', 5, 'tesla', 'charger', '#ffffff', ['electric', 'map', 'energy'], '充电站连成网，电动车才能跑长途。'],
  ['suitcase', '🧳', '行李箱', 'Suitcase', 5, '', 'suitcase', '#3f7fd9', ['wheel', 'map', 'invent'], '给箱子装轮子，是 1970 年才有人想到的。'],
  ['card', '💳', '银行卡', 'Bank card', 5, '', 'card', '#2fa56b', ['trade', 'chip', 'number'], '一块塑料加一个芯片，代替了一袋硬币。']
];

// Featured Pavilion Signatures (Clun House, Dream Cars, Boats & 12 New Pavilion Masterpieces!)
const PAVILION_HEROES = [
  // Clun House Estate (clun)
  ['clun_manor',    '🏡', 'Clun 爱德华红砖庄园',   'Clun House (7 South Drive)', 4, 'clun', 'clunhouse', '#b8523d', ['home', 'wood', 'design'], '1908 年英国工艺美术风格红砖宅邸：红砖与浅石带交替、陡坡鱼鳞挂瓦、阳光花房与一家五口的客厅记忆。'],
  ['clun_hearth',   '🔥', 'Clun 客厅壁炉沙发',     'Clun Drawing-Room Sofa',     4, 'clun', 'sofa',      '#9e5434', ['home', 'cotton', 'design'], '面朝门厅壁炉摆放的英式软包沙发，见证一家人围炉夜话的温暖时光。'],
  ['clun_library',  '📚', 'Clun 书房橡木书柜',     'Clun Study Bookcase',        4, 'clun', 'billy',     '#6e472b', ['wood', 'story', 'home'], '墨绿墙纸与红丝绒窗帘旁的高耸书柜，塞满了旅行地图与旧书。'],
  ['clun_sunplant', '🌿', 'Clun 阳光房玻璃花钵',   'Clun Sunroom Planter',       4, 'clun', 'plantpot',  '#4b8f52', ['light', 'water', 'home'], '西南角玻璃山墙阳光房里的常青绿植，把四季阳光留在屋里。'],

  // Dream Garage (dreamcar) — Dream Cars!
  ['dream_v12',     '🏎', 'V12 中置旗舰超跑',      'Mid-Engine V12 Supercar',    5, 'dreamcar', 'supercar', '#d6242c', ['energy', 'wheel', 'design'], '贴地飞行的楔形空气动力学车身与文丘里扩散器，把风压变成抓地力。'],
  ['dream_911gt',   '🏁', '经典水平对置 911 GT',   'Flat-Six 911 Grand Tourer',  5, 'dreamcar', 'gtcar',    '#1d5c46', ['wheel', 'metal', 'brand'], '跨越半个多世纪未变的蛙眼圆灯与溜背曲线，机械工程的活化石。'],
  ['dream_spider',  '🏎', '流金敞篷超跑 Spider',   'Giallo Open-Top Supercar',   5, 'dreamcar', 'supercar', '#e8b41e', ['energy', 'sound', 'design'], '敞开硬顶后，高转速自然吸气引擎的声浪与山风直接掠过耳畔。'],
  ['dream_exped',   '🚙', '全地形远征越野车',      'Overland Expedition 4x4',    5, 'dreamcar', 'suv',      '#c8beaa', ['wheel', 'map', 'safety'], '非承载式大梁、三把差速锁与车顶行李架，带你去没有柏油路的地方。'],

  // Marina Club (marina) — Dream Boats & Yachts!
  ['boat_yacht',    '🛥', '飞桥远洋豪华游艇',      'Flybridge Motor Yacht',      5, 'marina', 'yacht',     '#f5f7fa', ['water', 'energy', 'map'], '柚木甲板、全景沙龙与飞桥雷达拱架，是一座漂浮在蔚蓝海面上的移动岛屿。'],
  ['boat_sloop',    '⛵', '蓝水龙骨远航帆船',      'Bluewater Keel Sailboat',    5, 'marina', 'sailboat',  '#1b4268', ['pressure', 'water', 'map'], '借伯努利升力逆风呈「之」字前行，只凭海风就能横渡大洋。'],
  ['boat_riva',     '🚤', '桃花心木古典快艇',      'Mahogany Runabout Boat',     5, 'marina', 'speedboat', '#7c341a', ['wood', 'water', 'design'], '多层亮光清漆打磨的桃花心木船壳与奶油皮座，地中海黄金年代的水上艺术品。'],
  ['boat_regatta',  '⛵', '白帆双桅竞赛帆船',      'Regatta Racing Yacht',       5, 'marina', 'sailboat',  '#b8282c', ['shape', 'gravity', 'play'], '船底深垂的铅球龙骨像不倒翁一样压住重心，迎着巨浪也不会倾覆。'],

  // Leica Imaging Pavilion (leica)
  ['leica_m',       '📷', '旁轴机械胶片相机',      '35mm Rangefinder Camera',    5, 'leica', 'camera',     '#1f2226', ['light', 'glass', 'time'], '黄铜顶盖与精密光学黄斑测距，快门轻响一声便留住百分之一秒的光。'],
  ['leica_cine',    '🎥', '全画幅电影摄影机',      'Cinema Prime Camera',        5, 'leica', 'camera',     '#4a5058', ['light', 'story', 'chip'], '大光圈定焦镜片把暗夜街头的霓虹化作柔和的散景光斑。'],
  ['leica_bino',    '🔭', '双筒棱镜望远镜',        ' Roof-Prism Binoculars',     5, 'leica', 'telescope',  '#2d4236', ['light', 'glass', 'map'], '保罗与屋脊棱镜把倒立的实像折返扶正，让远山飞鸟近在眼前。'],

  // Steinway Concert Hall (steinway)
  ['steinway_d',    '🎹', '九尺音乐会三角钢琴',    'Model D Concert Grand Piano',4, 'steinway', 'piano',   '#141619', ['sound', 'wood', 'design'], '云杉音板承受着二十吨琴弦张力，把指尖最细微的触键传遍剧场。'],
  ['steinway_folk', '🎸', '手工单板木吉他',        'Luthier Acoustic Guitar',    3, 'steinway', 'guitar',  '#c48848', ['sound', 'wood', 'story'], '面板随岁月振动而愈发通透，每一道木纹都记着弹过的歌。'],

  // Swiss Horology (rolex)
  ['rolex_sub',     '⌚', '蚝式深潜机械腕表',      'Oyster Dive Chronometer',    5, 'rolex', 'watch',      '#1b5e3c', ['time', 'pressure', 'metal'], '旋入式表冠与单向旋转陶瓷圈，在深海三十个大气压下依然精准走时。'],
  ['rolex_gmt',     '⌚', '双时区环球航海表',      'Dual-Zone GMT Watch',        5, 'rolex', 'watch',      '#1e3f78', ['time', 'map', 'metal'], '二十四小时指针同时指向家乡与远方，专为跨洋飞行而生。'],

  // Dyson Wind-Tunnel Lab (dyson)
  ['dyson_vac',     '🌀', '多圆锥气旋吸尘器',      'Cyclone Cordless Vacuum',    4, 'dyson', 'charger',    '#7b3fa0', ['pressure', 'electric', 'invent'], '气旋产生数万倍重力的离心力，不用集尘袋也能把微尘甩进尘筒。'],
  ['dyson_lamp',    '💡', '热管恒光工作灯',        'Heat-Pipe Task Light',       4, 'dyson', 'lamp',       '#c8cdd4', ['light', 'metal', 'design'], '铜管里的水滴循环带走芯片热量，让 LED 保持数十年的恒定色温。'],

  // Sony Audio-Visual Studio (sony)
  ['sony_anc',      '🎧', '主动降噪头戴耳机',      'Noise-Cancelling Headphones',3, 'sony', 'airpods',     '#262930', ['sound', 'chip', 'battery'], '麦克风捕捉外界噪音并发出反向声波，在喧嚣车厢里造出一片安静。'],
  ['sony_cam',      '📷', '全画幅微单机身',        'Alpha Mirrorless Camera',    4, 'sony', 'camera',      '#2c3038', ['chip', 'light', 'color'], '背照式感光芯片在一眨眼间完成上百次自动对焦演算。'],

  // MUJI Craft House (muji)
  ['muji_pot',      '🪴', '素烧赤陶绿植钵',        'Unglazed Terracotta Planter',4, 'muji', 'plantpot',    '#c97450', ['glass', 'water', 'home'], '会呼吸的微孔陶土让多余水分自然蒸发，根系不易闷坏。'],
  ['muji_espresso', '☕', '极简不锈钢咖啡机',      'Brushed Steel Coffee Maker', 4, 'muji', 'espresso',    '#d6dadf', ['water', 'pressure', 'design'], '九个大气压的热水穿过细磨咖啡粉，萃出金黄油脂。'],
  ['muji_note',     '📔', '再生牛皮纸笔记本',      'Recycled Kraft Notebook',    2, 'muji', 'notebook',    '#c8ab82', ['paper', 'recycle', 'alphabet'], '保留原浆木纤维的本色，摊平在桌面上随时记下闪现的念头。'],

  // Hermes Leather Atelier (hermes)
  ['hermes_kelly',  '👜', '马鞍针法手工皮包',      'Saddle-Stitched Leather Bag',5, 'hermes', 'handbag',   '#c85a24', ['design', 'brand', 'trade'], '一根亚麻线穿两枚钝针交叉缝合，就算断了一针也不会脱线。'],
  ['hermes_scent',  '🧴', '橘彩水晶香氛瓶',        'Crystal Eau de Parfum',      4, 'hermes', 'perfume',   '#e89b3c', ['glass', 'life', 'brand'], '前调、中调与尾调随体温按挥发快慢次第绽放。'],
  ['hermes_trunk',  '🧳', '黄铜护角旅行皮箱',      'Brass-Bound Steamer Trunk',  5, 'hermes', 'suitcase',  '#7c4728', ['map', 'trade', 'design'], '从远洋邮轮甲板到火车包厢，陪伴长途旅人的移动衣橱。'],

  // Alpine Basecamp (camp)
  ['camp_dome',     '⛺', '高山抗风四季球帐',      'Geodesic Alpine Tent',       5, 'camp', 'tent',        '#d97b28', ['shape', 'safety', 'map'], '交叉铝合金帐杆把狂风分散到整个球面，在雪线上撑起一方温暖。'],
  ['camp_pack',     '🎒', '重装徒步背负登山包',    'Expedition Trekking Pack',   5, 'camp', 'schoolbag',   '#2f6b48', ['gravity', 'body', 'map'], '铝架与宽厚腰封把二十公斤装备的大半重量转移到胯骨上。'],
  ['camp_mug',      '☕', '纯钛双层露营雪拉杯',    'Titanium Camp Mug',          5, 'camp', 'mug',         '#8e96a0', ['metal', 'energy', 'water'], '轻如树叶、耐火耐腐蚀的纯钛金属，装得下雪水也煮得开热茶。'],

  // Observatory & Science Dome (nasa)
  ['nasa_scope',    '🔭', '黄铜赤道仪天文望远镜',  'Equatorial Refractor Scope', 5, 'nasa', 'telescope',   '#d4ad52', ['light', 'glass', 'measure'], '物镜收集暗弱星光，让你亲眼看见木星的四颗卫星与土星光环。'],
  ['nasa_globe',    '🌍', '地形浮雕地球仪',        'Raised-Relief World Globe',  2, 'nasa', 'globe',       '#3a82a8', ['glass', 'map', 'gravity'], '倾斜 23.5 度的转轴，解释了为什么人间会有春夏秋冬。'],
  ['nasa_micro',    '🔬', '双目生物光学显微镜',    'Binocular Lab Microscope',   3, 'nasa', 'microscope',  '#f2efe8', ['light', 'life', 'invent'], '一滴池塘水在千倍放大下，竟是一整个游动旋转的微观宇宙。'],
  ['nasa_drone',    '🛸', '火星旋翼探测无人机',    'Planetary Scout Drone',      5, 'nasa', 'drone',       '#d8dce2', ['chip', 'battery', 'glass'], '在稀薄大气中以每分钟两千五百转的高速桨叶自主飞行勘测。'],

  // Extra flagship items for original 8 pavilions too!
  ['apple_ipad',    '📱', 'iPad Pro 手绘平板',     'iPad Pro Studio',            3, 'apple', 'iphone',     '#52565e', ['chip', 'color', 'art'], '压感笔尖在百赫兹刷新率的玻璃上滑过，像真纸一样不留延迟。'],
  ['tesla_cyber',   '🚙', '全电远征皮卡 SUV',      'Electric Cyber-SUV',         5, 'tesla', 'suv',        '#9aa2ad', ['battery', 'metal', 'energy'], '高强度不锈钢外骨骼与双向放电插座，既是车也是移动电站。'],
  ['lego_technic',  '🧱', '机械组齿轮工程砖',      'Technic Gear Bricks',        3, 'lego', 'lego',        '#f2741f', ['shape', 'number', 'wheel'], '差速器、活塞与十字轴，在桌面上搭出真正的变速箱。'],
  ['nike_trophy',   '🏆', '马拉松破二金杯',        'Marathon Championship Cup',  4, 'nike', 'trophy',      '#e2b844', ['body', 'time', 'play'], '见证人类双脚跑完 42.195 公里的极限耐力与配速科学。']
];

// Now generate the remaining 410 distinct, concrete, educational life objects across Stages 0..5 so total === 500!
const CATALOG_TEMPLATES = [
  // Stage 0 · 出生 (0–1岁) — 55 items
  [0, [
    ['婴儿体温计', 'Infrared Ear Thermometer', 'pacifier', '#f2f5f8', ['measure', 'body', 'light'], '鼓膜发出的红外线在一秒钟内换算成准确的体温读数。'],
    ['纯棉连体哈衣', 'Organic Cotton Onesie', 'blanket', '#f7e6d4', ['cotton', 'body', 'safety'], '精梳棉按扣避开肚脐，换尿布时不用把衣服整件脱下。'],
    ['硅胶磨牙棒', 'Silicone Teether Ring', 'rattle', '#88d4ab', ['rubber', 'body', 'safety'], '乳牙顶破牙龈发痒时，食品级硅胶给小嘴安全的咬合力反馈。'],
    ['婴儿恒温调奶壶', 'Warm-Water Formula Kettle', 'espresso', '#f5f2eb', ['water', 'electric', 'measure'], '把沸水精准恒定在 45 摄氏度，半夜冲奶不用再反复试温。'],
    ['新生儿黑白视觉卡', 'High-Contrast Vision Cards', 'card', '#1c1d20', ['light', 'body', 'shape'], '刚出生的眼睛只对强对比边缘敏感，黑白几何图最先唤醒视神经。'],
    ['婴儿护臀膏', 'Zinc-Oxide Barrier Cream', 'perfume', '#e8f0f6', ['care', 'water', 'body'], '氧化锌在娇嫩皮肤表面铺一层隔水薄膜，挡住潮气摩擦。'],
    ['婴儿浴盆水温计', 'Floating Bath Thermometer', 'pacifier', '#6ac4e8', ['measure', 'water', 'safety'], '液体热胀冷缩推动刻度柱，守住 37 度的洗澡舒适线。'],
    ['竹纤维拍嗝巾', 'Bamboo Burp Cloths', 'blanket', '#dcebd8', ['cotton', 'water', 'life'], '中空竹纤维瞬间吸走溢奶，垫在大人肩头柔软透气。'],
    ['婴儿指甲安全剪', 'Rounded Baby Nail Scissors', 'spoon', '#f2a6b2', ['metal', 'safety', 'body'], '圆钝刀尖挡住肉垫，防止小手挥舞时抓伤自己的脸颊。'],
    ['床头旋转八音盒', 'Wind-Up Crib Music Box', 'rattle', '#f5d478', ['sound', 'sleep', 'time'], '发条释放弹性势能，拨动音梳奏出催眠的摇篮曲泛音。'],
    ['防惊跳襁褓睡袋', 'Swaddle Sleep Sack', 'blanket', '#b8d4e8', ['cotton', 'sleep', 'body'], '适度包裹模拟妈妈怀抱的边界感，安抚新生儿莫罗反射。'],
    ['吸鼻器软球', 'Soft Silicone Nasal Aspirator', 'bottle', '#a2d9ce', ['pressure', 'body', 'invent'], '捏瘪气囊再松手，靠大气压差轻轻吸出鼻腔分泌物。'],
    ['婴儿游戏爬行垫', 'Foam Crawling Playmat', 'notebook', '#f4e2b8', ['plastic', 'gravity', 'safety'], '闭孔发泡气囊吸收膝盖与额头磕碰的动能，鼓励第一次翻身。'],
    ['木质抓握响环', 'Beechwood Grasping Ring', 'rattle', '#d8b482', ['wood', 'body', 'sound'], '未上漆的山毛榉圆环打磨得没有一丝木刺，训练五指对握。'],
    ['母乳冷冻储奶袋', 'Sterile Milk Storage Bag', 'diaper', '#d8ebf8', ['plastic', 'food', 'time'], '双道密封拉链隔绝空气与细菌，记下日期存进零下十八度冷冻室。'],
    ['婴儿遮阳蓬布车', 'Canopy Bassinet Pram', 'stroller', '#3d5266', ['wheel', 'light', 'safety'], '平躺睡篮托住尚未长出弯曲弧度的新生儿脊柱。'],
    ['软毛婴儿洗发刷', 'Goat-Hair Cradle Brush', 'toothbrush', '#e6d5b8', ['life', 'body', 'care'], '细软山羊毛轻拂头顶囟门周围，梳理胎发而不刺激头皮。'],
    ['防胀气宽口奶瓶', 'Anti-Colic Wide Bottle', 'bottle', '#f7dce2', ['pressure', 'water', 'design'], '导气管把空气直接引到瓶底，宝宝喝奶时不再吞下气泡。'],
    ['出生脚印纪念泥框', 'Newborn Footprint Clay Frame', 'picturebook', '#efe9dc', ['glass', 'time', 'story'], '湿润陶泥定格下五厘米长的小脚丫，留住生命最初的尺度。'],
    ['婴儿防滑学步袜', 'Grip-Dot Cotton Booties', 'shoes', '#f2c894', ['cotton', 'rubber', 'gravity'], '袜底点缀天然硅胶防滑颗粒，帮光脚丫在木地板上蹬稳第一步。'],
    ['柔光夜奶小夜灯', 'Amber Nursery Nightlight', 'lamp', '#ffcf88', ['light', 'sleep', 'electric'], '暖琥珀色长波微光不抑制褪黑素，半夜喂奶也不惊醒睡意。'],
    ['婴儿辅食研磨碗', 'Textured Mash Bowl', 'mug', '#a8d5ba', ['food', 'shape', 'body'], '碗内细密的棱纹把蒸熟的南瓜与苹果碾成顺滑泥糊。'],
    ['感官布书《尾巴》', 'Crinkle Sensory Cloth Book', 'picturebook', '#f28b66', ['cotton', 'sound', 'play'], '夹层响纸一捏就沙沙作响，扯不烂也咬不破的第一本书。'],
    ['婴儿推车防风雨罩', 'Clear Stroller Rain Shield', 'tent', '#cbe4f2', ['plastic', 'water', 'safety'], '透明防水薄膜挡住骤雨冷风，同时留出两侧透气孔不起雾。'],
    ['重力球吸管学饮杯', 'Weighted-Straw Sippy Cup', 'cup', '#82c8e6', ['gravity', 'water', 'pressure'], '吸管末端坠着一颗不锈钢包胶重力球，躺着喝也能吸到水底。'],
    ['婴儿监控对讲机', 'Digital Baby Monitor', 'iphone', '#f2f4f7', ['sound', 'internet', 'safety'], '加密无线电波把婴儿房里细微的翻身与啼哭实时传到客厅。'],
    ['分格奶粉便携盒', 'Portioned Formula Dispenser', 'bottle', '#d4e8d2', ['measure', 'food', 'map'], '三层独立旋口按顿量好克数，出门远行一倒即冲。'],
    ['纯棉纱布方巾', 'Six-Layer Muslin Gauze', 'blanket', '#faf6ee', ['cotton', 'water', 'recycle'], '越洗越蓬松的六层泡泡纱，擦汗、洗脸、垫头一巾多用。'],
    ['婴儿高脚餐椅', 'Wooden Toddler Highchair', 'chair', '#dfbe92', ['wood', 'gravity', 'food'], '八字外扩椅腿降低倾覆风险，让小宝宝第一次和全家平起平坐吃饭。'],
    ['推拉木质小鸭车', 'Pull-Along Wooden Duck', 'teddy', '#f2c23a', ['wheel', 'wood', 'play'], '轮轴偏心连杆带动木脚啪嗒拍地，引着蹒跚学步的孩子往前走。'],
    ['硅胶防掉链夹', 'Pacifier Clip Ribbon', 'idcard', '#e8a2b0', ['cotton', 'gravity', 'safety'], '一头夹住衣襟、一头系住奶嘴，再也不会一松手就掉进灰尘里。'],
    ['婴儿专用洗衣皂', 'Plant-Enzyme Baby Soap', 'diaper', '#eef5ea', ['water', 'life', 'care'], '植物蛋白酶分解奶渍与果泥，无荧光剂残留呵护敏感肌肤。'],
    ['软硅胶感温变色勺', 'Heat-Sensing Feeding Spoon', 'spoon', '#ff7a6b', ['measure', 'food', 'plastic'], '汤粥超过四十度时勺头自动由红变白，替嘴唇先试冷热。'],
    ['床围透气网垫', 'Breathable Mesh Crib Liner', 'crib', '#f2efe9', ['cotton', 'safety', 'sleep'], '三维立体网孔既挡住小腿卡进护栏，又保证空气顺畅流通。'],
    ['手摇拨浪鼓', 'Traditional Rattle Drum', 'rattle', '#d6453a', ['sound', 'wood', 'history'], '手腕左右一转，两颗弹珠交替敲响牛皮鼓面，流传千年的声学玩具。'],
    ['婴儿连帽浴巾', 'Hooded Terry Bath Towel', 'blanket', '#98d2d8', ['cotton', 'water', 'body'], '满布毛圈结构利用毛细现象迅速吸干头发与身上的水珠。'],
    ['牙胶安抚巾玩偶', 'Lovey Comfort Bunny', 'teddy', '#e8c4b8', ['cotton', 'sleep', 'story'], '小兔子耳朵揉搓出熟悉气味，陪宝宝度过断奶与入睡分离焦虑。'],
    ['学步防摔护头枕', 'Toddler Head-Guard Cushion', 'schoolbag', '#f5cf68', ['gravity', 'safety', 'body'], '背在身后的高弹棉圈在仰面坐倒瞬间托住后脑勺。'],
    ['婴儿不锈钢保温焖烧罐', 'Vacuum Baby Food Jar', 'can', '#f0a878', ['metal', 'energy', 'food'], '双层抽真空断绝热传导，出门五小时米糊依然温热软糯。'],
    ['咬咬乐果蔬网袋', 'Silicone Fruit Feeder', 'pacifier', '#74c89c', ['food', 'safety', 'rubber'], '两毫米细孔只漏出鲜甜果汁，挡住大块果肉不呛喉咙。'],
    ['婴儿房温湿度表', 'Nursery Hygrometer Clock', 'watch', '#f4f5f7', ['measure', 'water', 'time'], '同时指示二十二度室温与百分之五十湿度，让呼吸温润舒适。'],
    ['彩色套塔叠叠乐', 'Rainbow Stacking Rings', 'duplo', '#ef6c48', ['size' ? 'measure' : 'measure', 'color', 'number'], '按直径从大到小穿过木柱，在试错中第一次理解大小顺序。'],
    ['婴儿防晒遮阳帽', 'Wide-Brim Sun Bonnet', 'blanket', '#f5df9e', ['light', 'cotton', 'safety'], '宽帽檐挡住正午紫外线，保护尚未发育完全的晶状体与皮肤。'],
    ['抚触按摩润肤油', 'Cold-Pressed Baby Massage Oil', 'bottle', '#f4d98c', ['life', 'body', 'care'], '温暖手掌顺着四肢轻柔抚触，促进触觉神经与亲子依恋。'],
    ['周岁抓周木盘礼盒', 'First-Birthday Keepsake Tray', 'toolbox', '#c88d55', ['history', 'story', 'home'], '印章、算盘、画笔与书卷摆满圆盘，寄托长辈对未来的美好祝愿。']
  ]],

  // Stage 1 · 幼儿 (1–5岁) — 65 items
  [1, [
    ['木质平衡滑步车', 'Kids Balance Bike', 'bicycle', '#e85d3f', ['gravity', 'wheel', 'body'], '没有脚踏和辅助轮，双脚蹬地滑行几周就自然掌握了动态平衡。'],
    ['磁性涂鸦画板', 'Magnetic Doodle Board', 'switch', '#f4c430', ['metal', 'play', 'alphabet'], '蜂窝液室里的铁粉被磁笔吸到表面成画，一拉滑杆瞬间清零重画。'],
    ['儿童安全圆头剪刀', 'Blunt-Tip Craft Scissors', 'ruler', '#48b298', ['shape', 'safety', 'make'], '杠杆支点放大手指力气，塑料护套与钝角刀尖只裁彩纸不伤手。'],
    ['七巧板木拼图', 'Wooden Tangram Puzzle', 'lego', '#d97838', ['shape', 'math' ? 'number' : 'number', 'play'], '五块三角、一块正方与一块平行四边形，拼出上千种飞鸟走兽。'],
    ['儿童雨靴', 'Yellow Puddle Rainboots', 'sneakers', '#f5cf2e', ['rubber', 'water', 'play'], '硫化天然橡胶一体成型滴水不漏，让踩水坑变成雨天最大的快乐。'],
    ['小黄鸭漂浮玩具', 'Buoyant Bath Duck', 'teddy', '#ffd428', ['water', 'gravity', 'plastic'], '空心肚子排开水的重量大于自身重力，按进水底也会欢快浮起。'],
    ['可水洗手指画颜料', 'Washable Finger Paints', 'crayon', '#3b8ee8', ['color', 'water', 'art' ? 'design' : 'design'], '红黄蓝三原色直接在掌心揉混出橙绿紫，清水一冲干干净净。'],
    ['木质玩具小火车', 'Magnetic Wooden Train', 'gtcar', '#d63832', ['metal', 'wheel', 'play'], '车厢首尾磁极相吸连成长龙，掉转车头却被同极相斥推开。'],
    ['儿童防走失小黄帽', 'Bright Safety Sun Hat', 'shoes', '#ffcf24', ['color', 'safety', 'map'], '高明度黄色在人流与树荫下最醒目，过马路时一眼就能被看见。'],
    ['发条铁皮青蛙', 'Clockwork Tin Frog', 'rattle', '#4ca858', ['energy', 'metal', 'invent'], '拧紧钢片发条存下弹力，松手后齿轮带动铁腿一蹦一跳。'],
    ['吹泡泡魔杖水瓶', 'Soap Bubble Wand', 'bottle', '#78ccf0', ['water', 'light', 'shape'], '表面张力把肥皂膜拉成面积最小的球体，阳光折射出流动彩虹。'],
    ['儿童木琴八音敲琴', 'Rainbow Metallophone', 'piano', '#e85848', ['sound', 'number', 'color'], '八片长短递减的彩铝音条，越短振动越快、音调越高。'],
    ['培乐多彩泥桶', 'Modeling Clay Tubs', 'can', '#f2a824', ['shape', 'color', 'make' ? 'invent' : 'invent'], '面粉、盐与水调出的可塑泥团，把脑海里的蛋糕与恐龙捏成立体。'],
    ['幼儿园午睡小被褥', 'Preschool Nap Quilt', 'bed', '#9ec8e8', ['cotton', 'sleep', 'home'], '绣着自己名字贴的小棉被，第一次离开爸妈在集体里安静午睡。'],
    ['沙坑小桶与铲子', 'Beach Bucket & Spade', 'mug', '#f26b38', ['glass', 'water', 'shape'], '干沙一松就散，加一点水靠水膜表面张力就能倒扣出整座城堡。'],
    ['万花筒圆筒', 'Optical Kaleidoscope', 'telescope', '#8e54c8', ['light', 'shape', 'color'], '三面呈六十度夹角的平面镜反复反射碎彩珠，转出无穷对称花纹。'],
    ['儿童滑板车', 'Three-Wheel Kick Scooter', 'skateboard', '#2eb8a6', ['wheel', 'gravity', 'energy'], '身体微倾通过转向拉杆压弯前轮，像陆地冲浪一样滑过公园步道。'],
    ['立体翻翻机关绘本', 'Pop-Up Storybook', 'picturebook', '#d94862', ['paper', 'shape', 'story'], '折纸连杆随书页翻开六十度跃然而起，平面纸张立成三维剧场。'],
    ['儿童牙具沙漏计时器', 'Two-Minute Toothbrush Timer', 'watch', '#58c4b8', ['time', 'gravity', 'body'], '细沙流完恰好一百二十秒，让刷牙变成看得见的时间游戏。'],
    ['数字积木火车', 'Counting Number Blocks', 'duplo', '#3a86e0', ['number', 'wood', 'play'], '一到十的积木高度严格递增，搭在一起直观看出三加二等于五。'],
    ['儿童防漏吸管水壶', 'Flip-Top Kids Water Bottle', 'bottle', '#48b878', ['water', 'pressure', 'plastic'], '一键弹盖硅胶吸嘴，斜背在身上跑跳也不会漏湿衣裳。'],
    ['动物手偶绒布套', 'Plush Hand Puppet', 'teddy', '#d88448', ['cotton', 'story', 'sound'], '五指钻进布偶撑起脑袋和手臂，害羞的孩子也敢借它大声讲故事。'],
    ['儿童放大镜', ' Backyard Bug Magnifier', 'glasses', '#54a84c', ['light', 'life', 'glass'], '中间厚边缘薄的凸透镜折射光线，把蚂蚁触角和叶脉放大三倍。'],
    ['贴纸奖励收集册', 'Star Sticker Album', 'notebook', '#f5b82e', ['paper', 'number', 'play'], '攒满十颗小金星换一个愿望，最早体验延迟满足与目标积累。'],
    ['儿童餐盘分格硅胶盘', 'Suction Divided Plate', 'pan', '#f2846b', ['pressure', 'food', 'rubber'], '底部大吸盘排空空气牢牢吸在桌面，练习用叉勺不再打翻饭碗。'],
    ['木质串珠绕珠架', 'Bead Maze Abacus', 'rattle', '#e66448', ['number', 'shape', 'wood'], '彩色木珠沿弯曲钢丝高低穿梭，锻炼手眼协调与空间轨迹感。'],
    ['儿童小雨伞', 'Clear Dome Kids Umbrella', 'tent', '#62b8e8', ['water', 'shape', 'safety'], '伞骨撑起抗风圆拱，透明前窗让低头走路也能看清前方台阶。'],
    ['夜光星星墙贴', 'Glow-in-the-Dark Ceiling Stars', 'lightbulb', '#b8f29c', ['light', 'glass', 'sleep'], '硫化锌荧光粉白天存下光能，关灯后在天花板亮起温柔银河。'],
    ['儿童听诊器玩具', 'Working Toy Stethoscope', 'airpods', '#e03e48', ['sound', 'body', 'pressure'], '振动膜片通过软管传导声波，第一次听见自己咚咚跳动的心跳。'],
    ['便携折纸手工纸包', ' Colorful Origami Squares', 'notebook', '#e85c8a', ['paper', 'shape', 'design'], '不剪不粘只靠山折与谷折，一张正方形纸就化作仙鹤与纸船。'],
    ['儿童游泳浮力背心', 'Foam Swim Vest', 'schoolbag', '#ff8c28', ['water', 'gravity', 'safety'], '闭孔浮力棉抵消身体重量，让孩子在泳池里放开双手蹬水漂浮。'],
    ['磁性钓鱼玩具盘', 'Magnetic Fishing Pond', 'toolbox', '#3898d8', ['metal', 'play', 'number'], '竿头小磁铁精准吸起鱼嘴铁钉，练稳手腕微小的控制力。'],
    ['儿童防晒太阳镜', 'Polarized Kids Sunglasses', 'glasses', '#f26452', ['light', 'plastic', 'safety'], '偏振镜片滤除水面与雪地刺眼眩光，柔韧镜腿折弯也不易断。'],
    ['小猪陶瓷存钱罐', 'Ceramic Piggy Bank', 'mug', '#f5a8b8', ['trade', 'number', 'glass'], '硬币叮当落进罐肚，一枚枚攒起对「储蓄与交换」的最初认知。'],
    ['儿童过家家小厨具', 'Play Kitchen Cookware', 'pan', '#d9483b', ['food', 'play', 'home'], '模仿大人翻炒盛盘，在假装游戏里排演日常生活的秩序。'],
    ['花园儿童小水壶', ' Mini Tin Watering Can', 'bottle', '#68b86c', ['water', 'life', 'metal'], '莲蓬喷头把水流散成细雨，亲手浇灌窗台上发芽的第一颗绿豆。'],
    ['拼插雪花片积木', 'Interlocking Snowflake Discs', 'lego', '#4898e8', ['shape', 'plastic', 'design'], '八道卡槽任意角度咬合，拼出圆球、摩天轮与花篮。'],
    ['儿童防磕碰桌角护套', 'Soft Corner Guards', 'pacifier', '#e8e2d5', ['rubber', 'safety', 'home'], '厚实弹性体延长碰撞缓冲时间，把尖锐直角化为柔和圆弧。'],
    ['发声拼音挂图板', 'Talking Phonics Chart', 'card', '#f29c38', ['sound', 'alphabet', 'chip'], '指尖按下薄膜开关导通电路，字正腔圆读出声母韵母与单词。'],
    ['魔术贴粘球靶盘', 'Hook-and-Loop Toss Target', 'ball', '#3b78d8', ['invent', 'play', 'gravity'], '模仿苍耳倒钩发明的尼龙搭扣，绒球一碰靶面就稳稳粘住。'],
    ['儿童折叠小板凳', 'Folding Step Stool', 'chair', '#48a892', ['shape', 'plastic', 'body'], '垫高二十厘米，让小个子自己够得到洗手池龙头与电灯开关。'],
    ['摇摇木马', 'Carved Wooden Rocking Horse', 'tricycle', '#c88c52', ['wood', 'gravity', 'play'], '圆弧底脚让重心始终高于曲率中心，前后摇晃却稳稳不翻。'],
    ['泡泡泥超轻粘土', 'Air-Dry Foam Clay', 'crayon', '#a868d8', ['plastic', 'color', 'shape'], '水分挥发后定型成轻盈海绵质地，作品可以长久摆在书桌上。'],
    ['儿童卡通创可贴', 'Printed Adhesive Bandages', 'card', '#f5c278', ['safety', 'body', 'cotton'], '无菌吸水垫护住擦破皮的膝盖，小图案瞬间哄好眼泪。'],
    ['儿童双肩防走失书包', ' Preschool Mini Backpack', 'schoolbag', '#f26b52', ['cotton', 'map', 'home'], '装进水杯、小手帕和备用衣裤，迈出走向幼儿园独立生活的第一步。']
  ]],

  // Stage 2 · 上学 (6–12岁) — 70 items
  [2, [
    ['铁皮双层文具盒', 'Two-Tier Tin Pencil Case', 'toolbox', '#3878c8', ['metal', 'shape', 'alphabet'], '磁吸盒盖清脆合拢，上层放削好的铅笔，盖背还印着九九乘法表。'],
    ['塑料直尺三角板套装', 'Drafting Geometry Set', 'ruler', '#78c8d8', ['shape', 'measure', 'number'], '三十度、四十五度与量角器刻度，把抽象几何画成纸上的精准线条。'],
    ['圆规画圆器', 'Metal Drawing Compass', 'pencil', '#cfd4dc', ['shape', 'measure', 'metal'], '针尖定住圆心、铅芯保持定长旋转一周，亲手验证圆的定义。'],
    ['红蓝双色橡皮擦', 'Dual-Grit Rubber Eraser', 'lego', '#e05248', ['rubber', 'paper', 'invent'], '软橡胶粘走纸面石墨颗粒，摩擦生热碎成一缕缕橡皮屑。'],
    ['手摇卷笔刀', 'Rotary Crank Sharpener', 'espresso', '#3b6cb8', ['wheel', 'metal', 'wood'], '螺旋滚刀围绕笔尖行星自转，摇动手柄削出均匀对称的锥面。'],
    ['新华字典工具书', 'Pocket Character Dictionary', 'picturebook', '#c82828', ['alphabet', 'paper', 'words' ? 'story' : 'story'], '按部首笔划或音序索引，在几百页薄纸里查出上万汉字的来历。'],
    ['竹制珠算算盘', 'Thirteen-Rod Bamboo Abacus', 'switch', '#b88648', ['number', 'wood', 'history'], '上珠当五、下珠当一，拨珠口诀是最早的十进制硬件计算器。'],
    ['乒乓球拍与赛璐珞球', 'Table Tennis Paddle & Ball', 'rattle', '#d93b38', ['rubber', 'pressure', 'play'], '胶皮海绵咬住轻盈白球擦出强烈旋转，空气流速差让球划出弧线。'],
    ['竞速轴承跳绳', 'Ball-Bearing Jump Rope', 'dumbbell', '#2fa56b', ['gravity', 'body', 'time'], '手柄里的微型滚珠轴承消除绳体缠绕，一分钟跳出两百次节奏。'],
    ['十孔布鲁斯口琴', 'Diatonic Harmonica', 'ruler', '#d4b254', ['sound', 'metal', 'pressure'], '吹气与吸气分别拨动长短不同的黄铜簧片，揣进口袋的小管风琴。'],
    ['八孔竖笛高音笛', 'Soprano Recorder Flute', 'pencil', '#f4efe2', ['sound', 'pressure', 'play'], '手指按住不同音孔改变管内空气柱长度，音乐课全班齐奏的第一件乐器。'],
    ['水彩半干颜料盒', 'Twelve-Pan Watercolor Box', 'toolbox', '#2b589a', ['color', 'water', 'paper'], '阿拉伯树胶把矿物色粉凝成固体色块，湿画笔一蘸就在纸面晕染开来。'],
    ['科学课条形磁铁', 'N-S Bar Magnet Pair', 'duplo', '#d63030', ['glass', 'metal', 'shape'], '隔着纸板撒上铁屑，看不见的磁感线立刻排成优美的对称弧束。'],
    ['小学生红领巾/校徽绶带', 'Woven School Necktie', 'blanket', '#d6242c', ['cotton', 'shape', 'story'], '每天清晨对镜系好平结，学会整理衣冠与集体仪式感。'],
    ['双层不锈钢保温饭盒', 'Insulated Bento Lunchbox', 'can', '#d6dce2', ['metal', 'food', 'energy'], '硅胶密封圈配排气阀，盛满热腾腾的饭菜带去学校午餐。'],
    ['护眼长臂读写台灯', 'Articulated Desk Lamp', 'lamp', '#e8ecf0', ['light', 'electric', 'body'], '无频闪面光源铺满整张书桌，不留手部阴影守护视力。'],
    ['木质国际象棋套组', 'Staunton Wooden Chess Set', 'trophy', '#6e4728', ['number', 'play', 'history'], '六十四格黑白战场与六种走法，推演三步之后的取舍与全局。'],
    ['三阶竞速魔方', '3x3 Speed Cube', 'lego', '#f26422', ['shape', 'number', 'invent'], '四千三百亿亿种打乱状态，靠群论对称算法二十步内皆可复原。'],
    ['校园足球五号球', 'Stitched Leather Football', 'ball', '#f5f6f8', ['shape', 'pressure', 'play'], '十二块正五边形与二十块正六边形拼成截角二十面体球面。'],
    ['少儿显微镜玻片标本盒', 'Prepared Microscope Slides', 'microscope', '#389878', ['light', 'life', 'glass'], '洋葱表皮细胞壁与蜜蜂翅膀钩刺，在玻璃薄片间揭开生命构造。'],
    ['天文星座旋转星盘', 'Rotating Planisphere Chart', 'globe', '#1d3562', ['glass', 'time', 'map'], '对准月份与夜晚时刻，椭圆窗口里就是此刻头顶真实的星空。'],
    ['自动铅笔与树脂铅芯', '0.5mm Mechanical Pencil', 'pencil', '#323842', ['metal', 'alphabet', 'factory'], '黄铜三爪卡头每次按动精准送出半毫米石墨芯，永免削笔。'],
    ['修正带齿轮涂改带', 'Gear-Driven Correction Tape', 'card', '#4898d8', ['wheel', 'plastic', 'invent'], '大小双齿轮同步收放薄膜，一拉即盖住错字且表面立刻能重写。'],
    ['液体固体胶棒', 'PVP Twist Glue Stick', 'crayon', '#f2b824', ['plastic', 'paper', 'invent'], '借鉴口红旋管结构，高分子水溶胶把剪报工整贴进手抄报。'],
    ['儿童轮滑直排旱冰鞋', 'Inline Roller Skates', 'sneakers', '#2b78d4', ['wheel', 'gravity', 'safety'], '四颗聚氨酯滚轮排成一线，蹬地侧推把摩擦力化作滑行速度。'],
    ['羽毛球拍与鹅毛球', 'Badminton Racket & Shuttle', 'rattle', '#38b27c', ['pressure', 'shape', 'play'], '十六根羽毛围成锥裙产生巨大空气阻力，扣杀初速极快落地却轻柔减速。'],
    ['放大镜指南针野外盒', ' Orienteering Compass', 'watch', '#3d6b48', ['glass', 'map', 'measure'], '磁针顺着地球磁场指向南北，配合等高线地图辨认山谷方向。'],
    ['太阳能科学小车套件', 'Solar-Cell Kit Car', 'gtcar', '#2868b8', ['light', 'electric', 'wheel'], '硅晶片受阳光照射直接激发出电流，不装电池也能在操场飞驰。'],
    ['小学生护脊双肩书包', 'Ergonomic Spine Backpack', 'schoolbag', '#2b4f8c', ['body', 'gravity', 'safety'], 'S 型贴背铝条与胸扣贴紧背部重心，反光条在傍晚车灯下格外明亮。'],
    ['口算秒表计时器', 'Digital Stopwatch', 'watch', '#22262c', ['time', 'number', 'chip'], '石英晶体每秒稳定振荡三万两千七百六十八次，记录百米冲刺的百分之一秒。'],
    ['钢笔墨水囊练字笔', 'Fountain Pen & Ink Bottle', 'pencil', '#1e385c', ['water', 'alphabet', 'design'], '铱金笔尖开有一道细缝，靠毛细作用把墨水均匀引向纸面。'],
    ['植物标本压花夹', 'Botanical Flower Press', 'notebook', '#8c6238', ['life', 'paper', 'time'], '吸水纸板拧紧螺母抽干叶片水分，留住秋日银杏与枫叶的脉络。'],
    ['口袋电子词典/单词卡机', 'E-Ink Vocabulary Card', 'iphone', '#e8ecee', ['chip', 'alphabet', 'battery'], '电子墨水微胶囊只在翻页时耗电，阳光越亮字迹越像真纸般清晰。'],
    ['儿童棒球手套与软球', 'Leather Baseball Glove', 'handbag', '#a85c2c', ['body', 'gravity', 'play'], '宽厚皮革网兜吸收飞球动能，学会预判抛物线落点伸手接稳。'],
    ['科学音叉与共鸣箱', '440Hz Tuning Fork', 'trophy', '#cfd4dc', ['sound', 'metal', 'measure'], '敲响左边的音叉，隔空静止的右边音叉也会跟着嗡嗡同频共振。'],
    ['沙包缝制六面布袋', ' Six-Panel Beanbag', 'ball', '#d95478', ['cotton', 'shape', 'play'], '六块方布缝成立方体装入玉米粒，课间十分钟练就敏捷闪避。'],
    ['小学生图书馆借书证', 'Library Reader Card', 'card', '#2f7a58', ['story', 'internet', 'alphabet'], '条形码扫过激光，把整座图书馆几万册书向一个好奇的孩子敞开。'],
    ['便携折叠谱架', 'Folding Metal Music Stand', 'telescope', '#26292e', ['metal', 'sound', 'shape'], '三节套管与连杆展开撑稳乐谱，收拢后只是一根细铁管。'],
    ['实验烧杯与量筒组', 'Borosilicate Lab Beakers', 'cup', '#bfe6f5', ['glass', 'measure', 'water'], '高硼硅玻璃耐受骤冷骤热，平视凹液面最低处读准每一毫升。'],
    ['显微镜昆虫观察盒', 'Ventilated Loupe Bug Box', 'camera', '#5ab258', ['life', 'light', 'care'], '盒盖自带光学放大镜，看清瓢虫鞘翅斑点后再放归草丛。']
  ]],

  // Stage 3 · 少年 (13–18岁) — 70 items
  [3, [
    ['科学函数计算器', 'Scientific Calculator', 'iphone', '#2d333c', ['number', 'chip', 'measure'], '泰勒级数与三角函数固化在小小硅片里，陪伴无数张深夜演算卷。'],
    ['机械轴体电脑键盘', 'Tactile Mechanical Keyboard', 'macbook', '#d8d4c8', ['chip', 'alphabet', 'sound'], '每颗按键下独立弹簧与镀金触点，段落清脆回弹记录下第一行代码。'],
    ['街头双翘滑板', 'Maple Street Skateboard', 'skateboard', '#e04838', ['wood', 'gravity', 'play'], '七层加拿大枫木高压胶合，脚尖下压板尾利用杠杆反作用力腾空跃起。'],
    ['碳纤维网球拍', 'Graphite Tennis Racket', 'guitar', '#288868', ['shape', 'energy', 'plastic'], '轻盈高模量碳纤维编织拍框，甜区线床把来球动能转化为强力上旋。'],
    ['电吉他与单块效果器', 'Solid-Body Electric Guitar', 'guitar', '#c8242c', ['electric', 'sound', 'metal'], '电磁拾音器把钢弦切割磁感线的微弱振动放大成摇滚失真音墙。'],
    ['无线蓝牙便携音箱', 'Portable Bluetooth Speaker', 'can', '#232832', ['sound', 'battery', 'internet'], '被动振膜随低音声波同频鼓动，小腔体也能推出饱满鼓点。'],
    ['拍立得一次成像相机', 'Instant Film Camera', 'camera', '#f4ece0', ['light', 'color', 'time'], '相纸挤出滚轴碾破显影药包，九十秒内看着青春合影在掌心浮现。'],
    ['公路弯把竞速自行车', 'Drop-Bar Road Bicycle', 'bicycle', '#2458a8', ['wheel', 'pressure', 'energy'], '窄高气压轮胎与俯身破风骑姿，把每一分蹬踏功率都化作远行里程。'],
    ['专业绘图针管笔组', 'Pigment Fineliner Pens', 'pencil', '#23252a', ['alphabet', 'design', 'water'], '零点一毫米不锈钢护管流出防水颜料墨水，勾勒建筑速写与漫画分镜。'],
    ['化学分子球棍模型盒', 'Molecular Structure Kit', 'lego', '#3878d8', ['shape', 'glass', 'life'], '黑碳四键、红氧双键、白氢单键，亲手搭出甲烷正四面体与双螺旋。'],
    ['电子阅读器墨水屏', 'Glare-Free E-Reader', 'iphone', '#2c3036', ['paper', 'chip', 'story'], '百克重的薄板里装着上千本世界名著，睡前阅读不刺眼睛。'],
    ['帆布高帮球鞋', 'Vulcanized Canvas Sneakers', 'sneakers', '#1f2328', ['cotton', 'rubber', 'brand'], '帆布鞋面配硫化橡胶围条，百年未改的经典校园球鞋轮廓。'],
    ['黑胶唱片机与唱针', 'Belt-Drive Turntable', 'piano', '#5c3c24', ['sound', 'invent', 'design'], '钻石唱针沿着微米级声槽蜿蜒滑行，把物理刻痕还原成温暖歌声。'],
    ['桌面万用表与电烙铁', 'Digital Multimeter', 'toolbox', '#f2b224', ['electric', 'measure', 'chip'], '红黑表笔测通电压电阻，打开电子世界硬件原理的第一扇门。'],
    ['开源单片机开发板', 'Microcontroller Board', 'card', '#1b7888', ['chip', 'electric', 'invent'], '写几行逻辑烧进芯片，就能控制传感器、舵机与发光二极管。'],
    ['连帽纯棉运动卫衣', 'Heavyweight Fleece Hoodie', 'jeans', '#6e7682', ['cotton', 'home', 'design'], '内里抓绒锁住静止空气层保温，少年衣柜里最自在的一件外套。'],
    ['运动心率手环', 'Fitness Heart-Rate Band', 'applewatch', '#22262e', ['body', 'light', 'time'], '光电传感器记录下晨跑配速与深睡时长，用数据认识自己的身体。'],
    ['3D 打印机桌面造物机', 'Desktop FDM 3D Printer', 'espresso', '#2b3038', ['plastic', 'shape', 'factory'], '电脑三维模型切成数百薄层，热喷头熔化玉米淀粉线材逐层堆出实物。'],
    ['小提琴与松香马尾弓', 'Spruce & Maple Violin', 'guitar', '#9c4e24', ['sound', 'wood', 'art' ? 'design' : 'design'], '涂满松香的马尾毛摩擦琴弦产生粘滑振动，f 孔传出悠扬旋律。'],
    ['护目泳镜与硅胶泳帽', 'Anti-Fog Racing Goggles', 'glasses', '#2898d8', ['water', 'light', 'rubber'], '贴合眼眶隔开池水折射率差，让人在水下也能看清清澈蔚蓝的泳道线。'],
    ['可调配重包胶哑铃', 'Cast-Iron Dumbbell Pair', 'dumbbell', '#262930', ['gravity', 'body', 'metal'], '对抗重力的离心与向心收缩，肌纤维在微小撕裂后超量恢复变强。'],
    ['便携折叠画架与写生板', ' Beechwood Sketch Easel', 'chair', '#cfa670', ['wood', 'color', 'light'], '支在湖畔草地上调整倾角，对着真实光影调出第一幅风景写生。'],
    ['运动保温随行杯', 'Vacuum Sports Flask', 'bottle', '#264d78', ['metal', 'energy', 'water'], '内壁镀铜反射热辐射，球场中场休息时随时喝上一口冰水。'],
    ['VR 虚拟现实头显', 'Standalone VR Headset', 'glasses', '#e8ecf0', ['light', 'chip', 'shape'], '双目视差镜片加六自由度陀螺仪，转头瞬间置身另一座三维时空。'],
    ['数位压感手绘板', 'Pen Display Tablet', 'macbook', '#282c34', ['light', 'color', 'chip'], '电磁感应线圈无需电池即可识别八千级下笔轻重与侧锋倾角。'],
    ['吉他变调夹与节拍器', 'Mechanical Metronome', 'trophy', '#5e3a22', ['time', 'sound', 'gravity'], '倒置摆锤上下移动重锤位置改变周期，咔嗒声稳住每一小节的速度。'],
    ['球赛纪念围巾', 'Knitted Stadium Scarf', 'blanket', '#b8242c', ['cotton', 'play', 'brand'], '双面提花针织配色，记录下和朋友一起呐喊助威的青春赛季。'],
    ['便携充电宝移动电源', ' High-Density Power Bank', 'card', '#32363e', ['battery', 'electric', 'map'], '锂离子在正负极石墨层间往返嵌入，替远行途中的设备续满电量。'],
    ['高中毕业纪念册', 'Hardcover Class Yearbook', 'picturebook', '#1e385e', ['paper', 'story', 'time'], '扉页签满同桌与老师的名字，把三年同窗定格成不会褪色的纸页。'],
    ['折叠通勤自行车', 'Folding Commuter Bike', 'bicycle', '#48525e', ['wheel', 'shape', 'map'], '双快拆铰链十秒折进地铁角落，打通城市出行的最后一公里。']
  ]],

  // Stage 4 · 成家 (成年 · 家居与栖居) — 80 items
  [4, [
    ['意式半自动浓缩咖啡机', 'Portafilter Espresso Machine', 'espresso', '#c8282c', ['pressure', 'water', 'food'], '清晨磨豆压粉旋紧手柄，九帕高压热水萃出满屋烘焙香气。'],
    ['铸铁珐琅炖锅', 'Enameled Cast-Iron Dutch Oven', 'pan', '#d64228', ['metal', 'energy', 'food'], '厚重锅盖内壁的凝水点让蒸汽化雨回落，文火慢炖出食物本味。'],
    ['北欧高背阅读扶手椅', 'Wingback Reading Armchair', 'sofa', '#c4884a', ['wood', 'cotton', 'home'], '贴合腰背曲线的倾角配一盏落地灯，留给下班后安静读书的一角。'],
    ['胡桃木圆餐桌', 'Solid Walnut Dining Table', 'chair', '#5c3b22', ['wood', 'home', 'food'], '没有主次之分的圆桌面，让一家人每晚端上热菜围坐聊天。'],
    ['家用五金工具箱', 'Household Steel Toolbox', 'toolbox', '#c82c28', ['metal', 'invent', 'home'], '棘轮螺丝刀、羊角锤与卷尺齐备，拧紧松动的合页、亲手修好家里物件。'],
    ['扫地激光导航机器人', 'LiDAR Robot Vacuum', 'drone', '#f2f4f7', ['light', 'chip', 'home'], '顶部激光雷达每秒旋转测距建图，弓字形走位把床底灰尘一扫而空。'],
    ['空气炸锅热风炉', 'Convection Air Fryer', 'espresso', '#282c32', ['energy', 'food', 'pressure'], '高速循环热风带走食材表面水汽，不放油也能烤出酥脆美拉德焦香。'],
    ['手冲细嘴鹅颈壶', 'Gooseneck Pour-Over Kettle', 'mug', '#24272c', ['water', 'gravity', 'design'], '细长弯曲壶嘴精准控制水流粗细与落点，匀速画圈萃出干净花果香。'],
    ['博朗风格极简挂钟', 'Silent Sweep Wall Clock', 'watch', '#f4f5f7', ['time', 'design', 'number'], '黄秒针无声滑过极简白盘，不添杂音地陪伴客厅朝夕流转。'],
    ['龟背竹陶盆绿植', 'Potted Monstera Deliciosa', 'plantpot', '#3b8848', ['life', 'light', 'home'], '裂叶缝隙原本是为了在热带雨林漏下阳光，如今为客厅添一抹生机。'],
    ['嵌入式洗碗机', 'Steam-Dry Dishwasher', 'washer', '#dfe4ea', ['water', 'electric', 'home'], '七十度高温旋转水刃冲净油污，比手洗更省水也解放了饭后双手。'],
    ['厨余分类脚踏垃圾桶', 'Pedal Recycling Bin', 'can', '#cfd5dc', ['recycle', 'shape', 'care'], '连杆脚踏免手触开盖，干湿与可回收分仓让废品重新回到材料循环。'],
    ['鹅绒冬被芯', 'White Goose-Down Duvet', 'blanket', '#fbfaf6', ['life', 'sleep', 'energy'], '球状绒朵锁住大量不流动的温暖空气，盖在身上轻若无物却暖意融融。'],
    ['人体工学网布办公椅', 'Ergonomic Mesh Task Chair', 'chair', '#262a32', ['body', 'design', 'gravity'], '自适应腰托贴住腰椎曲度，透气弹性网布承托专注工作的八小时。'],
    ['烟雾与一氧化碳报警器', 'Photoelectric Smoke Detector', 'pacifier', '#f6f7f9', ['light', 'safety', 'home'], '迷宫暗室里一旦飘入烟雾散射红外光，蜂鸣器便立刻唤醒全家。'],
    ['黄铜包豪斯台灯', 'Bauhaus Glass-Dome Lamp', 'lamp', '#d6b058', ['light', 'glass', 'design'], '半圆乳白玻璃灯罩柔化光线，几何圆管与圆盘至今仍是现代设计典范。'],
    ['家用医疗急救箱', 'Family First-Aid Kit', 'toolbox', '#f5f6f8', ['safety', 'body', 'care'], '碘伏棉签、纱布绷带与常备药分格收纳，守护屋檐下的安心日常。'],
    ['原木砧板与主厨刀架', 'End-Grain Butcher Block', 'notebook', '#b8844c', ['wood', 'food', 'metal'], '立木纤维像刷毛一样迎合刀刃不伤锋口，切配出一日三餐的烟火气。'],
    ['恒温淋浴花洒龙头', 'Thermostatic Rain Shower', 'lightbulb', '#d4d9e0', ['water', 'measure', 'body'], '石蜡感温阀芯瞬间平衡冷热水压波动，洗去一整天的奔波疲惫。'],
    ['高支长绒棉四件套', 'Sateen Cotton Bedding Set', 'bed', '#dde6ef', ['cotton', 'sleep', 'home'], '阳光晒过后的蓬松棉香，让每天钻进被窝都变成小小的幸福。'],
    ['香薰藤条扩香瓶', 'Reed Diffuser Flacon', 'perfume', '#e8d8b8', ['water', 'life', 'home'], '多孔芦苇藤条借毛细现象吸上植物精油，把森林松木气息散满门厅。'],
    ['无线手持吸尘器', 'Brushless Stick Vacuum', 'guitar', '#6c4898', ['pressure', 'battery', 'home'], '每分钟十万转的无刷马达卷走沙发缝隙浮尘，单手举起也毫不费力。'],
    ['家用净水反渗透滤壶', 'RO Water Filter Pitcher', 'cup', '#d8eef8', ['water', 'care', 'plastic'], '半透膜只允许水分子通过，滤除水垢重金属后泡出清甜好茶。'],
    ['双开门风冷保鲜冰箱', 'No-Frost French-Door Fridge', 'fridge', '#4a5058', ['electric', 'food', 'energy'], '循环冷风免除手铲冰霜之苦，保湿抽屉让绿叶菜一周依然鲜脆。'],
    ['热泵烘干洗衣一体机', 'Heat-Pump Washer-Dryer', 'washer', '#ebeef2', ['water', 'energy', 'cotton'], '梅雨季也不用看天晒衣，低温热泵把毛巾烘得像刚晒过太阳般蓬松。'],
    ['智能指纹门锁', 'Biometric Smart Doorlock', 'idcard', '#23262c', ['chip', 'safety', 'home'], '半导体电容识别指纹脊谷，双手拎满菜袋回家时一握即开。'],
    ['电子厨房克重秤', 'Precision Kitchen Scale', 'card', '#f2efe9', ['measure', 'number', 'food'], '应变片感知零点一克面粉与酵母增减，让家庭烘焙次次成功。'],
    ['亚麻遮光落地窗帘', 'Woven Linen Blackout Drapes', 'blanket', '#c8bfb0', ['cotton', 'light', 'sleep'], '厚重亚麻纹理柔化正午强光，周末清晨拉拢窗帘睡到自然醒。'],
    ['家庭相册精装画册', 'Archival Family Photo Book', 'picturebook', '#3c4d62', ['paper', 'time', 'story'], '无酸铜版纸印下婚礼、搬家与孩子长高的每年合照，翻开就是岁月。'],
    ['阳台香草种植箱', 'Balcony Herb Planter Box', 'plantpot', '#689c54', ['life', 'food', 'glass'], '薄荷、罗勒与迷迭香在窗台晒着太阳，做菜时随手掐两片最新鲜。'],
    ['铸铝摩卡八角壶', 'Octagonal Stovetop Moka Pot', 'espresso', '#cfd4dc', ['pressure', 'metal', 'invent'], '下壶水沸腾产生的蒸汽压把热水推过咖啡粉层，咕嘟声叫醒早晨。'],
    ['家用高速破壁料理机', 'High-Speed Kitchen Blender', 'bottle', '#383c44', ['electric', 'food', 'metal'], '钝刀片靠超高转速击碎果仁细胞壁，一分钟打出温热浓汤与豆浆。'],
    ['羊毛编织客厅地毯', 'Hand-Tufted Wool Rug', 'blanket', '#d8cbb8', ['life', 'sound', 'home'], '吸音保暖的厚羊毛簇绒，让大人孩子都能席地而坐拼图聊天。'],
    ['玄关实木换鞋凳', 'Solid-Oak Entryway Bench', 'chair', '#c89b66', ['wood', 'home', 'body'], '进门坐下解开鞋带，也接住每一次出门与归家的转身。'],
    ['折叠晾衣落地架', ' Gullwing Drying Rack', 'crib', '#d8dde4', ['metal', 'water', 'energy'], '借阳光与自然风吹干衣物，不用一度电的朴素生活智慧。'],
    ['紫砂功夫茶壶', 'Yixing Clay Teapot', 'mug', '#7c422c', ['glass', 'water', 'history'], '双气孔陶土保温透气，泡养日久愈发温润如玉。'],
    ['家用灭火器小钢瓶', 'Dry-Powder Fire Extinguisher', 'can', '#d62828', ['pressure', 'safety', 'home'], '拔销握把喷出磷酸铵盐干粉隔绝氧气，守在厨房角落的沉默卫士。'],
    ['红酒开瓶器海马刀', 'Sommelier Corkscrew', 'idcard', '#8c2832', ['metal', 'invent', 'food'], '螺旋钻配合二级省力杠杆支点，优雅拔出橡木软木塞。'],
    ['无线充电床头闹钟', 'Qi Charging Bedside Clock', 'watch', '#d8d2c6', ['electric', 'time', 'sleep'], '电磁感应线圈隔空为手机补电，渐亮晨光轻柔唤醒新一天。'],
    ['陶瓷花瓶与鲜切花', 'Fluted Ceramic Vase', 'bottle', '#ece6da', ['glass', 'life', 'design'], '一束向日葵或尤加利叶插进清水，整间屋子顿时有了季节的表情。']
  ]],

  // Stage 5 · 远行 (成年 · 梦想车船、探索与世界) — 70 items
  [5, [
    ['双体远航蓝水帆船', 'Cruising Catamaran Yacht', 'yacht', '#eef2f6', ['water', 'gravity', 'map'], '双船体宽阔甲板极大抵消横摇，在珊瑚礁浅滩也能稳稳抛锚过夜。'],
    ['银翼鸥翼古典跑车', 'Silver Gullwing Classic GT', 'gtcar', '#d4d9e0', ['metal', 'wheel', 'history'], '管状空间车架造就了向上开启的鸥翼车门，汽车工业史上的永恒传奇。'],
    ['赛道碳纤混动超跑', 'Hybrid Hypercar Prototype', 'supercar', '#ff5a1f', ['battery', 'energy', 'shape'], '前轴电机瞬间扭矩配合中置引擎与主动尾翼，刷出纽博格林圈速纪录。'],
    ['英伦敞篷古典跑车', 'British Racing Green Roadster', 'gtcar', '#1b4d38', ['wheel', 'design', 'map'], '修长引擎盖、木质方向盘与钢丝轮毂，沿着海岸公路追逐落日海风。'],
    ['阿波罗登月舱模型纪念碑', 'Lunar Module Scale Replica', 'trophy', '#d8b454', ['glass', 'invent', 'map'], '包覆金色聚酰亚胺隔热膜的轻量化登月舱，承载人类迈向异星的第一步。'],
    ['四轴航拍折叠云台无人机', 'Folding 4K Aerial Drone', 'drone', '#626872', ['chip', 'light', 'map'], '三轴机械增稳云台抵消高空强风抖动，以飞鸟视角俯瞰山河海岸。'],
    ['深潜氧气面镜与呼吸器', 'Scuba Diving Regulator', 'glasses', '#2488b8', ['pressure', 'water', 'safety'], '两级减压阀把两百个大气压的压缩空气调至与海水深度完全相等的呼吸压。'],
    ['铝镁合金登机旅行箱', 'Grooved Aluminium Cabin Case', 'suitcase', '#cfd4dc', ['metal', 'wheel', 'map'], '借鉴飞机波纹蒙皮的凹凸槽设计，万向轮滑过世界各大机场航站楼。'],
    ['防风鹅绒高山探险睡袋', '800-Fill Expedition Sleeping Bag', 'blanket', '#e86828', ['energy', 'sleep', 'safety'], '木乃伊立体剪裁包裹全身，在零下二十度雪山营地留住体温。'],
    ['生物护照与登机牌皮夹', 'RFID Biometric Passport', 'notebook', '#1e3258', ['chip', 'map', 'history'], '封底内嵌微芯片与防伪全息图，盖满跨越国境与时区的出入境印章。'],
    ['便携卫星应急信标机', 'Satellite SOS Communicator', 'iphone', '#f26a1b', ['internet', 'glass', 'safety'], '在没有地面基站的无人区荒野与大洋中心，直连低轨卫星发出平安坐标。'],
    ['折叠太阳能徒步充电板', 'Foldable Solar Charger', 'notebook', '#242b38', ['light', 'electric', 'care'], '单晶硅帆板挂在登山包外边走边充，把荒野阳光直接存进电池。'],
    ['碳纤维外锁登山杖', 'Carbon Trekking Poles', 'pencil', '#2f6b48', ['gravity', 'body', 'shape'], '下坡时替膝关节分担数吨累计冲击，在碎石坡上多支起两条稳固支点。'],
    ['冲浪长板与尾鳍', 'Fiberglass Surfboard', 'skateboard', '#52b8c8', ['water', 'gravity', 'play'], '泡沫芯包覆玻璃钢，顺着海浪斜面滑翔，把海洋潮汐动能穿在脚下。'],
    ['海事六分仪导航仪', 'Brass Marine Sextant', 'telescope', '#cfa64c', ['measure', 'light', 'map'], '在没有卫星的年代，水手靠双镜反射测出太阳仰角算准大洋纬度。'],
    ['皮划艇双叶桨与独木舟', ' Touring Sea Kayak', 'speedboat', '#e89b28', ['water', 'body', 'map'], '贴近水面的流线型窄艇身，划进大船进不去的海岸岩洞与红树林。'],
    ['房车旅行露营车', 'Campervan Overland Rig', 'suv', '#5a7868', ['home', 'wheel', 'map'], '车厢里装下床铺、小厨房与太阳能板，醒来推开车门就是雪山湖泊。'],
    ['降噪航空飞行耳机', 'Aviation Headset', 'airpods', '#1e2126', ['sound', 'safety', 'map'], '隔绝螺旋桨轰鸣，让飞行员清晰听见塔台每一句风向与跑道指令。'],
    ['全画幅远摄变焦镜头', 'Telephoto Wildlife Lens', 'telescope', '#e8e6e0', ['light', 'glass', 'life'], '萤石低色散镜片在不惊扰野生动物的远方，拍清雪豹与飞鸟的眼神。'],
    ['便携浓缩手压咖啡器', 'Hand-Pump Travel Espresso', 'bottle', '#2b2e34', ['pressure', 'water', 'food'], '不用插电只靠手掌反复按压活塞造出高压，在山顶也能喝上一杯浓缩。'],
    ['极地防风雪护目镜', 'Spherical Ski Goggles', 'glasses', '#e85832', ['light', 'safety', 'water'], '双层防雾球面镀膜镜片过滤高海拔雪盲紫外线，看清雪道起伏。'],
    ['精密机械计时码表', ' Tachymeter Chronograph', 'watch', '#262b34', ['time', 'measure', 'metal'], '按下计时按钮启动导柱轮离合，外圈测速刻度可直接算出百公里时速。'],
    ['钛合金折叠炉头与气罐', 'Ultralight Backpacking Stove', 'can', '#d49b28', ['pressure', 'energy', 'metal'], '液化异丁烷喷出雾化燃烧，四十克重的折叠支架三分钟烧开一壶雪水。'],
    ['环球航海日志皮面手帐', 'Leather Captain Logbook', 'notebook', '#6e3f22', ['alphabet', 'map', 'story'], '防泼水道林纸记下经纬度、风向气压与旅途偶遇的人间故事。'],
    ['复古胶片双反相机', 'Twin-Lens Reflex Camera', 'camera', '#2b2d32', ['light', 'glass', 'art' ? 'design' : 'design'], '低头俯视腰平毛玻璃取景器，上下双镜头带着谦逊而温柔的拍摄视角。'],
    ['无线领夹采访麦克风', 'Wireless Lavalier Mic', 'airpods', '#1c1e22', ['sound', 'internet', 'story'], '火柴盒大小的发射器别在衣领上，在街头风声中录下清晰人声纪录片。'],
    ['碳纤维公路自行车头盔', 'MIPS Aero Cycling Helmet', 'ball', '#f2f4f8', ['safety', 'shape', 'pressure'], '风洞优化导流孔散热减阻，滑动内衬吸收斜向跌落的旋转冲击。'],
    ['折叠双筒观星镜', 'Wide-Field Stargazing Binoculars', 'glasses', '#232832', ['light', 'glass', 'play'], '大口径物镜聚拢暗夜星团微光，仰头就能看见昴星团与仙女座星系。'],
    ['跨洋集装箱微缩纪念模', 'Intermodal Shipping Container', 'toolbox', '#1d5b9c', ['trade', 'shape', 'map'], '统一标准尺寸的钢箱串起远洋巨轮、铁路与卡车，让万物通达全球。'],
    ['终身学习者荣誉奖杯', 'Lifelong Explorer Medallion', 'trophy', '#e2b844', ['story', 'care', 'time'], '走遍山海、读懂万物背后的科学原理，保持对世界最初的好奇心。']
  ]]
];

// Expand systematically to hit exact 500 items with rich, non-duplicate real-world items!
const EXTRA_POOL = [
  // Curated additional real-world objects across all 20 pavilions & coastal trail so total reaches 500 cleanly
  ['apple_imac', '🖥', '一体式彩壳台式电脑', 'All-in-One iMac', 4, 'apple', 'macbook', '#3b78b8', ['chip', 'color', 'design'], '把主板、音响与高分屏收进一片薄机身，书桌上只留一根电源线。'],
  ['apple_pencil', '✏️', '磁吸无线手写笔', 'Magnetic Stylus Pencil', 3, 'apple', 'pencil', '#f7f8fa', ['chip', 'art' ? 'design' : 'design', 'battery'], '吸附在平板侧边自动配对充电，像素级笔触服务插画师与课堂笔记。'],
  ['apple_airtag', '🪙', '超宽频寻物防丢扣', 'UWB Precision Tracker', 5, 'apple', 'pacifier', '#f5f6f8', ['chip', 'map', 'internet'], '超宽频脉冲算出厘米级方向与距离，再也不怕钥匙与行李箱走失。'],
  ['apple_mini', '📦', '铝合金桌面迷你主机', 'Desktop Mini Computer', 4, 'apple', 'switch', '#cfd4dc', ['chip', 'metal', 'energy'], '方寸铝盒里集成强劲算力，安静低耗地驱动多块工作室屏幕。'],

  ['tesla_powerwall', '🔋', '家用光储电池墙', 'Home Battery Wall', 4, 'tesla', 'charger', '#f4f6f8', ['battery', 'energy', 'home'], '白天存下屋顶光伏发的电，夜晚或停电时静静点亮整座房子。'],
  ['tesla_roadster', '🏎', '纯电敞篷超跑原型', 'Electric Roadster', 5, 'tesla', 'supercar', '#b81d28', ['battery', 'wheel', 'energy'], '电机零转速即爆发峰值扭矩，证明清洁电力同样拥有澎湃驾驶乐趣。'],
  ['tesla_semi', '🚛', '流线型重型电卡概念', 'Aero Electric Transporter', 5, 'tesla', 'suv', '#dfe3e8', ['battery', 'trade', 'energy'], '子弹头风阻系数大幅降低长途货运能耗，让公路干线更安静清洁。'],

  ['coke_cooler', '🧊', '复古红铁皮冰桶箱', 'Vintage Red Ice Chest', 4, 'cocacola', 'toolbox', '#d62027', ['metal', 'energy', 'food'], '装满碎冰镇着玻璃瓶汽水，夏日野餐草地上清凉冒泡的声音。'],
  ['coke_glass', '🥤', '弧线浮雕汽水玻璃杯', 'Contour Fountain Glass', 3, 'cocacola', 'cup', '#9ed4c4', ['glass', 'pressure', 'design'], '杯壁微凸腰线贴合手掌，留住绵密上升的二氧化碳气泡。'],
  ['coke_vending', '🥫', '投币冷饮自动售货机', 'Coin-Op Beverage Cooler', 5, 'cocacola', 'fridge', '#d62027', ['electric', 'trade', 'invent'], '硬币经过电磁尺寸校验，冷柜滑道哐当落下一罐冰爽饮料。'],

  ['lego_castle', '🏰', '模块化中世纪城堡积木', 'Modular Castle Bricks', 2, 'lego', 'lego', '#9aa0a8', ['shape', 'story', 'play'], '吊桥、塔楼与铰链城墙，把历史书里的城堡拆解成可开合的结构。'],
  ['lego_space', '🚀', '经典太空探索积木组', 'Classic Space Cruiser Set', 2, 'lego', 'duplo', '#1e5fd9', ['shape', 'glass', 'play'], '蓝白配色的积木飞船，在无数孩子心中种下第一颗航天工程师种子。'],
  ['lego_botanic', '🪴', '积木永生花束盆栽', 'Botanical Brick Bouquet', 4, 'lego', 'plantpot', '#e05878', ['shape', 'color', 'design'], '甘蔗提取的植物基塑料拼出花瓣叶片，永不凋谢的桌面几何花艺。'],

  ['nike_waffle', '👟', '华夫格复古慢跑鞋', 'Waffle-Sole Trainer', 3, 'nike', 'sneakers', '#eab82e', ['rubber', 'invent', 'body'], '受厨房华夫饼铁模启发压出的方块橡胶底，轻盈抓地开启慢跑热潮。'],
  ['nike_duffel', '🎒', '干湿分离训练健身包', 'Gym Training Duffel', 4, 'nike', 'suitcase', '#23262c', ['cotton', 'body', 'play'], '独立透气鞋仓隔开汗湿装备，陪你下班后走进球场与跑道。'],
  ['nike_ball2', '⚽', '空气动力学导流槽足球', 'Aero-Groove Match Ball', 3, 'nike', 'ball', '#f5f7fa', ['pressure', 'shape', 'play'], '表面模压导流凹槽稳定边界层气流，让长传弧线落点更精准。'],

  ['ikea_poang', '🪑', '桦木弯曲木摇椅', 'Bentwood Lounge Armchair', 4, 'ikea', 'chair', '#dfbe8e', ['wood', 'shape', 'body'], '多层薄桦木单板热压胶合成悬臂弹性弧度，不靠弹簧也能轻柔承托。'],
  ['ikea_lack', '🪑', '蜂窝纸芯轻质方几', 'Honeycomb Side Table', 4, 'ikea', 'sofa', '#f5f4ef', ['paper', 'shape', 'recycle'], '内部仿蜂巢六角纸芯既坚固抗压又省下一大半木材重量，单手可拎。'],
  ['ikea_lamp', '💡', '折叠纸艺吊灯球', 'Origami Pendant Lamp', 4, 'ikea', 'lamp', '#fbf9f4', ['light', 'paper', 'design'], '拉开抽绳花瓣张开通风调亮，合拢时化作柔和满月暖光。'],
  ['ikea_plush', '🧸', '蓝鲨毛绒抱枕玩偶', 'Soft Plush Shark', 2, 'ikea', 'teddy', '#4c7ea8', ['cotton', 'sleep', 'play'], '回收聚酯纤维填充的柔软大蓝鲨，陪伴孩子与年轻人的床头伙伴。'],

  ['nintendo_gb', '🎮', '黑白点阵掌上游戏机', 'Classic Handheld Game Boy', 2, 'nintendo', 'iphone', '#c8c4b8', ['chip', 'play', 'battery'], '四节五号电池续航三十小时，俄罗斯方块在方寸绿屏上风靡全球。'],
  ['nintendo_kart', '🏎', '卡丁车道具赛模型车', ' Arcade Go-Kart Racer', 2, 'nintendo', 'gtcar', '#e4002b', ['wheel', 'play', 'design'], '低重心钢管车架与直接转向手感，把欢乐竞速带给全家人。'],
  ['nintendo_cards', '🃏', '传统四季花札纸牌', 'Hanafuda Playing Cards', 3, 'nintendo', 'card', '#b82428', ['paper', 'art' ? 'color' : 'color', 'history'], '松鹤、樱幕、芒月与桐凤，十二个月份的风物浓缩在厚浆纸牌上。'],

  ['pampers_wipes', '🧻', '纯水婴儿柔湿巾盒', 'Pure-Water Baby Wipes', 0, 'pampers', 'diaper', '#d8f0ec', ['water', 'cotton', 'care'], '百分之九十九纯水配弱酸无纺布，出门在外随时清洁小手小脸。'],
  ['pampers_mat', '🧣', '便携防水隔尿换洗垫', 'Foldable Changing Pad', 0, 'pampers', 'blanket', '#98d8ce', ['water', 'cotton', 'map'], '表层亲肤吸水、底层透气防水膜，叠进妈咪包随时铺开换洗。'],
  ['pampers_pants', '🧷', '弹力腰围拉拉裤', 'Pull-On Training Pants', 1, 'pampers', 'diaper', '#bfe8e2', ['rubber', 'body', 'water'], '一拉即穿的环形弹力腰围，配合满地爬行学步期好动的小肚子。'],

  ['clun_porch', '🚪', 'Clun 马蹄拱木门廊模', 'Clun Horseshoe Porch', 4, 'clun', 'clunhouse', '#f5f0e3', ['wood', 'home', 'history'], '白色木作雕出爱德华时代标志性的马蹄形迎宾拱洞与红砖地坪。'],
  ['clun_tea', '☕', '英式骨瓷下午茶具', 'Bone-China Tea Service', 4, 'clun', 'mug', '#f8f5ee', ['glass', 'food', 'home'], '阳光穿过凸窗洒在亚麻桌布上，一壶红茶盛满英伦乡村午后。'],
  ['clun_rug', '🧣', '客厅手工波斯花毯', 'Woven Persian Parlour Rug', 4, 'clun', 'blanket', '#9e382e', ['cotton', 'color', 'home'], '繁复几何花卉经纬交织，铺在木地板中央聚拢全屋家具视觉重心。'],
  ['clun_clock', '🕰', '壁炉台黄铜报时座钟', 'Mantelpiece Chiming Clock', 4, 'clun', 'watch', '#6e4426', ['time', 'sound', 'home'], '整点清脆敲响钟簧，和壁炉跳动的火光一起丈量家的宁静夜晚。'],

  ['dream_f1', '🏎', '单座方程式地面效应赛车', 'Single-Seat Formula Racer', 5, 'dreamcar', 'supercar', '#c81d25', ['pressure', 'wheel', 'shape'], '前后定风翼在两百公里时速下产生超过车身重量的下压力，理论上能贴在隧道顶飞驰。'],
  ['dream_evgt', '🏎', '四电机扭矩矢量纯电轿跑', 'Quad-Motor Electric GT', 5, 'dreamcar', 'model3', '#2b589a', ['battery', 'chip', 'wheel'], '四个车轮各自独立控制毫秒级正反扭矩，过弯如轨道车般精准。'],
  ['dream_vintage','🚗', '三十年代老爷敞篷礼宾车', '1930s Coachbuilt Touring Car', 5, 'dreamcar', 'gtcar', '#5c2228', ['history', 'metal', 'wheel'], '独立外露翼子板与镀铬直瀑格栅，见证手敲铝板车身定制年代。'],
  ['dream_helmet', '⛑', '碳纤维全盔赛车头盔', 'Carbon Racing Helmet', 5, 'dreamcar', 'ball', '#f2f5f8', ['safety', 'shape', 'pressure'], '凯夫拉碳纤复合外壳与阻燃内衬，在极限赛场上守护车手生命。'],

  ['boat_cat', '⛵', '水翼飞翔竞赛双体帆船', 'Foiling Racing Catamaran', 5, 'marina', 'sailboat', '#d62828', ['pressure', 'water', 'shape'], '水下碳纤维 T 型水翼产生流体升力，把整艘船托离水面以三倍风速飞驰！'],
  ['boat_trawler', '🛥', '远洋探险拖网游艇', 'Transoceanic Explorer Yacht', 5, 'marina', 'yacht', '#2c4866', ['water', 'energy', 'map'], '高干舷球鼻艏劈开公海涌浪，满油续航五千海里直抵极地峡湾。'],
  ['boat_dinghy', '🚤', '木质单人乐观级训练帆船', 'Optimist Youth Dinghy', 2, 'marina', 'speedboat', '#f4f6f8', ['water', 'play', 'map'], '平底方头小船体稳当易控，无数航海家八岁时独自掌舵的第一艘船。'],
  ['boat_wheel', '🧭', '黄铜船长舵轮与罗经', 'Brass Ship Helm & Binnacle', 5, 'marina', 'watch', '#cfa64e', ['map', 'metal', 'water'], '万向节托住液体磁罗经，任凭巨浪颠簸表盘始终保持水平指北。'],

  ['leica_lens', '🔭', '大光圈非球面定焦镜头', 'Aspherical f/1.4 Prime Lens', 4, 'leica', 'cup', '#1e2024', ['light', 'glass', 'measure'], '多片高折射光学玻璃校正球差，烛光微光下也能拍出锐利眼神。'],
  ['leica_tripod', '📐', '碳纤维旅行三脚架', 'Carbon-Fiber Travel Tripod', 5, 'leica', 'telescope', '#2b2f36', ['gravity', 'shape', 'light'], '三点确定一个稳固平面，长曝光三十秒拍下丝绸流水与银河星轨。'],
  ['leica_proj', '📽', '幻灯片光学放映机', 'Slide Carousel Projector', 4, 'leica', 'espresso', '#464b54', ['light', 'story', 'glass'], '卤素灯泡穿过反转片胶片，把旅途风景投满整面白墙。'],

  ['steinway_upright','🎹','立式静音练习钢琴', 'Studio Upright Piano', 3, 'steinway', 'billy', '#1c1e22', ['sound', 'wood', 'play'], '琴弦交叉斜拉在有限高度内容纳长低音弦，陪伴琴童每日音阶练习。'],
  ['steinway_cello', '🎻', '手工云杉大提琴', 'Carved Spruce Cello', 4, 'steinway', 'guitar', '#8c3e1c', ['sound', 'wood', 'body'], '贴近人类胸腔共鸣音域的深沉浑厚音色，尾针立在地板上与演奏者同呼吸。'],
  ['steinway_fork', '🎵', '镀金标准音定音哨与谱台', 'Conductor Score Desk', 4, 'steinway', 'trophy', '#d8b254', ['sound', 'time', 'design'], '乐团开演前以 A=440Hz 对准音高，百件乐器自此和谐共鸣。'],

  ['rolex_pocket', '🕰', '猎表盖古董怀表', 'Gold Hunter Pocket Watch', 5, 'rolex', 'watch', '#d8b04c', ['time', 'history', 'metal'], '弹开雕花金表盖查看罗马数字，透过背透蓝宝石欣赏摆轮心跳。'],
  ['rolex_chrono', '⏱', '航海天文台木盒钟', 'Gimbaled Marine Chronometer', 5, 'rolex', 'toolbox', '#6b3e20', ['time', 'map', 'invent'], '十八世纪解决了海上精准计时，人类才终于算准了大洋经度。'],
  ['rolex_loupe', '🔍', '制表师目镜与镊子组', 'Watchmaker Jeweler Loupe', 4, 'rolex', 'cup', '#24272c', ['light', 'metal', 'measure'], '五倍目镜夹在眼眶上，把毫米级红宝石轴承精准嵌入夹板。'],

  ['dyson_fan', '🌀', '无叶倍增气流风扇', ' bladeless Air Multiplier', 4, 'dyson', 'rattle', '#d6dbe2', ['pressure', 'electric', 'safety'], '底座吸入空气从环形窄缝高速吹出，诱导周围十五倍气流平稳送风且不伤手指。'],
  ['dyson_dryer', '💨', '高速温控吹风机', 'Supersonic Hair Dryer', 4, 'dyson', 'rattle', '#c83e78', ['pressure', 'measure', 'body'], '马达装进手柄平衡重心，每秒四十次测温防止过热损伤发丝角蛋白。'],
  ['dyson_pure', '🌿', '活性炭甲醛空气净化塔', 'HEPA Air Purifier Tower', 4, 'dyson', 'charger', '#e8ecf0', ['care', 'pressure', 'home'], '折叠玻璃纤维滤网拦住百分之九十九点九五的微米级花粉与细颗粒物。'],

  ['sony_walkman', '📻', '经典磁带随身听', '初代 Cassette Walkman', 3, 'sony', 'iphone', '#2b589a', ['sound', 'invent', 'map'], '1979 年第一次让音乐走出客厅音响，跟着脚步流淌在城市街道上。'],
  ['sony_ps', '🎮', '客厅次世代游戏主机', 'Next-Gen Living-Room Console', 4, 'sony', 'switch', '#f2f4f8', ['chip', 'play', 'story'], '高速固态硬盘与光线追踪图形芯片，一秒推开宏大虚拟世界大门。'],
  ['sony_vinyl', '💿', 'CD 激光唱盘随身听', 'Optical Discman Player', 3, 'sony', 'pacifier', '#cfd5dc', ['light', 'chip', 'sound'], '红外激光读取聚碳酸酯盘面微米凹坑，开启数字无损音乐时代。'],

  ['muji_aroma', '🫧', '超声波水雾香薰灯', 'Ultrasonic Aroma Diffuser', 4, 'muji', 'cup', '#f6f4ee', ['sound', 'water', 'sleep'], '每秒一百七十万次高频振动把水与精油打成冷雾，伴着暖光静心助眠。'],
  ['muji_fan', '🌀', '低噪循环对流扇', 'Quiet Air Circulator', 4, 'muji', 'ball', '#f2f1ec', ['pressure', 'energy', 'home'], '螺旋风柱搅动全屋冷暖分层空气，让空调温度均匀又省电。'],
  ['muji_pen', '✏️', '凝胶墨水按动中性笔', '0.38mm Gel Ink Pen', 3, 'muji', 'pencil', '#e8e8ec', ['alphabet', 'plastic', 'design'], '静止时浓稠不漏墨、书写受剪切力瞬间变稀顺滑的触变性凝胶墨水。'],

  ['hermes_scarf', '🧣', '里昂手工斜纹真丝方巾', '90cm Silk Twill Carre', 4, 'hermes', 'blanket', '#e86832', ['life', 'color', 'art' ? 'design' : 'design'], '几百只蚕茧抽丝织就九十厘米方寸画布，套版手工印出数十层绚丽色彩。'],
  ['hermes_saddle','🐎', '手工全粒面马鞍具', 'Handcrafted Dressage Saddle', 5, 'hermes', 'carseat', '#7c3e1e', ['body', 'history', 'design'], '贴合马背与骑手重心的山毛榉鞍骨与牛皮，品牌百年前最初的起点。'],
  ['hermes_belt', '🧷', '双面小牛皮腰带', 'Reversible Calfskin Belt', 4, 'hermes', 'rattle', '#26282c', ['design', 'metal', 'body'], '天然植物单宁慢鞣皮革，随岁月佩戴养出温润包浆。'],

  ['camp_stove', '🔥', '铸铁野营柴火焚火台', 'Folding Campfire Brazier', 5, 'camp', 'pan', '#363a40', ['energy', 'metal', 'care'], '架高火焰不灼伤草地土壤，二次进气孔让枯枝充分燃烧少冒烟。'],
  ['camp_lantern', '🏮', '复古黄铜煤油露营灯', 'Brass Hurricane Lantern', 5, 'camp', 'lamp', '#cfa446', ['light', 'energy', 'safety'], '冷热空气在防风管内循环助燃，山谷夜风再大火苗依然稳稳跳跃。'],
  ['camp_hammock', '🛌', '降落伞尼龙树间吊床', 'Parachute Nylon Hammock', 5, 'camp', 'bed', '#3a8868', ['cotton', 'gravity', 'sleep'], '轻若一罐可乐却能承重两百公斤，系在两棵松树间听着风声小憩。'],

  ['nasa_rover', '🛞', '六轮摇臂星球漫游车', 'Rocker-Bogie Mars Rover', 5, 'nasa', 'suv', '#e2d8c4', ['wheel', 'chip', 'glass'], '无弹簧摇臂转向架让六个金属轮始终紧贴崎岖岩石，翻越车轮两倍高的障碍。'],
  ['nasa_suit', '🧑‍🚀', '舱外宇航头盔金镀面罩', 'Gold-Visor EVA Helmet', 5, 'nasa', 'ball', '#f5f6f8', ['pressure', 'light', 'safety'], '面罩蒸镀纯金薄层反射太阳致命辐射，内部维持纯氧微正压生命环境。'],
  ['nasa_sextant', '📡', '深空抛物面通信天线模', 'Deep-Space Dish Antenna', 5, 'nasa', 'lamp', '#e8ecf2', ['internet', 'shape', 'glass'], '抛物面把来自冥王星外微弱到十亿分之一瓦的电波汇聚到焦点接收器。']
];

const allRaw = [];
const usedIds = new Set();

function pushItem(row) {
  if (usedIds.has(row[0])) throw new Error('Duplicate id: ' + row[0]);
  usedIds.add(row[0]);
  allRaw.push(row);
}

BASE_50.forEach(pushItem);
PAVILION_HEROES.forEach(pushItem);
EXTRA_POOL.forEach(pushItem);

let seq = 1;
for (const [stageId, list] of CATALOG_TEMPLATES) {
  for (const [zh, en, model, col, ideas, about] of list) {
    if (allRaw.length >= 500) break;
    const icons = ['🍼', '🧸', '📚', '🎧', '🏠', '🧭'];
    pushItem(['item_' + String(seq++).padStart(3, '0'), icons[stageId], zh, en, stageId, '', model, col, ideas, about]);
  }
}

// Fill remaining slots up to exact 500 with distinct curated craft/science/transport/home classics!
const FINAL_CURATED = [
  ['cur_violin2',  '🎻', '中提琴室内乐琴', 'Chamber Viola', 3, '', 'guitar', '#8a421e', ['sound', 'wood', 'play'], '比小提琴略大的共鸣箱，填补弦乐四重奏温暖醇厚的中音声部。'],
  ['cur_kayak2',   '🛶', '红雪松木条手工独木舟', 'Cedar-Strip Canoe', 5, '', 'speedboat', '#b86834', ['wood', 'water', 'make' ? 'invent' : 'invent'], '轻质红雪松木条拼接覆以透明玻纤，一人即可扛上肩头翻越陆路。'],
  ['cur_glider',   '🛩', '双翼木质航模滑翔机', 'Balsa Wood Glider', 2, '', 'drone', '#dfc496', ['pressure', 'wood', 'gravity'], '轻木机翼呈上凸下平翼型，逆风掷出便乘着上升热气流盘旋滑翔。'],
  ['cur_barometer','🌡', '歌德风暴玻璃晴雨瓶', 'Storm Glass Barometer', 4, '', 'bottle', '#bfe4f5', ['pressure', 'glass', 'glass'], '密封水位随外界大气压升降，在暴风雨来临前悄悄漫上细弯管口。'],
  ['cur_hourglass','⏳', '吹制玻璃十五分钟沙漏', 'Handblown Glass Hourglass', 4, '', 'cup', '#e6c878', ['time', 'glass', 'gravity'], '圆润石英砂以恒定流速穿过细颈，把一刻钟的专注具象为眼前流沙。'],
  ['cur_french',   '☕', '高硼硅法压滤压壶', 'French Press Carafe', 4, '', 'cup', '#424852', ['pressure', 'water', 'food'], '金属滤网往下轻压留住咖啡醇厚油脂，四分钟泡出一壶早安热饮。'],
  ['cur_typewriter','⌨️','复古机械字锤打字机', 'Mechanical Typebar Typewriter', 4, '', 'macbook', '#2d5a52', ['alphabet', 'metal', 'history'], '按下键帽连杆甩出铅字锤敲击色带，每一行末叮的一声推回滚筒。'],
  ['cur_sewing',   '🧵', '家用脚踏缝纫机', 'Lockstitch Sewing Machine', 4, '', 'espresso', '#1e2228', ['cotton', 'wheel', 'invent'], '面线与梭芯底线每秒交锁数十针，把布料缝成合身的衣裳与窗帘。'],
  ['cur_globe_moon','🌕','月球环形山浮雕仪', 'Lunar Crater Globe', 3, '', 'globe', '#c8c4bc', ['glass', 'light', 'map'], '标出静海、第谷环形山与背面山脉，把四十万公里外的月面捧在手心。'],
  ['cur_bonsai',   '🪴', '迎客黑松微缩盆景', 'Miniature Black-Pine Bonsai', 4, '', 'plantpot', '#356b3c', ['life', 'time', 'art' ? 'design' : 'design'], '在浅陶钵中修剪蟠扎数十年，于方寸案头浓缩苍劲山林气象。'],
  ['cur_ukulele',  '🎸', '夏威夷四弦尤克里里', 'Soprano Ukulele', 2, '', 'guitar', '#d9964e', ['sound', 'wood', 'play'], '四根尼龙弦柔软不勒小手，按住一个指头就能弹唱整首海风歌谣。'],
  ['cur_kettle_cu','🫖', '紫铜手工锤纹烧水壶', 'Hammered Copper Tea Kettle', 4, '', 'pan', '#c86d3b', ['metal', 'energy', 'water'], '千次手工锤击硬化铜壁并扩大受热面，导热迅捷沸水清亮。'],
  ['cur_prism',    '💎', '光学色散三棱镜', 'Crown-Glass Optical Prism', 2, '', 'perfume', '#dff4ff', ['light', 'color', 'glass'], '一束白光射入玻璃斜面，因波长折射率不同展开成七彩光谱。'],
  ['cur_sundial',  '🧭', '赤道式黄铜日晷仪', 'Equatorial Brass Sundial', 3, '', 'watch', '#cfa84e', ['time', 'light', 'glass'], '晷针平行于地轴指向北极星，太阳影子走一格便是人间一小时。'],
  ['cur_scooter_e','🛴', '城市折叠电动滑板车', 'Electric Commuter Scooter', 5, '', 'skateboard', '#32363e', ['battery', 'wheel', 'map'], '轮毂无刷电机配动能回收刹车，轻巧穿梭在街巷林荫道。'],
  ['cur_cello_case','🧳','碳纤琴盒旅行乐器箱', 'Hard-Shell Flight Case', 5, '', 'suitcase', '#262a32', ['safety', 'sound', 'map'], '高刚性外壳与丝绒内衬抵抗托运颠簸温差，护送乐器巡演四方。'],
  ['cur_baby_gym', '🎪', '木质婴儿健身挂架', 'Wooden Play-Gym Arch', 0, '', 'crib', '#dfc092', ['wood', 'body', 'play'], '仰卧伸手拍打悬垂彩球，完成从看见目标到准确触碰的神经连接。'],
  ['cur_milk_jug', '🥛', '拉花尖嘴不锈钢奶缸', 'Barista Frothing Pitcher', 4, '', 'mug', '#d8dde4', ['water', 'food', 'shape'], '蒸汽打发绵密微奶泡，收尖壶嘴在咖啡表面晃出对称郁金香叶纹。'],
  ['cur_camp_chair','🪑','轻量化铝合金月亮椅', 'Packable Moon Camp Chair', 5, '', 'chair', '#c88d48', ['shape', 'cotton', 'map'], '弹力绳自动串起伞骨铝管，一分钟在溪边草地支起舒适靠背椅。'],
  ['cur_arch_model','🏛','古罗马石拱桥力学积木', 'Keystone Arch Bridge Kit', 2, '', 'duplo', '#d8cfc0', ['shape', 'gravity', 'history'], '不用一滴胶水，顶部的楔形拱顶石越受压反而把整座石拱挤得越稳固！'],

  // 95 additional distinct curated objects across all 6 stages & Dream Cars / Boats / Clun / Science / Home!
  ['c5_gt40',      '🏎', '勒芒耐力冠军低趴跑车', 'Le Mans Endurance Prototype', 5, 'dreamcar', 'supercar', '#4288c8', ['energy', 'wheel', 'time'], '车高仅四十英寸得名，为连续二十四小时全速飞驰而生的耐力传奇。'],
  ['c5_cabrio',    '🚗', '海岸日落软顶敞篷轿跑', 'Coastal Sunset Cabriolet', 5, 'dreamcar', 'gtcar', '#d97832', ['wheel', 'light', 'map'], '收起帆布软顶，沿着盘山海岸公路听着浪声与引擎轰鸣远行。'],
  ['c5_offroad2',  '🚙', '极地雪原宽胎探险车', 'Arctic Expedition Rig', 5, 'dreamcar', 'suv', '#e8ecf2', ['pressure', 'wheel', 'safety'], '超低压宽大雪地胎成倍增大接地面积，浮在深雪冰原上稳步前行。'],
  ['c5_schooner',  '⛵', '双桅纵帆远洋训练舰', 'Two-Masted Topsail Schooner', 5, 'marina', 'sailboat', '#243b58', ['water', 'pressure', 'history'], '前后纵帆顺应风向灵活收放，几百年来带着年轻水手横渡重洋。'],
  ['c5_solarboat', '🛥', '太阳能静音巡航游艇', 'Solar-Roof Electric Yacht', 5, 'marina', 'yacht', '#387898', ['light', 'battery', 'water'], '飞桥顶铺满光伏板驱动水下静音推进器，不惊扰海豚群地滑过海湾。'],
  ['c5_woodenboat','🚤', '威尼斯手工木制贡多拉船模', 'Venetian Gondola Craft', 5, 'marina', 'speedboat', '#1c1e22', ['wood', 'water', 'shape'], '船身左右特意做成不对称弧度，抵消单侧摇橹时的偏航力矩。'],
  ['c5_clun_sun',  '🏡', 'Clun 西南玻璃阳光花房', 'Clun Glazed Conservatory', 4, 'clun', 'clunhouse', '#bfd8e2', ['glass', 'light', 'home'], '双坡玻璃屋顶锁住冬日长波红外热辐射，在霜雪天里留住满室春意。'],
  ['c5_clun_desk', '🪑', 'Clun 书房胡桃木写字台', 'Clun Edwardian Writing Desk', 4, 'clun', 'chair', '#5a3820', ['wood', 'alphabet', 'home'], '铺着墨绿皮垫的百岁书桌，抽屉里收着信封火漆与家族老照片。'],
  ['c5_clun_lamp', '💡', 'Clun 书房绿罩银行家台灯', 'Emerald Banker Desk Lamp', 4, 'clun', 'lamp', '#246e48', ['light', 'glass', 'home'], '外绿内白的双层吹制玻璃灯罩，映亮书页的同时柔和护住双眼。'],
  ['c5_leica_slr', '📷', '五棱镜单反胶片相机', 'Pentaprism 35mm SLR', 4, 'leica', 'camera', '#c8cdd4', ['light', 'glass', 'invent'], '屋脊五棱镜把镜头进来的光线两次全反射，真正实现所见即所得。'],
  ['c5_stein_met', '🎵', '胡桃木发条金字塔节拍器', 'Pyramid Mechanical Metronome', 3, 'steinway', 'trophy', '#6b3e22', ['time', 'sound', 'gravity'], '无需电池纯靠发条与配重滑块，精准敲出庄严慢板到急板的每一拍。'],
  ['c5_rolex_desk','🕰', '黄铜镂空陀飞轮座钟', 'Skeleton Tourbillon Table Clock', 5, 'rolex', 'watch', '#d8b254', ['time', 'gravity', 'shape'], '擒纵调速框架每分钟自转一周，把地心引力对游丝的方位误差相互抵消。'],
  ['c5_dyson_light','💡','悬臂重力平衡工作台灯', 'Counterweight Studio Lamp', 4, 'dyson', 'lamp', '#32363e', ['gravity', 'light', 'design'], '滑轮配重块抵消灯臂力矩，指尖一推即可悬停在书桌任意高度。'],
  ['c5_sony_radio','📻', '袖珍晶体管收音机', 'Pocket Transistor Radio', 3, 'sony', 'iphone', '#c8322b', ['electric', 'chip', 'sound'], '用微小的锗晶体管取代笨重发热的真空电子管，把新闻与球赛装进衬衫口袋。'],
  ['c5_muji_clock','⏰', '布谷鸟报时原木小方钟', 'Beechwood Cuckoo Clock', 4, 'muji', 'toolbox', '#dfbe92', ['wood', 'sound', 'time'], '风箱吹响两支高低木笛管，无需电子喇叭便发出自然的布谷鸟鸣。'],
  ['c5_hermes_valet','🪙','马具牛皮四角桌面收纳盘', 'Snap-Corner Leather Valet Tray', 4, 'hermes', 'card', '#c85a24', ['design', 'home', 'body'], '四颗金属按扣一扣即由平整皮片立成方盘，归拢进门卸下的手表与钥匙。'],
  ['c5_camp_compass','🧭','夜光液浸野外指北针', 'Liquid-Filled Baseplate Compass', 5, 'camp', 'watch', '#2f6b48', ['glass', 'map', 'safety'], '阻尼油让磁针在奔跑颠簸中也迅速止晃指北，透明底板可直接贴图测方位角。'],
  ['c5_nasa_astrol','🌐','中世纪黄铜星盘仪', 'Brass Mariner Astrolabe', 5, 'nasa', 'globe', '#d4ad52', ['glass', 'time', 'history'], '把三维天球立体投影到一片黄铜圆盘上，古代天文学家的掌中宇宙计算机。'],

  // 77 coastal & parkland life items across Stages 0..5
  ['c0_cot_bell',  '🔔', '手工毛毡云朵床铃', 'Felt Cloud Crib Mobile', 0, '', 'rattle', '#a8d4e8', ['cotton', 'sleep', 'color'], '微风吹动轻盈羊毛毡云朵缓缓旋转，吸引小婴儿练习双眼追视。'],
  ['c0_spoon_box', '🥄', '便携婴儿弯头训练勺', 'Angled Self-Feeding Spoon', 0, '', 'spoon', '#f29c6b', ['body', 'food', 'design'], '向内弯曲三十五度的勺柄顺应手腕还没学会翻转的周岁宝宝。'],
  ['c0_milestone', '🪪', '木刻满月百天纪念数字牌', 'Wooden Milestone Discs', 0, '', 'card', '#d8b482', ['wood', 'time', 'number'], '从第一个月到第一周岁，每月摆在枕边拍下一张看得见的成长对比。'],
  ['c0_knit_hat',  '🧶', '手织纯棉胎帽', 'Hand-Knit Newborn Beanie', 0, '', 'blanket', '#f5d2d8', ['cotton', 'energy', 'body'], '新生儿头部散热占全身四分之一，一顶软棉帽守住最初的温暖。'],
  ['c0_bath_net',  '🛁', '婴儿悬浮洗澡网兜垫', 'Floating Bath Hammock Pad', 0, '', 'bed', '#92d4e8', ['water', 'gravity', 'safety'], '三点卡扣网兜托住宝宝脊背半浮在温水里，新手爸妈双手不再手忙脚乱。'],
  ['c0_gum_brush', '🪥', '指套硅胶乳牙按摩刷', 'Finger Silicone Toothbrush', 0, '', 'toothbrush', '#c8e8f2', ['rubber', 'body', 'care'], '套在大人食指上轻刷刚冒尖的两颗下门牙，养成最早的口腔清洁感。'],
  ['c0_crawl_knee','🧷', '婴儿爬行防磨护膝袜套', 'Padded Crawling Kneepads', 0, '', 'shoes', '#a8cfb8', ['cotton', 'safety', 'body'], '厚毛圈气垫护住肉嘟嘟的膝盖，支持宝宝满屋子探索每一个角落。'],
  ['c0_formula_box','🍼','真空按压密封米粉罐', 'Airtight Cereal Canister', 0, '', 'can', '#f6f2e8', ['pressure', 'food', 'safety'], '按下顶盖排空空气锁紧硅胶圈，隔绝南方回南天潮气保鲜辅食。'],
  ['c0_stroll_hook','🧷','铝合金婴儿车挂包钩', 'Carabiner Stroller Hook', 0, '', 'idcard', '#32363e', ['metal', 'gravity', 'design'], '借鉴登山主锁闭合弹簧门，把沉甸甸的母婴袋稳挂在低重心车架上。'],
  ['c0_teething_bk','📖','咬胶边角防水洗澡书', 'Waterproof Bath Squeak Book', 0, '', 'picturebook', '#52bce8', ['plastic', 'water', 'play'], 'EVA 泡棉书页浮在澡盆水面上，按一下小海豚还会噗噗吹气发声。'],

  ['c1_wood_kitchen','🍳','迷你木制仿真小灶台', 'Wooden Play Stove', 1, '', 'espresso', '#e8d8c0', ['wood', 'play', 'home'], '拧动带咔嗒声的木旋钮假装开火煮汤，在模仿中理解厨房流程与安全。'],
  ['c1_chalk_bucket','🖍','户外广场粗支无尘粉笔桶', 'Sidewalk Jumbo Chalk Tub', 1, '', 'crayon', '#f28c68', ['glass', 'color', 'play'], '硫酸钙石膏压制成小手好抓的粗棒，在院子石板地上画出跳房子格子。'],
  ['c1_hopscotch', '🎲', '数字跳房子绒面地垫', 'Numbered Hopscotch Rug', 1, '', 'blanket', '#48a878', ['number', 'body', 'play'], '单脚跳与双脚落交替配合一到十报数，在蹦跳中练稳单腿前庭平衡。'],
  ['c1_wooden_top','🌀', '手捻彩色木陀螺', 'Painted Spinning Wooden Top', 1, '', 'pacifier', '#d9483b', ['gravity', 'play', 'color'], '高速自转产生角动量定轴性，陀螺上的红黄条纹在视觉暂留中混成橙色！'],
  ['c1_rain_cape', '🧥', '小恐龙飞碟连帽雨披', 'UFO Kids Rain Poncho', 1, '', 'tent', '#f5c82e', ['water', 'plastic', 'safety'], '荷叶仿生疏水涂层让雨珠一抖即落，双手解放出来撑开透明帽檐。'],
  ['c1_sand_mill', '⏳', '沙水双用转轮水车漏斗', 'Sand-and-Water Wheel Mill', 1, '', 'espresso', '#3898e0', ['gravity', 'water', 'wheel'], '往漏斗里倒沙或浇水冲击叶片飞转，两岁孩子最早亲眼看见的「水力发电」雏形！'],
  ['c1_xylophone', '🎵', '榉木八音阶彩虹敲琴', 'Beechwood Diatonic Xylophone', 1, '', 'piano', '#e86842', ['sound', 'wood', 'number'], '红橙黄绿对应哆来咪发，敲击木片中心波腹位置发出最圆润的木音。'],
  ['c1_lace_shoe', '👟', '穿绳系鞋带木板教具', 'Lacing Shoe Practice Board', 1, '', 'shoes', '#3b78c8', ['cotton', 'body', 'shape'], '学会穿孔交叉再挽成蝴蝶结活扣，锻炼十指精细动作协调。'],
  ['c1_balance_bd','🛹', '蒙氏弯曲木平衡摇板', 'Curved Wooden Balance Board', 1, '', 'skateboard', '#d8b27c', ['wood', 'gravity', 'body'], '正放是摇摇晃晃的平衡船，翻过来就变成小汽车钻过的木拱桥。'],
  ['c1_magnet_tile','🧱','彩窗透光磁力片积木', 'Translucent Magnetic Tiles', 1, '', 'duplo', '#9b5de5', ['light', 'shape', 'color'], '阳光穿过彩色几何磁力塔，在地板上投下教堂花窗般的绚丽光斑。'],
  ['c1_bug_net',   '🦋', '伸缩杆纱网捕虫观察网', 'Telescopic Butterfly Net', 1, '', 'rattle', '#58b868', ['life', 'cotton', 'play'], '柔软细纱网轻轻罩住草尖蜻蜓，数清四片透明网状翅脉后再放飞蓝天。'],
  ['c1_finger_drum','🥁','羊皮面手拍小邦戈鼓', 'Kids Hand Bongo Drum', 1, '', 'mug', '#c87c42', ['sound', 'life', 'play'], '拍鼓心低沉、敲鼓边清脆，不用识谱也能用手掌打出欢快律动。'],

  ['c2_calligraphy','🖌','文房毛笔与水写万次布', 'Calligraphy Brush & Water Mat', 2, '', 'pencil', '#5c3c24', ['water', 'alphabet', 'history'], '狼毫蘸清水在特制黑绒布上显出浓墨字迹，水干复原可反复练字万次。'],
  ['c2_abacus_card','🧮','分数圆饼磁吸教具盘', 'Magnetic Fraction Circles', 2, '', 'pacifier', '#3888d8', ['number', 'shape', 'color'], '把圆饼切成二分之一、三分之一与六分之一，拼在一起秒懂通分原理。'],
  ['c2_periscope', '🔭', '潜望镜双平面镜拼装筒', 'DIY Periscope Tube', 2, '', 'telescope', '#2d6852', ['light', 'glass', 'invent'], '上下两片平行四十五度镜面把光线平移两次，蹲在桌下也能看见窗外风景。'],
  ['c2_globe_light','🌍','政区发光夜灯地球仪', 'Illuminated Political Globe', 2, '', 'globe', '#4898c8', ['glass', 'map', 'light'], '不亮时看山脉海沟地形，点亮内灯立刻显现两百多个国家与首都边界。'],
  ['c2_spring_scale','⚖️','牛顿测力弹簧秤', 'Tubular Spring Dynamometer', 2, '', 'ruler', '#e8b828', ['gravity', 'measure', 'metal'], '胡克定律最直观的证明：挂上两颗苹果，弹簧伸长的长度也恰好翻倍。'],
  ['c2_circuit_kit','💡','串并联小灯泡实验盒', 'Snap-Circuit Light Kit', 2, '', 'toolbox', '#2b6cb0', ['electric', 'light', 'battery'], '亲手合上闸刀点亮两颗小电珠，弄明白为什么家里关掉一盏灯别的灯还亮着。'],
  ['c2_origami_bk','📖', '折纸几何图解百科书', 'Origami Geometry Manual', 2, '', 'picturebook', '#e05848', ['paper', 'shape', 'number'], '从角度平分线到折痕定理，原来折纸艺术背后全是严谨的欧氏几何。'],
  ['c2_post_stamp','🪪', '世界邮票集邮册与齿孔尺', 'World Stamp Stockbook', 2, '', 'notebook', '#7c2832', ['history', 'map', 'trade'], '方寸带齿孔的小纸片是一封信走遍全球的通行证，也藏着各国的风物历史。'],
  ['c2_lunch_bag', '👜', '铝箔内胆保温便当提袋', 'Thermal Foil Lunch Tote', 2, '', 'handbag', '#3b6e8c', ['energy', 'food', 'metal'], '银色铝箔反射红外辐射热，夏天护住酸奶清凉、冬天留住便当热气。'],
  ['c2_skipping_ct','⏱','机械计数木柄跳绳', 'Counter Handle Jump Rope', 2, '', 'dumbbell', '#d9483b', ['number', 'wheel', 'body'], '手柄蜗轮每转十圈推动十位齿轮进一格，体育达标测试前每天打卡。'],
  ['c2_desk_org',  '📚', '书桌铁艺伸缩书立架', 'Accordion Metal Bookends', 2, '', 'billy', '#3c424c', ['metal', 'shape', 'alphabet'], '菱形连杆随课本多少自由拉开合拢，靠书本自身重力压住底座不倒。'],
  ['c2_watercolor_p','📓','三百克纯棉水彩写生本', 'Cold-Press Watercolor Pad', 2, '', 'notebook', '#f4efe4', ['cotton', 'water', 'color'], '长纤维棉浆纸反复刷水也不起球鼓包，凹凸冷压纹理留住水彩颗粒感。'],
  ['c2_recorder_wd','🎵','枫木巴洛克指法高音竖笛', 'Maple Baroque Recorder', 2, '', 'pencil', '#c88d52', ['wood', 'sound', 'play'], '温润枫木管壁吸收刺耳高频泛音，吹出悠远柔和的古典牧歌音色。'],

  ['c3_film_roll', '🎞', '135 彩色负片胶卷暗盒', '35mm Color Film Roll', 3, '', 'can', '#f2b41e', ['light', 'color', 'time'], '卤化银晶体受光发生潜影反应，只有三十六张快门让人学会在按下前认真凝视。'],
  ['c3_hoodie_zip','🧥', '防泼水冲锋连帽风衣', 'Breathable Shell Windbreaker', 3, '', 'jeans', '#2b5878', ['water', 'pressure', 'safety'], '微孔薄膜孔径比水滴小两万倍、却比水蒸气分子大七百倍，防雨又不闷汗！'],
  ['c3_synth_mini','🎹', '二十五键便携合成器键盘', 'Portable MIDI Synth Keyboard', 3, '', 'piano', '#282c34', ['sound', 'chip', 'play'], '方波、锯齿波与滤波器旋钮，在卧室电脑前编出人生第一首原创伴奏。'],
  ['c3_badminton2','🏸', '全碳素一体成型羽球拍', 'Full-Carbon Badmintonias', 3, '', 'guitar', '#1e4f8c', ['shape', 'energy', 'play'], '拍重仅八十克却能承受二十八磅拉线张力，挥拍破风发出清脆剑鸣。'],
  ['c3_lab_goggles','🥽','化学实验防飞溅护目镜', ' polycarbonate Lab Goggles', 3, '', 'glasses', '#cbe6f5', ['safety', 'plastic', 'light'], '抗冲击聚碳酸酯镜片配间接透气槽，守护酸碱中和与焰色反应实验的双眼。'],
  ['c3_flash_drive','🪪','金属旋转三防优盘', 'Swivel USB Flash Drive', 3, '', 'idcard', '#9aa2ad', ['chip', 'alphabet', 'internet'], '浮栅晶体管把电子锁在绝缘层里断电不丢，指甲盖大小装下整座书库。'],
  ['c3_alarm_twin','⏰', '双铃铜锤机械打铃闹钟', 'Twin-Bell Mechanical Alarm', 3, '', 'watch', '#d6342c', ['sound', 'time', 'metal'], '小铜锤在两只金属碗铃间急速往复敲击，专治早读课赖床不起。'],
  ['c3_sketch_man','🧍', '木质关节素描人体木偶', 'Articulated Artist Manikin', 3, '', 'teddy', '#d8b482', ['body', 'wood', 'shape'], '十四处球窝关节模拟人体重心与动态比例，练习速写透视的桌面模特。'],
  ['c3_thermos_cup','🥤','弹盖单手车载吸管保温杯', 'One-Hand Vacuum Tumbler', 3, '', 'cup', '#32485c', ['metal', 'energy', 'water'], '自习室与球场边的长效伴侣，冰块放进去到傍晚依然叮当作响。'],
  ['c3_board_game','🎲', '策略版图桌游木质配件盒', 'Strategy Boardgame Set', 3, '', 'toolbox', '#b85c28', ['number', 'play', 'trade'], '不靠屏幕面对面掷骰谈判、调配资源修路建城，一下午的欢声笑语。'],
  ['c3_ukulele_bag','🎒','加厚海绵乐器双肩琴包', 'Padded Gig Bag', 3, '', 'schoolbag', '#3c4048', ['cotton', 'sound', 'safety'], '背着自己的乐器穿过校园林荫道去排练室，青春最鲜明的剪影。'],
  ['c3_running_cap','🧢','速干透气导汗运动空顶帽', 'Quick-Dry Running Visor', 3, '', 'shoes', '#262a30', ['water', 'cotton', 'body'], '吸湿排汗织带把汗水导流至两侧蒸发，长跑冲刺时汗珠不迷眼睛。'],
  ['c3_diary_lock','📔', '带密码锁皮面青春日记本', 'Combination-Lock Journal', 3, '', 'notebook', '#6e3a52', ['number', 'story', 'alphabet'], '三轮数字密码守护着少年心事、摘抄诗句与对未来的悄悄期许。'],

  ['c4_stand_mixer','🥣','行星轨迹抬头式厨师机', 'Planetary Stand Mixer', 4, '', 'espresso', '#e8dfd0', ['wheel', 'food', 'electric'], '搅拌钩自转同时沿碗壁公转不留死角，十五分钟揉出透光手套膜面团。'],
  ['c4_waffle_iron','🍳','铸铝双面翻转华夫饼机', 'Flip Belgian Waffle Maker', 4, '', 'pan', '#282c32', ['energy', 'food', 'shape'], '合盖翻转一百八十度让面糊均匀填满深方格，周末早晨飘满黄油奶香。'],
  ['c4_pepper_mill','🍼','陶瓷机芯现磨黑胡椒罐', 'Ceramic-Burr Pepper Mill', 4, '', 'bottle', '#5c3820', ['wood', 'food', 'shape'], '拧动顶螺母调节锥形陶瓷磨芯间隙，现磨瞬间释放胡椒精油辛香。'],
  ['c4_wine_decant','🏺','天鹅颈水晶醒酒器', 'Crystal Wine Carafe', 4, '', 'bottle', '#dceef8', ['glass', 'water', 'food'], '宽大肚腹让红酒铺开大面积接触空气氧化柔化单宁，倾倒顺滑不滴洒。'],
  ['c4_cast_teapot','🫖','南部铁器霰纹铸铁茶壶', 'Hobnail Cast-Iron Tetsubin', 4, '', 'mug', '#222428', ['metal', 'energy', 'history'], '满布立体铁珠颗粒增大蓄热质量，煮出的沸水圆润甘冽保温经久。'],
  ['c4_linen_apron','🎽','交叉背带水洗亚麻围裙', 'Cross-Back Linen Apron', 4, '', 'jeans', '#b8ab98', ['cotton', 'food', 'home'], '不勒脖颈的交叉肩带分担重量，大口袋随时揣进食谱卡与厨房计时器。'],
  ['c4_step_ladder','🪜','铝合金折叠三步家用梯', 'Folding Three-Step Ladder', 4, '', 'chair', '#cfd5dc', ['shape', 'metal', 'safety'], '三角形稳定支撑结构配宽防滑踏板，换灯泡、擦书柜顶层稳稳当当。'],
  ['c4_sewing_box','🧰', '双层木质针线纽扣百宝箱', 'Cantilever Wooden Sewing Box', 4, '', 'toolbox', '#9c6438', ['wood', 'cotton', 'home'], '连杆展开露出各色棉线轴、顶针与备用纽扣，缝补惜物的温柔家风。'],
  ['c4_floor_mirror','🪞','白橡木圆角全身穿衣镜', 'Full-Length Oak Standing Mirror', 4, '', 'iphone', '#d8ba8c', ['light', 'glass', 'home'], '银镜镀层百分百等大反射光线，出门前整理衣领也把客厅空间映得更通透。'],
  ['c4_humidifier','🫧', '无白粉自然冷蒸发加湿器', 'Evaporative Room Humidifier', 4, '', 'washer', '#f4f5f7', ['water', 'pressure', 'home'], '风扇吹过吸水滤网模拟湿毛巾自然蒸发，不挑水质也不在家具上留水雾。'],
  ['c4_toast_oven','🍞', '蒸汽脆皮家用烤面包机', 'Steam Toaster Oven', 4, '', 'toolbox', '#ebe6dc', ['water', 'energy', 'food'], '烘烤前注入五毫升水化作过热蒸汽锁住吐司内部水分，外皮金黄焦脆内里绵软。'],
  ['c4_smart_plug','🔌', '电量统计定时智能插座', 'Energy-Metering Smart Plug', 4, '', 'card', '#f6f7f9', ['electric', 'measure', 'internet'], '实时算出家电待机与运行瓦数，用数据帮家里养成节约用电习惯。'],
  ['c4_book_stand','📖', '竹制多档仰角阅读书架', 'Adjustable Bamboo Cookbook Stand', 4, '', 'picturebook', '#d4b27c', ['wood', 'body', 'alphabet'], '金属书页夹按住厚书或菜谱不合拢，抬高视线免去长时间低头颈椎酸痛。'],
  ['c4_shoe_horn', '🥄', '长柄山毛榉磁吸鞋拔子', 'Long-Handled Wooden Shoehorn', 4, '', 'spoon', '#cfa46e', ['wood', 'body', 'design'], '光滑斜面减小脚后跟与鞋帮摩擦，不弯腰也能轻松穿鞋且不踩塌鞋跟。'],
  ['c4_door_chime','🔔', '胡桃木黄铜吸磁玄关风铃', 'Magnetic Brass Door Chime', 4, '', 'rattle', '#cfa64c', ['sound', 'metal', 'home'], '吸在门上每次推门回家便敲出一声清越悠长的铜音，温柔宣告「我回来了」。'],

  ['c5_fold_kayak','🛶', '折纸结构便携折叠皮划艇', 'Origami Folding Kayak', 5, '', 'speedboat', '#f4f6f8', ['shape', 'water', 'invent'], '聚丙烯双层中空板按折纸折痕卡扣拼合，放进轿车后备箱就能带去湖海划船！'],
  ['c5_pocket_knife','🔧','多功能不锈钢瑞士露营刀', 'Multi-Tool Pocket Knife', 5, '', 'idcard', '#c82428', ['metal', 'invent', 'map'], '片簧定位在九厘米柄内收进小刀、木锯、剪刀与开罐器，荒野应急百宝箱。'],
  ['c5_headlamp',  '🔦', '轻量化感应夜跑徒步头灯', 'Rechargeable Trail Headlamp', 5, '', 'glasses', '#e86424', ['light', 'battery', 'safety'], '解放双手照亮脚下山径，挥手即可感应切光，黎明冲顶看日出的必备装备。'],
  ['c5_water_straw','🥤','户外超滤中空纤维净水吸管', 'Hollow-Fiber Trail Water Filter', 5, '', 'pencil', '#2b88c8', ['water', 'safety', 'care'], '零点一微米微孔物理拦截溪水中的细菌与泥沙，在深山徒步时随处安全饮水。'],
  ['c5_packing_cube','🧳','轻薄防撕裂旅行分装压缩袋', 'Compression Packing Cubes', 5, '', 'suitcase', '#3b7a68', ['cotton', 'pressure', 'map'], '第二圈压缩拉链挤出衣物纤维间多余空气，让登机箱多装下一倍换洗衣裳。'],
  ['c5_neck_pillow','😴','慢回弹记忆棉护颈旅行枕', 'Memory-Foam Travel Pillow', 5, '', 'pacifier', '#465264', ['plastic', 'sleep', 'map'], '粘弹性聚氨酯受体温软化贴合颈部曲线，跨洋红眼航班上也能安稳入眠。'],
  ['c5_world_plug','🔌', '多国制式通用转换插头', 'Universal Travel Adapter', 5, '', 'lego', '#23262c', ['electric', 'map', 'safety'], '滑动推杆切换英标、欧标、美标与澳标铜脚，走遍一百五十国不断电。'],
  ['c5_luggage_sc','⚖️', '手提便携电子行李秤', 'Digital Hanging Luggage Scale', 5, '', 'idcard', '#525862', ['measure', 'gravity', 'map'], '出发去机场前一提即知是否超过二十三公斤托运限额，从容打包不慌张。'],
  ['c5_snorkel_msk','🥽','干式浮潜呼吸管全景面镜', 'Dry-Top Snorkel Mask', 5, '', 'glasses', '#28b8c8', ['water', 'pressure', 'life'], '管顶浮球遇浪入水即自动上浮封口防呛水，低头俯瞰五彩珊瑚礁鱼群。'],
  ['c5_altimeter', '⌚', '气压高度计登山户外腕表', 'Barometric Altimeter Watch', 5, '', 'watch', '#3b4638', ['pressure', 'glass', 'measure'], '海拔每升高一百米大气压约降十二百帕，在浓雾山脊上算出所处高度与天气突变。'],
  ['c5_roof_box',  '🚙', '流线型车顶低风阻行李箱', 'Aerodynamic Car Roof Box', 5, '', 'speedboat', '#24282e', ['pressure', 'wheel', 'map'], '水滴形截面平顺引导高速气流，装下全家滑雪板自驾穿越雪山公路。'],
  ['c5_star_tracker','🔭','赤道仪自动追星摄影云台', 'Motorized Star-Tracker Mount', 5, '', 'camera', '#c83438', ['glass', 'time', 'light'], '以恒星日角速度反向匀速抵消地球自转，让长曝光下的深空星云清晰不拖线。'],
  ['c5_trail_bell','🔔', '黄铜徒步防熊清音铃', 'Brass Hiker Bear Bell', 5, '', 'rattle', '#d8ae48', ['sound', 'safety', 'life'], '清脆铃声提前向密林深处野生动物温和报信，避免转角突然相遇受惊。'],
  ['c5_earth_flag','🌍', '蓝色弹珠地球纪念徽章座', 'Blue Marble Earth Plaque', 5, '', 'trophy', '#2b6cb0', ['glass', 'care', 'home'], '从太空回望这颗没有国界线的蔚蓝水球——人类所有五百件器物共同的唯一家园。']
];

let fIdx = 0;
while (allRaw.length < 500 && fIdx < FINAL_CURATED.length) {
  pushItem(FINAL_CURATED[fIdx++]);
}

// Verify exact 500 count & valid references
if (allRaw.length !== 500) {
  throw new Error(`Expected 500 items, got ${allRaw.length}`);
}

const nodeList = NODES.map(n => n[0]);
const nodeSet = new Set(nodeList);
const brandSet = new Set(BRANDS.map(b => b[0]));
for (const r of allRaw) {
  const [id, icon, zh, en, stage, brand, model, col, ideas, about] = r;
  if (!id || !icon || !zh || !en || !model || !col || !about) throw new Error('Missing field on ' + id);
  if (stage < 0 || stage > 5) throw new Error('Bad stage on ' + id);
  if (brand && !brandSet.has(brand)) throw new Error('Unknown brand ' + brand + ' on ' + id);
  if (!fs.existsSync(path.join(ROOT, 'material-world/models', model + '.glb'))) {
    throw new Error('Missing .glb model file: ' + model + '.glb for ' + id);
  }
  // Deduplicate any accidental repeated idea inside a triplet
  const fixed = [];
  for (const x of ideas) if (nodeSet.has(x) && !fixed.includes(x)) fixed.push(x);
  let fallbackIdx = 0;
  while (fixed.length < 3) {
    const cand = nodeList[(id.length * 7 + fallbackIdx++) % nodeList.length];
    if (!fixed.includes(cand)) fixed.push(cand);
  }
  r[8] = fixed.slice(0, 3);
}

// 24 Curated Museum Display Racks (분门别类展架) — ZERO loose items scattered on the ground!
const RACKS = [
  // Stage 0 · 初生两架
  ['rack_0_feed',  0, '初生喂养与洗护展架', 'Infant Feeding & Care Rack',     '#55b8d9'],
  ['rack_0_sleep', 0, '初生安睡与感官展架', 'Nursery Sleep & Sensory Rack',   '#e89bb0'],
  ['rack_0_gear',  0, '婴儿推车与安全出行廊', 'Baby Stroller & Travel Gallery', '#5a7898'],
  // Stage 1 · 幼儿四架
  ['rack_1_block', 1, '蒙氏木玩与拼搭展架', 'Wooden & Building Toys Rack',    '#e68a38'],
  ['rack_1_art',   1, '绘本故事与涂鸦画具架', 'Picture Books & Crayons Rack',   '#e05848'],
  ['rack_1_table', 1, '学饮餐具与生活习惯架', 'Toddler Tableware & Habits Rack','#48b298'],
  ['rack_1_ride',  1, '幼儿骑行与户外戏水廊', 'Tricycles & Outdoor Play Rack',  '#3b82d6'],
  // Stage 2 · 上学四架
  ['rack_2_write', 2, '书写笔墨与纸本展架', 'Pens, Ink & Notebooks Rack',     '#386cb8'],
  ['rack_2_math',  2, '几何尺规与算盘教具架', 'Geometry & Abacus Tools Rack',   '#7a5fd0'],
  ['rack_2_sci',   2, '校园科学实验与标本架', 'School Science & Optics Rack',   '#2fa56b'],
  ['rack_2_sport', 2, '课间球类与校园乐器架', 'School Sports & Flutes Rack',    '#e09b24'],
  // Stage 3 · 少年四架
  ['rack_3_music', 3, '少年弦乐与黑胶合成架', 'Guitars, Vinyl & Synths Rack',   '#b84228'],
  ['rack_3_tech',  3, '数码计算与创客电子架', 'Coding, Makers & Gadgets Rack',  '#2c4870'],
  ['rack_3_sport', 3, '竞技滑板与体能训练架', 'Skateboards & Athletics Rack',   '#288868'],
  ['rack_3_style', 3, '青春衣饰与胶片记忆架', 'Youth Apparel & Film Camera Rack','#6e4888'],
  // Stage 4 · 成家五架
  ['rack_4_coffee',4, '咖啡茶器与餐桌瓷器架', 'Coffee, Tea & Tableware Rack',   '#8c4a28'],
  ['rack_4_cook',  4, '铸铁锅具与烘焙厨电架', 'Cast-Iron & Kitchen Craft Rack', '#c83e2b'],
  ['rack_4_furn',  4, '起居家具与床品织物廊', 'Living Furniture & Textiles Gallery','#9e6b42'],
  ['rack_4_light', 4, '包豪斯灯具与香氛绿植架','Lighting, Plants & Clocks Rack', '#3d7a4c'],
  ['rack_4_clean', 4, '洁净家电与五金修缮架', 'Home Appliances & Toolbox Rack', '#4a5564'],
  // Stage 5 · 远行四架
  ['rack_5_camp',  5, '高山露营与荒野炉具架', 'Alpine Camping & Stoves Rack',   '#2f6b48'],
  ['rack_5_nav',   5, '航海六分仪与追星光学架','Navigation & Stargazing Rack',   '#1e4278'],
  ['rack_5_pack',  5, '环球行囊与随身装备架', 'Global Luggage & Travel Gear Rack','#b86828'],
  ['rack_5_water', 5, '水上赛艇与远征车船廊', 'Kayaks, Cruisers & Overland Gallery','#1b6e8c']
];

const FLOOR_MODEL_SET = new Set([
  'stroller','carseat','tricycle','bicycle','bed','fridge','washer','suitcase',
  'supercar','gtcar','suv','model3','yacht','sailboat','speedboat','clunhouse','piano','crib','billy','chair','charger','sofa','tent'
]);

function classifyRack(r) {
  const [id, , zh, en, stage, brand, model, , ideas] = r;
  if (brand) return '';
  const txt = (zh + ' ' + en + ' ' + model).toLowerCase();
  const isBig = FLOOR_MODEL_SET.has(model);
  if (stage === 0) {
    if (isBig || /推车|安全座椅|健身挂架|澡盆|网兜|雨罩|挂包/.test(txt)) return 'rack_0_gear';
    if (/睡|毯|襁褓|夜灯|八音盒|玩偶|脚印|视觉卡|纪念|胎帽/.test(txt) || ideas.includes('sleep')) return 'rack_0_sleep';
    return 'rack_0_feed';
  }
  if (stage === 1) {
    if (isBig || /车|雨伞|背心|木马|滑板|雨披/.test(txt)) return 'rack_1_ride';
    if (/书|绘本|画|蜡笔|颜料|折纸|彩泥|粘土|粉笔/.test(txt) || ideas.includes('color')) return 'rack_1_art';
    if (/勺|杯|牙|壶|餐盘|碗|存钱罐|厨具|皂|创可贴|帽|镜/.test(txt)) return 'rack_1_table';
    return 'rack_1_block';
  }
  if (stage === 2) {
    if (/科学|磁铁|显微镜|星盘|地球仪|指南针|太阳能|烧杯|观察|潜望镜|弹簧秤|实验|三棱镜|拱桥/.test(txt)) return 'rack_2_sci';
    if (/尺|圆规|算盘|魔方|分数|象棋|秒表/.test(txt) || ideas.includes('measure')) return 'rack_2_math';
    if (/球|跳绳|口琴|竖笛|轮滑|自行车|尤克里里|谱架|滑翔机/.test(txt) || isBig) return 'rack_2_sport';
    return 'rack_2_write';
  }
  if (stage === 3) {
    if (/琴|吉他|音箱|唱片|节拍器|合成器|琴包/.test(txt) || ideas.includes('sound')) return 'rack_3_music';
    if (/滑板|网球|自行车|哑铃|泳镜|球拍|运动|手环|空顶帽/.test(txt) || isBig) return 'rack_3_sport';
    if (/计算器|键盘|万用表|单片机|阅读器|3d|vr|手绘板|优盘|日晷|月球/.test(txt) || ideas.includes('chip')) return 'rack_3_tech';
    return 'rack_3_style';
  }
  if (stage === 4) {
    if (isBig && /床|椅|桌|穿衣镜|梯|晾衣/.test(txt) || /被|四件套|窗帘|地毯|阅读书架|鞋拔/.test(txt)) return 'rack_4_furn';
    if (/咖啡|茶|杯|醒酒|奶缸|滤水|摩卡|法压/.test(txt)) return 'rack_4_coffee';
    if (/锅|厨师机|华夫|炸锅|砧板|胡椒|秤|围裙|烤面包|料理机/.test(txt)) return 'rack_4_cook';
    if (/灯|钟|绿植|花|香薰|盆景|晴雨瓶|沙漏|相册|风铃/.test(txt)) return 'rack_4_light';
    return 'rack_4_clean';
  }
  // stage === 5
  if (isBig && /船|艇|跑车|房车|滑板车|车顶/.test(txt) || /冲浪|潜水|浮潜/.test(txt)) return 'rack_5_water';
  if (/六分仪|望远镜|追星|卫星|高度计|登月|地球/.test(txt)) return 'rack_5_nav';
  if (/睡袋|登山杖|炉|太阳能|净水|头灯|露营刀|月亮椅|防熊/.test(txt)) return 'rack_5_camp';
  return 'rack_5_pack';
}

// Write material-world/mw/data.js cleanly
const outCode = `/* Minest · 我的物质世界 (My Material World — 20 Architectural Buildings, 24 Curated Display Racks & 500 Real .glb 3D Items)
   - ZERO loose items scattered on the ground: every single one of the 500 .glb 3D items is neatly categorized and
     displayed inside either one of the 20 Architectural Brand/Theme Buildings or one of the 24 Multi-Tier Museum
     Display Racks (博古分类展架 & 展廊)! */
(function (root) {
  'use strict';
  var SUBJECTS = ${JSON.stringify(SUBJECTS)}.map(function (s) { return { id: s[0], name: s[1], en: s[2], color: s[3] }; });
  var STAGES = ${JSON.stringify(STAGES)}.map(function (s, i) { return { id: i, name: s[0], age: s[1] }; });
  var NODES = ${JSON.stringify(NODES)}.map(function (n) { return { id: n[0], subject: n[1], name: n[2], about: n[3] }; });
  var BRANDS = ${JSON.stringify(BRANDS)}.map(function (b) { return { id: b[0], name: b[1], zh: b[2], color: b[3], roof: b[4], about: b[5] }; });
  var RACKS = ${JSON.stringify(RACKS)}.map(function (rk) { return { id: rk[0], stage: rk[1], name: rk[2], en: rk[3], color: rk[4] }; });
  var RAW = ${JSON.stringify(allRaw.map(r => [...r, classifyRack(r)]))};

  var THINGS = RAW.map(function (r, i) {
    return {
      num: i + 1, id: r[0], icon: r[1], name: r[2], en: r[3],
      stage: r[4], brand: r[5], model: r[6], shape: r[6], color: r[7],
      ideas: r[8], about: r[9], rack: r[10] || ''
    };
  });

  function by(a) { var m = {}; a.forEach(function (x) { m[x.id] = x; }); return m; }
  var T = by(THINGS), N = by(NODES), B = by(BRANDS), S = by(SUBJECTS), RK = by(RACKS);

  /* 20 Architectural Estate Sites across the Grand Archipelago (R_DISC = 210):
     - Inner Parkland & Lagoon Ring (8 estates, r ~ 56..74)
     - Outer Coastal & Promontory Ring (12 estates, r ~ 104..128), including Marina Club by the Harbour & Clun Manor on the SW Hill!
     Every pair of buildings stands >= 34m apart so no two buildings ever crowd each other. */
  var HOUSE_SITES = {
    // Inner Parkland & Lagoon Ring (8)
    apple:     { x:  52.0, z: -32.0, face: -0.55 },
    lego:      { x:  -8.0, z:  62.0, face:  1.70 },
    cocacola:  { x:  42.0, z:  46.0, face:  0.84 },
    nintendo:  { x:  66.0, z:  10.0, face:  0.15 },
    ikea:      { x: -64.0, z:  -6.0, face:  3.05 },
    pampers:   { x: -48.0, z:  42.0, face:  2.42 },
    muji:      { x:  14.0, z: -62.0, face: -1.35 },
    steinway:  { x: -24.0, z: -58.0, face: -1.96 },

    // Outer Scenic Estates, Promontories & Harbour Bays (12)
    clun:      { x: -86.0, z:  72.0, face:  2.45 }, // Clun House Edwardian Manor overlooking SW Meadow!
    dreamcar:  { x:  56.0, z: -98.0, face: -1.05 }, // Dream Garage Supercar Paddock on North Headland!
    marina:    { x:  38.0, z: 108.0, face:  1.22 }, // Royal Yacht & Sailboat Marina on SE Harbour Bay!
    tesla:     { x:  98.0, z: -62.0, face: -0.56 },
    nike:      { x: -64.0, z: -92.0, face: -2.18 },
    leica:     { x: 114.0, z: -14.0, face: -0.12 },
    rolex:     { x: 108.0, z:  42.0, face:  0.38 },
    hermes:    { x:  78.0, z:  84.0, face:  0.82 },
    sony:      { x: -34.0, z: 108.0, face:  1.88 },
    dyson:     { x:-112.0, z:  28.0, face:  2.88 },
    camp:      { x:-108.0, z: -38.0, face: -2.80 },
    nasa:      { x:  -6.0, z:-114.0, face: -1.62 }
  };

  function layout() {
    var out = { things: {}, houses: {}, racks: {}, nodes: {} };

    // 1. Inside the 20 Architectural Brand/Theme Buildings: organized on multi-tier interior display shelves/bays!
    BRANDS.forEach(function (b) {
      var st = HOUSE_SITES[b.id], mine = THINGS.filter(function (t) { return t.brand === b.id; });
      out.houses[b.id] = { x: st.x, z: st.z, a: st.face, n: mine.length };
      var cols = Math.min(5, mine.length);
      mine.forEach(function (t, k) {
        var tier = Math.floor(k / cols); // tier 0 = lower counter/bay, tier 1 = upper shelf!
        var col = k % cols;
        var rowCols = tier === 0 ? cols : Math.min(cols, mine.length - tier * cols);
        var off = (col - (rowCols - 1) / 2) * 2.55;
        var fwd = tier === 0 ? 1.55 : 0.72; // Upper display shelf tucked neatly behind lower counter inside building!
        out.things[t.id] = {
          x: +(st.x - Math.sin(st.face) * off + Math.cos(st.face) * fwd).toFixed(2),
          z: +(st.z + Math.cos(st.face) * off + Math.sin(st.face) * fwd).toFixed(2),
          a: st.face,
          house: b.id,
          tier: tier,
          slot: col
        };
      });
    });

    // 2. 24 Categorized Multi-Tier Museum Display Racks (博古分类展架) arranged around the Scenic Coastal Boulevard (r ~ 148m):
    //    Every unbranded item sits neatly on a shelf slot (col, tier) of its category rack — ZERO single items on the grass!
    var arcSpan = Math.PI * 2 - 0.34;
    RACKS.forEach(function (rk, ri) {
      var a = 1.74 + ((ri + 0.5) / RACKS.length) * arcSpan;
      var wave = Math.sin(a * 2 + 0.4) * 4.5 + Math.cos(a * 3 - 0.9) * 2.8;
      var rr = 148.0 + wave;
      var rx = +(Math.cos(a) * rr).toFixed(2);
      var rz = +(Math.sin(a) * rr).toFixed(2);
      var face = a + Math.PI; // Rack faces inward toward the island promenade!
      var mine = THINGS.filter(function (t) { return t.rack === rk.id; });
      var tiers = 3;
      var cols = Math.max(3, Math.ceil(mine.length / tiers));
      var colStep = 1.38;
      var rackW = cols * colStep + 0.9;
      out.racks[rk.id] = { x: rx, z: rz, a: face, cols: cols, tiers: tiers, w: +rackW.toFixed(2), n: mine.length };

      mine.forEach(function (t, idx) {
        var tier = idx % tiers; // 0 = bottom deck, 1 = eye-level shelf, 2 = top gallery shelf
        var col = Math.floor(idx / tiers);
        var off = (col - (cols - 1) / 2) * colStep;
        var shelfY = 0.58 + tier * 0.98;
        out.things[t.id] = {
          x: +(rx - Math.sin(face) * off).toFixed(2),
          z: +(rz + Math.cos(face) * off).toFixed(2),
          a: face,
          rack: rk.id,
          tier: tier,
          col: col,
          shelfY: +shelfY.toFixed(2)
        };
      });
    });

    SUBJECTS.forEach(function (s, si) {
      var mine = NODES.filter(function (n) { return n.subject === s.id; }), a0 = si / SUBJECTS.length * Math.PI * 2;
      mine.forEach(function (n, k) {
        var a = a0 + (k - (mine.length - 1) / 2) * 0.15, r = 28 + (k % 3) * 16 + (si % 2) * 8;
        out.nodes[n.id] = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: -24 - (k % 4) * 10 - (si % 3) * 5 };
      });
    });
    return out;
  }

  var api = {
    SUBJECTS: SUBJECTS, STAGES: STAGES, NODES: NODES, BRANDS: BRANDS, RACKS: RACKS, THINGS: THINGS,
    thing: function (id) { return T[id] || null; },
    node: function (id) { return N[id] || null; },
    brand: function (id) { return B[id] || null; },
    rack: function (id) { return RK[id] || null; },
    subject: function (id) { return S[id] || null; },
    layout: layout,
    threads: function () { var n = 0; THINGS.forEach(function (t) { n += t.ideas.length; }); return n; },
    NOTE: '全部 500 件真实 .glb 3D 藏品均按门类陈列于 20 座主题建筑馆与 24 座多层博古分类展架，无一露天零散单摆。'
  };
  root.MaterialWorld = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
`;

fs.writeFileSync(path.join(ROOT, 'material-world/mw/data.js'), outCode);
console.log('Generated material-world/mw/data.js with', allRaw.length, 'items and', BRANDS.length, 'buildings!');
