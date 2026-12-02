import { above } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'R-T06.campanile',
    part: 'roles',
    tier: 2,
    priority: 8940,
    townWide: true,
    about: 'Reads: every tower in town (town-wide). Emits: role campanile on the tallest tower if it has 6+ storeys and no role; a belfry on its top cell (socket bell).',
    find ({ plan }) {
        let best = null;
        for (const s of plan.structures.values()){
            if (s.kind !== 'tower') continue;
            if (!best || s.cells.length > best.storeys || s.cells.length === best.storeys && s.id < best.id) best = {
                id: s.id,
                storeys: s.cells.length,
                anchor: s.cells[0]
            };
        }
        return best && best.storeys >= 6 ? [
            {
                anchor: best.anchor,
                structure: best.id
            }
        ] : [];
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.structure);
        out.role(s.id, 'campanile');
        const top = s.cells[s.cells.length - 1];
        if (plan.kinds.has(above(top))) return;
        const belfry = out.feature({
            type: 'belfry',
            structure: s.id,
            cell: top
        });
        out.socket({
            type: 'bell',
            owner: belfry,
            cell: top,
            structure: s.id
        });
    }
});
