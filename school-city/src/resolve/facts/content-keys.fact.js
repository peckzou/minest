import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { defineFact } from './api.js';
function mix(h, k) {
    k = Math.imul(k | 0, 0xcc9e2d51);
    k = k << 15 | k >>> 17;
    k = Math.imul(k, 0x1b873593);
    h ^= k;
    h = h << 13 | h >>> 19;
    return Math.imul(h, 5) + 0xe6546b64 | 0;
}
function fmix(h) {
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h | 0;
}
const SEED_A = 0x3c6ef372;
const SEED_B = 0x5be0cd19 | 0;
const stringCodes = new Map();
function code(s) {
    if (s === undefined) return 0;
    let c = stringCodes.get(s);
    if (c === undefined) stringCodes.set(s, c = stringCodes.size + 1);
    return c;
}
const W = SIZE_X + 1;
export function regionKey() {
    return {
        a: 0,
        b: 0
    };
}
export function saltKey(k, n) {
    k.a = fmix(mix(k.a, n));
    k.b = fmix(mix(k.b ^ 0x2545f491, n));
    return k;
}
export const contentKeys = defineFact('contentKeys', (f)=>buildContentKeys(f));
function buildContentKeys(f) {
    const n = SIZE_X * SIZE_Z;
    const accA = new Int32Array(n);
    const accB = new Int32Array(n);
    const add = (col, x1, x2, x3, x4, x5, x6)=>{
        let a = mix(mix(mix(mix(mix(mix(SEED_A, x1), x2), x3), x4), x5), x6);
        let b = mix(mix(mix(mix(mix(mix(SEED_B, x6), x5), x4), x3), x2), x1);
        a = fmix(a);
        b = fmix(b);
        accA[col] = accA[col] + a | 0;
        accB[col] = accB[col] + b | 0;
    };
    const { world, kinds, structureAt, floorAt, edgeAt } = f;
    for (const [c, block] of world.blocks){
        const sid = structureAt.get(c);
        add(columnIndex(keyX(c), keyZ(c)), 1, c, code(block.kind) * 64 + block.color, block.rot + (block.style ?? 0) * 8 + (block.ruin ?? 0) * 128, code(kinds.get(c)), sid === undefined ? -1 : sid);
    }
    if (kinds.size !== world.blocks.size) {
        for (const [c, k] of kinds)if (!world.blocks.has(c)) add(columnIndex(keyX(c), keyZ(c)), 2, c, code(k), structureAt.get(c) ?? -1, 0, 0);
    }
    for (const [c, k] of world.floors)add(columnIndex(keyX(c), keyZ(c)), 3, c, code(k), floorAt.get(c) ?? -1, 0, 0);
    for (const [e, k] of world.edges){
        const c = e >> 1;
        add(columnIndex(keyX(c), keyZ(c)), 4, e, code(k), edgeAt.get(e) ?? -1, 0, 0);
    }
    const t = f.terrain;
    const seed = world.seed | 0;
    const pa = new Int32Array(W * (SIZE_Z + 1));
    const pb = new Int32Array(W * (SIZE_Z + 1));
    for(let z = 0; z < SIZE_Z; z++){
        for(let x = 0; x < SIZE_X; x++){
            const col = columnIndex(x, z);
            const ha = fmix(mix(mix(mix(mix(mix(SEED_A, seed), col), t.height[col]), t.material[col]), accA[col]));
            const hb = fmix(mix(mix(mix(mix(mix(SEED_B, accB[col]), t.material[col]), t.height[col]), col), seed));
            const i = (z + 1) * W + x + 1;
            pa[i] = ha ^ pa[i - 1] ^ pa[i - W] ^ pa[i - W - 1];
            pb[i] = hb ^ pb[i - 1] ^ pb[i - W] ^ pb[i - W - 1];
        }
    }
    const keys = {
        region (x0, z0, x1, z1, out) {
            x0 = Math.max(0, x0);
            z0 = Math.max(0, z0);
            x1 = Math.min(SIZE_X - 1, x1);
            z1 = Math.min(SIZE_Z - 1, z1);
            if (x1 < x0 || z1 < z0) {
                out.a = out.b = 0;
                return out;
            }
            const i11 = (z1 + 1) * W + x1 + 1;
            const i01 = (z1 + 1) * W + x0;
            const i10 = z0 * W + x1 + 1;
            const i00 = z0 * W + x0;
            out.a = pa[i11] ^ pa[i01] ^ pa[i10] ^ pa[i00];
            out.b = pb[i11] ^ pb[i01] ^ pb[i10] ^ pb[i00];
            return out;
        },
        around (cells, reach, out, edges) {
            let x0 = 99, z0 = 99, x1 = -1, z1 = -1;
            for (const c of cells){
                const x = c & 127;
                const z = c >> 7 & 127;
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (z < z0) z0 = z;
                if (z > z1) z1 = z;
            }
            if (edges) {
                for (const e of edges){
                    const x = e >> 1 & 127;
                    const z = e >> 8 & 127;
                    if (x < x0) x0 = x;
                    if (z < z0) z0 = z;
                    if (x + (e & 1 ? 0 : 1) > x1) x1 = x + (e & 1 ? 0 : 1);
                    if (z + (e & 1 ? 1 : 0) > z1) z1 = z + (e & 1 ? 1 : 0);
                }
            }
            return keys.region(x0 - reach, z0 - reach, x1 + reach, z1 + reach, out);
        }
    };
    return keys;
}
export class RegionMemo {
    cur = new Map();
    prev = new Map();
    prev2 = new Map();
    begin() {
        if (!enabled) return;
        this.prev2 = this.prev;
        this.prev = this.cur;
        this.cur = new Map();
    }
    get(id, k) {
        if (!enabled) return undefined;
        let e = this.prev.get(id);
        if (!e || e.a !== k.a || e.b !== k.b) e = this.prev2.get(id);
        if (!e || e.a !== k.a || e.b !== k.b) return undefined;
        this.cur.set(id, e);
        return e.value;
    }
    put(id, k, value) {
        if (!enabled) return;
        this.cur.set(id, {
            a: k.a,
            b: k.b,
            value
        });
    }
    clear() {
        this.cur = new Map();
        this.prev = new Map();
        this.prev2 = new Map();
    }
}
const memos = [];
let enabled = true;
export function memosOn() {
    return enabled;
}
export function withoutMemos(fn) {
    const was = enabled;
    enabled = false;
    try {
        return fn();
    } finally{
        enabled = was;
    }
}
export function registerMemo(m) {
    memos.push(m);
    return m;
}
export function clearResolveMemos() {
    for (const m of memos)m.clear();
}
