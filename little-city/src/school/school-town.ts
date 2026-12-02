// Where each school stands in the School City's town (minest; not upstream Little City). Pure data: the preset
// town (scenarios/school-city) builds every building from these slots, and the skills panel reads the same slots
// to say which building is which school. The assignment is by order: the n-th school of a kind (the order of
// SCHOOLS in ./schools.ts) gets the n-th slot of that kind, universities campus by campus from the north-west, high and
// primary schools row by row, left to right. Columns are the 150-column map's, on the island of seed 100 (see TOWN_AREA).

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
export const AVENUE_X = 76;
export const MAIN_STREET_Z = 57;

/**
 * The town's block: everything (slots, streets, yards, green) lies inside it, and the scenario levels the ground in it.
 * The 84-column town's block was x 14-70, z 8-70 (57 × 63 = 3591 columns for 73 schools, 49 a school); this one is
 * 129 × 89 = 11481 columns, 157 a school, 3.2 times as much room for each school.
 */
export const TOWN_AREA = { x0: 14, x1: 142, z0: 36, z1: 124 } as const;
/** The block of the 84-column town, in columns a school, for the tests' "at least 3 times the room". */
export const OLD_COLUMNS_PER_SCHOOL = (57 * 63) / 73;
/** The least gap, in columns, between two school buildings. */
export const MIN_GAP = 4;

// ── universities: 4 campuses of 10 ──────────────────────────────────────────
// A campus is two rows of five 3 × 3 buildings (6 columns between neighbours) round a green quad with a walk through it.
// Campuses lie in two bands (north and south of the campus street between them), west and east of the avenue.
// Order: the north-west campus (north row, then south row, west to east), north-east, south-west, south-east.
const UNI_BAY = 9;
/** North-west column of each campus' first building, and of the two bands' north rows. */
export const UNI_CAMPUS_X = [31, 83] as const;
const UNI_BAND_Z = [61, 79] as const;
const UNI_ROW_GAP = 9;
/** The walks through the quads (z), and the streets round the campuses (the main street, between the bands, and south of them). */
export const UNI_WALKS = [66, 84] as const;
export const UNI_STREETS = [75, 93] as const;

export const UNI_SLOTS: readonly Slot[] = UNI_BAND_Z.flatMap((bandZ, band) =>
  UNI_CAMPUS_X.flatMap((cx, side) =>
    [0, 1].flatMap((row) =>
      [0, 1, 2, 3, 4].map((c): Slot => {
        const r = band * 2 + row;
        return { x: cx + c * UNI_BAY, z: bandZ + row * UNI_ROW_GAP, w: 3, d: 3, floors: 3 + ((r + c + side) % 2), color: (r * 3 + c * 5 + side) % 8 };
      }),
    ),
  ),
);

// ── high and primary schools: two double rows around two streets ────────────
// A double row has a street (its north walk is z0) with schools south of it (yard to the south) and north of it (yard to the north).
export const K12_STREETS = [99, 114] as const;

interface RowPlan {
  z0: number;
  side: 'N' | 'S';
  /** Pieces in order: h = high school (3 × 2, 2 storeys), p = primary school (2 × 2, 1 storey). */
  pieces: string;
  /** How many pieces go in each stretch: the first ends 5 columns west of the avenue, the second starts 5 east of it. */
  split: readonly number[];
}

const ROWS: readonly RowPlan[] = [
  { z0: 99, side: 'S', pieces: 'hhphhppp', split: [4, 4] },
  { z0: 99, side: 'N', pieces: 'hhphhppp', split: [4, 4] },
  { z0: 114, side: 'S', pieces: 'hhhhppp', split: [4, 3] },
  { z0: 114, side: 'N', pieces: 'hhhppp' + 'p', split: [3, 4] },
];
/** From one school to the next: lot of the building (3 or 2 wide) plus 6 columns. */
const PITCH = { h: 9, p: 8 } as const;

function layRow(row: RowPlan): { high: Slot[]; primary: Slot[] } {
  const high: Slot[] = [];
  const primary: Slot[] = [];
  let i = 0;
  row.split.forEach((count, stretch) => {
    const kinds = [...row.pieces.slice(i, i + count)] as ('h' | 'p')[];
    const widths = kinds.map((k) => (k === 'h' ? 3 : 2));
    // West stretch: its last building ends 5 columns before the avenue. East stretch: its first begins 5 after it.
    const run = kinds.slice(0, -1).reduce((n, k) => n + PITCH[k], 0);
    let x = stretch === 0 ? AVENUE_X - 5 - widths[widths.length - 1]! - run : AVENUE_X + 6;
    kinds.forEach((kind, n) => {
      const w = widths[n]!;
      // A street is a mall 4 columns wide (z0 .. z0 + 3: a walk on each side, lawn and trees between): the schools of
      // the south side stand just south of it, the schools of the north side just north of it.
      const z = row.side === 'S' ? row.z0 + 4 : row.z0 - 2;
      const slot: Slot = { x, z, w, d: 2, floors: kind === 'h' ? 2 : 1, color: (x + z) % 8, yard: row.side };
      (kind === 'h' ? high : primary).push(slot);
      x += PITCH[kind];
    });
    i += count;
  });
  return { high, primary };
}

const LAID = ROWS.map(layRow);
export const HIGH_SLOTS: readonly Slot[] = LAID.flatMap((r) => r.high);
export const PRIMARY_SLOTS: readonly Slot[] = LAID.flatMap((r) => r.primary);

// ── the rest ────────────────────────────────────────────────────────────────
export const NORTH_STREET_Z = 42;
/** The plaza round the fountain where the avenue meets the main street: x AVENUE_X - 4 .. + 4, z from here to the main street. */
export const PLAZA_Z0 = 47;
/** The kindergarten (1 × 2, one storey) on the north street, with trees beside it. */
export const KINDER_SLOT: Slot = { x: 92, z: 43, w: 1, d: 2, floors: 1, color: 3, yard: 'S' };
export const KINDER_TREES: readonly (readonly [number, number])[] = [[95, 45], [95, 47], [97, 46]];
/** The music school: a chapel, a 3 × 2 house with a 4-storey tower beside it. */
export const CHAPEL_SLOT: Slot = { x: 56, z: 43, w: 3, d: 2, floors: 2, color: 6 };
export const CHAPEL_TOWER = { x: 59, z: 43, floors: 4 } as const;
/** The sea school: a lighthouse on the east shore, at the end of the campus street between the bands. */
export const LIGHTHOUSE_SLOT: Slot = { x: 139, z: 75, w: 1, d: 1, floors: 5, color: 0 };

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
