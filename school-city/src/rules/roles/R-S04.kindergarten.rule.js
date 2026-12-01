import { defineRule } from '../../resolve/engine/api.js';
import { freeHouses, onStreet, treesNear, yardOf } from './school.lib.js';
export default defineRule({
    id: 'R-S04.kindergarten',
    part: 'roles',
    tier: 3,
    priority: 9943,
    about: 'Reads: houses with no role, structureInfo, facades, the fenced yard beside each, trees within 3 columns. Claims: the role of every one-storey house of 1-2 columns with a yard and 2+ trees.',
    find (ctx) {
        return freeHouses(ctx).filter((h)=>h.storeys === 1 && h.footprint <= 2 && onStreet(ctx, h.s) && yardOf(ctx, h.s).length >= 4 && treesNear(ctx, h.s, 3) >= 2).map(({ s })=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'kindergarten');
    }
});
