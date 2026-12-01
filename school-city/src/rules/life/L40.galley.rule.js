import { defineRule } from '../../resolve/engine/api.js';
import { emitCall, shipCandidates } from './ships.lib.js';
export default defineRule({
    id: 'L40.galley',
    part: 'life',
    tier: 3,
    priority: 600,
    townWide: true,
    about: 'Reads: lighthouses, dock cells, quay walls, open water to the edge of the map (berths.fact.ts). Emits: one ship-call (galley) with its berth, if the town has a lighthouse and a berth of 6+; haunt-ship sockets along the quay.',
    find: ({ facts })=>shipCandidates(facts, 'galley'),
    apply (c, out, ctx) {
        emitCall('galley', 'L40.galley', c, out, ctx);
    }
});
