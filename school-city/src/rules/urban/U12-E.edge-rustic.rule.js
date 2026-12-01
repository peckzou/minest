import { keyX, keyZ } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { distToFloor, NONE } from '../../resolve/facts/distance.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DEPTH } from '../../style/depth.js';
import { houseStructures } from '../joinery/houses.lib.js';
const PLAIN = new Set([
    undefined,
    'cottage',
    'row-house',
    'mill-house',
    'lookout-cottage'
]);
export default defineRule({
    id: 'U12-E.edge-rustic',
    part: 'joinery',
    tier: 2,
    priority: 879,
    townWide: true,
    about: 'Town-wide. Reads: distToFloor, structureInfo (storeys), roles. Claims: nothing. Tags plain houses of 1–2 storeys far from every floor rustic.',
    find (ctx) {
        const dist = distToFloor(ctx.facts);
        const info = structureInfo(ctx.facts);
        const reach = Math.max(1, Math.round(DEPTH.edgeReach));
        const out = [];
        for (const s of houseStructures(ctx)){
            if ((info.get(s.id)?.storeys ?? 9) > 2 || !PLAIN.has(ctx.plan.roles.get(s.id)?.role)) continue;
            const far = s.cells.every((c)=>{
                const d = dist.at(keyX(c), keyZ(c));
                return d !== NONE && d > reach;
            });
            if (far) out.push({
                anchor: s.cells[0],
                structure: s.id
            });
        }
        return out;
    },
    apply (c, out) {
        out.tag(c.structure, 'rustic');
    }
});
