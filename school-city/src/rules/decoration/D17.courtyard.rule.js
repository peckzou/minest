import { keyX, keyZ, neighbor } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { landUse } from '../urban/land-use.fact.js';
import { emit } from '../urban/plots.js';
import { clearways } from './clearways.fact.js';
const RULE = 'D17.courtyard';
export default defineRule({
    id: RULE,
    part: 'decoration',
    tier: 2,
    priority: 830,
    about: 'Reads: landUse (courtyards), clearways. Claims: the centre slot of the cell nearest the middle (a well or a tree); the cobbles lie flat and claim nothing.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const court of landUse(facts).courtyards){
            const inside = new Set(court.cells);
            const items = [];
            for (const c of court.cells){
                let mask = 0;
                for (const d of DIRS)if (inside.has(neighbor(c, d))) mask |= 1 << d;
                items.push({
                    type: 'cobbles',
                    cell: c,
                    pos: 'c',
                    face: 2,
                    params: {
                        mask
                    },
                    claim: false
                });
            }
            const mx = court.cells.reduce((a, c)=>a + keyX(c), 0) / court.cells.length;
            const mz = court.cells.reduce((a, c)=>a + keyZ(c), 0) / court.cells.length;
            const order = [
                ...court.cells
            ].sort((a, b)=>Math.hypot(keyX(a) - mx, keyZ(a) - mz) - Math.hypot(keyX(b) - mx, keyZ(b) - mz) || a - b);
            const first = court.cells[0];
            const centre = order.find((c)=>clear.free(c, 'c') && clear.headroom(c, 'c') && !clear.doorFronts.has(c)) ?? null;
            if (centre !== null) {
                const look = hash(seed, RULE, first) % 1000;
                items.push(hash(seed, RULE, 'what', first) % 2 === 0 ? {
                    type: 'well',
                    cell: centre,
                    pos: 'c',
                    params: {
                        look
                    }
                } : {
                    type: 'street-tree',
                    cell: centre,
                    pos: 'c',
                    face: 2,
                    params: {
                        look
                    }
                });
            }
            out.push({
                anchor: first,
                data: {
                    items,
                    centre
                }
            });
        }
        return out;
    },
    claims: (c)=>c.data.centre === null ? [] : [
            slot.floor(c.data.centre, 'c')
        ],
    apply: (c, out)=>emit(out, c.data.items)
});
