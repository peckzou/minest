import { below, keyY, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { defineRule } from '../../resolve/engine/api.js';
const DIRS = [
    0,
    1,
    2,
    3
];
export function floorLinks({ facts, plan }) {
    const floors = facts.world.floors;
    const doors = new Set();
    for (const f of plan.features){
        if (f.type !== 'door' || f.cell === undefined || f.dir === undefined) continue;
        const outside = neighbor(f.cell, f.dir);
        if (outside !== NO_CELL) doors.add(outside * 4 + opposite(f.dir));
    }
    const solidBlock = (c)=>{
        const k = c === NO_CELL ? undefined : facts.kinds.get(c);
        return k !== undefined && KINDS[k].solid;
    };
    const out = [];
    for (const [cell, kind] of floors){
        const structure = facts.floorAt.get(cell);
        if (structure === undefined) continue;
        for (const d of DIRS){
            const n = neighbor(cell, d);
            if (n === NO_CELL) continue;
            const other = floors.get(n);
            if (kind !== 'path') {
                if (other === 'path') out.push({
                    cell,
                    dir: d,
                    structure,
                    variant: 'path'
                });
                continue;
            }
            if (other === 'plaza' || other === 'garden') {
                out.push({
                    cell,
                    dir: d,
                    structure,
                    variant: other
                });
                continue;
            }
            if (other === 'path') continue;
            if (doors.has(cell * 4 + d)) {
                out.push({
                    cell,
                    dir: d,
                    structure,
                    variant: 'door'
                });
                continue;
            }
            const under = below(n);
            const here = facts.kinds.get(n), beneath = under === NO_CELL ? undefined : facts.kinds.get(under);
            if (here === undefined && beneath === undefined) continue;
            const foot = here === 'stairs' && facts.world.blocks.get(n)?.rot === d;
            const head = beneath === 'stairs' && facts.world.blocks.get(under)?.rot === opposite(d);
            if (foot || head) {
                out.push({
                    cell,
                    dir: d,
                    structure,
                    variant: 'stairs'
                });
                continue;
            }
            if (keyY(n) > 0 && here === undefined && solidBlock(under)) {
                const behind = neighbor(cell, opposite(d));
                const pathNeighbours = DIRS.filter((e)=>floors.get(neighbor(cell, e)) === 'path').length;
                if (behind !== NO_CELL && floors.get(behind) === 'path' || pathNeighbours === 0) out.push({
                    cell,
                    dir: d,
                    structure,
                    variant: 'deck'
                });
            }
        }
    }
    return out.sort((a, b)=>a.cell - b.cell || a.dir - b.dir);
}
export default defineRule({
    id: 'J21.floors',
    part: 'joinery',
    tier: 1,
    priority: 790,
    about: 'Reads: floors and what lies beside each cell (other floors, doors, stairs, decks). Emits: floor-link features for the floor generators.',
    find (ctx) {
        return floorLinks(ctx).map((l)=>({
                anchor: l.cell,
                key: l.dir,
                structure: l.structure,
                data: l
            }));
    },
    apply (c, out) {
        out.feature({
            type: 'floor-link',
            structure: c.data.structure,
            cell: c.data.cell,
            dir: c.data.dir,
            variant: c.data.variant
        });
    }
});
