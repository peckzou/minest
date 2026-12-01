import { above, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { openWater } from '../../resolve/facts/lib.js';
function quayEdges(s, f) {
    const out = [];
    for (const cell of s.cells){
        if (keyY(cell) > 1 || f.kinds.has(above(cell))) continue;
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(cell, d);
            if (n === NO_CELL || f.kinds.has(n)) continue;
            if (openWater(f, keyX(n), keyZ(n))) out.push({
                cell,
                dir: d
            });
        }
    }
    return out;
}
export default defineRule({
    id: 'R-M05.quay-wall',
    part: 'roles',
    tier: 2,
    priority: 5950,
    about: 'Reads: marble structures with no role and a cell at y ≤ 1 beside open water. Emits: role quay-wall; a bollard (socket mooring) on every second water-side cell; a quay-stair every sixth.',
    find ({ plan, facts }) {
        const out = [];
        for (const s of plan.structures.values()){
            if (s.kind === 'marble' && quayEdges(s, facts).length) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out, { plan, facts }) {
        const s = plan.structures.get(c.structure);
        out.role(s.id, 'quay-wall');
        const edges = quayEdges(s, facts);
        const sidesOf = new Map();
        for (const e of edges)sidesOf.set(e.cell, (sidesOf.get(e.cell) ?? 0) + 1);
        for (const { cell, dir } of edges){
            const along = dir === 0 || dir === 2 ? keyX(cell) : keyZ(cell);
            if (along % 6 === 2 && sidesOf.get(cell) === 1) out.feature({
                type: 'quay-stair',
                structure: s.id,
                cell,
                dir
            });
            else if (along % 2 === 0) {
                const bollard = out.feature({
                    type: 'bollard',
                    structure: s.id,
                    cell,
                    dir
                });
                out.socket({
                    type: 'mooring',
                    owner: bollard,
                    cell,
                    dir,
                    structure: s.id
                });
            }
        }
    }
});
