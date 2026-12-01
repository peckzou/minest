import { above, keyY, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { defineFact } from './api.js';
import { contentKeys, regionKey, RegionMemo, registerMemo } from './content-keys.fact.js';
import { boxOf, DIRS } from './lib.js';
export const ROOF_KINDS = new Set([
    'house',
    'tower',
    'lighthouse',
    'marble',
    'windmill'
]);
const memo = registerMemo(new RegionMemo());
const REACH = 1;
export const roofRegions = defineFact('roofRegions', (f)=>{
    const list = [];
    const byStructure = new Map();
    const byCell = new Map();
    const keys = contentKeys(f);
    const k = regionKey();
    memo.begin();
    const ids = [
        ...f.structures.keys()
    ].sort((a, b)=>a - b);
    for (const id of ids){
        const s = f.structures.get(id);
        if (!ROOF_KINDS.has(s.kind) || !s.cells.length) continue;
        keys.around(s.cells, REACH, k);
        let regions = memo.get(id, k);
        if (!regions) memo.put(id, k, regions = regionsOf(f, id));
        for (const r of regions)for (const c of r.cells)byCell.set(c, r);
        list.push(...regions);
        byStructure.set(id, regions);
    }
    return {
        list,
        byStructure,
        byCell
    };
});
function regionsOf(f, id) {
    const s = f.structures.get(id);
    const members = new Set(s.cells);
    const tops = new Set();
    const pierced = new Set();
    for (const c of s.cells){
        const up = above(c);
        if (up !== NO_CELL && members.has(up)) continue;
        const k = up === NO_CELL ? undefined : f.kinds.get(up);
        tops.add(c);
        if (k !== undefined && KINDS[k].solid) pierced.add(c);
    }
    const seen = new Set();
    const regions = [];
    for (const start of [
        ...tops
    ].sort((a, b)=>a - b)){
        if (seen.has(start)) continue;
        const cells = [];
        const stack = [
            start
        ];
        seen.add(start);
        while(stack.length){
            const c = stack.pop();
            cells.push(c);
            for (const d of DIRS){
                const n = neighbor(c, d);
                if (n !== NO_CELL && tops.has(n) && !seen.has(n)) {
                    seen.add(n);
                    stack.push(n);
                }
            }
        }
        cells.sort((a, b)=>a - b);
        const box = boxOf(cells);
        const width = box.x1 - box.x0 + 1;
        const depth = box.z1 - box.z0 + 1;
        const level = keyY(start);
        const taller = new Set();
        const stairs = new Set();
        const floors = [];
        const pieces = [];
        for (const c of cells){
            const up = above(c);
            if (up !== NO_CELL) {
                if (f.world.floors.has(up)) floors.push(up);
                const k = f.kinds.get(up);
                if (k !== undefined && !KINDS[k].solid) pieces.push(up);
            }
            for (const d of DIRS){
                const n = neighbor(c, d);
                if (n === NO_CELL) continue;
                const nu = above(n);
                if (nu !== NO_CELL && members.has(nu)) taller.add(d);
                const b = f.world.blocks.get(n);
                if (b?.kind === 'stairs' && b.rot === opposite(d)) stairs.add(n);
            }
        }
        regions.push({
            structure: id,
            index: 0,
            level,
            cells,
            box,
            width,
            depth,
            longAxis: width > depth ? 'x' : depth > width ? 'z' : null,
            rectangular: cells.length === width * depth,
            againstTaller: [
                ...taller
            ].sort(),
            pierced: cells.filter((c)=>pierced.has(c)),
            floors: floors.sort((a, b)=>a - b),
            pieces: pieces.sort((a, b)=>a - b),
            stairsOnto: [
                ...stairs
            ].sort((a, b)=>a - b)
        });
    }
    regions.sort((a, b)=>a.level - b.level || a.cells[0] - b.cells[0]);
    regions.forEach((r, i)=>{
        r.index = i;
    });
    return regions;
}
