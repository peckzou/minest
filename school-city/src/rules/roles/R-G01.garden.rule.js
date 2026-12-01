import { edgeOf, keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { openWater } from '../../resolve/facts/lib.js';
import { FLOOR } from '../../style/ground.js';
import { yardAt } from './ground-yard.js';
const DIRS = [
    0,
    1,
    2,
    3
];
function fenced(f, yard) {
    return yard.some((c)=>DIRS.some((d)=>{
            const e = edgeOf(c, d);
            if (e !== NO_CELL && f.world.edges.get(e) === 'fence') return true;
            return f.kinds.get(neighbor(c, d)) === 'fence';
        }));
}
export function windmills(f) {
    const mills = [];
    for (const [c, k] of f.kinds)if (k === 'windmill') mills.push([
        keyX(c),
        keyZ(c)
    ]);
    return mills;
}
export function gardenRole(f, g, mills = windmills(f)) {
    const area = g.cells.length;
    if (area >= FLOOR.wheatCells && mills.length > 0) {
        if (g.cells.some((c)=>mills.some(([mx, mz])=>Math.abs(mx - keyX(c)) + Math.abs(mz - keyZ(c)) <= FLOOR.wheatReach))) return 'wheat-field';
    }
    const open = new Set();
    for (const c of g.cells){
        const yard = yardAt(f, c, open);
        if (yard && !fenced(f, yard)) return 'herb-garden';
        if (yard) for (const y of yard)open.add(y);
    }
    if (g.cells.some((c)=>DIRS.some((d)=>openWater(f, keyX(c) + STEP[d][0], keyZ(c) + STEP[d][1])))) return 'reed-bed';
    if (area >= FLOOR.parkCells) return 'park-lawn';
    if (g.cells.some((c)=>DIRS.some((d)=>f.kinds.get(neighbor(c, d)) === 'house'))) return 'kitchen-garden';
    return 'flower-garden';
}
const STEP = [
    [
        0,
        -1
    ],
    [
        1,
        0
    ],
    [
        0,
        1
    ],
    [
        -1,
        0
    ]
];
export function gardenPieces(f, g, role) {
    const free = g.cells.filter((c)=>!f.kinds.has(c));
    if (free.length === 0) return [];
    const cells = new Set(g.cells);
    const inner = free.filter((c)=>DIRS.every((d)=>cells.has(neighbor(c, d))));
    const seeded = (list, what)=>list[Math.floor(rand(f.seed, 'R-G01', g.id, what) * list.length)];
    const area = g.cells.length;
    if (role === 'wheat-field' && area >= 6) return [
        {
            cell: seeded(inner.length ? inner : free, 'scarecrow'),
            variant: 'scarecrow'
        }
    ];
    if (role === 'herb-garden' && area >= 3) return [
        {
            cell: seeded(inner.length ? inner : free, 'sundial'),
            variant: 'sundial'
        }
    ];
    if (role === 'park-lawn') {
        const out = [];
        const taken = new Set();
        for (const c of inner){
            if (rand(f.seed, 'R-G01', c, 'bed') > 0.3) continue;
            if (taken.has(c) || DIRS.some((d)=>taken.has(neighbor(c, d)))) continue;
            taken.add(c);
            out.push({
                cell: c,
                variant: 'bed'
            });
        }
        if (out.length === 0 && inner.length > 0) out.push({
            cell: seeded(inner, 'bed'),
            variant: 'bed'
        });
        return out;
    }
    return [];
}
export default defineRule({
    id: 'R-G01.garden',
    part: 'roles',
    tier: 1,
    priority: 3990,
    about: 'Reads: garden regions, the yard each lies in, windmills within reach, water and houses beside. Claims: the garden region’s role. Emits: garden-piece features.',
    find ({ facts }) {
        const out = [];
        const mills = windmills(facts);
        for (const g of facts.structures.values()){
            if (g.kind !== 'garden') continue;
            const role = gardenRole(facts, g, mills);
            out.push({
                anchor: g.cells[0],
                structure: g.id,
                data: {
                    role,
                    pieces: gardenPieces(facts, g, role)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, c.data.role);
        for (const p of c.data.pieces)out.feature({
            type: 'garden-piece',
            structure: c.structure,
            cell: p.cell,
            variant: p.variant
        });
    }
});
