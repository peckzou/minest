function mix(h, k) {
    k = Math.imul(k, 0xcc9e2d51);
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
    return h >>> 0;
}
const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);
export function hash(seed, ...parts) {
    let h = mix(0x9747b28c, seed | 0);
    for(let i = 0; i < parts.length; i++){
        const p = parts[i];
        if (typeof p === 'number') {
            if (Number.isInteger(p) && p >= -0x80000000 && p <= 0xffffffff) {
                h = mix(h, p | 0);
            } else {
                f64[0] = p;
                h = mix(mix(h, u32[0] | 0), u32[1] | 0);
            }
            h = mix(h, 0x6e);
        } else {
            for(let j = 0; j < p.length; j++)h = mix(h, p.charCodeAt(j));
            h = mix(h, 0x73 + p.length);
        }
    }
    return fmix(h ^ parts.length);
}
export function rand(seed, ...parts) {
    return hash(seed, ...parts) / 4294967296;
}
export function randRange(min, max, seed, ...parts) {
    return min + (max - min) * rand(seed, ...parts);
}
export function randInt(min, max, seed, ...parts) {
    return min + Math.floor((max - min + 1) * rand(seed, ...parts));
}
export function pick(items, weights, seed, ...parts) {
    if (items.length === 0) throw new Error('pick: empty list');
    const r = rand(seed, ...parts);
    if (!weights) return items[Math.floor(r * items.length)];
    let total = 0;
    for(let i = 0; i < items.length; i++)total += Math.max(0, weights[i] ?? 0);
    if (total <= 0) return items[Math.floor(r * items.length)];
    let t = r * total;
    for(let i = 0; i < items.length; i++){
        t -= Math.max(0, weights[i] ?? 0);
        if (t < 0) return items[i];
    }
    return items[items.length - 1];
}
export function hashCombine(h, ...values) {
    let x = h | 0;
    for(let i = 0; i < values.length; i++)x = mix(x, values[i] | 0);
    return fmix(x);
}
export function hashString(s) {
    return hash(0, s);
}
