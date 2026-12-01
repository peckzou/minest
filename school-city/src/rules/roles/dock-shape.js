import { above, columnIndex, DIR4, inColumnBounds, key, keyX, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { MAT } from '../../core/world.js';
export const DIRS = [
    0,
    1,
    2,
    3
];
export const SIDE_POS = [
    'n',
    'e',
    's',
    'w'
];
export function dockSide(f, cell, d) {
    const x = keyX(cell) + DIR4[d][0], z = keyZ(cell) + DIR4[d][1];
    if (!inColumnBounds(x, z)) return 'open';
    const h = f.terrain.height[columnIndex(x, z)];
    if (h >= 2) return 'cliff';
    if (h === 1) return 'land';
    const k = f.kinds.get(neighbor(cell, d));
    if (k === 'dock') return 'dock';
    return k !== undefined && KINDS[k].solid ? 'solid' : 'open';
}
export const isShore = (s)=>s === 'land' || s === 'cliff';
export function beachOn(f, cell, d) {
    const x = keyX(cell) + DIR4[d][0], z = keyZ(cell) + DIR4[d][1];
    if (!inColumnBounds(x, z)) return false;
    const i = columnIndex(x, z);
    return f.terrain.height[i] === 1 && f.terrain.material[i] === MAT.sand;
}
export function deckTaken(f, cell) {
    const up = above(cell);
    return up !== NO_CELL && f.kinds.has(up);
}
export function freeWater(f, x, z) {
    if (!inColumnBounds(x, z)) return false;
    if (f.terrain.height[columnIndex(x, z)] !== 0) return false;
    return !f.kinds.has(key(x, 0, z));
}
export function dockLine(f, cells) {
    if (cells.length < 2) return null;
    const x0 = keyX(cells[0]), z0 = keyZ(cells[0]);
    const alongX = cells.every((c)=>keyZ(c) === z0);
    const alongZ = cells.every((c)=>keyX(c) === x0);
    if (!alongX && !alongZ) return null;
    const sorted = [
        ...cells
    ].sort((a, b)=>alongX ? keyX(a) - keyX(b) : keyZ(a) - keyZ(b));
    const back = alongX ? 3 : 0, fwd = alongX ? 1 : 2;
    return {
        axis: alongX ? 'x' : 'z',
        cells: sorted,
        back,
        fwd,
        backSide: dockSide(f, sorted[0], back),
        fwdSide: dockSide(f, sorted[sorted.length - 1], fwd)
    };
}
export function pierOf(f, cells, min) {
    const line = dockLine(f, cells);
    if (!line || line.cells.length < min) return null;
    const fromBack = isShore(line.backSide) && line.fwdSide === 'open';
    const fromFwd = isShore(line.fwdSide) && line.backSide === 'open';
    if (fromBack === fromFwd) return null;
    const ordered = fromBack ? line.cells : [
        ...line.cells
    ].reverse();
    const seaward = fromBack ? line.fwd : line.back;
    const sides = [
        turn(seaward, 1),
        turn(seaward, 3)
    ];
    for(let i = 1; i < ordered.length; i++){
        if (sides.some((d)=>dockSide(f, ordered[i], d) !== 'open')) return null;
    }
    return {
        cells: ordered,
        seaward
    };
}
export function boardwalkOf(f, cells, min) {
    const line = dockLine(f, cells);
    if (!line || line.cells.length < min) return null;
    return line.backSide === 'land' && line.fwdSide === 'land' ? line : null;
}
export function quayOf(f, cells, min) {
    let best = null;
    const mine = new Set(cells);
    for (const d of DIRS){
        const along = turn(d, 1);
        const ashore = new Set(cells.filter((c)=>isShore(dockSide(f, c, d))));
        for (const c of [
            ...ashore
        ].sort((a, b)=>a - b)){
            const behind = neighbor(c, opposite(along));
            if (behind !== NO_CELL && ashore.has(behind)) continue;
            const row = [];
            for(let n = c; n !== NO_CELL && ashore.has(n) && mine.has(n); n = neighbor(n, along))row.push(n);
            if (row.length >= min && (!best || row.length > best.cells.length)) {
                best = {
                    landward: d,
                    cells: row.sort((a, b)=>a - b)
                };
            }
        }
    }
    return best;
}
