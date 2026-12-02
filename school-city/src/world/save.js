import { phrase } from '../core/phrase.js';
import { inBounds, key, KEY_LEVEL_SHIFT, keyX, keyY, keyZ, NO_CELL, SIZE_X, SIZE_Z, edgeCells } from '../core/grid.js';
import { EDGE_KINDS, FLOOR_KINDS, PALETTE_SIZE } from '../core/kinds.js';
import { isHouseStyle } from '../style/houses.js';
import { LAND_MAX, landEditable } from '../terrain/land.js';
import { Bad, decodeBody, encodeBody, LOW, PLACED, SECTION_LAND, SECTION_RUINS } from './codec5.js';
import { isRuin, savedRuin } from './damage.js';
import { deflateRaw, fromBase64Url, inflateRaw, toBase64Url } from './deflate.js';
export const SHARE_LINK_MAX = 6000;
const VERSION_1 = 1;
const VERSION_2 = 2;
const VERSION_3 = 3;
const VERSION_4 = 4;
const VERSION_5 = 5;
const KNOWN_SECTIONS = SECTION_LAND | SECTION_RUINS;
const MAGIC_0 = 0x53;
const MAGIC_1 = 0x33;
const OLD_MAGIC_0 = 0x4c;
const OLD_MAGIC_1 = 0x43;
const OLD84_MAGIC_0 = 0x53;
const OLD84_MAGIC_1 = 0x43;
const OLD_MAP = phrase('This town was built on the smaller 48 × 48 map and cannot be opened on the larger one.');
const OLD_MAP_84 = phrase('This town was built on the smaller 84 × 84 map and cannot be opened on the larger one.');
const NOT_A_TOWN = phrase('This is not a Little City town.');
const DAMAGED = phrase('This town link is damaged or incomplete.');
const OTHER_VERSION = phrase('This town was made by a different version of Little City.');
class Writer {
    bytes = [];
    byte(b) {
        this.bytes.push(b & 0xff);
    }
    u32(v) {
        for(let i = 0; i < 4; i++)this.byte(v >>> 8 * i);
    }
    varint(v) {
        let n = Math.max(0, Math.floor(v));
        while(n >= 0x80){
            this.byte(n & 0x7f | 0x80);
            n = Math.floor(n / 128);
        }
        this.byte(n);
    }
}
class Reader {
    b;
    pos = 0;
    constructor(b){
        this.b = b;
    }
    get done() {
        return this.pos >= this.b.length;
    }
    byte() {
        if (this.pos >= this.b.length) throw new RangeError('truncated');
        return this.b[this.pos++];
    }
    u32() {
        let v = 0;
        for(let i = 0; i < 4; i++)v |= this.byte() << 8 * i;
        return v >>> 0;
    }
    varint() {
        let v = 0;
        let mul = 1;
        for(let i = 0; i < 5; i++){
            const b = this.byte();
            v += (b & 0x7f) * mul;
            if (!(b & 0x80)) return v;
            mul *= 128;
        }
        throw new RangeError('varint too long');
    }
}
function zigzag(n) {
    return n >= 0 ? n * 2 : -n * 2 - 1;
}
function unzigzag(n) {
    return n & 1 ? -(n + 1) / 2 : n / 2;
}
function checksum(bytes) {
    let h = 0x811c9dc5;
    for(let i = 0; i < bytes.length; i++)h = Math.imul(h ^ bytes[i], 0x01000193);
    return h >>> 0;
}
function sortedKeys(m) {
    return [
        ...m.keys()
    ].sort((a, b)=>a - b);
}
export function encodeTown(w) {
    const ranged = encodeRanged(w);
    if (isTall(w)) return ranged;
    const deflated = encodeDeflated(w);
    return deflated.length < ranged.length ? deflated : ranged;
}
export function encodeRanged(w, moreFlags = 0) {
    const body = encodeBody(w, moreFlags);
    const all = new Uint8Array(11 + body.length);
    all.set([
        MAGIC_0,
        MAGIC_1,
        VERSION_5
    ]);
    const seed = w.seed | 0;
    for(let i = 0; i < 4; i++)all[7 + i] = seed >>> 8 * i & 0xff;
    all.set(body, 11);
    const sum = checksum(all.subarray(7));
    for(let i = 0; i < 4; i++)all[3 + i] = sum >>> 8 * i & 0xff;
    return toBase64Url(all);
}
export function isTall(w) {
    for (const c of w.blocks.keys())if (keyY(c) >= LOW) return true;
    for (const c of w.floors.keys())if (keyY(c) >= LOW) return true;
    for (const e of w.edges.keys())if (keyY(e >> 1) >= LOW) return true;
    return false;
}
export function encodeDeflated(w) {
    const version = deflatedVersion(w);
    const p = new Writer();
    p.u32(w.seed | 0);
    if (version >= VERSION_3) p.byte(w.terrainGen ?? 1);
    p.varint(w.nextSeq);
    const blocks = [
        ...w.blocks
    ].sort((a, b)=>a[1].seq - b[1].seq);
    p.varint(blocks.length);
    let px = 0, py = 0, pz = 0, pseq = 0;
    for (const [cell, b] of blocks){
        p.varint(b.seq - pseq - 1);
        pseq = b.seq;
        p.varint(zigzag(keyX(cell) - px));
        p.varint(zigzag(keyY(cell) - py));
        p.varint(zigzag(keyZ(cell) - pz));
        px = keyX(cell);
        py = keyY(cell);
        pz = keyZ(cell);
        const styled = version !== VERSION_1 && !!b.style;
        p.byte(PLACED.indexOf(b.kind) | b.color << 4 | (styled ? 0x80 : 0));
        if (b.kind === 'stairs') p.byte(b.rot);
        if (styled) p.byte(b.style);
    }
    let prev = -1;
    const floors = sortedKeys(w.floors);
    p.varint(floors.length);
    for (const cell of floors){
        p.varint(cell - prev);
        prev = cell;
        p.byte(FLOOR_KINDS.indexOf(w.floors.get(cell)));
    }
    prev = -1;
    const edges = sortedKeys(w.edges);
    p.varint(edges.length);
    for (const e of edges){
        p.varint(e - prev);
        prev = e;
        p.byte(EDGE_KINDS.indexOf(w.edges.get(e)));
    }
    if (version === VERSION_4) writeSections(p, w, blocks.map(([, b])=>b));
    const payload = Uint8Array.from(p.bytes);
    const head = new Writer();
    head.byte(MAGIC_0);
    head.byte(MAGIC_1);
    head.byte(version);
    head.u32(checksum(payload));
    const packed = deflateRaw(payload);
    const all = new Uint8Array(head.bytes.length + packed.length);
    all.set(head.bytes);
    all.set(packed, head.bytes.length);
    return toBase64Url(all);
}
function writeSections(p, w, order) {
    let flags = 0;
    const sections = [];
    if (w.terrainEdits && w.terrainEdits.size > 0) {
        flags |= SECTION_LAND;
        const s = new Writer();
        const cols = sortedKeys(w.terrainEdits);
        s.varint(cols.length);
        let prev = -1;
        for (const c of cols){
            s.varint(c - prev);
            prev = c;
            s.byte(w.terrainEdits.get(c));
        }
        sections.push(s.bytes);
    }
    const ruined = [];
    order.forEach((b, i)=>{
        const r = savedRuin(b.ruin);
        if (r) ruined.push([
            i,
            r
        ]);
    });
    if (ruined.length > 0) {
        flags |= SECTION_RUINS;
        const s = new Writer();
        s.varint(ruined.length);
        let prev = -1;
        for (const [i, r] of ruined){
            s.varint(i - prev);
            prev = i;
            s.varint(r);
        }
        sections.push(s.bytes);
    }
    p.varint(flags);
    for (const bytes of sections){
        p.varint(bytes.length);
        for (const b of bytes)p.byte(b);
    }
}
function readSections(r, out, order, blocks) {
    const flags = r.varint();
    if (flags & ~KNOWN_SECTIONS) return OTHER_VERSION;
    if (flags & SECTION_LAND) {
        const length = r.varint();
        const end = r.pos + length;
        const edits = new Map();
        const n = r.varint();
        if (n < 1 || n > SIZE_X * SIZE_Z) return DAMAGED;
        let prev = -1;
        for(let i = 0; i < n; i++){
            const c = prev + r.varint();
            if (c === prev || c >= SIZE_X * SIZE_Z || !landEditable(c % SIZE_X, c / SIZE_X | 0)) return DAMAGED;
            prev = c;
            const h = r.byte();
            if (h > LAND_MAX) return DAMAGED;
            edits.set(c, h);
        }
        if (r.pos !== end) return DAMAGED;
        out.terrainEdits = edits;
    }
    if (flags & SECTION_RUINS) {
        const length = r.varint();
        const end = r.pos + length;
        const n = r.varint();
        if (n < 1 || n > order.length) return DAMAGED;
        let prev = -1;
        for(let i = 0; i < n; i++){
            const at = prev + r.varint();
            const cell = order[at];
            if (at === prev || cell === undefined) return DAMAGED;
            prev = at;
            const ruin = r.varint();
            if (!isRuin(ruin) || savedRuin(ruin) !== ruin) return DAMAGED;
            blocks.set(cell, {
                ...blocks.get(cell),
                ruin
            });
        }
        if (r.pos !== end) return DAMAGED;
    }
    return null;
}
export function codecVersion(w) {
    return versionOf(encodeTown(w));
}
const versionOf = (code)=>fromBase64Url(code.slice(0, 4))[2];
export function deflatedVersion(w) {
    if (w.terrainEdits && w.terrainEdits.size > 0) return VERSION_4;
    for (const b of w.blocks.values())if (savedRuin(b.ruin)) return VERSION_4;
    if (w.terrainGen === 2) return VERSION_3;
    for (const b of w.blocks.values())if (b.style) return VERSION_2;
    return VERSION_1;
}
function cellOk(cell) {
    return cell >= 0 && cell < LOW << KEY_LEVEL_SHIFT && inBounds(keyX(cell), keyY(cell), keyZ(cell));
}
export function decodeTown(code) {
    try {
        return decode(code);
    } catch  {
        return {
            ok: false,
            reason: DAMAGED
        };
    }
}
function decode(code) {
    if (typeof code !== 'string' || code.trim() === '') return {
        ok: false,
        reason: phrase('There is no town in this link.')
    };
    const bytes = fromBase64Url(code.trim());
    if (bytes && bytes.length >= 2 && bytes[0] === OLD_MAGIC_0 && bytes[1] === OLD_MAGIC_1) return {
        ok: false,
        reason: OLD_MAP
    };
    if (bytes && bytes.length >= 2 && bytes[0] === OLD84_MAGIC_0 && bytes[1] === OLD84_MAGIC_1) return {
        ok: false,
        reason: OLD_MAP_84
    };
    if (!bytes || bytes.length < 2 || bytes[0] !== MAGIC_0 || bytes[1] !== MAGIC_1) return {
        ok: false,
        reason: NOT_A_TOWN
    };
    if (bytes.length < 3) return {
        ok: false,
        reason: DAMAGED
    };
    const version = bytes[2];
    if (version === VERSION_5) return decode5(bytes);
    if (version !== VERSION_1 && version !== VERSION_2 && version !== VERSION_3 && version !== VERSION_4) return {
        ok: false,
        reason: OTHER_VERSION
    };
    if (bytes.length < 8) return {
        ok: false,
        reason: DAMAGED
    };
    const head = new Reader(bytes.subarray(3, 7));
    const sum = head.u32();
    let payload;
    try {
        payload = inflateRaw(bytes.subarray(7), 1 << 20, true);
    } catch  {
        return {
            ok: false,
            reason: DAMAGED
        };
    }
    if (checksum(payload) !== sum) return {
        ok: false,
        reason: DAMAGED
    };
    const r = new Reader(payload);
    const seed = r.u32() | 0;
    let terrainGen = 1;
    if (version === VERSION_3 || version === VERSION_4) {
        const g = r.byte();
        if (g !== 1 && g !== 2) return {
            ok: false,
            reason: OTHER_VERSION
        };
        terrainGen = g;
    }
    const nextSeq = r.varint();
    if (nextSeq < 1) return {
        ok: false,
        reason: DAMAGED
    };
    const blocks = new Map();
    const nBlocks = r.varint();
    if (nBlocks > SIZE_X * SIZE_Z * LOW) return {
        ok: false,
        reason: DAMAGED
    };
    let px = 0, py = 0, pz = 0, pseq = 0;
    const order = [];
    for(let i = 0; i < nBlocks; i++){
        const seq = pseq + 1 + r.varint();
        pseq = seq;
        px += unzigzag(r.varint());
        py += unzigzag(r.varint());
        pz += unzigzag(r.varint());
        if (!inBounds(px, py, pz) || py >= LOW) return {
            ok: false,
            reason: DAMAGED
        };
        const cell = key(px, py, pz);
        if (blocks.has(cell) || seq >= nextSeq) return {
            ok: false,
            reason: DAMAGED
        };
        order.push(cell);
        const kc = r.byte();
        const kind = PLACED[kc & 15];
        const styled = version !== VERSION_1 && (kc & 0x80) !== 0;
        const color = styled ? kc >> 4 & 7 : kc >> 4;
        if (kind === undefined || color >= PALETTE_SIZE) return {
            ok: false,
            reason: DAMAGED
        };
        let rot = 0;
        if (kind === 'stairs') {
            const rr = r.byte();
            if (rr > 3) return {
                ok: false,
                reason: DAMAGED
            };
            rot = rr;
        }
        if (styled) {
            const style = r.byte();
            if (style === 0 || !isHouseStyle(style)) return {
                ok: false,
                reason: DAMAGED
            };
            blocks.set(cell, {
                kind,
                color,
                rot,
                seq,
                style
            });
        } else blocks.set(cell, {
            kind,
            color,
            rot,
            seq
        });
    }
    const floors = new Map();
    let prev = -1;
    const nFloors = r.varint();
    if (nFloors > SIZE_X * SIZE_Z * LOW) return {
        ok: false,
        reason: DAMAGED
    };
    for(let i = 0; i < nFloors; i++){
        const cell = prev + r.varint();
        if (cell === prev || !cellOk(cell)) return {
            ok: false,
            reason: DAMAGED
        };
        prev = cell;
        const kind = FLOOR_KINDS[r.byte()];
        if (!kind) return {
            ok: false,
            reason: DAMAGED
        };
        floors.set(cell, kind);
    }
    const edges = new Map();
    prev = -1;
    const nEdges = r.varint();
    if (nEdges > SIZE_X * SIZE_Z * LOW * 2) return {
        ok: false,
        reason: DAMAGED
    };
    for(let i = 0; i < nEdges; i++){
        const e = prev + r.varint();
        if (e === prev) return {
            ok: false,
            reason: DAMAGED
        };
        prev = e;
        const [a, b] = edgeCells(e);
        if (!cellOk(a) || b === NO_CELL) return {
            ok: false,
            reason: DAMAGED
        };
        const kind = EDGE_KINDS[r.byte()];
        if (!kind) return {
            ok: false,
            reason: DAMAGED
        };
        edges.set(e, kind);
    }
    const extra = {};
    if (version === VERSION_4) {
        const bad = readSections(r, extra, order, blocks);
        if (bad) return {
            ok: false,
            reason: bad
        };
    }
    if (!r.done) return {
        ok: false,
        reason: DAMAGED
    };
    let world = {
        version: 1,
        seed,
        nextSeq,
        blocks,
        floors,
        edges
    };
    if (terrainGen === 2) world = {
        ...world,
        terrainGen
    };
    if (extra.terrainEdits) world = {
        ...world,
        terrainEdits: extra.terrainEdits
    };
    return {
        ok: true,
        world
    };
}
function decode5(bytes) {
    if (bytes.length < 11) return {
        ok: false,
        reason: DAMAGED
    };
    const head = new Reader(bytes.subarray(3, 11));
    const sum = head.u32();
    const seed = head.u32() | 0;
    if (checksum(bytes.subarray(7)) !== sum) return {
        ok: false,
        reason: DAMAGED
    };
    try {
        return {
            ok: true,
            world: decodeBody(bytes.subarray(11), seed)
        };
    } catch (e) {
        return {
            ok: false,
            reason: e instanceof Bad && e.otherVersion ? OTHER_VERSION : DAMAGED
        };
    }
}
export function shareTown(w) {
    const code = encodeTown(w);
    return {
        code,
        fitsLink: code.length <= SHARE_LINK_MAX
    };
}
export function codeFromLink(link) {
    const hash = link.indexOf('#');
    let code = hash >= 0 ? link.slice(hash + 1) : link;
    if (code.startsWith('town=')) code = code.slice(5);
    return code.trim();
}
export function townFileName(w) {
    return `little-city-${w.seed >>> 0}.town`;
}
export function townFileText(w) {
    const town = encodeTown(w);
    return JSON.stringify({
        littleCity: versionOf(town),
        town
    }) + '\n';
}
export function readTownFile(text) {
    try {
        const trimmed = typeof text === 'string' ? text.trim() : '';
        if (trimmed.startsWith('{')) {
            let parsed;
            try {
                parsed = JSON.parse(trimmed);
            } catch  {
                return {
                    ok: false,
                    reason: NOT_A_TOWN
                };
            }
            const town = parsed?.town;
            if (typeof town !== 'string') return {
                ok: false,
                reason: NOT_A_TOWN
            };
            return decodeTown(town);
        }
        return decodeTown(codeFromLink(trimmed));
    } catch  {
        return {
            ok: false,
            reason: NOT_A_TOWN
        };
    }
}
export const SAVE_KEY = 'little-city.town.v1';
export function saveTown(storage, w) {
    try {
        if (!storage) return false;
        storage.setItem(SAVE_KEY, encodeTown(w));
        return true;
    } catch  {
        return false;
    }
}
export function loadTown(storage) {
    try {
        const code = storage?.getItem(SAVE_KEY);
        if (!code) return null;
        const result = decodeTown(code);
        return result.ok ? result.world : null;
    } catch  {
        return null;
    }
}
export function createAutosave(storage, opts = {}) {
    const delay = opts.delay ?? 500;
    const timers = opts.timers ?? {
        set: (fn, ms)=>setTimeout(fn, ms),
        clear: (h)=>clearTimeout(h)
    };
    let pending = null;
    let handle = null;
    let failed = false;
    let told = false;
    const save = ()=>{
        handle = null;
        const w = pending;
        pending = null;
        if (!w) return false;
        const ok = saveTown(storage, w);
        if (!ok) {
            failed = true;
            if (!told) {
                told = true;
                try {
                    opts.onUnavailable?.();
                } catch  {}
            }
        }
        return ok;
    };
    return {
        schedule (w) {
            pending = w;
            if (handle !== null) timers.clear(handle);
            handle = timers.set(save, delay);
        },
        flush () {
            if (handle !== null) timers.clear(handle);
            return save();
        },
        cancel () {
            if (handle !== null) timers.clear(handle);
            handle = null;
            pending = null;
        },
        get failed () {
            return failed;
        }
    };
}
