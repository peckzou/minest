import { keyX, keyZ } from '../../core/grid.js';
import { BUILDING } from '../../minest/buildings.js';
import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { CARRIES } from '../../parts/minest/movers.part.js';
import { pyramidTop } from '../roles/N01.minest-roles.rule.js';
import { roofOf } from './houses.lib.js';
export default defineRule({
    id: 'N02.minest-fronts',
    part: 'joinery',
    tier: 2,
    priority: 924,
    about: 'Reads: the roles N01 gave, main doors, gable and hip roofs. Emits: mw-front on the door’s wall, mw-roof on the main roof, mw-tier on a pagoda’s storeys, mw-capstone on a pyramid.',
    find (ctx) {
        const out = [];
        for (const [id, { role }] of ctx.plan.roles){
            const b = BUILDING.get(role), s = ctx.facts.structures.get(id);
            if (!b || !s) continue;
            if (b.kind === 'tower') {
                s.cells.forEach((cell, i)=>{
                    if (i > 0) out.push({
                        anchor: cell,
                        structure: id,
                        key: `tier${i}`,
                        data: {
                            what: 'tier',
                            cell,
                            dir: -1
                        }
                    });
                });
                continue;
            }
            if (b.kind === 'marble') {
                const top = pyramidTop(s);
                if (top !== null) out.push({
                    anchor: top,
                    structure: id,
                    key: 'capstone',
                    data: {
                        what: 'capstone',
                        cell: top,
                        dir: -1
                    }
                });
                continue;
            }
            if (b.front) {
                const door = (ctx.plan.featuresByStructure.get(id) ?? []).find((f)=>f.type === 'door' && f.params?.main === 1 && f.cell !== undefined && f.dir !== undefined);
                if (door) out.push({
                    anchor: door.cell,
                    structure: id,
                    key: 'front',
                    data: {
                        what: 'front',
                        cell: door.cell,
                        dir: door.dir
                    }
                });
            }
            if (b.roof) {
                const region = (roofRegions(ctx.facts).byStructure.get(id) ?? []).find((r)=>{
                    const v = roofOf(ctx.plan, r)?.variant;
                    return v === 'gable' || v === 'hip' || v === 'stepped-gable';
                });
                const cells = region?.cells.filter((k)=>!region.pierced.includes(k)) ?? [];
                if (!region || cells.length === 0) continue;
                const cx = (region.box.x0 + region.box.x1) / 2, cz = (region.box.z0 + region.box.z1) / 2;
                const mid = [
                    ...cells
                ].sort((p, q)=>Math.hypot(keyX(p) - cx, keyZ(p) - cz) - Math.hypot(keyX(q) - cx, keyZ(q) - cz) || p - q)[0];
                const ox = cx - keyX(mid), oz = cz - keyZ(mid);
                const dir = ox > 0.25 ? 1 : ox < -0.25 ? 3 : oz > 0.25 ? 2 : oz < -0.25 ? 0 : -1;
                out.push({
                    anchor: mid,
                    structure: id,
                    key: 'roof',
                    data: {
                        what: 'roof',
                        cell: mid,
                        dir
                    }
                });
            }
        }
        return out;
    },
    apply (c, out, ctx) {
        const b = BUILDING.get(ctx.plan.roles.get(c.structure).role);
        const { what, cell, dir } = c.data;
        const type = what === 'front' ? 'mw-front' : what === 'roof' ? 'mw-roof' : what === 'tier' ? 'mw-tier' : 'mw-capstone';
        const variant = what === 'front' ? b.id : what === 'roof' ? b.roof : undefined;
        const f = out.feature({
            type,
            ...variant ? {
                variant: variant
            } : {},
            structure: c.structure,
            cell,
            ...dir === -1 ? {} : {
                dir
            }
        });
        for (const name of CARRIES[variant ? `${type}/${variant}` : type] ?? [])out.socket({
            type: 'mw-move',
            name,
            owner: f,
            structure: c.structure,
            cell,
            ...dir === -1 ? {} : {
                dir
            }
        });
    }
});
