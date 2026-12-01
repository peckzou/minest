import { defineRule } from '../../resolve/engine/api.js';
import { freeHouses, onStreet, yardOf } from './school.lib.js';
export default defineRule({
    id: 'R-S02.high-school',
    part: 'roles',
    tier: 3,
    priority: 9945,
    about: 'Reads: houses with no role, structureInfo, facades, the fenced yard beside each (R-H21 yard rule). Claims: the role of every 2-3 storey house of 4-16 columns on a street with a yard of 6+ cells.',
    find (ctx) {
        return freeHouses(ctx).filter((h)=>h.storeys >= 2 && h.storeys <= 3 && h.footprint >= 4 && h.footprint <= 16 && onStreet(ctx, h.s) && yardOf(ctx, h.s).length >= 6).map(({ s })=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'high-school');
    }
});
