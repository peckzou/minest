export const DOT_IDS = [
    'almanac',
    'fly',
    'mischief',
    'grow',
    'forum'
];
const isDot = (v)=>typeof v === 'string' && DOT_IDS.includes(v);
export function startDots(saved, known = {}) {
    let ready = known.placed === true;
    const used = new Set();
    let unlocked = false;
    if (saved) {
        try {
            const v = JSON.parse(saved);
            if (v && typeof v === 'object') {
                if (v.ready === true) ready = true;
                if (Array.isArray(v.used)) {
                    for (const id of v.used)if (isDot(id)) used.add(id);
                }
                unlocked = v.unlocked === true;
            }
        } catch  {}
    }
    if (known.mischief) used.add('mischief');
    return {
        ready,
        used,
        unlocked
    };
}
export function saveDots(s) {
    return JSON.stringify({
        v: 1,
        ready: s.ready,
        used: DOT_IDS.filter((id)=>s.used.has(id)),
        unlocked: s.unlocked
    });
}
export function dotted(s, id) {
    if (id === 'forum') return !s.used.has(id);
    if (!s.ready) return false;
    return !s.used.has(id) || id === 'almanac' && s.unlocked;
}
export function stepDots(s, e) {
    switch(e.type){
        case 'ready':
            return {
                state: s.ready ? s : {
                    ...s,
                    ready: true
                },
                cleared: null
            };
        case 'used':
            {
                const again = e.id === 'almanac' && s.unlocked;
                if (s.used.has(e.id) && !again) return {
                    state: s,
                    cleared: null
                };
                const had = dotted(s, e.id);
                const state = {
                    ...s,
                    used: new Set([
                        ...s.used,
                        e.id
                    ]),
                    unlocked: e.id === 'almanac' ? false : s.unlocked
                };
                return {
                    state,
                    cleared: had ? {
                        what: e.id,
                        afterUnlock: again && s.used.has('almanac')
                    } : null
                };
            }
        case 'unlocked':
            return {
                state: s.unlocked ? s : {
                    ...s,
                    unlocked: true
                },
                cleared: null
            };
    }
}
export function menuDotted(s, almanacInMenu) {
    return dotted(s, 'grow') || almanacInMenu && dotted(s, 'almanac');
}
