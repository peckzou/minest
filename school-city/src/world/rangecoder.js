const P_MIN = 64;
const P_MAX = 65536 - 64;
const RATE = Array.from({
    length: 256
}, (_, n)=>1 / Math.max(n + 1.5, 16));
class Contexts {
    p;
    n;
    constructor(size){
        this.p = new Uint16Array(size).fill(32768);
        this.n = new Uint8Array(size);
    }
    p0(ctx) {
        return 4096 - (this.p[ctx] >>> 4);
    }
    update(ctx, bit) {
        const p = this.p[ctx];
        const n = this.n[ctx];
        const next = p + Math.trunc(((bit ? 65536 : 0) - p) * RATE[n]);
        this.p[ctx] = Math.min(P_MAX, Math.max(P_MIN, next));
        if (n < 255) this.n[ctx] = n + 1;
    }
}
export class RangeEncoder {
    low = 0;
    range = 0xffffffff;
    cache = 0;
    cacheSize = 1;
    out = [];
    ctx;
    constructor(contexts){
        this.ctx = new Contexts(contexts);
    }
    bit(ctx, bit) {
        const b = bit ? 1 : 0;
        const bound = (this.range >>> 12) * this.ctx.p0(ctx);
        if (b === 0) this.range = bound;
        else {
            this.low += bound;
            this.range -= bound;
        }
        this.ctx.update(ctx, b);
        while(this.range < 0x1000000){
            this.range = this.range * 256 >>> 0;
            this.shiftLow();
        }
        return b;
    }
    shiftLow() {
        if (this.low < 0xff000000 || this.low >= 0x100000000) {
            const carry = this.low >= 0x100000000 ? 1 : 0;
            let temp = this.cache;
            do {
                this.out.push(temp + carry & 0xff);
                temp = 0xff;
            }while (--this.cacheSize !== 0)
            this.cache = this.low >>> 24 & 0xff;
        }
        this.cacheSize++;
        this.low = this.low % 0x1000000 * 256;
    }
    finish() {
        for(let k = 32; k >= 0; k--){
            const unit = 2 ** k;
            const v = Math.ceil(this.low / unit) * unit;
            if (v < this.low + this.range) {
                this.low = v;
                break;
            }
        }
        for(let i = 0; i < 5; i++)this.shiftLow();
        let end = this.out.length;
        while(end > 1 && this.out[end - 1] === 0)end--;
        return Uint8Array.from(this.out.slice(1, end));
    }
}
export class RangeDecoder {
    src;
    code = 0;
    range = 0xffffffff;
    pos = 0;
    ctx;
    constructor(src, contexts){
        this.src = src;
        this.ctx = new Contexts(contexts);
        for(let i = 0; i < 4; i++)this.code = (this.code << 8 | this.next()) >>> 0;
    }
    next() {
        return this.pos < this.src.length ? this.src[this.pos++] : 0;
    }
    bit(ctx, _bit) {
        const bound = (this.range >>> 12) * this.ctx.p0(ctx);
        let b;
        if (this.code < bound) {
            this.range = bound;
            b = 0;
        } else {
            this.code -= bound;
            this.range -= bound;
            b = 1;
        }
        this.ctx.update(ctx, b);
        while(this.range < 0x1000000){
            this.range = this.range * 256 >>> 0;
            this.code = this.code * 256 + this.next() >>> 0;
        }
        return b;
    }
}
export const UINT_CONTEXTS = 32 + 32 * 3;
export const SINT_CONTEXTS = 2 + 2 * UINT_CONTEXTS;
const MAX_BITS = 31;
export function uint(c, ctx, v) {
    const x = v + 1;
    let n = 0;
    while(n < MAX_BITS && x >= 2 ** (n + 1))n++;
    let len = 0;
    while(c.bit(ctx + len, len < n ? 1 : 0)){
        len++;
        if (len >= MAX_BITS) throw new RangeError('number too long');
    }
    let out = 1;
    for(let i = len - 1; i >= 0; i--){
        const slot = len - 1 - i < 2 ? len - 1 - i : 2;
        out = out * 2 + c.bit(ctx + 32 + len * 3 + slot, Math.floor(x / 2 ** i) & 1);
    }
    return out - 1;
}
export function sint(c, ctx, v) {
    if (c.bit(ctx, v === 0 ? 1 : 0)) return 0;
    const neg = c.bit(ctx + 1, v < 0 ? 1 : 0);
    const m = uint(c, ctx + 2 + neg * UINT_CONTEXTS, Math.abs(v) - 1) + 1;
    return neg ? -m : m;
}
export const symContexts = (bits)=>1 << bits;
export function sym(c, ctx, v, bits) {
    let node = 1;
    for(let i = bits - 1; i >= 0; i--)node = node * 2 + c.bit(ctx + node, v >> i & 1);
    return node - (1 << bits);
}
