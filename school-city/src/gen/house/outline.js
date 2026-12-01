import { neighbor, NO_CELL, turn } from '../../core/grid.js';
export const leftOf = (d)=>turn(d, 1);
export const rightOf = (d)=>turn(d, -1);
function endTurn(has, cell, dir, lateral) {
    const n = neighbor(cell, lateral);
    if (n === NO_CELL || !has(n)) return 1;
    const diag = neighbor(n, dir);
    return diag !== NO_CELL && has(diag) ? -1 : 0;
}
export function wallEdge(has, cell, dir) {
    return {
        cell,
        dir,
        left: endTurn(has, cell, dir, leftOf(dir)),
        right: endTurn(has, cell, dir, rightOf(dir))
    };
}
export function outlineEdges(cells, has) {
    const out = [];
    for (const cell of cells){
        for(let d = 0; d < 4; d = d + 1){
            const n = neighbor(cell, d);
            if (n !== NO_CELL && has(n)) continue;
            out.push(wallEdge(has, cell, d));
        }
    }
    return out;
}
export const leftX = (e, inset)=>-0.5 + inset * e.left;
export const rightX = (e, inset)=>0.5 - inset * e.right;
export function wallFace(b, e, inset, y0, y1) {
    const xl = leftX(e, inset), xr = rightX(e, inset);
    b.quad([
        xl,
        y0,
        -inset
    ], [
        xr,
        y0,
        -inset
    ], [
        xr,
        y1,
        -inset
    ], [
        xl,
        y1,
        -inset
    ]);
}
export function band(b, edge, outer, back, y0, y1, o = {}) {
    const e = {
        ...edge,
        left: o.left ?? edge.left,
        right: o.right ?? edge.right
    };
    const xl = leftX(e, outer), xr = rightX(e, outer);
    const bl = leftX(e, back), br = rightX(e, back);
    b.quad([
        xl,
        y0,
        -outer
    ], [
        xr,
        y0,
        -outer
    ], [
        xr,
        y1,
        -outer
    ], [
        xl,
        y1,
        -outer
    ]);
    if (!o.noTop) b.quad([
        xl,
        y1,
        -outer
    ], [
        xr,
        y1,
        -outer
    ], [
        br,
        y1,
        -back
    ], [
        bl,
        y1,
        -back
    ]);
    if (o.inner) b.quad([
        br,
        y0,
        -back
    ], [
        bl,
        y0,
        -back
    ], [
        bl,
        y1,
        -back
    ], [
        br,
        y1,
        -back
    ]);
    if (o.capLeft) b.quad([
        bl,
        y0,
        -back
    ], [
        xl,
        y0,
        -outer
    ], [
        xl,
        y1,
        -outer
    ], [
        bl,
        y1,
        -back
    ]);
    if (o.capRight) b.quad([
        xr,
        y0,
        -outer
    ], [
        br,
        y0,
        -back
    ], [
        br,
        y1,
        -back
    ], [
        xr,
        y1,
        -outer
    ]);
}
