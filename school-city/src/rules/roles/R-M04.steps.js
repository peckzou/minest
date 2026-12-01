import { above, columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
const memo = new WeakMap();
export function grandSteps(s, plan) {
    let byStructure = memo.get(plan.kinds);
    if (!byStructure) memo.set(plan.kinds, byStructure = new WeakMap());
    let steps = byStructure.get(s);
    if (!steps) byStructure.set(s, steps = findSteps(s, plan));
    return steps;
}
function findSteps(s, plan) {
    const top = new Map();
    for (const c of s.cells){
        const col = columnIndex(keyX(c), keyZ(c));
        const t = top.get(col);
        if (t === undefined || keyY(c) > keyY(t)) top.set(col, c);
    }
    const topAt = (cell)=>cell === NO_CELL ? undefined : top.get(columnIndex(keyX(cell), keyZ(cell)));
    const level = (cell)=>cell === undefined ? -99 : keyY(cell);
    const ground = (cell)=>plan.terrain.height[columnIndex(keyX(cell), keyZ(cell))];
    const isStep = (c, up)=>{
        if (plan.kinds.has(above(c))) return false;
        const down = neighbor(c, opposite(up));
        if (down === NO_CELL) return false;
        const lower = topAt(down);
        if (lower !== undefined) return level(lower) === keyY(c) - 1 && !plan.kinds.has(above(lower));
        return !plan.kinds.has(down) && ground(down) === keyY(c);
    };
    const out = [];
    for (const c of top.values()){
        for(let up = 0; up < 4; up = up + 1){
            if (!isStep(c, up)) continue;
            let rows = 1;
            for(let d = topAt(neighbor(c, opposite(up))); d !== undefined && level(d) === keyY(c) - rows && rows < 40; d = topAt(neighbor(d, opposite(up))))rows++;
            const upper = topAt(neighbor(c, up));
            let climb = 0;
            for(let u = upper; u !== undefined && level(u) === keyY(c) + climb + 1 && isStep(u, up) && climb < 40; u = topAt(neighbor(u, up)))climb++;
            if (rows + climb < 3) continue;
            const wide = [
                turn(up, 1),
                turn(up, 3)
            ].some((side)=>{
                const n = topAt(neighbor(c, side));
                return n !== undefined && level(n) === keyY(c) && isStep(n, up);
            });
            if (!wide) continue;
            if (upper === undefined || level(upper) < keyY(c)) continue;
            out.push({
                cell: c,
                dir: opposite(up)
            });
            break;
        }
    }
    return out.sort((a, b)=>a.cell - b.cell);
}
export function columnCount(s) {
    return new Set(s.cells.map((c)=>columnIndex(keyX(c), keyZ(c)))).size;
}
