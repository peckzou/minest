// The schools of the School City and the skills taught in them (minest; not part of upstream Little City).
// 12 schools, 3 skills each (36 skills), each skill a short lesson and two questions. `kind` is the Little City
// building role that stands for the school in the town (src/vocab/school.vocab.ts and the rules R-S01 … R-S04,
// or an upstream role: chapel, lighthouse); `build` says how to build it.

export interface Question {
  q: string;
  options: readonly string[];
  /** Index into options of the right answer. */
  a: number;
}

export interface Skill {
  id: string;
  name: string;
  icon: string;
  lesson: string;
  quiz: readonly Question[];
}

export interface School {
  id: string;
  name: string;
  short: string;
  en: string;
  icon: string;
  uni: boolean;
  motto: string;
  color: string;
  /** The Little City building role that stands for this school. */
  kind: 'university' | 'high-school' | 'primary-school' | 'kindergarten' | 'chapel' | 'lighthouse';
  /** How to build it, in Chinese. */
  build: string;
  skills: readonly Skill[];
}

export const SCHOOLS: readonly School[] = [
  {
    id: "mit", name: "麻省理工学院", short: "MIT", en: "Massachusetts Institute of Technology", icon: "⚙️", uni: true,
    motto: "Mens et Manus · 手脑并用", color: "#9b1b30",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。再在旁边竖一座 5 层的塔当钟塔。",
    skills: [
      {
        id: "mit-code", name: "编程：循环与条件", icon: "💻",
        lesson: "程序靠两样东西做决定：循环让电脑把一件事重复做很多次（“重复 3 次：打印 hi”）；条件让电脑看情况选路（“如果分数 ≥ 60，显示及格，否则显示不及格”）。大多数程序都是循环和条件拼起来的。",
        quiz: [
          { q: "“重复 3 次 { 打印 hi }” 会打印几次 hi？", options: ["0 次", "3 次", "1 次", "4 次"], a: 1 },
          { q: "“如果 分数 ≥ 60 显示及格，否则显示不及格”，分数是 59 时显示？", options: ["不及格", "及格", "什么都不显示", "59"], a: 0 },
        ],
      },
      {
        id: "mit-ohm", name: "电路：欧姆定律", icon: "🔌",
        lesson: "电压 U、电流 I、电阻 R 的关系是 U = I × R。电阻不变时，电压越高电流越大；电压不变时，电阻越大电流越小。9 伏电池接 3 欧电阻，电流就是 9 ÷ 3 = 3 安。",
        quiz: [
          { q: "12 伏电压接 4 欧电阻，电流是多少？", options: ["48 安", "8 安", "16 安", "3 安"], a: 3 },
          { q: "电阻不变，电压加倍，电流会？", options: ["不变", "变成 0", "加倍", "减半"], a: 2 },
        ],
      },
      {
        id: "mit-robot", name: "机器人：感知—思考—行动", icon: "🤖",
        lesson: "机器人分三部分：传感器负责感知（摄像头、超声波测距、触碰开关），控制器负责思考（运行程序做决定），执行器负责行动（电机、舵机、喇叭）。超声波传感器发出声波，量回声多久回来，就知道前面有多远。",
        quiz: [
          { q: "扫地机器人“知道”前面有墙，靠的是？", options: ["轮子", "传感器", "电机", "电池"], a: 1 },
          { q: "让机器人轮子转起来的电机属于？", options: ["执行器", "传感器", "控制器", "程序"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "harvard", name: "哈佛大学", short: "哈佛", en: "Harvard University", icon: "📕", uni: true,
    motto: "Veritas · 真理", color: "#a51c30",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。把四栋这样的楼围着一块空地摆开，空地就是哈佛园。",
    skills: [
      {
        id: "harvard-econ", name: "经济学：供给与需求", icon: "📈",
        lesson: "价格由供给和需求一起决定。东西变少（供给减少）而想买的人不变，价格往往上涨；价格越高，愿意买的数量（需求量）通常越少。草莓歉收的年份草莓就贵。",
        quiz: [
          { q: "草莓歉收、供给减少，需求不变，价格通常会？", options: ["下跌", "不变", "变成免费", "上涨"], a: 3 },
          { q: "一件商品涨价了，人们想买的数量通常会？", options: ["不变", "翻倍", "变少", "变多"], a: 2 },
        ],
      },
      {
        id: "harvard-speech", name: "公开演讲", icon: "🎤",
        lesson: "好的演讲：开头用一个问题或故事抓住听众，中间讲清楚三个左右的要点，每个要点配一个例子，结尾回到开头的问题。想说“嗯……”的时候，停顿一秒比填满声音更有力量。",
        quiz: [
          { q: "演讲中想说“嗯……”的时候，更好的做法是？", options: ["看手机", "停顿一下", "说得更快", "重复上一句"], a: 1 },
          { q: "一次演讲的要点，通常建议讲几个？", options: ["三个左右", "越多越好", "十个以上", "一个都不要"], a: 0 },
        ],
      },
      {
        id: "harvard-nego", name: "谈判：利益与 BATNA", icon: "🤝",
        lesson: "哈佛谈判项目（《Getting to Yes》）教人：对事不对人，关注双方真正想要的“利益”，而不是嘴上的“立场”。BATNA 是“谈不成时你的最佳替代方案”，它越好，你越不怕谈崩。两人抢一个橙子，一个要果汁、一个要橙皮做蛋糕，看清利益就能各取所需。",
        quiz: [
          { q: "BATNA 指的是？", options: ["对方的底价", "合同的第一条", "谈判的时间", "谈判达不成时你的最佳替代方案"], a: 3 },
          { q: "两人抢一个橙子，一个要榨汁，一个要橙皮做蛋糕，最好的办法是？", options: ["谁力气大归谁", "扔掉橙子", "一人拿果肉、一人拿皮", "对半切开"], a: 2 },
        ],
      },
    ],
  },
  {
    id: "oxford", name: "牛津大学", short: "牛津", en: "University of Oxford", icon: "🏛️", uni: true,
    motto: "Dominus Illuminatio Mea · 主照亮我", color: "#002147",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。楼旁再竖两座互不相挨的塔，像牛津的尖塔群。",
    skills: [
      {
        id: "oxford-debate", name: "牛津式辩论", icon: "⚖️",
        lesson: "牛津式辩论围绕一个“动议”（motion），正方支持、反方反对，轮流发言、回答提问。观众在辩论前后各投一次票，赢的一方不是票多的一方，而是让更多人改变主意的一方。",
        quiz: [
          { q: "牛津式辩论里，辩题叫做？", options: ["投票", "动议（motion）", "口号", "标题"], a: 1 },
          { q: "牛津式辩论怎么判输赢？", options: ["看辩论前后的票数变化", "看谁声音大", "看谁讲得久", "裁判抽签"], a: 0 },
        ],
      },
      {
        id: "oxford-socratic", name: "苏格拉底式提问", icon: "❓",
        lesson: "苏格拉底不直接给答案，而是一路追问：“你说的公平是什么意思？”“有什么证据？”“如果反过来会怎样？”追问能把模糊的想法说清楚，也能发现自己没想到的漏洞。牛津的导师课就常这样上。",
        quiz: [
          { q: "下面哪一句最像苏格拉底式提问？", options: ["“答案就是 B。”", "“别问了，照做。”", "“这题太简单了。”", "“你说的‘公平’具体指什么？”"], a: 3 },
          { q: "苏格拉底式提问的目的主要是？", options: ["证明老师最厉害", "背下标准答案", "检验和澄清想法", "尽快结束讨论"], a: 2 },
        ],
      },
      {
        id: "oxford-lit", name: "英语文学：十四行诗", icon: "📜",
        lesson: "莎士比亚式十四行诗（sonnet）有 14 行：三段四行再加最后两行对句，每行大多是十个音节、轻重交替的“抑扬格五音步”。“To be, or not to be” 则出自莎士比亚的悲剧《哈姆雷特》。",
        quiz: [
          { q: "一首十四行诗有几行？", options: ["12 行", "14 行", "4 行", "8 行"], a: 1 },
          { q: "“To be, or not to be” 出自哪部作品？", options: ["《哈姆雷特》", "《罗密欧与朱丽叶》", "《哈利·波特》", "《鲁滨孙漂流记》"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "cambridge", name: "剑桥大学", short: "剑桥", en: "University of Cambridge", icon: "🚣", uni: true,
    motto: "Hinc lucem et pocula sacra · 此地乃启蒙之所和智慧之源", color: "#a3c1ad",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。把它摆在河边，再给它旁边放一座教堂。",
    skills: [
      {
        id: "cam-newton", name: "牛顿运动定律", icon: "🍎",
        lesson: "牛顿在剑桥三一学院写出三大定律：一、不受力的物体保持静止或匀速直线运动（惯性）；二、F = m × a，同样的力推越重的东西，加速度越小；三、作用力与反作用力大小相等、方向相反，火箭向下喷气就被推向上。",
        quiz: [
          { q: "火箭向下喷气、自己向上飞，体现的是？", options: ["第一定律：惯性", "万有引力", "能量守恒", "第三定律：作用力与反作用力"], a: 3 },
          { q: "用同样的力推，物体质量加倍，加速度会？", options: ["不变", "变成 0", "减半", "加倍"], a: 2 },
        ],
      },
      {
        id: "cam-calc", name: "微积分：导数的直觉", icon: "📐",
        lesson: "导数是“变化有多快”：曲线某一点切线的斜率。位置对时间的导数是速度，速度对时间的导数是加速度。y = x² 的导数是 2x，所以在 x = 3 处变化率是 6。",
        quiz: [
          { q: "位置对时间求导，得到的是？", options: ["温度", "速度", "质量", "面积"], a: 1 },
          { q: "y = x² 在 x = 3 处的导数是？", options: ["6", "9", "3", "2"], a: 0 },
        ],
      },
      {
        id: "cam-dna", name: "DNA 双螺旋", icon: "🧬",
        lesson: "1953 年，沃森和克里克在剑桥卡文迪许实验室提出 DNA 的双螺旋结构（罗莎琳德·富兰克林的 X 射线照片是关键证据）。两条链靠碱基配对连在一起：A 配 T，C 配 G。",
        quiz: [
          { q: "DNA 里，碱基 A 和谁配对？", options: ["C", "G", "A", "T"], a: 3 },
          { q: "DNA 的结构是什么形状？", options: ["单链直线", "圆环", "双螺旋", "正方体"], a: 2 },
        ],
      },
    ],
  },
  {
    id: "stanford", name: "斯坦福大学", short: "斯坦福", en: "Stanford University", icon: "🌴", uni: true,
    motto: "Die Luft der Freiheit weht · 让自由之风劲吹", color: "#8c1515",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。前面铺一片广场，旁边竖一座 5 层以上的塔，像胡佛塔。",
    skills: [
      {
        id: "stan-design", name: "设计思维", icon: "✏️",
        lesson: "斯坦福 d.school 的设计思维有五步：共情（了解使用的人）、定义（说清问题）、构思（想很多点子）、原型（快速做个粗糙的样子）、测试（给人用，再改）。粗糙的原型便宜，越早拿去测，越少走弯路。",
        quiz: [
          { q: "设计思维的第一步是？", options: ["卖产品", "共情", "测试", "做原型"], a: 1 },
          { q: "为什么要先做粗糙的原型？", options: ["低成本、尽早测试和改进", "因为不会做好看的", "为了省掉测试", "原型就是最终产品"], a: 0 },
        ],
      },
      {
        id: "stan-mvp", name: "创业：最小可行产品", icon: "🚀",
        lesson: "MVP（最小可行产品）是用最少的功能，先验证“真的有人要吗”。想开奶茶店，先在周末摆摊卖一种奶茶、听顾客怎么说，比一开始就装修大店更聪明。",
        quiz: [
          { q: "MVP 的意思最接近？", options: ["功能最多的产品", "最贵的产品", "最后一个版本", "用最少功能先验证想法"], a: 3 },
          { q: "想开奶茶店，哪一个最像 MVP？", options: ["先做 50 种口味", "先拍广告", "周末摆摊卖一种奶茶看反馈", "先租三层楼装修"], a: 2 },
        ],
      },
      {
        id: "stan-ai", name: "人工智能：监督学习", icon: "🧠",
        lesson: "监督学习就是拿“带标签”的例子教电脑：给它很多标好“猫”或“狗”的照片，它学会规律后去认新照片。要留一部分没见过的数据（测试集）来检查。只在训练题上很准、换新题就错，叫“过拟合”，像死记硬背。",
        quiz: [
          { q: "用大量标好“猫/狗”的照片训练模型，属于？", options: ["数据删除", "监督学习", "无监督学习", "手工画图"], a: 1 },
          { q: "模型在训练数据上很准，在新数据上很差，叫做？", options: ["过拟合", "欠充电", "加速", "正则表达式"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "tsinghua", name: "清华大学", short: "清华", en: "Tsinghua University", icon: "🏯", uni: true,
    motto: "自强不息，厚德载物", color: "#660874",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。在通往它的路上搭一座拱门（两根柱子加顶上一块），就是二校门。",
    skills: [
      {
        id: "thu-truss", name: "结构：三角形的稳定", icon: "🔺",
        lesson: "三根木棍钉成的三角形，推它也不变形；四根钉成的四边形一推就歪。所以桥梁桁架、自行车架、屋架都爱用三角形。工程师用三角形把力分散到各根杆件上。",
        quiz: [
          { q: "桥梁桁架和自行车架多用三角形，是因为？", options: ["三角形好看", "三角形最省颜料", "规定必须这样", "三角形稳定、不易变形"], a: 3 },
          { q: "四根木棍钉成的四边形框，用力推一下会？", options: ["变成三角形", "变长", "变形", "纹丝不动"], a: 2 },
        ],
      },
      {
        id: "thu-dougong", name: "建筑：斗拱", icon: "🏮",
        lesson: "斗拱是中国古建筑在柱子和屋顶（梁）之间的木构件，一层层向外伸出，把大屋顶的重量传到柱子上，还让屋檐挑得更远。梁思成创办了清华建筑系，他和林徽因读懂了宋代的《营造法式》，研究了很多古建筑。",
        quiz: [
          { q: "斗拱位于古建筑的什么位置？", options: ["屋顶最高处", "柱子和屋顶（梁）之间", "地基下面", "门板上"], a: 1 },
          { q: "创办清华建筑系、研究《营造法式》的建筑学家是？", options: ["梁思成", "鲁班", "詹天佑", "钱学森"], a: 0 },
        ],
      },
      {
        id: "thu-run", name: "体育：科学跑步", icon: "🏃",
        lesson: "清华有“无体育，不清华”的传统。科学跑步：先热身 5–10 分钟，跑时用能说话、不太喘的速度（有氧），跑完拉伸。最大心率可以粗估为 220 减年龄，日常慢跑大约在它的六七成。",
        quiz: [
          { q: "用“220 − 年龄”粗估，12 岁的最大心率大约是？", options: ["232", "120", "180", "208"], a: 3 },
          { q: "跑步之前应该先做什么？", options: ["直接冲刺", "躺下", "热身", "吃很撑"], a: 2 },
        ],
      },
    ],
  },
  {
    id: "pku", name: "北京大学", short: "北大", en: "Peking University", icon: "🗼", uni: true,
    motto: "思想自由，兼容并包", color: "#94070a",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。旁边挖一片湖，湖边竖一座高塔，就是博雅塔。",
    skills: [
      {
        id: "pku-poem", name: "古诗词：绝句与律诗", icon: "🖌️",
        lesson: "绝句四句，律诗八句；每句五个字叫五言，七个字叫七言。李白《静夜思》“床前明月光”是五言绝句，杜甫《登高》是七言律诗。律诗讲究平仄和中间两联对仗。",
        quiz: [
          { q: "《静夜思》“床前明月光，疑是地上霜……”是？", options: ["五言律诗", "五言绝句", "七言律诗", "七言绝句"], a: 1 },
          { q: "一首七言律诗有几句？", options: ["8 句", "4 句", "7 句", "14 句"], a: 0 },
        ],
      },
      {
        id: "pku-history", name: "中国历史：朝代顺序", icon: "📜",
        lesson: "大致顺序：夏、商、周、秦、汉、三国、晋、南北朝、隋、唐、五代十国、宋、元、明、清。口诀“唐宋元明清”记后面一段。秦始皇统一六国，之后是汉朝。",
        quiz: [
          { q: "秦朝之后是哪个朝代？", options: ["唐", "周", "宋", "汉"], a: 3 },
          { q: "“唐、宋、元”之后是？", options: ["隋", "秦", "明", "汉"], a: 2 },
        ],
      },
      {
        id: "pku-lunyu", name: "经典：《论语》", icon: "📖",
        lesson: "《论语》记录孔子和弟子的言行。“学而时习之，不亦说乎”：学了按时温习，是件快乐的事。“三人行，必有我师焉”：几个人同行，总有值得我学习的人。“己所不欲，勿施于人”：自己不愿意的，不要强加给别人。",
        quiz: [
          { q: "“学而时习之，不亦说乎”出自？", options: ["《诗经》", "《论语》", "《三字经》", "《西游记》"], a: 1 },
          { q: "“己所不欲，勿施于人”的意思是？", options: ["自己不愿意的，不要强加给别人", "自己想要的都要拿到", "别人的东西不要碰", "不要吃别人的饭"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "middle", name: "中学", short: "中学", en: "Middle & High School", icon: "🏫", uni: false,
    motto: "博学 · 审问 · 慎思", color: "#2f6fb3",
    kind: "high-school",
    build: "搭一栋 2～3 层、占 4～16 格的楼，紧挨着路，旁边留 6 格以上空草地，并用栅栏围起来：它会成为中学。",
    skills: [
      {
        id: "mid-eq", name: "一元一次方程", icon: "➗",
        lesson: "解 2x + 3 = 11：两边同时减 3 得 2x = 8，两边同时除以 2 得 x = 4。规则：等式两边同时加、减、乘同一个数，或同时除以同一个不为 0 的数，等式仍然成立。",
        quiz: [
          { q: "3x − 5 = 10，x 等于？", options: ["3", "15", "−5", "5"], a: 3 },
          { q: "解方程时，等式两边可以同时……", options: ["各加不同的数", "除以 0", "除以同一个不为 0 的数", "只改左边"], a: 2 },
        ],
      },
      {
        id: "mid-photo", name: "生物：光合作用", icon: "🌿",
        lesson: "绿色植物在叶绿体里，借助光能，把二氧化碳和水变成有机物（如葡萄糖），并放出氧气。所以森林被叫作“地球之肺”。",
        quiz: [
          { q: "光合作用会放出哪种气体？", options: ["氢气", "氧气", "二氧化碳", "氮气"], a: 1 },
          { q: "光合作用主要在细胞的哪里进行？", options: ["叶绿体", "细胞核", "线粒体", "细胞壁"], a: 0 },
        ],
      },
      {
        id: "mid-english", name: "英语：现在进行时", icon: "🔤",
        lesson: "现在进行时表示“正在做”：am / is / are + 动词 -ing。I am reading. She is running. They are playing football now. 以一个元音加一个辅音结尾的短词，要双写末尾辅音：run → running，swim → swimming。",
        quiz: [
          { q: "They ___ playing football now.", options: ["is", "am", "be", "are"], a: 3 },
          { q: "run 的 -ing 形式是？", options: ["runninng", "runs", "running", "runing"], a: 2 },
        ],
      },
    ],
  },
  {
    id: "primary", name: "小学", short: "小学", en: "Primary School", icon: "🎒", uni: false,
    motto: "好好学习，天天向上", color: "#e0a21b",
    kind: "primary-school",
    build: "搭一栋只有一层、占 3～9 格的楼，紧挨着路，旁边留 4 格以上空草地，并用栅栏围起来：它会成为小学。",
    skills: [
      {
        id: "pri-pinyin", name: "汉语拼音", icon: "🅰️",
        lesson: "汉语拼音有 23 个声母、24 个韵母、16 个整体认读音节。声调有四个：一声 ā 平，二声 á 扬，三声 ǎ 拐弯，四声 à 降。“妈 mā、麻 má、马 mǎ、骂 mà”。",
        quiz: [
          { q: "“妈 mā”是第几声？", options: ["四声", "一声", "二声", "三声"], a: 1 },
          { q: "汉语拼音有多少个声母？", options: ["23 个", "26 个", "10 个", "24 个"], a: 0 },
        ],
      },
      {
        id: "pri-times", name: "九九乘法口诀", icon: "✖️",
        lesson: "乘法口诀把 1×1 到 9×9 编成好记的句子：“三七二十一”“七八五十六”“九九八十一”。记住一句，就能反过来算：6 × 9 和 9 × 6 都是“六九五十四”。",
        quiz: [
          { q: "7 × 8 = ?", options: ["54", "63", "48", "56"], a: 3 },
          { q: "9 × 6 = ?", options: ["45", "63", "54", "56"], a: 2 },
        ],
      },
      {
        id: "pri-clock", name: "认识钟表", icon: "🕒",
        lesson: "钟面上短的是时针，长的是分针。分针走一圈是 60 分钟，也就是 1 小时；这时时针走一大格。分针指着 12、时针指着 3，就是 3 点整。",
        quiz: [
          { q: "分针指 12，时针指 3，是几点？", options: ["3:12", "3:00", "12:15", "12:03"], a: 1 },
          { q: "1 小时等于多少分钟？", options: ["60", "100", "24", "30"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "kinder", name: "幼儿园", short: "幼儿园", en: "Kindergarten", icon: "🧸", uni: false,
    motto: "在玩中学", color: "#e57fa6",
    kind: "kindergarten",
    build: "搭一栋只有一层、占 1～2 格的小房子，紧挨着路，旁边留 4 格以上空草地并用栅栏围起来，3 格以内再种 2 棵以上的树：它会成为幼儿园。",
    skills: [
      {
        id: "kin-color", name: "颜色：三原色", icon: "🎨",
        lesson: "红、黄、蓝是颜料的三原色。红 + 黄 = 橙，黄 + 蓝 = 绿，红 + 蓝 = 紫。三种都混在一起，会变成很深的棕黑色。",
        quiz: [
          { q: "黄色和蓝色混在一起是？", options: ["紫色", "橙色", "白色", "绿色"], a: 3 },
          { q: "下面哪个是颜料的三原色之一？", options: ["紫", "橙", "红", "绿"], a: 2 },
        ],
      },
      {
        id: "kin-count", name: "数一数", icon: "🔢",
        lesson: "数东西的时候，一个一个点着数，不漏掉、也不重复，最后数到的数就是一共有几个。比多少：7 个比 4 个多 3 个。",
        quiz: [
          { q: "🍎🍎🍎🍎🍎 一共有几个苹果？", options: ["3", "5", "4", "6"], a: 1 },
          { q: "7 个和 4 个，哪个多？多几个？", options: ["7 个多，多 3 个", "4 个多，多 3 个", "一样多", "7 个多，多 11 个"], a: 0 },
        ],
      },
      {
        id: "kin-wash", name: "七步洗手法", icon: "🧼",
        lesson: "口诀“内、外、夹、弓、大、立、腕”：搓掌心、手背、指缝、指背、大拇指、指尖、手腕。打上肥皂至少搓 20 秒，再用流动的水冲干净。",
        quiz: [
          { q: "七步洗手法第一步搓哪里？", options: ["手腕", "指尖", "手肘", "掌心"], a: 3 },
          { q: "打上肥皂至少要搓多久？", options: ["5 分钟", "不用搓", "20 秒", "2 秒"], a: 2 },
        ],
      },
    ],
  },
  {
    id: "music", name: "音乐学院", short: "音乐", en: "Music School", icon: "🎼", uni: false,
    motto: "让心灵歌唱", color: "#6b4fb3",
    kind: "chapel",
    build: "一栋 2 格以上的房子，旁边从房子里往上叠一座 3 块以上的塔：就成了教堂，也就是音乐学院。",
    skills: [
      {
        id: "mus-staff", name: "读五线谱", icon: "🎵",
        lesson: "五线谱有五条线、四个间，从下往上数。高音谱号的谱子里，下加一线上的音是中央 C（do），第一线是 E（mi），第二线是 G（sol）。",
        quiz: [
          { q: "五线谱有几条线？", options: ["7 条", "5 条", "4 条", "6 条"], a: 1 },
          { q: "高音谱号里，下加一线上的音是？", options: ["C（do）", "G（sol）", "A（la）", "F（fa）"], a: 0 },
        ],
      },
      {
        id: "mus-beat", name: "节拍与音符", icon: "🥁",
        lesson: "4/4 拍：每小节 4 拍，以四分音符为一拍；二分音符 2 拍，全音符 4 拍，八分音符半拍。3/4 拍每小节 3 拍，华尔兹就是“强、弱、弱”的三拍子。",
        quiz: [
          { q: "4/4 拍里，一个全音符唱几拍？", options: ["1 拍", "2 拍", "半拍", "4 拍"], a: 3 },
          { q: "3/4 拍每小节有几拍？", options: ["2 拍", "6 拍", "3 拍", "4 拍"], a: 2 },
        ],
      },
      {
        id: "mus-scale", name: "大调音阶", icon: "🎹",
        lesson: "C 大调音阶 do re mi fa sol la si do，在钢琴上全是白键。相邻音的距离是“全全半全全全半”：mi—fa 和 si—do 之间是半音，其余是全音。",
        quiz: [
          { q: "C 大调音阶里，哪两对音之间是半音？", options: ["全都是半音", "mi—fa 和 si—do", "do—re 和 sol—la", "re—mi 和 la—si"], a: 1 },
          { q: "sol 是音阶的第几个音？", options: ["第 5 个", "第 3 个", "第 4 个", "第 7 个"], a: 0 },
        ],
      },
    ],
  },
  {
    id: "sea", name: "灯塔航海学堂", short: "航海", en: "Lighthouse Sea School", icon: "⚓", uni: false,
    motto: "看清方向，平安回港", color: "#c0392b",
    kind: "lighthouse",
    build: "在海边（2 格以内）用“自动”方块竖着叠 4 块以上，四周不挨别的楼：长出灯塔，里面是航海学堂。",
    skills: [
      {
        id: "sea-compass", name: "罗盘与方位", icon: "🧭",
        lesson: "指南针的 N 指向北（磁北）。航向用角度表示：北 0°，东 90°，南 180°，西 270°。面朝北时，背后是南，右手是东，左手是西。",
        quiz: [
          { q: "航向 90° 是哪个方向？", options: ["正北", "正南", "正西", "正东"], a: 3 },
          { q: "你背对北方站着，面朝的是？", options: ["西", "北", "南", "东"], a: 2 },
        ],
      },
      {
        id: "sea-knot", name: "绳结：称人结", icon: "🪢",
        lesson: "称人结（bowline）被叫作“绳结之王”：在绳端打出一个固定的圈，受力后圈不会越拉越紧，用完又容易解开，水手用它系船、救人。口诀：小兔从洞里钻出来，绕过大树，再钻回洞里。",
        quiz: [
          { q: "被叫作“绳结之王”的是？", options: ["平结", "称人结", "死结", "蝴蝶结"], a: 1 },
          { q: "称人结的特点是？", options: ["绳圈受力不收紧，也容易解开", "越拉越紧解不开", "只能系鞋带", "一拉就散"], a: 0 },
        ],
      },
      {
        id: "sea-tide", name: "潮汐", icon: "🌊",
        lesson: "潮汐主要是月球（还有太阳）的引力造成的。很多海边一天大约有两次涨潮、两次落潮。新月和满月时，太阳和月球的引力叠在一起，潮水最大，叫大潮。",
        quiz: [
          { q: "潮汐主要是什么造成的？", options: ["风", "鱼游泳", "下雨", "月球的引力"], a: 3 },
          { q: "大潮通常出现在？", options: ["每个星期一", "只在冬天", "新月和满月", "上弦月"], a: 2 },
        ],
      },
    ],
  },
];

export const SCHOOL_BY_ID: ReadonlyMap<string, School> = new Map(SCHOOLS.map((s) => [s.id, s]));
