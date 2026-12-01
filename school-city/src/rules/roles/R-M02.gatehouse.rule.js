import { above, edgeOf, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { archRuns } from '../joinery/J15.arch-runs.fact.js';
import { battlements, exposedSides } from './R-M03.castle.js';
function closes(plan, from, d) {
    const n = neighbor(from, d);
    const kind = n === NO_CELL ? undefined : plan.kinds.get(n);
    if (kind === 'marble') return 'marble';
    const e = edgeOf(from, d);
    if (kind === 'wall' || e !== NO_CELL && plan.world.edges.get(e) === 'wall') return 'wall';
    return null;
}
function gatesOf(plan, run) {
    if (plan.roles.get(run.structure)?.role !== 'gateway') return [];
    const lowDir = run.axis === 'x' ? 3 : 0, highDir = run.axis === 'x' ? 1 : 2;
    const first = run.cells[0], last = run.cells[run.cells.length - 1];
    const lo = closes(plan, first, lowDir), hi = closes(plan, last, highDir);
    if (!lo || !hi) return [];
    const out = [];
    const add = (cell, d)=>{
        const id = plan.structureAt.get(neighbor(cell, d));
        if (id !== undefined && !out.some((g)=>g.marble === id)) {
            out.push({
                marble: id,
                arch: run.structure,
                cells: run.cells,
                touch: neighbor(cell, d),
                through: run.axis === 'x' ? [
                    0,
                    2
                ] : [
                    1,
                    3
                ]
            });
        }
    };
    if (lo === 'marble') add(first, lowDir);
    if (hi === 'marble') add(last, highDir);
    return out;
}
export default defineRule({
    id: 'R-M02.gatehouse',
    part: 'roles',
    tier: 2,
    priority: 5980,
    about: 'Reads: gateway arches (role from R-A04) and what closes each end of their span: marble, wall pieces or wall edges. ' + 'Emits: role gatehouse on the marble, with battlements on its top edges and an arrow-slit each way; one portcullis on each cell of the arch.',
    find ({ plan, facts }) {
        const out = [];
        for (const run of archRuns(facts).runs){
            for (const g of gatesOf(plan, run))out.push({
                anchor: plan.structures.get(g.marble).cells[0],
                structure: g.marble,
                key: g.arch,
                data: g
            });
        }
        return out;
    },
    apply (c, out, { plan }) {
        out.role(c.data.marble, 'gatehouse');
        const block = plan.structures.get(c.data.marble);
        battlements(block, plan, out);
        const mine = new Set(block.cells);
        let top = c.data.touch;
        while(mine.has(above(top)))top = above(top);
        const exposed = exposedSides(block, plan);
        for (const d of c.data.through)if (exposed(top, d)) out.feature({
            type: 'arrow-slit',
            structure: block.id,
            cell: top,
            dir: d
        });
        for (const cell of c.data.cells){
            if (plan.features.some((f)=>f.type === 'portcullis' && f.cell === cell)) continue;
            out.feature({
                type: 'portcullis',
                structure: c.data.arch,
                cell
            });
        }
    }
});
