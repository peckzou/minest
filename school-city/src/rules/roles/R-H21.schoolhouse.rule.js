import { columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
const DIRS = [
    0,
    1,
    2,
    3
];
export const SCHOOL_TOWN = 10;
export function schoolYard(f, s) {
    const mine = new Set(s.cells);
    const yard = new Set();
    for (const c of s.cells){
        if (keyY(c) !== f.terrain.height[columnIndex(keyX(c), keyZ(c))]) continue;
        for(let dx = -1; dx <= 1; dx++){
            for(let dz = -1; dz <= 1; dz++){
                const x = keyX(c) + dx, z = keyZ(c) + dz;
                if (!inColumnBounds(x, z)) continue;
                const n = key(x, f.terrain.height[columnIndex(x, z)], z);
                if (mine.has(n) || f.kinds.has(n) || keyY(n) !== keyY(c)) continue;
                const floor = f.world.floors.get(n);
                if (floor !== undefined && floor !== 'garden') continue;
                yard.add(n);
            }
        }
    }
    if (yard.size < 4) return [];
    const fenced = [
        ...yard
    ].some((c)=>DIRS.some((d)=>{
            const e = edgeOf(c, d);
            if (e !== NO_CELL && f.world.edges.has(e)) return true;
            const k = f.kinds.get(neighbor(c, d));
            return k === 'fence' || k === 'wall';
        }));
    const onStreet = [
        ...yard
    ].some((c)=>DIRS.some((d)=>f.world.floors.get(neighbor(c, d)) === 'path'));
    return fenced && onStreet ? [
        ...yard
    ].sort((a, b)=>a - b) : [];
}
export default defineRule({
    id: 'R-H21.schoolhouse',
    part: 'roles',
    tier: 3,
    priority: 9855,
    townWide: true,
    about: 'Reads: every house (count, roles), structureInfo (storeys, footprint), facades (a street right outside), the free ground beside each and the fences round it. Claims: the role of one house, the best yard in a town of 10+ houses.',
    find (ctx) {
        const houses = houseStructures(ctx);
        if (houses.length < SCHOOL_TOWN) return [];
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        let best = null;
        for (const s of houses){
            const i = info.get(s.id);
            if (!i || ctx.plan.roles.has(s.id) || i.storeys !== 1 || i.footprint > 4) continue;
            if (!(all.byStructure.get(s.id) ?? []).some((fc)=>fc.storey === 1 && fc.street !== undefined && fc.street <= 2)) continue;
            const size = schoolYard(ctx.facts, s).length;
            if (size >= 4 && (!best || size > best.size)) best = {
                s,
                size
            };
        }
        return best ? [
            {
                anchor: best.s.cells[0],
                structure: best.s.id
            }
        ] : [];
    },
    apply (c, out) {
        out.role(c.structure, 'schoolhouse');
    }
});
