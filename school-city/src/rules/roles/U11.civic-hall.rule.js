import { neighbor } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'U11.civic-hall',
    part: 'roles',
    tier: 2,
    priority: 9945,
    about: 'Reads: structureInfo (footprint), facades (plaza right outside the ground storey), plazas (squares). Claims: the role; one hall per square.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        const squares = plazas(ctx.facts);
        const min = Math.max(1, Math.round(DEPTH.hallFootprint));
        const best = new Map();
        for (const s of houseStructures(ctx)){
            const size = info.get(s.id)?.footprint ?? 0;
            if (size < min) continue;
            for (const f of all.byStructure.get(s.id) ?? []){
                if (f.storey !== 1 || f.plaza !== 1 || f.drop !== 0 || f.touching) continue;
                const p = squares.byCell.get(neighbor(f.cell, f.dir));
                if (!p?.square) continue;
                const now = best.get(p.id);
                if (!now || size > now.size || size === now.size && s.id < now.id) best.set(p.id, {
                    id: s.id,
                    anchor: s.cells[0],
                    size
                });
            }
        }
        const out = [];
        const seen = new Set();
        for (const b of best.values()){
            if (seen.has(b.id)) continue;
            seen.add(b.id);
            out.push({
                anchor: b.anchor,
                structure: b.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'town-hall');
    }
});
