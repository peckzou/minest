import { columnIndex, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { MAT } from '../../core/world.js';
import { defineFact } from '../../resolve/facts/api.js';
export const ORCHARD_MIN = 6;
export const orchards = defineFact('orchards', (f)=>{
    const ground = (x, z)=>x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z ? -1 : f.terrain.height[columnIndex(x, z)];
    const grassy = (c)=>{
        const floor = f.world.floors.get(c);
        if (floor === 'plaza' || floor === 'path') return false;
        return f.terrain.material[columnIndex(keyX(c), keyZ(c))] !== MAT.sand;
    };
    const trees = new Set();
    for (const [c, kind] of f.kinds)if (kind === 'tree' && keyY(c) === ground(keyX(c), keyZ(c)) && grassy(c)) trees.add(c);
    const at = (c, dx, dz)=>c + dx + dz * 128;
    const lattice = new Set();
    for (const t of trees){
        const beside = [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ].some(([dx, dz])=>f.kinds.get(at(t, dx, dz)) === 'tree');
        if (beside) continue;
        if ([
            [
                2,
                0
            ],
            [
                -2,
                0
            ],
            [
                0,
                2
            ],
            [
                0,
                -2
            ]
        ].some(([dx, dz])=>trees.has(at(t, dx, dz)))) lattice.add(t);
    }
    const list = [];
    const byTree = new Map();
    const seen = new Set();
    for (const start of [
        ...lattice
    ].sort((a, b)=>a - b)){
        if (seen.has(start)) continue;
        const group = [];
        const stack = [
            start
        ];
        seen.add(start);
        while(stack.length){
            const t = stack.pop();
            group.push(t);
            for (const [dx, dz] of [
                [
                    2,
                    0
                ],
                [
                    -2,
                    0
                ],
                [
                    0,
                    2
                ],
                [
                    0,
                    -2
                ],
                [
                    2,
                    2
                ],
                [
                    2,
                    -2
                ],
                [
                    -2,
                    2
                ],
                [
                    -2,
                    -2
                ]
            ]){
                const n = at(t, dx, dz);
                if (lattice.has(n) && !seen.has(n)) {
                    seen.add(n);
                    stack.push(n);
                }
            }
        }
        if (group.length < ORCHARD_MIN) continue;
        const g = new Set(group);
        if (!group.some((t)=>g.has(at(t, 2, 0)) && g.has(at(t, 0, 2)) && g.has(at(t, 2, 2)))) continue;
        group.sort((a, b)=>a - b);
        const xs = group.map(keyX), zs = group.map(keyZ);
        const cells = [];
        for(let z = Math.min(...zs); z <= Math.max(...zs); z++){
            for(let x = Math.min(...xs); x <= Math.max(...xs); x++){
                const h = ground(x, z);
                if (h > 0) cells.push(x | z << 7 | h << 14);
            }
        }
        const orchard = {
            trees: group,
            cells: cells.sort((a, b)=>a - b)
        };
        list.push(orchard);
        for (const t of group)byTree.set(t, orchard);
    }
    return {
        list,
        byTree
    };
});
