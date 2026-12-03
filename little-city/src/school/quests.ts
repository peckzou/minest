// 求学之旅 · the story line of the School City (minest; not upstream), to the Philosophers' Island standard: each
// chapter starts from a question, is played (not read) at one school, and ends with the same idea in a new situation
// (a transfer question). Seven chapters, from the kindergarten to a university. Pure: no DOM.
//
// A chapter's steps: go to the school (the figure walks there: "take me there"), win its skill there (a glowing ❓ over
// the building; walk near and press E, or tap it), then answer the transfer question. What is done is read again from
// the progress record (the skill is learned) and the journey log (a 'transfer.attempt' with ok for that chapter),
// so nothing about the story is stored on its own.

import type { Label } from './framework';
import type { Journey } from './journey';

export interface TransferOption extends Label {
  icon: string;
}

export interface Chapter {
  id: string;
  school: string;
  skill: string;
  title: Label;
  /** The question the chapter starts from (问题先于概念). */
  question: Label;
  /** The same idea in a new situation. */
  transfer: { ask: Label; options: readonly TransferOption[]; answer: number; why: Label };
}

const o = (icon: string, zh: string, en: string): TransferOption => ({ icon, zh, en });

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'ch1-count',
    school: 'kinder',
    skill: 'kin-chicks',
    title: { zh: '第一章 · 一个也不漏', en: 'Chapter 1 · Miss none' },
    question: { zh: '东西很多又挤在一起，怎么数才不会漏？', en: 'Many things, all mixed up: how do you count without missing one?' },
    transfer: {
      ask: { zh: '停车场里停满了车，要数出红色的车有几辆。最好怎么做？', en: 'A full car park: you want the number of red cars. What works best?' },
      options: [o('👉', '一辆一辆指着数，数过的记住', 'Point at each one and remember which are counted'), o('👀', '看一眼，猜个大概', 'Glance and guess'), o('🔢', '把所有车都数一遍', 'Count every car')],
      answer: 0,
      why: { zh: '和找小鸡一样：只挑要找的，一个一个点过去，就不会漏也不会重。', en: 'Like finding the chicks: pick only what you look for and touch each once, so none is missed or counted twice.' },
    },
  },
  {
    id: 'ch2-fraction',
    school: 'thufx',
    skill: 'thufx-fraction',
    title: { zh: '第二章 · 公平地分', en: 'Chapter 2 · Fair shares' },
    question: { zh: '一块披萨几个人分，怎么分才公平？“几分之几”是什么意思？', en: 'One pizza, several people: what is a fair share? What does "three eighths" mean?' },
    transfer: {
      ask: { zh: '一个蛋糕平均切成 4 块，你吃了 1 块。你吃了整个蛋糕的多少？', en: 'A cake is cut into 4 equal pieces and you eat 1. How much of the cake did you eat?' },
      options: [o('🍰', '四分之一', 'One quarter'), o('🎂', '三分之一', 'One third'), o('🧁', '四分之三', 'Three quarters')],
      answer: 0,
      why: { zh: '平均分成 4 份，拿 1 份，就是 1/4，和披萨分 8 份拿 3 份是 3/8 一样。', en: '4 equal parts, take 1: that is 1/4, as 3 of 8 pizza slices is 3/8.' },
    },
  },
  {
    id: 'ch3-clock',
    school: 'hunter',
    skill: 'hunter-clock',
    title: { zh: '第三章 · 看懂时间', en: 'Chapter 3 · Reading time' },
    question: { zh: '钟面上只有 12 个数，怎么读出“35 分”？', en: 'A clock face has only 12 numbers: how can it show "35 minutes"?' },
    transfer: {
      ask: { zh: '分针指着数字 9，是几分？', en: 'The minute hand points at the 9. How many minutes is it?' },
      options: [o('9️⃣', '9 分', '9 minutes'), o('🕘', '45 分', '45 minutes'), o('🕤', '30 分', '30 minutes')],
      answer: 1,
      why: { zh: '分针每走一个数字是 5 分钟，9 × 5 = 45。', en: 'Each number is 5 minutes for the minute hand: 9 × 5 = 45.' },
    },
  },
  {
    id: 'ch4-balance',
    school: 'rdfz',
    skill: 'rdfz-balance',
    title: { zh: '第四章 · 两边一样重', en: 'Chapter 4 · Both sides equal' },
    question: { zh: '天平两边怎样才能一样重？不知道的那块有多重？', en: 'When do both pans weigh the same? How heavy is the unknown block?' },
    transfer: {
      ask: { zh: '一个盒子再加 2 个苹果，和 5 个苹果一样重。盒子相当于几个苹果？', en: 'A box plus 2 apples weighs as much as 5 apples. The box is worth how many apples?' },
      options: [o('3️⃣', '3 个', '3'), o('7️⃣', '7 个', '7'), o('2️⃣', '2 个', '2')],
      answer: 0,
      why: { zh: '两边同时拿走 2 个苹果，天平还是平的：盒子 = 3 个苹果。', en: 'Take 2 apples off both sides and it still balances: the box = 3 apples.' },
    },
  },
  {
    id: 'ch5-circuit',
    school: 'tjhsst',
    skill: 'tj-circuit',
    title: { zh: '第五章 · 电流有多大', en: 'Chapter 5 · How much current' },
    question: { zh: '同一个灯泡，换一节电池，电流为什么变了？', en: 'Same bulb, another battery: why does the current change?' },
    transfer: {
      ask: { zh: '3 伏的电池接一个 3 欧的灯泡，电流是多少？', en: 'A 3-volt battery with a 3-ohm bulb: what is the current?' },
      options: [o('9️⃣', '9 安', '9 amps'), o('1️⃣', '1 安', '1 amp'), o('3️⃣', '3 安', '3 amps')],
      answer: 1,
      why: { zh: '电流 = 电压 ÷ 电阻：3 ÷ 3 = 1 安，和 6 ÷ 3 = 2 安是同一个规律。', en: 'Current = voltage ÷ resistance: 3 ÷ 3 = 1 amp, the same rule as 6 ÷ 3 = 2.' },
    },
  },
  {
    id: 'ch6-binary',
    school: 'mit',
    skill: 'mit-binary',
    title: { zh: '第六章 · 只用 0 和 1', en: 'Chapter 6 · Only 0 and 1' },
    question: { zh: '电脑里只有开和关，它怎么记住 37 这样的数？', en: 'A computer has only on and off: how does it keep a number like 37?' },
    transfer: {
      ask: { zh: '三盏灯：亮、灭、亮（101），每盏分别代表 4、2、1。这是几？', en: 'Three lights: on, off, on (101), worth 4, 2 and 1. What number is it?' },
      options: [o('5️⃣', '5', '5'), o('🔟', '101', '101'), o('3️⃣', '3', '3')],
      answer: 0,
      why: { zh: '亮的灯加起来：4 + 1 = 5，和数到 37 时一样，每一位的值是前一位的两倍。', en: 'Add the lit ones: 4 + 1 = 5; as with 37, each place is worth twice the next.' },
    },
  },
  {
    id: 'ch7-sort',
    school: 'cambridge',
    skill: 'cam-bubble',
    title: { zh: '第七章 · 一步一步排整齐', en: 'Chapter 7 · Step by step into order' },
    question: { zh: '一堆乱的数，只能两个两个比，怎么排整齐？', en: 'A jumble of numbers, compared two at a time: how do you put them in order?' },
    transfer: {
      ask: { zh: '排 3、1、2：从左往右两两比较，大的往后换。走完一轮是什么样？', en: 'Sort 3, 1, 2: compare neighbours left to right, swap if the left is bigger. After one pass?' },
      options: [o('🔀', '3、2、1', '3, 2, 1'), o('✅', '1、2、3', '1, 2, 3'), o('↔️', '1、3、2', '1, 3, 2')],
      answer: 1,
      why: { zh: '3 和 1 换 → 1、3、2；3 和 2 换 → 1、2、3。最大的“冒泡”到了最后。', en: 'Swap 3 and 1 → 1, 3, 2; swap 3 and 2 → 1, 2, 3. The biggest bubbled to the end.' },
    },
  },
];

