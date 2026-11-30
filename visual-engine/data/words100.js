/* The engine's first list: 100 English words an EC-6 teacher meets, in five groups of twenty.
   Content only — id, title, subtitle, tags, groupId, status, relations. How it looks is the preset's business. */
(function (root) {
  var GROUPS = [
    ['Life science', 'science', 'Photosynthesis|光合作用|learning,Chlorophyll|叶绿素|learning,Cell|细胞|known,Organism|生物体|known,Habitat|栖息地|known,Ecosystem|生态系统|learning,Food chain|食物链|known,Producer|生产者,Consumer|消费者,Decomposer|分解者,Adaptation|适应,Metamorphosis|变态发育|learning,Pollination|授粉,Germination|发芽,Vertebrate|脊椎动物,Invertebrate|无脊椎动物,Inherited trait|遗传性状,Life cycle|生命周期|known,Camouflage|保护色,Deoxyribonucleic acid|脱氧核糖核酸（DNA）'],
    ['Earth science', 'science', 'Weathering|风化|learning,Erosion|侵蚀|learning,Deposition|沉积,Sedimentary rock|沉积岩,Igneous rock|火成岩,Metamorphic rock|变质岩,Fossil|化石|known,Mineral|矿物,Water cycle|水循环|known,Evaporation|蒸发|known,Condensation|凝结|learning,Precipitation|降水|learning,Atmosphere|大气层,Climate|气候,Rotation|自转,Revolution|公转,Lunar phase|月相,Tectonic plate|构造板块,Renewable resource|可再生资源,Constellation|星座'],
    ['Physical science', 'science', 'Matter|物质|known,Mass|质量,Volume|体积,Density|密度|learning,Solid|固体|known,Liquid|液体|known,Gas|气体|known,Mixture|混合物,Solution|溶液,Physical change|物理变化,Chemical change|化学变化,Force|力,Friction|摩擦力|learning,Gravity|重力|known,Magnetism|磁性,Kinetic energy|动能,Potential energy|势能,Electric circuit|电路,Conductor|导体,Insulator|绝缘体'],
    ['Mathematics', 'math', 'Numerator|分子|known,Denominator|分母|known,Equivalent fraction|等值分数|learning,Place value|位值|known,Factor|因数,Multiple|倍数,Prime number|质数,Composite number|合数,Quotient|商,Remainder|余数,Perimeter|周长|known,Area|面积|known,Right angle|直角,Parallel lines|平行线,Perpendicular lines|垂直线,Line of symmetry|对称轴,Median|中位数,Mode|众数,Commutative property of addition|加法交换律,Distributive property|分配律|learning'],
    ['Language arts', 'ELA', 'Phoneme|音素|learning,Grapheme|字素|learning,Digraph|二合字母,Blend|辅音连缀,Syllable|音节|known,Prefix|前缀|known,Suffix|后缀|known,Root word|词根,Synonym|同义词|known,Antonym|反义词|known,Homophone|同音异义词,Fluency|流利度,Comprehension|理解,Inference|推断|learning,Main idea|中心思想,Summary|概要,Simile|明喻,Metaphor|暗喻,Onomatopoeia|拟声词,Point of view|叙述视角']
  ];
  /* pairs that belong together: each knows the other */
  var PAIRS = [['Photosynthesis', 'Chlorophyll'], ['Producer', 'Consumer'], ['Consumer', 'Decomposer'], ['Vertebrate', 'Invertebrate'], ['Weathering', 'Erosion'], ['Erosion', 'Deposition'],
    ['Evaporation', 'Condensation'], ['Condensation', 'Precipitation'], ['Rotation', 'Revolution'], ['Physical change', 'Chemical change'], ['Kinetic energy', 'Potential energy'],
    ['Conductor', 'Insulator'], ['Numerator', 'Denominator'], ['Factor', 'Multiple'], ['Prime number', 'Composite number'], ['Quotient', 'Remainder'], ['Perimeter', 'Area'],
    ['Parallel lines', 'Perpendicular lines'], ['Median', 'Mode'], ['Phoneme', 'Grapheme'], ['Prefix', 'Suffix'], ['Synonym', 'Antonym'], ['Simile', 'Metaphor']];
  var items = [], byTitle = {};
  GROUPS.forEach(function (g) {
    g[2].split(',').forEach(function (w) {
      var p = w.split('|'), n = items.length + 1;
      var it = { id: 'word-' + ('00' + n).slice(-3), title: p[0], subtitle: p[1], tags: [g[1], 'EC6'], groupId: g[0], status: p[2] || 'new', relations: [], assets: [] };
      items.push(it); byTitle[p[0]] = it;
    });
  });
  PAIRS.forEach(function (p) { var a = byTitle[p[0]], b = byTitle[p[1]]; a.relations.push(b.id); b.relations.push(a.id); });
  var api = { name: '100 个英语单词', items: items };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MinestVisualEngineWords = api;
})(this);
