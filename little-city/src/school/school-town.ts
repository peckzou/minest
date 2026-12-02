// Where each school stands in the School City's town (minest; not upstream Little City). Pure data: the preset
// town (scenarios/school-city) builds every building from these slots, and the skills panel reads the same slots
// to say which building is which school. The assignment is by order: the n-th school of a kind (the order of
// SCHOOLS in ./schools.ts) gets the n-th slot of that kind. Columns are the 150-column map's, on the island of seed 100.
//
// The town is not on a grid. Every school has a shape (./school-shapes.ts: L, U, ring, dome, tower, ...), the four
// campuses are two rows of five that follow a wavy line, the school malls bend from bay to bay, and the streets are
// curves (./school-roads.ts). A slot's x, z, w, d is the bounding box of everything built for the school.

import { SCHOOLS, type School, type SchoolKind } from './schools';
import type { Pt } from './school-roads';
import {
  CHAPEL_SHAPE, HIGH_SHAPES, KINDER_SHAPE, LIGHTHOUSE_SHAPE, PRIMARY_SHAPES, shapeCells, shapeIn, shapeStats, UNIVERSITY_SHAPES,
  type Cells, type Shape, type Variant,
} from './school-shapes';

export interface Slot {
  /** North-west column of the building's bounding box. */
  x: number;
  z: number;
  /** Bounding box in columns. */
  w: number;
  d: number;
  /** The tallest column's floors. */
  floors: number;
  /** A palette colour 0-7. */
  color: number;
  /** Schools with a fenced yard: which way the yard lies from the street (S: south of the street, N: north). */
  yard?: 'N' | 'S';
  /** The shape's id (./school-shapes.ts) and the way it is turned. */
  shape: string;
  variant: Variant;
  /** Floors of every column of the bounding box (0 where nothing is built), row by row from the north-west corner. */
  cells: Cells;
  /** Universities: the side the door faces (the campus walk lies that way). */
  door?: 'N' | 'S';
}

/** A rectangle of columns, both ends included. */
export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
}

/** The avenue column where it crosses the main street, and the main street's row there: the hero starts here. */
export const AVENUE_X = 76;
export const MAIN_STREET_Z = 66;
export const NORTH_STREET_Z = 42;
/** The last row of the main street's strip (it bends between rows 63 and 70). */
const MAIN_STREET_STRIP_END = 70;

/**
 * The town's block: everything (slots, streets, yards, green) lies inside it. The 84-column town's block was
 * x 14-70, z 8-70 (57 x 63 = 3591 columns for 73 schools, 49 a school); this one is 129 x 105 = 13545 columns, 186 a school.
 */
export const TOWN_AREA = { x0: 14, x1: 142, z0: 36, z1: 140 } as const;
/** The block of the 84-column town, in columns a school, for the tests' "at least 3 times the room". */
export const OLD_COLUMNS_PER_SCHOOL = (57 * 63) / 73;
/** The least gap, in columns, between two school buildings. */
export const MIN_GAP = 4;
/** The gap the layout keeps between buildings (the school malls' facing rows excepted). */
const GAP = 6;

const hash = (n: number): number => ((Math.imul(n + 1, 2654435761) >>> 0) % 1000) / 1000;
const gapOf = (a: Box, b: Box): number => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.z - (a.z + a.d), a.z - (b.z + b.d));

function make(shape: Shape, variant: Variant, x: number, z: number, colorIndex: number, yard?: 'N' | 'S'): Slot {
  const cells = shapeCells(shape, variant);
  return {
    x, z, w: cells.w, d: cells.d, floors: shapeStats(cells).storeys, color: shape.palette[colorIndex % shape.palette.length]!,
    yard, shape: shape.id, variant, cells,
  };
}

// ── the streets (waypoints; school-roads draws the curves) ──────────────────────────────────────────────────────
/** The avenue runs north to south through the plaza and the main street (two columns wide: x and x + 1). */
export const AVENUE: readonly Pt[] = [[79, 38], [79, 46], [76, 56], [76, 66], [74, 78], [75, 92], [77, 104], [77, 116], [75, 128], [75, 140]];
/** The main street (two rows wide: z and z + 1) bends across the town and ends at the lighthouse. */
export const MAIN_STREET: readonly Pt[] = [[16, 70], [30, 65], [46, 68], [62, 64], [76, 66], [92, 69], [108, 64], [124, 67], [138, 61]];
/** The north street, with the chapel and the kindergarten on it. Straight where the kindergarten stands (x 82-104). */
export const NORTH_STREET: readonly Pt[] = [[38, 44], [48, 43], [60, 41], [70, 43], [82, 42], [92, 42], [104, 42], [114, 44], [124, 45]];
/** The plaza round the fountain: a disc. */
export const PLAZA = { x: 76, z: 53, r: 5.6 } as const;

