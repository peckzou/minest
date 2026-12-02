// N02 · tier 2 · What My World's buildings wear (minest): a front over the main door, something on the middle of the
// main roof, a pagoda's eaves and a pyramid's capstone. Priority 924: after J04 (roofs), J06 (doors) and S10.

import { keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { BUILDING } from '@/minest/buildings';
import { defineRule } from '@/resolve/engine/api';
import { roofRegions } from '@/resolve/facts/roofs.fact';
import { CARRIES } from '@/parts/minest/movers.part';
import { pyramidTop } from '../roles/N01.minest-roles.rule';
import { roofOf } from './houses.lib';

type Worn = { what: 'front' | 'roof' | 'tier' | 'capstone'; cell: CellKey; dir: Dir4 | -1 };

export default defineRule<Worn>({
  id: 'N02.minest-fronts',
  part: 'joinery',
  tier: 2,
  priority: 924,
  about: 'Reads: the roles N01 gave, main doors, gable and hip roofs. Emits: mw-front on the door’s wall, mw-roof on the main roof, mw-tier on a pagoda’s storeys, mw-capstone on a pyramid.',
  find(ctx) {
    const out = [];
    for (const [id, { role }] of ctx.plan.roles) {
      const b = BUILDING.get(role), s = ctx.facts.structures.get(id);
      if (!b || !s) continue;
      if (b.kind === 'tower') {
        s.cells.forEach((cell, i) => {
          if (i > 0) out.push({ anchor: cell, structure: id, key: `tier${i}`, data: { what: 'tier' as const, cell, dir: -1 as const } });
        });
        continue;
      }
      if (b.kind === 'marble') {
        const top = pyramidTop(s);
        if (top !== null) out.push({ anchor: top, structure: id, key: 'capstone', data: { what: 'capstone' as const, cell: top, dir: -1 as const } });
        continue;
      }
      if (b.front) {
        const door = (ctx.plan.featuresByStructure.get(id) ?? []).find((f) => f.type === 'door' && (f.params as { main?: number } | undefined)?.main === 1 && f.cell !== undefined && f.dir !== undefined);
        if (door) out.push({ anchor: door.cell!, structure: id, key: 'front', data: { what: 'front' as const, cell: door.cell!, dir: door.dir as Dir4 } });
      }
      if (b.roof) {
        const region = (roofRegions(ctx.facts).byStructure.get(id) ?? []).find((r) => {
          const v = roofOf(ctx.plan, r)?.variant;
          return v === 'gable' || v === 'hip' || v === 'stepped-gable';
        });
        const cells = region?.cells.filter((k) => !region.pierced.includes(k)) ?? [];
        if (!region || cells.length === 0) continue;
        const cx = (region.box.x0 + region.box.x1) / 2, cz = (region.box.z0 + region.box.z1) / 2;
        const mid = [...cells].sort((p, q) => Math.hypot(keyX(p) - cx, keyZ(p) - cz) - Math.hypot(keyX(q) - cx, keyZ(q) - cz) || p - q)[0]!;
        // On an even ridge the middle is a cell line: lean that way, as a bell cupola does (J30).
        const ox = cx - keyX(mid), oz = cz - keyZ(mid);
        const dir: Dir4 | -1 = ox > 0.25 ? 1 : ox < -0.25 ? 3 : oz > 0.25 ? 2 : oz < -0.25 ? 0 : -1;
        out.push({ anchor: mid, structure: id, key: 'roof', data: { what: 'roof' as const, cell: mid, dir } });
      }
    }
    return out;
  },
  apply(c, out, ctx) {
    const b = BUILDING.get(ctx.plan.roles.get(c.structure!)!.role)!;
    const { what, cell, dir } = c.data;
    const type = what === 'front' ? 'mw-front' : what === 'roof' ? 'mw-roof' : what === 'tier' ? 'mw-tier' : 'mw-capstone';
    const variant = what === 'front' ? b.id : what === 'roof' ? b.roof : undefined;
    const f = out.feature({ type, ...(variant ? { variant: variant as never } : {}), structure: c.structure!, cell, ...(dir === -1 ? {} : { dir }) });
    for (const name of CARRIES[variant ? `${type}/${variant}` : type] ?? []) out.socket({ type: 'mw-move', name, owner: f, structure: c.structure, cell, ...(dir === -1 ? {} : { dir }) });
  },
});

