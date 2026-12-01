import { defineRule, slot } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'L02.smoke',
    part: 'life',
    tier: 1,
    priority: 980,
    about: 'Reads: chimney-top sockets. Claims: the socket (a chimney with a stork nest on it does not smoke). Emits: one smoke actor per chimney, at its socket.',
    find: ({ facts })=>socketsOfType(facts, 'chimney-top').map((s)=>({
                anchor: s.cell,
                structure: s.structure,
                key: s.id,
                data: {
                    socket: s.id
                }
            })),
    claims: (c)=>[
            slot.socket(c.data.socket)
        ],
    apply (c, out) {
        out.actor({
            type: 'smoke',
            at: {
                socket: c.data.socket
            },
            home: c.structure
        });
    }
});
