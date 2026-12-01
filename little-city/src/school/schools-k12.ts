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
  h("andover", "菲利普斯安多佛学院", "安多佛", "Phillips Academy Andover", "🔔", "Non sibi · 不为自己 · 1778 年创办", "#1b3a6b"),
  h("blatin", "波士顿拉丁学校", "波士顿拉丁", "Boston Latin School", "📜", "Sumus primi · 我们是第一 · 1635 年创办", "#5b2c83"),
  h("tjhsst", "托马斯·杰斐逊科技高中", "杰斐逊科技", "Thomas Jefferson High School for Science and Technology", "💻", "1985 年创办 · 弗吉尼亚", "#0b5394"),
  h("bxsci", "布朗克斯科学高中", "布朗克斯科学", "Bronx High School of Science", "🧪", "1938 年创办 · 纽约", "#2e7d32"),
  h("lowell", "洛厄尔高中", "洛厄尔", "Lowell High School", "🌁", "1856 年创办 · 旧金山", "#7a1f1f"),
  h("lakeside", "湖滨学校", "湖滨", "Lakeside School", "🌲", "1919 年创办 · 西雅图", "#0a6e8a"),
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
  p("mather", "马瑟小学", "马瑟小学", "Mather School", "🍎", "1639 年创办 · 波士顿 · 美国最早的公立小学", "#8d6e63"),
  p("parker", "弗朗西斯·帕克学校", "帕克学校", "Francis W. Parker School", "🧩", "1901 年创办 · 芝加哥", "#ef6c00"),
  p("lrsh", "小红校舍", "小红校舍", "Little Red School House", "🏠", "1921 年创办 · 纽约 · 进步教育", "#c62828"),
  p("ethical", "道德文化学校", "道德文化", "Ethical Culture School", "🕊", "1878 年创办 · 纽约", "#00796b"),
  p("hunter", "亨特学院附属小学", "亨特附小", "Hunter College Elementary School", "🎓", "1941 年创办 · 纽约", "#5d4037"),
  p("gfs", "日耳曼敦公谊学校", "日耳曼敦公谊", "Germantown Friends School", "🌳", "1845 年创办 · 费城 · 贵格会", "#4527a0"),
  p("tomoe", "巴学园", "巴学园", "Tomoe Gakuen", "🚃", "1937 年创办 · 东京 · 《窗边的小豆豆》里的学校", "#e65100"),
  p("dragon", "龙小学（牛津）", "牛津龙校", "The Dragon School, Oxford", "🐉", "1877 年创办 · 牛津", "#1565c0"),
  p("waldorf", "斯图加特华德福学校", "华德福", "Free Waldorf School, Stuttgart", "🎨", "1919 年创办 · 世界第一所华德福学校", "#6a4c93"),
  p("dewey", "芝加哥大学实验学校", "杜威实验学校", "University of Chicago Laboratory Schools", "🔍", "1896 年创办 · 杜威 · 做中学", "#9c2b2b"),
  p("gakushuin", "学习院初等科", "学习院", "Gakushuin Elementary School", "🌸", "1877 年创办 · 东京", "#b0003a"),
  p("summerhill", "夏山学校", "夏山", "Summerhill School", "🌿", "1921 年创办 · 尼尔 · 自由与自治", "#33691e"),
  p("alsacienne", "阿尔萨斯学校", "阿尔萨斯", "École alsacienne", "🥐", "1874 年创办 · 巴黎", "#283593"),
  p("dalton", "道尔顿学校", "道尔顿", "The Dalton School", "🗓", "1919 年创办 · 纽约 · 道尔顿制", "#00695c"),
];
