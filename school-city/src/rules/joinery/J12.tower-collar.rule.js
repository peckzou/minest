import { above, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { houseStructures } from './houses.lib.js';
const SLENDER = new Set([
    'tower',
    'lighthouse',
    'pillar'
]);
export default defineRule({
    id: 'J12.tower-collar',
    part: 'joinery',
    tier: 1,
    priority: 880,
    about: 'Reads: roofRegions (pierced cells), kinds above them. Emits: a collar feature on the house per tower rising through its roof.',
    find (ctx) {
        const regions = roofRegions(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            for (const region of regions.byStructure.get(s.id) ?? []){
                for (const cell of region.pierced){
                    const up = above(cell);
                    if (up === NO_CELL || !SLENDER.has(ctx.facts.kinds.get(up) ?? '')) continue;
                    if (region.cells.length === region.pierced.length) continue;
                    out.push({
                        anchor: up,
                        structure: s.id
                    });
                }
            }
        }
        return out;
    },
    apply (c, out) {
        out.feature({
            type: 'collar',
            structure: c.structure,
            cell: c.anchor
        });
    }
});