// ── universities: 4 campuses of 10, in the order of the schools ─────────────────────────────────────────────────
// Each campus is two rows of five along a wavy line. Row 0 is the north row. The plan lists the schools of the campus in
// order: [shape, turned, row]. Signature buildings: MIT's dome and clock tower, Harvard's ring round a yard, Oxford's
// twin towers, Cambridge's hall beside a chapel and a river, Stanford's arcade and Hoover-style tower, Tsinghua's hall
// behind a gate, PKU's tower by a lake, Princeton's and Yale's gothic court and tower, Duke's cross, Tokyo's wide hall.
type Plan = readonly (readonly [shape: string, variant: Variant, row: 0 | 1])[];
const CAMPUS_PLANS: readonly Plan[] = [
  [['dome-clock', 0, 0], ['ring', 0, 0], ['twin-towers', 0, 1], ['hall-chapel', 0, 1], ['arcade-tower', 0, 0], ['long-hall', 2, 1], ['corner-tower', 0, 0], ['court-U', 1, 1], ['terraces', 1, 0], ['corner-tower', 2, 1]],
  [['wide-hall', 0, 0], ['s-step', 1, 1], ['court-U', 0, 0], ['gothic-L', 0, 1], ['cross', 0, 0], ['tee', 1, 1], ['terraces', 0, 0], ['corner-tower', 1, 1], ['long-hall', 0, 1], ['hall-chapel', 1, 0]],
  [['tee', 0, 0], ['wide-hall', 1, 1], ['cross', 1, 0], ['s-step', 0, 1], ['corner-tower', 2, 0], ['ring', 1, 1], ['court-U', 0, 0], ['terraces', 2, 1], ['hall-chapel', 2, 0], ['gothic-L', 1, 1]],
  [['twin-towers', 1, 0], ['dome-clock', 1, 1], ['terraces', 0, 0], ['gothic-L', 0, 1], ['cross', 0, 0], ['hall-chapel', 2, 1], ['corner-tower', 0, 0], ['tee', 0, 1], ['court-U', 2, 0], ['s-step', 2, 1]],
];
/** Where each campus starts (x), the middle of its two rows (z) and the phase of its wave. */
const CAMPUS_GEO = [
  { x: 15, zc: [77, 88], phase: 0 },
  { x: 85, zc: [78, 89], phase: 1.7 },
  { x: 15, zc: [96, 106], phase: 3.1 },
  { x: 85, zc: [97, 106], phase: 4.4 },
] as const;

const uniSlots: Slot[] = new Array<Slot>(40);
const uniCampus: number[] = new Array<number>(40);
const uniRow: (0 | 1)[] = new Array<0 | 1>(40);
{
  // Row by row from the north (band 0's north row first): a building takes the z the campus' wave asks for, but never
  // closer than 6 columns below any building already placed that is near it in x (and never above the main street's strip).
  const placed: Slot[] = [];
  for (const [band, row] of [[0, 0], [0, 1], [1, 0], [1, 1]] as const) {
    for (const c of [band * 2, band * 2 + 1]) {
      const geo = CAMPUS_GEO[c]!;
      let cursor = geo.x + row;
      CAMPUS_PLANS[c]!.forEach(([shapeId, variant, r], j) => {
        if (r !== row) return;
        const shape = shapeIn(UNIVERSITY_SHAPES, shapeId);
        const cells = shapeCells(shape, variant);
        const x = cursor;
        const wave = 3.2 * Math.sin((x + cells.w / 2) / 9 + geo.phase) + (hash(c * 10 + j) - 0.5) * 2;
        let z = Math.round(geo.zc[row]! + wave) - Math.floor(cells.d / 2);
        z = Math.max(z, MAIN_STREET_STRIP_END + 3);
        for (const p of placed) {
          if (Math.max(p.x - (x + cells.w), x - (p.x + p.w)) < GAP) z = Math.max(z, p.z + p.d + GAP);
        }
        const slot = make(shape, variant, x, z, c + j + Math.floor(j / 3), undefined);
        slot.door = row === 0 ? 'S' : 'N';
        placed.push(slot);
        uniSlots[c * 10 + j] = slot;
        uniCampus[c * 10 + j] = c;
        uniRow[c * 10 + j] = row;
        cursor = x + cells.w + GAP;
      });
    }
  }
}

