// The School City (minest): the town the page opens with. A campus quarter of four university buildings in
// the north, a plaza with a fountain where the avenue meets the main street, a kindergarten, a primary school
// and a high school with fenced yards along the main street, a chapel (the music school), a lighthouse on the
// east shore (the sea school), a gateway arch, and homes. Everything here is plain Little City: the roles come
// from the rules R-S01 … R-S04 (src/rules/roles) and the older ones (chapel, shops, lighthouse, gateway ...).
//
// It is built on the generated island of seed 100 (terrain generator 2: a wide flat island, a hill in the
// south), so a saved copy of the town loads on the same ground. Coordinates below are written for the first 48-column map and moved onto the 84-column island by SHIFT_X / SHIFT_Z.

import { columnIndex } from '@/core/grid';
import { scenario } from '@/scenario';

/** Where the town sits on the larger map's island (the town was first drawn for a 48 × 48 map). */
const SHIFT_X = 20;
const SHIFT_Z = 16;
/** Which arguments of each builder call are x (0) or z (1) columns; the rest pass through. */
const AT: Record<string, readonly (0 | 1 | null)[]> = {
  plaza: [0, 1, 0, 1],
  path: [0, 1, 0, 1],
  garden: [0, 1, 0, 1],
  fenceAround: [0, 1, 0, 1],
  put: [null, 0, 1],
  house: [0, 1],
  tower: [0, 1],
  auto: [0, 1],
};

export default scenario({
  name: 'school-city',
  seed: 100,
  terrain: 'generated',
  terrainGen: 2,
  about: 'The School City: universities, a high school, a primary school, a kindergarten, a chapel and a lighthouse on one island.',
  build(builder) {
    // The generated island has a few two-high mounds under the town's new spot: level them to the flat ground.
    const mounds: number[] = [];
    for (let z = SHIFT_Z + 6; z <= SHIFT_Z + 34; z++) {
      for (let x = SHIFT_X + 8; x <= SHIFT_X + 42; x++) if (builder.ground(x, z) > 1) mounds.push(columnIndex(x, z));
    }
    if (mounds.length > 0) builder.edit({ type: 'land', up: [], down: mounds }, 'level');
    const b = shifted(builder);
    // Streets: the main street along z = 20, the avenue along x = 21, a campus walk along z = 16.
    b.plaza(19, 18, 23, 22);
    b.path(11, 20, 18, 20).path(24, 20, 37, 20);
    b.path(21, 9, 21, 17).path(21, 23, 21, 30);
    b.path(12, 16, 20, 16).path(22, 16, 31, 16);
    b.put('fountain', 21, 20);

    // Campus (R-S01): big houses of 3+ storeys, a gap between each so they stay separate buildings.
    b.house(13, 11, { w: 3, d: 3, floors: 3, color: 0 });
    b.house(17, 11, { w: 3, d: 3, floors: 4, color: 6 });
    b.house(24, 11, { w: 3, d: 3, floors: 3, color: 2 });
    b.house(28, 11, { w: 3, d: 3, floors: 4, color: 5 });
    // A bell tower in the middle of the quad, and a free-standing tower by the east wing.
    b.tower(21, 13, { floors: 5 });
    b.tower(31, 14, { floors: 5 });
    // The gate to the campus walk (R-A04).
    b.put('arch', 21, 16);
    // Trees and gardens in the quad.
    for (const [x, z] of [[12, 14], [16, 14], [19, 14], [23, 14], [27, 14], [24, 9], [28, 9]] as const) b.put('tree', x, z);
    b.garden(13, 14, 15, 15);
    b.garden(25, 14, 26, 15);

    // Homes along the main street (north side), then houses and shops on the south side of the avenue.
    b.house(12, 18, { w: 2, d: 2, floors: 2, color: 1 });
    b.house(15, 18, { w: 2, d: 2, floors: 2, color: 3 });
    b.house(25, 18, { w: 2, d: 2, floors: 2, color: 7 });
    b.house(28, 18, { w: 2, d: 2, floors: 2, color: 4 });
    b.house(31, 18, { w: 2, d: 1, floors: 2, color: 0 });

    // Schools along the south side of the main street, each with a fenced yard (R-H21's yard rule).
    // Kindergarten (R-S04): one storey, two columns, two trees beside it.
    b.house(13, 21, { w: 1, d: 2, floors: 1, color: 3 });
    b.fenceAround(12, 21, 14, 25);
    b.put('tree', 16, 23).put('tree', 16, 25);
    // Primary school (R-S03): one storey, four columns.
    b.house(18, 21, { w: 2, d: 2, floors: 1, color: 2 });
    b.fenceAround(17, 21, 19, 25);
    // High school (R-S02): two storeys, six columns, a bigger yard.
    b.house(24, 21, { w: 3, d: 2, floors: 2, color: 5 });
    b.fenceAround(23, 21, 28, 26);

    // The music school: a chapel (R-H01), a house with a tower beside it.
    b.house(24, 28, { w: 3, d: 2, floors: 2, color: 6 });
    b.tower(27, 28, { floors: 4 });
    // The sea school: a lighthouse on the east shore (R-L01).
    // (Placed with the unshifted builder: the east shore of the larger island is at x = 63.)
    builder.auto(62, 38, { floors: 5 });

    // Housing in the south-west.
    b.path(11, 28, 20, 28);
    b.house(12, 29, { w: 2, d: 2, floors: 2, color: 1 });
    b.house(15, 29, { w: 2, d: 2, floors: 2, color: 4 });
    b.house(18, 29, { w: 2, d: 2, floors: 1, color: 7 });
    b.put('tree', 12, 26).put('tree', 14, 27);
  },
  cameras: [
    { name: 'town', yaw: 45, pitch: 36, zoom: 2.4, target: [23 + SHIFT_X, 1, 20 + SHIFT_Z] },
    { name: 'campus', yaw: 35, pitch: 30, zoom: 4.2, target: [21 + SHIFT_X, 2, 13 + SHIFT_Z] },
    { name: 'schools', yaw: 40, pitch: 34, zoom: 4.2, target: [21 + SHIFT_X, 1, 23 + SHIFT_Z] },
  ],
  expect(plan, _dressing, check) {
    const roles = (r: string): number => [...plan.roles.values()].filter((v) => v.role === r).length;
    check.equal(roles('university') >= 4, true, 'four campus buildings');
    check.equal(roles('high-school'), 1, 'one high school');
    check.equal(roles('primary-school'), 1, 'one primary school');
    check.equal(roles('kindergarten'), 1, 'one kindergarten');
    check.equal(roles('chapel') >= 1, true, 'a chapel');
  },
});

type Builder = Parameters<Parameters<typeof scenario>[0]['build']>[0];
/** The builder with every column argument moved by the shift; chained calls stay shifted. */
function shifted(b: Builder): Builder {
  const proxy: Builder = new Proxy(b, {
    get(target, name, receiver) {
      const value = Reflect.get(target, name, receiver);
      const where = typeof name === 'string' ? AT[name] : undefined;
      if (typeof value !== 'function' || !where) return typeof value === 'function' ? value.bind(target) : value;
      return (...args: unknown[]) => {
        const moved = args.map((a, i) => (where[i] === 0 ? (a as number) + SHIFT_X : where[i] === 1 ? (a as number) + SHIFT_Z : a));
        value.apply(target, moved);
        return proxy;
      };
    },
  });
  return proxy;
}
