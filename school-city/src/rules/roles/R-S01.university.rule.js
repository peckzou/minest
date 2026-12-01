import { defineRule } from '../../resolve/engine/api.js';
import { freeHouses } from './school.lib.js';
export default defineRule({
    id: 'R-S01.university',
    part: 'roles',
    tier: 3,
    priority: 9946,
    about: 'Reads: houses with no role, structureInfo. Claims: the role of every house of 9+ columns and 3+ storeys.',
    find (ctx) {
        return freeHouses(ctx).filter((h)=>h.footprint >= 9 && h.storeys >= 3).map(({ s })=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'university');
    }
});