// ── high and primary schools along school malls ────────────────────────────────────────────────────────────────
// A mall is a street 4 columns wide (a walk each side, lawn between, trees) that bends from bay to bay. A bay is a
// pair of schools facing each other across it (4 columns apart), or in the north mall one school south of the walk.
// Neighbouring bays are 6 columns apart.
export interface Bay {
  x0: number;
  x1: number;
  /** The mall's north walk in this bay (the south walk is 3 below). */
  mz: number;
}
interface MallPlan {
  /** Row of the walk (before the wave), the right edge of the west stretch, the left edge of the east stretch, bays west. */
  z0: number;
  westEnd: number;
  eastStart: number;
  west: number;
  /** Per bay: 'h' / 'p' for a south school alone, or two letters, the north school then the south one. */
  kinds: readonly string[];
  phase: number;
}
const MALLS: readonly MallPlan[] = [
  { z0: 50, westEnd: 65, eastStart: 88, west: 5, kinds: [...'hpphpphpph'], phase: 0.6 },
  { z0: 127, westEnd: 70, eastStart: 86, west: 5, kinds: ['hh', 'hp', 'ph', 'hp', 'hh', 'pp', 'ph', 'hp', 'hh', 'pp'], phase: 2.4 },
];

const highList: Slot[] = [];
const primaryList: Slot[] = [];
export const MALL_BAYS: Bay[][] = [];
/** The waypoints of each mall's north and south walks, west to east. */
export const MALL_WALKS: Pt[][][] = [];
const bayLots: Rect[] = [];
let highN = 0, primaryN = 0;

MALLS.forEach((mall, mi) => {
  const pickSlot = (kind: string, at: 'N' | 'S'): Slot => {
    const slot = kind === 'h'
      ? ((n) => make(HIGH_SHAPES[(n * 5 + mi * 2) % HIGH_SHAPES.length]!, (n % 3 === 1 ? 1 : 0) as Variant, 0, 0, n + mi, at))(highN++)
      : ((n) => make(PRIMARY_SHAPES[(n * 3 + mi) % PRIMARY_SHAPES.length]!, (n % 3 === 2 ? 1 : 0) as Variant, 0, 0, n + mi, at))(primaryN++);
    (kind === 'h' ? highList : primaryList).push(slot);
    return slot;
  };
  const bays = mall.kinds.map((k) => {
    const two = k.length === 2;
    const n = two ? pickSlot(k[0]!, 'N') : null;
    const s = pickSlot(two ? k[1]! : k, 'S');
    return { n, s, W: Math.max(n?.w ?? 0, s.w) };
  });
  const out: Bay[] = [];
  const north: Pt[] = [], south: Pt[] = [];
  let x = 0;
  bays.forEach(({ n, s, W }, b) => {
    if (b === 0) x = mall.westEnd - (bays.slice(0, mall.west).reduce((t, q) => t + q.W, 0) + GAP * (mall.west - 1));
    if (b === mall.west) x = mall.eastStart;
    const mz = mall.z0 + Math.round(2.2 * Math.sin(b * 0.95 + mall.phase));
    // Some bays stand one column back from the walk (both schools of a pair together, so the gap stays 6).
    const back = n && b % 4 === 2 ? 1 : 0;
    if (n) {
      n.x = x + Math.floor((W - n.w) / 2);
      n.z = mz - n.d - back;
    }
    s.x = x + (b % 2 === 0 ? W - s.w : 0);
    s.z = mz + 4 + back;
    out.push({ x0: x, x1: x + W - 1, mz });
    north.push([x - 1, mz], [x + W, mz]);
    south.push([x - 1, mz + 3], [x + W, mz + 3]);
    bayLots.push({
      x0: x - 2, x1: x + W + 1,
      z0: (n ? n.z - 3 : mz) - 1, z1: s.z + s.d + 3,
    });
    x += W + GAP;
  });
  MALL_BAYS.push(out);
  MALL_WALKS.push([north, south]);
});
export const HIGH_SLOTS: readonly Slot[] = highList;
export const PRIMARY_SLOTS: readonly Slot[] = primaryList;

// ── the rest ────────────────────────────────────────────────────────────────
/** The kindergarten (1 x 2, one storey) on the north street, with trees beside it. */
export const KINDER_SLOT: Slot = { ...make(KINDER_SHAPE, 0, 92, 40, 0, 'N') };
export const KINDER_TREES: readonly (readonly [number, number])[] = [[89, 39], [95, 38], [95, 41]];
/** The music school: a chapel, a 3 x 2 house with a 4-storey tower beside it. */
export const CHAPEL_SLOT: Slot = make(CHAPEL_SHAPE, 0, 54, 38, 0);
export const CHAPEL_TOWER = { x: 57, z: 38, floors: 4 } as const;
/** The sea school: a lighthouse on the north-east shore, at the end of the main street. */
export const LIGHTHOUSE_SLOT: Slot = make(LIGHTHOUSE_SHAPE, 0, 139, 60, 0);

