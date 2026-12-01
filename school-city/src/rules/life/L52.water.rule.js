import { defineRule } from '../../resolve/engine/api.js';
import { navOf } from './people.lib.js';
import { besidePlaces } from './town.lib.js';
export const WATER_REACH = 14;
const SOURCES = new Set([
    'well',
    'basin',
    'tiered-fountain'
]);
export default defineRule({
    id: 'L52.water',
    part: 'life',
    tier: 2,
    priority: 480,
    townWide: true,
    about: 'Reads: fountains (well, basin, tiered fountain), the walking graph. Emits: errand sockets water|well beside each, at most two.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const out = [];
        for (const s of [
            ...ctx.facts.structures.values()
        ].sort((a, b)=>a.id - b.id)){
            const role = ctx.plan.roles.get(s.id)?.role;
            if (s.kind !== 'fountain' || !role || !SOURCES.has(role)) continue;
            besidePlaces(nav, s.cells, s.id, 2).forEach((p, i)=>out.push({
                    anchor: p.cell,
                    key: `${s.id}:${i}`,
                    data: {
                        ...p,
                        role
                    }
                }));
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            id: `L52.water@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            dir: d.dir,
            structure: d.structure,
            name: `water|well|${d.role}`
        });
    }
});
