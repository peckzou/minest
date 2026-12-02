import { above } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { shedOf, yardShape } from '../roles/shipyard-shape.js';
import { navOf } from './people.lib.js';
import { doorPlace } from './town.lib.js';
export default defineRule({
    id: 'L75.shipyard',
    part: 'life',
    tier: 2,
    priority: 250,
    about: 'Reads: shipyard roles, their docks, their sheds, the walking graph. Emits: errand sockets shipyard|slip at the head of the slip and shipyard|shed at the timber shed’s door.',
    find (ctx) {
        const nav = navOf(ctx);
        const out = [];
        for (const [id, r] of ctx.plan.roles){
            if (r.role !== 'shipyard') continue;
            const s = ctx.facts.structures.get(id);
            const yard = s ? yardShape(ctx.facts, s.cells) : null;
            if (!yard) continue;
            const head = above(yard.slip[0]);
            out.push({
                anchor: head,
                key: 'slip',
                data: {
                    role: 'slip',
                    ref: `${yard.slip.length}:${yard.ship}`,
                    dir: yard.seaward,
                    structure: id
                }
            });
            const shed = shedOf(ctx.plan, yard);
            const place = nav && shed !== null ? doorPlace(nav, shed) : null;
            if (place) out.push({
                anchor: place.cell,
                key: `shed:${head}`,
                data: {
                    role: 'shed',
                    ref: String(head),
                    place
                }
            });
        }
        return out;
    },
    apply (c, out) {
        const d = c.data;
        const id = `L75.shipyard@${c.anchor}:${String(c.key)}`;
        if (d.role === 'slip') out.socket({
            id,
            type: 'errand',
            cell: c.anchor,
            dir: d.dir,
            structure: d.structure,
            name: `shipyard|slip|${d.ref}`
        });
        else out.socket({
            id,
            type: 'errand',
            cell: c.anchor,
            dir: d.place.dir,
            structure: d.place.structure,
            name: `shipyard|shed|${d.ref}`
        });
    }
});
