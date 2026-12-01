import { above, below, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
function touchesHouse(s, plan) {
    const isHouse = (c)=>{
        if (c === NO_CELL || plan.kinds.get(c) !== 'house') return false;
        const h = plan.structures.get(plan.structureAt.get(c));
        return h !== undefined && h.cells.length >= 2;
    };
    if (isHouse(below(s.cells[0]))) return true;
    for (const cell of s.cells)for(let d = 0; d < 4; d = d + 1)if (isHouse(neighbor(cell, d))) return true;
    return false;
}
export default defineRule({
    id: 'R-T01.steeple',
    part: 'roles',
    tier: 1,
    priority: 8990,
    about: 'Reads: towers with the role steeple (from R-H01), or unclaimed towers of height 3+ touching a house of 2+ cells. ' + 'Emits: role steeple if not yet set; a belfry on the top cell (socket bell) when nothing stands on it.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind !== 'tower') continue;
            const role = plan.roles.get(s.id)?.role;
            if (role === 'steeple') out.push({
                anchor: s.cells[0],
                data: {
                    tower: s.id,
                    paired: true
                }
            });
            else if (role === undefined && s.cells.length >= 3 && touchesHouse(s, plan)) {
                out.push({
                    anchor: s.cells[0],
                    structure: s.id,
                    data: {
                        tower: s.id,
                        paired: false
                    }
                });
            }
        }
        return out;
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.data.tower);
        if (!c.data.paired) out.role(s.id, 'steeple');
        const top = s.cells[s.cells.length - 1];
        if (plan.kinds.has(above(top))) return;
        const belfry = out.feature({
            type: 'belfry',
            structure: s.id,
            cell: top
        });
        out.socket({
            type: 'bell',
            owner: belfry,
            cell: top,
            structure: s.id
        });
    }
});
