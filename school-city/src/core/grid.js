export const SIZE_X = 48;
export const SIZE_Z = 48;
export const SIZE_Y = 64;
export const CELL_H = 0.8;
export const SEA_Y = 0.5 * CELL_H;
export const CHUNK = 16;
export const NO_CELL = -1;
export function key(x, y, z) {
    return x | z << 6 | y << 12;
}
export function unkey(k) {
    return {
        x: k & 63,
        y: k >> 12,
        z: k >> 6 & 63
    };
}
export function keyX(k) {
    return k & 63;
}
export function keyY(k) {
    return k >> 12;
}
export function keyZ(k) {
    return k >> 6 & 63;
}
export function inBounds(x, y, z) {
    return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z && y >= 0 && y < SIZE_Y;
}
export function inColumnBounds(x, z) {
    return x >= 0 && x < SIZE_X && z >= 0 && z < SIZE_Z;
}
export function columnIndex(x, z) {
    return x + z * SIZE_X;
}
export const N = 0;
export const E = 1;
export const S = 2;
export const W = 3;
export const DIR4 = [
    [
        0,
        -1
    ],
    [
        1,
        0
    ],
    [
        0,
        1
    ],
    [
        -1,
        0
    ]
];
export const DIR4_NAMES = [
    'n',
    'e',
    's',
    'w'
];
export function opposite(d) {
    return d + 2 & 3;
}
export function turn(d, quarterTurns) {
    return ((d + quarterTurns) % 4 + 4) % 4;
}
export function neighbor(k, d) {
    const x = (k & 63) + DIR4[d][0];
    const z = (k >> 6 & 63) + DIR4[d][1];
    if (x < 0 || x >= SIZE_X || z < 0 || z >= SIZE_Z) return NO_CELL;
    return key(x, k >> 12, z);
}
export function above(k) {
    return k >> 12 >= SIZE_Y - 1 ? NO_CELL : k + (1 << 12);
}
export function below(k) {
    return k >> 12 <= 0 ? NO_CELL : k - (1 << 12);
}
export function edgeKey(x, y, z, side) {
    return key(x, y, z) * 2 + (side === 'S' ? 1 : 0);
}
export function unedge(e) {
    return {
        cell: e >> 1,
        side: e & 1 ? 'S' : 'E'
    };
}
export function edgeOf(cell, d) {
    if (d === E) return cell * 2;
    if (d === S) return cell * 2 + 1;
    const n = neighbor(cell, d);
    if (n === NO_CELL) return NO_CELL;
    return d === W ? n * 2 : n * 2 + 1;
}
export function edgeCells(e) {
    const cell = e >> 1;
    return [
        cell,
        neighbor(cell, e & 1 ? S : E)
    ];
}
export function cellOrigin(k) {
    return [
        k & 63,
        (k >> 12) * CELL_H,
        k >> 6 & 63
    ];
}
export function cellFloorCenter(k) {
    return [
        (k & 63) + 0.5,
        (k >> 12) * CELL_H,
        (k >> 6 & 63) + 0.5
    ];
}
export const CHUNKS_X = Math.ceil(SIZE_X / CHUNK);
export const CHUNKS_Z = Math.ceil(SIZE_Z / CHUNK);
export function chunkOf(x, z) {
    return chunkAt(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
}
export function chunkAt(cx, cz) {
    return {
        cx,
        cz,
        x0: cx * CHUNK,
        z0: cz * CHUNK,
        x1: Math.min(SIZE_X, (cx + 1) * CHUNK) - 1,
        z1: Math.min(SIZE_Z, (cz + 1) * CHUNK) - 1
    };
}
export function allChunks() {
    const out = [];
    for(let cz = 0; cz < CHUNKS_Z; cz++)for(let cx = 0; cx < CHUNKS_X; cx++)out.push(chunkAt(cx, cz));
    return out;
}
