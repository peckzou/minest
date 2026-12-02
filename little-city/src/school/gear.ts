// Gear for the School City learner (minest; not part of upstream Little City). Pure: no DOM, no storage.
//
// Learning a skill gives one piece of gear. The same skill always gives the same piece (nothing is random):
//   slot    from the skill's domain (math head, language body, science back, social studies feet, technology hands,
//           arts aura, life and career companion);
//   rarity  from the grade band (K-2 common ... college legendary);
//   stat    from the skill's P21 skill (the stat the piece adds to);
//   name    the skill's name plus the slot's noun, in Chinese and English; the icon is the skill's icon.
// On top of that: player XP and level, a mastery score 0 to 100 for each strand (a SmartScore-style score: it climbs
// with the skills learned and falls with the wrong tries), and a set bonus for every strand that is complete.

import { type Domain, type GradeBand, type Label, type P21, type Strand, STRANDS, frameworkOf, strandEntries } from './framework';
import { tr } from './i18n-en';
import { SKILLS_BY_SCHOOL } from './skills';
import type { Skill } from './activity';

export type Slot = 'head' | 'body' | 'hands' | 'feet' | 'back' | 'aura' | 'companion';
export const SLOTS: readonly Slot[] = ['head', 'body', 'hands', 'feet', 'back', 'aura', 'companion'];

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export const RARITIES: readonly Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const SLOT_INFO: Readonly<Record<Slot, Label>> = {
  head: { zh: '头冠', en: 'Crown' },
  body: { zh: '外衣', en: 'Cloak' },
  hands: { zh: '手套', en: 'Gloves' },
  feet: { zh: '靴子', en: 'Boots' },
  back: { zh: '背包', en: 'Pack' },
  aura: { zh: '光环', en: 'Aura' },
  companion: { zh: '伙伴', en: 'Companion' },
};

export const RARITY_INFO: Readonly<Record<Rarity, Label & { color: string; xp: number; power: number }>> = {
  common: { zh: '普通', en: 'Common', color: '#8d8d8d', xp: 10, power: 1 },
  uncommon: { zh: '优秀', en: 'Uncommon', color: '#4f9d4f', xp: 20, power: 2 },
  rare: { zh: '精良', en: 'Rare', color: '#3b78c4', xp: 35, power: 3 },
  epic: { zh: '史诗', en: 'Epic', color: '#8a4fc4', xp: 55, power: 5 },
  legendary: { zh: '传说', en: 'Legendary', color: '#d98f1c', xp: 80, power: 8 },
};

/** The stat each P21 skill adds to. */
export type Stat = P21;
export const STAT_NAMES: Readonly<Record<Stat, Label>> = {
  critical: { zh: '专注', en: 'Focus' },
  communication: { zh: '表达', en: 'Voice' },
  collaboration: { zh: '默契', en: 'Teamwork' },
  creativity: { zh: '灵感', en: 'Spark' },
  information: { zh: '洞察', en: 'Insight' },
  media: { zh: '明辨', en: 'Discernment' },
  technology: { zh: '电路', en: 'Circuit' },
  life: { zh: '毅力', en: 'Grit' },
};

const SLOT_OF_DOMAIN: Readonly<Record<Domain, Slot>> = {
  math: 'head', ela: 'body', science: 'back', social: 'feet', tech: 'hands', arts: 'aura', life: 'companion',
};

const RARITY_OF_BAND: Readonly<Record<GradeBand, Rarity>> = {
  'K-2': 'common', '3-5': 'uncommon', '6-8': 'rare', '9-12': 'epic', college: 'legendary',
};

export interface Gear {
  skillId: string;
  slot: Slot;
  rarity: Rarity;
  stat: Stat;
  /** How much the piece adds to its stat (from its rarity). */
  power: number;
  icon: string;
  name: Label;
  strand: Strand;
}

/** The piece of gear a skill gives. Total: a skill the framework does not know gives a common companion of grit. */
export function deriveGear(skill: Pick<Skill, 'id' | 'name' | 'icon'>): Gear {
  const e = frameworkOf(skill.id);
  const slot = e ? SLOT_OF_DOMAIN[e.domain] : 'companion';
  const rarity = e ? RARITY_OF_BAND[e.gradeBand] : 'common';
  const stat: Stat = e ? e.p21 : 'life';
  return {
    skillId: skill.id,
    slot,
    rarity,
    stat,
    power: RARITY_INFO[rarity].power,
    icon: skill.icon,
    name: { zh: `${skill.name}${SLOT_INFO[slot].zh}`, en: `${tr(skill.name, 'en')} ${SLOT_INFO[slot].en}` },
    strand: e ? e.strand : 'habits',
  };
}

/** Every skill of every school, in school order. */
export const ALL_SKILLS: readonly Skill[] = Object.values(SKILLS_BY_SCHOOL).flat();

/** What the gear functions read of the player's record (the shape of src/ui/school/progress.ts). */
export type ProgressLike = Readonly<Record<string, { readonly done: boolean; readonly tries: number } | undefined>>;

/** The gear of every skill learned, in skill order. */
export function ownedGear(progress: ProgressLike, skills: readonly Skill[] = ALL_SKILLS): Gear[] {
  return skills.filter((k) => progress[k.id]?.done === true).map(deriveGear);
}

const rank = (g: Gear): number => RARITIES.indexOf(g.rarity);

