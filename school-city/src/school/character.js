export const CHARACTER_KEY = 'lc:school:character:v1';
export const NAME_MAX = 12;
export const SKINS = [
    '#f6d2b4',
    '#efc29a',
    '#d9a47a',
    '#b97f55',
    '#8d5a3b',
    '#5f3b27'
];
export const HAIRS = [
    '#2b2320',
    '#4a3a34',
    '#7a4b2a',
    '#c98a3d',
    '#e8cf8a',
    '#9a9a9a',
    '#c0503c',
    '#5b6bbf'
];
export const TOPS = [
    '#fdfaf3',
    '#e56b58',
    '#f2b134',
    '#7cbf9b',
    '#6d8ccf',
    '#9a72c4',
    '#f4a3bf',
    '#3a2f2a'
];
export const BOTTOMS = [
    '#5d6f96',
    '#3a2f2a',
    '#7a5a3a',
    '#6f8f5a',
    '#b04a4a',
    '#c8b89a'
];
export const HAT_COLORS = [
    '#ffd96e',
    '#e56b58',
    '#6d8ccf',
    '#7cbf9b',
    '#fdfaf3'
];
export const HAIR_STYLES = [
    {
        id: 'short',
        zh: '短发',
        en: 'Short'
    },
    {
        id: 'bob',
        zh: '齐耳',
        en: 'Bob'
    },
    {
        id: 'bun',
        zh: '丸子头',
        en: 'Bun'
    },
    {
        id: 'long',
        zh: '长发',
        en: 'Long'
    },
    {
        id: 'bald',
        zh: '光头',
        en: 'Shaved'
    }
];
export const HATS = [
    {
        id: 'none',
        zh: '不戴',
        en: 'None',
        icon: '∅'
    },
    {
        id: 'cap',
        zh: '棒球帽',
        en: 'Cap',
        icon: '🧢'
    },
    {
        id: 'straw',
        zh: '草帽',
        en: 'Straw hat',
        icon: '👒'
    },
    {
        id: 'bobble',
        zh: '毛线帽',
        en: 'Bobble hat',
        icon: '🎿'
    },
    {
        id: 'helmet',
        zh: '安全帽',
        en: 'Helmet',
        icon: '⛑'
    }
];
export const DEFAULT_CHARACTER = {
    name: '',
    skin: '#f6d2b4',
    hair: '#4a3a34',
    hairStyle: 'short',
    top: '#fdfaf3',
    bottom: '#5d6f96',
    dress: false,
    hat: 'none',
    hatColor: '#ffd96e'
};
const pick = (v, list, fallback)=>typeof v === 'string' && list.includes(v) ? v : fallback;
export function cleanName(v) {
    if (typeof v !== 'string') return '';
    return [
        ...v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()
    ].slice(0, NAME_MAX).join('');
}
export function cleanCharacter(v) {
    const o = v && typeof v === 'object' ? v : {};
    const d = DEFAULT_CHARACTER;
    return {
        name: cleanName(o.name),
        skin: pick(o.skin, SKINS, d.skin),
        hair: pick(o.hair, HAIRS, d.hair),
        hairStyle: pick(o.hairStyle, HAIR_STYLES.map((h)=>h.id), d.hairStyle),
        top: pick(o.top, TOPS, d.top),
        bottom: pick(o.bottom, BOTTOMS, d.bottom),
        dress: o.dress === true,
        hat: pick(o.hat, HATS.map((h)=>h.id), d.hat),
        hatColor: pick(o.hatColor, HAT_COLORS, d.hatColor)
    };
}
export function readCharacter(store) {
    try {
        const raw = store?.getItem(CHARACTER_KEY);
        if (!raw) return null;
        return cleanCharacter(JSON.parse(raw));
    } catch  {
        return null;
    }
}
export function writeCharacter(store, c) {
    try {
        store?.setItem(CHARACTER_KEY, JSON.stringify(cleanCharacter(c)));
    } catch  {}
}
