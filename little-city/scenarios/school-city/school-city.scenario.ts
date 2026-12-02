// The School City (minest): the town the page opens with, on the 150 x 150 island of seed 100. Every school of
// src/school/schools.ts has a building of its own, placed by src/school/school-town.ts (the same slots the skills
// panel reads to say which building is which school). The town has room: 6 columns between neighbouring buildings (4 across the school malls),
// 157 columns of town block for each school (3.2 times the 84 x 84 town's). From north to south:
//   - the gate (an arch) on the avenue, homes and trees along the north street, a chapel (the music school) west of
//     the avenue and a kindergarten (R-S04) in a small park east of it;
//   - a plaza with a fountain where the avenue meets the main street;
//   - 40 university buildings (R-S01: 3 x 3 houses of 3-4 storeys) as four campuses of ten: two rows of five round a
//     green quad with a walk through it, trees and gardens, a street between the two bands of campuses;
//   - 15 high schools (R-S02) and 15 primary schools (R-S03), each with a fenced yard, along two double-row streets;
//   - a lighthouse (the sea school) on the east shore, at the end of the campus street.
// Everything here is plain Little City: the roles come from the rules R-S01 ... R-S04 (src/rules/roles) and the
// older ones (chapel, lighthouse, ...). The island's ground is levelled flat in the town's block (TOWN_AREA), and
// where a lot or street reaches into the sea the shore is moved out to it.

import { columnIndex } from '@/core/grid';
import {
  AVENUE_X, CHAPEL_SLOT, CHAPEL_TOWER, HIGH_SLOTS, K12_STREETS, KINDER_SLOT, KINDER_TREES, LIGHTHOUSE_SLOT,
  MAIN_STREET_Z, NORTH_STREET_Z, PLAZA_Z0, PRIMARY_SLOTS, TOWN_AREA, UNI_CAMPUS_X, UNI_SLOTS, UNI_STREETS, UNI_WALKS, type Slot,
} from '@/school/school-town';
import { scenario } from '@/scenario';

/** A rectangle of columns, both ends included. */
type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

