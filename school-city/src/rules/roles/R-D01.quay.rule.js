import { defineRule } from '../../resolve/engine/api.js';
import { DOCK } from '../../style/dock.js';
import { quayOf } from './dock-shape.js';
export default defineRule({
    id: 'R-D01.quay',
    part: 'roles',
    tier: 2,
    priority: 4990,
    about: 'Reads: dock cells and the terrain beside them. Claims: the dock’s role.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'dock') continue;
            if (quayOf(facts, s.cells, DOCK.quayCells)) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'quay');
    }
});
