import { columnIndex, keyX, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { styleVersion } from '../../core/style.js';
import { contentKeys, memosOn, regionKey } from '../facts/content-keys.fact.js';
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
function mixString(h, s) {
    h = mix(h, s.length);
    for(let i = 0; i < s.length; i++)h = mix(h, s.charCodeAt(i));
    return h;
}
function mixValue(h, v) {
    switch(typeof v){
        case 'number':
            if (Number.isInteger(v) && v >= -0x80000000 && v <= 0x7fffffff) return mix(mix(h, 1), v);
            return mixString(mix(h, 2), String(v));
        case 'string':
            return mixString(mix(h, 3), v);
        case 'boolean':
            return mix(mix(h, 4), v ? 1 : 0);
        case 'undefined':
            return mix(h, 5);
        case 'object':
            {
                if (v === null) return mix(h, 6);
                if (Array.isArray(v)) {
                    h = mix(mix(h, 7), v.length);
                    for (const x of v)h = mixValue(h, x);
                    return h;
                }
                const rec = v;
                const keys = Object.keys(rec).sort();
                h = mix(mix(h, 8), keys.length);
                for (const k of keys)h = mixValue(mixString(h, k), rec[k]);
                return h;
            }
        default:
            return mixString(mix(h, 9), String(v));
    }
}
const SEED_A = 0x1f83d9ab;
const SEED_B = 0x5be0cd19;
const codes = new Map();
function codeOf(str) {
    if (str === undefined) return NO_CODE;
    let c = codes.get(str);
    if (!c) {
        if (codes.size > 1 << 16) codes.clear();
        codes.set(str, c = {
            a: fmix(mixString(SEED_A, str)),
            b: fmix(mixString(SEED_B ^ 0x3a, str))
        });
    }
    return c;
}
const NO_CODE = {
    a: 0x51ed270b,
    b: 0x2c1b3c6d
};
const EMPTY_LANE = {
    a: SEED_A,
    b: SEED_B
};
export class OutputLanes {
    lanes = new Map();
    owner = new Map();
    orphan = {
        a: SEED_A,
        b: SEED_B
    };
    lane(s) {
        let l = this.lanes.get(s);
        if (!l) this.lanes.set(s, l = {
            a: SEED_A,
            b: SEED_B
        });
        return l;
    }
    str(l, str, fresh) {
        if (str === undefined) {
            l.a = mix(l.a, 0x7f);
            l.b = mix(l.b, 0x7e);
        } else if (fresh) {
            let a = mix(l.a, str.length);
            let b = mix(l.b, str.length ^ 0x99);
            for(let i = 0; i < str.length; i++){
                const ch = str.charCodeAt(i);
                a = mix(a, ch);
                b = mix(b, ch ^ 0x5a5a);
            }
            l.a = a;
            l.b = b;
        } else {
            const c = codeOf(str);
            l.a = mix(l.a, c.a);
            l.b = mix(l.b, c.b);
        }
    }
    num(l, n) {
        const v = n === undefined ? -0x7ffffff1 : n | 0;
        if (n !== undefined && v !== n) {
            this.str(l, String(n), true);
            return;
        }
        l.a = mix(l.a, v);
        l.b = mix(l.b, v ^ 0x6b43a9b5);
    }
    obj(l, o) {
        if (o === undefined) return this.num(l, undefined);
        l.a = mixValue(mix(l.a, 0x0b), o);
        l.b = mixValue(mix(l.b, 0x0c), o);
    }
    role(s, role, rule) {
        const l = this.lane(s);
        this.num(l, 1);
        this.str(l, role, false);
        this.str(l, rule, false);
    }
    tag(s, tag) {
        const l = this.lane(s);
        this.num(l, 2);
        this.str(l, tag, false);
    }
    featureHash(f) {
        const l = {
            a: SEED_A,
            b: SEED_B
        };
        this.num(l, 3);
        this.str(l, f.id, true);
        this.str(l, f.type, false);
        this.num(l, f.cell);
        this.num(l, f.dir);
        this.num(l, f.edge);
        this.num(l, f.region);
        this.str(l, f.variant, false);
        this.obj(l, f.params);
        this.str(l, f.rule, false);
        return l;
    }
    feature(f, h) {
        this.owner.set(f.id, f.structure);
        const l = this.lane(f.structure);
        l.a = mix(l.a, h.a);
        l.b = mix(l.b, h.b);
    }
    socketHash(s) {
        const l = {
            a: SEED_A,
            b: SEED_B
        };
        this.num(l, 4);
        this.str(l, s.id, true);
        this.str(l, s.type, false);
        this.num(l, s.cell);
        this.num(l, s.dir);
        this.num(l, s.structure);
        this.str(l, s.owner, true);
        this.str(l, s.name, false);
        this.str(l, s.rule, false);
        return l;
    }
    socket(s, h) {
        const at = (s.owner !== undefined ? this.owner.get(s.owner) : undefined) ?? s.structure;
        const l = at === undefined ? this.orphan : this.lane(at);
        l.a = mix(l.a, h.a);
        l.b = mix(l.b, h.b);
    }
    get orphanA() {
        return this.orphan.a;
    }
    get orphanB() {
        return this.orphan.b;
    }
    of(s) {
        return this.lanes.get(s) ?? EMPTY_LANE;
    }
    laneA(s) {
        return this.lanes.get(s)?.a ?? SEED_A;
    }
    laneB(s) {
        return this.lanes.get(s)?.b ?? SEED_B;
    }
}
class RuleMemo {
    cur = new Map();
    prev = new Map();
    prev2 = new Map();
    begin() {
        this.prev2 = this.prev;
        this.prev = this.cur;
        this.cur = new Map();
    }
    get(k, a, b) {
        let e = this.prev.get(k);
        if (!e || e.a !== a || e.b !== b) e = this.prev2.get(k);
        if (!e || e.a !== a || e.b !== b) return undefined;
        this.cur.set(k, e);
        return e;
    }
}
const memos = new WeakMap();
class FindMemo {
    cur = new Map();
    prev = new Map();
    prev2 = new Map();
    begin() {
        this.prev2 = this.prev;
        this.prev = this.cur;
        this.cur = new Map();
    }
    get(k, a, b) {
        let e = this.prev.get(k);
        if (!e || e.a !== a || e.b !== b) e = this.prev2.get(k);
        if (!e || e.a !== a || e.b !== b) return undefined;
        this.cur.set(k, e);
        return e.found;
    }
}
const findMemos = new WeakMap();
function growBox(box, c) {
    const x = keyX(c), z = keyZ(c);
    if (x < box.x0) box.x0 = x;
    if (x > box.x1) box.x1 = x;
    if (z < box.z0) box.z0 = z;
    if (z > box.z1) box.z1 = z;
}
export class ShapeReuse {
    facts;
    lanes;
    emitter;
    byColumn = null;
    scopes = new Map();
    boxes = new Map();
    k = regionKey();
    style = styleVersion();
    recording = null;
    constructor(facts, lanes, emitter){
        this.facts = facts;
        this.lanes = lanes;
        this.emitter = emitter;
    }
    emitted(call) {
        this.recording?.push(call);
    }
    columns() {
        if (this.byColumn) return this.byColumn;
        const cols = new Array(SIZE_X * SIZE_Z);
        for (const [c, id] of this.facts.structureAt){
            const i = columnIndex(keyX(c), keyZ(c));
            const list = cols[i];
            if (!list) cols[i] = [
                id
            ];
            else if (!list.includes(id)) list.push(id);
        }
        return this.byColumn = cols;
    }
    boxOf(s) {
        let box = this.boxes.get(s);
        if (box) return box;
        box = {
            x0: 99,
            z0: 99,
            x1: -1,
            z1: -1
        };
        const st = this.facts.structures.get(s);
        for (const c of st.cells)growBox(box, c);
        for (const e of st.edges){
            growBox(box, e >> 1);
            growBox(box, (e >> 1) + (e & 1 ? 256 : 1));
        }
        this.boxes.set(s, box);
        return box;
    }
    scope(s, reach) {
        const sk = s * 16 + reach;
        let sc = this.scopes.get(sk);
        if (sc) return sc;
        const own = this.boxOf(s);
        const box = {
            ...own
        };
        const cols = this.columns();
        const near = [];
        for(let z = Math.max(0, own.z0 - reach); z <= Math.min(SIZE_Z - 1, own.z1 + reach); z++){
            for(let x = Math.max(0, own.x0 - reach); x <= Math.min(SIZE_X - 1, own.x1 + reach); x++){
                const list = cols[columnIndex(x, z)];
                if (!list) continue;
                for (const id of list){
                    if (id === s || near.includes(id)) continue;
                    near.push(id);
                    const nb = this.boxOf(id);
                    if (nb.x0 < box.x0) box.x0 = nb.x0;
                    if (nb.x1 > box.x1) box.x1 = nb.x1;
                    if (nb.z0 < box.z0) box.z0 = nb.z0;
                    if (nb.z1 > box.z1) box.z1 = nb.z1;
                }
            }
        }
        const k = contentKeys(this.facts).region(box.x0 - reach, box.z0 - reach, box.x1 + reach, box.z1 + reach, this.k);
        sc = {
            a: k.a,
            b: k.b,
            near
        };
        this.scopes.set(sk, sc);
        return sc;
    }
    keyFor(rule, s, ctx, salt) {
        const sc = this.scope(s, rule.local);
        const L = this.lanes;
        const own = L.of(s);
        let a = mix(mix(mix(mix(sc.a, salt), this.style), s), own.a);
        let b = mix(mix(mix(mix(sc.b, salt), this.style), s), own.b);
        for (const id of sc.near){
            const l = L.of(id);
            a = mix(a, l.a);
            b = mix(b, l.b);
        }
        if (rule.localAlso) {
            const also = rule.localAlso(ctx, s);
            a = mix(a, also);
            b = mix(b, also ^ 0x3c6ef372);
        }
        return {
            a: fmix(mix(a, L.orphanA)),
            b: fmix(mix(b, L.orphanB))
        };
    }
    find(rule, ctx) {
        const each = rule.findEach;
        let memo = findMemos.get(rule);
        if (!memo) findMemos.set(rule, memo = new FindMemo());
        memo.begin();
        const out = [];
        for (const st of each.over(ctx)){
            const { a, b } = this.keyFor(rule, st.id, ctx, 0x0f1d);
            const key = String(st.id);
            let found = memo.get(key, a, b);
            if (!found) {
                found = each.find(ctx, st);
                memo.cur.set(key, {
                    a,
                    b,
                    found
                });
            }
            for (const c of found)out.push(c);
        }
        return out;
    }
    apply(rule, c, ctx, out, run) {
        if (!memosOn() || rule.local === undefined || c.structure === undefined) return run(out);
        let memo = memos.get(rule);
        if (!memo) memos.set(rule, memo = new RuleMemo());
        const { a, b } = this.keyFor(rule, c.structure, ctx, 0x0a99);
        const key = c.key === undefined ? `${c.anchor}` : `${c.anchor}:${typeof c.key}:${c.key}`;
        const hit = memo.get(key, a, b);
        if (hit && this.canReplay(hit)) {
            for (const call of hit.calls){
                if (call.m === 'role') out.role(call.s, call.role);
                else if (call.m === 'tag') out.tag(call.s, call.tag);
                else if (call.m === 'feature') this.emitter.putFeature(call.f, call.h);
                else this.emitter.putSocket(call.s, call.h);
            }
            return;
        }
        const calls = [];
        this.recording = calls;
        try {
            run(out);
        } finally{
            this.recording = null;
        }
        const renamed = calls.some((x)=>x.m === 'feature' ? x.f.id !== x.base : x.m === 'socket' && x.s.id !== x.base);
        memo.cur.set(key, {
            a,
            b,
            calls,
            renamed
        });
    }
    canReplay(entry) {
        const calls = entry.calls;
        if (!entry.renamed) {
            for (const call of calls){
                if (call.m === 'feature' ? this.emitter.hasId(call.f.id) : call.m === 'socket' && this.emitter.hasId(call.s.id)) return false;
            }
            return true;
        }
        let taken = null;
        for (const call of calls){
            if (call.m !== 'feature' && call.m !== 'socket') continue;
            const want = call.m === 'feature' ? call.f.id : call.s.id;
            let id = call.base;
            for(let n = 2; this.emitter.hasId(id) || taken?.has(id); n++)id = `${call.base}~${n}`;
            if (id !== want) return false;
            (taken ??= new Set()).add(id);
        }
        return true;
    }
    beginRule(rule) {
        if (!memosOn() || rule.local === undefined) return;
        let memo = memos.get(rule);
        if (!memo) memos.set(rule, memo = new RuleMemo());
        memo.begin();
    }
}
