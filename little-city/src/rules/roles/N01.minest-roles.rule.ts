// N01 · tier 3 · My World's buildings (minest; src/minest/buildings.ts holds what each one needs). Houses, towers and
// marble take the first role of the list whose needs they meet.
//
// Priority 9947: just before the universities (R-S01, 9946) and the town hall, after the buildings that need water or
// another building beside them (chapel, mill, stilt house, boathouse, manor of a castle ...). A house with a fenced yard
// on the street is left to the schools. Pure; claims only roles.

import { above, below, inBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { BUILDINGS, type HouseNeeds } from '@/minest/buildings';
import { defineRule, type RuleContext } from '@/resolve/engine/api';
import { structureInfo } from '@/resolve/facts/structure.fact';
import type { Structure } from '@/resolve/plan';
import { schoolYard } from './R-H21.schoolhouse.rule';

const within = (n: number, [lo, hi]: readonly [number, number]): boolean => n >= lo && n <= hi;

/** The cells beside its lowest storey, each once. */
function besideCells(s: Structure, minY: number): CellKey[] {
  const mine = new Set(s.cells), out = new Set<CellKey>();
  for (const c of s.cells) {
    if (keyY(c) !== minY) continue;
    for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
      const n = neighbor(c, d);
      if (n !== NO_CELL && !mine.has(n)) out.add(n);
    }
  }
  return [...out];
}

export function meets(ctx: RuleContext, s: Structure, needs: HouseNeeds): boolean {
  const info = structureInfo(ctx.facts).get(s.id);
  if (!info) return false;
  if (needs.storeys && !within(info.storeys, needs.storeys)) return false;
  if (needs.columns && !within(info.groundFootprint, needs.columns)) return false;
  const { kinds, world, structureAt, structures } = ctx.facts;
  const round = besideCells(s, info.minY);
  for (const [kind, span] of Object.entries(needs.beside ?? {})) if (!within(round.filter((c) => kinds.get(c) === kind).length, span!)) return false;
  for (const [floor, least] of Object.entries(needs.floor ?? {})) if (round.filter((c) => world.floors.get(c) === floor && !(kinds.get(c) === 'stall')).length < least!) return false;
  if (needs.color !== undefined && s.color !== needs.color) return false;
  if (needs.singles && round.some((c) => kinds.get(c) === 'marble' && (structures.get(structureAt.get(c)!)?.cells.length ?? 0) !== 1)) return false;
  if (needs.towers) {
    const ids = new Set(round.filter((c) => kinds.get(c) === 'tower').map((c) => structureAt.get(c)!));
    if (!within(ids.size, needs.towers.count)) return false;
    for (const id of ids) if (!within(structures.get(id)?.cells.length ?? 0, needs.towers.height)) return false;
  }
  if (needs.onMarble && s.cells.filter((c) => keyY(c) === info.minY && below(c) !== NO_CELL && kinds.get(below(c)) === 'marble').length < needs.onMarble) return false;
  return true;
}

/** The towers against a house. */
function towersOf(ctx: RuleContext, s: Structure): number[] {
  const info = structureInfo(ctx.facts).get(s.id);
  return [...new Set((info ? besideCells(s, info.minY) : []).filter((c) => ctx.facts.kinds.get(c) === 'tower').map((c) => ctx.facts.structureAt.get(c)!))];
}

/** A pagoda: a free tower of 4+ in one column, six trees or more within two squares of it. */
function isPagoda(ctx: RuleContext, s: Structure): boolean {
  if (s.cells.length < 4 || ctx.facts.kinds.has(above(s.cells[s.cells.length - 1]!))) return false;
  for (const cell of s.cells) {
    for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
      const n = neighbor(cell, d), k = n === NO_CELL ? undefined : ctx.facts.kinds.get(n);
      if (k !== undefined && k !== 'tree') return false;
    }
  }
  const c = s.cells[0]!;
  let trees = 0;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = keyX(c) + dx, y = keyY(c) + dy, z = keyZ(c) + dz;
        if (inBounds(x, y, z) && ctx.facts.kinds.get(key(x, y, z)) === 'tree') trees++;
      }
    }
  }
  return trees >= 6;
}

/** A pyramid: each level a full square, one smaller all round than the level under it, three levels or more. Its top cell, or null. */
export function pyramidTop(s: Structure): CellKey | null {
  const levels = new Map<number, CellKey[]>();
  for (const c of s.cells) levels.set(keyY(c), [...(levels.get(keyY(c)) ?? []), c]);
  const ys = [...levels.keys()].sort((a, b) => a - b);
  if (ys.length < 3) return null;
  let last: { x0: number; z0: number; n: number } | null = null;
  for (const y of ys) {
    const cells = levels.get(y)!;
    const x0 = Math.min(...cells.map(keyX)), x1 = Math.max(...cells.map(keyX)), z0 = Math.min(...cells.map(keyZ)), z1 = Math.max(...cells.map(keyZ));
    const n = x1 - x0 + 1;
    if (z1 - z0 + 1 !== n || cells.length !== n * n) return null;
    if (last && (last.n !== n + 2 || x0 !== last.x0 + 1 || z0 !== last.z0 + 1)) return null;
    last = { x0, z0, n };
  }
  return last!.n === 1 ? levels.get(ys[ys.length - 1]!)![0]! : null;
}

export default defineRule<{ role: (typeof BUILDINGS)[number]['id']; chimneys: number[] }>({
  id: 'N01.minest-roles',
  part: 'roles',
  tier: 3,
  priority: 9947,
  about: 'Reads: houses, towers and marble with no role; the pieces and floors against them; trees near a tower. Claims: the role of My World’s buildings (src/minest/buildings.ts).',
  find(ctx) {
    const out = [];
    for (const s of [...ctx.facts.structures.values()].sort((a, b) => a.id - b.id)) {
      if ((s.kind !== 'house' && s.kind !== 'tower' && s.kind !== 'marble') || s.cells.length === 0 || ctx.plan.roles.has(s.id)) continue;
      // A house with a fenced yard on the street is a school's (schoolhouse R-H21, kindergarten R-S04 …): not one of ours.
      if (s.kind === 'house' && schoolYard(ctx.facts, s).length > 0) continue;
      const b = BUILDINGS.find((x) => x.kind === s.kind && (x.id === 'pagoda' ? isPagoda(ctx, s) : x.id === 'pyramid' ? pyramidTop(s) !== null : x.needs !== undefined && meets(ctx, s, x.needs)));
      if (b) out.push({ anchor: s.cells[0]!, structure: s.id, data: { role: b.id, chimneys: b.chimneys ? towersOf(ctx, s).filter((t) => !ctx.plan.roles.has(t)) : [] } });
    }
    return out;
  },
  apply(c, out) {
    out.role(c.structure!, c.data.role);
    for (const t of c.data.chimneys) out.role(t, 'forge-chimney');
    const b = BUILDINGS.find((x) => x.id === c.data.role)!;
    if (b.glass) out.tag(c.structure!, 'glass-walls');
    if (b.white) out.tag(c.structure!, 'white-walls');
  },
});

