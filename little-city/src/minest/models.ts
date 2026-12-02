// The little city's versions of the Magical Backpack's models (minest; made by tools/little-city/backpack-models.cjs, the
// format is there). Pure but for the fetch: a packed model in, the town's MeshData out — so a model is drawn, inked,
// hatched, coated and lit by exactly what draws the town.

import { hashString } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { EDGE_FAR, PATTERN, type MeshData, type PatternId } from '@/gen/mesh';

export type ModelKind = 'object' | 'building' | 'diorama' | 'subisland' | 'world' | 'center' | 'fixture';

/** One of index.json's list: d is its size, its longest side 1. */
export interface ModelInfo {
  id: string;
  k: ModelKind;
  n: string;
  s: string;
  c: string;
  d: readonly [number, number, number];
  /** A wheel of sails: its first part, its axis (0 x, 2 z), its hub (the middle at x = z = 0, the foot at y = 0). */
  w?: readonly [number, 0 | 2, number, number, number];
}

/** A model as the town draws it: the body, and the wheel about its own hub where there is one. */
export interface Model {
  body: MeshData;
  wheel: MeshData | null;
}

/** How wide a kind stands in the town, in cells, and how tall it may be, in world units. */
const WIDE: Readonly<Record<ModelKind, readonly [number, number]>> = { object: [0.86, 1.3], fixture: [0.86, 1.3], building: [3.2, 6.5], diorama: [2.8, 3], subisland: [3.8, 4.5], world: [4.6, 5.5], center: [4.6, 6] };

/** World units per unit of a model (its longest side is 1), at scale 1. */
export function modelScale(m: Pick<ModelInfo, 'k' | 'd'>): number {
  const [wide, tall] = WIDE[m.k] ?? WIDE.object;
  return Math.min(wide / Math.max(m.d[0], m.d[2], 0.05), tall / Math.max(m.d[1], 0.05));
}
/** Its footprint in cells, at a scale and a quarter turn. */
export function modelCells(m: Pick<ModelInfo, 'k' | 'd'>, scale: number, turn: number): [number, number] {
  const k = modelScale(m) * scale, n = (v: number): number => Math.max(1, Math.ceil(v * k - 0.2));
  return turn % 2 ? [n(m.d[2]), n(m.d[0])] : [n(m.d[0]), n(m.d[2])];
}

