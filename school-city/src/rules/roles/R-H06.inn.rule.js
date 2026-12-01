import { columnIndex, inColumnBounds, keyX, keyZ } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { houseStructures } from '../joinery/houses.lib.js';
import { ARRIVAL_REACH, arrivals } from './trade.fact.js';
export default defineRule({
    id: 'R-H06.inn',
    part: 'roles',
    tier: 2,
    priority: 9940,
    about: 'Reads: structureInfo (cells, storeys), facades (street or plaza right outside), plazas (squares), arrivals (squares, bridge ends, gates). Claims: the role; one inn per place, the largest house there.',
    find (ctx) {
        const info = structureInfo(ctx.facts);
        const all = facades(ctx.facts);
        const squares = plazas(ctx.facts);
        const places = arrivals(ctx.facts);
        if (places.length === 0) return [];
        const nearPlace = new Map();
        const mark = (x0, z0, r, k)=>{
            for(let dx = -r; dx <= r; dx++){
                for(let dz = -r; dz <= r; dz++){
                    const x = x0 + dx, z = z0 + dz;
                    if (!inColumnBounds(x, z)) continue;
                    const col = columnIndex(x, z);
                    let set = nearPlace.get(col);
                    if (!set) nearPlace.set(col, set = new Set());
                    set.add(k);
                }
            }
        };
        for (const place of places){
            if (place.kind === 'square') for (const c of squares.byId.get(place.plaza)?.cells ?? [])mark(keyX(c), keyZ(c), 2, place.key);
            else mark(place.x, place.z, ARRIVAL_REACH, place.key);
        }
        const at = new Map();
        const size = new Map();
        const anchor = new Map();
        for (const s of houseStructures(ctx)){
            const i = info.get(s.id);
            if (!i || s.cells.length < 6 || i.storeys < 2 || ctx.plan.roles.has(s.id)) continue;
            const here = new Set();
            for (const c of s.cells)for (const k of nearPlace.get(columnIndex(keyX(c), keyZ(c))) ?? [])here.add(k);
            if (here.size === 0) continue;
            if (!(all.byStructure.get(s.id) ?? []).some((f)=>f.storey === 1 && f.drop === 0 && !f.touching && (f.street === 1 || f.plaza === 1))) continue;
            for (const k of here){
                const list = at.get(k) ?? [];
                list.push(s.id);
                at.set(k, list);
            }
            size.set(s.id, s.cells.length);
            anchor.set(s.id, s.cells[0]);
        }
        const taken = new Set();
        const out = [];
        for (const place of places){
            const best = (at.get(place.key) ?? []).filter((id)=>!taken.has(id)).sort((a, b)=>size.get(b) - size.get(a) || a - b)[0];
            if (best === undefined) continue;
            taken.add(best);
            out.push({
                anchor: anchor.get(best),
                structure: best
            });
        }
        return out.sort((a, b)=>a.anchor - b.anchor);
    },
    apply (c, out) {
        out.role(c.structure, 'inn');
    }
});
