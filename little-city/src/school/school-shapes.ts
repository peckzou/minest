// The shapes of the School City's buildings (minest; not part of upstream Little City). Pure data: the preset town
// (scenarios/school-city) builds every school from a shape, and src/school/school-town.ts picks the shape of each school.
//
// A shape is a list of rectangles of columns, [dx, dz, w, d, floors], laid one over the other: a later rectangle wins
// where they overlap, and floors 0 cuts a hole (a courtyard or a gate). Every shape is ONE structure (its columns touch
// edge to edge and share one colour), so the rules see one house: R-S01 wants 9+ columns and a 3-storey part,
// R-S02 2-3 storeys and 4-16 columns, R-S03 one storey and 3-9 columns.

export type Part = readonly [dx: number, dz: number, w: number, d: number, floors: number];

export interface Shape {
  id: string;
  parts: readonly Part[];
  /** Wall colours (palette 0-7) the shape is built in: each school takes one by its position. */
  palette: readonly number[];
}

/** Which way a shape is turned: 0 as drawn, 1 mirrored east-west, 2 mirrored north-south, 3 turned a quarter (x and z swapped). */
export type Variant = 0 | 1 | 2 | 3;

/** The columns of a shape: floors per column, and the bounding box. */
export interface Cells {
  w: number;
  d: number;
  /** floors[dz * w + dx], 0 where there is no building. */
  floors: readonly number[];
}

/** The columns of a shape, turned by `variant`. */
export function shapeCells(shape: Shape, variant: Variant = 0): Cells {
  let w = 0, d = 0;
  for (const [dx, dz, pw, pd] of shape.parts) {
    w = Math.max(w, dx + pw);
    d = Math.max(d, dz + pd);
  }
  const f = new Array<number>(w * d).fill(0);
  for (const [dx, dz, pw, pd, fl] of shape.parts) {
    for (let z = dz; z < dz + pd; z++) for (let x = dx; x < dx + pw; x++) f[z * w + x] = fl;
  }
  if (variant === 0) return { w, d, floors: f };
  const out = new Array<number>(w * d).fill(0);
  if (variant === 3) {
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) out[x * d + z] = f[z * w + x]!;
    return { w: d, d: w, floors: out };
  }
  for (let z = 0; z < d; z++) {
    for (let x = 0; x < w; x++) out[z * w + x] = f[(variant === 2 ? d - 1 - z : z) * w + (variant === 1 ? w - 1 - x : x)]!;
  }
  return { w, d, floors: out };
}

/** The tallest column and the number of columns with a building. */
export function shapeStats(c: Cells): { footprint: number; storeys: number } {
  let footprint = 0, storeys = 0;
  for (const v of c.floors) {
    if (v > 0) footprint++;
    storeys = Math.max(storeys, v);
  }
  return { footprint, storeys };
}

// ── universities: 14 silhouettes, every one 9+ columns and 3+ storeys somewhere ───────────────────────────────────
export const UNIVERSITY_SHAPES: readonly Shape[] = [
  // Harvard Yard: four wings round a 3 x 3 court, a taller house at each corner.
  { id: 'ring', palette: [0, 4, 1], parts: [[0, 0, 5, 5, 3], [1, 1, 3, 3, 0], [0, 0, 1, 1, 4], [4, 0, 1, 1, 4], [0, 4, 1, 1, 4], [4, 4, 1, 1, 4]] },
  // Yale: an L of two wings and a gothic tower in the corner.
  { id: 'gothic-L', palette: [5, 2, 7], parts: [[0, 0, 5, 2, 3], [0, 2, 2, 3, 3], [0, 0, 1, 1, 6]] },
  // Princeton: a court open to the south, a tower at each end of the north range.
  { id: 'court-U', palette: [3, 6, 0], parts: [[0, 0, 5, 2, 3], [0, 2, 1, 2, 3], [4, 2, 1, 2, 3], [0, 0, 1, 1, 5], [4, 0, 1, 1, 5]] },
  // A long hall with a taller middle block and a clock spire on it.
  { id: 'long-hall', palette: [1, 7, 4], parts: [[0, 0, 7, 3, 3], [2, 0, 3, 3, 4], [3, 1, 1, 1, 6]] },
  // Stepped terraces climbing to the east: 2, 3, 4 storeys.
  { id: 'terraces', palette: [2, 5, 3], parts: [[0, 0, 6, 4, 2], [2, 0, 4, 4, 3], [4, 0, 2, 4, 4]] },
  // A 3 x 3 block with a tall tower on one corner (the Boya Tower).
  { id: 'corner-tower', palette: [6, 0, 5], parts: [[0, 0, 3, 3, 3], [0, 0, 1, 1, 6]] },
  // Oxford: two towers at the ends of a lower hall.
  { id: 'twin-towers', palette: [4, 3, 1], parts: [[0, 0, 2, 3, 5], [5, 0, 2, 3, 5], [2, 1, 3, 2, 3]] },
  // Tokyo: a wide low hall with a tall pavilion in the middle.
  { id: 'wide-hall', palette: [7, 2, 6], parts: [[0, 0, 8, 2, 3], [3, 0, 2, 2, 5]] },
  // Durham-style cross plan with a raised crossing.
  { id: 'cross', palette: [0, 6, 2], parts: [[1, 0, 3, 5, 3], [0, 1, 5, 3, 3], [1, 1, 3, 3, 4], [2, 2, 1, 1, 6]] },
  // A T: a long north range and a deeper stem.
  { id: 'tee', palette: [5, 1, 4], parts: [[0, 0, 7, 2, 3], [2, 2, 3, 3, 4]] },
  // MIT: a great dome (a 2 x 2 drum rising from a 4 x 4 hall) and a 5-floor clock tower on the corner.
  { id: 'dome-clock', palette: [0, 7, 3], parts: [[0, 0, 4, 4, 3], [1, 1, 2, 2, 5], [4, 0, 1, 1, 5]] },
  // Two blocks shifted against each other, 3 and 4 storeys.
  { id: 's-step', palette: [3, 4, 6], parts: [[0, 0, 4, 2, 3], [2, 2, 4, 2, 4]] },
  // Stanford: a block, a long one-storey arcade wing, and a tall tower at the corner (Hoover Tower).
  { id: 'arcade-tower', palette: [2, 7, 5], parts: [[0, 0, 3, 3, 3], [3, 1, 5, 1, 1], [2, 2, 1, 1, 7]] },
  // Cambridge: a college hall with a tall gabled chapel beside it.
  { id: 'hall-chapel', palette: [6, 1, 4], parts: [[0, 0, 4, 4, 3], [4, 1, 3, 2, 4], [6, 1, 1, 2, 5]] },
];

