import { columnIndex, keyX, keyZ, neighbor, NO_CELL, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from '../../resolve/facts/api.js';
import { columnDistance } from '../../resolve/facts/lib.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { archRuns } from '../joinery/J15.arch-runs.fact.js';
export const ARRIVAL_REACH = 3;
const SERVED = 6;
export const arrivals = defineFact('arrivals', (f)=>{
    const out = [];
    const squareAt = new Set();
    for (const p of plazas(f).list){
        if (!p.square) continue;
        out.push({
            key: `sq${p.id}`,
            kind: 'square',
            plaza: p.id
        });
        for (const c of p.cells)squareAt.add(columnIndex(keyX(c), keyZ(c)));
    }
    const nearSquare = columnDistance((x, z)=>squareAt.has(columnIndex(x, z)));
    const served = (x, z)=>nearSquare.at(x, z) <= SERVED;
    const runs = archRuns(f);
    for (const run of runs.runs){
        const s = f.structures.get(run.structure);
        const over = run.stretches.some((st)=>st.overWater && st.anchoredLo && st.anchoredHi);
        if (over) {
            const ends = run.axis === 'x' ? [
                [
                    run.cells[0],
                    3
                ],
                [
                    run.cells[run.cells.length - 1],
                    1
                ]
            ] : [
                [
                    run.cells[0],
                    0
                ],
                [
                    run.cells[run.cells.length - 1],
                    2
                ]
            ];
            ends.forEach(([cell, d], i)=>{
                const n = neighbor(cell, d);
                if (n === NO_CELL || served(keyX(n), keyZ(n))) return;
                out.push({
                    key: `br${run.structure}:${i}`,
                    kind: 'bridge',
                    x: keyX(n),
                    z: keyZ(n)
                });
            });
            continue;
        }
        if (s.cells.length > 2 || !run.standing.every((v)=>v) || !run.cells.some((c)=>f.world.floors.get(c) === 'path')) continue;
        const lo = neighbor(run.cells[0], run.axis === 'x' ? 3 : 0), hi = neighbor(run.cells[run.cells.length - 1], run.axis === 'x' ? 1 : 2);
        const closed = (c)=>{
            if (c === NO_CELL) return false;
            const k = f.kinds.get(c);
            return k === 'marble' || k === 'wall' || k === 'house' || k === 'tower';
        };
        if (closed(lo) && closed(hi) && !served(keyX(run.cells[0]), keyZ(run.cells[0]))) {
            const c = run.cells[0];
            out.push({
                key: `gt${run.structure}`,
                kind: 'gate',
                x: keyX(c),
                z: keyZ(c)
            });
        }
    }
    return out;
});
export const distToPlaza = defineFact('distToPlaza', (f)=>{
    const has = new Uint8Array(SIZE_X * SIZE_Z);
    for (const p of plazas(f).list)for (const c of p.cells)has[columnIndex(keyX(c), keyZ(c))] = 1;
    return columnDistance((x, z)=>has[columnIndex(x, z)] === 1);
});
export function within(cells, x, z, r) {
    return cells.some((c)=>Math.max(Math.abs(keyX(c) - x), Math.abs(keyZ(c) - z)) <= r);
}
