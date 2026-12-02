import { keyX, keyZ, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { clearways, cornerPos, edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer, plotOf, sidesWith } from './plots.js';
const RULE = 'U21.castle-bailey';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 790,
    about: 'Reads: landUse (baileys: ground shut in by a keep or gatehouse and curtain walls or turrets), clearways. Claims: the slots of its well, stable, hay, dummy and butt; a paving slot per cell.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const bailey of landUse(facts).baileys){
            const plot = plotOf(facts, bailey.cells, seed);
            const set = new Set(bailey.cells);
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            for (const c of bailey.cells){
                let mask = 0;
                for (const d of DIRS)if (plot.beyond(c, d) === 'in' && set.has(c + [
                    -256,
                    1,
                    256,
                    -1
                ][d])) mask |= 1 << d;
                p.put({
                    type: 'paving',
                    variant: 'earth',
                    cell: c,
                    pos: 'nw',
                    face: 2,
                    claim: false,
                    params: {
                        mask
                    }
                });
            }
            const mx = bailey.cells.reduce((a, c)=>a + keyX(c), 0) / bailey.cells.length;
            const mz = bailey.cells.reduce((a, c)=>a + keyZ(c), 0) / bailey.cells.length;
            const byMiddle = [
                ...bailey.cells
            ].sort((a, b)=>Math.hypot(keyX(a) - mx, keyZ(a) - mz) - Math.hypot(keyX(b) - mx, keyZ(b) - mz) || a - b);
            for (const c of byMiddle)if (p.put({
                type: 'well',
                cell: c,
                pos: 'c',
                activities: [
                    'fetch-water'
                ],
                params: {
                    look: look('well', c)
                }
            })) break;
            const walled = [];
            for (const c of plot.shuffled('wall')){
                const d = sidesWith(plot, c, 'fence')[0] ?? sidesWith(plot, c, 'wall')[0];
                if (d !== undefined) walled.push([
                    c,
                    d
                ]);
            }
            let stable = false, hay = false;
            for (const [c, d] of walled){
                const dir = d;
                if (!stable) stable = p.put({
                    type: 'stable',
                    cell: c,
                    pos: edgePos(dir),
                    face: opposite(dir),
                    params: {
                        look: look('stable', c)
                    }
                });
                else if (!hay) hay = p.put({
                    type: 'hay',
                    cell: c,
                    pos: edgePos(dir),
                    face: opposite(dir),
                    params: {
                        look: look('hay', c)
                    }
                });
                if (stable && hay) break;
            }
            let dummy = false;
            for (const [c, d] of walled){
                const dir = d;
                const corner = cornerPos(dir, (dir + 1) % 4);
                if (!dummy) dummy = p.put({
                    type: 'practice-dummy',
                    cell: c,
                    pos: corner,
                    params: {
                        look: look('dummy', c)
                    }
                });
                else if (p.put({
                    type: 'archery-butt',
                    cell: c,
                    pos: corner,
                    face: opposite(dir)
                })) break;
            }
            out.push({
                anchor: bailey.cells[0],
                data: {
                    items: p.items,
                    cells: bailey.cells
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            ...claimsOf(c.data.items),
            ...c.data.cells.map((cell)=>slot.custom('paving', cell))
        ],
    apply: (c, out)=>emit(out, c.data.items)
});
