import { below, columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, turn } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { STAIRS } from '../../style/edges.js';
export const DIRS = [
    0,
    1,
    2,
    3
];
export function groundAt(t, x, z) {
    return inColumnBounds(x, z) ? t.terrain.height[columnIndex(x, z)] : 0;
}
export function blocked(t, cell) {
    if (cell === NO_CELL) return false;
    if (keyY(cell) < groundAt(t, keyX(cell), keyZ(cell))) return true;
    const k = t.kinds.get(cell);
    return k !== undefined && (KINDS[k].solid || KINDS[k].building);
}
export function firm(t, cell) {
    if (cell === NO_CELL) return false;
    if (keyY(cell) < groundAt(t, keyX(cell), keyZ(cell))) return true;
    const k = t.kinds.get(cell);
    return k !== undefined && KINDS[k].solid;
}
export function standable(t, cell) {
    if (cell === NO_CELL || firm(t, cell)) return false;
    const under = below(cell);
    return under !== NO_CELL && firm(t, under);
}
export function surfaceBelow(t, x, z, y) {
    if (!inColumnBounds(x, z)) return 0;
    if (firm(t, key(x, y, z))) return 'wall';
    for(let s = y - 1; s >= 0; s--)if (firm(t, key(x, s, z))) return s + 1;
    return 0;
}
export function fenceRoleOn(under) {
    if (under === 'dock' || under === 'arch') return 'rope-fence';
    if (under === 'house' || under === 'tower' || under === 'lighthouse') return 'iron-railing';
    if (under === 'marble' || under === 'pillar') return 'stone-balustrade';
    return 'picket-fence';
}
export const FENCE_ROLE_ORDER = [
    'rope-fence',
    'iron-railing',
    'stone-balustrade',
    'picket-fence'
];
export const RAIL_OF = {
    'picket-fence': 'picket',
    'rope-fence': 'rope',
    'iron-railing': 'iron',
    'stone-balustrade': 'balustrade'
};
export const ROLE_OF_RAIL = {
    picket: 'picket-fence',
    rope: 'rope-fence',
    iron: 'iron-railing',
    balustrade: 'stone-balustrade'
};
export function railVariantAt(t, cell) {
    const under = below(cell);
    return RAIL_OF[fenceRoleOn(under === NO_CELL ? undefined : t.kinds.get(under))];
}
export function joinedArms(t, cell, kind) {
    const out = [];
    for (const d of DIRS){
        const n = neighbor(cell, d);
        if (n !== NO_CELL && t.kinds.get(n) === kind) out.push({
            dir: d,
            kind: 'run'
        });
        else {
            const e = edgeOf(cell, d);
            if (e !== NO_CELL && t.world.edges.get(e) === kind) out.push({
                dir: d,
                kind: 'edge'
            });
        }
    }
    return out;
}
export function cellArms(t, cell, kind, passage) {
    const joined = joinedArms(t, cell, kind);
    const isBlocked = (d)=>blocked(t, neighbor(cell, d));
    if (passage !== undefined) {
        const out = [];
        for (const d of [
            turn(passage, 1),
            turn(passage, 3)
        ]){
            const j = joined.find((a)=>a.dir === d);
            if (j) out.push(j);
            else if (isBlocked(d)) out.push({
                dir: d,
                kind: 'butt'
            });
        }
        return out.sort((a, b)=>a.dir - b.dir);
    }
    if (joined.length >= 2) return joined;
    const fill = (d)=>({
            dir: d,
            kind: isBlocked(d) ? 'butt' : 'stub'
        });
    if (joined.length === 1) return [
        joined[0],
        fill(opposite(joined[0].dir))
    ].sort((a, b)=>a.dir - b.dir);
    const ns = (isBlocked(0) ? 1 : 0) + (isBlocked(2) ? 1 : 0);
    const ew = (isBlocked(1) ? 1 : 0) + (isBlocked(3) ? 1 : 0);
    return ns > ew ? [
        fill(0),
        fill(2)
    ] : [
        fill(1),
        fill(3)
    ];
}
export function edgeLine(e) {
    const cell = e >> 1;
    const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
    return e & 1 ? {
        y,
        axis: 'x',
        ends: [
            [
                x,
                z + 1
            ],
            [
                x + 1,
                z + 1
            ]
        ]
    } : {
        y,
        axis: 'z',
        ends: [
            [
                x + 1,
                z
            ],
            [
                x + 1,
                z + 1
            ]
        ]
    };
}
export function edgesAtCorner(cx, cz, y) {
    const out = [];
    const add = (x, z, side)=>{
        if (inColumnBounds(x, z)) out.push(key(x, y, z) * 2 + side);
    };
    add(cx - 1, cz - 1, 0);
    add(cx - 1, cz, 0);
    add(cx - 1, cz - 1, 1);
    add(cx, cz - 1, 1);
    return out;
}
export function cellsBeyond(e, end) {
    const line = edgeLine(e);
    const [px, pz] = line.ends[end];
    const at = (x, z)=>inColumnBounds(x, z) ? key(x, line.y, z) : NO_CELL;
    if (line.axis === 'z') {
        const zc = end === 0 ? pz - 1 : pz;
        return [
            at(px - 1, zc),
            at(px, zc)
        ];
    }
    const xc = end === 0 ? px - 1 : px;
    return [
        at(xc, pz - 1),
        at(xc, pz)
    ];
}
export function edgeEndIsFree(t, e, end, kind) {
    const line = edgeLine(e);
    const [px, pz] = line.ends[end];
    return !edgesAtCorner(px, pz, line.y).some((o)=>o !== e && t.world.edges.get(o) === kind);
}
export function flightSteps(t, cells) {
    const out = new Map();
    if (cells.length === 0) return out;
    const set = new Set(cells);
    const rot = t.world.blocks.get(cells[0])?.rot ?? 0;
    const sides = [
        turn(rot, 1),
        turn(rot, 3)
    ];
    const rowOf = new Map();
    for (const c of cells){
        if (rowOf.has(c)) continue;
        const row = [
            c
        ];
        rowOf.set(c, row);
        for(let i = 0; i < row.length; i++){
            for (const d of sides){
                const n = neighbor(row[i], d);
                if (n !== NO_CELL && set.has(n) && !rowOf.has(n)) {
                    rowOf.set(n, row);
                    row.push(n);
                }
            }
        }
    }
    const before = (c)=>{
        const back = neighbor(c, opposite(rot));
        const p = back === NO_CELL ? NO_CELL : below(back);
        return p !== NO_CELL && set.has(p) ? p : NO_CELL;
    };
    const stepOf = new Map();
    const visit = (row)=>{
        const hit = stepOf.get(row);
        if (hit !== undefined) return hit;
        stepOf.set(row, 0);
        let k = 0;
        for (const c of row){
            const p = before(c);
            if (p !== NO_CELL) k = Math.max(k, visit(rowOf.get(p)) + 1);
        }
        stepOf.set(row, k);
        return k;
    };
    for (const c of cells)out.set(c, visit(rowOf.get(c)));
    return out;
}
export function isLanding(step) {
    return step > 0 && step % Math.max(1, Math.round(STAIRS.landingEvery)) === 0;
}
