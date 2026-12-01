import { keyX, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { clearways, edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
import { claimsOf, emit, placer, plotOf } from './plots.js';
const RULE = 'U14.burgage-plots';
export default defineRule({
    id: RULE,
    part: 'urban',
    tier: 2,
    priority: 860,
    about: 'Reads: landUse (burgages: fenced land behind the backs of a row of houses), clearways. Claims: the slots of its benches, patches, poles, sheds, heaps and fruit trees; party fences claim nothing.',
    find ({ facts, seed }) {
        const clear = clearways(facts);
        const out = [];
        for (const land of landUse(facts).burgages){
            const plot = plotOf(facts, land.cells, seed);
            const p = placer((c, pos)=>clear.free(c, pos));
            const look = (k, c)=>hash(seed, RULE, k, c) % 1000;
            const D = land.dir;
            const acrossX = D === 0 || D === 2;
            const along = (c)=>acrossX ? keyX(c) : keyZ(c);
            const depthOf = (c)=>{
                const v = acrossX ? keyZ(c) : keyX(c);
                const all = land.cells.map((k)=>acrossX ? keyZ(k) : keyX(k));
                return D === 0 || D === 3 ? v - Math.min(...all) : Math.max(...all) - v;
            };
            const owner = new Map();
            for (const c of land.cells){
                const a = along(c);
                let best = land.houses[0], bestD = Infinity;
                for (const h of land.houses){
                    const d = Math.min(...h.along.map((v)=>Math.abs(v - a)));
                    if (d < bestD) [best, bestD] = [
                        h,
                        d
                    ];
                }
                owner.set(c, best.id);
            }
            const fenced = new Set();
            const up = acrossX ? 1 : 2;
            for (const c of land.cells){
                const n = neighbor(c, up);
                if (n !== NO_CELL && plot.has(n) && plot.beyond(c, up) === 'in' && owner.get(n) !== owner.get(c)) fenced.add(`${c}`);
            }
            const face = opposite(up);
            const minus = (face + 1) % 4;
            for (const c of land.cells){
                if (!fenced.has(`${c}`)) continue;
                const prev = neighbor(c, minus);
                const from = prev !== NO_CELL && fenced.has(`${prev}`) ? 0 : 1;
                p.put({
                    type: 'garden-fence',
                    variant: 'picket',
                    cell: c,
                    pos: edgePos(up),
                    face,
                    claim: false,
                    params: {
                        from,
                        to: 1,
                        look: look('fence', c)
                    }
                });
            }
            const ids = [
                ...new Set(land.cells.map((c)=>owner.get(c)))
            ].sort((a, b)=>a - b);
            for (const id of ids){
                const cells = land.cells.filter((c)=>owner.get(c) === id);
                const cols = [
                    ...new Set(cells.map(along))
                ].sort((a, b)=>a - b);
                const mid = cols[Math.floor((cols.length - 1) / 2)];
                const spine = cells.filter((c)=>along(c) === mid).sort((a, b)=>depthOf(a) - depthOf(b));
                if (spine.length < 2) continue;
                const salt = hash(seed, RULE, 'plot', id, spine[0]);
                const far = spine[spine.length - 1];
                const sunny = D === 0;
                p.put({
                    type: 'fruit-tree',
                    cell: far,
                    pos: 'c',
                    face: 2,
                    params: {
                        fruit: salt % 3 === 0 ? 1 : 0,
                        look: look('tree', far)
                    }
                });
                const sideCell = spine.length >= 3 ? spine[spine.length - 2] : far;
                const sides = acrossX ? [
                    1,
                    3
                ] : [
                    0,
                    2
                ];
                const sideDir = sides.find((d)=>plot.beyond(sideCell, d) !== 'in' || owner.get(neighbor(sideCell, d)) !== id) ?? sides[salt % 2];
                if (salt % 2 === 0) p.put({
                    type: 'shed',
                    cell: sideCell,
                    pos: edgePos(sideDir),
                    face: opposite(sideDir),
                    params: {
                        look: look('shed', sideCell)
                    }
                });
                else p.put({
                    type: 'compost',
                    cell: sideCell,
                    pos: edgePos(sideDir),
                    face: opposite(sideDir),
                    params: {
                        look: look('compost', sideCell)
                    }
                });
                const near = spine[0];
                if (sunny) p.put({
                    type: 'bench',
                    variant: 'wood',
                    cell: near,
                    pos: edgePos(D),
                    face: opposite(D),
                    seats: 2,
                    params: {
                        look: look('bench', near)
                    }
                });
                const middle = spine.slice(0, spine.length >= 3 ? -2 : -1);
                let washed = false;
                middle.forEach((c, i)=>{
                    const wash = !washed && (i + salt) % 3 === 1;
                    if (wash) {
                        washed = p.put({
                            type: 'washing-pole',
                            cell: c,
                            pos: 'c',
                            face: acrossX ? 1 : 2,
                            activities: [
                                'hang-washing'
                            ],
                            params: {
                                look: look('wash', c)
                            }
                        });
                    } else p.put({
                        type: 'veg-patch',
                        cell: c,
                        pos: 'c',
                        face: 2,
                        params: {
                            look: look('veg', c)
                        }
                    });
                });
            }
            if (p.items.length) out.push({
                anchor: land.cells[0],
                data: p.items
            });
        }
        return out;
    },
    claims: (c)=>claimsOf(c.data),
    apply: (c, out)=>emit(out, c.data)
});
