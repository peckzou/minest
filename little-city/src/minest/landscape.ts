// My World's terrain tools in the little city (minest, 2026-12-02). My World's ⛰ Terrain panel has Smart terrain, Another
// landscape, a Hill / Lower / River / Lake / Flatten brush, and ⛰ More land (a ring all round, double the land). In City mode the
// same keys work the town's own land (src/terrain/land.ts, World.terrainEdits): the brushes are the Raise, Dig and Level tools,
// and what is planned here is made of ordinary land edits, so it carries what stands on the ground, is refused where the town's
// rules say so, saves with the town and undoes in one step. Pure: plans only; ./console-keys.ts sets them down.

import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { Edit, Terrain, World } from '@/core/world';
import { islandOf, isSeaWater, LAND_MAX, landEditable } from '@/terrain/land';
import { levelSteps } from '@/ui/actions';
import { applyEdit, canApply } from '@/world/world';

export interface LandPlan {
  edits: Edit[];
  world: World;
}

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Columns something of the town stands on or lies on (blocks, floors, edges), and those `near` of them. */
function builtColumns(w: World, near: number): Uint8Array {
  const used = new Uint8Array(SIZE_X * SIZE_Z);
  const mark = (x: number, z: number): void => {
    for (let dz = -near; dz <= near; dz++) for (let dx = -near; dx <= near; dx++) {
      const cx = x + dx, cz = z + dz;
      if (cx >= 0 && cz >= 0 && cx < SIZE_X && cz < SIZE_Z) used[columnIndex(cx, cz)] = 1;
    }
  };
  for (const c of w.blocks.keys()) mark(keyX(c), keyZ(c));
  for (const c of w.floors.keys()) mark(keyX(c), keyZ(c));
  for (const e of w.edges.keys()) mark(keyX(e >> 1), keyZ(e >> 1));
  return used;
}

/** One land edit, applied where it can be: the columns that cannot move are left out (as the land tools do). */
function oneStep(w: World, t: Terrain, up: number[], down: number[]): { edit: Edit; world: World } | null {
  if (up.length === 0 && down.length === 0) return null;
  const e: Edit = { type: 'land', up, down };
  if (!canApply(w, t, e).ok) return null;
  return { edit: e, world: applyEdit(w, t, e) };
}

/** ⛰ More land, a ring all round: every stretch of open sea touching the island's shore rises to a beach. */
export function ringOfLand(w: World, t: Terrain): LandPlan {
  const h = islandOf(w, t);
  const up: number[] = [];
  for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) {
    const i = columnIndex(x, z);
    if (!isSeaWater(h, i) || !landEditable(x, z)) continue;
    if (D4.some(([dx, dz]) => { const nx = x + dx, nz = z + dz; return nx >= 0 && nz >= 0 && nx < SIZE_X && nz < SIZE_Z && h.height[columnIndex(nx, nz)]! > 0; })) up.push(i);
  }
  const s = oneStep(w, t, up, []);
  return s ? { edits: [s.edit], world: s.world } : { edits: [], world: w };
}

/**
 * ⛰ More land, double the land: the sea round the island, nearest the shore first, rises to a beach until the island has twice
 * the ground it had (or the map's edge stops it). One land edit: every column it takes is open sea, one level up.
 */
export function doubleTheLand(w: World, t: Terrain): LandPlan {
  const h = islandOf(w, t), N = SIZE_X * SIZE_Z;
  let land = 0;
  for (let i = 0; i < N; i++) if (h.height[i]! > 0) land++;
  const seen = new Uint8Array(N), queue: number[] = [], up: number[] = [];
  for (let i = 0; i < N; i++) if (h.height[i]! > 0) { seen[i] = 1; queue.push(i); }
  for (let q = 0; q < queue.length && up.length < land; q++) {
    const i = queue[q]!, x = i % SIZE_X, z = (i / SIZE_X) | 0;
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
      const j = columnIndex(nx, nz);
      if (seen[j]) continue;
      seen[j] = 1;
      if (!isSeaWater(h, j) || !landEditable(nx, nz)) continue;
      up.push(j);
      queue.push(j);
      if (up.length >= land) break;
    }
  }
  const s = oneStep(w, t, up, []);
  return s ? { edits: [s.edit], world: s.world } : { edits: [], world: w };
}

