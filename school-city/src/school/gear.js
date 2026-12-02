import { STRANDS, frameworkOf, strandEntries } from './framework.js';
import { tr } from './i18n-en.js';
import { SKILLS_BY_SCHOOL } from './skills/index.js';
export const SLOTS = [
    'head',
    'body',
    'hands',
    'feet',
    'back',
    'aura',
    'companion'
];
export const RARITIES = [
    'common',
    'uncommon',
    'rare',
    'epic',
    'legendary'
];
export const SLOT_INFO = {
    head: {
        zh: '头冠',
        en: 'Crown'
    },
    body: {
        zh: '外衣',
        en: 'Cloak'
    },
    hands: {
        zh: '手套',
        en: 'Gloves'
    },
    feet: {
        zh: '靴子',
        en: 'Boots'
    },
    back: {
        zh: '背包',
        en: 'Pack'
    },
    aura: {
        zh: '光环',
        en: 'Aura'
    },
    companion: {
        zh: '伙伴',
        en: 'Companion'
    }
};
export const RARITY_INFO = {
    common: {
        zh: '普通',
        en: 'Common',
        color: '#8d8d8d',
        xp: 10,
        power: 1
    },
    uncommon: {
        zh: '优秀',
        en: 'Uncommon',
        color: '#4f9d4f',
        xp: 20,
        power: 2
    },
    rare: {
        zh: '精良',
        en: 'Rare',
        color: '#3b78c4',
        xp: 35,
        power: 3
    },
    epic: {
        zh: '史诗',
        en: 'Epic',
        color: '#8a4fc4',
        xp: 55,
        power: 5
    },
    legendary: {
        zh: '传说',
        en: 'Legendary',
        color: '#d98f1c',
        xp: 80,
        power: 8
    }
};
export const STAT_NAMES = {
    critical: {
        zh: '专注',
        en: 'Focus'
    },
    communication: {
        zh: '表达',
        en: 'Voice'
    },
    collaboration: {
        zh: '默契',
        en: 'Teamwork'
    },
    creativity: {
        zh: '灵感',
        en: 'Spark'
    },
    information: {
        zh: '洞察',
        en: 'Insight'
    },
    media: {
        zh: '明辨',
        en: 'Discernment'
    },
    technology: {
        zh: '电路',
        en: 'Circuit'
    },
    life: {
        zh: '毅力',
        en: 'Grit'
    }
};
const SLOT_OF_DOMAIN = {
    math: 'head',
    ela: 'body',
    science: 'back',
    social: 'feet',
    tech: 'hands',
    arts: 'aura',
    life: 'companion'
};
const RARITY_OF_BAND = {
    'K-2': 'common',
    '3-5': 'uncommon',
    '6-8': 'rare',
    '9-12': 'epic',
    college: 'legendary'
};
export function deriveGear(skill) {
    const e = frameworkOf(skill.id);
    const slot = e ? SLOT_OF_DOMAIN[e.domain] : 'companion';
    const rarity = e ? RARITY_OF_BAND[e.gradeBand] : 'common';
    const stat = e ? e.p21 : 'life';
    return {
        skillId: skill.id,
        slot,
        rarity,
        stat,
        power: RARITY_INFO[rarity].power,
        icon: skill.icon,
        name: {
            zh: `${skill.name}${SLOT_INFO[slot].zh}`,
            en: `${tr(skill.name, 'en')} ${SLOT_INFO[slot].en}`
        },
        strand: e ? e.strand : 'habits'
    };
}
export const ALL_SKILLS = Object.values(SKILLS_BY_SCHOOL).flat();
export function ownedGear(progress, skills = ALL_SKILLS) {
    return skills.filter((k)=>progress[k.id]?.done === true).map(deriveGear);
}
const rank = (g)=>RARITIES.indexOf(g.rarity);
export function equipped(owned) {
    const out = {};
    for (const g of owned){
        const cur = out[g.slot];
        if (!cur || rank(g) > rank(cur)) out[g.slot] = g;
    }
    return out;
}
export const gearXp = (g)=>RARITY_INFO[g.rarity].xp;
export const xpForLevel = (level)=>30 * (level - 1) * level;
export function levelOf(xp) {
    const x = Math.max(0, Math.floor(xp));
    let level = 1;
    while(xpForLevel(level + 1) <= x)level++;
    const base = xpForLevel(level);
    return {
        xp: x,
        level,
        into: x - base,
        need: xpForLevel(level + 1) - base
    };
}
export const totalXp = (owned)=>owned.reduce((s, g)=>s + gearXp(g), 0);
export function masteryOf(strand, progress) {
    const entries = strandEntries(strand);
    let learned = 0, tries = 0;
    for (const e of entries){
        const r = progress[e.skillId];
        if (r?.done === true) learned++;
        if (r && Number.isFinite(r.tries) && r.tries > 0) tries += Math.floor(r.tries);
    }
    const total = entries.length;
    const score = scoreOf(learned, total, tries);
    return {
        strand,
        learned,
        total,
        tries,
        score,
        complete: total > 0 && learned === total
    };
}
export function scoreOf(learned, total, tries) {
    const base = total ? 100 * learned / total : 0;
    return Math.round(Math.max(0, base - Math.min(base / 4, tries * 2)));
}
export const allMastery = (progress)=>STRANDS.map((s)=>masteryOf(s.id, progress));
export function earnableStats(skills = ALL_SKILLS) {
    const seen = new Set(skills.map((k)=>deriveGear(k).stat));
    return Object.keys(STAT_NAMES).filter((s)=>seen.has(s));
}
export function setBonusOf(strand) {
    const entries = strandEntries(strand);
    if (!entries.length) return null;
    const count = new Map();
    for (const e of entries)count.set(e.p21, (count.get(e.p21) ?? 0) + 1);
    let stat = entries[0].p21;
    for (const [s, n] of count)if (n > (count.get(stat) ?? 0)) stat = s;
    const info = STRANDS.find((s)=>s.id === strand);
    return {
        strand,
        stat,
        amount: entries.length <= 4 ? 2 : 3,
        name: {
            zh: `${info.zh}套装`,
            en: `${info.en} set`
        }
    };
}
export function setBonuses(progress) {
    const out = [];
    for (const s of STRANDS){
        if (!masteryOf(s.id, progress).complete) continue;
        const b = setBonusOf(s.id);
        if (b) out.push(b);
    }
    return out;
}
export function statTotals(owned, bonuses = []) {
    const out = Object.fromEntries(Object.keys(STAT_NAMES).map((k)=>[
            k,
            0
        ]));
    for (const g of owned)out[g.stat] += g.power;
    for (const b of bonuses)out[b.stat] += b.amount;
    return out;
}
export function learnerOf(progress, skills = ALL_SKILLS, bonusXp = 0) {
    const owned = ownedGear(progress, skills);
    const bonuses = setBonuses(progress);
    return {
        owned,
        equipped: equipped(owned),
        level: levelOf(totalXp(owned) + Math.max(0, bonusXp)),
        stats: statTotals(owned, bonuses),
        bonuses,
        mastery: allMastery(progress)
    };
}
