// The 15 high schools and 15 primary schools of the School City, real and well known (minest; not part of upstream
// Little City). Only facts
// that are well established are used (founding years, mottos, places); the basis is in
// DOCS/school-city-littlecity-20261202.txt.

import { school, type SchoolBase } from './schools-kit';

const h = (...a: [string, string, string, string, string, string, string]): SchoolBase =>
  school('high-school', ...a);
const p = (...a: [string, string, string, string, string, string, string]): SchoolBase =>
  school('primary-school', ...a);

export const HIGH_SCHOOLS: readonly SchoolBase[] = [
  h("rdfz", "中国人民大学附属中学", "人大附中", "High School Affiliated to Renmin University of China", "🔢", "1950 年创办 · 北京", "#c0392b"),
  h("bj4", "北京四中", "北京四中", "Beijing No. 4 High School", "📐", "1907 年创办 · 北京", "#1b5e8e"),
  h("thufz", "清华大学附属中学", "清华附中", "High School Affiliated to Tsinghua University", "🔧", "1915 年创办 · 北京", "#6a1b9a"),
  h("shs", "上海中学", "上海中学", "Shanghai High School", "🌉", "1865 年创办 · 上海", "#00695c"),
  h("nankai", "天津南开中学", "南开中学", "Nankai High School", "📣", "允公允能，日新月异 · 1904 年创办", "#6d1b7b"),
  h("yali", "长沙雅礼中学", "雅礼中学", "Yali High School", "🎓", "公勇勤仁 · 1906 年创办", "#8d6e00"),
  h("cd7", "成都七中", "成都七中", "Chengdu No. 7 High School", "🐼", "1905 年创办 · 成都", "#2e7d32"),
  h("szms", "深圳中学", "深圳中学", "Shenzhen Middle School", "🌇", "1947 年创办 · 深圳", "#0277bd"),
  h("eton", "伊顿公学", "伊顿", "Eton College", "🎩", "Floreat Etona · 愿伊顿昌盛 · 1440 年创办", "#2b4a8c"),
  h("exeter", "菲利普斯埃克塞特学院", "埃克塞特", "Phillips Exeter Academy", "🪑", "Finis origine pendet · 终点取决于起点 · 1781 年创办", "#8b1c2c"),
  h("stuy", "史岱文森高中", "史岱文森", "Stuyvesant High School", "🗽", "1904 年创办 · 纽约", "#5b3a8c"),
  h("llg", "路易大帝中学", "路易大帝", "Lycée Louis-le-Grand", "🥖", "1563 年创办 · 巴黎", "#003f9a"),
  h("raffles", "莱佛士书院", "莱佛士", "Raffles Institution", "🦁", "Auspicium melioris aevi · 更美好时代的希望 · 1823 年创办", "#00205b"),
  h("kaisei", "开成高中", "开成", "Kaisei Academy", "🖊", "ペンは剣よりも強し · 笔胜于剑 · 1871 年创办", "#5a1f3a"),
  h("harrow", "哈罗公学", "哈罗", "Harrow School", "🏅", "Stet fortuna domus · 愿学校兴旺 · 1572 年创办", "#6b1e1e"),
];

export const PRIMARY_SCHOOLS: readonly SchoolBase[] = [
  p("thufx", "清华大学附属小学", "清华附小", "Primary School Affiliated to Tsinghua University", "🌳", "北京 · 海淀区", "#7b1fa2"),
  p("pkufx", "北京大学附属小学", "北大附小", "Primary School Affiliated to Peking University", "🦢", "北京 · 海淀区", "#b71c1c"),
  p("rdfx", "中国人民大学附属小学", "人大附小", "Primary School Affiliated to Renmin University of China", "🎒", "北京 · 海淀区", "#d84315"),
  p("bsdsx", "北京师范大学实验小学", "北师大实小", "Experimental Primary School of Beijing Normal University", "🔔", "北京", "#2e7d32"),
  p("shijia", "北京史家小学", "史家小学", "Shijia Primary School", "🏮", "北京 · 东城区", "#ad1457"),
  p("jingshan", "北京景山学校", "景山学校", "Jingshan School", "⛰", "1960 年创办 · 北京", "#00838f"),
  p("nsfx", "南京师范大学附属小学", "南师附小", "Primary School Affiliated to Nanjing Normal University", "🌺", "江苏 · 南京", "#558b2f"),
  p("tomoe", "巴学园", "巴学园", "Tomoe Gakuen", "🚃", "1937 年创办 · 东京 · 《窗边的小豆豆》里的学校", "#e65100"),
  p("dragon", "龙小学（牛津）", "牛津龙校", "The Dragon School, Oxford", "🐉", "1877 年创办 · 牛津", "#1565c0"),
  p("waldorf", "斯图加特华德福学校", "华德福", "Free Waldorf School, Stuttgart", "🎨", "1919 年创办 · 世界第一所华德福学校", "#6a4c93"),
  p("dewey", "芝加哥大学实验学校", "杜威实验学校", "University of Chicago Laboratory Schools", "🔍", "1896 年创办 · 杜威 · 做中学", "#9c2b2b"),
  p("gakushuin", "学习院初等科", "学习院", "Gakushuin Elementary School", "🌸", "1877 年创办 · 东京", "#b0003a"),
  p("summerhill", "夏山学校", "夏山", "Summerhill School", "🌿", "1921 年创办 · 尼尔 · 自由与自治", "#33691e"),
  p("alsacienne", "阿尔萨斯学校", "阿尔萨斯", "École alsacienne", "🥐", "1874 年创办 · 巴黎", "#283593"),
  p("dalton", "道尔顿学校", "道尔顿", "The Dalton School", "🗓", "1919 年创办 · 纽约 · 道尔顿制", "#00695c"),
];
