import { neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { plazas } from '../../resolve/facts/plazas.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { usableDoors } from '../../resolve/nav.js';
import { steps } from './people.lib.js';
export function doorPlace(nav, structure) {
    const d = usableDoors(nav, structure).find((x)=>x.dir !== undefined);
    if (!d) return null;
    return {
        cell: nav.nodes[d.node].cell,
        dir: opposite(d.dir),
        structure
    };
}
export function stallPlace(ctx, nav, structure) {
    const s = ctx.facts.structures.get(structure);
    const tags = ctx.plan.tags.get(structure);
    if (!s) return null;
    const front = [
        'front:n',
        'front:e',
        'front:s',
        'front:w'
    ].findIndex((t)=>tags?.has(t));
    if (front < 0) return null;
    const cell = neighbor(s.cells[0], front);
    if (cell === NO_CELL || !nav.nodeAt.has(cell)) return null;
    return {
        cell,
        dir: opposite(front),
        structure
    };
}
export function besidePlaces(nav, cells, structure, n) {
    const out = [];
    for (const c of cells){
        for(let d = 0; d < 4; d = d + 1){
            const at = neighbor(c, d);
            if (at === NO_CELL || !nav.nodeAt.has(at) || cells.includes(at) || out.some((o)=>o.cell === at)) continue;
            out.push({
                cell: at,
                dir: opposite(d),
                structure
            });
        }
    }
    out.sort((a, b)=>a.cell - b.cell);
    return out.slice(0, n);
}
export function heartOf(ctx) {
    const square = [
        ...plazas(ctx.facts).list
    ].sort((a, b)=>b.area - a.area || a.id - b.id)[0];
    if (square) return square.cells[square.cells.length >> 1];
    const street = [
        ...streets(ctx.facts).list
    ].sort((a, b)=>b.length - a.length || a.id - b.id)[0];
    return street ? street.cells[street.cells.length >> 1] : null;
}
export function joined(nav, a, b) {
    const na = nav.nodeAt.get(a), nb = nav.nodeAt.get(b);
    return na !== undefined && nb !== undefined && nav.part[na] === nav.part[nb];
}
export function byNearness(from, list) {
    return list.sort((a, b)=>steps(a.cell, from) - steps(b.cell, from) || a.cell - b.cell);
}
