import { keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { clearways } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { emit, placer, plotOf } from './plots.js';
const RULE = 'U17.drying-green';
function nearestHouse(facts, cell, houses) {
    let best, bestD = Infinity;
    for (const h of houses){
        for (const c of facts.structures.get(h)?.cells ?? []){
            const d = Math.abs(keyX(c) - keyX(cell)) + Math.abs(keyZ(c) - keyZ(cell));
            if (d < bestD) [best, bestD] = [
                h,
                d
            ];
        }
    }
    return best;
}
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 830,
    about: 'Reads: landUse (drying greens: unfenced leftovers of 7–20 cells behind 3+ houses, off every street), clearways. Claims: the centre slots under each washing line, the basket’s slot, a sheet slot per sheet.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const patch of landUse(facts).dryingGreens){
            const plot = plotOf(facts, patch.cells, seed);
            const p = placer((c, pos)=>clear.free(c, pos));
            const used = new Set();
            const lines = [];
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            const want = patch.cells.length >= 12 ? 3 : 2;
            for (const c of plot.shuffled('line')){
                if (lines.length >= want) break;
                for (const [d, face] of [
                    [
                        1,
                        2
                    ],
                    [
                        2,
                        3
                    ]
                ]){
                    const n = neighbor(c, d);
                    if (n === NO_CELL || !plot.has(n) || plot.beyond(c, d) !== 'in') continue;
                    const near = [
                        c,
                        n
                    ].some((k)=>used.has(k) || [
                            0,
                            1,
                            2,
                            3
                        ].some((e)=>used.has(neighbor(k, e))));
                    if (near || !clear.free(c, 'c') || !clear.free(n, 'c')) continue;
                    if (!p.put({
                        type: 'drying-line',
                        variant: 'posts',
                        cell: c,
                        pos: 'c',
                        face,
                        params: {
                            span: 2,
                            look: look('line', c)
                        }
                    })) continue;
                    p.put({
                        type: 'drying-line',
                        cell: c,
                        pos: 'c',
                        face,
                        claim: false,
                        activities: [
                            'hang-washing'
                        ],
                        params: {
                            span: 2,
                            look: look('line', c)
                        }
                    });
                    lines.push({
                        cell: c,
                        next: n,
                        face
                    });
                    used.add(c).add(n);
                    break;
                }
            }
            if (!lines.length) continue;
            const first = lines[0];
            for (const pos of [
                'se',
                'sw',
                'ne',
                'nw'
            ])if (p.put({
                type: 'basket',
                variant: 'washing',
                cell: first.cell,
                pos,
                activities: [
                    'basket'
                ],
                params: {
                    look: look('basket', first.cell)
                }
            })) break;
            const sheets = [];
            for (const c of plot.shuffled('sheet')){
                if (sheets.length >= 2) break;
                if (used.has(c) || !clear.free(c, 'c')) continue;
                p.put({
                    type: 'bleaching-sheet',
                    cell: c,
                    pos: 'nw',
                    face: 2,
                    claim: false,
                    params: {
                        look: look('sheet', c)
                    }
                });
                sheets.push(c);
            }
            out.push({
                anchor: patch.cells[0],
                data: {
                    items: p.items,
                    lines,
                    sheets,
                    houses: patch.houses
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            ...c.data.lines.flatMap((l)=>[
                    slot.floor(l.cell, 'c'),
                    slot.floor(l.next, 'c')
                ]),
            ...c.data.items.filter((i)=>i.type === 'basket').map((i)=>slot.floor(i.cell, i.pos)),
            ...c.data.sheets.map((s)=>slot.custom('sheet', s))
        ],
    apply (c, out, { facts }) {
        const ids = emit(out, c.data.items);
        c.data.items.forEach((item, i)=>{
            if (item.type !== 'drying-line' || item.variant === 'posts') return;
            const home = nearestHouse(facts, item.cell, c.data.houses);
            if (home === undefined) return;
            out.socket({
                id: `${RULE}@${ids[i]}`,
                type: 'errand',
                cell: item.cell,
                dir: (item.face + 1) % 4,
                structure: home,
                name: `laundry|line|${ids[i]}`
            });
        });
    }
});
