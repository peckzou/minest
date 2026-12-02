import { edgeCells, inBounds, key, KEY_LEVEL, KEY_LEVEL_SHIFT, keyX, keyY, keyZ, NO_CELL, SIZE_X, SIZE_Y } from '../core/grid.js';
import { EDGE_KINDS, FLOOR_KINDS, PALETTE_SIZE } from '../core/kinds.js';
import { isHouseStyle } from '../style/houses.js';
import { LAND_MAX, landEditable } from '../terrain/land.js';
import { isRuin, savedRuin } from './damage.js';
import { RangeDecoder, RangeEncoder, sint, SINT_CONTEXTS, sym, uint, UINT_CONTEXTS } from './rangecoder.js';
export class Bad extends Error {
    otherVersion;
    constructor(otherVersion){
        super(otherVersion ? 'other version' : 'damaged'), this.otherVersion = otherVersion;
    }
}
const damaged = ()=>{
    throw new Bad(false);
};
export const SECTION_LAND = 1 << 0;
export const SECTION_RUINS = 1 << 1;
export const SECTION_TALL = 1 << 3;
const KNOWN_SECTIONS = SECTION_LAND | SECTION_RUINS | SECTION_TALL;
export const LOW = 32;
export const PLACED = [
    'auto',
    'house',
    'tower',
    'lighthouse',
    'arch',
    'dock',
    'marble',
    'pillar',
    'stairs',
    'windmill',
    'tree',
    'fountain',
    'stall',
    'fence',
    'wall'
];
const KIND_BITS = 4;
const FLOOR_BITS = 3;
const EDGE_BITS = 2;
const N = SIZE_X;
let size = 0;
const take = (n)=>{
    const at = size;
    size += n;
    return at;
};
const SYM_KIND = 1 << KIND_BITS;
const SYM_FLOOR = 1 << FLOOR_BITS;
const SYM_EDGE = 1 << EDGE_BITS;
const C = {
    gen: take(1),
    blocks: take(UINT_CONTEXTS),
    gap: take(UINT_CONTEXTS),
    above: take(2),
    follow: take(2),
    same: take(2),
    dy: take(2 * SINT_CONTEXTS),
    dx: take(2 * SINT_CONTEXTS),
    dz: take(4 * SINT_CONTEXTS),
    kind: take(32 * SYM_KIND),
    color: take(32 * 8),
    rot: take(4),
    styled: take(4),
    style: take(8),
    nextSeq: take(UINT_CONTEXTS),
    floorHas: take(16),
    floorKind: take(9 * 9 * SYM_FLOOR),
    floorY: take(2 * SINT_CONTEXTS),
    floorStep: take(UINT_CONTEXTS),
    floorMore: take(1),
    edges: take(UINT_CONTEXTS),
    edgeGap: take(UINT_CONTEXTS),
    edgeKind: take(SYM_EDGE * SYM_EDGE),
    sections: take(UINT_CONTEXTS),
    landHas: take(8),
    landHeight: take(16),
    landStep: take(SINT_CONTEXTS),
    ruined: take(4),
    ruinSame: take(1),
    ruin: take(1024),
    tallBlocks: take(UINT_CONTEXTS),
    tallRuined: take(1),
    tallFloors: take(1),
    tallEdges: take(UINT_CONTEXTS)
};
const CONTEXTS = size;
const moveKey = (dx, dy, dz)=>dx + 256 << 18 | dy + 256 << 9 | dz + 256;
const unMove = (m)=>[
        (m >> 18) - 256,
        (m >> 9 & 511) - 256,
        (m & 511) - 256
    ];
