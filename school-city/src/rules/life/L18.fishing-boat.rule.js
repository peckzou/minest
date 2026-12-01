import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { edgeWater } from './berths.fact.js';
import { seaLane } from './sea-lanes.fact.js';
const open = (facts, x, z)=>inColumnBounds(x, z) && facts.terrain.height[columnIndex(x, z)] === 0 && !facts.kinds.has(key(x, 0, z));
export function berthOf(facts) {
    let best = null;
    let bestScore = -1;
    const yard = new Set();
    if (facts.shapeReady) {
        for (const [id, r] of facts.shape.roles)if (r.role === 'shipyard') for (const c of facts.structures.get(id)?.cells ?? [])yard.add(c);
    }
    const docks = [
        ...facts.kinds
    ].filter(([c, k])=>k === 'dock' && keyY(c) === 0 && !yard.has(c)).map(([c])=>c).sort((a, b)=>a - b);
    const reach = facts.shapeReady ? edgeWater(facts) : null;
    for (const c of docks){
        for (const [dx, dz] of DIR4){
            const x = keyX(c) + dx, z = keyZ(c) + dz;
            if (!open(facts, x, z) || reach && !reach[columnIndex(x, z)]) continue;
            let wet = 0;
            for(let j = -2; j <= 2; j++)for(let i = -2; i <= 2; i++)if (open(facts, x + i + dx, z + j + dz)) wet++;
            if (wet > bestScore) {
                bestScore = wet;
                const ax = -dz, az = dx;
                const ahead = open(facts, x + ax * 2, z + az * 2) ? 1 : -1;
                best = {
                    x: x + 0.5,
                    z: z + 0.5,
                    yaw: Math.atan2(ax * ahead, az * ahead)
                };
            }
        }
    }
    return best;
}
export default defineRule({
    id: 'L18.fishing-boat',
    part: 'life',
    tier: 2,
    priority: 820,
    townWide: true,
    about: 'Reads: dock cells, the sea lane, open water by the docks reachable from the sea. Emits: one fishing boat (at = null) with its berth beside any dock it fits.',
    find ({ facts }) {
        if (seaLane(facts).kind === 'none') return [];
        const berth = berthOf(facts);
        return berth ? [
            {
                anchor: key(0, 0, 0),
                key: 0,
                data: berth
            }
        ] : [];
    },
    apply (c, out, ctx) {
        const r = (v)=>Math.round(v * 1000) / 1000;
        out.actor({
            type: 'fishing-boat',
            at: null,
            params: {
                look: hash(ctx.seed, 'L18', 'look') % 12,
                berthX: r(c.data.x),
                berthZ: r(c.data.z),
                berthYaw: r(c.data.yaw)
            }
        });
    }
});
