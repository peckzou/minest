import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
export function exposedSides(s, plan) {
    const mine = new Set(s.cells);
    return (cell, d)=>{
        const n = neighbor(cell, d);
        if (n === NO_CELL) return true;
        if (mine.has(n)) return false;
        const kind = plan.kinds.get(n);
        if (plan.terrain.height[columnIndex(keyX(n), keyZ(n))] > keyY(cell)) return false;
        return !(kind !== undefined && KINDS[kind].solid);
    };
}
export function battlements(s, plan, out, skip = new Set()) {
    const exposed = exposedSides(s, plan);
    for (const cell of s.cells){
        if (skip.has(cell) || plan.kinds.has(above(cell))) continue;
        for(let d = 0; d < 4; d = d + 1){
            if (exposed(cell, d)) out.feature({
                type: 'battlement',
                structure: s.id,
                cell,
                dir: d
            });
        }
    }
}
export function wallOpenings(s, plan, out, skip = new Set()) {
    const exposed = exposedSides(s, plan);
    const mine = new Set(s.cells);
    for (const cell of s.cells){
        if (skip.has(cell)) continue;
        for(let d = 0; d < 4; d = d + 1){
            if (!exposed(cell, d)) continue;
            const along = d === 0 || d === 2 ? keyX(cell) : keyZ(cell);
            if ((along + keyY(cell)) % 2 !== 0) continue;
            if (mine.has(above(cell))) out.feature({
                type: 'arrow-slit',
                structure: s.id,
                cell,
                dir: d
            });
            else {
                const w = out.feature({
                    type: 'window',
                    variant: 'arched',
                    structure: s.id,
                    cell,
                    dir: d
                });
                out.socket({
                    type: 'window',
                    owner: w,
                    cell,
                    dir: d,
                    structure: s.id
                });
            }
        }
    }
}
