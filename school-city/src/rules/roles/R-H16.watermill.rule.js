import { keyX, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
import { riverAt } from './river.lib.js';
const MILL_SPACING = 8;
export function millSide(s, ctx) {
    const sides = (facades(ctx).byStructure.get(s.id) ?? []).filter((f)=>{
        if (f.storey !== 1 || f.water !== 1 || f.touching) return false;
        const n = neighbor(f.cell, f.dir);
        return n !== NO_CELL && riverAt(ctx.terrain, keyX(n), keyZ(n));
    });
    if (sides.length === 0) return null;
    const f = sides[Math.floor((sides.length - 1) / 2)];
    return {
        cell: f.cell,
        dir: f.dir
    };
}
export default defineRule({
    id: 'R-H16.watermill',
    part: 'roles',
    tier: 2,
    priority: 9955,
    about: 'Reads: structureInfo (cells, level), facades (river water right outside the ground storey), the terrain (river or channel). Claims: the role; one mill to 8 columns.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const cands = [];
        for (const s of houseStructures(ctx)){
            const i = info.get(s.id);
            if (!i || s.cells.length < 2 || i.minY !== 1 || ctx.plan.roles.has(s.id)) continue;
            const side = millSide(s, ctx.facts);
            if (!side) continue;
            cands.push({
                anchor: s.cells[0],
                structure: s.id,
                data: side,
                x: keyX(side.cell),
                z: keyZ(side.cell)
            });
        }
        return cands.filter((c)=>!cands.some((o)=>o.structure < c.structure && Math.max(Math.abs(o.x - c.x), Math.abs(o.z - c.z)) <= MILL_SPACING)).map(({ anchor, structure, data })=>({
                anchor,
                structure,
                data
            }));
    },
    apply (c, out) {
        out.role(c.structure, 'watermill');
    }
});
