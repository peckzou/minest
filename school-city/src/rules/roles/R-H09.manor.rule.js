import { defineRule } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H09.manor',
    part: 'roles',
    tier: 2,
    priority: 9910,
    about: 'Reads: structureInfo (footprint, storeys, cells). Claims: the role.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        return houseStructures(ctx).filter((s)=>(info.get(s.id)?.footprint ?? 0) >= 10 && (info.get(s.id)?.storeys ?? 1) >= 2 || s.cells.length >= 16).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'manor');
    }
});
