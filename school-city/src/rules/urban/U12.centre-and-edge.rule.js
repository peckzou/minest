import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { DRESSING } from '../../style/dressing.js';
const KEEP = new Set([
    'chapel',
    'greenhouse',
    'stilt-house',
    'boathouse',
    'keepers-cottage',
    'mill-house',
    'cliff-house'
]);
export default defineRule({
    id: 'U12.centre-and-edge',
    part: 'joinery',
    tier: 2,
    priority: 880,
    about: 'Reads: plazas (squares), structureInfo (storeys, ground footprint), roles. Claims: nothing. Tags houses of 2+ storeys near a square stone-ground.',
    find ({ facts, plan }) {
        const squares = plazas(facts).list.filter((p)=>p.square);
        if (!squares.length) return [];
        const reach = Math.max(0, Math.round(DRESSING.centreReach));
        const near = new Uint8Array(SIZE_X * SIZE_Z);
        for (const p of squares){
            for (const c of p.cells){
                const x = keyX(c), z = keyZ(c);
                for(let dz = -reach; dz <= reach; dz++){
                    for(let dx = -(reach - Math.abs(dz)); dx <= reach - Math.abs(dz); dx++){
                        const nx = x + dx, nz = z + dz;
                        if (nx >= 0 && nz >= 0 && nx < SIZE_X && nz < SIZE_Z) near[columnIndex(nx, nz)] = 1;
                    }
                }
            }
        }
        const out = [];
        for (const [id, info] of structureInfo(facts)){
            const s = facts.structures.get(id);
            if (!s || s.kind !== 'house' || info.storeys < 2) continue;
            const role = plan.roles.get(id)?.role;
            if (role && KEEP.has(role)) continue;
            if (s.cells.some((c)=>near[columnIndex(keyX(c), keyZ(c))])) out.push({
                anchor: s.cells[0],
                structure: id
            });
        }
        return out;
    },
    apply (c, out) {
        out.tag(c.structure, 'stone-ground');
    }
});
