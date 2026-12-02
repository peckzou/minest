'use strict';
// The School City is not a grid of equal boxes: buildings have shapes, streets bend, the ground has hills.
// Runs the built modules in school-city/ (node tools/little-city/build-static.mjs first).
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const repo = path.resolve(__dirname, '..', '..');
const built = (p) => import(pathToFileURL(path.join(repo, 'school-city', p)).href);

const KINDS = ['university', 'high-school', 'primary-school', 'kindergarten', 'chapel', 'lighthouse'];

async function slots() {
  const { SCHOOLS } = await built('src/school/schools.js');
  const town = await built('src/school/school-town.js');
  return { SCHOOLS, town, all: SCHOOLS.map((s) => ({ s, slot: town.slotOf(s) })) };
}

let resolved;
async function resolve() {
  if (resolved) return resolved;
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const { islandOf } = await built('src/terrain/land.js');
  const r = resolveScenario(findScenario('school-city'));
  resolved = { r, ground: islandOf(r.world, r.terrain).height };
  return resolved;
}

/** Floors of a shape's columns are one 4-connected piece. */
function connected(cells) {
  const { w, d, floors } = cells;
  const at = (x, z) => (x >= 0 && z >= 0 && x < w && z < d ? floors[z * w + x] : 0);
  const todo = [];
  let total = 0;
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) if (at(x, z) > 0) { total++; if (todo.length === 0) todo.push([x, z]); }
  const seen = new Set(todo.map(([x, z]) => x + ',' + z));
  for (let i = 0; i < todo.length; i++) {
    const [x, z] = todo[i];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = (x + dx) + ',' + (z + dz);
      if (at(x + dx, z + dz) > 0 && !seen.has(k)) { seen.add(k); todo.push([x + dx, z + dz]); }
    }
  }
  return seen.size === total;
}

test('every shape is one structure that fits its school rule, turned any way', async () => {
  const S = await built('src/school/school-shapes.js');
  const rules = {
    uni: (st) => st.footprint >= 9 && st.storeys >= 3,
    high: (st) => st.storeys >= 2 && st.storeys <= 3 && st.footprint >= 4 && st.footprint <= 16 && !(st.footprint >= 9 && st.storeys >= 3),
    primary: (st) => st.storeys === 1 && st.footprint >= 3 && st.footprint <= 9,
  };
  const lists = { uni: S.UNIVERSITY_SHAPES, high: S.HIGH_SHAPES, primary: S.PRIMARY_SHAPES };
  for (const [kind, list] of Object.entries(lists)) {
    assert.strictEqual(new Set(list.map((s) => s.id)).size, list.length, kind + ' shape ids are unique');
    for (const shape of list) {
      assert.ok(shape.palette.length >= 2, `${kind}/${shape.id} has a choice of colours`);
      for (const v of [0, 1, 2, 3]) {
        const cells = S.shapeCells(shape, v);
        assert.ok(connected(cells), `${kind}/${shape.id} turned ${v} is one piece`);
        assert.ok(rules[kind](S.shapeStats(cells)), `${kind}/${shape.id} turned ${v} keeps its role: ${JSON.stringify(S.shapeStats(cells))}`);
      }
    }
  }
  const k = S.shapeStats(S.shapeCells(S.KINDER_SHAPE));
  assert.ok(k.storeys === 1 && k.footprint >= 1 && k.footprint <= 2, 'the kindergarten stays 1 storey, 1-2 columns');
  assert.ok(S.UNIVERSITY_SHAPES.length >= 8 && S.HIGH_SHAPES.length >= 4 && S.PRIMARY_SHAPES.length >= 4);
});

