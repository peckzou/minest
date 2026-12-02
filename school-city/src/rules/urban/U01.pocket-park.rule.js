import { neighbor, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { DIRS } from '../../resolve/facts/lib.js';
import { clearways, cornerPos, edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer, plotOf, sidesWith } from './plots.js';
const RULE = 'U01.pocket-park';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 990,
    about: 'Reads: landUse (pocket parks: leftovers touching a street or plaza), clearways. Claims: the floor slots of its bench, beds and shrubs.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const park of landUse(facts).pocketParks){
            const plot = plotOf(facts, park.cells, seed);
            const anchor = park.cells[0];
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            const hedged = [];
            for (const c of park.cells)for (const d of sidesWith(plot, c, 'street'))hedged.push([
                c,
                d
            ]);
            const isHedged = (c, d)=>hedged.some(([hc, hd])=>hc === c && hd === d);
            const walkedIn = hedged.filter(([c, d])=>clear.walked(c, edgePos(d)));
            const gate = walkedIn[0] ?? (hedged.length ? hedged[hash(seed, RULE, 'gate', anchor) % hedged.length] : null);
            const isGate = (c, d)=>walkedIn.length ? walkedIn.some(([gc, gd])=>gc === c && gd === d) : gate !== null && gate[0] === c && gate[1] === d;
            for (const [c, d] of hedged){
                const minus = (d + 3) % 4, plus = (d + 1) % 4;
                const end = (side)=>{
                    if (isHedged(c, side)) return 0;
                    if (plot.beyond(c, side) !== 'in') return 1;
                    return isHedged(neighbor(c, side), d) ? 0 : 1;
                };
                p.put({
                    type: 'hedge',
                    variant: isGate(c, d) ? 'gap' : 'run',
                    cell: c,
                    pos: edgePos(d),
                    face: opposite(d),
                    claim: false,
                    params: {
                        from: end(minus),
                        to: end(plus),
                        look: look('hedge', c) + d
                    }
                });
            }
            const benches = park.cells.length >= 8 ? 2 : 1;
            let seated = 0;
            const benchCells = new Set();
            for (const c of plot.shuffled('bench')){
                if (seated >= benches) break;
                const walls = sidesWith(plot, c, 'wall');
                const streets = sidesWith(plot, c, 'street');
                const ok = walls.length ? p.put({
                    type: 'bench',
                    variant: 'wood',
                    cell: c,
                    pos: edgePos(walls[0]),
                    face: opposite(walls[0]),
                    seats: 2,
                    params: {
                        look: look('bench', c)
                    }
                }) : streets.length && park.cells.length <= 3 ? p.put({
                    type: 'bench',
                    variant: 'wood',
                    cell: c,
                    pos: 'c',
                    face: opposite(streets[0]),
                    seats: 2,
                    params: {
                        look: look('bench', c)
                    }
                }) : false;
                if (ok) {
                    seated++;
                    benchCells.add(c);
                }
            }
            if (!seated) {
                const c = plot.shuffled('bench2')[0];
                const face = gate ? gate[1] : DIRS[hash(seed, RULE, 'face', c) % 4];
                if (p.put({
                    type: 'bench',
                    variant: 'wood',
                    cell: c,
                    pos: 'c',
                    face,
                    seats: 2,
                    params: {
                        look: look('bench', c)
                    }
                })) benchCells.add(c);
            }
            const beds = park.cells.length >= 8 ? 2 : 1;
            let bedded = 0;
            for (const c of plot.shuffled('bed')){
                if (bedded >= beds) break;
                if (benchCells.has(c) && park.cells.length > 2) continue;
                if (p.put({
                    type: 'flower-bed',
                    variant: 'round',
                    cell: c,
                    pos: 'c',
                    face: 2,
                    params: {
                        flowers: hash(seed, RULE, 'flowers', anchor) % 5,
                        look: look('bed', c)
                    }
                })) bedded++;
            }
            const shrubs = park.cells.length >= 3 ? Math.min(3, Math.floor(park.cells.length / 3)) : 0;
            let planted = 0;
            for (const c of plot.shuffled('shrub')){
                if (planted >= shrubs) break;
                for (const [a, b] of [
                    [
                        0,
                        1
                    ],
                    [
                        1,
                        2
                    ],
                    [
                        2,
                        3
                    ],
                    [
                        3,
                        0
                    ]
                ]){
                    const ba = plot.beyond(c, a), bb = plot.beyond(c, b);
                    if (ba === 'in' || bb === 'in' || ba === 'street' || bb === 'street') continue;
                    if (p.put({
                        type: 'shrub',
                        variant: hash(seed, RULE, 'kind', c) % 3 === 0 ? 'flowering' : 'round',
                        cell: c,
                        pos: cornerPos(a, b),
                        face: 2,
                        params: {
                            look: look('shrub', c)
                        }
                    })) {
                        planted++;
                        break;
                    }
                }
            }
            if (p.items.length) out.push({
                anchor,
                data: p.items
            });
        }
        return out;
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
