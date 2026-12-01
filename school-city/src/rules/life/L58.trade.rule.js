import { above, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { navOf, steps } from './people.lib.js';
import { byNearness, doorPlace, joined, stallPlace } from './town.lib.js';
export const TRADE_REACH = 24;
export const TRADE_DESTS = 5;
export default defineRule({
    id: 'L58.trade',
    part: 'life',
    tier: 2,
    priority: 420,
    townWide: true,
    about: 'Reads: quays, shops, inns, market stalls, the walking graph. Emits: errand sockets trade|to at the places that take landed goods.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const { facts, plan } = ctx;
        const all = [
            ...facts.structures.values()
        ].sort((a, b)=>a.id - b.id);
        const from = all.filter((s)=>plan.roles.get(s.id)?.role === 'quay' || plan.roles.get(s.id)?.role === 'port').flatMap((s)=>s.cells.map((c)=>above(c)).filter((c)=>c !== NO_CELL && nav.nodeAt.has(c)));
        if (from.length === 0) return [];
        const dests = [];
        for (const s of all){
            const role = plan.roles.get(s.id)?.role;
            let at = null;
            let ref = 'door';
            if (role === 'market-stall') {
                at = stallPlace(ctx, nav, s.id);
                ref = 'stall';
            } else if (role === 'shop' || role === 'inn') at = doorPlace(nav, s.id);
            else if (role === 'warehouse') {
                const ld = ctx.plan.sockets.find((x)=>x.type === 'loading-door' && x.structure === s.id && x.dir !== undefined);
                const out = ld ? neighbor(ld.cell, ld.dir) : NO_CELL;
                if (ld && out !== NO_CELL && nav.nodeAt.has(out)) at = {
                    cell: out,
                    dir: opposite(ld.dir),
                    structure: s.id
                };
                ref = 'door';
            }
            if (!at) continue;
            const near = from.reduce((best, c)=>Math.min(best, steps(c, at.cell)), Infinity);
            if (near > TRADE_REACH || !joined(nav, at.cell, from[0])) continue;
            dests.push({
                ...at,
                ref
            });
        }
        const out = [];
        for (const d of byNearness(from[0], dests).slice(0, TRADE_DESTS))out.push({
            anchor: d.cell,
            key: `to:${d.structure}`,
            data: d
        });
        return out;
    },
    apply (c, out) {
        const d = c.data;
        out.socket({
            id: `L58.trade@${c.anchor}:${String(c.key)}`,
            type: 'errand',
            cell: c.anchor,
            dir: d.dir,
            structure: d.structure,
            name: `trade|to|${d.ref}`
        });
    }
});
