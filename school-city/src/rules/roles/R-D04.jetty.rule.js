import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'R-D04.jetty',
    part: 'roles',
    tier: 1,
    priority: 4960,
    about: 'Reads: dock structures. Claims: the role of every dock no earlier dock rule claimed.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values())if (s.kind === 'dock') out.push({
            anchor: s.cells[0],
            structure: s.id
        });
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'jetty');
    }
});
