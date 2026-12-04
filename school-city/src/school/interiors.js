export const INTERIORS = [
    'mather'
];
export const hasInterior = (id)=>INTERIORS.includes(id);
export const INTERIOR_TYPE = 'minest-interior';
export function interiorUrl(id, lang, base) {
    if (!hasInterior(id)) return null;
    let u;
    try {
        u = new URL('../school-interiors/index.html', base);
    } catch  {
        return null;
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    u.searchParams.set('school', id);
    u.searchParams.set('lang', lang);
    return u.href;
}
const OPS = [
    'hello',
    'ready',
    'poi',
    'skill',
    'leave'
];
export function interiorMessage(e, frame, origin, school) {
    if (!frame || e.source !== frame || e.origin !== origin || origin === 'null') return null;
    const d = e.data;
    if (!d || typeof d !== 'object' || d.type !== INTERIOR_TYPE) return null;
    if (typeof d.op !== 'string' || !OPS.includes(d.op) || d.school !== school) return null;
    const m = {
        op: d.op,
        school
    };
    for (const k of [
        'skill',
        'space',
        'error',
        'poi'
    ])if (typeof d[k] === 'string') m[k] = d[k];
    return m;
}
export function frontOf(slot) {
    const x = slot.x + slot.w / 2;
    if (slot.yard === 'S' || slot.door === 'N') return {
        x,
        z: slot.z - 1
    };
    return {
        x,
        z: slot.z + slot.d + (slot.yard === 'N' || slot.door === 'S' ? 0 : 1)
    };
}
export const INTERIOR_WORDS = {
    enter: {
        zh: '走进学校',
        en: 'Go inside'
    },
    close: {
        zh: '回到学校之城',
        en: 'Back to School City'
    },
    frame: {
        zh: '学校里面',
        en: 'Inside the school'
    }
};
