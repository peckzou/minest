import { E, N, neighbor, NO_CELL, S, W } from '../../core/grid.js';
import { FACTS } from '../../style/facts.js';
import { defineFact } from './api.js';
import { BULKY, occupancy, SOLID } from './occupancy.fact.js';
export const alleys = defineFact('alleys', (f)=>{
    const occ = occupancy(f);
    const wallAt = (_f, c)=>c !== NO_CELL && occ.kind[c] && occ.flags[c] & BULKY ? occ.structure[c] : undefined;
    const standable = (c)=>{
        if (c === NO_CELL || occ.flags[c] & SOLID) return false;
        return c >> 14 > 0 && (occ.flags[c - (1 << 14)] & SOLID) !== 0;
    };
    const list = [];
    const byCell = new Map();
    const along = (c, axis)=>{
        if (!standable(c)) return false;
        const [a, b, c1, c2] = axis === 'x' ? [
            N,
            S,
            E,
            W
        ] : [
            E,
            W,
            N,
            S
        ];
        if (wallAt(f, neighbor(c, a)) === undefined || wallAt(f, neighbor(c, b)) === undefined) return false;
        return wallAt(f, neighbor(c, c1)) === undefined || wallAt(f, neighbor(c, c2)) === undefined;
    };
    const candidates = {
        x: [],
        z: []
    };
    const bulky = (c)=>c !== NO_CELL && (occ.flags[c] & BULKY) !== 0 && occ.kind[c] !== 0;
    for (const c of f.kinds.keys()){
        if (!bulky(c)) continue;
        const s1 = neighbor(c, S);
        if (s1 !== NO_CELL && !bulky(s1) && bulky(neighbor(s1, S))) candidates.x.push(s1);
        const e1 = neighbor(c, E);
        if (e1 !== NO_CELL && !bulky(e1) && bulky(neighbor(e1, E))) candidates.z.push(e1);
    }
    for (const axis of [
        'x',
        'z'
    ]){
        const fwd = axis === 'x' ? E : S;
        const back = axis === 'x' ? W : N;
        for (const c of candidates[axis].sort((a, b)=>a - b)){
            if (!along(c, axis) || along(neighbor(c, back), axis)) continue;
            const cells = [
                c
            ];
            for(let n = neighbor(c, fwd); n !== NO_CELL && along(n, axis); n = neighbor(n, fwd))cells.push(n);
            if (cells.length < FACTS.alleyMin) continue;
            const [a, b] = axis === 'x' ? [
                N,
                S
            ] : [
                W,
                E
            ];
            const side = (d)=>[
                    ...new Set(cells.map((x)=>wallAt(f, neighbor(x, d))))
                ].sort((p, q)=>p - q);
            const alley = {
                axis,
                cells,
                length: cells.length,
                sides: [
                    side(a),
                    side(b)
                ]
            };
            list.push(alley);
            for (const x of cells)if (!byCell.has(x)) byCell.set(x, alley);
        }
    }
    list.sort((a, b)=>a.cells[0] - b.cells[0] || (a.axis < b.axis ? -1 : 1));
    return {
        list,
        byCell
    };
});
