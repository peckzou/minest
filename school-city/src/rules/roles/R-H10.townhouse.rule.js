import { defineRule } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H10.townhouse',
    part: 'roles',
    tier: 1,
    priority: 9900,
    about: 'Reads: structureInfo (footprint, storeys). Claims: the role.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        return houseStructures(ctx).filter((s)=>{
            const i = info.get(s.id);
            return i !== undefined && i.footprint === 1 && i.storeys >= 3;
        }).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'townhouse');
    }
});
