import { above, below, keyY, neighbor, NO_CELL } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
import { structureStyle } from '../../resolve/structures.js';
import { HOUSE, personalityOf } from '../../style/houses.js';
import { houseFacts } from './houses.fact.js';
import { cliffSide, farGableEnd, houseStructures, isTerraceTop, roleOf, roofOf } from './houses.lib.js';
export default defineRule({
    id: 'J09.windows',
    part: 'joinery',
    tier: 1,
    priority: 910,
    local: 3,
    localAlso: (ctx, s)=>facades(ctx.facts).alleyDigest(s),
    about: 'Reads: facades, alleys (through facades), door and roof features, roles. Emits: window features with window sockets; balconies on townhouses.',
    find: (ctx)=>houseStructures(ctx).map((s)=>({
                anchor: s.cells[0],
                structure: s.id,
                data: {
                    s
                }
            })),
    apply (c, out, ctx) {
        const { s } = c.data;
        const role = roleOf(ctx.plan, s.id);
        if (role === 'greenhouse' || role === 'skyscraper') return;
        const persona = personalityOf(s.seed, s.color, role, s.cells.length, false, structureStyle(ctx.plan.world, s));
        const cliff = role === 'cliff-house' ? cliffSide(ctx, s) : null;
        let cliffBalcony = false;
        const hf = houseFacts(ctx.facts);
        const info = structureInfo(ctx.facts).get(s.id);
        const mainDoor = (ctx.plan.featuresByStructure.get(s.id) ?? []).find((f)=>f.type === 'door' && f.params?.main === 1);
        const window = (cell, dir, variant)=>{
            const id = out.feature({
                type: 'window',
                structure: s.id,
                cell,
                dir,
                variant
            });
            const extra = variant === 'shopfront' ? [
                'awning-mount'
            ] : [];
            out.socket({
                type: 'window',
                owner: id,
                structure: s.id,
                cell,
                dir
            });
            for (const type of extra)out.socket({
                type,
                owner: id,
                structure: s.id,
                cell,
                dir
            });
        };
        const all = facades(ctx.facts);
        const doors = new Set();
        for (const f of ctx.plan.featuresByStructure.get(s.id) ?? [])if (f.type === 'door' && f.cell !== undefined && f.dir !== undefined) doors.add(f.cell * 4 + f.dir);
        const taken = new Set();
        const balconies = new Set();
        for (const f of ctx.plan.featuresByStructure.get(s.id) ?? []){
            if (f.cell === undefined || f.dir === undefined) continue;
            if (f.type === 'vista' && f.variant !== 'doorway' || f.type === 'mill-race' || f.type === 'forge-front') taken.add(f.cell * 4 + f.dir);
            if (f.type === 'loading-doors') for(let k = 0, c = f.cell; k < (f.params?.storeys ?? 2); k++, c = above(c))taken.add(c * 4 + f.dir);
            if (f.type === 'balcony') balconies.add(f.cell * 4 + f.dir);
        }
        const alleySides = new Set();
        for (const f of all.byStructure.get(s.id) ?? [])if (f.alley) alleySides.add((f.cell & 16383) * 4 + f.dir);
        for (const f of all.byStructure.get(s.id) ?? []){
            if (doors.has(f.cell * 4 + f.dir) || taken.has(f.cell * 4 + f.dir)) continue;
            if (f.touching || f.faces === 'structure' && f.dist === 1) continue;
            const what = hf.outside(f.cell, f.dir);
            if (what === 'bridge') continue;
            if (what === 'roof' && !isTerraceTop(ctx, below(neighbor(f.cell, f.dir)))) continue;
            const alley = f.alley || alleySides.has((f.cell & 16383) * 4 + f.dir);
            if (alley && ctx.rand('alley', f.cell, f.dir) >= 0.5) continue;
            if (role === 'barn' && ctx.rand('barn', f.cell, f.dir) >= 0.34) continue;
            let variant = persona.family;
            const top = info ? keyY(f.cell) === info.maxY : false;
            if (role === 'chapel') variant = 'pointed';
            else if (role === 'barn') variant = 'shuttered';
            else if (role === 'schoolhouse') variant = 'tall';
            else if (role === 'shop' || role === 'bridge-shop') {
                if (f.storey === 1 && (f.street === 1 || f.plaza === 1) && f.drop === 0) variant = 'shopfront';
                else if (f.storey >= 2 && (f.street !== undefined || f.plaza !== undefined) && ctx.rand('bay', f.cell, f.dir) < 0.2) variant = 'bay';
            } else if (role === 'townhouse' && mainDoor && f.dir === mainDoor.dir && f.storey >= 2 && !top && ctx.rand('balcony', f.cell) < 0.5) {
                variant = 'tall';
                const balcony = out.feature({
                    type: 'balcony',
                    structure: s.id,
                    cell: f.cell,
                    dir: f.dir,
                    variant: 'iron'
                });
                out.socket({
                    type: 'perch',
                    owner: balcony,
                    structure: s.id,
                    cell: f.cell,
                    dir: f.dir
                });
            }
            if (cliff !== null && !cliffBalcony && top && f.storey >= 2 && f.dir === (cliff + 2 & 3)) {
                cliffBalcony = true;
                variant = 'tall';
                const balcony = out.feature({
                    type: 'balcony',
                    structure: s.id,
                    cell: f.cell,
                    dir: f.dir,
                    variant: 'timber'
                });
                out.socket({
                    type: 'perch',
                    owner: balcony,
                    structure: s.id,
                    cell: f.cell,
                    dir: f.dir
                });
            }
            if (balconies.has(f.cell * 4 + f.dir)) variant = 'tall';
            window(f.cell, f.dir, variant);
        }
        for (const region of roofRegions(ctx.facts).byStructure.get(s.id) ?? []){
            const roof = roofOf(ctx.plan, region);
            if (!roof || roof.variant !== 'gable' && roof.variant !== 'stepped-gable') continue;
            const ridge = roof.params?.ridge ?? (region.width >= region.depth ? 'x' : 'z');
            const span = ridge === 'x' ? region.depth : region.width;
            if (span > 2 || !region.rectangular || region.pierced.length > 0) {
                if (role !== 'chapel') continue;
            }
            if (role === 'chapel') {
                const end = farGableEnd(ctx, s.id, region, ridge);
                if (end) window(end.cell, end.dir, 'rose');
                continue;
            }
            for (const dir of ridge === 'x' ? [
                3,
                1
            ] : [
                0,
                2
            ]){
                const cell = region.cells.find((k)=>{
                    const n = neighbor(k, dir);
                    return n === NO_CELL || !region.cells.includes(n);
                });
                if (cell === undefined || hf.outside(cell, dir) === 'blocked') continue;
                const fc = all.at(cell, dir);
                if (fc && (fc.touching || fc.faces === 'structure' && fc.dist === 1)) continue;
                const always = roof.variant === 'stepped-gable' && mainDoor?.dir === dir;
                if (!always && ctx.rand('gable', region.index, dir) >= HOUSE.gableWindow) continue;
                window(cell, dir, 'round');
            }
        }
    }
});
