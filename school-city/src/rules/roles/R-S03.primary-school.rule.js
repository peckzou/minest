import { defineRule } from '../../resolve/engine/api.js';
import { freeHouses, onStreet, yardOf } from './school.lib.js';
export default defineRule({
    id: 'R-S03.primary-school',
    part: 'roles',
    tier: 3,
    priority: 9944,
    about: 'Reads: houses with no role, structureInfo, facades, the fenced yard beside each. Claims: the role of every one-storey house of 3-9 columns on a street with a yard of 4+ cells.',
    find (ctx) {
        return freeHouses(ctx).filter((h)=>h.storeys === 1 && h.footprint >= 3 && h.footprint <= 9 && onStreet(ctx, h.s) && yardOf(ctx, h.s).length >= 4).map(({ s })=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'primary-school');
    }
});