/**
 * ✨ Smart terrain: hills, a river and a lake on the free land (two columns clear of anything built), as My World's makes them
 * in its free land. `seed` picks where; Another landscape asks again with the next one.
 */
export function smartTerrain(w: World, t: Terrain, seed: number): LandPlan {
  const h = islandOf(w, t), used = builtColumns(w, 2), N = SIZE_X * SIZE_Z;
  const free = (i: number): boolean => !used[i] && h.height[i]! > 0 && landEditable(i % SIZE_X, (i / SIZE_X) | 0);
  // How far each free column is from the sea or from anything built: hills stand far in, the river runs out to the sea.
  const far = new Int32Array(N).fill(-1);
  const queue: number[] = [];
  for (let i = 0; i < N; i++) if (!free(i)) { far[i] = 0; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!, x = i % SIZE_X, z = (i / SIZE_X) | 0;
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
      const j = columnIndex(nx, nz);
      if (far[j] === -1) { far[j] = far[i]! + 1; queue.push(j); }
    }
  }
  const room = [...Array(N).keys()].filter((i) => far[i]! >= 3);
  if (room.length === 0) return { edits: [], world: w };
  const want = new Map<number, number>();
  const pickAt = (salt: string, n: number, from: number[]): number => from[Math.floor(rand(seed, salt, n) * from.length)]!;
  // Hills: two to four, each a rounded mound one to three levels over the ground, kept inside the free land.
  const hills = 2 + Math.floor(rand(seed, 'hills') * 3);
  const deep = room.filter((i) => far[i]! >= 4);
  for (let k = 0; k < hills; k++) {
    const c = pickAt('hill', k, deep.length ? deep : room), cx = c % SIZE_X, cz = (c / SIZE_X) | 0;
    const r = Math.min(far[c]! - 1, 3 + Math.floor(rand(seed, 'hill-r', k) * 4)), top = 1 + Math.floor(rand(seed, 'hill-h', k) * 3);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx, z = cz + dz, d = Math.hypot(dx, dz) / Math.max(1, r);
      if (d > 1 || x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) continue;
      const i = columnIndex(x, z);
      if (!free(i)) continue;
      const lift = Math.round(top * (1 - d * d) + (hash(seed, 'bump', x, z) % 100) / 400);
      if (lift > 0) want.set(i, Math.min(LAND_MAX, Math.max(want.get(i) ?? 0, h.height[i]! + lift)));
    }
  }
  // A river: from a free column well inland, step by step to the column nearer the sea, down to the water.
  const src = pickAt('river', 0, deep.length ? deep : room);
  for (let i = src, n = 0; n < 200; n++) {
    if (!free(i)) break;
    want.set(i, 0);
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    let next = -1;
    for (const [dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE_X || nz >= SIZE_Z) continue;
      const j = columnIndex(nx, nz);
      if (isSeaWater(h, j)) { next = -2; break; }
      if (!used[j] && far[j]! < far[i]! && (next < 0 || hash(seed, 'meander', j) % 3 === 0)) next = j;
    }
    if (next < 0) break;
    i = next;
  }
  // A lake: a round pond away from the river's start.
  const lakeAt = pickAt('lake', 0, room.filter((i) => Math.hypot((i % SIZE_X) - (src % SIZE_X), ((i / SIZE_X) | 0) - ((src / SIZE_X) | 0)) > 8));
  if (lakeAt !== undefined) {
    const r = Math.min(far[lakeAt]! - 1, 2 + Math.floor(rand(seed, 'lake-r') * 2)), cx = lakeAt % SIZE_X, cz = (lakeAt / SIZE_X) | 0;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const i = columnIndex(cx + dx, cz + dz);
      if (Math.hypot(dx, dz) <= r + 0.3 && free(i)) want.set(i, 0);
    }
  }
  // Each height its own levelling, highest first: the town's Level, all the way.
  const edits: Edit[] = [];
  let world = w;
  const byHeight = new Map<number, number[]>();
  for (const [i, to] of want) if (to !== h.height[i]) byHeight.set(to, [...(byHeight.get(to) ?? []), i]);
  for (const to of [...byHeight.keys()].sort((a, b) => b - a)) {
    const level = levelSteps(world, t, byHeight.get(to)!, to);
    edits.push(...level.edits);
    world = level.world;
  }
  return { edits, world };
}
