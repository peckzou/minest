import { edgeOf, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { edgePos } from '../decoration/clearways.fact.js';
import { landUse } from './land-use.fact.js';
const AROUND = [
    'n',
    'e',
    's',
    'w',
    'ne',
    'se',
    'sw',
    'nw'
];
export default defineRule({
    id: 'U03.front-garden',
    part: 'urban',
    tier: 1,
    priority: 970,
    about: 'Reads: landUse (front gardens: main doors, the grass cell before them, the street beyond). Claims: the eight outer floor slots of the garden cell.',
    find: ({ facts })=>landUse(facts).frontGardens.map((g)=>({
                anchor: g.cell,
                structure: g.house,
                data: g
            })),
    claims: (c)=>AROUND.map((p)=>slot.floor(c.anchor, p)),
    apply (c, out, ctx) {
        const g = c.data;
        const cell = g.cell;
        const look = Math.floor(ctx.rand('look') * 1000);
        const minus = (g.dir + 3) % 4, plus = (g.dir + 1) % 4;
        const next = landUse(ctx.facts).frontGardens.some((o)=>o.cell === neighbor(cell, plus) && o.dir === g.dir);
        const edges = ctx.plan.world.edges;
        const placed = (d)=>edges.has(edgeOf(cell, d));
        const at = (c, d)=>c !== NO_CELL && edges.has(edgeOf(c, d));
        const meets = (side)=>placed(side) || at(neighbor(cell, g.dir), side) || at(neighbor(cell, side), g.dir);
        if (!placed(g.dir)) out.prop({
            type: 'garden-fence',
            variant: 'gate',
            at: {
                cell,
                pos: edgePos(g.dir),
                face: opposite(g.dir)
            },
            params: {
                from: meets(minus) ? 0 : 1,
                to: next || meets(plus) ? 0 : 1,
                look
            }
        });
        if (g.closed[1] && !placed(plus)) out.prop({
            type: 'garden-fence',
            variant: 'picket',
            at: {
                cell,
                pos: edgePos(plus),
                face: opposite(plus)
            },
            params: {
                from: 0,
                to: 2,
                look: look + 1
            }
        });
        if (g.closed[0] && !placed(minus)) out.prop({
            type: 'garden-fence',
            variant: 'picket',
            at: {
                cell,
                pos: edgePos(minus),
                face: opposite(minus)
            },
            params: {
                from: 2,
                to: 0,
                look: look + 2
            }
        });
        const house = ctx.plan.structures.get(g.house);
        const flowers = hash(house?.seed ?? 1, 'flowers') % 5;
        const along = g.dir === 1 || g.dir === 3 ? 0 : 1;
        for (const [i, side] of [
            minus,
            plus
        ].entries()){
            out.prop({
                type: 'flower-bed',
                variant: 'border',
                at: {
                    cell,
                    pos: edgePos(side),
                    face: 2
                },
                params: {
                    flowers,
                    along,
                    look: look + 3 + i
                }
            });
        }
    }
});
