import { columnIndex, key, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_Y } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { MAT } from '../../core/world.js';
import { defineRule } from '../../resolve/engine/api.js';
import { openWater } from '../../resolve/facts/lib.js';
import { TREE } from '../../style/ground.js';
import { orchards } from '../urban/orchards.fact.js';
const DIRS = [
    0,
    1,
    2,
    3
];
export function groveSizes(f) {
    const trees = [];
    for (const [c, k] of f.kinds)if (k === 'tree') trees.push(c);
    trees.sort((a, b)=>a - b);
    const isTree = new Set(trees);
    const onGround = (c)=>keyY(c) === f.terrain.height[columnIndex(keyX(c), keyZ(c))];
    const size = new Map();
    for (const start of trees){
        if (size.has(start)) continue;
        const group = [
            start
        ];
        const seen = new Set(group);
        for(let i = 0; i < group.length; i++){
            const c = group[i];
            for (const d of DIRS){
                const n = neighbor(c, d);
                if (n === NO_CELL) continue;
                const reach = [
                    n
                ];
                if (onGround(c)) {
                    for (const dy of [
                        1,
                        -1
                    ]){
                        const y = keyY(n) + dy;
                        if (y < 0 || y >= SIZE_Y) continue;
                        const m = key(keyX(n), y, keyZ(n));
                        if (onGround(m)) reach.push(m);
                    }
                }
                for (const m of reach){
                    if (isTree.has(m) && !seen.has(m)) {
                        seen.add(m);
                        group.push(m);
                    }
                }
            }
        }
        for (const c of group)size.set(c, group.length);
    }
    return size;
}
export function treeSpecies(f, cell, groves) {
    const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
    const col = columnIndex(x, z);
    const ground = f.terrain.height[col];
    const rooted = y === ground;
    const nearWater = openWater(f, x, z - 1) || openWater(f, x + 1, z) || openWater(f, x, z + 1) || openWater(f, x - 1, z);
    if (rooted && nearWater && f.terrain.material[col] === MAT.sand) return 'palm';
    if (rooted && nearWater) return 'willow';
    if (rooted && ground >= TREE.pineLevel) return 'pine';
    if (f.world.floors.get(cell) === 'plaza' || DIRS.some((d)=>f.world.floors.get(neighbor(cell, d)) === 'plaza')) return 'planter-tree';
    if (f.world.floors.get(cell) === 'garden') return 'fruit-tree';
    if (orchards(f).byTree.has(cell)) return 'fruit-tree';
    if ((groves.get(cell) ?? 1) >= TREE.grove) return 'grove-tree';
    const roll = rand(f.seed, 'R-P01', cell);
    return roll < TREE.mixRound ? 'round-tree' : roll < TREE.mixRound + TREE.mixCypress ? 'cypress' : 'bush';
}
export default defineRule({
    id: 'R-P01.tree-species',
    part: 'roles',
    tier: 1,
    priority: 3990,
    about: 'Reads: terrain height and material, open water beside the column, floors in and beside the cell, groups of touching trees. Claims: the tree’s role.',
    find ({ facts }) {
        const groves = groveSizes(facts);
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'tree') continue;
            const cell = s.cells[0];
            out.push({
                anchor: cell,
                structure: s.id,
                data: {
                    role: treeSpecies(facts, cell, groves)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, c.data.role);
    }
});
