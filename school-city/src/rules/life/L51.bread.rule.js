import { defineRule } from '../../resolve/engine/api.js';
import { navOf, steps } from './people.lib.js';
import { byNearness, doorPlace, heartOf, joined, stallPlace } from './town.lib.js';
export const BREAD_REACH = 22;
export default defineRule({
    id: 'L51.bread',
    part: 'life',
    tier: 2,
    priority: 490,
    townWide: true,
    about: 'Reads: shops (shop:bakery, L23 bakers), inns, cafés, market stalls, windmills, the walking graph. Emits: errand sockets bread|mill, bread|bakery, bread|sell.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const { facts, plan } = ctx;
        const structures = [
            ...facts.structures.values()
        ].sort((a, b)=>a.id - b.id);
        const role = (id)=>plan.roles.get(id)?.role;
        const bakers = new Set();
        for (const s of ctx.dressing?.sockets ?? [])if (s.type === 'workplace' && (s.name ?? '').startsWith('baker|') && s.structure !== undefined) bakers.add(s.structure);
        const bakeries = [];
        for (const want of [
            (id)=>plan.tags.get(id)?.has('shop:bakery') === true,
            (id)=>bakers.has(id),
            ()=>true
        ]){
            for (const s of structures){
                if (role(s.id) !== 'shop' || !want(s.id)) continue;
                const at = doorPlace(nav, s.id);
                if (at) bakeries.push(at);
            }
            if (bakeries.length > 0) break;
        }
        let ref = '';
        if (bakeries.length === 0) {
            for (const s of structures){
                if (role(s.id) !== 'inn') continue;
                const at = doorPlace(nav, s.id);
                if (at) bakeries.push(at);
            }
            ref = 'inn';
        }
        if (bakeries.length === 0) {
            for (const s of structures){
                if (role(s.id) !== 'market-stall') continue;
                const at = stallPlace(ctx, nav, s.id);
                if (at) bakeries.push(at);
            }
            ref = 'stall';
        }
        if (bakeries.length === 0) return [];
        const heart = heartOf(ctx) ?? bakeries[0].cell;
        const bakery = byNearness(heart, bakeries)[0];
        const out = [
            {
                anchor: bakery.cell,
                key: 'bakery',
                data: {
                    ...bakery,
                    role: 'bakery',
                    ref
                }
            }
        ];
        const mills = structures.filter((s)=>s.kind === 'windmill' || role(s.id) === 'watermill').map((s)=>doorPlace(nav, s.id)).filter((p)=>p !== null && joined(nav, p.cell, bakery.cell));
        const mill = byNearness(bakery.cell, mills)[0];
        if (mill) out.push({
            anchor: mill.cell,
            key: 'mill',
            data: {
                ...mill,
                role: 'mill',
                ref: String(bakery.structure)
            }
        });
        const sells = [];
        for (const s of structures){
            if (s.id === bakery.structure) continue;
            const r = role(s.id);
            let at = null;
            let kind = 'door';
            if (r === 'market-stall') {
                at = stallPlace(ctx, nav, s.id);
                kind = 'stall';
            } else if (r === 'inn' || r === 'shop' && plan.tags.get(s.id)?.has('shop:cafe')) at = doorPlace(nav, s.id);
            if (!at || !joined(nav, at.cell, bakery.cell) || steps(at.cell, bakery.cell) > BREAD_REACH) continue;
            sells.push({
                ...at,
                ref: kind
            });
        }
        byNearness(bakery.cell, sells);
        const chosen = [
            ...sells.filter((s)=>s.ref === 'stall').slice(0, 2),
            ...sells.filter((s)=>s.ref !== 'stall')
        ].slice(0, 3);
        if (chosen.length === 0) chosen.push({
            ...bakery,
            ref: 'door'
        });
        chosen.forEach((s, i)=>out.push({
                anchor: s.cell,
                key: `sell${i}`,
                data: {
                    ...s,
                    role: 'sell'
                }
            }));
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            id: `L51.bread@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            dir: d.dir,
            structure: d.structure,
            name: `bread|${d.role}|${d.ref}`
        });
    }
});
