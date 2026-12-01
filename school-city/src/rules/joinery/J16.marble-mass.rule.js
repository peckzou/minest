import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
export default defineRule({
    id: 'J16.marble-mass',
    part: 'joinery',
    tier: 1,
    priority: 840,
    about: 'Reads: marble structures, what stands on them, the terrain beside them. Emits: tags top:paved and top:flush.',
    find ({ plan }) {
        const out = [];
        for (const s of plan.structures.values())if (s.kind === 'marble') out.push({
            anchor: s.cells[0],
            structure: s.id
        });
        return out;
    },
    apply (c, out, { plan }) {
        const s = plan.structures.get(c.structure);
        const mine = new Set(s.cells);
        const role = plan.roles.get(s.id)?.role;
        const roofed = role === 'bandstand' || role === 'stoa' || (plan.featuresByStructure.get(s.id) ?? []).some((f)=>f.type === 'pediment');
        if (!roofed && s.cells.some((cell)=>!plan.kinds.has(above(cell)))) out.tag(s.id, 'top:paved');
        const flush = s.cells.some((cell)=>{
            if (mine.has(above(cell))) return false;
            for(let d = 0; d < 4; d = d + 1){
                const n = neighbor(cell, d);
                if (n === NO_CELL || mine.has(n)) continue;
                if (plan.terrain.height[columnIndex(keyX(n), keyZ(n))] === keyY(cell) + 1) return true;
            }
            return false;
        });
        if (flush) out.tag(s.id, 'top:flush');
    }
});
