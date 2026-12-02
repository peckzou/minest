import { keyX, keyY, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { FACTS } from '../../style/facts.js';
import { defineFact } from './api.js';
import { DIRS, edgeBetween, ground, groundCell } from './lib.js';
function yardCell(f, c) {
    if (c === NO_CELL || keyY(c) !== ground(f, keyX(c), keyZ(c)) || keyY(c) === 0) return false;
    const k = f.kinds.get(c);
    return k === undefined || !KINDS[k].solid && k !== 'fence' && k !== 'wall';
}
function side(f, c, d) {
    if (edgeBetween(f, c, d)) return 'closed';
    const n = neighbor(c, d);
    if (n === NO_CELL) return 'open';
    const k = f.kinds.get(n);
    if (k !== undefined && (KINDS[k].solid || k === 'fence' || k === 'wall')) return 'closed';
    const y = keyY(c);
    const nh = ground(f, keyX(n), keyZ(n));
    if (nh === 0) return 'open';
    if (Math.abs(nh - y) >= 2) return 'closed';
    if (nh !== y) return 'open';
    return yardCell(f, n) ? 'yard' : 'closed';
}
export const courtyards = defineFact('courtyards', (f)=>{
    const list = [];
    const byCell = new Map();
    const seen = new Set();
    const max = FACTS.courtyardMax;
    for(let i = 0; i < SIZE_X * SIZE_Z; i++){
        const start = groundCell(f, i % SIZE_X, i / SIZE_X | 0);
        if (start === NO_CELL || seen.has(start) || !yardCell(f, start)) continue;
        const cells = [];
        let open = false;
        const stack = [
            start
        ];
        seen.add(start);
        while(stack.length){
            const c = stack.pop();
            cells.push(c);
            for (const d of DIRS){
                const s = side(f, c, d);
                if (s === 'open') open = true;
                else if (s === 'yard') {
                    const n = neighbor(c, d);
                    if (!seen.has(n)) {
                        seen.add(n);
                        stack.push(n);
                    }
                }
            }
        }
        if (open || cells.length > max) continue;
        cells.sort((a, b)=>a - b);
        const yard = {
            cells,
            area: cells.length,
            level: keyY(start),
            empty: cells.filter((c)=>!f.kinds.has(c) && !f.world.floors.has(c))
        };
        list.push(yard);
        for (const c of cells)byCell.set(c, yard);
    }
    list.sort((a, b)=>a.cells[0] - b.cells[0]);
    return {
        list,
        byCell
    };
});
