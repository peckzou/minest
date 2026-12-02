import { defineRule } from '../../resolve/engine/api.js';
import { cliffSide, houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H12.cliff-house',
    part: 'roles',
    tier: 2,
    priority: 9880,
    about: 'Reads: terrain beside the house\'s cells. Claims: the role. Tags stone-ground.',
    find: (ctx)=>houseStructures(ctx).filter((s)=>cliffSide(ctx, s) !== null).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            })),
    apply (c, out) {
        out.role(c.structure, 'cliff-house');
        out.tag(c.structure, 'stone-ground');
    }
});
