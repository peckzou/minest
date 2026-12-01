import { defineRule } from '../../resolve/engine/api.js';
import { townColor } from '../decoration/lib.js';
import { findCastles } from './castle.lib.js';
import { navOf } from './people.lib.js';
export default defineRule({
    id: 'L36.garrison',
    part: 'life',
    tier: 2,
    priority: 735,
    about: 'Reads: keeps, curtain walls, gatehouses and castle turrets; the walking graph. Emits: one garrison actor per castle with a gate (4 soldiers, 6 for a keep with walls).',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        return findCastles(ctx.plan, nav).filter((c)=>c.gate !== null).map((c)=>({
                anchor: nav.nodes[c.gate.node].cell,
                structure: c.id,
                key: `castle${c.id}`,
                data: {
                    size: c.troop
                }
            }));
    },
    apply (c, out, ctx) {
        out.actor({
            type: 'garrison',
            at: null,
            home: c.structure,
            params: {
                size: c.data.size,
                color: townColor(ctx.seed)
            }
        });
    }
});