export default scenario({
  name: 'school-city',
  seed: 100,
  terrain: 'generated',
  terrainGen: 2,
  about: 'The School City: 40 universities, 15 high schools, 15 primary schools, a kindergarten, a chapel and a lighthouse on one island.',
  build(b) {
    // The town's lots, streets and green, as rectangles. The shore moves out to them (water inside them rises to the
    // shore level) so that every building stands on land; the hills of the island are levelled in the whole block.
    const slots = [...UNI_SLOTS, ...HIGH_SLOTS, ...PRIMARY_SLOTS, KINDER_SLOT, CHAPEL_SLOT, LIGHTHOUSE_SLOT];
    const west = UNI_CAMPUS_X[0] - 2, east = UNI_CAMPUS_X[1] + 4 * 9 + 5;   // the campuses' outer columns, walk to walk
    const zones: Rect[] = [
      ...slots.map((s): Rect => [s.x - 3, s.z - 5, s.x + s.w + 2, s.z + s.d + 5]),
      [AVENUE_X - 1, 38, AVENUE_X + 1, K12_STREETS[1] + 8],
      [west - 1, MAIN_STREET_Z - 1, east + 1, UNI_STREETS[1] + 1],
      [AVENUE_X - 28, NORTH_STREET_Z - 1, AVENUE_X + 28, NORTH_STREET_Z + 1],
      [west - 1, UNI_STREETS[0] - 1, LIGHTHOUSE_SLOT.x, UNI_STREETS[0] + 1],
      [AVENUE_X - 50, K12_STREETS[0] - 1, AVENUE_X + 50, K12_STREETS[0] + 4],
      [AVENUE_X - 50, K12_STREETS[1] - 1, AVENUE_X + 50, K12_STREETS[1] + 4],
    ];
    const inZone = (x: number, z: number): boolean => zones.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
    const water: number[] = [];
    for (let z = TOWN_AREA.z0; z <= TOWN_AREA.z1; z++) {
      for (let x = TOWN_AREA.x0; x <= TOWN_AREA.x1; x++) if (b.ground(x, z) < 1 && inZone(x, z)) water.push(columnIndex(x, z));
    }
    if (water.length > 0) b.edit({ type: 'land', up: water, down: [] }, 'shore');
    // The generated island has mounds and hills under the town: level them to the flat ground, a step at a time.
    for (let pass = 0; pass < 4; pass++) {
      const high: number[] = [];
      for (let z = TOWN_AREA.z0; z <= TOWN_AREA.z1; z++) {
        for (let x = TOWN_AREA.x0; x <= TOWN_AREA.x1; x++) if (b.ground(x, z) > 1) high.push(columnIndex(x, z));
      }
      if (high.length === 0) break;
      b.edit({ type: 'land', up: [], down: high }, 'level');
    }

    // A small cove beside the lighthouse: R-L01 makes a Light a lighthouse only with open water within 6 columns (else R-L02, a folly).
    const cove: number[] = [];
    for (let z = LIGHTHOUSE_SLOT.z - 1; z <= LIGHTHOUSE_SLOT.z + 1; z++) for (let x = LIGHTHOUSE_SLOT.x + 1; x <= LIGHTHOUSE_SLOT.x + 3; x++) cove.push(columnIndex(x, z));
    b.edit({ type: 'land', up: [], down: cove }, 'cove');

    // Floors are laid once per column: a street crossing another does not lay it twice.
    const laid = new Set<number>();
    const lay = (kind: 'path' | 'plaza' | 'garden', x: number, z: number): void => {
      const i = columnIndex(x, z);
      if (laid.has(i) || b.ground(x, z) < 1) return;
      laid.add(i);
      b.floor(kind, x, z);
    };
    const street = (x0: number, z0: number, x1: number, z1: number): void => {
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) lay('path', x, z);
    };

    // Plaza and fountain where the avenue meets the main street, below the north street.
    for (let z = PLAZA_Z0; z < MAIN_STREET_Z; z++) for (let x = AVENUE_X - 4; x <= AVENUE_X + 4; x++) lay('plaza', x, z);
    // Avenue, north street, main street, campus walks and streets, school streets.
    street(AVENUE_X, 38, AVENUE_X, K12_STREETS[1] + 4);
    street(AVENUE_X - 26, NORTH_STREET_Z, AVENUE_X + 26, NORTH_STREET_Z);
    street(west, MAIN_STREET_Z, east, MAIN_STREET_Z);
    for (const z of UNI_WALKS) street(west, z, east, z);
    street(west, UNI_STREETS[0], LIGHTHOUSE_SLOT.x, UNI_STREETS[0]);
    street(west, UNI_STREETS[1], east, UNI_STREETS[1]);
    // The school streets are malls: a walk on each side, lawn and trees between.
    for (const z of K12_STREETS) {
      street(AVENUE_X - 46, z, AVENUE_X + 46, z);
      street(AVENUE_X - 46, z + 3, AVENUE_X + 46, z + 3);
      for (let x = AVENUE_X - 46; x <= AVENUE_X + 46; x++) for (const dz of [1, 2]) lay('garden', x, z + dz);
      for (let x = AVENUE_X - 44; x <= AVENUE_X + 44; x += 6) if (Math.abs(x - AVENUE_X) > 3) b.put('tree', x, z + 1);
    }
    b.put('fountain', AVENUE_X, (PLAZA_Z0 + MAIN_STREET_Z) >> 1);

    // Campus quads: grass and gardens either side of the walk, with a paved cross walk from each building of the
    // north row to the one south of it, and trees.
    for (const [bi, walkZ] of UNI_WALKS.entries()) {
      for (const cx of UNI_CAMPUS_X) {
        const qz0 = UNI_SLOTS[bi * 20]!.z + 3, qz1 = qz0 + 5;
        for (let c = 0; c < 5; c++) street(cx + 1 + c * 9, qz0, cx + 1 + c * 9, qz1);
        for (let z = qz0; z <= qz1; z++) for (let x = cx; x <= cx + 38; x++) if (z !== walkZ) lay('garden', x, z);
        for (let x = cx + 5; x <= cx + 33; x += 9) b.put('tree', x, qz0 + 1).put('tree', x, qz1 - 1);
      }
    }

    const house = (s: Slot): void => void b.house(s.x, s.z, { w: s.w, d: s.d, floors: s.floors, color: s.color });
    // Fenced yard of a school: from the street's side of the house out to 3 rows beyond it.
    // Neighbouring yards share the fence between them.
    const fenceSide = (x: number, z: number, side: 'N' | 'E' | 'S' | 'W'): void => {
      if (!b.world.edges.has(b.edgeAt(x, z, side))) b.fenceEdge(x, z, side);
    };
    const yard = (s: Slot): void => {
      const z0 = s.yard === 'N' ? s.z - 3 : s.z;
      const z1 = s.yard === 'N' ? s.z + s.d - 1 : s.z + s.d + 2;
      const x0 = s.x - 1, x1 = s.x + s.w;
      for (let x = x0; x <= x1; x++) fenceSide(x, z0, 'N'), fenceSide(x, z1, 'S');
      for (let z = z0; z <= z1; z++) fenceSide(x0, z, 'W'), fenceSide(x1, z, 'E');
    };

    // Campus (R-S01): 6 columns between buildings keep them separate.
    for (const s of UNI_SLOTS) house(s);
    // Tree lines along the main street and the south street of the campuses, clear of the avenue.
    for (let x = west + 2; x <= east - 2; x += 5) {
      if (Math.abs(x - AVENUE_X) > 5) b.put('tree', x, MAIN_STREET_Z + 2).put('tree', x, UNI_STREETS[1] - 2);
    }
    // The gate to the town on the avenue (R-A04).
    b.put('arch', AVENUE_X, 39);

    // Schools with fenced yards (R-S02, R-S03).
    for (const s of [...HIGH_SLOTS, ...PRIMARY_SLOTS]) {
      house(s);
      yard(s);
    }

    // Kindergarten (R-S04): one storey, one column wide, two trees beside it.
    house(KINDER_SLOT);
    yard(KINDER_SLOT);
    for (const [x, z] of KINDER_TREES) b.put('tree', x, z);

    // The music school: a chapel (R-H01), a house with a tower beside it.
    house(CHAPEL_SLOT);
    b.tower(CHAPEL_TOWER.x, CHAPEL_TOWER.z, { floors: CHAPEL_TOWER.floors });
    // The sea school: a lighthouse (R-L01). Placed as a lighthouse, not as Auto: Auto makes one only with the sea in
    // reach, and the cove above is only a small pond.
    b.fill('lighthouse', LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, { floors: LIGHTHOUSE_SLOT.floors });

    // Homes along the north street, north side, and a few trees.
    for (const [x, z, c] of [[50, 39, 1], [57, 39, 3], [64, 39, 5], [88, 39, 7], [95, 39, 4], [102, 39, 0], [60, 36, 2], [92, 36, 6]] as const) {
      b.house(x, z, { w: 2, d: 2, floors: 2, color: c });
    }
    for (const [x, z] of [[54, 40], [61, 40], [68, 38], [84, 38], [92, 40], [99, 40], [66, 36], [86, 36], [98, 36]] as const) b.put('tree', x, z);
  },
  cameras: [
    { name: 'town', yaw: 45, pitch: 40, zoom: 0.9, target: [76, 1, 80] },
    { name: 'campus', yaw: 35, pitch: 32, zoom: 2.6, target: [51, 2, 70] },
    { name: 'schools', yaw: 40, pitch: 34, zoom: 2.4, target: [76, 1, 106] },
    { name: 'plaza', yaw: 40, pitch: 34, zoom: 3.2, target: [76, 1, 51] },
  ],
  expect(plan, _dressing, check) {
    const roles = (r: string): number => [...plan.roles.values()].filter((v) => v.role === r).length;
    check.equal(roles('university') >= 40, true, 'forty university buildings');
    check.equal(roles('high-school') >= 15, true, 'fifteen high schools');
    check.equal(roles('primary-school') >= 15, true, 'fifteen primary schools');
    check.equal(roles('kindergarten') >= 1, true, 'a kindergarten');
    check.equal(roles('chapel') >= 1, true, 'a chapel');
    check.equal(roles('lighthouse') >= 1, true, 'a lighthouse');
  },
});
