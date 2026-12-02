import { defineRule } from '../../resolve/engine/api.js';
import { emitCall, shipCandidates } from './ships.lib.js';
export default defineRule({
    id: 'L38-F.freighter',
    part: 'life',
    tier: 2,
    priority: 625,
    townWide: true,
    about: 'Reads: ports’ seaward faces and open water to the edge of the map (berths.fact.ts). Emits: one ship-call (freighter) at each port berth it fits; haunt-ship sockets along the quay.',
    find: ({ facts })=>shipCandidates(facts, 'freighter').filter((c)=>c.data.berth.port !== undefined),
    apply (c, out, ctx) {
        emitCall('freighter', 'L38-F.freighter', c, out, ctx);
    }
});