// ── high schools: 6 silhouettes, 2-3 storeys, 4-16 columns (a 3-storey part only in a building of 8 columns or fewer,
// else R-S01 would make it a university), at most 3 deep ───────────────────────────────────────
export const HIGH_SHAPES: readonly Shape[] = [
  { id: 'bar', palette: [1, 5, 3], parts: [[0, 0, 4, 2, 2]] },
  { id: 'L', palette: [2, 6, 4], parts: [[0, 0, 4, 1, 2], [0, 1, 2, 2, 2], [0, 0, 1, 1, 3]] },
  { id: 'T', palette: [4, 0, 7], parts: [[0, 0, 5, 1, 2], [2, 1, 1, 2, 2], [2, 2, 1, 1, 3]] },
  { id: 'end-wing', palette: [5, 3, 1], parts: [[0, 0, 2, 2, 3], [2, 0, 2, 2, 2]] },
  { id: 'two-level', palette: [7, 2, 6], parts: [[0, 0, 6, 2, 1], [2, 0, 3, 2, 2]] },
  { id: 'court-U', palette: [3, 4, 0], parts: [[0, 0, 5, 2, 2], [0, 2, 1, 1, 2], [4, 2, 1, 1, 2]] },
];

// ── primary schools: 7 silhouettes, one storey, 3-9 columns ──────────────────────────────────────────────────────
export const PRIMARY_SHAPES: readonly Shape[] = [
  { id: 'bar', palette: [3, 6, 1], parts: [[0, 0, 3, 1, 1]] },
  { id: 'long-bar', palette: [6, 2, 5], parts: [[0, 0, 4, 2, 1]] },
  { id: 'L', palette: [1, 4, 7], parts: [[0, 0, 3, 1, 1], [0, 1, 1, 2, 1]] },
  { id: 'T', palette: [5, 0, 3], parts: [[0, 0, 3, 1, 1], [1, 1, 1, 2, 1]] },
  { id: 'square', palette: [4, 7, 2], parts: [[0, 0, 2, 2, 1]] },
  { id: 'notch', palette: [0, 3, 6], parts: [[0, 0, 3, 2, 1], [1, 1, 1, 1, 0]] },
  { id: 'zigzag', palette: [7, 1, 5], parts: [[0, 0, 3, 1, 1], [2, 1, 2, 1, 1]] },
];

export const KINDER_SHAPE: Shape = { id: 'kinder', palette: [3], parts: [[0, 0, 1, 2, 1]] };
/** The chapel: a 3 x 2 house of 2 storeys (the tower beside it is placed by the scenario). */
export const CHAPEL_SHAPE: Shape = { id: 'chapel', palette: [6], parts: [[0, 0, 3, 2, 2]] };
export const LIGHTHOUSE_SHAPE: Shape = { id: 'lighthouse', palette: [0], parts: [[0, 0, 1, 1, 5]] };

export const SHAPES: readonly Shape[] = [...UNIVERSITY_SHAPES, ...HIGH_SHAPES, ...PRIMARY_SHAPES, KINDER_SHAPE, CHAPEL_SHAPE, LIGHTHOUSE_SHAPE];

const BY_ID = new Map<string, Shape>();
for (const s of [...UNIVERSITY_SHAPES, ...HIGH_SHAPES, ...PRIMARY_SHAPES]) BY_ID.set(s.id, s);

/** A shape by id within one kind's list ('L' and 'bar' exist for both high and primary schools). */
export function shapeIn(list: readonly Shape[], id: string): Shape {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`no shape '${id}'`);
  return s;
}
