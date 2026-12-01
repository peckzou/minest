import { below, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule, findEach } from '../../resolve/engine/api.js';
import { inTerrain, solid } from '../../resolve/facts/lib.js';
import { houseFacts } from './houses.fact.js';
import { houseStructures } from './houses.lib.js';
export default defineRule({
    id: 'J24.foundation',
    part: 'joinery',
    tier: 1,
    priority: 760,
    about: 'Reads: terrain under and beside each ground cell of a house. Emits: foundation/plinth (with depth) and foundation/cliff features per cell side.',
    local: 1,
    localReplay: false,
    ...findEach(houseStructures, (ctx, s)=>{
        const hf = houseFacts(ctx.facts);
        const out = [];
        for (const cell of s.cells){
            if (!inTerrain(ctx.facts, below(cell))) continue;
            for(let dir = 0; dir < 4; dir = dir + 1){
                const n = neighbor(cell, dir);
                if (n === NO_CELL || ctx.facts.structureAt.get(n) === s.id) continue;
                if (inTerrain(ctx.facts, n)) out.push({
                    anchor: cell,
                    structure: s.id,
                    key: dir,
                    data: {
                        dir,
                        depth: 0
                    }
                });
                else if (!solid(ctx.facts, n)) {
                    const depth = hf.dropOutside(cell, dir);
                    if (depth >= 1) out.push({
                        anchor: cell,
                        structure: s.id,
                        key: dir,
                        data: {
                            dir,
                            depth
                        }
                    });
                }
            }
        }
        return out;
    }),
    apply (c, out) {
        const { dir, depth } = c.data;
        if (depth === 0) out.feature({
            type: 'foundation',
            structure: c.structure,
            cell: c.anchor,
            dir,
            variant: 'cliff'
        });
        else out.feature({
            type: 'foundation',
            structure: c.structure,
            cell: c.anchor,
            dir,
            variant: 'plinth',
            params: {
                depth
            }
        });
    }
});
