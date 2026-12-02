// The first schools of the School City and the skills taught in them (minest; not part of upstream Little City).
// 40 universities (the first seven here, the rest in ./schools-uni.ts), 15 high schools and 15 primary schools
// (./schools-k12.ts), and three extras (kindergarten, music school, sea school) here. The skills are interactive
// activities (./skills, by school id); a school without skills yet has an empty list.
// `kind` is the Little City building role that stands for the school in the town (src/vocab/school.vocab.ts and the
// rules R-S01 … R-S04, or an upstream role: chapel, lighthouse); `build` says how to build it.

import { HIGH_SCHOOLS, PRIMARY_SCHOOLS } from './schools-k12';
import { SKILLS_BY_SCHOOL } from './skills';
import type { School, SchoolBase } from './schools-kit';
import { MORE_UNIVERSITIES } from './schools-uni';

export type { ActivitySpec, School, SchoolBase, Skill } from './schools-kit';

const FIRST_UNIVERSITIES: readonly SchoolBase[] = [
  {
    id: "mit", name: "麻省理工学院", short: "MIT", en: "Massachusetts Institute of Technology", icon: "⚙️", uni: true,
    motto: "Mens et Manus · 手脑并用", color: "#9b1b30",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。再在旁边竖一座 5 层的塔当钟塔。",
  },
  {
    id: "harvard", name: "哈佛大学", short: "哈佛", en: "Harvard University", icon: "📕", uni: true,
    motto: "Veritas · 真理", color: "#a51c30",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。把楼围成一圈四翼，中间留一块空地，空地就是哈佛园。",
  },
  {
    id: "oxford", name: "牛津大学", short: "牛津", en: "University of Oxford", icon: "🏛️", uni: true,
    motto: "Dominus Illuminatio Mea · 主照亮我", color: "#002147",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。楼旁再竖两座互不相挨的塔，像牛津的尖塔群。",
  },
  {
    id: "cambridge", name: "剑桥大学", short: "剑桥", en: "University of Cambridge", icon: "🚣", uni: true,
    motto: "Hinc lucem et pocula sacra · 此地乃启蒙之所和智慧之源", color: "#a3c1ad",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。把它摆在河边，再给它旁边放一座教堂。",
  },
  {
    id: "stanford", name: "斯坦福大学", short: "斯坦福", en: "Stanford University", icon: "🌴", uni: true,
    motto: "Die Luft der Freiheit weht · 让自由之风劲吹", color: "#8c1515",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。前面铺一片广场，旁边竖一座 5 层以上的塔，像胡佛塔。",
  },
  {
    id: "tsinghua", name: "清华大学", short: "清华", en: "Tsinghua University", icon: "🏯", uni: true,
    motto: "自强不息，厚德载物", color: "#660874",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。在通往它的路上搭一座拱门（两根柱子加顶上一块），就是二校门。",
  },
  {
    id: "pku", name: "北京大学", short: "北大", en: "Peking University", icon: "🗼", uni: true,
    motto: "思想自由，兼容并包", color: "#94070a",
    kind: "university",
    build: "搭一栋至少 9 格（如 3×3）、3 层以上的房子，它会长成大学楼，屋脊上有小钟亭。旁边挖一片湖，湖边竖一座高塔，就是博雅塔。",
  },
];

const EXTRAS: readonly SchoolBase[] = [
  {
    id: "kinder", name: "幼儿园", short: "幼儿园", en: "Kindergarten", icon: "🧸", uni: false,
    motto: "在玩中学", color: "#e57fa6",
    kind: "kindergarten",
    build: "搭一栋只有一层、占 1～2 格的小房子，紧挨着路，旁边留 4 格以上空草地并用栅栏围起来，3 格以内再种 2 棵以上的树：它会成为幼儿园。",
  },
  {
    id: "music", name: "音乐学院", short: "音乐", en: "Music School", icon: "🎼", uni: false,
    motto: "让心灵歌唱", color: "#6b4fb3",
    kind: "chapel",
    build: "一栋 2 格以上的房子，旁边从房子里往上叠一座 3 块以上的塔：就成了教堂，也就是音乐学院。",
  },
  {
    id: "sea", name: "灯塔航海学堂", short: "航海", en: "Lighthouse Sea School", icon: "⚓", uni: false,
    motto: "看清方向，平安回港", color: "#c0392b",
    kind: "lighthouse",
    build: "在海边（2 格以内）用“自动”方块竖着叠 4 块以上，四周不挨别的楼：长出灯塔，里面是航海学堂。",
  },
];

export const SCHOOLS: readonly School[] = [...FIRST_UNIVERSITIES, ...MORE_UNIVERSITIES, ...HIGH_SCHOOLS, ...PRIMARY_SCHOOLS, ...EXTRAS].map(
  (s): School => ({ ...s, skills: SKILLS_BY_SCHOOL[s.id] ?? [] }),
);

export const SCHOOL_BY_ID: ReadonlyMap<string, School> = new Map(SCHOOLS.map((s) => [s.id, s]));
