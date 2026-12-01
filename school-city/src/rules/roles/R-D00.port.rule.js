import { defineRule } from '../../resolve/engine/api.js';
import { portOf, portRules, quayWallsOf } from './port-shape.js';
export default defineRule({
    id: 'R-D00.port',
    part: 'roles',
    tier: 2,
    priority: 4995,
    about: 'Reads: dock cells, the terrain and quay walls beside them, open water off them. Claims: the dock’s role.',
    find ({ facts, plan }) {
        const out = [];
        const wall = quayWallsOf({
            structureAt: facts.structureAt,
            roles: plan.roles
        });
        const rules = portRules();
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            if (portOf(facts, s.cells, rules, wall)) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'port');
    }
});