test('the town uses at least 8 university, 4 high school and 4 primary school shapes', async () => {
  const { all } = await slots();
  const used = (kind) => new Set(all.filter((x) => x.s.kind === kind).map((x) => x.slot.shape));
  assert.ok(used('university').size >= 8, 'university shapes: ' + [...used('university')].join());
  assert.ok(used('high-school').size >= 4, 'high school shapes: ' + [...used('high-school')].join());
  assert.ok(used('primary-school').size >= 4, 'primary school shapes: ' + [...used('primary-school')].join());
  // the buildings differ in size too, not only in colour
  const sizes = new Set(all.filter((x) => x.s.kind === 'university').map((x) => `${x.slot.w}x${x.slot.d}`));
  assert.ok(sizes.size >= 8, 'university footprints: ' + [...sizes].join());
  const heights = new Set(all.filter((x) => x.s.kind === 'university').map((x) => x.slot.floors));
  assert.ok(heights.size >= 3, 'tallest storeys: ' + [...heights].join());
  for (const { s, slot } of all) {
    assert.strictEqual(slot.cells.w, slot.w, s.id + ' box');
    assert.strictEqual(slot.cells.d, slot.d, s.id + ' box');
    assert.strictEqual(Math.max(...slot.cells.floors), slot.floors, s.id + ' floors');
  }
});

test('neighbouring universities never share both shape and colour', async () => {
  const { all, town } = await slots();
  const unis = all.filter((x) => x.s.kind === 'university');
  let pairs = 0;
  for (let i = 0; i < unis.length; i++) {
    for (let j = i + 1; j < unis.length; j++) {
      const a = unis[i].slot, b = unis[j].slot;
      if (town.gapOf(a, b) > 14) continue;
      pairs++;
      assert.ok(a.shape !== b.shape || a.color !== b.color, `${unis[i].s.id} and ${unis[j].s.id} look the same`);
    }
  }
  assert.ok(pairs > 40);
  // and no more than 6 buildings of one shape and colour in the whole town
  const key = new Map();
  for (const { slot } of unis) key.set(slot.shape + slot.color, (key.get(slot.shape + slot.color) ?? 0) + 1);
  assert.ok(Math.max(...key.values()) <= 3, 'a shape in one colour at most 3 times');
});

test('the famous schools have their signature building', async () => {
  const { all, town } = await slots();
  const shapeOf = (id) => all.find((x) => x.s.id === id).slot.shape;
  const want = {
    mit: 'dome-clock', harvard: 'ring', oxford: 'twin-towers', cambridge: 'hall-chapel', stanford: 'arcade-tower', tsinghua: 'long-hall',
    pku: 'corner-tower', princeton: 'court-U', yale: 'gothic-L', duke: 'cross', tokyo: 'wide-hall',
  };
  for (const [id, shape] of Object.entries(want)) assert.strictEqual(shapeOf(id), shape, id);
  // PKU's lake and Cambridge's river lie beside their buildings, in the gap to the next one
  for (const id of ['pku', 'cambridge']) {
    const pond = town.PONDS.find((p) => p.school === id);
    const s = all.find((x) => x.s.id === id).slot;
    assert.ok(pond, id + ' has water');
    assert.ok(pond.x >= s.x + s.w + 1 && pond.x - (s.x + s.w) <= 3, id + ' water is beside the building');
  }
  const { planTown } = await built('src/school/school-plan.js');
  const plan = planTown();
  const ts = all.find((x) => x.s.id === 'tsinghua').slot;
  assert.ok(plan.arches.some(([x, z]) => x >= ts.x - 3 && x <= ts.x + ts.w + 2 && z >= ts.z - 5 && z <= ts.z + ts.d + 5), 'a gate on the road to Tsinghua');
  const st = all.find((x) => x.s.id === 'stanford').slot;
  assert.ok(plan.plaza.some(([x, z]) => x >= st.x && x < st.x + st.w && z >= st.z + st.d && z <= st.z + st.d + 2), 'a plaza in front of Stanford');
});

