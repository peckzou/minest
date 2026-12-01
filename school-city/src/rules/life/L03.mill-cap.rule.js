import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'L03.mill-cap',
    part: 'life',
    tier: 1,
    priority: 969,
    about: 'Reads: mill-hub sockets. Emits: one mill-cap actor per hub, which turns to the wind and carries the sails.',
    find: ({ facts })=>socketsOfType(facts, 'mill-hub').map((s)=>({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id
                }
            })),
    apply (c, out) {
        out.actor({
            type: 'mill-cap',
            at: {
                socket: c.data.socket
            },
            home: c.structure
        });
    }
});
