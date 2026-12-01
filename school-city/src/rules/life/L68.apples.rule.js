import { defineRule } from '../../resolve/engine/api.js';
import { navOf, steps } from './people.lib.js';
import { byNearness, doorPlace, joined, stallPlace } from './town.lib.js';
export const APPLE_REACH = 24;
export default defineRule({
    id: 'L68.apples',
    part: 'life',
    tier: 2,
    priority: 320,
    townWide: true,
    about: 'Reads: orchard baskets (U18 activity sockets), market stalls (goods:fruit first), shops, the walking graph. Emits: errand sockets apples|basket and apples|sell.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const { facts, plan } = ctx;
        const baskets = (ctx.dressing?.sockets ?? []).filter((s)=>s.type === 'activity' && s.name === 'basket' && s.owner !== undefined && nav.nodeAt.has(s.cell));
        if (baskets.length === 0) return [];
        const fruit = [], stalls = [], shops = [];
        for (const s of [
            ...facts.structures.values()
        ].sort((a, b)=>a.id - b.id)){
            const role = plan.roles.get(s.id)?.role;
            if (role === 'market-stall') {
                const at = stallPlace(ctx, nav, s.id);
                if (at) (plan.tags.get(s.id)?.has('goods:fruit') ? fruit : stalls).push({
                    ...at,
                    ref: 'stall'
                });
            } else if (role === 'shop') {
                const at = doorPlace(nav, s.id);
                if (at) shops.push({
                    ...at,
                    ref: 'door'
                });
            }
        }
        const first = baskets[0].cell;
        const near = (list)=>byNearness(first, list.filter((p)=>joined(nav, p.cell, first) && baskets.some((b)=>steps(b.cell, p.cell) <= APPLE_REACH)));
        const sells = [
            ...near(fruit),
            ...near(stalls)
        ].slice(0, 2);
        if (sells.length === 0) sells.push(...near(shops).slice(0, 1));
        if (sells.length === 0) return [];
        const out = [];
        for (const b of baskets){
            if (!sells.some((s)=>joined(nav, s.cell, b.cell))) continue;
            out.push({
                anchor: b.cell,
                key: `basket:${b.owner}`,
                data: {
                    role: 'basket',
                    ref: b.owner,
                    ...b.dir !== undefined ? {
                        dir: b.dir
                    } : {}
                }
            });
        }
        sells.forEach((s, i)=>out.push({
                anchor: s.cell,
                key: `sell${i}`,
                data: {
                    role: 'sell',
                    ref: s.ref,
                    dir: s.dir,
                    structure: s.structure
                }
            }));
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            id: `L68.apples@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            ...d.dir !== undefined ? {
                dir: d.dir
            } : {},
            ...d.structure !== undefined ? {
                structure: d.structure
            } : {},
            name: `apples|${d.role}|${d.ref}`
        });
    }
});
