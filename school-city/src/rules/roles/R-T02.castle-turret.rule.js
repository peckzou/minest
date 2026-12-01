import { edgeOf, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'R-T02.castle-turret',
    part: 'roles',
    tier: 2,
    priority: 8980,
    about: 'Reads: towers with no role; marble blocks, wall pieces and wall edges beside them. Emits: role castle-turret.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind !== 'tower') continue;
            const sides = new Set();
            for (const cell of s.cells){
                for(let d = 0; d < 4; d = d + 1){
                    const n = neighbor(cell, d);
                    const kind = n === NO_CELL ? undefined : plan.kinds.get(n);
                    const e = edgeOf(cell, d);
                    if (kind === 'marble' || kind === 'wall' || e !== NO_CELL && plan.world.edges.get(e) === 'wall') sides.add(d);
                }
            }
            if (sides.size >= 2) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'castle-turret');
    }
});
