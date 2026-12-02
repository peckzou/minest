import { neighbor } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { chapels, isChurchyard, YARD_MAX } from './churchyard.lib.js';
export default defineRule({
    id: 'R-G02.churchyard',
    part: 'roles',
    tier: 2,
    priority: 3995,
    about: 'Reads: garden regions, chapels and steeples (roles), walls and fences round the region, windmills within 2, houses beside. Claims: the garden region’s role.',
    find ({ facts, plan }) {
        const churches = chapels(plan);
        if (churches.length === 0) return [];
        const churchOf = new Map();
        for (const ch of churches){
            churchOf.set(ch.chapel, ch);
            if (ch.steeple !== null) churchOf.set(ch.steeple, ch);
        }
        const out = [];
        for (const g of facts.structures.values()){
            if (g.kind !== 'garden' || plan.roles.has(g.id) || g.cells.length > YARD_MAX) continue;
            const beside = new Set();
            for (const c of g.cells){
                for (const d of [
                    0,
                    1,
                    2,
                    3
                ]){
                    const o = facts.structureAt.get(neighbor(c, d));
                    const ch = o === undefined ? undefined : churchOf.get(o);
                    if (ch) beside.add(ch);
                }
            }
            const church = [
                ...beside
            ].find(({ chapel, steeple })=>isChurchyard(facts, g.cells, new Set(steeple === null ? [
                    chapel
                ] : [
                    chapel,
                    steeple
                ])));
            if (church) out.push({
                anchor: g.cells[0],
                structure: g.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'churchyard');
    }
});