export const UNI_SLOTS: readonly Slot[] = uniSlots;

/** The way a campus' rows and bands are numbered: which campus (0-3) and row (0 north, 1 south) each university slot is in. */
export const UNI_CAMPUS: readonly number[] = uniCampus;
export const UNI_ROW: readonly (0 | 1)[] = uniRow;

/** A line through the middle of the space between two sets of buildings (the upper ones north of it), as waypoints every 6 columns. */
function midline(upper: readonly Box[], lower: readonly Box[], x0: number, x1: number): Pt[] {
  const zs: (number | undefined)[] = [];
  const xs: number[] = [];
  for (let x = x0; x <= x1; x += 6) {
    const near = (b: Box): boolean => b.x <= x + 8 && b.x + b.w >= x - 8;
    const up = upper.filter(near), lo = lower.filter(near);
    xs.push(x);
    zs.push(up.length > 0 && lo.length > 0 ? Math.round((Math.max(...up.map((b) => b.z + b.d)) + Math.min(...lo.map((b) => b.z)) - 1) / 2) : undefined);
  }
  const known = zs.map((z, i) => (z === undefined ? -1 : i)).filter((i) => i >= 0);
  if (known.length === 0) return [];
  const filled = zs.map((z, i) => {
    if (z !== undefined) return z;
    const before = [...known].reverse().find((k) => k < i), after = known.find((k) => k > i);
    if (before === undefined) return zs[after!]!;
    if (after === undefined) return zs[before]!;
    return Math.round(zs[before]! + ((zs[after]! - zs[before]!) * (i - before)) / (after - before));
  });
  return xs.map((x, i): Pt => [x, Math.round((filled[Math.max(0, i - 1)]! + 2 * filled[i]! + filled[Math.min(filled.length - 1, i + 1)]!) / 4)]);
}

/** The walk through each campus' quad, between its two rows. */
export const CAMPUS_WALKS: readonly (readonly Pt[])[] = [0, 1, 2, 3].map((c) => {
  const mine = uniSlots.filter((_, i) => uniCampus[i] === c);
  const row = (r: number): Slot[] => uniSlots.filter((_, i) => uniCampus[i] === c && uniRow[i] === r);
  return midline(row(0), row(1), Math.min(...mine.map((s) => s.x)) - 1, Math.max(...mine.map((s) => s.x + s.w)) + 1);
});
/** The street between the two bands of campuses, across the whole town. */
export const COLLECTOR: readonly Pt[] = midline(
  uniSlots.filter((_, i) => uniCampus[i] < 2 && uniRow[i] === 1),
  uniSlots.filter((_, i) => uniCampus[i] >= 2 && uniRow[i] === 0),
  16, 140,
);

/** The kinds' slots, in the order of the schools. */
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

/** The ponds: PKU's lake and Cambridge's river, in the 6-column gap east of their buildings. */
export interface Pond extends Box {
  school: string;
}
export const PONDS: readonly Pond[] = (() => {
  const out: Pond[] = [];
  const at = (id: string, w: number, d: number): void => {
    const s = slotOf(SCHOOLS.find((x) => x.id === id)!);
    if (s) out.push({ school: id, x: s.x + s.w + 2, z: s.z + Math.floor((s.d - d) / 2), w, d });
  };
  at('pku', 3, 5);
  at('cambridge', 2, 5);
  return out;
})();

/** Every flat lot of the town (a building with its yard, a bay of a mall), for the relief to level one by one. */
export const LOTS: readonly Rect[] = [
  ...UNI_SLOTS.map((s): Rect => ({ x0: s.x - 1, z0: s.z - 1, x1: s.x + s.w, z1: s.z + s.d })),
  ...bayLots,
  { x0: CHAPEL_SLOT.x - 1, z0: CHAPEL_SLOT.z - 1, x1: CHAPEL_TOWER.x + 1, z1: CHAPEL_SLOT.z + CHAPEL_SLOT.d },
  { x0: KINDER_SLOT.x - 2, z0: KINDER_SLOT.z - 4, x1: KINDER_SLOT.x + 2, z1: KINDER_SLOT.z + KINDER_SLOT.d },
  { x0: LIGHTHOUSE_SLOT.x - 2, z0: LIGHTHOUSE_SLOT.z - 2, x1: LIGHTHOUSE_SLOT.x, z1: LIGHTHOUSE_SLOT.z + 2 },
];

export { gapOf };
