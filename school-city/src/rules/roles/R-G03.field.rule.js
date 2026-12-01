import { DIR4, key, keyY, keyX, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { readField } from './field.lib.js';
function besideGarden(f, cells) {
    return cells.some((c)=>DIR4.some(([dx, dz])=>f.world.floors.get(key(keyX(c) + dx, keyY(c), keyZ(c) + dz)) === 'garden'));
}
function besideSchool(f, plan, cells) {
    const own = new Set(cells);
    for (const c of cells){
        for(let dz = -1; dz <= 1; dz++){
            for(let dx = -1; dx <= 1; dx++){
                const n = key(keyX(c) + dx, keyY(c), keyZ(c) + dz);
                if (own.has(n)) continue;
                const s = f.structureAt.get(n);
                if (s !== undefined && plan.roles.get(s)?.role === 'schoolhouse') return true;
            }
        }
    }
    return false;
}
export function surfaceOf(f, s, role) {
    if (role === 'basketball-court' || role === 'boules-court' || role === 'running-track') return role === 'basketball-court' ? 'hard' : 'clay';
    if (role !== 'tennis-court') return 'grass';
    if (besideGarden(f, s.cells)) return 'grass';
    return rand(f.seed, 'R-G03', s.id, 'surface') < 1 / 3 ? 'grass' : 'clay';
}
export default defineRule({
    id: 'R-G03.field',
    part: 'roles',
    tier: 2,
    priority: 3985,
    about: 'Reads: field regions (their cells and what stands in them), gardens beside, schoolhouses beside. Claims: the field region’s role. Emits: a field-court feature; tags school-playground.',
    find ({ facts, plan }) {
        const out = [];
        for (const s of facts.structures.values()){
            if (s.kind !== 'field') continue;
            const reading = readField(s.cells, (c)=>!facts.kinds.has(c));
            out.push({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    ...reading,
                    surface: surfaceOf(facts, s, reading.role),
                    school: besideSchool(facts, plan, s.cells)
                }
            });
        }
        return out;
    },
    apply (c, out) {
        const s = c.structure;
        out.role(s, c.data.role);
        if (c.data.school) out.tag(s, 'school-playground');
        const r = c.data.rect;
        if (!r) return;
        out.feature({
            type: 'field-court',
            structure: s,
            cell: key(r.x0, keyY(c.anchor), r.z0),
            variant: c.data.surface,
            params: {
                x0: r.x0,
                z0: r.z0,
                w: r.w,
                d: r.d,
                along: c.data.along
            }
        });
    }
});
