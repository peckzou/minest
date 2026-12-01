import { keyX, keyY, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U18.orchard';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 820,
    about: 'Reads: orchards (trees on a grid of spacing 2), landUse (the grass between them), clearways, the trees\' roles (a fruit tree\'s ladder rests in its fork). Claims: the slots of its ladders, baskets and hives; the mown sward claims nothing.',
    find ({ facts, seed, plan }) {
        const clear = clearways(facts);
        const out = [];
        for (const use of landUse(facts).orchards){
            const o = use.orchard;
            const grass = new Set(use.cells);
            const treeSet = new Set(o.trees);
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            for (const c of use.cells){
                let mask = 0;
                for (const d of DIRS){
                    const n = neighbor(c, d);
                    if (grass.has(n) || treeSet.has(n)) mask |= 1 << d;
                }
                p.put({
                    type: 'sward',
                    cell: c,
                    pos: 'nw',
                    face: 2,
                    claim: false,
                    params: {
                        mask,
                        stripe: keyX(c) % 2,
                        level: keyY(c)
                    }
                });
            }
            for (const t of o.trees){
                const roll = hash(seed, RULE, 'tree', t) % 4;
                if (roll > 1) continue;
                const sid = plan.structureAt.get(t);
                const lean = sid !== undefined && plan.roles.get(sid)?.role === 'fruit-tree' ? {
                    tree: sid
                } : {};
                const start = hash(seed, RULE, 'side', t) % 4;
                for(let k = 0; k < 4; k++){
                    const d = (start + k) % 4;
                    const n = neighbor(t, d);
                    if (n === NO_CELL || !grass.has(n)) continue;
                    const ok = roll === 0 ? p.put({
                        type: 'ladder',
                        cell: n,
                        pos: edgePos(opposite(d)),
                        face: d,
                        activities: [
                            'pick'
                        ],
                        params: {
                            back: 0.42,
                            look: look('ladder', t),
                            ...lean
                        }
                    }) : p.put({
                        type: 'basket',
                        variant: 'apples',
                        cell: n,
                        pos: edgePos(opposite(d)),
                        face: d,
                        activities: [
                            'basket'
                        ],
                        params: {
                            look: look('basket', t)
                        }
                    });
                    if (ok) break;
                }
            }
            const zs = use.cells.map(keyZ);
            const south = use.cells.filter((c)=>keyZ(c) === Math.max(...zs)).sort((a, b)=>hash(seed, RULE, 'hive', a) - hash(seed, RULE, 'hive', b));
            let hives = 0;
            for (const c of south){
                if (hives >= 2) break;
                if (p.put({
                    type: 'beehive',
                    cell: c,
                    pos: 's',
                    face: 2,
                    params: {
                        look: look('hive', c)
                    }
                })) hives++;
            }
            if (p.items.length) out.push({
                anchor: o.trees[0],
                data: p.items
            });
        }
        return out;
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
