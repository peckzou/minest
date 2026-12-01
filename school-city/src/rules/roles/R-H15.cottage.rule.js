import { defineRule } from '../../resolve/engine/api.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H15.cottage',
    part: 'roles',
    tier: 1,
    priority: 9850,
    about: 'Reads: structures. Claims: the role of every house still without one.',
    find: (ctx)=>houseStructures(ctx).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            })),
    apply (c, out) {
        out.role(c.structure, 'cottage');
    }
});
