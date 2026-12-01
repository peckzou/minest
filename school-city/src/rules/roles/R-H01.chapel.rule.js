import { defineRule, slot } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H01.chapel',
    part: 'roles',
    tier: 1,
    priority: 9990,
    about: 'Reads: structureInfo (touches). Claims: the roles of the house and of the tower it pairs with.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            if (s.cells.length < 2) continue;
            const mine = info.get(s.id);
            if (!mine) continue;
            let best = null;
            for (const t of mine.touches){
                if (t.kind !== 'tower' || !(t.sides.length > 0 || t.above)) continue;
                const storeys = info.get(t.id)?.storeys ?? 0;
                if (storeys >= 3 && (!best || storeys > best.storeys)) best = {
                    id: t.id,
                    storeys
                };
            }
            if (best) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    tower: best.id
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.role(c.data.tower)
        ],
    apply (c, out) {
        out.role(c.structure, 'chapel');
        out.role(c.data.tower, 'steeple');
        out.tag(c.structure, 'has-steeple');
    }
});
