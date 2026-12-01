import '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H11.row-house',
    part: 'roles',
    tier: 1,
    priority: 9890,
    about: 'Reads: structureInfo (footprint, touches). Claims: the role. Tags in-row.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        return houseStructures(ctx).filter((s)=>{
            const i = info.get(s.id);
            if (!i || i.footprint > 2) return false;
            const sides = new Set();
            for (const t of i.touches)if (t.kind === 'house') for (const d of t.sides)sides.add(d);
            return sides.has(0) && sides.has(2) || sides.has(1) && sides.has(3);
        }).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'row-house');
        out.tag(c.structure, 'in-row');
    }
});
