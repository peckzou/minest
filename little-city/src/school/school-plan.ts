// The flat plan of the School City's town (minest; not part of upstream Little City): which columns are street, plaza,
// lawn, pond, and where the gates, homes and trees stand. Pure columns, no heights: the scenario (scenarios/school-city)
// lays it on the island after the relief (./school-relief.ts) has shaped the ground, and the tests read it to check that
// every school can be walked to.

import { curveCells, route, widen, type Pt } from './school-roads';
import {
  DISTRICT_FIELDS, DISTRICT_GARDENS, DISTRICT_GATES, DISTRICT_PATHS, DISTRICT_PLAZA, DISTRICT_THINGS, DISTRICT_TREES, DISTRICT_WATER, thingCells,
} from './school-districts';
import {
  AVENUE, CAMPUS_WALKS, CHAPEL_SLOT, CHAPEL_TOWER, COLLECTOR, HIGH_SLOTS, KINDER_SLOT, LIGHTHOUSE_SLOT, MAIN_STREET, MALL_BAYS,
  MALL_WALKS, NORTH_STREET, PLAZA, PONDS, PRIMARY_SLOTS, TOWN_AREA, UNI_SLOTS, type Rect, type Slot,
} from './school-town';

const key = (x: number, z: number): number => x + z * 1024;

/** A house along the north street (not a school): 2 x 2, two floors. */
export interface Home {
  x: number;
  z: number;
  color: number;
}
export const HOMES: readonly Home[] = [
  { x: 40, z: 38, color: 1 }, { x: 46, z: 38, color: 3 }, { x: 98, z: 38, color: 7 }, { x: 105, z: 38, color: 4 }, { x: 112, z: 39, color: 0 },
];

export interface TownPlan {
  /** Street cells in the order they are laid (each once). */
  paths: Pt[];
  plaza: Pt[];
  gardens: Pt[];
  /** Playing fields (the floor kind 'field'). */
  fields: Pt[];
  trees: Pt[];
  /** Gates (an arch on a street cell). */
  arches: Pt[];
  /** Columns that are water on purpose: ponds and the lighthouse's cove. */
  water: Pt[];
  /** Where the fountain stands. */
  fountain: Pt;
}

const rectOf = (s: { x: number; z: number; w: number; d: number }): Rect => ({ x0: s.x, z0: s.z, x1: s.x + s.w - 1, z1: s.z + s.d - 1 });
const inside = (r: Rect, x: number, z: number): boolean => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

/** The ellipse of columns inside a pond's rectangle. */
function pondCells(p: { x: number; z: number; w: number; d: number }): Pt[] {
  const out: Pt[] = [];
  for (let z = p.z; z < p.z + p.d; z++) {
    for (let x = p.x; x < p.x + p.w; x++) {
      const nx = (x + 0.5 - (p.x + p.w / 2)) / (p.w / 2 + 0.2), nz = (z + 0.5 - (p.z + p.d / 2)) / (p.d / 2 + 0.2);
      if (nx * nx + nz * nz <= 1.35) out.push([x, z]);
    }
  }
  return out;
}

