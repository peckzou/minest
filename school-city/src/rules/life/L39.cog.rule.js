import { defineRule } from '../../resolve/engine/api.js';
import { emitCall, shipCandidates } from './ships.lib.js';
export default defineRule({
    id: 'L39.cog',
    part: 'life',
    tier: 2,
    priority: 610,
    townWide: true,
    about: 'Reads: dock cells, quay walls, open water to the edge of the map (berths.fact.ts). Emits: one ship-call (cog) with its berth, once the port has 6+ dock cells and a berth of 5+; haunt-ship sockets along the quay.',
    find: ({ facts })=>shipCandidates(facts, 'cog'),
    apply (c, out, ctx) {
        emitCall('cog', 'L39.cog', c, out, ctx);
    }
});
