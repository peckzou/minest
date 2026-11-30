/* Minest Games 20 · knowledge pack: the water cycle (水循环)
   The Teaching sample list 「🌧 水循环 · 全功能示例」 (tools/live-perf/teach_sample.js) as a pack any deck can use:
   a card called 蒸发 or evaporation gets its picture, category, sentence, hint, its place in the four steps, what
   causes what, and a statement with one mistake in it. Pictures are small SVG drawings with no words in them, so a
   picture never gives the answer away, and they work offline. board() is the list itself, for the games page. */
(function () {
  'use strict';
  const G = window.MinestGames20; if (!G) return;
  const SKY = '<rect width="240" height="180" fill="#cfeeff"/>';
  const SEA = '<path d="M0 132 Q30 124 60 132 T120 132 T180 132 T240 132 V180 H0Z" fill="#3b82f6"/><path d="M0 146 Q30 138 60 146 T120 146 T180 146 T240 146" stroke="#93c5fd" stroke-width="4" fill="none"/>';
  function sun(x, y, r) { let rays = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rays += '<line x1="' + (x + Math.cos(a) * (r + 6)).toFixed(1) + '" y1="' + (y + Math.sin(a) * (r + 6)).toFixed(1) + '" x2="' + (x + Math.cos(a) * (r + 16)).toFixed(1) + '" y2="' + (y + Math.sin(a) * (r + 16)).toFixed(1) + '" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>'; } return rays + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fbbf24"/>'; }
  function cloud(x, y, s, c) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + (c || '#fff') + '"><circle cx="-26" cy="6" r="18"/><circle cx="0" cy="-8" r="24"/><circle cx="26" cy="4" r="18"/><rect x="-44" y="4" width="88" height="20" rx="10"/></g>'; }
  function rain(x, y, n, len) { let r = ''; for (let i = 0; i < n; i++) r += '<line x1="' + (x + i * 14) + '" y1="' + (y + (i % 2) * 8) + '" x2="' + (x + i * 14 - 6) + '" y2="' + (y + (i % 2) * 8 + len) + '" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>'; return r; }
  function up(x, y0) { const y = y0 || 120; return '<path d="M' + x + ' ' + y + ' q-8 -12 0 -24 t0 -24 t0 -24" stroke="#f8fafc" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 9"/><path d="M' + (x - 8) + ' ' + (y - 68) + ' l8 -12 l8 12" stroke="#f8fafc" stroke-width="5" fill="none" stroke-linecap="round"/>'; }
  function flake(x, y, r) { let s = ''; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; s += '<line x1="' + (x - Math.cos(a) * r).toFixed(1) + '" y1="' + (y - Math.sin(a) * r).toFixed(1) + '" x2="' + (x + Math.cos(a) * r).toFixed(1) + '" y2="' + (y + Math.sin(a) * r).toFixed(1) + '" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'; } return s; }
  const ART = {
    sun: SKY + sun(120, 90, 38) + '<path d="M0 150 Q60 130 120 150 T240 150 V180 H0Z" fill="#86efac"/>',
    cloud: SKY + cloud(120, 80, 1.6) + cloud(48, 40, .6) + cloud(196, 130, .7),
    river: SKY + '<path d="M0 80 Q60 40 120 76 T240 64 V180 H0Z" fill="#86efac"/><path d="M150 72 C120 100 190 118 130 140 S60 168 80 180 H140 C120 168 210 150 180 130 S150 96 170 72Z" fill="#3b82f6"/><circle cx="40" cy="120" r="14" fill="#16a34a"/><circle cx="210" cy="104" r="12" fill="#16a34a"/>',
    ocean: SKY + '<rect y="96" width="240" height="84" fill="#2563eb"/><path d="M20 120 q10 -8 20 0 t20 0 M120 140 q10 -8 20 0 t20 0 M60 160 q10 -8 20 0 t20 0 M170 116 q10 -8 20 0 t20 0" stroke="#93c5fd" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M100 96 h44 l-8 12 h-28z" fill="#b45309"/><path d="M122 96 V60 L144 92Z" fill="#fff"/>',
    evaporation: SKY + sun(46, 42, 22) + SEA + up(110) + up(150) + up(190),
    condensation: '<rect width="240" height="180" fill="#dbeafe"/>' + cloud(120, 92, 1.3, '#e2e8f0') + [[40, 40], [70, 150], [190, 40], [205, 150], [30, 100], [215, 92], [120, 28], [120, 160]].map(p => '<path d="M' + p[0] + ' ' + (p[1] - 9) + ' q7 10 0 16 q-7 -6 0 -16z" fill="#3b82f6"/><path d="M' + (p[0] + (120 - p[0]) * .25) + ' ' + (p[1] + (92 - p[1]) * .25) + ' L' + (p[0] + (120 - p[0]) * .45) + ' ' + (p[1] + (92 - p[1]) * .45) + '" stroke="#64748b" stroke-width="3" stroke-linecap="round"/>').join(''),
    precipitation: '<rect width="240" height="180" fill="#cbd5e1"/>' + cloud(120, 56, 1.5, '#64748b') + rain(70, 100, 8, 26) + rain(76, 140, 7, 20) + '<path d="M0 172 H240 V180 H0Z" fill="#86efac"/>',
    collection: SKY + cloud(70, 34, .8, '#94a3b8') + rain(46, 60, 4, 18) + '<path d="M0 100 L60 60 L110 110 L150 80 L240 130 V180 H0Z" fill="#86efac"/><path d="M60 150 Q120 120 200 150 Q120 178 60 150Z" fill="#3b82f6"/><path d="M84 96 C100 114 96 128 108 140 M190 118 C178 130 176 138 168 144" stroke="#3b82f6" stroke-width="6" fill="none" stroke-linecap="round"/>',
    cycle: SKY + sun(30, 30, 16) + cloud(124, 30, .9) + cloud(190, 52, .8, '#64748b') + rain(176, 76, 4, 16) + '<path d="M150 110 L190 70 L240 112 V180 H120Z" fill="#86efac"/><path d="M0 128 Q50 118 120 132 L150 180 H0Z" fill="#3b82f6"/><path d="M60 118 C52 90 70 70 90 46" stroke="#f8fafc" stroke-width="4" fill="none" stroke-dasharray="3 7" stroke-linecap="round"/><path d="M152 34 C168 30 176 36 182 42" stroke="#334155" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M200 128 C176 140 150 146 128 150" stroke="#2563eb" stroke-width="5" fill="none" stroke-linecap="round"/>',
    vapor: '<rect width="240" height="180" fill="#bfe3f7"/><rect x="78" y="118" width="84" height="46" rx="8" fill="#64748b"/><rect x="70" y="110" width="100" height="12" rx="6" fill="#475569"/><path d="M162 132 h18 q10 0 10 10 t-10 10 h-18" stroke="#475569" stroke-width="7" fill="none"/>' + up(100, 104) + up(120, 100) + up(140, 104),
    lake: SKY + '<path d="M0 96 L50 50 L96 92 L140 40 L200 96 L240 78 V180 H0Z" fill="#86efac"/><ellipse cx="120" cy="140" rx="92" ry="28" fill="#3b82f6"/><path d="M70 138 q10 -6 20 0 t20 0 M130 150 q10 -6 20 0 t20 0" stroke="#93c5fd" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="28" cy="130" r="12" fill="#16a34a"/><circle cx="216" cy="124" r="12" fill="#16a34a"/>',
    snow: '<rect width="240" height="180" fill="#b6c8de"/>' + cloud(120, 46, 1.4, '#e2e8f0') + flake(70, 100, 10) + flake(120, 118, 12) + flake(170, 98, 10) + flake(96, 146, 9) + flake(150, 150, 9) + '<path d="M0 166 Q60 154 120 166 T240 166 V180 H0Z" fill="#fff"/>'
  };
  /* the whole cycle as one wide picture; the four steps are labelled on it */
  const DIAGRAM = '<rect width="480" height="300" fill="#cfeeff"/>' + sun(58, 52, 26) +
    '<path d="M250 190 L330 96 L384 150 L420 118 L480 176 V300 H230Z" fill="#7fd99a"/><path d="M330 96 l-22 26 l14 -6 l10 10 l10 -12 l12 6Z" fill="#fff"/>' +
    '<path d="M0 214 Q40 204 80 214 T160 214 T250 208 L300 300 H0Z" fill="#3b82f6"/><path d="M10 236 Q40 228 70 236 T130 236 T190 236" stroke="#93c5fd" stroke-width="5" fill="none"/>' +
    '<path d="M356 150 C344 190 330 214 300 232 S262 250 240 252" stroke="#3b82f6" stroke-width="12" fill="none" stroke-linecap="round"/>' +
    '<g transform="translate(206 62) scale(1.5)" fill="#fff"><circle cx="-26" cy="6" r="18"/><circle cx="0" cy="-8" r="24"/><circle cx="26" cy="4" r="18"/><rect x="-44" y="4" width="88" height="20" rx="10"/></g>' +
    '<g transform="translate(372 70) scale(1.4)" fill="#64748b"><circle cx="-26" cy="6" r="18"/><circle cx="0" cy="-8" r="24"/><circle cx="26" cy="4" r="18"/><rect x="-44" y="4" width="88" height="20" rx="10"/></g>' +
    [0, 1, 2, 3, 4].map(i => '<line x1="' + (336 + i * 18) + '" y1="' + (112 + (i % 2) * 8) + '" x2="' + (329 + i * 18) + '" y2="' + (134 + (i % 2) * 8) + '" stroke="#2563eb" stroke-width="5" stroke-linecap="round"/>').join('') +
    [70, 108, 146].map(x => '<path d="M' + x + ' 200 q-9 -14 0 -28 t0 -28 t0 -28" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="2 11"/><path d="M' + (x - 9) + ' 118 l9 -14 l9 14" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>').join('') +
    '<path d="M268 60 h40 m-12 -10 l12 10 l-12 10" stroke="#334155" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';

  const PROCESS = ['水的一种变化，和温度有关。', 'A change that water goes through.'], THING = ['自然界里看得见的东西。', 'Something you can see in nature.'];
  // zh, pinyin, en, 类别, category, picture, 例句, sentence
  const WORDS = [
    ['蒸发', 'zhēng fā', 'evaporation', '过程', 'Process', 'evaporation', '太阳晒热了海水，水开始蒸发。', 'Heat from the sun causes evaporation from the sea.', '水受热，变成看不见的水蒸气升上天。', 'Warm water turns into a gas and rises.'],
    ['凝结', 'níng jié', 'condensation', '过程', 'Process', 'condensation', '水蒸气在高空遇冷凝结成小水滴。', 'High in the cold sky, condensation turns vapor into droplets.', '水蒸气遇冷，变回小水滴，聚成云。', 'Cool vapor turns back into tiny drops and makes clouds.'],
    ['降水', 'jiàng shuǐ', 'precipitation', '过程', 'Process', 'precipitation', '云里的水滴变重，就形成了降水。', 'Rain and snow are two kinds of precipitation.', '水从云里落下来：雨、雪、冰雹。', 'Water falling from clouds: rain, snow, hail.'],
    ['汇集', 'huì jí', 'collection', '过程', 'Process', 'collection', '雨水流到低处，在湖里汇集起来。', 'After rain, collection happens in rivers, lakes and the sea.', '落下的水流到一起，回到河、湖和海。', 'Fallen water runs together into rivers, lakes and the sea.'],
    ['太阳', 'tài yáng', 'sun', '事物', 'Thing', 'sun', '早上，太阳从东方升起。', 'In the morning, the sun rises in the east.', '它给水循环提供热量。', 'It gives the water cycle its heat.'],
    ['云朵', 'yún duǒ', 'cloud', '事物', 'Thing', 'cloud', '蓝天上飘着白白的云朵。', 'A white cloud floats in the blue sky.', '无数小水滴聚在天上。', 'Countless tiny drops gathered in the sky.'],
    ['河流', 'hé liú', 'river', '事物', 'Thing', 'river', '小船在河流上慢慢前进。', 'A little boat moves slowly down the river.', '在地面上流动，最后流进大海。', 'It flows over the land and ends in the sea.'],
    ['大海', 'dà hǎi', 'ocean', '事物', 'Thing', 'ocean', '我们一起去大海边捡贝壳。', 'Most of the water on Earth is in the ocean.', '又大又深，水是咸的。', 'Huge, deep and salty.'],
    ['水循环', 'shuǐ xún huán', 'water cycle', '', '', 'cycle', '水循环让地球上的水不停流动。', 'The water cycle keeps water moving around the Earth.', '水在天空和地面之间不停地循环。', 'Water going round and round between sky and land.'],
    ['水蒸气', 'shuǐ zhēng qì', 'water vapor', '事物', 'Thing', 'vapor', '水烧开了，壶口冒出水蒸气。', 'Boiling water turns into water vapor.', '气体状态的水，眼睛看不见。', 'Water as a gas; you cannot see it.'],
    ['湖泊', 'hú pō', 'lake', '事物', 'Thing', 'lake', '山脚下有一个安静的湖泊。', 'There is a quiet lake at the foot of the mountain.', '陆地上一大片安静的水。', 'A large, still body of water on land.'],
    ['雪', 'xuě', 'snow', '事物', 'Thing', 'snow', '冬天，天上飘下白白的雪。', 'In winter, white snow falls from the sky.', '很冷的时候，降水变成白色的冰晶。', 'Precipitation as white ice crystals when it is very cold.']
  ];
  const pack = {
    id: 'water-cycle', title: '🌧 水循环', titleEn: '🌧 The water cycle',
    words: WORDS.map(w => ({ zh: w[0], py: w[1], en: w[2], cat: w[3], catEn: w[4], art: ART[w[5]], sent: w[6], sentEn: w[7], hint: w[8], hintEn: w[9], related: w[0] === '水循环' ? ['蒸发', '凝结', '降水', '汇集'] : w[0] === '降水' ? ['云朵', '雪'] : w[0] === '蒸发' ? ['太阳', '水蒸气'] : w[0] === '凝结' ? ['云朵', '水蒸气'] : w[0] === '汇集' ? ['河流', '大海'] : w[0] === '云朵' ? ['凝结'] : w[0] === '大海' ? ['河流'] : w[0] === '河流' ? ['大海'] : w[0] === '太阳' ? ['蒸发'] : [] })),
    orders: [{ title: '水循环四步', titleEn: 'The four steps of the water cycle', words: ['蒸发', '凝结', '降水', '汇集'] }],
    relations: [
      { from: '太阳', to: '蒸发', type: 'causes', why: '太阳把水晒热，水就蒸发了。', whyEn: 'The sun warms the water, so it evaporates.' },
      { from: '蒸发', to: '凝结', type: 'leads-to', why: '水蒸气升到高空，遇冷凝结。', whyEn: 'Vapor rises, cools high up, and condenses.' },
      { from: '凝结', to: '降水', type: 'leads-to', why: '小水滴越聚越重，落下来变成降水。', whyEn: 'Droplets join, grow heavy, and fall as precipitation.' },
      { from: '降水', to: '汇集', type: 'leads-to', why: '雨水流到低处，在河流、湖泊和大海里汇集。', whyEn: 'Rain runs downhill and collects in rivers, lakes and the sea.' },
      { from: '汇集', to: '蒸发', type: 'leads-to', why: '汇集起来的水又被太阳晒热，循环重新开始。', whyEn: 'The collected water is warmed again and the cycle starts over.' },
      { from: '云朵', to: '降水', type: 'produces', why: '云朵里的水滴落下来，就是雨和雪。', whyEn: 'Drops falling out of a cloud are rain and snow.' },
      { from: '河流', to: '大海', type: 'flows-into', why: '河流最后流进大海。', whyEn: 'A river ends by flowing into the sea.' }
    ],
    questions: [
      { word: '蒸发', statement: '水遇冷就会蒸发。', wrong: '遇冷', fix: '受热', lures: ['结冰', '落下'], why: '水受热才会变成水蒸气。', en: { statement: 'Water evaporates when it gets cold.', wrong: 'cold', fix: 'warm', lures: ['heavy', 'salty'], why: 'Water turns into vapor when it is warmed.' } },
      { word: '凝结', statement: '水蒸气在高空遇热凝结成小水滴。', wrong: '遇热', fix: '遇冷', lures: ['遇风', '遇光'], why: '水蒸气遇冷才会凝结。', en: { statement: 'Water vapor condenses when it meets warm air.', wrong: 'warm', fix: 'cold', lures: ['dry', 'salty'], why: 'Vapor condenses when it cools.' } },
      { word: '河流', statement: '河流最后流进了沙漠。', wrong: '沙漠', fix: '大海', lures: ['云朵', '太阳'], why: '河流最后流进大海。', en: { statement: 'In the end, a river flows into the desert.', wrong: 'desert', fix: 'ocean', lures: ['cloud', 'sun'], why: 'Rivers end in the ocean.' } },
      { word: '降水', statement: '云里的水滴变轻，就会落下来。', wrong: '变轻', fix: '变重', lures: ['变热', '变咸'], why: '水滴变重了才会落下来。', en: { statement: 'Drops in a cloud fall when they get too light.', wrong: 'light', fix: 'heavy', lures: ['warm', 'salty'], why: 'Drops fall once they are heavy enough.' } },
      { word: '太阳', statement: '月亮给水循环提供热量。', wrong: '月亮', fix: '太阳', lures: ['云朵', '河流'], why: '是太阳把水晒热的。', en: { statement: 'The moon gives the water cycle its heat.', wrong: 'moon', fix: 'sun', lures: ['cloud', 'river'], why: 'It is the sun that warms the water.' } },
      { word: '云朵', statement: '云朵是由无数小石子组成的。', wrong: '小石子', fix: '小水滴', lures: ['小树叶', '小贝壳'], why: '云是小水滴和小冰晶聚成的。', en: { statement: 'A cloud is made of countless tiny stones.', wrong: 'stones', fix: 'drops', lures: ['leaves', 'shells'], why: 'Clouds are made of tiny drops of water and ice.' } },
      { word: '大海', statement: '大海的水是甜的。', wrong: '甜的', fix: '咸的', lures: ['酸的', '辣的'], why: '海水里有盐，所以是咸的。', en: { statement: 'The water in the ocean is sweet.', wrong: 'sweet', fix: 'salty', lures: ['sour', 'spicy'], why: 'Sea water has salt in it.' } },
      { word: '汇集', statement: '雨水流到高处，在湖里汇集起来。', wrong: '高处', fix: '低处', lures: ['天上', '云里'], why: '水往低处流。', en: { statement: 'Rainwater runs uphill and collects in lakes.', wrong: 'uphill', fix: 'downhill', lures: ['skyward', 'sideways'], why: 'Water always runs downhill.' } }
    ],
    diagram: { art: DIAGRAM, box: '0 0 480 300', title: '把四个步骤放到图上', titleEn: 'Put the four steps on the picture', labels: [{ word: '蒸发', x: .225, y: .5 }, { word: '凝结', x: .43, y: .2 }, { word: '降水', x: .775, y: .43 }, { word: '汇集', x: .6, y: .8 }] },
    /* the sample list itself: the nine cards of 「🌧 水循环 · 全功能示例」 */
    board(lang) {
      return { id: 'g20-water-' + (lang === 'en' ? 'en' : 'zh'), title: lang === 'en' ? '🌧 The water cycle' : '🌧 水循环', columns: [{ id: 'water', title: '水循环', cards: WORDS.slice(0, 9).map((w, i) => lang === 'en'
        ? { id: 'sw-' + i, title: w[2], desc: w[9], sent: w[7] }
        : { id: 'sw-' + i, title: w[0], desc: w[2], pinyin: w[1], en: w[2], sent: w[6], sentEn: w[7] }) }] };
    }
  };
  G.registerPack(pack);
  G.waterCycle = pack;
})();
