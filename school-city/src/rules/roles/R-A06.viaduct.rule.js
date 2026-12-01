import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'R-A06.viaduct',
    part: 'roles',
    tier: 1,
    priority: 6940,
    about: 'Reads: arch structures with no role yet. Emits: role viaduct.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values())if (s.kind === 'arch') out.push({
            anchor: s.cells[0],
            structure: s.id
        });
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'viaduct');
    }
});
