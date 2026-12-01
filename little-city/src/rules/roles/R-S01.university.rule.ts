// R-S01.university · tier 3 · University (minest School City). A house of 9 or more columns and 3 or more storeys is a university building.
//
// Priority 9946: after the chapel, mill, stilt house and boathouse, before the inn (9940), the warehouse, the shop (9930) and
// the manor (9910), which would take a campus building or a schoolhouse on a street. Pure; claims only the role of one house.
// building is not taken for either. Pure; claims only the role of one house.

import { defineRule } from '@/resolve/engine/api';
import { freeHouses } from './school.lib';

export default defineRule({
  id: 'R-S01.university',
  part: 'roles',
  tier: 3,
  priority: 9946,
  about: 'Reads: houses with no role, structureInfo. Claims: the role of every house of 9+ columns and 3+ storeys.',
  find(ctx) {
    return freeHouses(ctx)
      .filter((h) => h.footprint >= 9 && h.storeys >= 3)
      .map(({ s }) => ({ anchor: s.cells[0]!, structure: s.id }));
  },
  apply(c, out) {
    out.role(c.structure!, 'university');
  },
});
