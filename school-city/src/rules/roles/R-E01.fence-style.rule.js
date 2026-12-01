import { below, edgeCells, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { FENCE_ROLE_ORDER, fenceRoleOn, standable } from '../joinery/edges-lib.js';
export function fenceRoleOf(f, s) {
    let best = FENCE_ROLE_ORDER.length - 1;
    const stand = (cell)=>{
        const under = below(cell);
        const rank = FENCE_ROLE_ORDER.indexOf(fenceRoleOn(under === NO_CELL ? undefined : f.kinds.get(under)));
        if (rank < best) best = rank;
    };
    for (const c of s.cells)stand(c);
    for (const e of s.edges)for (const c of edgeCells(e))if (c !== NO_CELL && standable(f, c)) stand(c);
    return FENCE_ROLE_ORDER[best];
}
export default defineRule({
    id: 'R-E01.fence-style',
    part: 'roles',
    tier: 1,
    priority: 3990,
    about: 'Reads: the block under each cell piece and beside each edge piece of a fence run. Claims: the run’s role.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'fence') continue;
            out.push({
                anchor: s.cells[0] ?? s.edges[0] >> 1,
                structure: s.id,
                data: {
                    role: fenceRoleOf(facts, s)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, c.data.role);
    }
});
