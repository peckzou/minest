import { keyX, keyZ, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineRule } from '../../resolve/engine/api.js';
import { solid } from '../../resolve/facts/lib.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { HOUSE } from '../../style/houses.js';
import { farGableEnd, houseStructures, roleOf, roofOf, steepleColumn } from './houses.lib.js';
export default defineRule({
    id: 'J04.roof-type',
    part: 'joinery',
    tier: 1,
    priority: 960,
    local: 1,
    about: 'Reads: roofRegions, roles, neighbours of the roof cells. Emits: one roof feature per region; a finial on a chapel.',
    find (ctx) {
        const regions = roofRegions(ctx.facts);
        return houseStructures(ctx).flatMap((s)=>(regions.byStructure.get(s.id) ?? []).map((region)=>({
                    anchor: region.cells[0],
                    structure: s.id,
                    key: region.index,
                    data: {
                        region
                    }
                })));
    },
    apply (c, out, ctx) {
        const { region } = c.data;
        const structure = c.structure;
        const s = ctx.facts.structures.get(structure);
        const role = roleOf(ctx.plan, structure);
        const inRow = ctx.plan.tags.get(structure)?.has('in-row') ?? false;
        const pierced = new Set(region.pierced);
        const cells = region.cells.filter((k)=>!pierced.has(k));
        if (cells.length === 0) return;
        if (roofOf(ctx.plan, region)) return;
        const narrow = Math.min(region.width, region.depth);
        const inRegion = new Set(region.cells);
        const closed = (d)=>cells.filter((k)=>{
                const n = neighbor(k, d);
                return n !== NO_CELL && !inRegion.has(n) && (solid(ctx.facts, n) || ctx.facts.structureAt.get(n) === structure);
            }).length;
        const lift = inRow ? 0 : Math.round((rand(s.seed, 'roof-lift') * 2 - 1) * HOUSE.lift * 100) / 100;
        let variant;
        let ridge;
        let against;
        if (role === 'townhouse') variant = 'stepped-gable';
        else if (role === 'manor' || role === 'town-hall') variant = 'hip';
        else if (role === 'chapel' && region.rectangular && region.pierced.length === 0) variant = 'gable';
        else if (role === 'barn' && region.rectangular) variant = 'gable';
        else if (region.floors.length > 0 || region.pieces.length > 0 || region.stairsOnto.length > 0) variant = 'flat';
        else {
            const leanSides = region.againstTaller.filter((d)=>d === 0 || d === 2 ? region.depth === 1 : region.width === 1);
            const full = leanSides.find((d)=>cells.every((k)=>ctx.facts.structureAt.get(neighbor(k, d)) === structure && !inRegion.has(neighbor(k, d))));
            if (full !== undefined && !region.againstTaller.includes(opposite(full))) {
                variant = 'lean-to';
                against = full;
            } else variant = narrow <= 2 && region.rectangular ? 'gable' : 'hip';
        }
        if (variant === 'gable' || variant === 'stepped-gable') {
            const tower = role === 'chapel' && !region.longAxis ? steepleColumn(ctx, structure) : null;
            if (region.longAxis) ridge = region.longAxis;
            else if (tower) {
                const cx = (region.box.x0 + region.box.x1 + 1) / 2, cz = (region.box.z0 + region.box.z1 + 1) / 2;
                ridge = Math.abs(tower[0] - cx) >= Math.abs(tower[1] - cz) ? 'x' : 'z';
            } else {
                const x = closed(1) + closed(3), z = closed(0) + closed(2);
                ridge = x > z ? 'x' : z > x ? 'z' : rand(s.seed, 'ridge', region.index) < 0.5 ? 'x' : 'z';
            }
        }
        out.feature({
            type: 'roof',
            structure,
            region: region.index,
            variant,
            params: {
                ...ridge ? {
                    ridge
                } : {},
                ...lift !== 0 && variant !== 'flat' ? {
                    lift
                } : {},
                ...against !== undefined ? {
                    against
                } : {}
            }
        });
        if (ridge && (ctx.plan.tags.get(structure)?.has('weathervane') ?? false)) {
            const end = farGableEnd(ctx, structure, region, ridge);
            if (end) out.feature({
                type: 'finial',
                structure,
                cell: end.cell,
                dir: end.dir,
                variant: 'vane'
            });
        }
        if (role === 'chapel' && ridge && variant === 'gable' && region.width === region.depth && region.width >= 3) {
            const mid = ridge === 'x' ? region.box.x0 + Math.floor(region.width / 2) : region.box.z0 + Math.floor(region.depth / 2);
            for (const k of cells){
                const along = ridge === 'x' ? keyX(k) : keyZ(k);
                if (along !== mid) continue;
                const across = ridge === 'x' ? keyZ(k) : keyX(k);
                const lo = ridge === 'x' ? region.box.z0 : region.box.x0, hi = ridge === 'x' ? region.box.z1 : region.box.x1;
                if (across === lo) out.feature({
                    type: 'dormer',
                    structure,
                    cell: k,
                    dir: ridge === 'x' ? 0 : 3,
                    variant: 'cross-gable'
                });
                if (across === hi) out.feature({
                    type: 'dormer',
                    structure,
                    cell: k,
                    dir: ridge === 'x' ? 2 : 1,
                    variant: 'cross-gable'
                });
            }
        }
        if (role === 'chapel' && ridge) {
            const end = farGableEnd(ctx, structure, region, ridge);
            if (end) out.feature({
                type: 'finial',
                structure,
                cell: end.cell,
                dir: end.dir,
                variant: 'cross'
            });
        }
    }
});
