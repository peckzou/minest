import '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
export default defineRule({
    id: 'R-H13.greenhouse',
    part: 'roles',
    tier: 2,
    priority: 9870,
    about: 'Reads: structureInfo (storeys, footprint), facades (garden right outside). Claims: the role. Tags glass-walls.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        return houseStructures(ctx).filter((s)=>{
            const i = info.get(s.id);
            if (!i || i.storeys !== 1 || i.footprint > 2) return false;
            const sides = new Set();
            for (const f of all.byStructure.get(s.id) ?? [])if (f.garden === 1) sides.add(f.dir);
            return sides.size >= 3;
        }).map((s)=>({
                anchor: s.cells[0],
                structure: s.id
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'greenhouse');
        out.tag(c.structure, 'glass-walls');
    }
});
