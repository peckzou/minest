import { defineRule } from '../../resolve/engine/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
export default defineRule({
    id: 'L29.bells',
    part: 'life',
    tier: 2,
    priority: 710,
    about: 'Reads: bell and clock-hands sockets. Emits: a bell actor in each belfry and a clock-hands actor on each clock face.',
    find: ({ facts })=>[
            'bell',
            'clock-hands'
        ].flatMap((type)=>socketsOfType(facts, type).map((s)=>({
                    anchor: s.cell,
                    structure: s.structure,
                    key: s.id,
                    data: {
                        socket: s.id,
                        type
                    }
                }))),
    apply (c, out) {
        out.actor({
            type: c.data.type,
            at: {
                socket: c.data.socket
            },
            home: c.structure
        });
    }
});