/** The piece worn in each slot: the rarest owned piece, the earlier skill on a tie. A slot with nothing is absent. */
export function equipped(owned: readonly Gear[]): Partial<Record<Slot, Gear>> {
  const out: Partial<Record<Slot, Gear>> = {};
  for (const g of owned) {
    const cur = out[g.slot];
    if (!cur || rank(g) > rank(cur)) out[g.slot] = g;
  }
  return out;
}

// ---- XP and level ----

/** XP of one learned piece of gear. */
export const gearXp = (g: Gear): number => RARITY_INFO[g.rarity].xp;

/** XP needed to have reached `level` (level 1 is 0): 60, 180, 360, ... the step grows by 60 each level. */
export const xpForLevel = (level: number): number => 30 * (level - 1) * level;

export interface LevelInfo { xp: number; level: number; into: number; need: number }

export function levelOf(xp: number): LevelInfo {
  const x = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpForLevel(level + 1) <= x) level++;
  const base = xpForLevel(level);
  return { xp: x, level, into: x - base, need: xpForLevel(level + 1) - base };
}

export const totalXp = (owned: readonly Gear[]): number => owned.reduce((s, g) => s + gearXp(g), 0);

// ---- Mastery (0 to 100 for each strand) ----

export interface Mastery {
  strand: Strand;
  learned: number;
  total: number;
  tries: number;
  /** 0 to 100, whole number. */
  score: number;
  complete: boolean;
}

/**
 * Mastery of a strand. The base is the share of its skills learned; each wrong try takes 2 points off, but never
 * more than a quarter of the base, so a strand that is fully learned scores at least 75 and exactly 100 only with no
 * wrong tries. A strand with no skills scores 0.
 */
export function masteryOf(strand: Strand, progress: ProgressLike): Mastery {
  const entries = strandEntries(strand);
  let learned = 0, tries = 0;
  for (const e of entries) {
    const r = progress[e.skillId];
    if (r?.done === true) learned++;
    if (r && Number.isFinite(r.tries) && r.tries > 0) tries += Math.floor(r.tries);
  }
  const total = entries.length;
  const score = scoreOf(learned, total, tries);
  return { strand, learned, total, tries, score, complete: total > 0 && learned === total };
}

/** The mastery score (0 to 100) of `learned` of `total` skills with `tries` wrong tries: see masteryOf. */
export function scoreOf(learned: number, total: number, tries: number): number {
  const base = total ? (100 * learned) / total : 0;
  return Math.round(Math.max(0, base - Math.min(base / 4, tries * 2)));
}

export const allMastery = (progress: ProgressLike): Mastery[] => STRANDS.map((s) => masteryOf(s.id, progress));

/** The stats some skill can raise. A stat nobody can earn (Teamwork, until a skill trains it) is left off the radar. */
export function earnableStats(skills: readonly Skill[] = ALL_SKILLS): Stat[] {
  const seen = new Set<Stat>(skills.map((k) => deriveGear(k).stat));
  return (Object.keys(STAT_NAMES) as Stat[]).filter((s) => seen.has(s));
}

// ---- Set bonuses ----

export interface SetBonus {
  strand: Strand;
  stat: Stat;
  /** Extra points on the stat. */
  amount: number;
  name: Label;
}

/** The set bonus of a strand: its P21 stat (the most common among its skills) plus 2 for a small strand, 3 otherwise. */
export function setBonusOf(strand: Strand): SetBonus | null {
  const entries = strandEntries(strand);
  if (!entries.length) return null;
  const count = new Map<Stat, number>();
  for (const e of entries) count.set(e.p21, (count.get(e.p21) ?? 0) + 1);
  let stat: Stat = entries[0]!.p21;
  for (const [s, n] of count) if (n > (count.get(stat) ?? 0)) stat = s;
  const info = STRANDS.find((s) => s.id === strand)!;
  return {
    strand, stat, amount: entries.length <= 4 ? 2 : 3,
    name: { zh: `${info.zh}套装`, en: `${info.en} set` },
  };
}

/** The set bonuses earned: one for every complete strand. */
export function setBonuses(progress: ProgressLike): SetBonus[] {
  const out: SetBonus[] = [];
  for (const s of STRANDS) {
    if (!masteryOf(s.id, progress).complete) continue;
    const b = setBonusOf(s.id);
    if (b) out.push(b);
  }
  return out;
}

// ---- Stats of the learner ----

/** The stat totals: the power of every owned piece plus the set bonuses. */
export function statTotals(owned: readonly Gear[], bonuses: readonly SetBonus[] = []): Record<Stat, number> {
  const out = Object.fromEntries(Object.keys(STAT_NAMES).map((k) => [k, 0])) as Record<Stat, number>;
  for (const g of owned) out[g.stat] += g.power;
  for (const b of bonuses) out[b.stat] += b.amount;
  return out;
}

export interface Learner {
  owned: Gear[];
  equipped: Partial<Record<Slot, Gear>>;
  level: LevelInfo;
  stats: Record<Stat, number>;
  bonuses: SetBonus[];
  mastery: Mastery[];
}

/** Everything the hero panel and the learner character need, from the progress alone. */
/** `bonusXp` is XP from outside the gear (the Places found, ./places.ts). */
export function learnerOf(progress: ProgressLike, skills: readonly Skill[] = ALL_SKILLS, bonusXp = 0): Learner {
  const owned = ownedGear(progress, skills);
  const bonuses = setBonuses(progress);
  return {
    owned,
    equipped: equipped(owned),
    level: levelOf(totalXp(owned) + Math.max(0, bonusXp)),
    stats: statTotals(owned, bonuses),
    bonuses,
    mastery: allMastery(progress),
  };
}
