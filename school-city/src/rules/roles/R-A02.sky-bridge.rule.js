import { above, keyY, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { AUTO } from '../../style/auto.js';
import { archRuns } from '../joinery/J15.arch-runs.fact.js';
function houseEnds(plan, run) {
    const n = run.cells.length;
    const st = run.stretches[0];
    if (run.stretches.length !== 1 || !st || st.from !== 0 || st.to !== n - 1 || !st.anchoredLo || !st.anchoredHi || n > AUTO.spanMax) return null;
    if (keyY(run.cells[0]) < 2) return null;
    const low = run.axis === 'x' ? 3 : 0, high = run.axis === 'x' ? 1 : 2;
    const a = neighbor(run.cells[0], low), b = neighbor(run.cells[n - 1], high);
    if (a === NO_CELL || b === NO_CELL || plan.kinds.get(a) !== 'house' || plan.kinds.get(b) !== 'house') return null;
    if (plan.kinds.get(above(a)) !== 'house' || plan.kinds.get(above(b)) !== 'house') return null;
    if (run.cells.some((c)=>plan.kinds.has(above(c)))) return null;
    return [
        a,
        b
    ];
}
export default defineRule({
    id: 'R-A02.sky-bridge',
    part: 'roles',
    tier: 2,
    priority: 6980,
    about: 'Reads: arch runs that are one valid span at y ≥ 2 between two houses, with nothing on them. Emits: role sky-bridge, tag deck:covered, a covered-gallery per cell (param color = the first house\'s).',
    find ({ plan, facts }) {
        const out = [];
        for (const [id, runs] of archRuns(facts).byStructure){
            if (runs.some((r)=>houseEnds(plan, r))) out.push({
                anchor: plan.structures.get(id).cells[0],
                structure: id
            });
        }
        return out;
    },
    apply (c, out, { plan, facts }) {
        const id = c.structure;
        out.role(id, 'sky-bridge');
        out.tag(id, 'deck:covered');
        for (const run of archRuns(facts).byStructure.get(id)){
            const ends = houseEnds(plan, run);
            if (!ends) continue;
            const color = plan.world.blocks.get(ends[0])?.color ?? 0;
            for (const cell of run.cells)out.feature({
                type: 'covered-gallery',
                structure: id,
                cell,
                params: {
                    color
                }
            });
        }
    }
});
