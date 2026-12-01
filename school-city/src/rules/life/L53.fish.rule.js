import { defineRule } from '../../resolve/engine/api.js';
import { navOf, steps } from './people.lib.js';
import { byNearness, doorPlace, joined, stallPlace } from './town.lib.js';
export const FISH_REACH = 20;
export default defineRule({
    id: 'L53.fish',
    part: 'life',
    tier: 2,
    priority: 470,
    townWide: true,
    about: 'Reads: L23 fisher workplaces, fish stalls, fish shops, the walking graph. Emits: errand sockets fish|catch and fish|sell.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const { facts, plan } = ctx;
        const catches = (ctx.dressing?.sockets ?? []).filter((s)=>s.type === 'workplace' && (s.name ?? '').startsWith('fisher|') && s.structure !== undefined && s.dir !== undefined);
        const sells = [];
        for (const s of [
            ...facts.structures.values()
        ].sort((a, b)=>a.id - b.id)){
            const role = plan.roles.get(s.id)?.role;
            if (role === 'fish-stall') {
                const at = stallPlace(ctx, nav, s.id);
                if (at) sells.push({
                    ...at,
                    ref: 'stall'
                });
            } else if (role === 'shop' && plan.tags.get(s.id)?.has('shop:fish')) {
                const at = doorPlace(nav, s.id);
                if (at) sells.push({
                    ...at,
                    ref: 'door'
                });
            }
        }
        const out = [];
        const used = new Set();
        for (const c of catches){
            const near = byNearness(c.cell, sells.filter((s)=>joined(nav, s.cell, c.cell) && steps(s.cell, c.cell) <= FISH_REACH)).slice(0, 2);
            if (near.length === 0) continue;
            out.push({
                anchor: c.cell,
                key: `catch:${c.structure}`,
                data: {
                    cell: c.cell,
                    dir: c.dir,
                    structure: c.structure,
                    role: 'catch',
                    ref: String(c.structure)
                }
            });
            for (const s of near){
                const k = `sell:${s.structure}`;
                if (used.has(k)) continue;
                used.add(k);
                out.push({
                    anchor: s.cell,
                    key: k,
                    data: {
                        ...s,
                        role: 'sell'
                    }
                });
            }
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            id: `L53.fish@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            dir: d.dir,
            structure: d.structure,
            name: `fish|${d.role}|${d.ref}`
        });
    }
});
