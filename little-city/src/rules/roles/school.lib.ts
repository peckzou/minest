// Helpers shared by the school role rules R-S01 … R-S04 (minest's School City). Not a rule file.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import type { RuleContext } from '@/resolve/engine/api';
import { facades } from '@/resolve/facts/facades.fact';
import { structureInfo } from '@/resolve/facts/structure.fact';
import type { Structure } from '@/resolve/plan';
import { houseStructures } from '../joinery/houses.lib';
import { schoolYard } from './R-H21.schoolhouse.rule';

export interface SchoolHouse {
  s: Structure;
  storeys: number;
  footprint: number;
}

/** Houses with no role yet, with their storeys and footprint. */
export function freeHouses(ctx: RuleContext): SchoolHouse[] {
  const info = structureInfo(ctx.facts);
  const out: SchoolHouse[] = [];
  for (const s of houseStructures(ctx)) {
    const i = info.get(s.id);
    if (!i || ctx.plan.roles.has(s.id)) continue;
    out.push({ s, storeys: i.storeys, footprint: i.footprint });
  }
  return out;
}

/** A ground-storey facade on a street within 2 cells. */
export function onStreet(ctx: RuleContext, s: Structure): boolean {
  return (facades(ctx.facts).byStructure.get(s.id) ?? []).some((f) => f.storey === 1 && f.street !== undefined && f.street <= 2);
}

/** Its fenced yard (R-H21's rule for it: 4+ free cells, a fence, a path beside): the cells, or []. */
export function yardOf(ctx: RuleContext, s: Structure): CellKey[] {
  return schoolYard(ctx.facts, s);
}

/** Trees standing within `r` columns of any cell of the house. */
export function treesNear(ctx: RuleContext, s: Structure, r: number): number {
  const seen = new Set<CellKey>();
  for (const c of s.cells) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let y = 0; y < 4; y++) {
          const n = key(keyX(c) + dx, y, keyZ(c) + dz);
          if (ctx.facts.kinds.get(n) === 'tree') seen.add(n);
        }
      }
    }
  }
  return seen.size;
}
