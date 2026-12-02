// What goes about the town (minest): a car along its paths and squares, a boat over its water, a balloon or a drone in a
// wide ring above. Pure: a traveller, a step, the town as it is. It never leaves what it may go on, and turns as it goes.

import { CELL_H, columnIndex, DIR4, inColumnBounds, key, SEA_Y, SIZE_Y, type CellKey, type Dir4 } from '@/core/grid';
import type { Terrain, World } from '@/core/world';

export interface Traveller {
  x: number;
  y: number;
  z: number;
  /** Radians: 0 looks south (+z). */
  yaw: number;
  /** How far along the way to `to`, or round its ring. */
  t: number;
  /** Its own 0–1. */
  r: number;
  to: [number, number] | null;
  from: [number, number] | null;
  home: readonly [number, number, number];
  level: number;
}

const SPEED = { drive: 0.85, sail: 0.4, fly: 0.5 } as const;
/** How far from home a boat goes, in cells. */
const REACH = 9;

/** May wheels stand in this cell at that level? */
export function drivable(world: World, terrain: Terrain, taken: ReadonlySet<CellKey>, x: number, y: number, z: number): boolean {
  if (!inColumnBounds(x, z) || y < 1 || y >= SIZE_Y) return false;
  const c = key(x, y, z), f = world.floors.get(c);
  return (f === 'path' || f === 'plaza') && !world.blocks.has(c) && !taken.has(c) && terrain.height[columnIndex(x, z)] === y;
}
export function afloat(world: World, terrain: Terrain, taken: ReadonlySet<CellKey>, x: number, z: number): boolean {
  return inColumnBounds(x, z) && terrain.height[columnIndex(x, z)] === 0 && !world.blocks.has(key(x, 0, z)) && !taken.has(key(x, 0, z));
}
/** A number 0–1 that comes of where it is and how often it has turned. */
const roll = (m: Traveller, n: number): number => {
  const v = Math.sin((m.r + 1) * 91.7 + m.x * 12.9 + m.z * 78.2 + n * 3.3) * 43758.5;
  return v - Math.floor(v);
};

/** One step of `dt` seconds. */
export function stepTraveller(m: Traveller, move: 'drive' | 'sail' | 'fly', dt: number, world: World, terrain: Terrain, taken: ReadonlySet<CellKey>): void {
  if (move === 'sail' && m.level !== 0) return; // a boat set down on land stays there
  if (move === 'fly') {
    // A ring about home, its radius breathing, its height too.
    m.t += dt * SPEED.fly * 0.35;
    const a = m.t + m.r * Math.PI * 2, up = Math.min(1, m.t / 0.9), R = (3.2 + 0.8 * Math.sin(m.t * 0.37 + m.r * 5)) * up * up;
    const nx = m.home[0] + Math.cos(a) * R, nz = m.home[2] + Math.sin(a) * R * 0.8;
    m.yaw = Math.atan2(nx - m.x, nz - m.z);
    m.x = nx;
    m.z = nz;
    m.y = m.home[1] + 3.1 * up + 0.35 * up * Math.sin(m.t * 1.3 + m.r * 9);
    return;
  }
  if (!m.to) {
    const cx = Math.floor(m.x), cz = Math.floor(m.z);
    if (move === 'drive') {
      const ways: [number, number][] = [];
      for (let d = 0 as Dir4; d < 4; d = (d + 1) as Dir4) {
        const x = cx + DIR4[d]![0], z = cz + DIR4[d]![1];
        if (drivable(world, terrain, taken, x, m.level, z)) ways.push([x, z]);
      }
      // Off the road: to the nearest of it, within three cells; nowhere to go, it waits.
      if (ways.length === 0 && !drivable(world, terrain, taken, cx, m.level, cz)) {
        let best: [number, number] | null = null, far = 99;
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (drivable(world, terrain, taken, cx + dx, m.level, cz + dz) && Math.abs(dx) + Math.abs(dz) < far) (best = [cx + dx, cz + dz]), (far = Math.abs(dx) + Math.abs(dz));
        if (best && far <= 1) ways.push(best);
      }
      // Never straight back, unless the road ends.
      const on = ways.filter(([x, z]) => !m.from || x !== m.from[0] || z !== m.from[1]);
      const pick = on.length ? on : ways;
      if (pick.length === 0) return;
      // Straight on more often than not.
      const ahead = m.from ? pick.find(([x, z]) => x - cx === cx - m.from![0] && z - cz === cz - m.from![1]) : undefined;
      const next = ahead && roll(m, 1) < 0.6 ? ahead : pick[Math.floor(roll(m, 2) * pick.length) % pick.length]!;
      m.from = [cx, cz];
      m.to = next;
    } else {
      for (let n = 0; n < 8 && !m.to; n++) {
        const a = roll(m, n) * Math.PI * 2, R = 2 + roll(m, n + 20) * 4, x = Math.floor(m.x + Math.cos(a) * R), z = Math.floor(m.z + Math.sin(a) * R);
        if (Math.hypot(x + 0.5 - m.home[0], z + 0.5 - m.home[2]) > REACH) continue;
        let clear = true;
        for (let k = 0; k <= 12 && clear; k++) clear = afloat(world, terrain, taken, Math.floor(m.x + ((x + 0.5 - m.x) * k) / 12), Math.floor(m.z + ((z + 0.5 - m.z) * k) / 12)) || (k === 0);
        if (clear) m.to = [x, z];
      }
      if (!m.to) {
        m.r = (m.r + 0.137) % 1;
        return;
      }
    }
  }
  const gx = m.to[0] + 0.5, gz = m.to[1] + 0.5, dx = gx - m.x, dz = gz - m.z, dist = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
  const off = ((want - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  m.yaw += off * Math.min(1, dt * (move === 'drive' ? 6 : 1.4));
  const go = SPEED[move] * dt * (Math.abs(off) > 1.2 ? 0.35 : 1);
  if (dist <= go) {
    m.x = gx;
    m.z = gz;
    m.to = null;
  } else {
    m.x += (dx / dist) * go;
    m.z += (dz / dist) * go;
  }
  m.y = move === 'sail' ? SEA_Y : m.level * CELL_H;
}

