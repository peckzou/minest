import { key, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { townFacts } from '../../resolve/facts/town.fact.js';
import { hullSize } from './berths.fact.js';
import { hullClear, obstacleColumns, seaField } from './ship-routes.js';
import { SHIP_LOOKS } from './ships.lib.js';
export const PASS_BEYOND = 8;
export function passingLine(f) {
    const field = seaField(obstacleColumns(f.terrain, f.kinds));
    const h = hullSize('galleon');
    const lines = [];
    const out = PASS_BEYOND;
    for (const inset of [
        4.0,
        4.8
    ]){
        const lo = -out, hiX = SIZE_X + out, hiZ = SIZE_Z + out;
        const cand = [
            {
                x: lo,
                z: inset,
                x2: hiX,
                z2: inset
            },
            {
                x: SIZE_X - inset,
                z: lo,
                x2: SIZE_X - inset,
                z2: hiZ
            },
            {
                x: hiX,
                z: SIZE_Z - inset,
                x2: lo,
                z2: SIZE_Z - inset
            },
            {
                x: inset,
                z: hiZ,
                x2: inset,
                z2: lo
            }
        ];
        for (const c of cand){
            const len = Math.hypot(c.x2 - c.x, c.z2 - c.z);
            const yaw = Math.atan2(c.x2 - c.x, c.z2 - c.z);
            let ok = true, room = Infinity;
            for(let s = out + 2; s <= len - out - 2 && ok; s += 0.5){
                const x = c.x + (c.x2 - c.x) * s / len, z = c.z + (c.z2 - c.z) * s / len;
                ok = hullClear(field, h, x, z, yaw, 0.4);
                room = Math.min(room, field.at(x, z));
            }
            if (ok) lines.push({
                ...c,
                room
            });
        }
        if (lines.length) break;
    }
    if (!lines.length) return null;
    lines.sort((a, b)=>b.room - a.room || a.x + a.z - b.x - b.z);
    const { x, z, x2, z2 } = lines[0];
    return {
        x,
        z,
        x2,
        z2
    };
}
export default defineRule({
    id: 'L42.passing-sails',
    part: 'life',
    tier: 3,
    priority: 580,
    townWide: true,
    about: 'Reads: the open sea along the edges of the map; lighthouses (more often). Emits: one ship-call (passing) with the line it crosses on.',
    find ({ facts }) {
        const line = passingLine(facts);
        return line ? [
            {
                anchor: key(0, 0, 0),
                key: 'passing',
                data: line
            }
        ] : [];
    },
    apply (c, out, ctx) {
        const d = c.data;
        const often = (townFacts(ctx.facts).structuresByKind.get('lighthouse') ?? 0) > 0 ? 1 : 0;
        out.actor({
            type: 'ship-call',
            variant: 'passing',
            at: null,
            params: {
                look: hash(ctx.seed, 'L42', 'look') % SHIP_LOOKS,
                x: d.x,
                z: d.z,
                x2: d.x2,
                z2: d.z2,
                often
            }
        });
    }
});
