import { above, keyX, keyZ, neighbor } from '../../core/grid.js';
import { defineRule } from '../../resolve/engine/api.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { millSide } from '../roles/R-H16.watermill.rule.js';
import { waterFacades } from '../roles/R-H17.warehouse.rule.js';
import { facades } from '../../resolve/facts/facades.fact.js';
import { doorScore, houseStructures, roleOf, roofOf } from './houses.lib.js';
export default defineRule({
    id: 'J30.trade-fronts',
    part: 'joinery',
    tier: 2,
    priority: 930,
    about: 'Reads: house roles (barn, warehouse, watermill), main doors, roofs, facades over the water. Emits: barn-doors and a hayloft on a barn; loading-doors (sockets loading-door, hoist) on a warehouse; a mill-race (socket wheel-hub) on a watermill.',
    find (ctx) {
        const out = [];
        for (const s of houseStructures(ctx)){
            const role = roleOf(ctx.plan, s.id);
            const feats = ctx.plan.featuresByStructure.get(s.id) ?? [];
            if (role === 'warehouse') {
                const sides = waterFacades(ctx.facts, s.id);
                if (sides.length === 0) continue;
                const doorAt = feats.find((f)=>f.type === 'door' && f.params?.main === 1);
                const run = sides.filter((f)=>f.dir === sides[0].dir && !(doorAt?.cell === f.cell && doorAt.dir === f.dir)).sort((a, b)=>a.cell - b.cell);
                if (run.length === 0) continue;
                const at = run[Math.floor((run.length - 1) / 2)];
                let storeys = 1;
                const mine = new Set(s.cells);
                for(let c = above(at.cell); mine.has(c); c = above(c))storeys++;
                out.push({
                    anchor: at.cell,
                    structure: s.id,
                    key: 'loading',
                    data: {
                        type: 'loading-doors',
                        cell: at.cell,
                        dir: at.dir,
                        storeys
                    }
                });
                continue;
            }
            if (role === 'schoolhouse') {
                const region = (roofRegions(ctx.facts).byStructure.get(s.id) ?? []).find((r)=>{
                    const v = roofOf(ctx.plan, r)?.variant;
                    return v === 'gable' || v === 'hip';
                });
                if (region) {
                    const cells = region.cells.filter((k)=>!region.pierced.includes(k));
                    const cx = (region.box.x0 + region.box.x1) / 2, cz = (region.box.z0 + region.box.z1) / 2;
                    const mid = [
                        ...cells
                    ].sort((a, b)=>Math.hypot(keyX(a) - cx, keyZ(a) - cz) - Math.hypot(keyX(b) - cx, keyZ(b) - cz) || a - b)[0];
                    if (mid !== undefined) {
                        const ox = cx + 0.5 - (keyX(mid) + 0.5), oz = cz + 0.5 - (keyZ(mid) + 0.5);
                        const dir = ox > 0.25 ? 1 : ox < -0.25 ? 3 : oz > 0.25 ? 2 : oz < -0.25 ? 0 : -1;
                        out.push({
                            anchor: mid,
                            structure: s.id,
                            key: 'cupola',
                            data: {
                                type: 'bell-cupola',
                                cell: mid,
                                dir: dir
                            }
                        });
                    }
                }
                continue;
            }
            if (role === 'bridge-shop') {
                for (const f of facades(ctx.facts).byStructure.get(s.id) ?? []){
                    if (f.storey !== 1 || f.drop < 1 || f.touching) continue;
                    out.push({
                        anchor: f.cell,
                        structure: s.id,
                        key: `strut${f.cell}:${f.dir}`,
                        data: {
                            type: 'bridge-brackets',
                            cell: f.cell,
                            dir: f.dir
                        }
                    });
                }
                continue;
            }
            if (role === 'smithy') {
                const door = feats.find((f)=>f.type === 'door' && f.params?.main === 1);
                const free = (facades(ctx.facts).byStructure.get(s.id) ?? []).filter((f)=>f.storey === 1 && f.drop === 0 && !f.touching && !(f.faces === 'structure' && f.dist === 1) && !(door && door.cell === f.cell && door.dir === f.dir)).sort((a, b)=>doorScore(b) - doorScore(a) || a.cell - b.cell || a.dir - b.dir);
                const at = free[0];
                if (at) out.push({
                    anchor: at.cell,
                    structure: s.id,
                    key: 'forge',
                    data: {
                        type: 'forge-front',
                        cell: at.cell,
                        dir: at.dir
                    }
                });
                continue;
            }
            if (role === 'watermill') {
                const side = millSide(s, ctx.facts);
                if (side) out.push({
                    anchor: side.cell,
                    structure: s.id,
                    key: 'race',
                    data: {
                        type: 'mill-race',
                        cell: side.cell,
                        dir: side.dir
                    }
                });
                continue;
            }
            if (role !== 'barn') continue;
            const door = feats.find((f)=>f.type === 'door' && f.params?.main === 1 && f.cell !== undefined && f.dir !== undefined);
            if (door) out.push({
                anchor: door.cell,
                structure: s.id,
                key: 'doors',
                data: {
                    type: 'barn-doors',
                    cell: door.cell,
                    dir: door.dir
                }
            });
            for (const region of roofRegions(ctx.facts).byStructure.get(s.id) ?? []){
                const roof = roofOf(ctx.plan, region);
                if (!roof || roof.variant !== 'gable') continue;
                const ridge = roof.params?.ridge ?? (region.width >= region.depth ? 'x' : 'z');
                const ends = ridge === 'x' ? [
                    3,
                    1
                ] : [
                    0,
                    2
                ];
                let best = null;
                for (const dir of ends){
                    const edge = region.cells.filter((k)=>!region.cells.includes(neighbor(k, dir)));
                    if (edge.length === 0) continue;
                    const cell = edge[Math.floor((edge.length - 1) / 2)];
                    const far = door ? Math.abs(keyX(cell) - keyX(door.cell)) + Math.abs(keyZ(cell) - keyZ(door.cell)) : dir;
                    if (!best || far > best.far) best = {
                        cell,
                        dir,
                        far
                    };
                }
                if (best) out.push({
                    anchor: best.cell,
                    structure: s.id,
                    key: `loft${region.index}`,
                    data: {
                        type: 'hayloft',
                        cell: best.cell,
                        dir: best.dir
                    }
                });
                break;
            }
        }
        return out;
    },
    apply (c, out) {
        const params = c.data.storeys !== undefined ? {
            params: {
                storeys: c.data.storeys
            }
        } : {};
        if (c.data.type === 'bell-cupola') {
            out.feature({
                type: 'bell-cupola',
                structure: c.structure,
                cell: c.data.cell,
                ...c.data.dir >= 0 ? {
                    dir: c.data.dir
                } : {}
            });
            return;
        }
        const f = out.feature({
            type: c.data.type,
            structure: c.structure,
            cell: c.data.cell,
            dir: c.data.dir,
            ...params
        });
        if (c.data.type === 'mill-race') out.socket({
            type: 'wheel-hub',
            owner: f,
            structure: c.structure,
            cell: c.data.cell,
            dir: c.data.dir
        });
        if (c.data.type === 'loading-doors') {
            out.socket({
                type: 'loading-door',
                owner: f,
                structure: c.structure,
                cell: c.data.cell,
                dir: c.data.dir
            });
            out.socket({
                type: 'hoist',
                owner: f,
                structure: c.structure,
                cell: c.data.cell,
                dir: c.data.dir
            });
        }
    }
});
