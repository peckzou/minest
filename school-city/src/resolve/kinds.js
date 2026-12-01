import { above, below, columnIndex, E, inColumnBounds, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, S } from '../core/grid.js';
import { placedInfo } from '../core/kinds.js';
import { AUTO } from '../style/auto.js';
import { MAT_POND } from '../terrain/land.js';
import { MAT_RIVER } from '../terrain/terrain2.js';
import { groundAt, isSolid } from '../world/world.js';
export function resolveKinds(w, t) {
    const kinds = new Map();
    for (const [cell, block] of w.blocks)kinds.set(cell, block.kind === 'auto' ? explainAuto(w, t, cell).kind : block.kind);
    return kinds;
}
function columnCandidate(w, cell) {
    const k = w.blocks.get(cell)?.kind;
    return k === 'auto' || k === 'tower' || k === 'lighthouse';
}
function isBuilding(w, cell) {
    if (cell === NO_CELL) return false;
    const b = w.blocks.get(cell);
    return b !== undefined && placedInfo(b.kind).building;
}
export function isFreeCell(w, cell) {
    if (!columnCandidate(w, cell)) return false;
    for(let d = 0; d < 4; d++)if (isBuilding(w, neighbor(cell, d))) return false;
    return true;
}
export function freeRun(w, cell) {
    if (!isFreeCell(w, cell)) return null;
    let bottom = cell;
    for(let c = below(cell); c !== NO_CELL && isFreeCell(w, c); c = below(c))bottom = c;
    let top = cell;
    for(let c = above(cell); c !== NO_CELL && isFreeCell(w, c); c = above(c))top = c;
    return {
        bottom,
        top,
        length: keyY(top) - keyY(bottom) + 1
    };
}
export function isSpanCandidate(w, t, cell) {
    if (cell === NO_CELL) return false;
    const k = w.blocks.get(cell)?.kind;
    if (k !== 'auto' && k !== 'arch') return false;
    return !isSolid(w, t, below(cell));
}
export function spanAlong(w, t, cell, dir) {
    if (!isSpanCandidate(w, t, cell)) return null;
    const back = opposite(dir);
    let start = cell;
    for(let c = neighbor(cell, back); isSpanCandidate(w, t, c); c = neighbor(c, back))start = c;
    let end = cell;
    for(let c = neighbor(cell, dir); isSpanCandidate(w, t, c); c = neighbor(c, dir))end = c;
    const length = dir === E ? keyX(end) - keyX(start) + 1 : keyZ(end) - keyZ(start) + 1;
    const anchoredStart = isSolid(w, t, neighbor(start, back));
    const anchoredEnd = isSolid(w, t, neighbor(end, dir));
    return {
        start,
        end,
        length,
        anchoredStart,
        anchoredEnd,
        valid: length <= AUTO.spanMax && anchoredStart && anchoredEnd
    };
}
function waterNear(t, cell, r) {
    const x = keyX(cell);
    const z = keyZ(cell);
    const inland = (cx, cz)=>inColumnBounds(cx, cz) && (t.material[columnIndex(cx, cz)] === MAT_RIVER || t.material[columnIndex(cx, cz)] === MAT_POND);
    for(let dz = -r; dz <= r; dz++)for(let dx = -r; dx <= r; dx++)if (groundAt(t, x + dx, z + dz) === 0 && !inland(x + dx, z + dz)) return true;
    return false;
}
export function explainAuto(w, t, cell) {
    if (keyY(cell) === 0 && groundAt(t, keyX(cell), keyZ(cell)) === 0) return {
        kind: 'dock',
        rule: 'K1'
    };
    if (spanAlong(w, t, cell, E)?.valid || spanAlong(w, t, cell, S)?.valid) return {
        kind: 'arch',
        rule: 'K2'
    };
    const run = freeRun(w, cell);
    if (run) {
        const over = above(run.top);
        if (run.length >= AUTO.lighthouseRun && (over === NO_CELL || !w.blocks.has(over)) && waterNear(t, cell, AUTO.lighthouseWater)) {
            return {
                kind: 'lighthouse',
                rule: 'K3'
            };
        }
        if (run.length >= AUTO.towerRun) return {
            kind: 'tower',
            rule: 'K4'
        };
    }
    return {
        kind: 'house',
        rule: 'K5'
    };
}
