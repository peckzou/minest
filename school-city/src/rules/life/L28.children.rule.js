import { hash } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { viewpoints } from './L22.day-plans.rule.js';
import { navOf } from './people.lib.js';
export default defineRule({
    id: 'L28.children',
    part: 'life',
    tier: 3,
    priority: 720,
    about: 'Reads: plazas with a 3 × 3 square, viewpoints, pigeon actors, the walking graph. Emits: haunt-play sockets for kites and for chasing pigeons.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const out = [];
        const taken = new Set();
        const add = (cell, name)=>{
            if (!nav.nodeAt.has(cell) || taken.has(cell)) return;
            taken.add(cell);
            out.push({
                anchor: cell,
                key: name,
                data: {
                    name
                }
            });
        };
        for (const p of plazas(ctx.facts).list){
            if (!p.square) continue;
            const rim = new Set(p.edgeCells);
            const clear = (c)=>nav.nodeAt.has(c) && !ctx.facts.kinds.has(c) && !nav.nodes[nav.nodeAt.get(c)].clutter;
            const inner = p.cells.filter((c)=>!rim.has(c) && clear(c));
            const cells = (inner.length > 0 ? inner : p.cells.filter(clear)).sort((a, b)=>hash(ctx.seed, 'kite', a) - hash(ctx.seed, 'kite', b) || a - b);
            if (cells[0] !== undefined) add(cells[0], 'kite');
        }
        for (const v of viewpoints(ctx, nav))add(v.cell, 'kite');
        for (const a of ctx.dressing?.actors ?? []){
            if (a.type === 'pigeon' && a.at && 'cell' in a.at) add(a.at.cell, 'pigeons');
        }
        return out;
    },
    apply (c, out) {
        out.socket({
            type: 'haunt-play',
            cell: c.anchor,
            name: c.data.name
        });
    }
});
