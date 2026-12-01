import { defineRule } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H03.mill-house',
    part: 'roles',
    tier: 2,
    priority: 9970,
    about: 'Reads: structureInfo (touches a windmill). Claims: the role.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        return houseStructures(ctx).filter((s)=>(info.get(s.id)?.touches ?? []).some((t)=>t.kind === 'windmill' && !t.above)).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'mill-house');
    }
});
