import { above, DIR4_NAMES, edgeCells, neighbor, NO_CELL, opposite } from '../../core/grid.js';
import { slot } from '../../resolve/engine/api.js';
import { defineFact } from '../../resolve/facts/api.js';
import { DIRS, standable } from '../../resolve/facts/lib.js';
import { BULKY, occupancy } from '../../resolve/facts/occupancy.fact.js';
import { streets } from '../../resolve/facts/streets.fact.js';
import { bankWalls } from '../urban/bank-walls.fact.js';
export const POSITIONS = [
    'c',
    'n',
    'e',
    's',
    'w',
    'ne',
    'se',
    'sw',
    'nw'
];
const BIT = {
    c: 1,
    n: 2,
    e: 4,
    s: 8,
    w: 16,
    ne: 32,
    se: 64,
    sw: 128,
    nw: 256
};
export const edgePos = (d)=>DIR4_NAMES[d];
export function cornerPos(a, b) {
    const ns = a === 0 || b === 0 ? 'n' : 's';
    const ew = a === 1 || b === 1 ? 'e' : 'w';
    return `${ns}${ew}`;
}
export function cornerSides(pos) {
    if (pos.length !== 2) return null;
    return [
        pos[0] === 'n' ? 0 : 2,
        pos[1] === 'e' ? 1 : 3
    ];
}
export function cornersOn(d) {
    return d === 0 ? [
        'nw',
        'ne'
    ] : d === 2 ? [
        'sw',
        'se'
    ] : d === 1 ? [
        'ne',
        'se'
    ] : [
        'nw',
        'sw'
    ];
}
function landing(f, cell) {
    let c = cell;
    for(let k = 0; k < 3 && c >= 0; k++){
        if (standable(f, c)) return c;
        c -= 1 << 14;
    }
    return cell;
}
export const clearways = defineFact('clearways', (f)=>{
    const occ = occupancy(f);
    const blocked = new Map();
    const block = (cell, ...pos)=>{
        if (cell === NO_CELL || cell < 0) return;
        let m = blocked.get(cell) ?? 0;
        for (const p of pos)m |= BIT[p];
        blocked.set(cell, m);
    };
    const doorFronts = new Map();
    const stairEnds = new Map();
    const note = (m, cell, d)=>{
        const list = m.get(cell);
        if (list) {
            if (!list.includes(d)) list.push(d);
        } else m.set(cell, [
            d
        ]);
    };
    for (const street of streets(f).list){
        for (const cell of street.cells){
            block(cell, 'c');
            for (const l of street.links.get(cell) ?? [])block(cell, edgePos(l.dir));
        }
    }
    const shape = f.shape;
    for (const ft of shape.features){
        switch(ft.type){
            case 'door':
                {
                    if (ft.cell === undefined || ft.dir === undefined) break;
                    const out = neighbor(ft.cell, ft.dir);
                    if (out === NO_CELL) break;
                    const front = landing(f, out);
                    const side = opposite(ft.dir);
                    block(front, 'c', edgePos(side), ...cornersOn(side), edgePos(ft.dir));
                    note(doorFronts, front, side);
                    break;
                }
            case 'trail':
                {
                    if (ft.cell === undefined) break;
                    block(ft.cell, 'c');
                    if (ft.dir !== undefined) {
                        const d = ft.dir;
                        block(ft.cell, edgePos(d), edgePos(opposite(d)));
                        const on = neighbor(ft.cell, d);
                        if (on !== NO_CELL && f.world.floors.has(on)) block(on, 'c', edgePos(opposite(d)));
                    }
                    break;
                }
            case 'floor-link':
                {
                    if (ft.cell !== undefined && ft.dir !== undefined) block(ft.cell, 'c', edgePos(ft.dir));
                    break;
                }
            case 'gate':
                {
                    if (ft.edge !== undefined) {
                        const [a, b] = edgeCells(ft.edge);
                        const side = ft.edge % 2 === 0 ? 1 : 2;
                        block(a, 'c', edgePos(side));
                        block(b, 'c', edgePos(opposite(side)));
                    } else if (ft.cell !== undefined) {
                        for (const d of DIRS){
                            const n = neighbor(ft.cell, d);
                            if (n !== NO_CELL) block(n, 'c', edgePos(opposite(d)));
                        }
                    }
                    break;
                }
            case 'terrain-steps':
            case 'broad-steps':
            case 'ramp':
            case 'quay-stair':
                {
                    if (ft.cell === undefined || ft.dir === undefined) break;
                    const d = ft.dir;
                    block(ft.cell, 'c', edgePos(d));
                    const out = neighbor(ft.cell, d);
                    if (out === NO_CELL) break;
                    for (const c of [
                        out,
                        above(out),
                        landing(f, out)
                    ]){
                        if (c === NO_CELL) continue;
                        block(c, 'c', edgePos(opposite(d)));
                        note(stairEnds, c, opposite(d));
                    }
                    break;
                }
            default:
                break;
        }
    }
    for (const [cell, kind] of f.kinds){
        if (kind !== 'stairs') continue;
        const rot = (f.world.blocks.get(cell)?.rot ?? 0) & 3;
        const foot = neighbor(cell, opposite(rot));
        if (foot !== NO_CELL && f.kinds.get(foot) !== 'stairs') {
            block(foot, 'c', edgePos(rot), edgePos(opposite(rot)));
            note(stairEnds, foot, rot);
        }
        const up = above(cell);
        const head = up === NO_CELL ? NO_CELL : neighbor(up, rot);
        if (head !== NO_CELL && f.kinds.get(head) !== 'stairs') {
            block(head, 'c', edgePos(opposite(rot)), edgePos(rot));
            note(stairEnds, head, opposite(rot));
        }
    }
    const reserved = new Map();
    for (const w of bankWalls(f).list){
        reserved.set(w.low, (reserved.get(w.low) ?? 0) | BIT[edgePos(w.dir)] | BIT[cornersOn(w.dir)[0]] | BIT[cornersOn(w.dir)[1]]);
    }
    const low = new Map();
    for (const s of shape.sockets){
        if (s.type !== 'awning-mount' && s.type !== 'sign-bracket' || s.dir === undefined) continue;
        const out = neighbor(s.cell, s.dir);
        if (out === NO_CELL) continue;
        const side = opposite(s.dir);
        const mask = BIT[edgePos(side)] | BIT[cornersOn(side)[0]] | BIT[cornersOn(side)[1]];
        for (const c of [
            out,
            landing(f, out)
        ])low.set(c, (low.get(c) ?? 0) | mask);
    }
    const walked = (cell, pos)=>((blocked.get(cell) ?? 0) & BIT[pos]) !== 0;
    const claims = shape.claims;
    return {
        walked,
        headroom: (cell, pos)=>((low.get(cell) ?? 0) & BIT[pos]) === 0,
        againstWall (cell, pos) {
            const sides = pos === 'c' ? [] : cornerSides(pos) ?? [
                DIR4_NAMES.indexOf(pos)
            ];
            return sides.some((d)=>{
                const n = neighbor(cell, d);
                return n !== NO_CELL && (occ.flags[n] & BULKY) !== 0 && occ.kind[n] !== 0;
            });
        },
        doorFronts,
        stairEnds,
        free (cell, pos) {
            if (cell === NO_CELL || cell < 0) return false;
            if (f.kinds.has(cell) || !standable(f, cell)) return false;
            if (walked(cell, pos) || (reserved.get(cell) ?? 0) & BIT[pos]) return false;
            return !claims.has(slot.floor(cell, pos));
        }
    };
});
