/* Minest · 文学世界 (Literature World) — what stands on the island.
   Four districts, 28 houses: ten classics, six films, six animated films, six picture books. Each house has what the
   work is, who made it and when, what it is about (in our own words — no quotations from works still in copyright),
   three threads to follow, one question to carry in, and the doors it leads to in the other districts
   (a book and its film, a play and the animation that retells it …). The list of ten classics is a selection, not a
   ranking anyone agrees on; LIST_NOTE says so on the page. Loads in node for tests. */
(function (root) {
  'use strict';
  var DISTRICTS = [
    { id: 'classics', name: '名著山城', en: 'Classics Hill', icon: '📚', verb: '读过', color: [0.62, 0.45, 0.33], blurb: '十部世界名著，一部一座石砌书屋。' },
    { id: 'film', name: '电影大道', en: 'Film Avenue', icon: '🎬', verb: '看过', color: [0.78, 0.2, 0.22], blurb: '从书页走上银幕的六部电影。' },
    { id: 'animation', name: '动画森林', en: 'Animation Forest', icon: '✨', verb: '看过', color: [0.2, 0.62, 0.55], blurb: '六部动画长片，藏在大树之间的小木屋。' },
    { id: 'picture', name: '绘本花园', en: 'Picture Book Garden', icon: '🎨', verb: '读过', color: [0.95, 0.66, 0.2], blurb: '六本绘本，花丛里的小房子，适合亲子共读。' }
  ];
  var LIST_NOTE = '「名著 Top 10」是一份入门书单，不是公认的排名：选的是不同语言、不同时代里被反复重读的十部。';
  // id, district, emoji, 中文名, English title, 作者 / 导演, year, 一句话, [三条线索], 带着问题, [通往的门], colour
  var RAW = [
    ['quixote', 'classics', '🐴', '堂吉诃德', 'Don Quixote', '塞万提斯', '1605–1615', '一位读骑士小说入了迷的乡绅，披挂上阵去行侠仗义，把风车当成了巨人。', ['理想与现实', '书会怎样改变一个人', '可笑与可敬'], '堂吉诃德是疯了，还是只有他一个人认真？', ['oz', 'wild'], [0.80, 0.62, 0.36]],
    ['warpeace', 'classics', '🕊', '战争与和平', 'War and Peace', '列夫·托尔斯泰', '1869', '拿破仑入侵俄国的年代，几个家族的年轻人在战场和舞会之间长大。', ['历史由谁推动', '成长与选择', '战争里的日常'], '大人物决定历史，还是无数普通人的小决定？', ['godfather', 'reunion'], [0.55, 0.60, 0.70]],
    ['pride', 'classics', '💌', '傲慢与偏见', 'Pride and Prejudice', '简·奥斯汀', '1813', '伊丽莎白和达西先生一开始互相看不顺眼，后来各自发现看错了对方。', ['第一印象靠得住吗', '婚姻与独立', '机智的对话'], '你有没有因为第一印象看错过一个人？', ['mockingbird', 'guess'], [0.86, 0.68, 0.72]],
    ['miserables', 'classics', '🕯', '悲惨世界', 'Les Misérables', '维克多·雨果', '1862', '偷了一块面包的冉阿让坐了十九年牢，出狱后被一位主教的宽恕改变了一生。', ['法律与良心', '宽恕的力量', '穷人的处境'], '沙威一直在守法，他错在哪里？', ['shawshank', 'giving'], [0.50, 0.42, 0.40]],
    ['redchamber', 'classics', '🏮', '红楼梦', 'Dream of the Red Chamber', '曹雪芹', '约 1791', '贾宝玉和林黛玉在大观园里长大，一个大家族从极盛走向败落。', ['繁华与无常', '少年的心事', '园子里的众生相'], '大观园那么好，为什么留不住？', ['havoc', 'nezha', 'reunion'], [0.78, 0.26, 0.28]],
    ['solitude', 'classics', '🦋', '百年孤独', 'One Hundred Years of Solitude', '加西亚·马尔克斯', '1967', '马孔多小镇上，布恩迪亚家族七代人重复着相似的名字和相似的命运。', ['魔幻与现实', '家族的记忆', '孤独'], '如果一家人总在重复同样的错误，谁能打破它？', ['coco', 'spirited'], [0.95, 0.80, 0.25]],
    ['crime', 'classics', '🪓', '罪与罚', 'Crime and Punishment', '陀思妥耶夫斯基', '1866', '穷大学生拉斯柯尔尼科夫说服自己杀人是对的，然后发现良心不肯放过他。', ['理论与良心', '罪之后', '救赎'], '有没有「为了更大的好处」就可以做的坏事？', ['shawshank', 'mockingbird'], [0.45, 0.45, 0.50]],
    ['hamlet', 'classics', '💀', '哈姆雷特', 'Hamlet', '莎士比亚', '约 1600', '丹麦王子得知父亲是被叔叔害死的，却迟迟下不了手复仇。', ['犹豫与行动', '真与装', '复仇的代价'], '哈姆雷特为什么一直拖？换作你会怎么做？', ['lionking', 'godfather'], [0.36, 0.40, 0.58]],
    ['mobydick', 'classics', '🐋', '白鲸', 'Moby-Dick', '赫尔曼·梅尔维尔', '1851', '亚哈船长带着一船人满世界追一头咬断他腿的白色抹香鲸。', ['执念', '人与自然', '海上的小社会'], '亚哈追的到底是一头鲸，还是别的什么？', ['pi', 'oldman'], [0.86, 0.90, 0.94]],
    ['oldman', 'classics', '🎣', '老人与海', 'The Old Man and the Sea', '海明威', '1952', '八十四天没捕到鱼的老渔夫，独自和一条大马林鱼搏了三天三夜。', ['输与没被打败', '尊严', '人与海'], '鱼只剩骨架了，老人算赢了还是输了？', ['pi', 'mobydick', 'giving'], [0.30, 0.62, 0.80]],

    ['lotr', 'film', '💍', '指环王', 'The Lord of the Rings', '彼得·杰克逊 导演 · 托尔金 原著', '2001–2003', '一个霍比特人带着一枚必须销毁的戒指，走向它被铸造的火山。', ['小人物的勇气', '权力的诱惑', '同伴'], '为什么带戒指的是最不起眼的霍比特人？', ['quixote', 'spirited'], [0.42, 0.52, 0.30]],
    ['godfather', 'film', '🌹', '教父', 'The Godfather', '科波拉 导演 · 马里奥·普佐 原著', '1972', '不想接手家族生意的小儿子迈克尔，一步步成了新的教父。', ['家族与个人', '权力怎样改变人', '选择的代价'], '迈克尔是在哪一刻回不了头的？', ['hamlet', 'warpeace'], [0.22, 0.20, 0.22]],
    ['shawshank', 'film', '🔑', '肖申克的救赎', 'The Shawshank Redemption', '弗兰克·德拉邦特 导演 · 斯蒂芬·金 原著', '1994', '被冤枉入狱的银行家安迪，用二十年时间守住了心里的希望。', ['希望', '体制与习惯', '友谊'], '高墙里最可怕的是什么？', ['miserables', 'crime'], [0.48, 0.52, 0.56]],
    ['oz', 'film', '🌈', '绿野仙踪', 'The Wizard of Oz', '维克多·弗莱明 导演 · 鲍姆 原著', '1939', '龙卷风把多萝西吹到了奥兹国，她沿着黄砖路去找能送她回家的巫师。', ['家', '你要找的其实已经有了', '同行的朋友'], '稻草人、铁皮人和狮子想要的东西，他们真的没有吗？', ['quixote', 'wild', 'spirited'], [0.30, 0.72, 0.40]],
    ['mockingbird', 'film', '⚖️', '杀死一只知更鸟', 'To Kill a Mockingbird', '罗伯特·马利根 导演 · 哈珀·李 原著', '1962', '律师阿提克斯为一位被诬告的黑人辩护，他的女儿在一旁看懂了大人的世界。', ['公正', '站在别人的位置看', '孩子眼里的大人'], '明知会输，为什么还要辩护？', ['pride', 'crime'], [0.70, 0.60, 0.44]],
    ['pi', 'film', '🐯', '少年派的奇幻漂流', 'Life of Pi', '李安 导演 · 扬·马特尔 原著', '2012', '海难之后，少年派和一只孟加拉虎在救生艇上漂了二百多天。', ['信与讲故事', '求生', '人与野性'], '两个故事，你愿意相信哪一个？为什么？', ['oldman', 'mobydick', 'wild'], [0.95, 0.60, 0.20]],

    ['spirited', 'animation', '🐉', '千与千寻', 'Spirited Away', '宫崎骏', '2001', '十岁的千寻误入神灵的世界，在汤屋里干活，想办法救回变成猪的父母。', ['名字与自己', '劳动与成长', '贪心'], '千寻是从哪一刻开始不再害怕的？', ['oz', 'wild', 'solitude'], [0.80, 0.30, 0.30]],
    ['lionking', 'animation', '🦁', '狮子王', 'The Lion King', '迪士尼', '1994', '小狮子辛巴以为父亲的死是自己的错，逃走多年后回来面对叔叔。', ['责任', '逃避与面对', '生命的循环'], '它和《哈姆雷特》哪里像，哪里不一样？', ['hamlet'], [0.92, 0.66, 0.22]],
    ['coco', 'animation', '🎸', '寻梦环游记', 'Coco', '皮克斯', '2017', '爱音乐的男孩米格在亡灵节闯进了亡灵的世界，找到了被家人忘掉的那个人。', ['记得', '家与梦想', '告别'], '一个人什么时候才算真正离开？', ['solitude', 'reunion'], [0.95, 0.50, 0.15]],
    ['nezha', 'animation', '🔥', '哪吒之魔童降世', 'Ne Zha', '饺子 导演 · 取材《封神演义》', '2019', '生来被当作魔丸的哪吒，不肯接受别人给他定下的命。', ['命运与选择', '偏见', '父母的爱'], '别人都说你是什么样的人时，你怎么办？', ['havoc', 'redchamber'], [0.90, 0.25, 0.20]],
    ['prince', 'animation', '🌹', '小王子', 'The Little Prince', '马克·奥斯本 导演 · 圣埃克苏佩里 原著', '2015', '被安排好一生的小女孩，从邻居老飞行员那里听到了小王子的故事。', ['驯养与责任', '大人忘了什么', '告别'], '「重要的东西眼睛看不见」是什么意思？', ['giving', 'guess', 'quixote'], [0.35, 0.50, 0.85]],
    ['havoc', 'animation', '🐒', '大闹天宫', 'Havoc in Heaven', '万籁鸣 导演 · 取材《西游记》', '1961–1964', '孙悟空不服天庭的管束，从龙宫闹到了凌霄宝殿。', ['不服', '规矩由谁定', '中国动画的样子'], '悟空闹天宫，是任性还是有道理？', ['nezha', 'redchamber', 'wild'], [0.95, 0.75, 0.20]],

    ['wild', 'picture', '👑', '野兽国', 'Where the Wild Things Are', '莫里斯·桑达克', '1963', '被罚不许吃晚饭的麦克斯，坐船去了野兽国当国王，然后想家了。', ['生气之后', '想象是安全的地方', '回家'], '麦克斯为什么最后不当国王了？', ['spirited', 'oz', 'quixote'], [0.45, 0.60, 0.35]],
    ['caterpillar', 'picture', '🐛', '好饿的毛毛虫', 'The Very Hungry Caterpillar', '艾瑞·卡尔', '1969', '一条小毛毛虫一天一天吃个不停，最后变成了蝴蝶。', ['数数与星期', '长大', '变化'], '毛毛虫星期六吃了什么？它后来怎么样了？', ['solitude', 'rabbit'], [0.35, 0.75, 0.30]],
    ['guess', 'picture', '🐇', '猜猜我有多爱你', 'Guess How Much I Love You', '山姆·麦克布雷尼 文 · 安妮塔·婕朗 图', '1994', '小兔子和大兔子比赛，看谁能说出更多的爱。', ['爱怎么量', '睡前的话', '说出口'], '你有多爱一个人，能怎么说出来？', ['pride', 'prince'], [0.72, 0.58, 0.42]],
    ['giving', 'picture', '🌳', '爱心树', 'The Giving Tree', '谢尔·希尔弗斯坦', '1964', '一棵树把自己的一切一样一样给了它爱的那个男孩。', ['给与拿', '爱与界限', '变老'], '这棵树快乐吗？这个故事是温暖还是难过？', ['oldman', 'miserables', 'prince'], [0.30, 0.65, 0.25]],
    ['rabbit', 'picture', '🥕', '彼得兔的故事', 'The Tale of Peter Rabbit', '碧雅翠丝·波特', '1902', '不听妈妈话的彼得溜进了麦格雷戈先生的菜园，差一点回不来。', ['冒险与后果', '田园', '小小的书'], '彼得下次还会去吗？你呢？', ['caterpillar', 'wild', 'oz'], [0.45, 0.60, 0.85]],
    ['reunion', 'picture', '🧧', '团圆', 'A New Year’s Reunion', '余丽琼 文 · 朱成梁 图', '2008', '在外地盖房子的爸爸过年才回家，毛毛把最珍贵的好运硬币送给了他。', ['过年', '分别与团聚', '小东西里的大心意'], '毛毛为什么把硬币给爸爸？', ['coco', 'redchamber', 'warpeace'], [0.88, 0.25, 0.22]]
  ];
  var WORKS = RAW.map(function (r, i) { return { num: i + 1, id: r[0], district: r[1], icon: r[2], name: r[3], en: r[4], by: r[5], year: r[6], about: r[7], threads: r[8], ask: r[9], next: r[10], color: r[11] }; });
  var BY = {}; WORKS.forEach(function (w) { BY[w.id] = w; });
  var api = { DISTRICTS: DISTRICTS, WORKS: WORKS, byId: function (id) { return BY[id] || null; }, district: function (id) { return DISTRICTS.filter(function (d) { return d.id === id; })[0] || null; }, LIST_NOTE: LIST_NOTE };
  root.LitData = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
