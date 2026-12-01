import { MIST } from '../gen/airborne.js';
import { PATTERN } from '../gen/mesh.js';
export const EDGE_SCALE = 256;
const EDGE_MAX = 65535;
const MIN_CAPACITY = 1536;
export class VertexPool {
    capacity = 0;
    count = 0;
    garbage = 0;
    position = new Float32Array(0);
    normal = new Int8Array(0);
    color = new Uint8Array(0);
    ink = new Uint16Array(0);
    slot = new Uint16Array(0);
    entries = new Map();
    generation = 0;
    min = [
        Infinity,
        Infinity,
        Infinity
    ];
    max = [
        -Infinity,
        -Infinity,
        -Infinity
    ];
    beamEntries = 0;
    solidEntries = 0;
    dirty = [];
    slotDirty = [];
    put(key, hash, mesh, slot) {
        const old = this.entries.get(key);
        const keepSlot = slot ?? old?.slot ?? 0;
        if (old) {
            this.retire(old);
            this.entries.delete(key);
        }
        const n = mesh.position.length / 3;
        this.reserve(n);
        const offset = this.count;
        const mist = pack(this, offset, mesh, keepSlot);
        const beams = mist > 0, solid = mist < n;
        this.count += n;
        const entry = {
            key,
            hash,
            offset,
            count: n,
            slot: keepSlot,
            beams,
            solid
        };
        this.entries.set(key, entry);
        if (beams) this.beamEntries++;
        if (solid) this.solidEntries++;
        if (n > 0) {
            this.mark(this.dirty, offset, offset + n);
            this.mark(this.slotDirty, offset, offset + n);
            growBounds(this, mesh.position);
        }
        return entry;
    }
    remove(key) {
        const old = this.entries.get(key);
        if (!old) return false;
        this.retire(old);
        this.entries.delete(key);
        this.maybeCompact();
        return true;
    }
    setSlot(entry, slot) {
        if (entry.slot === slot) return;
        entry.slot = slot;
        this.slot.fill(slot, entry.offset, entry.offset + entry.count);
        this.mark(this.slotDirty, entry.offset, entry.offset + entry.count);
    }
    takeDirty() {
        const out = {
            data: this.dirty,
            slots: this.slotDirty
        };
        this.dirty = [];
        this.slotDirty = [];
        return out;
    }
    compact() {
        if (this.garbage === 0) return;
        const live = [
            ...this.entries.values()
        ].sort((a, b)=>a.offset - b.offset);
        let at = 0;
        for (const e of live){
            if (e.offset !== at) {
                this.position.copyWithin(at * 3, e.offset * 3, (e.offset + e.count) * 3);
                this.normal.copyWithin(at * 4, e.offset * 4, (e.offset + e.count) * 4);
                this.color.copyWithin(at * 4, e.offset * 4, (e.offset + e.count) * 4);
                this.ink.copyWithin(at * 2, e.offset * 2, (e.offset + e.count) * 2);
                this.slot.copyWithin(at, e.offset, e.offset + e.count);
                e.offset = at;
            }
            at += e.count;
        }
        this.count = at;
        this.garbage = 0;
        this.dirty = at > 0 ? [
            [
                0,
                at
            ]
        ] : [];
        this.slotDirty = at > 0 ? [
            [
                0,
                at
            ]
        ] : [];
    }
    clear() {
        this.entries.clear();
        this.count = 0;
        this.garbage = 0;
        this.beamEntries = 0;
        this.solidEntries = 0;
        this.dirty = [];
        this.slotDirty = [];
        this.min.fill(Infinity);
        this.max.fill(-Infinity);
    }
    retire(e) {
        if (e.count > 0) {
            this.position.fill(0, e.offset * 3, (e.offset + e.count) * 3);
            this.mark(this.dirty, e.offset, e.offset + e.count);
            this.garbage += e.count;
        }
        if (e.beams) this.beamEntries--;
        if (e.solid) this.solidEntries--;
    }
    maybeCompact() {
        if (this.garbage > 4096 && this.garbage > this.count * 0.4) this.compact();
    }
    reserve(n) {
        if (this.count + n <= this.capacity) {
            this.maybeCompact();
            return;
        }
        this.compact();
        if (this.count + n <= this.capacity) return;
        const capacity = Math.max(MIN_CAPACITY, Math.ceil((this.count + n) * 1.5));
        const grow = (old, size)=>{
            const next = new old.constructor(capacity * size);
            next.set(old.subarray(0, this.count * size));
            return next;
        };
        this.position = grow(this.position, 3);
        this.normal = grow(this.normal, 4);
        this.color = grow(this.color, 4);
        this.ink = grow(this.ink, 2);
        this.slot = grow(this.slot, 1);
        this.capacity = capacity;
        this.generation++;
        this.dirty = [];
        this.slotDirty = [];
    }
    mark(list, start, end) {
        for (const s of list){
            if (start <= s[1] && end >= s[0]) {
                s[0] = Math.min(s[0], start);
                s[1] = Math.max(s[1], end);
                return;
            }
        }
        if (list.length < 8) {
            list.push([
                start,
                end
            ]);
            return;
        }
        let lo = start, hi = end;
        for (const s of list){
            lo = Math.min(lo, s[0]);
            hi = Math.max(hi, s[1]);
        }
        list.length = 0;
        list.push([
            lo,
            hi
        ]);
    }
}
function growBounds(pool, p) {
    const { min, max } = pool;
    for(let i = 0; i < p.length; i += 3){
        const x = p[i], y = p[i + 1], z = p[i + 2];
        if (x < min[0]) min[0] = x;
        if (x > max[0]) max[0] = x;
        if (y < min[1]) min[1] = y;
        if (y > max[1]) max[1] = y;
        if (z < min[2]) min[2] = z;
        if (z > max[2]) max[2] = z;
    }
}
export function hazy(mesh) {
    return mesh.pattern.some(isHaze);
}
const isHaze = (pattern)=>(pattern & 127) === PATTERN.beam || (pattern & 127) === MIST;
function pack(pool, offset, mesh, slot) {
    const n = mesh.position.length / 3;
    pool.position.set(mesh.position, offset * 3);
    const { normal, color, ink } = pool;
    const mn = mesh.normal, mc = mesh.color, mp = mesh.pattern, mi = mesh.inkId, me = mesh.edge, ms = mesh.sway;
    let mist = 0;
    for(let v = 0; v < n; v++){
        const o4 = (offset + v) * 4;
        normal[o4] = Math.round(mn[v * 3] * 127);
        normal[o4 + 1] = Math.round(mn[v * 3 + 1] * 127);
        normal[o4 + 2] = Math.round(mn[v * 3 + 2] * 127);
        normal[o4 + 3] = Math.round(ms[v] * 127);
        color[o4] = mc[v * 3];
        color[o4 + 1] = mc[v * 3 + 1];
        color[o4 + 2] = mc[v * 3 + 2];
        const pattern = mp[v];
        color[o4 + 3] = pattern;
        if (isHaze(pattern)) mist++;
        const o2 = (offset + v) * 2;
        ink[o2] = mi[v];
        const e = me[v] * EDGE_SCALE;
        ink[o2 + 1] = e >= EDGE_MAX ? EDGE_MAX : e <= 0 ? 0 : Math.round(e);
    }
    pool.slot.fill(slot, offset, offset + n);
    return mist;
}
