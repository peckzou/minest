import { EDGE_KINDS, FLOOR_KINDS } from '../core/kinds.js';
import { PLACED } from './codec5.js';
import { fromBase64Url, toBase64Url } from './deflate.js';
import { decodeTown, encodeRanged } from './save.js';
import { emptyWorld } from './world.js';
const PROBED_BITS = 16;
export function codecFacts() {
    const empty = emptyWorld(1);
    const version = fromBase64Url(encodeRanged(empty).slice(0, 4))[2];
    const future = decodeTown(toBase64Url(new Uint8Array([
        0x4c,
        0x43,
        0xff,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0
    ])));
    const otherVersion = future.ok ? '' : future.reason;
    let sections = 0;
    for(let bit = 0; bit < PROBED_BITS; bit++){
        let known;
        try {
            const r = decodeTown(encodeRanged(empty, 1 << bit));
            known = r.ok || r.reason !== otherVersion;
        } catch  {
            known = true;
        }
        if (known) sections |= 1 << bit;
    }
    return {
        version,
        sections,
        placed: PLACED,
        floors: FLOOR_KINDS,
        edges: EDGE_KINDS
    };
}
export function fingerprintOf(f) {
    const text = `v${f.version};s${f.sections};k${f.placed.join(',')};f${f.floors.join(',')};e${f.edges.join(',')}`;
    const fnv = (seed)=>{
        let h = seed;
        for(let i = 0; i < text.length; i++)h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
        return h >>> 0;
    };
    return (fnv(0x811c9dc5).toString(16).padStart(8, '0') + fnv(0x01000193).toString(16).padStart(8, '0')).slice(0, 12);
}
let memo;
export function codecFingerprint() {
    return memo ??= fingerprintOf(codecFacts());
}
