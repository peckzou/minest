// Curved streets for the School City (minest; not part of upstream Little City). Pure geometry on columns: a street
// is a list of waypoints, drawn as a smooth curve (Catmull-Rom) and cut into cells that touch edge to edge.

export type Pt = readonly [x: number, z: number];

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number): number =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

/**
 * The cells under a smooth curve through the waypoints, in order, with no repeats, every cell touching the one
 * before it by an edge. The curve passes through every waypoint, so a waypoint's own cell is always in the list.
 */
export function curveCells(points: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  const seen = new Set<number>();
  let lx = NaN, lz = NaN;
  const add = (x: number, z: number): void => {
    const k = x + z * 1024;
    if (seen.has(k)) return;
    seen.add(k);
    out.push([x, z]);
  };
  const visit = (px: number, pz: number): void => {
    const cx = Math.round(px), cz = Math.round(pz);
    if (cx === lx && cz === lz) return;
    if (!Number.isNaN(lx) && cx !== lx && cz !== lz) add(cx, lz);
    add(cx, cz);
    lx = cx;
    lz = cz;
  };
  for (let i = 0; i + 1 < points.length; i++) {
    const p0 = points[Math.max(0, i - 1)]!, p1 = points[i]!, p2 = points[i + 1]!, p3 = points[Math.min(points.length - 1, i + 2)]!;
    const steps = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 3));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      visit(catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t));
    }
  }
  return out;
}

/** A street two cells wide: every cell and the one beside it (east for a street that runs north-south, south for one that runs east-west). */
export function widen(cells: readonly Pt[], side: 'x' | 'z'): Pt[] {
  const out: Pt[] = [];
  const seen = new Set<number>();
  for (const [x, z] of cells) {
    for (const [px, pz] of [[x, z], side === 'x' ? [x + 1, z] : [x, z + 1]] as const) {
      const k = px + pz * 1024;
      if (!seen.has(k)) {
        seen.add(k);
        out.push([px, pz]);
      }
    }
  }
  return out;
}

/** The shortest walk (4 directions) from a cell to the nearest cell that `goal` accepts, around the cells `blocked` refuses; [] if there is none. */
export function route(
  from: Pt,
  goal: (x: number, z: number) => boolean,
  blocked: (x: number, z: number) => boolean,
  bounds: { x0: number; z0: number; x1: number; z1: number },
): Pt[] {
  const w = bounds.x1 - bounds.x0 + 1;
  const idx = (x: number, z: number): number => x - bounds.x0 + (z - bounds.z0) * w;
  const prev = new Map<number, number>();
  const queue: Pt[] = [from];
  prev.set(idx(from[0], from[1]), -1);
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head]!;
    if (goal(x, z)) {
      const path: Pt[] = [];
      let i = idx(x, z);
      while (i !== -1) {
        path.push([bounds.x0 + (i % w), bounds.z0 + Math.floor(i / w)]);
        i = prev.get(i)!;
      }
      return path.reverse();
    }
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < bounds.x0 || nz < bounds.z0 || nx > bounds.x1 || nz > bounds.z1) continue;
      const k = idx(nx, nz);
      if (prev.has(k) || (blocked(nx, nz) && !goal(nx, nz))) continue;
      prev.set(k, idx(x, z));
      queue.push([nx, nz]);
    }
  }
  return [];
}
