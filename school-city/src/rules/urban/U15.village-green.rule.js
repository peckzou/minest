import { keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer } from './plots.js';
const RULE = 'U15.village-green';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 850,
    about: 'Reads: landUse (greens: open grass a ring of 4+ houses looks across, touching a street, no square near), clearways, trees. Claims: the maypole’s and the sign’s slots and each ring-benched tree; the sward claims nothing.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const green of landUse(facts).greens){
            const set = new Set(green.cells);
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            for (const c of green.cells){
                let mask = 0;
                for (const d of DIRS)if (set.has(neighbor(c, d))) mask |= 1 << d;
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
            const trees = [];
            for (const c of green.cells){
                for (const d of DIRS){
                    const n = neighbor(c, d);
                    if (n !== NO_CELL && facts.kinds.get(n) === 'tree' && !trees.includes(n)) trees.push(n);
                }
            }
            trees.sort((a, b)=>a - b);
            const near = (c, k)=>trees.some((t)=>Math.abs(keyX(t) - keyX(c)) + Math.abs(keyZ(t) - keyZ(c)) < k);
            const mx = green.cells.reduce((a, c)=>a + keyX(c), 0) / green.cells.length;
            const mz = green.cells.reduce((a, c)=>a + keyZ(c), 0) / green.cells.length;
            const middle = [
                ...green.cells
            ].filter((c)=>!near(c, 2)).sort((a, b)=>Math.hypot(keyX(a) - mx, keyZ(a) - mz) - Math.hypot(keyX(b) - mx, keyZ(b) - mz) || a - b);
            for (const c of middle)if (p.put({
                type: 'maypole',
                cell: c,
                pos: 'c',
                activities: [
                    'dance'
                ],
                params: {
                    look: look('maypole', c)
                }
            })) break;
            for (const t of trees)p.put({
                type: 'ring-bench',
                cell: t,
                pos: 'c',
                face: 2,
                claim: false,
                seats: 4,
                params: {
                    look: look('bench', t)
                }
            });
            sign: for (const c of green.cells){
                for (const d of DIRS){
                    if (facts.world.floors.get(neighbor(c, d)) !== 'path') continue;
                    if (p.put({
                        type: 'village-sign',
                        cell: c,
                        pos: edgePos(d),
                        face: d,
                        params: {
                            look: look('sign', c)
                        }
                    })) break sign;
                }
            }
            out.push({
                anchor: green.cells[0],
                data: {
                    items: p.items,
                    trees
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            ...claimsOf(c.data.items),
            ...c.data.trees.map((t)=>slot.custom(RULE, 'ring', t))
        ],
    apply: (c, out)=>emit(out, c.data.items)
});
