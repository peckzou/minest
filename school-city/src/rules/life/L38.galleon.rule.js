import { defineRule } from '../../resolve/engine/api.js';
import { emitCall, shipCandidates } from './ships.lib.js';
export default defineRule({
    id: 'L38.galleon',
    part: 'life',
    tier: 2,
    priority: 620,
    townWide: true,
    about: 'Reads: dock cells, quay walls, open water to the edge of the map (berths.fact.ts). Emits: one ship-call (galleon) with its berth, once the port has 12+ dock cells and a berth of 8+; haunt-ship sockets along the quay.',
    find: ({ facts })=>shipCandidates(facts, 'galleon'),
    apply (c, out, ctx) {
        emitCall('galleon', 'L38.galleon', c, out, ctx);
    }
});