export function planTown(): TownPlan {
  const paths: Pt[] = [];
  const laid = new Set<number>();
  const addPath = (cells: readonly Pt[]): void => {
    for (const [x, z] of cells) {
      if (laid.has(key(x, z))) continue;
      laid.add(key(x, z));
      paths.push([x, z]);
    }
  };

  const water: Pt[] = [];
  for (const p of PONDS) water.push(...pondCells(p));
  // The cove east of the lighthouse (R-L01 wants open water within 6 columns).
  for (let z = LIGHTHOUSE_SLOT.z - 1; z <= LIGHTHOUSE_SLOT.z + 1; z++) for (let x = LIGHTHOUSE_SLOT.x + 1; x <= LIGHTHOUSE_SLOT.x + 3; x++) water.push([x, z]);
  water.push(...DISTRICT_WATER);
  const isWater = new Set(water.map(([x, z]) => key(x, z)));

  // The plaza: a disc round the fountain.
  const plaza: Pt[] = [];
  for (let z = Math.floor(PLAZA.z - PLAZA.r); z <= Math.ceil(PLAZA.z + PLAZA.r); z++) {
    for (let x = Math.floor(PLAZA.x - PLAZA.r); x <= Math.ceil(PLAZA.x + PLAZA.r); x++) {
      if ((x - PLAZA.x) ** 2 + (z - PLAZA.z) ** 2 <= PLAZA.r ** 2) plaza.push([x, z]);
    }
  }
  // A thing of a district that stands on the plaza (the obelisk) takes its column out of the paving.
  const standing = new Set(DISTRICT_THINGS.flatMap((t) => thingCells(t).map(([x, z]) => key(x, z))));
  for (let i = plaza.length - 1; i >= 0; i--) if (standing.has(key(plaza[i]![0], plaza[i]![1]))) plaza.splice(i, 1);
  const plazaSet = new Set(plaza.map(([x, z]) => key(x, z)));
  for (const c of plaza) laid.add(key(c[0], c[1]));

  // The big streets: avenue, main street, north street, the two school malls' walks, the street between the bands.
  addPath(widen(curveCells(AVENUE), 'x'));
  addPath(widen(curveCells(MAIN_STREET), 'z'));
  addPath(curveCells(NORTH_STREET));
  for (const walks of MALL_WALKS) for (const w of walks) addPath(curveCells(w));
  addPath(curveCells(COLLECTOR));

  // Buildings and ponds block the connecting walks.
  const boxes: Rect[] = [
    ...UNI_SLOTS, ...HIGH_SLOTS, ...PRIMARY_SLOTS, KINDER_SLOT, CHAPEL_SLOT, LIGHTHOUSE_SLOT,
  ].map(rectOf);
  boxes.push({ x0: CHAPEL_TOWER.x, z0: CHAPEL_TOWER.z, x1: CHAPEL_TOWER.x, z1: CHAPEL_TOWER.z });
  for (const h of HOMES) boxes.push({ x0: h.x, z0: h.z, x1: h.x + 1, z1: h.z + 1 });
  for (const t of DISTRICT_THINGS) for (const [x, z] of thingCells(t)) boxes.push({ x0: x, z0: z, x1: x, z1: z });
  const blocked = (x: number, z: number): boolean => isWater.has(key(x, z)) || boxes.some((r) => inside(r, x, z));
  const bounds = { x0: TOWN_AREA.x0, z0: TOWN_AREA.z0, x1: TOWN_AREA.x1, z1: TOWN_AREA.z1 };
  const connect = (from: Pt): Pt[] => route(from, (x, z) => laid.has(key(x, z)), blocked, bounds);

  // Each campus' walk, joined to the nearest street at both ends.
  const lawns: Pt[][] = [];
  for (const w of CAMPUS_WALKS) {
    const cells = curveCells(w).filter(([x, z]) => !blocked(x, z));
    for (const end of [cells[0], cells[cells.length - 1]]) if (end) addPath(connect(end));
    addPath(cells);
    lawns.push(cells);
  }
  // Every university's door to the walk (the south side of a north row, the north side of a south row).
  const arches: Pt[] = [];
  const routes = new Map<string, Pt[]>();
  UNI_SLOTS.forEach((s, i) => {
    const from: Pt = [s.x + Math.floor(s.w / 2), s.door === 'N' ? s.z - 1 : s.z + s.d];
    const r = connect(from);
    routes.set(String(i), r);
    addPath(r);
  });
  // Tsinghua's gate (the 6th university) stands on its road, two columns from the door.
  const gate = routes.get('5');
  if (gate && gate.length > 3) arches.push(gate[2]!);
  addPath(connect([CHAPEL_SLOT.x + 1, CHAPEL_SLOT.z + CHAPEL_SLOT.d]));
  addPath(connect([LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z + 1]));
  // The gate to the town, on the avenue.
  arches.push([AVENUE[0]![0], AVENUE[0]![1]], [AVENUE[0]![0] + 1, AVENUE[0]![1]]);

  // The districts: their own walks, then each joined to the nearest street.
  const own = new Set(DISTRICT_PATHS.map(([x, z]) => key(x, z)));
  const streets = new Set(laid);
  addPath(DISTRICT_PATHS.filter(([x, z]) => !blocked(x, z)));
  // A gate joins the nearest street that is not a district's own walk.
  for (const g of DISTRICT_GATES) {
    if (isWater.has(key(g[0], g[1]))) continue;
    addPath(route(g, (x, z) => streets.has(key(x, z)) && !own.has(key(x, z)), blocked, bounds));
  }
  const districtPlaza = DISTRICT_PLAZA.filter(([x, z]) => !laid.has(key(x, z)) && !blocked(x, z));

  for (const c of districtPlaza) plaza.push(c), plazaSet.add(key(c[0], c[1])), laid.add(key(c[0], c[1]));

  // Stanford's plaza in front of its door (the 5th university).
  const stanford = UNI_SLOTS[4]!;
  const front: Pt[] = [];
  for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 5; dx++) front.push([stanford.x + dx, stanford.z + stanford.d + dz]);
  for (const c of front) if (!blocked(c[0], c[1]) && !laid.has(key(c[0], c[1]))) plaza.push(c), plazaSet.add(key(c[0], c[1]));

  // Lawns: the quads round each campus walk and the lawn of each mall; trees on them.
  const gardens: Pt[] = [];
  const garden = new Set<number>();
  const occupied = (x: number, z: number): boolean => blocked(x, z) || laid.has(key(x, z)) || plazaSet.has(key(x, z)) || garden.has(key(x, z));
  const addGarden = (x: number, z: number): void => {
    if (occupied(x, z) || x < TOWN_AREA.x0 || x > TOWN_AREA.x1) return;
    // Not against a building: one column of the ground stays bare round every wall.
    if (boxes.some((r) => x >= r.x0 - 1 && x <= r.x1 + 1 && z >= r.z0 - 1 && z <= r.z1 + 1)) return;
    garden.add(key(x, z));
    gardens.push([x, z]);
  };
  for (const cells of lawns) for (const [x, z] of cells) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    if (Math.abs(dx) + Math.abs(dz) <= 4) addGarden(x + dx, z + dz);
  }
  const trees: Pt[] = [];
  for (const [x, z] of gardens) {
    if ((x * 7 + z * 13) % 11 === 0 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => laid.has(key(x + dx!, z + dz!)))) trees.push([x, z]);
  }
  for (const bays of MALL_BAYS) {
    for (const bay of bays) {
      for (let x = bay.x0 - 1; x <= bay.x1 + 1; x++) for (const dz of [1, 2]) {
        if (!occupied(x, bay.mz + dz)) {
          garden.add(key(x, bay.mz + dz));
          gardens.push([x, bay.mz + dz]);
        }
      }
      trees.push([Math.floor((bay.x0 + bay.x1) / 2), bay.mz + 1]);
    }
  }
  // The districts' lawns, fields and trees (a lawn never covers a street, a plaza or a building's cell).
  const fields: Pt[] = [];
  for (const [x, z] of DISTRICT_GARDENS) {
    if (blocked(x, z) || laid.has(key(x, z)) || plazaSet.has(key(x, z)) || garden.has(key(x, z))) continue;
    garden.add(key(x, z));
    gardens.push([x, z]);
  }
  for (const [x, z] of DISTRICT_FIELDS) if (!blocked(x, z) && !laid.has(key(x, z)) && !garden.has(key(x, z))) fields.push([x, z]);
  for (const [x, z] of DISTRICT_TREES) if (!blocked(x, z) && !laid.has(key(x, z)) && !plazaSet.has(key(x, z)) && !fields.some(([a, b]) => a === x && b === z)) trees.push([x, z]);
  // Trees along the main street.
  for (let x = 20; x <= 136; x += 7) {
    const cell = [...paths].find(([px, pz]) => px === x && Math.abs(pz - 66) <= 4);
    if (cell && Math.abs(x - AVENUE[0]![0]) > 6) {
      const t: Pt = [x, cell[1] + 2];
      if (!occupied(t[0], t[1])) trees.push(t);
    }
  }
  return { paths, plaza, gardens, fields, trees, arches, water, fountain: [PLAZA.x, PLAZA.z] };
}

/** The lots that must be level for the homes (2 x 2, one column of margin). */
export const HOME_LOTS: readonly Rect[] = HOMES.map((h) => ({ x0: h.x - 1, z0: h.z - 1, x1: h.x + 2, z1: h.z + 2 }));

/** True if two slots' bounding boxes are `gap` or more columns apart. */
export function apart(a: Slot, b: Slot, gap: number): boolean {
  return Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.z - (a.z + a.d), a.z - (b.z + b.d)) >= gap;
}