function walk(c, src, moreFlags = 0) {
    const enc = src !== null;
    const terrainGen = c.bit(C.gen, src?.terrainGen === 2 ? 1 : 0) ? 2 : 1;
    const all = src ? [
        ...src.blocks
    ].sort((a, b)=>a[1].seq - b[1].seq) : [];
    const list = all.filter(([cell])=>keyY(cell) < LOW);
    const highList = all.filter(([cell])=>keyY(cell) >= LOW);
    const allFloors = src ? [
        ...src.floors
    ].sort((a, b)=>a[0] - b[0]) : [];
    const allEdges = src ? [
        ...src.edges.keys()
    ].sort((a, b)=>a - b) : [];
    const edgeLow = (e)=>keyY(e >> 1) < LOW;
    const blocks = new Map();
    const order = [];
    const indexOf = new Map();
    const kinds = [];
    const colors = [];
    let px = 0, py = 0, pz = 0, pdx = 0, pdy = 0, pdz = 0;
    let pseq = 0, pk = 0, pc = 0, pstyled = 0, ptr = -1, lastHit = 0, lastFollow = 0;
    const followed = new Map();
    const codeBlock = (tcell, tb, lo, hi)=>{
        const i = order.length;
        const tx = keyX(tcell), ty = keyY(tcell), tz = keyZ(tcell);
        const seq = pseq + 1 + uint(c, C.gap, tb ? tb.seq - pseq - 1 : 0);
        let x, y, z;
        let placed = false;
        if (ptr >= 0 && ptr + 1 < i) {
            const q = order[ptr + 1];
            const qx = keyX(q), qy = keyY(q) + 1, qz = keyZ(q);
            lastHit = c.bit(C.above + lastHit, enc && tx === qx && ty === qy && tz === qz ? 1 : 0);
            if (lastHit) {
                [x, y, z] = [
                    qx,
                    qy,
                    qz
                ];
                placed = true;
            }
        }
        const lastMove = moveKey(pdx, pdy, pdz);
        const follow = followed.get(lastMove);
        if (!placed && follow !== undefined && follow !== lastMove) {
            const [fx, fy, fz] = unMove(follow);
            lastFollow = c.bit(C.follow + lastFollow, enc && tx - px === fx && ty - py === fy && tz - pz === fz ? 1 : 0);
            if (lastFollow) {
                [x, y, z] = [
                    px + fx,
                    py + fy,
                    pz + fz
                ];
                placed = true;
            }
        }
        if (!placed) {
            if (c.bit(C.same + lastHit, enc && tx - px === pdx && ty - py === pdy && tz - pz === pdz ? 1 : 0)) [x, y, z] = [
                px + pdx,
                py + pdy,
                pz + pdz
            ];
            else {
                const dy = sint(c, C.dy + (pdy !== 0 ? SINT_CONTEXTS : 0), ty - py);
                const dx = sint(c, C.dx + (dy !== 0 ? SINT_CONTEXTS : 0), tx - px);
                const dz = sint(c, C.dz + ((dy !== 0 ? 2 : 0) + (dx !== 0 ? 1 : 0)) * SINT_CONTEXTS, tz - pz);
                [x, y, z] = [
                    px + dx,
                    py + dy,
                    pz + dz
                ];
            }
        }
        if (!inBounds(x, y, z) || y < lo || y >= hi) damaged();
        const cell = key(x, y, z);
        if (blocks.has(cell)) damaged();
        [pdx, pdy, pdz] = [
            x - px,
            y - py,
            z - pz
        ];
        followed.set(lastMove, moveKey(pdx, pdy, pdz));
        [px, py, pz] = [
            x,
            y,
            z
        ];
        const below = y > 0 ? indexOf.get(key(x, y - 1, z)) : undefined;
        const k = sym(c, C.kind + (below !== undefined ? 16 + kinds[below] : pk) * SYM_KIND, tb ? PLACED.indexOf(tb.kind) : 0, KIND_BITS);
        const kind = PLACED[k];
        if (kind === undefined) damaged();
        const cctx = below !== undefined && kinds[below] === k ? colors[below] : k === pk ? 8 + pc : 16 + k;
        const color = sym(c, C.color + cctx * 8, tb ? tb.color : 0, 3);
        if (color >= PALETTE_SIZE) damaged();
        const rot = kind === 'stairs' ? sym(c, C.rot, tb ? tb.rot : 0, 2) : 0;
        const styled = c.bit(C.styled + (kind === 'house' ? 2 : 0) + pstyled, tb?.style ? 1 : 0);
        const block = {
            kind: kind,
            color,
            rot,
            seq
        };
        if (styled) {
            const style = sym(c, C.style, tb ? tb.style : 0, 3);
            if (style === 0 || !isHouseStyle(style)) damaged();
            block.style = style;
        }
        blocks.set(cell, block);
        indexOf.set(cell, i);
        order.push(cell);
        kinds.push(k);
        colors.push(color);
        [pseq, pk, pc, pstyled] = [
            seq,
            k,
            color,
            styled
        ];
        ptr = below ?? -1;
    };
    const n = uint(c, C.blocks, list.length);
    if (n > N * N * LOW) damaged();
    for(let i = 0; i < n; i++){
        const [tcell, tb] = enc ? list[i] : [
            0,
            null
        ];
        codeBlock(tcell, tb, 0, LOW);
    }
    const nextSeq = pseq + 1 + uint(c, C.nextSeq, src ? src.nextSeq - pseq - 1 : 0);
    const codeFloors = (have, lo, hi, first)=>{
        const byColumn = new Map();
        for (const [cell, f] of have){
            const col = keyX(cell) + keyZ(cell) * N;
            const at = byColumn.get(col) ?? [];
            at.push([
                keyY(cell),
                FLOOR_KINDS.indexOf(f)
            ]);
            byColumn.set(col, at);
        }
        const firstY = new Int8Array(N * N).fill(-1);
        const firstKind = new Int8Array(N * N).fill(-1);
        const out = [];
        let lastY = first;
        for(let z = 0; z < N; z++){
            for(let x = 0; x < N; x++){
                const col = x + z * N;
                const w = x > 0 ? col - 1 : -1;
                const nn = z > 0 ? col - N : -1;
                const nw = x > 0 && z > 0 ? col - N - 1 : -1;
                const ne = x < N - 1 && z > 0 ? col - N + 1 : -1;
                const has = (i)=>i >= 0 && firstKind[i] >= 0 ? 1 : 0;
                const here = byColumn.get(col);
                if (!c.bit(C.floorHas + has(w) + 2 * has(nn) + 4 * has(nw) + 8 * has(ne), here ? 1 : 0)) continue;
                const kctx = (w >= 0 ? firstKind[w] + 1 : 0) * 9 + (nn >= 0 ? firstKind[nn] + 1 : 0);
                let prevY = -1;
                for(let j = 0;; j++){
                    if (j >= hi - lo) damaged();
                    const [ty, tk] = here?.[j] ?? [
                        0,
                        0
                    ];
                    const k = sym(c, C.floorKind + kctx * SYM_FLOOR, tk, FLOOR_BITS);
                    const kind = FLOOR_KINDS[k];
                    if (kind === undefined) damaged();
                    let y;
                    if (j === 0) {
                        const from = has(w) ? firstY[w] : has(nn) ? firstY[nn] : -1;
                        const pred = from >= 0 ? from : lastY;
                        y = pred + sint(c, C.floorY + (from >= 0 ? SINT_CONTEXTS : 0), ty - pred);
                    } else y = prevY + 1 + uint(c, C.floorStep, ty - prevY - 1);
                    if (y < lo || y >= hi) damaged();
                    if (j === 0) {
                        firstY[col] = y;
                        firstKind[col] = k;
                    }
                    out.push([
                        key(x, y, z),
                        kind
                    ]);
                    prevY = lastY = y;
                    if (!c.bit(C.floorMore, here && j + 1 < here.length ? 1 : 0)) break;
                }
            }
        }
        return out;
    };
    const floorList = codeFloors(allFloors.filter(([cell])=>keyY(cell) < LOW), 0, LOW, 1);
    const codeEdges = (have, ctx, from, lo, hi)=>{
        const count = uint(c, ctx, have.length);
        if (count > N * N * (hi - lo) * 2) damaged();
        let prev = from;
        let pek = 0;
        for(let i = 0; i < count; i++){
            const te = have[i] ?? 0;
            const e = prev + 1 + uint(c, C.edgeGap, te - prev - 1);
            prev = e;
            const [a, b] = edgeCells(e);
            if (a < 0 || a >= SIZE_Y << KEY_LEVEL_SHIFT || !inBounds(keyX(a), keyY(a), keyZ(a)) || keyY(a) < lo || keyY(a) >= hi || b === NO_CELL) damaged();
            const k = sym(c, C.edgeKind + pek * SYM_EDGE, src ? EDGE_KINDS.indexOf(src.edges.get(te)) : 0, EDGE_BITS);
            const kind = EDGE_KINDS[k];
            if (kind === undefined) damaged();
            edges.set(e, kind);
            pek = k;
        }
    };
    const edges = new Map();
    codeEdges(allEdges.filter(edgeLow), C.edges, -1, 0, LOW);
    const tEdits = src?.terrainEdits && src.terrainEdits.size > 0 ? src.terrainEdits : null;
    const tRuins = src ? order.map((cell)=>savedRuin(src.blocks.get(cell).ruin)) : [];
    const tall = highList.length > 0 || allFloors.some(([cell])=>keyY(cell) >= LOW) || allEdges.some((e)=>!edgeLow(e));
    const flags = uint(c, C.sections, (tEdits ? SECTION_LAND : 0) | (tRuins.some((r)=>r) ? SECTION_RUINS : 0) | (tall ? SECTION_TALL : 0) | moreFlags);
    if (!enc && flags & ~KNOWN_SECTIONS) throw new Bad(true);
    let terrainEdits;
    if (flags & SECTION_LAND) {
        const edits = new Map();
        for(let col = 0; col < N * N; col++){
            const x = col % N, z = col / N | 0;
            const w = x > 0 ? edits.get(col - 1) : undefined;
            const nn = z > 0 ? edits.get(col - N) : undefined;
            const th = tEdits?.get(col);
            const ctx = (landEditable(x, z) ? 4 : 0) + (w !== undefined ? 1 : 0) + (nn !== undefined ? 2 : 0);
            if (!c.bit(C.landHas + ctx, th !== undefined ? 1 : 0)) continue;
            const pred = w ?? nn;
            const h = pred === undefined ? sym(c, C.landHeight, th ?? 0, 4) : pred + sint(c, C.landStep, (th ?? 0) - pred);
            if (!landEditable(x, z) || h < 0 || h > LAND_MAX) damaged();
            edits.set(col, h);
        }
        if (edits.size === 0) damaged();
        terrainEdits = edits;
    }
    if (flags & SECTION_RUINS) {
        let count = 0;
        let lastRuin = -1;
        const ruined = new Uint8Array(order.length);
        for(let i = 0; i < order.length; i++){
            const cell = order[i];
            const below = keyY(cell) > 0 ? indexOf.get(cell - KEY_LEVEL) : undefined;
            const tr = tRuins[i] ?? 0;
            const ctx = (i > 0 ? ruined[i - 1] : 0) + 2 * (below !== undefined ? ruined[below] : 0);
            if (!c.bit(C.ruined + ctx, tr ? 1 : 0)) continue;
            const ruin = c.bit(C.ruinSame, tr === lastRuin ? 1 : 0) ? lastRuin : sym(c, C.ruin, tr, 10);
            if (!isRuin(ruin) || savedRuin(ruin) !== ruin) damaged();
            ruined[i] = 1;
            lastRuin = ruin;
            count++;
            blocks.set(cell, {
                ...blocks.get(cell),
                ruin
            });
        }
        if (count === 0) damaged();
    }
    if (flags & SECTION_TALL) {
        const used = new Set();
        if (!enc) for (const b of blocks.values())used.add(b.seq);
        const first = order.length;
        const nHigh = uint(c, C.tallBlocks, highList.length);
        if (nHigh > N * N * (SIZE_Y - LOW)) damaged();
        pseq = 0;
        for(let i = 0; i < nHigh; i++){
            const [tcell, tb] = enc ? highList[i] : [
                0,
                null
            ];
            codeBlock(tcell, tb, LOW, SIZE_Y);
            if (!enc && (pseq >= nextSeq || used.has(pseq))) damaged();
        }
        const hRuins = src ? order.slice(first).map((cell)=>savedRuin(src.blocks.get(cell).ruin)) : [];
        if (c.bit(C.tallRuined, hRuins.some((r)=>r) ? 1 : 0)) {
            let count = 0;
            let lastRuin = -1;
            for(let i = first; i < order.length; i++){
                const cell = order[i];
                const tr = hRuins[i - first] ?? 0;
                const ctx = (i > first && blocks.get(order[i - 1]).ruin ? 1 : 0) + 2 * (blocks.get(cell - KEY_LEVEL)?.ruin ? 1 : 0);
                if (!c.bit(C.ruined + ctx, tr ? 1 : 0)) continue;
                const ruin = c.bit(C.ruinSame, tr === lastRuin ? 1 : 0) ? lastRuin : sym(c, C.ruin, tr, 10);
                if (!isRuin(ruin) || savedRuin(ruin) !== ruin) damaged();
                lastRuin = ruin;
                count++;
                blocks.set(cell, {
                    ...blocks.get(cell),
                    ruin
                });
            }
            if (count === 0) damaged();
        }
        const highFloors = allFloors.filter(([cell])=>keyY(cell) >= LOW);
        if (c.bit(C.tallFloors, highFloors.length > 0 ? 1 : 0)) {
            const more = codeFloors(highFloors, LOW, SIZE_Y, LOW);
            if (more.length === 0) damaged();
            floorList.push(...more);
        }
        codeEdges(allEdges.filter((e)=>!edgeLow(e)), C.tallEdges, (LOW << KEY_LEVEL_SHIFT + 1) - 1, LOW, SIZE_Y);
        if (!enc && order.length === first && floorList.every(([cell])=>keyY(cell) < LOW) && [
            ...edges.keys()
        ].every(edgeLow)) damaged();
    }
    floorList.sort((a, b)=>a[0] - b[0]);
    const out = {
        terrainGen,
        nextSeq,
        blocks,
        floors: new Map(floorList),
        edges
    };
    if (terrainEdits) out.terrainEdits = terrainEdits;
    return out;
}
export function encodeBody(w, moreFlags = 0) {
    const e = new RangeEncoder(CONTEXTS);
    walk(e, w, moreFlags);
    return e.finish();
}
export function decodeBody(body, seed) {
    const d = walk(new RangeDecoder(body, CONTEXTS), null);
    let world = {
        version: 1,
        seed,
        nextSeq: d.nextSeq,
        blocks: d.blocks,
        floors: d.floors,
        edges: d.edges
    };
    if (d.terrainGen === 2) world = {
        ...world,
        terrainGen: 2
    };
    if (d.terrainEdits) world = {
        ...world,
        terrainEdits: d.terrainEdits
    };
    return world;
}
