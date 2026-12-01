import { key } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { townFacts } from '../../resolve/facts/town.fact.js';
import { SHIPS } from '../../style/ships.js';
import { seaLane } from './sea-lanes.fact.js';
const PASSING = 0.9;
export default defineRule({
    id: 'L19.sailboats',
    part: 'life',
    tier: 1,
    priority: 810,
    townWide: true,
    about: 'Reads: the sea lane (terrain, every block), dock cells. Emits: two sailboats, one more per 14 dock cells, at most 4; fewer on a short or narrow lane; none without a lane.',
    find ({ facts }) {
        const lane = seaLane(facts);
        if (lane.kind === 'none') return [];
        const docks = townFacts(facts).cellsByKind.get('dock') ?? 0;
        let count = Math.min(Math.round(SHIPS.sailMax), Math.round(SHIPS.sailBase) + Math.floor(docks / Math.max(1, SHIPS.sailPerDocks)));
        if (lane.kind === 'shuttle' && lane.width < PASSING) count = Math.min(count, 1);
        count = Math.min(count, Math.max(1, Math.floor(lane.length / 25)));
        return Array.from({
            length: Math.max(0, count)
        }, (_, index)=>({
                anchor: key(0, 0, 0),
                key: index,
                data: {
                    index,
                    count
                }
            }));
    },
    apply (c, out, ctx) {
        out.actor({
            type: 'sailboat',
            at: null,
            params: {
                index: c.data.index,
                count: c.data.count,
                look: hash(ctx.seed, 'L19', 'look', c.data.index) % 12
            }
        });
    }
});
