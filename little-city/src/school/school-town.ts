// Where each school stands in the School City's town (minest; not upstream Little City). Pure data: the preset
// town (scenarios/school-city) builds every building from these slots, and the skills panel reads the same slots
// to say which building is which school. The assignment is by order: the n-th school of a kind (the order of
// SCHOOLS in ./schools.ts) gets the n-th slot of that kind, universities row by row from the north-west, high and
// primary schools row by row, left to right. Columns are the 84-column map's, on the island of seed 100.

import { SCHOOLS, type School, type SchoolKind } from './schools';

export interface Slot {
  /** North-west column of the building. */
  x: number;
  z: number;
  /** Footprint in columns. */
  w: number;
  d: number;
  floors: number;
  /** A palette colour 0-7. */
  color: number;
  /** Schools with a fenced yard: which way the yard lies from the street (S: south of the street, N: north). */
  yard?: 'N' | 'S';
}

/** The street (z) a school row faces, and the avenue column that cuts through the town. */
export const AVENUE_X = 37;
export const MAIN_STREET_Z = 26;

// ── universities: 4 rows of 10, two rows to a walk ─────────────────────────
const UNI_ROWS = [28, 32, 37, 41] as const;
const UNI_COLUMNS = [17, 21, 25, 29, 33, 39, 43, 47, 51, 55] as const;
export const UNI_WALKS = [31, 40] as const;

export const UNI_SLOTS: readonly Slot[] = UNI_ROWS.flatMap((z, r) =>
  UNI_COLUMNS.map((x, c): Slot => ({ x, z, w: 3, d: 3, floors: 3 + ((r + c) % 2), color: (r * 3 + c * 5) % 8 })),
);

// ── high and primary schools: two double rows around two streets ────────────
// A double row has a street (z0) with schools south of it (yard to the south) and north of it (yard to the north).
export const K12_STREETS = [51, 63] as const;

interface RowPlan {
  z0: number;
  side: 'N' | 'S';
  /** Pieces in order: h = high school (3 × 2, 2 storeys), p = primary school (2 × 2, 1 storey). */
  pieces: string;
  /** Where each stretch of the row starts (the avenue's gap lies between the stretches), and the width of each school's lot. */
  starts: readonly number[];
  pitch: { h: number; p: number };
  /** How many pieces go in each stretch. */
  split: readonly number[];
}

const ROWS: readonly RowPlan[] = [
  { z0: 51, side: 'S', pieces: 'hhphhppp', starts: [22, 40], split: [3, 5], pitch: { h: 6, p: 5 } },
  { z0: 51, side: 'N', pieces: 'hhphhppp', starts: [22, 40], split: [3, 5], pitch: { h: 6, p: 5 } },
  { z0: 63, side: 'S', pieces: 'hhhhppp', starts: [28, 40], split: [1, 6], pitch: { h: 5, p: 4 } },
  { z0: 63, side: 'N', pieces: 'hhhppp' + 'p', starts: [28, 40], split: [1, 6], pitch: { h: 5, p: 4 } },
];

function layRow(row: RowPlan): { high: Slot[]; primary: Slot[] } {
  const high: Slot[] = [];
  const primary: Slot[] = [];
  let i = 0;
  row.split.forEach((count, stretch) => {
    let x = row.starts[stretch]!;
    for (let n = 0; n < count; n++, i++) {
      const kind = row.pieces[i]!;
      const w = kind === 'h' ? 3 : 2;
      // South: the house is just south of the street; north: just north of it.
      const z = row.side === 'S' ? row.z0 + 1 : row.z0 - 2;
      const slot: Slot = { x, z, w, d: 2, floors: kind === 'h' ? 2 : 1, color: (x + z) % 8, yard: row.side };
      (kind === 'h' ? high : primary).push(slot);
      x += kind === 'h' ? row.pitch.h : row.pitch.p;
    }
  });
  return { high, primary };
}

const LAID = ROWS.map(layRow);
export const HIGH_SLOTS: readonly Slot[] = LAID.flatMap((r) => r.high);
export const PRIMARY_SLOTS: readonly Slot[] = LAID.flatMap((r) => r.primary);

// ── the rest ────────────────────────────────────────────────────────────────
export const NORTH_STREET_Z = 19;
/** The kindergarten (1 × 2, one storey) on the north street, with trees beside it. */
export const KINDER_SLOT: Slot = { x: 43, z: 20, w: 1, d: 2, floors: 1, color: 3, yard: 'S' };
export const KINDER_TREES: readonly (readonly [number, number])[] = [[46, 22], [46, 24]];
/** The music school: a chapel, a 3 × 2 house with a 4-storey tower beside it. */
export const CHAPEL_SLOT: Slot = { x: 26, z: 20, w: 3, d: 2, floors: 2, color: 6 };
export const CHAPEL_TOWER = { x: 29, z: 20, floors: 4 } as const;
/** The sea school: a lighthouse on the east shore. */
export const LIGHTHOUSE_SLOT: Slot = { x: 62, z: 38, w: 1, d: 1, floors: 5, color: 0 };

const SLOTS: Record<SchoolKind, readonly Slot[]> = {
  university: UNI_SLOTS,
  'high-school': HIGH_SLOTS,
  'primary-school': PRIMARY_SLOTS,
  kindergarten: [KINDER_SLOT],
  chapel: [CHAPEL_SLOT],
  lighthouse: [LIGHTHOUSE_SLOT],
};

/** The slot of a school's building, or undefined if there is no slot for it. */
export function slotOf(s: School): Slot | undefined {
  const same = SCHOOLS.filter((x) => x.kind === s.kind);
  return SLOTS[s.kind][same.indexOf(s)];
}

/** The school a slot stands for (the other way round). */
export function schoolAt(kind: SchoolKind, index: number): School | undefined {
  return SCHOOLS.filter((x) => x.kind === kind)[index];
}

/** The middle of a building in map columns plus the level to look at, for the camera. */
export function centerOf(slot: Slot): { x: number; y: number; z: number } {
  return { x: slot.x + slot.w / 2, y: 1 + slot.floors / 2, z: slot.z + slot.d / 2 };
}
