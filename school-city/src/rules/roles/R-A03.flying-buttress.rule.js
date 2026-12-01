import { defineRule } from '../../resolve/engine/api.js';
import { archRuns, hangingRun } from '../joinery/J15.arch-runs.fact.js';
export default defineRule({
    id: 'R-A03.flying-buttress',
    part: 'roles',
    tier: 2,
    priority: 6970,
    about: 'Reads: arch structures that are one hanging run with nothing on it, anchored on a tower, marble or a chapel. Emits: role flying-buttress, tag arch:buttress, a pinnacle on the outer cell.',
    find ({ plan, facts }) {
        const out = [];
        for (const [id, runs] of archRuns(facts).byStructure){
            const h = hangingRun(plan, runs);
            if (!h) continue;
            const kind = plan.kinds.get(h.anchor);
            const chapel = kind === 'house' && plan.roles.get(plan.structureAt.get(h.anchor))?.role === 'chapel';
            if (kind === 'tower' || kind === 'marble' || chapel) out.push({
                anchor: plan.structures.get(id).cells[0],
                structure: id,
                data: h
            });
        }
        return out;
    },
    apply (c, out) {
        const id = c.structure;
        out.role(id, 'flying-buttress');
        out.tag(id, 'arch:buttress');
        out.feature({
            type: 'pinnacle',
            structure: id,
            cell: c.data.outer
        });
    }
});
