import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'N03.minest-movers',
    part: 'life',
    tier: 2,
    priority: 705,
    about: 'Reads: mw-move sockets. Emits: an mw-mover actor at each, for its moving piece.',
    find: ({ facts })=>socketsOfType(facts, 'mw-move').map((s)=>({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id,
                    piece: s.name ?? ''
                }
            })),
    apply (c, out) {
        out.actor({
            type: 'mw-mover',
            at: {
                socket: c.data.socket
            },
            home: c.structure,
            params: {
                piece: c.data.piece
            }
        });
    }
});
