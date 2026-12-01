// S10 · tier 2 · School fronts (minest School City). A bell cupola on the middle of the main ridge of a
// university, high school or primary school, the same one J30 gives the schoolhouse (R-H21). A
// kindergarten has none. Priority 925: just after J30 (930), so it sees the roofs J04 made.

import { keyX, keyZ, type Dir4 } from '@/core/grid';
import { defineRule } from '@/resolve/engine/api';
import { roofRegions } from '@/resolve/facts/roofs.fact';
import { houseStructures, roleOf, roofOf } from './houses.lib';

interface Front {
  cell: number;
  dir: Dir4;
}

export default defineRule<Front>({
  id: 'S10.school-fronts',
  part: 'joinery',
  tier: 2,
  priority: 925,
  about: 'Reads: school roles (R-S01 … R-S03), their gable or hip roofs. Emits: a bell-cupola on the middle of the ridge.',
  find(ctx) {
    const out = [];
    for (const s of houseStructures(ctx)) {
      const role = roleOf(ctx.plan, s.id);
      if (role !== 'university' && role !== 'high-school' && role !== 'primary-school') continue;
      const region = (roofRegions(ctx.facts).byStructure.get(s.id) ?? []).find((r) => {
        const v = roofOf(ctx.plan, r)?.variant;
        return v === 'gable' || v === 'hip';
      });
      if (!region) continue;
      const cells = region.cells.filter((k) => !region.pierced.includes(k));
      const cx = (region.box.x0 + region.box.x1) / 2, cz = (region.box.z0 + region.box.z1) / 2;
      const mid = [...cells].sort((a, b) => Math.hypot(keyX(a) - cx, keyZ(a) - cz) - Math.hypot(keyX(b) - cx, keyZ(b) - cz) || a - b)[0];
      if (mid === undefined) continue;
      const ox = cx + 0.5 - (keyX(mid) + 0.5), oz = cz + 0.5 - (keyZ(mid) + 0.5);
      const dir: Dir4 | -1 = ox > 0.25 ? 1 : ox < -0.25 ? 3 : oz > 0.25 ? 2 : oz < -0.25 ? 0 : -1;
      out.push({ anchor: mid, structure: s.id, key: 'cupola', data: { cell: mid, dir: dir as Dir4 } });
    }
    return out;
  },
  apply(c, out) {
    out.feature({ type: 'bell-cupola', structure: c.structure!, cell: c.data.cell, ...((c.data.dir as number) >= 0 ? { dir: c.data.dir } : {}) });
  },
});
