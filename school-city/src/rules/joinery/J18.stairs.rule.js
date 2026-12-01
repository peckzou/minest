import { below, keyX, keyY, keyZ, neighbor, NO_CELL, turn } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { FENCE } from '../../style/edges.js';
import { flightSteps, isLanding, railVariantAt, surfaceBelow } from './edges-lib.js';
export function stairRailSides(t, cell) {
    const rot = t.world.blocks.get(cell)?.rot ?? 0;
    const y = keyY(cell);
    const out = [];
    for (const d of [
        turn(rot, 1),
        turn(rot, 3)
    ]){
        const n = neighbor(cell, d);
        if (n === NO_CELL || t.kinds.get(n) === 'stairs') continue;
        const surface = surfaceBelow(t, keyX(n), keyZ(n), y);
        if (surface === 'wall') continue;
        const under = below(n);
        if (under !== NO_CELL && t.kinds.get(under) === 'stairs') continue;
        if (y + 1 - surface >= FENCE.drop) out.push(d);
    }
    return out.sort((a, b)=>a - b);
}
export default defineRule({
    id: 'J18.stairs',
    part: 'joinery',
    tier: 1,
    priority: 820,
    about: 'Reads: stairs structures, each cell’s rot and side columns. Emits: stair-landing every third cell of a flight; railing on open sides with a drop of 2 or more.',
    find ({ facts }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'stairs') continue;
            const steps = flightSteps(facts, s.cells);
            for (const cell of s.cells){
                const landing = isLanding(steps.get(cell) ?? 0);
                const sides = stairRailSides(facts, cell);
                if (!landing && sides.length === 0) continue;
                const base = railVariantAt(facts, cell);
                const variant = base === 'picket' ? 'iron' : base;
                out.push({
                    anchor: cell,
                    structure: s.id,
                    data: {
                        structure: s.id,
                        landing,
                        rails: sides.map((dir)=>({
                                dir,
                                variant
                            }))
                    }
                });
            }
        }
        return out;
    },
    apply (c, out) {
        const { structure, landing, rails } = c.data;
        if (landing) out.feature({
            type: 'stair-landing',
            structure,
            cell: c.anchor
        });
        for (const r of rails)out.feature({
            type: 'railing',
            structure,
            cell: c.anchor,
            dir: r.dir,
            variant: r.variant
        });
    }
});
