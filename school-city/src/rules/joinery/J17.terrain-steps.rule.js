import { columnIndex, DIR4_NAMES, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_Y } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
const DIRS = [
    0,
    1,
    2,
    3
];
export function terrainSteps(f) {
    const ground = (x, z)=>inColumnBounds(x, z) ? f.terrain.height[columnIndex(x, z)] : 0;
    const out = [];
    for (const [cell, kind] of f.world.floors){
        if (kind !== 'path') continue;
        const y = keyY(cell);
        if (y !== ground(keyX(cell), keyZ(cell))) continue;
        const structure = f.floorAt.get(cell);
        if (structure === undefined) continue;
        for (const d of DIRS){
            const n = neighbor(cell, d);
            if (n === NO_CELL || y + 1 >= SIZE_Y || ground(keyX(n), keyZ(n)) !== y + 1) continue;
            const up = key(keyX(n), y + 1, keyZ(n));
            if (f.world.floors.get(up) === 'path' && f.floorAt.get(up) === structure) out.push({
                cell,
                dir: d,
                structure
            });
        }
    }
    return out.sort((a, b)=>a.cell - b.cell || a.dir - b.dir);
}
export default defineRule({
    id: 'J17.terrain-steps',
    part: 'joinery',
    tier: 1,
    priority: 830,
    about: 'Reads: path cells on terrain one level apart. Emits: terrain-steps on the lower cell. Claims: that cell’s edge slot toward the steps.',
    find ({ facts }) {
        return terrainSteps(facts).map((s)=>({
                anchor: s.cell,
                key: s.dir,
                structure: s.structure,
                data: s
            }));
    },
    claims (c) {
        return [
            slot.floor(c.data.cell, DIR4_NAMES[c.data.dir])
        ];
    },
    apply (c, out) {
        out.feature({
            type: 'terrain-steps',
            structure: c.data.structure,
            cell: c.data.cell,
            dir: c.data.dir
        });
    }
});