test('the campuses are not a grid: rows wave, buildings stagger, widths differ', async () => {
  const { all } = await slots();
  const unis = all.filter((x) => x.s.kind === 'university').map((x) => x.slot);
  assert.ok(new Set(unis.map((s) => s.z)).size >= 18, 'many different rows (z)');
  assert.ok(new Set(unis.map((s) => s.x)).size >= 30, 'many different columns (x)');
  assert.ok(new Set(unis.map((s) => s.d)).size >= 4, 'depths differ');
  const { UNI_CAMPUS, UNI_ROW } = await built('src/school/school-town.js');
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 2; r++) {
      const zs = unis.filter((_, i) => UNI_CAMPUS[i] === c && UNI_ROW[i] === r).map((s) => s.z);
      assert.strictEqual(zs.length, 5);
      assert.ok(Math.max(...zs) - Math.min(...zs) >= 2, `row ${r} of campus ${c} waves`);
    }
  }
  // neighbouring buildings of a row are not all one pitch apart (the old grid had 9 columns exactly)
  const dxs = new Set();
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 2; r++) {
      const row = unis.filter((_, i) => UNI_CAMPUS[i] === c && UNI_ROW[i] === r).sort((p, q) => p.x - q.x);
      for (let i = 0; i + 1 < row.length; i++) dxs.add(row[i + 1].x - row[i].x);
    }
  }
  assert.ok(dxs.size >= 5, 'pitches: ' + [...dxs].join());
});

test('every street bends: the avenue, the main street, the north street, the malls and the campus walks', async () => {
  const { curveCells } = await built('src/school/school-roads.js');
  const town = await built('src/school/school-town.js');
  const bends = (pts) => {
    const cells = curveCells(pts);
    let turns = 0;
    let last = null;
    for (let i = 1; i < cells.length; i++) {
      const dir = cells[i][0] - cells[i - 1][0] + ',' + (cells[i][1] - cells[i - 1][1]);
      if (last && dir !== last) turns++;
      last = dir;
    }
    return { turns, xs: new Set(cells.map((c) => c[0])).size, zs: new Set(cells.map((c) => c[1])).size };
  };
  const a = bends(town.AVENUE);
  assert.ok(a.xs >= 4 && a.zs >= 50, 'the avenue winds: ' + JSON.stringify(a));
  const m = bends(town.MAIN_STREET);
  assert.ok(m.zs >= 6 && m.xs >= 100, 'the main street winds: ' + JSON.stringify(m));
  assert.ok(bends(town.NORTH_STREET).zs >= 4, 'the north street winds');
  for (const walks of town.MALL_WALKS) for (const w of walks) assert.ok(bends(w).zs >= 3, 'a mall walk bends');
  for (const w of town.CAMPUS_WALKS) assert.ok(bends(w).zs >= 3, 'a campus walk bends');
  assert.ok(bends(town.COLLECTOR).zs >= 4, 'the street between the bands bends');
  assert.ok(m.turns >= 20 && a.turns >= 10, 'many turns');
  // the hero starts on the avenue where it crosses the main street
  const { planTown } = await built('src/school/school-plan.js');
  const plan = planTown();
  assert.ok(plan.paths.some(([x, z]) => x === town.AVENUE_X && z === town.MAIN_STREET_Z), 'the hero starts on a street');
});

test('the streets keep clear of the buildings and every lot is level', async () => {
  const { all } = await slots();
  const { planTown } = await built('src/school/school-plan.js');
  const plan = planTown();
  const { ground } = await resolve();
  const S = 150;
  for (const { s, slot } of all) {
    for (const [x, z] of [...plan.paths, ...plan.plaza]) {
      if (x >= slot.x && x < slot.x + slot.w && z >= slot.z && z < slot.z + slot.d) {
        // Stanford's plaza and the chapel's tower aside, no street runs through a building's box
        assert.fail(`${s.id}: a street cell (${x}, ${z}) lies in the building's box`);
      }
    }
    const levels = new Set();
    for (let dx = -1; dx <= slot.w; dx++) for (let dz = -1; dz <= slot.d; dz++) {
      const x = slot.x + dx, z = slot.z + dz;
      if (s.kind !== 'lighthouse' || dx <= 0) levels.add(ground[x + z * S]);
    }
    assert.strictEqual(levels.size, 1, `${s.id} stands on one level (with one column round it): ${[...levels]}`);
  }
});