export type QuestStep = 'learn' | 'transfer' | 'done';

export interface QuestState {
  /** The chapter being played (the first one not finished), or null when all are. */
  chapter: Chapter | null;
  index: number;
  step: QuestStep;
  /** How many chapters are finished. */
  done: number;
  /** Per chapter, in order. */
  steps: QuestStep[];
}

/** Was the chapter's transfer question answered right (in the log)? */
export function transferDone(j: Journey, ch: Chapter): boolean {
  return j.events.some((e) => e.type === 'transfer.attempt' && e.data?.chapter === ch.id && e.data?.ok === true);
}

/** Where the story is: `learned` says whether a skill (by id) is learned. */
export function questState(learned: (skillId: string) => boolean, j: Journey): QuestState {
  const steps: QuestStep[] = CHAPTERS.map((ch) => (!learned(ch.skill) ? 'learn' : transferDone(j, ch) ? 'done' : 'transfer'));
  const index = steps.findIndex((s) => s !== 'done');
  return {
    chapter: index < 0 ? null : CHAPTERS[index]!,
    index: index < 0 ? CHAPTERS.length : index,
    step: index < 0 ? 'done' : steps[index]!,
    done: steps.filter((s) => s === 'done').length,
    steps,
  };
}

/** The chapter whose school this is, if any. */
export const chapterAt = (schoolId: string): Chapter | undefined => CHAPTERS.find((c) => c.school === schoolId);
