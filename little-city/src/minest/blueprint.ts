// A building set down in one press (minest): an Almanac recipe, as the edits that build it where the player taps.
// Pure. The pieces are ordinary pieces, so the town reads them as it reads any others, and they can be changed after.

import { columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, unedge, type CellKey } from '@/core/grid';
import type { Edit, Terrain, World } from '@/core/world';
import { ENTRIES, guideScenario, type GuideEntry } from '@/guide/entries';
import { buildScenario } from '@/scenario';
import { applyEdit, canApply } from '@/world/world';

/** Recipes that can be set down: on plain flat ground (no sea or hill of their own), and not a whole street. */
const MOST_PIECES = 140, MOST_SPAN = 12;

interface Recipe {
  world: World;
  x0: number;
  z0: number;
  w: number;
  d: number;
}
const recipes = new Map<string, Recipe | null>();

function recipeOf(entry: GuideEntry): Recipe | null {
  const known = recipes.get(entry.id);
  if (known !== undefined) return known;
  let out: Recipe | null = null;
  if (!entry.ground && 'role' in entry.proof && !entry.frame) {
    const { world } = buildScenario(guideScenario(entry));
    const cells = [...world.blocks.keys(), ...world.floors.keys(), ...[...world.edges.keys()].map((e) => unedge(e).cell)];
    const xs = cells.map(keyX), zs = cells.map(keyZ);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    if (cells.length <= MOST_PIECES && x1 - x0 < MOST_SPAN && z1 - z0 < MOST_SPAN) out = { world, x0, z0, w: x1 - x0 + 1, d: z1 - z0 + 1 };
  }
  recipes.set(entry.id, out);
  return out;
}

/** The entries with a blueprint, in the Almanac's order. */
export const blueprints = (): GuideEntry[] => ENTRIES.filter((e) => e.proof !== undefined && recipeOf(e) !== null);

export type Laid = { ok: true; edits: Edit[] } | { ok: false; why: 'level' | 'taken' | 'outside' };

/** The edits that set `id` down with its middle on column (x, z); refused as a whole when any piece is. */
export function layBlueprint(id: string, world: World, terrain: Terrain, x: number, z: number): Laid {
  const entry = ENTRIES.find((e) => e.id === id), r = entry ? recipeOf(entry) : null;
  if (!r) return { ok: false, why: 'outside' };
  const dx = x - Math.floor(r.w / 2) - r.x0, dz = z - Math.floor(r.d / 2) - r.z0;
  const ground = inColumnBounds(x, z) ? terrain.height[columnIndex(x, z)]! : 0;
  if (ground < 1) return { ok: false, why: 'level' };
  const dy = ground - 1;
  const to = (c: CellKey): CellKey => {
    const nx = keyX(c) + dx, ny = keyY(c) + dy, nz = keyZ(c) + dz;
    return inColumnBounds(nx, nz) && ny < SIZE_Y ? key(nx, ny, nz) : NO_CELL;
  };
  const edits: Edit[] = [];
  const clear = new Set<CellKey>();
  const used = [...r.world.blocks.keys(), ...r.world.floors.keys()];
  for (const c of used) {
    const n = to(c);
    if (n === NO_CELL) return { ok: false, why: 'outside' };
    if (terrain.height[columnIndex(keyX(n), keyZ(n))] !== ground) return { ok: false, why: 'level' };
    const there = world.blocks.get(n);
    if (there?.kind === 'tree') clear.add(n);
    else if (there) return { ok: false, why: 'taken' };
  }
  for (const c of clear) edits.push({ type: 'eraseBlock', cell: c });
  for (const [c, floor] of r.world.floors) if (world.floors.get(to(c)) !== floor) edits.push({ type: 'placeFloor', cell: to(c), floor });
  for (const [c, b] of [...r.world.blocks].sort((p, q) => keyY(p[0]) - keyY(q[0]) || p[1].seq - q[1].seq)) {
    edits.push({ type: 'placeBlock', cell: to(c), kind: b.kind, color: b.color, from: null, ...(b.rot ? { rot: b.rot } : {}), ...(b.style ? { style: b.style } : {}) });
  }
  for (const [e, kind] of r.world.edges) {
    const { cell, side } = unedge(e);
    const n = to(cell);
    const at = n === NO_CELL ? NO_CELL : edgeOf(n, side === 'E' ? 1 : 2);
    if (at === NO_CELL) return { ok: false, why: 'outside' };
    edits.push({ type: 'placeEdge', edge: at, kind });
  }
  let w = world;
  for (const e of edits) {
    if (!canApply(w, terrain, e).ok) return { ok: false, why: 'taken' };
    w = applyEdit(w, terrain, e);
  }
  return { ok: true, edits };
}
