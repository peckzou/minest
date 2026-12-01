import { columnIndex, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { solid } from '../../resolve/facts/lib.js';
import { roofRegions } from '../../resolve/facts/roofs.fact.js';
import { structureInfo } from '../../resolve/facts/structure.fact.js';
export const STEPS_PER_LEVEL = 5;
const houses = new WeakMap();
export function houseStructures(ctx) {
    let list = houses.get(ctx.facts.structures);
    if (!list) {
        list = [
            ...ctx.facts.structures.values()
        ].filter((s)=>s.kind === 'house' && s.cells.length > 0).sort((a, b)=>a.id - b.id);
        houses.set(ctx.facts.structures, list);
    }
    return list;
}
export function roleOf(plan, id) {
    return plan.roles.get(id)?.role;
}
export function featureAt(plan, structure, type, cell, dir) {
    for (const f of plan.featuresByStructure.get(structure) ?? []){
        if (f.type === type && f.cell === cell && (dir === undefined || f.dir === dir)) return f;
    }
    return undefined;
}
export function roofOf(plan, region) {
    for (const f of plan.featuresByStructure.get(region.structure) ?? []){
        if (f.type === 'roof' && f.region === region.index) return f;
    }
    return undefined;
}
export function isTerraceTop(ctx, cell) {
    const region = roofRegions(ctx.facts).byCell.get(cell);
    if (!region) return false;
    return roofOf(ctx.plan, region)?.variant === 'flat';
}
export function doorScore(fc) {
    let score = 0;
    if (fc.street === 1) score += 5;
    if (fc.plaza === 1) score += 4;
    const floor = Math.min(fc.street ?? 9, fc.plaza ?? 9, fc.garden ?? 9);
    if (floor <= 3) score += 3;
    if (fc.faces === 'ground' && fc.dist === 1) score += 1;
    if (fc.faces === 'water' && fc.dist === 1 || fc.faces === 'cliff' && fc.dist === 1 || fc.alley) score -= 3;
    if (fc.faces === 'structure' && fc.dist === 1) score -= 6;
    if (fc.touching) score -= 5;
    if (fc.edge) score -= 2;
    score -= 4 * Math.min(fc.drop, 3);
    return score;
}
export function steepleColumn(ctx, structure) {
    for (const t of structureInfo(ctx.facts).get(structure)?.touches ?? []){
        if (ctx.plan.roles.get(t.id)?.role !== 'steeple') continue;
        const c = ctx.facts.structures.get(t.id).cells[0];
        return [
            keyX(c) + 0.5,
            keyZ(c) + 0.5
        ];
    }
    return null;
}
export function farGableEnd(ctx, structure, region, ridge) {
    const tower = steepleColumn(ctx, structure);
    const pierced = new Set(region.pierced);
    const cells = region.cells.filter((k)=>!pierced.has(k));
    let best = null;
    for (const dir of ridge === 'x' ? [
        3,
        1
    ] : [
        0,
        2
    ]){
        const [dx, dz] = DIR4[dir];
        const cell = [
            ...cells
        ].sort((a, b)=>(keyX(b) - keyX(a)) * dx + (keyZ(b) - keyZ(a)) * dz || a - b)[0];
        if (cell === undefined) continue;
        const n = neighbor(cell, dir);
        if (n !== NO_CELL && (solid(ctx.facts, n) || ctx.facts.structureAt.get(n) === structure)) continue;
        const px = keyX(cell) + 0.5 + dx * 0.5, pz = keyZ(cell) + 0.5 + dz * 0.5;
        const far = tower ? Math.abs(px - tower[0]) + Math.abs(pz - tower[1]) : dir === 2 || dir === 1 ? 1 : 0;
        if (!best || far > best.far) best = {
            cell,
            dir,
            far
        };
    }
    return best && {
        cell: best.cell,
        dir: best.dir
    };
}
export function cliffSide(ctx, s) {
    let minY = 99;
    for (const c of s.cells)minY = Math.min(minY, keyY(c));
    for (const c of s.cells){
        if (keyY(c) !== minY) continue;
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(c, d);
            if (n === NO_CELL) continue;
            if (ctx.facts.terrain.height[columnIndex(keyX(n), keyZ(n))] >= minY + 2) return d;
        }
    }
    return null;
}
