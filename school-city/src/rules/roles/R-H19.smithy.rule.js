import { columnIndex, keyX, keyY, keyZ } from '../../core/grid.js';
import { defineRule, slot } from '../../resolve/engine/api.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H19.smithy',
    part: 'roles',
    tier: 2,
    priority: 9925,
    about: 'Reads: structureInfo (storeys, footprint, touches). Claims: the roles of the house and of the short tower beside it.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const out = [];
        for (const s of houseStructures(ctx)){
            const i = info.get(s.id);
            if (!i || i.storeys !== 1 || i.footprint > 3 || ctx.plan.roles.has(s.id)) continue;
            if (!s.cells.every((c)=>keyY(c) === ctx.facts.terrain.height[columnIndex(keyX(c), keyZ(c))])) continue;
            const tower = i.touches.find((t)=>t.kind === 'tower' && t.sides.length > 0 && !ctx.plan.roles.has(t.id) && (info.get(t.id)?.storeys ?? 9) <= 2);
            if (tower) out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    tower: tower.id
                }
            });
        }
        return out;
    },
    claims: (c)=>[
            slot.role(c.data.tower)
        ],
    apply (c, out) {
        out.role(c.structure, 'smithy');
        out.role(c.data.tower, 'forge-chimney');
    }
});
