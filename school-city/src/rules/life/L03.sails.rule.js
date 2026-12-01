import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { WINDMILL } from '../../style/houses.js';
export default defineRule({
    id: 'L03.sails',
    part: 'life',
    tier: 1,
    priority: 970,
    about: 'Reads: mill-hub sockets, the mill’s height. Emits: one windmill-sails actor per hub.',
    find: ({ facts })=>socketsOfType(facts, 'mill-hub').map((s)=>({
                anchor: s.cell,
                structure: s.structure,
                data: {
                    socket: s.id
                }
            })),
    apply (c, out, ctx) {
        const storeys = c.structure === undefined ? 1 : structureInfo(ctx.facts).get(c.structure)?.storeys ?? 1;
        const size = Math.min(WINDMILL.sailMax, WINDMILL.sail + (storeys - 1) * WINDMILL.sailPerCell);
        out.actor({
            type: 'windmill-sails',
            at: {
                socket: c.data.socket
            },
            home: c.structure,
            params: {
                size: Math.round(size * 100) / 100
            }
        });
    }
});
