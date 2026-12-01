import { neighbor, NO_CELL } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { slot } from '../../resolve/engine/api.js';
import { DIRS, edgeBetween } from '../../resolve/facts/lib.js';
import { BULKY, occupancy } from '../../resolve/facts/occupancy.fact.js';
export function plotOf(f, cells, seed) {
    const set = new Set(cells);
    const occ = occupancy(f);
    const beyond = (cell, d)=>{
        const n = neighbor(cell, d);
        if (n !== NO_CELL && set.has(n) && !edgeBetween(f, cell, d)) return 'in';
        if (edgeBetween(f, cell, d)) return 'fence';
        if (n === NO_CELL) return 'other';
        const k = occ.kindAt(n);
        if (k === 'fence' || k === 'wall') return 'fence';
        if (k && occ.flags[n] & BULKY) return 'wall';
        const floor = f.world.floors.get(n);
        if (!k && (floor === 'path' || floor === 'plaza')) return 'street';
        return 'other';
    };
    return {
        cells,
        has: (c)=>set.has(c),
        beyond,
        shuffled: (salt)=>[
                ...cells
            ].sort((a, b)=>hash(seed, salt, a) - hash(seed, salt, b) || a - b)
    };
}
export function sidesWith(plot, cell, what) {
    return DIRS.filter((d)=>plot.beyond(cell, d) === what);
}
export function claimsOf(items) {
    return [
        ...new Set(items.filter((i)=>i.claim !== false).map((i)=>slot.floor(i.cell, i.pos)))
    ];
}
export function emit(out, items) {
    const ids = [];
    for (const i of items){
        const at = i.face === undefined ? {
            cell: i.cell,
            pos: i.pos
        } : {
            cell: i.cell,
            pos: i.pos,
            face: i.face
        };
        const id = out.prop({
            type: i.type,
            variant: i.variant,
            at,
            params: i.params
        });
        for(let s = 0; s < (i.seats ?? 0); s++)out.socket({
            type: 'seat',
            owner: id,
            name: `seat-${s}`,
            cell: i.cell,
            dir: i.face
        });
        for (const name of i.activities ?? [])out.socket({
            type: 'activity',
            owner: id,
            name,
            cell: i.cell,
            dir: i.face
        });
        ids.push(id);
    }
    return ids;
}
export function placer(free) {
    const items = [];
    const used = new Set();
    return {
        items,
        taken: (cell, pos)=>used.has(`${cell}:${pos}`),
        put (p) {
            const k = `${p.cell}:${p.pos}`;
            if (p.claim !== false) {
                if (used.has(k) || !free(p.cell, p.pos)) return false;
                used.add(k);
            }
            items.push(p);
            return true;
        }
    };
}
