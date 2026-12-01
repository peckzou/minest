// R-S02.high-school · tier 3 · High school (minest School City). A house of 2 or 3 storeys and 4 to 16 columns, on a street, with a fenced yard of 6 or more cells beside it.
//
// Priority 9945: after the chapel, mill, stilt house and boathouse, before the inn (9940), the warehouse, the shop (9930) and
// the manor (9910), which would take a campus building or a schoolhouse on a street. Pure; claims only the role of one house.

import { defineRule } from '@/resolve/engine/api';
import { freeHouses, onStreet, yardOf } from './school.lib';

export default defineRule({
  id: 'R-S02.high-school',
  part: 'roles',
  tier: 3,
  priority: 9945,
  about: 'Reads: houses with no role, structureInfo, facades, the fenced yard beside each (R-H21 yard rule). Claims: the role of every 2-3 storey house of 4-16 columns on a street with a yard of 6+ cells.',
  find(ctx) {
    return freeHouses(ctx)
      .filter((h) => h.storeys >= 2 && h.storeys <= 3 && h.footprint >= 4 && h.footprint <= 16 && onStreet(ctx, h.s) && yardOf(ctx, h.s).length >= 6)
      .map(({ s }) => ({ anchor: s.cells[0]!, structure: s.id }));
  },
  apply(c, out) {
    out.role(c.structure!, 'high-school');
  },
});
