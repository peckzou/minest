import { keyX, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { distToStructure } from '../../resolve/facts/distance.fact.js';
import { wildGrass } from '../../resolve/facts/grass.fact.js';
export const MEADOW_CLEAR = 4;
export const MEADOW_MIN = 30;
const CHICKENS = 8;
export function meadowOf(facts) {
    const far = distToStructure(facts);
    return wildGrass(facts).cells.filter((c)=>far.at(keyX(c), keyZ(c)) >= MEADOW_CLEAR);
}
export default defineRule({
    id: 'L34.grazers',
    part: 'life',
    tier: 3,
    priority: 660,
    about: 'Reads: wild grass far from structures, veg-patch props. Emits: 2–5 sheep on a meadow of 30+ cells; two chickens by a vegetable patch (at most 8).',
    find ({ facts, dressing, seed }) {
        const out = [];
        const meadow = meadowOf(facts);
        if (meadow.length >= MEADOW_MIN) {
            const n = Math.min(5, 2 + Math.floor(meadow.length / 40));
            for(let i = 0; i < n; i++)out.push({
                anchor: meadow[Math.floor((i + 0.5) * meadow.length / n)],
                key: `s${i}`,
                data: {
                    kind: 'sheep',
                    index: i
                }
            });
        }
        let hens = 0;
        for (const p of dressing?.props ?? []){
            if (p.type !== 'veg-patch' || !('cell' in p.at) || hens >= CHICKENS) continue;
            if (rand(seed, 'L34', 'hens', p.id) >= 0.7) continue;
            for(let i = 0; i < 2 && hens < CHICKENS; i++, hens++)out.push({
                anchor: p.at.cell,
                key: `c${p.id}:${i}`,
                data: {
                    kind: 'chicken',
                    index: i
                }
            });
        }
        return out;
    },
    apply (c, out, ctx) {
        const look = Math.floor(ctx.rand('look') * 6);
        if (c.data.kind === 'sheep') out.actor({
            type: 'sheep',
            at: {
                cell: c.anchor,
                pos: 'c'
            },
            params: {
                look
            }
        });
        else out.actor({
            type: 'chicken',
            at: {
                cell: c.anchor,
                pos: c.data.index === 0 ? 'ne' : 'sw'
            },
            params: {
                look
            }
        });
    }
});
