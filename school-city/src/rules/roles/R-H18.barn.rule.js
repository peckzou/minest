import { keyX, keyZ } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { gardens } from '../../resolve/facts/gardens.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
const FIELD_REACH = 4;
const SQUARE_REACH = 6;
export default defineRule({
    id: 'R-H18.barn',
    part: 'roles',
    tier: 2,
    priority: 9915,
    about: 'Reads: structureInfo (storeys, footprint, box), facades (street or plaza right outside), gardens (6+ cells within 4), plazas (squares within 6), houses within 4. Claims: the role; tags barn and farmstead.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        const fields = gardens(ctx.facts).list.filter((g)=>g.cells.length >= 6);
        const squares = plazas(ctx.facts).list.filter((p)=>p.square);
        if (fields.length === 0) return [];
        const near = (cells, others, r)=>cells.some((c)=>others.some((o)=>Math.max(Math.abs(keyX(c) - keyX(o)), Math.abs(keyZ(c) - keyZ(o))) <= r));
        const houses = houseStructures(ctx);
        const out = [];
        for (const s of houses){
            const i = info.get(s.id);
            if (!i || i.storeys !== 1 || i.footprint < 6 || ctx.plan.roles.has(s.id)) continue;
            if (Math.max(i.box.x1 - i.box.x0, i.box.z1 - i.box.z0) + 1 < 3) continue;
            if ((all.byStructure.get(s.id) ?? []).some((f)=>f.storey === 1 && (f.street === 1 || f.plaza === 1))) continue;
            if (!fields.some((g)=>near(s.cells, g.cells, FIELD_REACH))) continue;
            if (squares.some((p)=>near(s.cells, p.cells, SQUARE_REACH))) continue;
            const farm = houses.some((o)=>o.id !== s.id && (info.get(o.id)?.footprint ?? 0) < 6 && near(s.cells, o.cells, FIELD_REACH));
            out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    farm
                }
            });
        }
        return out;
    },
    apply (c, out) {
        out.role(c.structure, 'barn');
        out.tag(c.structure, 'barn');
        if (c.data.farm) out.tag(c.structure, 'farmstead');
    }
});
