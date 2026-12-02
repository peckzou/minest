// The School City (minest): the town the page opens with, on the 84 x 84 island of seed 100. Every school of
// src/school/schools.ts has a building of its own, placed by src/school/school-town.ts (the same slots the skills
// panel reads to say which building is which school):
//   - 40 university buildings (R-S01: 3 x 3 houses of 3-4 storeys) in four rows of ten, a walk between row pairs;
//   - 15 high schools (R-S02) and 15 primary schools (R-S03), each with a fenced yard, along two double-row streets;
//   - a kindergarten (R-S04) with two trees, a chapel (the music school), a lighthouse (the sea school);
//   - a plaza with a fountain where the avenue meets the main street, a gateway arch, homes, trees.
// Everything here is plain Little City: the roles come from the rules R-S01 ... R-S04 (src/rules/roles) and the
// older ones (chapel, lighthouse, ...). The island's ground is levelled flat where the town stands.

import { columnIndex } from '@/core/grid';
import {
  AVENUE_X, CHAPEL_SLOT, CHAPEL_TOWER, HIGH_SLOTS, K12_STREETS, KINDER_SLOT, KINDER_TREES, LIGHTHOUSE_SLOT,
  MAIN_STREET_Z, NORTH_STREET_Z, PRIMARY_SLOTS, UNI_SLOTS, UNI_WALKS, type Slot,
} from '@/school/school-town';
import { scenario } from '@/scenario';

export default scenario({
  name: 'school-city',
  seed: 100,
  terrain: 'generated',
  terrainGen: 2,
  about: 'The School City: 40 universities, 15 high schools, 15 primary schools, a kindergarten, a chapel and a lighthouse on one island.',
  build(b) {
    // The town's footprint (x 14-70, z 8-70, laid out on the 84 x 84 map) stands on land: water in it rises to the shore level.
    // The island of the 150 x 150 map is larger and lies differently; the town is laid out on it again later.
    const water: number[] = [];
    for (let z = 8; z <= 70; z++) for (let x = 14; x <= 70; x++) if (b.ground(x, z) < 1) water.push(columnIndex(x, z));
    if (water.length > 0) b.edit({ type: 'land', up: water, down: [] }, 'shore');
    // The generated island has mounds and a hill under the town: level them to the flat ground, a step at a time.
    for (let pass = 0; pass < 4; pass++) {
      const high: number[] = [];
      for (let z = 8; z <= 70; z++) for (let x = 14; x <= 70; x++) if (b.ground(x, z) > 1) high.push(columnIndex(x, z));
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

    // Plaza and fountain where the avenue meets the north street and the main street.
    for (let z = 21; z <= 25; z++) for (let x = AVENUE_X - 3; x <= AVENUE_X + 3; x++) lay('plaza', x, z);
    // Avenue, north street, main street, campus walks, school streets.
    street(AVENUE_X, 9, AVENUE_X, 63);
    street(22, NORTH_STREET_Z, 52, NORTH_STREET_Z);
    street(20, MAIN_STREET_Z, 56, MAIN_STREET_Z);
    for (const z of UNI_WALKS) street(17, z, 57, z);
    for (const z of K12_STREETS) street(z === 51 ? 20 : 26, z, z === 51 ? 68 : 67, z);
    b.put('fountain', AVENUE_X, 23);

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

    // Campus (R-S01): a gap of a column between buildings keeps them separate.
    for (const s of UNI_SLOTS) house(s);
    // Trees on the edges of the campus.
    for (let x = 18; x <= 56; x += 4) {
      if (Math.abs(x - AVENUE_X) > 4) b.put('tree', x, 27).put('tree', x, 44);
    }
    // The gate to the town on the avenue (R-A04).
    b.put('arch', AVENUE_X, 12);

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
    // reach, and the shore of the 150 x 150 island is not at this slot until the town is laid out on it again.
    b.fill('lighthouse', LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, { floors: LIGHTHOUSE_SLOT.floors });

    // Homes along the north street, north side, and a few trees.
    for (const [x, z, c] of [[28, 16, 1], [31, 16, 3], [42, 16, 7], [45, 16, 4], [48, 16, 0], [31, 11, 2], [44, 11, 5]] as const) {
      b.house(x, z, { w: 2, d: 2, floors: 2, color: c });
    }
    for (const [x, z] of [[34, 15], [40, 15], [35, 12], [40, 12], [50, 14], [29, 14]] as const) b.put('tree', x, z);
  },
  cameras: [
    { name: 'town', yaw: 45, pitch: 40, zoom: 1.25, target: [40, 1, 42] },
    { name: 'campus', yaw: 35, pitch: 32, zoom: 3.4, target: [37, 2, 36] },
    { name: 'schools', yaw: 40, pitch: 34, zoom: 3.2, target: [42, 1, 52] },
    { name: 'plaza', yaw: 40, pitch: 34, zoom: 3.6, target: [37, 1, 21] },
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
