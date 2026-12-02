import { above, edgeOf, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { houseStructures, roofOf } from './houses.lib.js';
export default defineRule({
    id: 'J05.terrace-edges',
    part: 'joinery',
    tier: 1,
    priority: 805,
    about: 'Reads: flat roof regions, edge pieces and railing features on their sides. Emits: a coping feature per terrace side that carries one.',
    find (ctx) {
        const railed = new Set();
        for (const f of ctx.plan.features)if (f.type === 'railing' && f.cell !== undefined && f.dir !== undefined) railed.add(f.cell * 4 + f.dir);
        const out = [];
        for (const s of houseStructures(ctx)){
            for (const region of roofRegions(ctx.facts).byStructure.get(s.id) ?? []){
                if (roofOf(ctx.plan, region)?.variant !== 'flat') continue;
                const inRegion = new Set(region.cells);
                for (const cell of region.cells){
                    const up = above(cell);
                    if (up === NO_CELL) continue;
                    for(let dir = 0; dir < 4; dir = dir + 1){
                        const n = neighbor(cell, dir);
                        if (n !== NO_CELL && inRegion.has(n)) continue;
                        const e = edgeOf(up, dir);
                        if (e !== NO_CELL && ctx.facts.world.edges.has(e) || railed.has(up * 4 + dir)) out.push({
                            anchor: cell,
                            structure: s.id,
                            key: dir,
                            data: {
                                dir
                            }
                        });
                    }
                }
            }
        }
        return out;
    },
    apply (c, out) {
        out.feature({
            type: 'coping',
            structure: c.structure,
            cell: c.anchor,
            dir: c.data.dir
        });
    }
});
