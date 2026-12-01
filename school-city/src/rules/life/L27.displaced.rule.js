import { above, columnIndex, keyX, keyZ } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { MAT } from '../../core/world.js';
import { defineRule } from '../../resolve/engine/api.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { waterfront } from '../../resolve/facts/waterfront.fact.js';
import { frontDoor, homes, navOf, steps } from './people.lib.js';
export function landings(ctx, nav) {
    const out = [];
    for (const cell of waterfront(ctx.facts).cells){
        const n = nav.nodeAt.get(cell);
        if (n === undefined) continue;
        const surface = nav.nodes[n].surface;
        const sand = ctx.facts.terrain.material[columnIndex(keyX(cell), keyZ(cell))] === MAT.sand;
        if (surface === 'deck' || sand || surface === 'sand') out.push({
            cell,
            dock: surface === 'deck'
        });
    }
    return out;
}
export default defineRule({
    id: 'L27.displaced',
    part: 'life',
    tier: 1,
    priority: 730,
    about: 'Reads: the walking graph, the waterfront, street dead ends, front doors. Emits: an arrival socket per home that the water can reach; way-out sockets.',
    find (ctx) {
        const nav = navOf(ctx);
        if (!nav) return [];
        const out = [];
        const shore = landings(ctx, nav);
        for (const s of homes(ctx)){
            const door = frontDoor(nav, s.id);
            if (!door) continue;
            const from = nav.nodes[door.node].cell;
            let best = null;
            let bestScore = Infinity;
            for (const l of shore){
                if (nav.part[nav.nodeAt.get(l.cell)] !== nav.part[door.node]) continue;
                const score = steps(from, l.cell) + (l.dock ? 0 : 6);
                if (score < bestScore || score === bestScore && best !== null && l.cell < best) {
                    bestScore = score;
                    best = l.cell;
                }
            }
            if (best !== null) out.push({
                anchor: best,
                key: `home${s.id}`,
                structure: s.id,
                data: {
                    type: 'arrival',
                    home: s.id
                }
            });
        }
        const outs = new Set();
        for (const l of shore)if (l.dock || hash(ctx.seed, 'way-out', l.cell) % 5 === 0) outs.add(l.cell);
        for (const street of streets(ctx.facts).list){
            for (const c of street.deadEnds){
                if (nav.nodeAt.has(c)) outs.add(c);
                else if (nav.nodeAt.has(above(c))) outs.add(above(c));
            }
        }
        for (const cell of [
            ...outs
        ].sort((a, b)=>a - b))out.push({
            anchor: cell,
            key: 'out',
            data: {
                type: 'way-out'
            }
        });
        return out;
    },
    apply (c, out) {
        if (c.data.type === 'arrival') out.socket({
            type: 'arrival',
            cell: c.anchor,
            structure: c.data.home
        });
        else out.socket({
            type: 'way-out',
            cell: c.anchor
        });
    }
});
