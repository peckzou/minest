export const SIZE_X = 150;
export const SIZE_Z = 150;
export const SIZE_Y = 64;
export const CELL_H = 0.8;
export const SEA_Y = 0.5 * CELL_H;
export const CHUNK = 16;
export const KEY_AXIS_BITS = 8;
export const KEY_AXIS_MASK = 255;
export const KEY_LEVEL_SHIFT = 16;
export const KEY_LEVEL = 1 << KEY_LEVEL_SHIFT;
export const KEY_COLUMN_MASK = KEY_LEVEL - 1;
export const NO_CELL = -1;
export function key(x, y, z) {
    return x | z << KEY_AXIS_BITS | y << KEY_LEVEL_SHIFT;
}
export function unkey(k) {
    return {
        x: k & KEY_AXIS_MASK,
        y: k >> KEY_LEVEL_SHIFT,
        z: k >> KEY_AXIS_BITS & KEY_AXIS_MASK
    };
}
export function keyX(k) {
    return k & KEY_AXIS_MASK;
}
export function keyY(k) {
    return k >> KEY_LEVEL_SHIFT;
}
export function keyZ(k) {
    return k >> KEY_AXIS_BITS & KEY_AXIS_MASK;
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
    const x = (k & KEY_AXIS_MASK) + DIR4[d][0];
    const z = (k >> KEY_AXIS_BITS & KEY_AXIS_MASK) + DIR4[d][1];
    if (x < 0 || x >= SIZE_X || z < 0 || z >= SIZE_Z) return NO_CELL;
    return key(x, k >> KEY_LEVEL_SHIFT, z);
}
export function above(k) {
    return k >> KEY_LEVEL_SHIFT >= SIZE_Y - 1 ? NO_CELL : k + KEY_LEVEL;
}
export function below(k) {
    return k >> KEY_LEVEL_SHIFT <= 0 ? NO_CELL : k - KEY_LEVEL;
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
        k & KEY_AXIS_MASK,
        (k >> KEY_LEVEL_SHIFT) * CELL_H,
        k >> KEY_AXIS_BITS & KEY_AXIS_MASK
    ];
}
export function cellFloorCenter(k) {
    return [
        (k & KEY_AXIS_MASK) + 0.5,
        (k >> KEY_LEVEL_SHIFT) * CELL_H,
        (k >> KEY_AXIS_BITS & KEY_AXIS_MASK) + 0.5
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
