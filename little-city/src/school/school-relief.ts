// The ground of the School City (minest; not part of upstream Little City): hills, a mountain, valleys and terraces
// instead of a flat plain. Pure numbers on the 150 x 150 columns: from the island's own heights, the streets' zone and the
// town's flat lots it works out the height every column should have. The scenario then raises and digs the land to it, a
// level at a time (scenarios/school-city).
//
//   1. A smooth height field: a broad plain at level 3, a mountain in the north-west, low hills and valleys of one level
//      with long gentle faces (few steps, so few ink outlines and retaining walls).
//   2. Near the sea it falls to the shore (a column beside open water is at most 2 high), so no cliff meets the beach.
//   3. Every flat lot (a building with its yard, a bay of a school mall) is levelled to one height, the field's mean there.
//   4. Between lots the ground is eased so that no two neighbouring columns differ by more than one level: every street
//      can climb it by single steps (J17 carves the stairs), and nothing needs a ramp.

import type { Rect } from './school-town';

export interface ReliefInput {
  size: number;
  area: Rect;
  /** The island's own height of every column (0 = water). */
  natural: ArrayLike<number>;
  /** 1 where open water may be raised to land (lots and streets). */
  zone: ArrayLike<number>;
  /** 1 where a pond or cove stays water. */
  water: ArrayLike<number>;
  lots: readonly Rect[];
  /** Small lots levelled to the highest level of the whole field (a summit for the observatory). */
  tops?: readonly Rect[];
}

/** [x, z, height, radius]: a smooth hill (a negative height is a valley). */
const BUMPS: readonly (readonly [number, number, number, number])[] = [
  [24, 44, 5.6, 22],   // the mountain in the north-west
  [122, 50, 0.7, 28],  // a long hill in the north-east
  [50, 93, 0.7, 20],   // a hill between the two bands of campuses, west
  [112, 92, 0.8, 20],  // and east
  [30, 128, 1.0, 24],  // the south-west headland
  [126, 126, 1.0, 24], // the south-east headland
  [76, 100, -0.45, 28],   // a valley along the avenue in the south
  [76, 78, -0.4, 20],  // and a smaller one by the campuses
  [140, 60, 0.8, 12],  // the headland of the lighthouse
];

/** The designed height before lots and slopes: a real number, 1 or more. */
export function field(x: number, z: number): number {
  let h = 2.9 + 0.2 * Math.sin(x / 30 + 1) * Math.cos(z / 26);
  for (const [bx, bz, amp, r] of BUMPS) {
    const d2 = (x - bx) ** 2 + (z - bz) ** 2;
    h += amp * Math.exp(-d2 / (2 * (r / 2) ** 2));
  }
  return Math.max(1, h);
}

/**
 * The height every column of the town block (and a margin) should have, or -1 where it stays as it is.
 * Water outside the zone stays water. Lots are flat. Neighbouring land columns differ by at most one level.
 */
export function designRelief(inp: ReliefInput): Int8Array {
  const { size, area, natural, zone, water } = inp;
  const M = 12;
  const x0 = Math.max(5, area.x0 - M), x1 = Math.min(size - 6, area.x1 + M), z0 = Math.max(5, area.z0 - M), z1 = Math.min(size - 6, area.z1 + M);
  const at = (x: number, z: number): number => x + z * size;
  const inRegion = (x: number, z: number): boolean => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const T = new Int8Array(size * size).fill(-1);
  const isLand = new Uint8Array(size * size);   // land in the result
  const locked = new Uint8Array(size * size);

  // Which columns are land at the end: the island's land plus the zone's raised water, minus ponds.
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = at(x, z);
      if (water[i]) continue;
      if (natural[i]! >= 1 || (inRegion(x, z) && zone[i])) isLand[i] = 1;
    }
  }
  // Distance from the water that stays water (4 directions).
  const dist = new Int16Array(size * size).fill(99);
  const queue: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (!isLand[i]) {
      dist[i] = 0;
      queue.push(i);
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!;
    const x = i % size, z = (i / size) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= size || nz >= size) continue;
      const n = at(nx, nz);
      if (dist[n]! > dist[i]! + 1) {
        dist[n] = dist[i]! + 1;
        queue.push(n);
      }
    }
  }

  // The field, faded into the island's own ground at the margin of the block, and kept low near the sea.
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = at(x, z);
      if (!isLand[i]) {
        T[i] = 0;
        continue;
      }
      const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
      const w = Math.min(1, edge / M);
      const own = Math.max(1, natural[i]!);
      let h = own * (1 - w) + field(x, z) * w;
      h = Math.min(h, 1 + dist[i]!);
      T[i] = Math.max(1, Math.round(h));
    }
  }
  let peak = 1;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (isLand[at(x, z)]) peak = Math.max(peak, T[at(x, z)]!);
  for (const r of inp.tops ?? []) {
    for (let z = r.z0; z <= r.z1; z++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (!inRegion(x, z) || !isLand[at(x, z)]) continue;
        T[at(x, z)] = peak;
        locked[at(x, z)] = 1;
      }
    }
  }
  // Every lot to one level (the mean of the field over it), and locked there.
  for (const r of inp.lots) {
    let sum = 0, n = 0, cap = 99;
    for (let z = r.z0; z <= r.z1; z++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (!inRegion(x, z) || !isLand[at(x, z)]) continue;
        sum += T[at(x, z)]!;
        n++;
        cap = Math.min(cap, dist[at(x, z)]!);
      }
    }
    if (n === 0) continue;
    const level = Math.max(1, Math.min(Math.round(sum / n), cap, 9));
    for (let z = r.z0; z <= r.z1; z++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (!inRegion(x, z) || !isLand[at(x, z)]) continue;
        T[at(x, z)] = level;
        locked[at(x, z)] = 1;
      }
    }
  }
  // Ease the free land so that neighbours differ by at most one level (the lots stay as they are).
  let converged = false;
  for (let pass = 0; pass < 300; pass++) {
    let changed = false;
    for (let k = 0; k < 2; k++) {
      for (let zi = z0; zi <= z1; zi++) {
        for (let xi = x0; xi <= x1; xi++) {
          const x = k === 0 ? xi : x0 + x1 - xi, z = k === 0 ? zi : z0 + z1 - zi;
          const i = at(x, z);
          if (!isLand[i] || locked[i]) continue;
          let lo = 1, hi = 99;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const nx = x + dx, nz = z + dz;
            if (!inRegion(nx, nz) || !isLand[at(nx, nz)]) continue;
            const t = T[at(nx, nz)]!;
            lo = Math.max(lo, t - 1);
            hi = Math.min(hi, t + 1);
          }
          const want = Math.min(Math.max(T[i]!, lo), Math.max(hi, 1));
          if (want !== T[i]) {
            T[i] = want;
            changed = true;
          }
        }
      }
    }
    if (!changed) {
      converged = true;
      break;
    }
  }
  if (!converged) throw new Error('school-relief: the ground did not ease to single steps in 300 passes');
  return T;
}