test('the ground has hills and valleys, and no column is a cliff for a street', async () => {
  const town = await built('src/school/school-town.js');
  const { ground } = await resolve();
  const S = 150, A = town.TOWN_AREA;
  const levels = new Map();
  let steep = 0, land = 0;
  for (let z = A.z0; z <= A.z1; z++) {
    for (let x = A.x0; x <= A.x1; x++) {
      const h = ground[x + z * S];
      if (h < 1) continue;
      land++;
      levels.set(h, (levels.get(h) ?? 0) + 1);
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        const n = ground[x + dx + (z + dz) * S];
        if (n >= 1 && Math.abs(n - h) > 1) steep++;
      }
    }
  }
  const have = [...levels.keys()].sort((a, b) => a - b);
  assert.ok(have.length >= 5, 'levels in the town block: ' + have.join());
  assert.ok(have[have.length - 1] - have[0] >= 5, 'the relief is at least 5 levels high: ' + have.join());
  for (const h of have) if (h >= 2 && h <= 4) assert.ok(levels.get(h) > 100, `level ${h} is a real stretch of ground`);
  assert.strictEqual(steep, 0, 'neighbouring land columns differ by at most one level');
  // a mountain: a summit of 6 or more somewhere in the block
  assert.ok(have[have.length - 1] >= 6, 'a mountain top');
});

test('every school can be walked to from the hero start by streets that climb one level at a time', async () => {
  const { all, town } = await slots();
  const { planTown } = await built('src/school/school-plan.js');
  const plan = planTown();
  const { ground, r } = await resolve();
  const S = 150;
  const paved = new Set();
  for (const [x, z] of [...plan.paths, ...plan.plaza]) if (ground[x + z * S] >= 1) paved.add(x + z * S);
  // every planned street column really has a path or plaza floor
  const floors = new Map();
  for (const [cell, kind] of r.world.floors) floors.set((cell & 255) + ((cell >> 8) & 255) * S, kind);
  for (const i of paved) assert.ok(floors.get(i) === 'path' || floors.get(i) === 'plaza', 'street floor at ' + (i % S) + ',' + Math.floor(i / S));
  const start = town.AVENUE_X + town.MAIN_STREET_Z * S;
  assert.ok(paved.has(start));
  const seen = new Set([start]);
  const todo = [start];
  for (let i = 0; i < todo.length; i++) {
    const c = todo[i], x = c % S, z = Math.floor(c / S);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = x + dx + (z + dz) * S;
      if (paved.has(n) && !seen.has(n) && Math.abs(ground[n] - ground[c]) <= 1) { seen.add(n); todo.push(n); }
    }
  }
  assert.ok(seen.size > paved.size * 0.98, `${seen.size} of ${paved.size} street columns are connected`);
  for (const { s, slot } of all) {
    let near = false;
    for (let x = slot.x - 2; x <= slot.x + slot.w + 1 && !near; x++) for (let z = slot.z - 2; z <= slot.z + slot.d + 1; z++) if (seen.has(x + z * S)) { near = true; break; }
    assert.ok(near, s.id + ' has a street within 2 columns that the hero can walk to');
  }
});

test('the preset town resolves in a reasonable time', async () => {
  const { findScenario } = await built('src/scenario/discover.js');
  const { resolveScenario } = await built('src/scenario/scenario.js');
  const t0 = Date.now();
  resolveScenario(findScenario('school-city'));
  assert.ok(Date.now() - t0 < 30000, 'resolve took ' + (Date.now() - t0) + ' ms');
});
