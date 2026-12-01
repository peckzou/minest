import { phrase } from '../core/phrase.js';
import { columnIndex, edgeCells, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_X, SIZE_Y, SIZE_Z } from '../core/grid.js';
import { KINDS, placedInfo } from '../core/kinds.js';
import { baseOf, editsWith, islandOf, LAND_MAX, landEditable } from '../terrain/land.js';
const N = SIZE_X * SIZE_Z;
const STEP = 1 << 14;
const yes = {
    ok: true
};
const blockIn = (w, x, y, z)=>y >= 0 && y < SIZE_Y ? w.blocks.get(key(x, y, z)) : undefined;
function columnsOf(e) {
    if (!Array.isArray(e.up) || !Array.isArray(e.down)) return null;
    const out = new Map();
    for (const [list, dy] of [
        [
            e.up,
            1
        ],
        [
            e.down,
            -1
        ]
    ]){
        for (const c of list){
            if (typeof c !== 'number' || !Number.isInteger(c) || c < 0 || c >= N || out.has(c)) return null;
            out.set(c, dy);
        }
    }
    return out;
}
function columnVerdict(w, t, col, dy) {
    const x = col % SIZE_X, z = col / SIZE_X | 0;
    if (!inColumnBounds(x, z) || !landEditable(x, z)) return phrase('the outer five columns of the map stay sea');
    const h = t.height[col];
    let top = h;
    while(top < SIZE_Y && blockIn(w, x, top, z))top++;
    if (dy < 0) {
        if (h === 0) return phrase('this is water already');
        return {
            col,
            x,
            z,
            dy,
            h,
            top
        };
    }
    if (h >= LAND_MAX) return phrase('the land can rise no higher');
    if (h === 0) {
        const onWater = blockIn(w, x, 0, z);
        if (onWater && (onWater.kind === 'dock' || onWater.kind === 'arch')) return phrase('a dock or a bridge stands on this water');
    }
    if (top >= SIZE_Y) return phrase('it would push something past the top of the world');
    const lying = w.floors.has(key(x, top, z)) || edgesAt(w, x, top, z).length > 0;
    if (lying && top + 1 >= SIZE_Y) return phrase('it would push something past the top of the world');
    if (lying && blockIn(w, x, top + 1, z)) return phrase('something above is in the way');
    return {
        col,
        x,
        z,
        dy,
        h,
        top
    };
}
function edgesAt(w, x, y, z) {
    if (w.edges.size === 0) return [];
    const out = [];
    const c = key(x, y, z);
    const tryEdge = (e)=>{
        if (w.edges.has(e)) out.push(e);
    };
    tryEdge(c * 2);
    tryEdge(c * 2 + 1);
    if (x > 0) tryEdge(key(x - 1, y, z) * 2);
    if (z > 0) tryEdge(key(x, y, z - 1) * 2 + 1);
    return out;
}
const isSolidIn = (w, t, c)=>{
    if (c === NO_CELL) return false;
    if (keyY(c) < t.height[columnIndex(keyX(c), keyZ(c))]) return true;
    const b = w.blocks.get(c);
    return b !== undefined && placedInfo(b.kind).solid;
};
const onTop = (w, t, c)=>{
    const y = keyY(c);
    const h = t.height[columnIndex(keyX(c), keyZ(c))];
    if (y < h) return false;
    if (y === h) return h > 0;
    return isSolidIn(w, t, c - STEP);
};
const standable = (w, t, c)=>{
    if (!onTop(w, t, c)) return false;
    const b = w.blocks.get(c);
    return b === undefined || !placedInfo(b.kind).solid;
};
function simulate(w, t, cols) {
    const blame = new Map();
    const carried = (c)=>{
        const col = cols.get(columnIndex(keyX(c), keyZ(c)));
        if (!col) return undefined;
        const y = keyY(c);
        return y >= col.h && y <= col.top ? col : undefined;
    };
    const blocks = new Map();
    const movedBlocks = [];
    for (const [c, b] of w.blocks){
        const col = carried(c);
        if (!col) blocks.set(c, b);
        else {
            blocks.set(c + col.dy * STEP, b);
            movedBlocks.push(c + col.dy * STEP);
        }
    }
    const floors = new Map();
    for (const [c, f] of w.floors){
        const col = carried(c);
        floors.set(col ? c + col.dy * STEP : c, f);
    }
    const edges = new Map();
    const shifts = [];
    for (const [e, k] of w.edges){
        const [a, b] = edgeCells(e);
        const ca = carried(a), cb = b === NO_CELL ? undefined : carried(b);
        let dy = 0;
        if (ca && cb) dy = ca.dy === cb.dy || standable(w, t, a) ? ca.dy : cb.dy;
        else if (ca) dy = b !== NO_CELL && standable(w, t, b) ? 0 : ca.dy;
        else if (cb) dy = standable(w, t, a) ? 0 : cb.dy;
        shifts.push([
            e,
            dy,
            k
        ]);
    }
    for (const [e, dy, k] of shifts)if (dy === 0) edges.set(e, k);
    for (const [e, dy, k] of shifts){
        if (dy === 0) continue;
        const to = e + dy * STEP * 2;
        if (edges.has(to)) {
            const [a, b] = edgeCells(e);
            const owner = carried(a) ?? (b === NO_CELL ? undefined : carried(b));
            if (owner) blame.set(owner.col, phrase('something beside it is in the way'));
            continue;
        }
        edges.set(to, k);
    }
    const heights = new Map();
    for (const col of cols.values())heights.set(col.col, col.h + col.dy);
    const base = baseOf(t);
    const terrainEdits = editsWith(base, w.terrainEdits, heights);
    const next = {
        ...w,
        blocks,
        floors,
        edges
    };
    if (terrainEdits) next.terrainEdits = terrainEdits;
    else delete next.terrainEdits;
    const nt = islandOf(next, base);
    const blameCell = (c, why)=>{
        const col = cols.get(columnIndex(keyX(c), keyZ(c)));
        if (col && !blame.has(col.col)) blame.set(col.col, why);
    };
    for (const c of movedBlocks){
        const b = blocks.get(c);
        const info = placedInfo(b.kind);
        if (info.waterOnly) {
            if (!(keyY(c) === 0 && nt.height[columnIndex(keyX(c), keyZ(c))] === 0)) blameCell(c, phrase('a dock stays on the water'));
            continue;
        }
        if (!info.needsWalkableTop) continue;
        const under = blocks.get(c - STEP);
        if (b.kind === 'windmill' && under?.kind === 'windmill') continue;
        if (!onTop(next, nt, c)) blameCell(c, `the ${b.kind} there needs dry ground`);
    }
    for (const col of cols.values()){
        for(let y = Math.max(0, col.h + col.dy); y <= Math.min(SIZE_Y - 1, col.top + 1); y++){
            const c = key(col.x, y, col.z);
            const f = floors.get(c);
            if (f === undefined) continue;
            const b = blocks.get(c);
            if (!onTop(next, nt, c)) blameCell(c, `the ${f} there needs dry ground`);
            else if (b && !(b.kind === 'arch' ? isSolidIn(next, nt, c - STEP) : b.kind !== 'auto' && KINDS[b.kind].keepsFloor)) blameCell(c, phrase('something above is in the way'));
        }
    }
    for (const [e, k] of edges){
        const [a, b] = edgeCells(e);
        const ca = cols.get(columnIndex(keyX(a), keyZ(a)));
        const cb = b === NO_CELL ? undefined : cols.get(columnIndex(keyX(b), keyZ(b)));
        if (!ca && !cb) continue;
        if (standable(next, nt, a) || b !== NO_CELL && standable(next, nt, b)) continue;
        blameCell(ca ? a : b, `the ${k} there needs dry ground`);
    }
    return {
        world: next,
        terrain: nt,
        blame
    };
}
let memo = null;
export function shapeLand(w, t, e) {
    if (memo && memo.w === w && memo.t === t && memo.e === e) return memo.r;
    const r = work(w, islandOf(w, t), e);
    memo = {
        w,
        t,
        e,
        r
    };
    return r;
}
function work(w, t, e) {
    const wanted = columnsOf(e);
    if (!wanted) return phrase('that edit could not be read');
    if (wanted.size === 0) return phrase('no ground to shape');
    const refused = new Map();
    const cols = new Map();
    for (const [col, dy] of wanted){
        const v = columnVerdict(w, t, col, dy);
        if (typeof v === 'string') refused.set(col, v);
        else cols.set(col, v);
    }
    for(let round = 0; cols.size > 0 && round < 8; round++){
        const sim = simulate(w, t, cols);
        if (sim.blame.size === 0) {
            const moved = new Map();
            for (const c of cols.values())moved.set(c.col, c.dy);
            return {
                world: sim.world,
                moved,
                refused
            };
        }
        for (const [col, why] of sim.blame){
            cols.delete(col);
            refused.set(col, why);
        }
    }
    return {
        world: w,
        moved: new Map(),
        refused
    };
}
export function canShapeLand(w, t, e) {
    const r = shapeLand(w, t, e);
    if (typeof r === 'string') return {
        ok: false,
        reason: r
    };
    if (r.moved.size > 0) return yes;
    const first = [
        ...e.up,
        ...e.down
    ].find((c)=>r.refused.has(c));
    return {
        ok: false,
        reason: first !== undefined && r.refused.get(first) || phrase('the ground cannot move here')
    };
}
