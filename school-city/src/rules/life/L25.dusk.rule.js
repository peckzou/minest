import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { findHaunts } from './L22.day-plans.rule.js';
const NIGHT_FISHERS = 2;
export default defineRule({
    id: 'L25.dusk',
    part: 'life',
    tier: 1,
    priority: 750,
    about: 'Reads: the haunts of L22 (viewpoints, fishing spots). Emits: haunt-night sockets where the night owls go.',
    find (ctx) {
        const all = findHaunts(ctx);
        const view = all.find((h)=>h.data.type === 'haunt-viewpoint');
        const piers = all.filter((h)=>h.data.type === 'haunt-pier').sort((a, b)=>hash(ctx.seed, 'night', a.anchor) - hash(ctx.seed, 'night', b.anchor)).slice(0, NIGHT_FISHERS);
        const out = [];
        if (view) out.push({
            ...view,
            key: 'stars'
        });
        for (const p of piers)out.push({
            ...p,
            key: 'fisher'
        });
        return out;
    },
    apply (c, out) {
        out.socket({
            type: 'haunt-night',
            cell: c.anchor,
            ...c.data.dir !== undefined ? {
                dir: c.data.dir
            } : {},
            name: c.key === 'stars' ? 'stars' : 'fisher'
        });
    }
});
