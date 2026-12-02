// The 33 universities that join the first seven in the School City (minest; not part of upstream Little City).
// Chosen from the top of the world rankings (QS, THE, ARWU) with a spread over regions and the strong Chinese
// universities; the basis is in DOCS/school-city-littlecity-20261202.txt. The facts used in
// the lessons are well-known and checked against what each university is known for.

import { school, type SchoolBase } from './schools-kit';

const u = (...a: [string, string, string, string, string, string, string]): SchoolBase =>
  school('university', ...a);

export const MORE_UNIVERSITIES: readonly SchoolBase[] = [
  u("imperial", "帝国理工学院", "帝国理工", "Imperial College London", "🔬", "Scientia imperii decus et tutamen · 知识是帝国的荣耀与屏障", "#003e74"),
  u("eth", "苏黎世联邦理工学院", "苏黎世联邦理工", "ETH Zurich", "🏔", "1855 年创办 · 爱因斯坦 1900 年毕业于此", "#1f407a"),
  u("nus", "新加坡国立大学", "新国立", "National University of Singapore", "🦁", "1905 年创办 · 狮城的第一学府", "#ef7c00"),
  u("ucl", "伦敦大学学院", "UCL", "University College London", "🧪", "Cuncti adsint meritaeque expectent praemia palmae · 有功者来领奖", "#500778"),
  u("caltech", "加州理工学院", "加州理工", "California Institute of Technology", "🚀", "The truth shall make you free · 真理使你自由", "#ff6c0c"),
  u("princeton", "普林斯顿大学", "普林斯顿", "Princeton University", "🐅", "Dei sub numine viget · 在上帝的庇佑下繁荣", "#e77500"),
  u("yale", "耶鲁大学", "耶鲁", "Yale University", "🐶", "Lux et veritas · 光明与真理", "#00356b"),
  u("chicago", "芝加哥大学", "芝大", "University of Chicago", "📚", "Crescat scientia; vita excolatur · 让知识增长，让生活更丰富", "#800000"),
  u("columbia", "哥伦比亚大学", "哥大", "Columbia University", "👑", "In lumine Tuo videbimus lumen · 在你的光中我们得见光明", "#b9d9eb"),
  u("berkeley", "加州大学伯克利分校", "伯克利", "University of California, Berkeley", "🐻", "Fiat lux · 要有光", "#003262"),
  u("jhu", "约翰斯·霍普金斯大学", "霍普金斯", "Johns Hopkins University", "🩺", "Veritas vos liberabit · 真理使你们自由", "#002d72"),
  u("cornell", "康奈尔大学", "康奈尔", "Cornell University", "🌾", "任何人都能在这里学任何学科", "#b31b1b"),
  u("edinburgh", "爱丁堡大学", "爱丁堡", "University of Edinburgh", "🏰", "1583 年创办 · 苏格兰首府", "#041e42"),
  u("toronto", "多伦多大学", "多大", "University of Toronto", "🍁", "Velut arbor ævo · 如树常青，历久弥盛", "#1e3765"),
  u("tokyo", "东京大学", "东大", "The University of Tokyo", "🗾", "1877 年创办 · 日本最早的国立大学", "#0f3a8a"),
  u("duke", "杜克大学", "杜克", "Duke University", "⛪", "Eruditio et Religio · 知识与信仰", "#003087"),
  u("northwestern", "西北大学", "西北大学", "Northwestern University", "📰", "Quaecumque sunt vera · 凡是真实的事", "#4e2a84"),
  u("cmu", "卡内基梅隆大学", "卡梅", "Carnegie Mellon University", "🤖", "My heart is in the work · 我心系于工作", "#c41230"),
  u("brown", "布朗大学", "布朗", "Brown University", "🧭", "In Deo speramus · 我们信赖上帝", "#4e3629"),
  u("dartmouth", "达特茅斯学院", "达特茅斯", "Dartmouth College", "🌲", "Vox clamantis in deserto · 旷野中呼喊的声音", "#00693e"),
  u("ntu", "南洋理工大学", "南洋理工", "Nanyang Technological University", "🌳", "1981 年创办 · 1991 年成为大学", "#d71440"),
  u("melbourne", "墨尔本大学", "墨尔本", "The University of Melbourne", "🦘", "Postera crescam laude · 我将在后世的赞誉中成长", "#094183"),
  u("mcgill", "麦吉尔大学", "麦吉尔", "McGill University", "🏒", "Grandescunt aucta labore · 劳动使一切茁壮成长", "#ed1b2f"),
  u("kyoto", "京都大学", "京大", "Kyoto University", "🍵", "自由の学風 · 自由的学风", "#003b6f"),
  u("snu", "首尔大学", "首尔大", "Seoul National University", "🏯", "Veritas lux mea · 真理是我的光", "#0f0f70"),
  u("epfl", "洛桑联邦理工学院", "洛桑联邦理工", "EPFL", "🏞", "洛桑 · 日内瓦湖畔", "#ff0000"),
  u("tum", "慕尼黑工业大学", "慕尼黑工大", "Technical University of Munich", "🔧", "1868 年创办 · 德国工程师的摇篮", "#0065bd"),
  u("umich", "密歇根大学", "密歇根", "University of Michigan", "〽", "Artes, Scientia, Veritas · 艺术、科学、真理", "#00274c"),
  u("upenn", "宾夕法尼亚大学", "宾大", "University of Pennsylvania", "🔔", "Leges sine moribus vanae · 没有道德，法律徒劳", "#011f5b"),
  u("psl", "巴黎文理研究大学", "巴黎文理", "Université PSL (Paris Sciences et Lettres)", "🗼", "2010 年成立 · 巴黎高师等名校联合", "#1c2b5e"),
  u("rice", "莱斯大学", "莱斯", "Rice University", "🦉", "Letters, Science, Art · 文学、科学、艺术", "#00205b"),
  u("vanderbilt", "范德堡大学", "范德堡", "Vanderbilt University", "🎸", "Crescere aude · 敢于成长", "#866d4b"),
  u("sydney", "悉尼大学", "悉尼大学", "The University of Sydney", "🦜", "Sidere mens eadem mutato · 星换而心不变", "#e64626"),
];