/** Reads a packed model: its middle at x = z = 0, its foot at y = 0, its longest side 1. Throws on one that is not whole. */
export function readModel(buf: ArrayBuffer, id: string, crease = 0.8): MeshData & { parts: number[] } {
  const b = new DataView(buf), nv = b.getUint16(0, true), nt = b.getUint16(2, true), np = b.getUint8(4);
  if (buf.byteLength !== 6 + nv * 3 + np * 6 + nt * 6 || nt === 0) throw new Error(`model ${id}: not whole`);
  const at = (v: number, k: number): number => b.getUint8(6 + v * 3 + k) / 255;
  const hi = [0, 0, 0];
  for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) hi[k] = Math.max(hi[k]!, at(v, k));
  const position = new Float32Array(nt * 9), normal = new Float32Array(nt * 9), color = new Uint8Array(nt * 9), pattern = new Uint8Array(nt * 3), inkId = new Uint16Array(nt * 3), sway = new Float32Array(nt * 3);
  const parts: number[] = [];
  let p = 6 + nv * 3, i = p + np * 6, t0 = 0;
  for (let part = 0; part < np; part++, p += 6) {
    const rgb = [b.getUint8(p), b.getUint8(p + 1), b.getUint8(p + 2)], pat = b.getUint8(p + 3), n = b.getUint16(p + 4, true), ink = 1 + ((hashString(`${id}:${part}`) >>> 0) % 65534);
    parts.push(t0);
    const face: [number, number, number][] = [], ids: number[] = [], around = new Map<number, number[]>();
    for (let t = 0; t < n; t++) {
      const v = [0, 1, 2].map((k) => b.getUint16(i + (t * 3 + k) * 2, true));
      if (v.some((x) => x >= nv)) throw new Error(`model ${id}: a corner that is not there`);
      const q = v.map((x) => [at(x, 0) - hi[0]! / 2, at(x, 1), at(x, 2) - hi[2]! / 2] as const);
      const ux = q[1]![0] - q[0]![0], uy = q[1]![1] - q[0]![1], uz = q[1]![2] - q[0]![2], wx = q[2]![0] - q[0]![0], wy = q[2]![1] - q[0]![1], wz = q[2]![2] - q[0]![2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, len = Math.hypot(nx, ny, nz) || 1;
      face.push([nx / len, ny / len, nz / len]);
      for (let k = 0; k < 3; k++) {
        const o = (t0 + t) * 9 + k * 3;
        position.set(q[k]!, o);
        color.set(rgb, o);
        pattern[(t0 + t) * 3 + k] = pat;
        inkId[(t0 + t) * 3 + k] = ink;
        ids.push(v[k]!);
        const list = around.get(v[k]!);
        if (list) list.push(t);
        else around.set(v[k]!, [t]);
      }
    }
    // A round thing is shaded round: a corner takes the mean of the faces about it that turn less than the crease.
    for (let t = 0; t < n; t++) {
      for (let k = 0; k < 3; k++) {
        const f = face[t]!;
        let x = 0, y = 0, z = 0;
        for (const other of around.get(ids[t * 3 + k]!)!) {
          const g = face[other]!;
          if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < crease) continue;
          x += g[0];
          y += g[1];
          z += g[2];
        }
        const len = Math.hypot(x, y, z) || 1;
        normal.set([x / len, y / len, z / len], (t0 + t) * 9 + k * 3);
      }
    }
    // What the town's wind reaches: foliage from its foot up, cloth from where it hangs.
    if (pat === PATTERN.leaves || pat === PATTERN.cloth) {
      let lo = 9, up = -9;
      for (let k = t0 * 9 + 1; k < (t0 + n) * 9; k += 3) {
        lo = Math.min(lo, position[k]!);
        up = Math.max(up, position[k]!);
      }
      for (let k = t0 * 3; k < (t0 + n) * 3; k++) {
        const u = (position[k * 3 + 1]! - lo) / Math.max(0.01, up - lo);
        sway[k] = pat === PATTERN.leaves ? 0.12 + 0.5 * u : 0.15 + 0.55 * (1 - u);
      }
    }
    i += n * 6;
    t0 += n;
  }
  if (t0 !== nt) throw new Error(`model ${id}: its parts do not add up`);
  return { position, normal, color, pattern, inkId, edge: new Float32Array(nt * 3).fill(EDGE_FAR), sway, parts };
}

/** Triangles `from` to `to` of a mesh. */
function slice(m: MeshData, from: number, to: number): MeshData {
  const v = (a: Float32Array): Float32Array => a.slice(from * 9, to * 9);
  return { position: v(m.position), normal: v(m.normal), color: m.color.slice(from * 9, to * 9), pattern: m.pattern.slice(from * 3, to * 3), inkId: m.inkId.slice(from * 3, to * 3), edge: m.edge.slice(from * 3, to * 3), sway: m.sway.slice(from * 3, to * 3) };
}

/** A packed model as the town draws it; `air`: it hangs in the air, so it throws no ground shade and moves for nothing. */
export function modelOf(buf: ArrayBuffer, info: Pick<ModelInfo, 'id' | 'w'>, air = false): Model {
  const all = readModel(buf, info.id), n = all.position.length / 9;
  if (air) for (let i = 0; i < all.pattern.length; i++) all.pattern[i] = airborne(all.pattern[i]! as PatternId);
  if (!info.w || all.parts[info.w[0]] === undefined) return { body: all, wheel: null };
  const at = all.parts[info.w[0]]!, wheel = slice(all, at, n);
  for (let i = 0; i < wheel.position.length; i += 3) for (let k = 0; k < 3; k++) wheel.position[i + k] = wheel.position[i + k]! - (info.w[2 + k] as number);
  return { body: slice(all, 0, at), wheel };
}
