import { keyX, keyZ, neighbor, opposite } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { featuresOfType } from '../../resolve/facts/plan-index.fact.js';
export const flights = defineFact('flights', (f)=>{
    const steps = new Map();
    for (const ft of featuresOfType(f, 'broad-steps'))if (ft.cell !== undefined && ft.dir !== undefined) steps.set(ft.cell, {
        dir: ft.dir,
        structure: ft.structure
    });
    const list = [];
    const seen = new Set();
    const across = (c, d)=>d === 0 || d === 2 ? keyX(c) : keyZ(c);
    for (const start of [
        ...steps.keys()
    ].sort((a, b)=>a - b)){
        if (seen.has(start)) continue;
        const { dir, structure } = steps.get(start);
        const cells = [];
        const stack = [
            start
        ];
        seen.add(start);
        const same = (c)=>steps.get(c)?.dir === dir && steps.get(c)?.structure === structure;
        while(stack.length){
            const c = stack.pop();
            cells.push(c);
            const cands = [
                (dir + 1) % 4,
                (dir + 3) % 4
            ].map((d)=>neighbor(c, d));
            cands.push(neighbor(c, dir) - (1 << 12), neighbor(c, opposite(dir)) + (1 << 12));
            for (const n of cands){
                if (n < 0 || seen.has(n) || !same(n)) continue;
                seen.add(n);
                stack.push(n);
            }
        }
        const set = new Set(cells);
        const bottom = cells.filter((c)=>!set.has(neighbor(c, dir) - (1 << 12))).sort((a, b)=>across(a, dir) - across(b, dir));
        const top = cells.filter((c)=>!set.has(neighbor(c, opposite(dir)) + (1 << 12))).sort((a, b)=>across(a, dir) - across(b, dir));
        list.push({
            structure,
            dir,
            cells: cells.sort((a, b)=>a - b),
            bottom,
            top,
            width: bottom.length
        });
    }
    return {
        list
    };
});
