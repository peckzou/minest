import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { houseStructures, roleOf } from './houses.lib.js';
export default defineRule({
    id: 'J05.roof-terrace',
    part: 'joinery',
    tier: 2,
    priority: 965,
    chance: 0.35,
    about: 'Reads: roofRegions (cells, againstTaller), roles. Emits: a flat roof feature for the region.',
    find (ctx) {
        const regions = roofRegions(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            const role = roleOf(ctx.plan, s.id);
            if (role === 'chapel' || role === 'greenhouse' || role === 'manor') continue;
            for (const region of regions.byStructure.get(s.id) ?? []){
                if (region.againstTaller.length === 0 || region.cells.length - region.pierced.length < 2) continue;
                out.push({
                    anchor: region.cells[0],
                    structure: s.id,
                    key: region.index,
                    data: {
                        region
                    }
                });
            }
        }
        return out;
    },
    apply (c, out) {
        out.feature({
            type: 'roof',
            structure: c.structure,
            region: c.data.region.index,
            variant: 'flat'
        });
    }
});
