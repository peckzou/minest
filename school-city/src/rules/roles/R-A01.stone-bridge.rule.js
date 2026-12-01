import { defineRule } from '../../resolve/engine/api.js';
import { AUTO } from '../../style/auto.js';
import { archRuns } from '../joinery/J15.arch-runs.fact.js';
function bridgeRuns(runs) {
    return runs.filter((r)=>r.stretches.some((st)=>st.anchoredLo && st.anchoredHi && st.overWater && st.to - st.from + 1 <= AUTO.spanMax));
}
export default defineRule({
    id: 'R-A01.stone-bridge',
    part: 'roles',
    tier: 1,
    priority: 6990,
    about: 'Reads: arch runs (J15.arch-runs): a stretch anchored at both ends, at most spanMax long, with open water under it. ' + 'Emits: role stone-bridge, tag deck:humped, a bridge-end (socket bridge-end) at each end of each bridging run.',
    find ({ facts, plan }) {
        const out = [];
        for (const [id, runs] of archRuns(facts).byStructure){
            if (bridgeRuns(runs).length) out.push({
                anchor: plan.structures.get(id).cells[0],
                structure: id,
                data: {
                    id
                }
            });
        }
        return out;
    },
    apply (c, out, { facts }) {
        const id = c.data.id;
        out.role(id, 'stone-bridge');
        out.tag(id, 'deck:humped');
        for (const run of bridgeRuns(archRuns(facts).byStructure.get(id))){
            const low = run.axis === 'x' ? 3 : 0, high = run.axis === 'x' ? 1 : 2;
            const ends = [
                [
                    run.cells[0],
                    low
                ],
                [
                    run.cells[run.cells.length - 1],
                    high
                ]
            ];
            for (const [cell, dir] of ends){
                const end = out.feature({
                    type: 'bridge-end',
                    structure: id,
                    cell,
                    dir
                });
                out.socket({
                    type: 'bridge-end',
                    owner: end,
                    cell,
                    dir,
                    structure: id
                });
            }
        }
    }
});
