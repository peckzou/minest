import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { townColor } from '../decoration/lib.js';
import { findCastles } from './castle.lib.js';
import { navOf } from './people.lib.js';
export default defineRule({
    id: 'L37.rider',
    part: 'life',
    tier: 2,
    priority: 734,
    about: 'Reads: castles with a gate (as L36), the walking graph. Emits: one rider actor per garrisoned castle (it rides where a street leads from the gate, else stands tethered there).',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        return findCastles(ctx.plan, nav).filter((c)=>c.gate !== null).map((c)=>({
                anchor: nav.nodes[c.gate.node].cell,
                structure: c.id,
                key: `castle${c.id}`
            }));
    },
    apply (c, out, ctx) {
        out.actor({
            type: 'rider',
            at: null,
            home: c.structure,
            params: {
                color: townColor(ctx.seed),
                look: hash(ctx.seed, 'horse', c.structure ?? 0) % 4
            }
        });
    }
});
