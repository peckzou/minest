import { columnIndex, keyX, keyY, keyZ, neighbor, NO_CELL } from '../../core/grid.js';
import { FACTS } from '../../style/facts.js';
import { defineFact } from './api.js';
import { contentKeys, memosOn, regionKey, RegionMemo, registerMemo, saltKey } from './content-keys.fact.js';
import { DIRS, edgeBetween } from './lib.js';
import { KINDS } from '../../core/kinds.js';
import { BULKY, FLOOR_CODES, SOLID, TERRAIN } from './occupancy.fact.js';
import { sunnySide } from './sun.fact.js';
export const FACADE_KINDS = new Set([
    'house',
    'tower',
    'lighthouse',
    'marble',
    'windmill'
]);
const SURFACE = [
    null,
    'street',
    'plaza',
    'garden',
    'water',
    'ground'
];
const ROOF = 6;
function surfaceUnder(occ, cell, out) {
    const y = cell >> 14;
    for(let c = cell;; c -= 1 << 14){
        const fl = occ.floor(c);
        if (fl) {
            out.drop = y - (c >> 14);
            return fl;
        }
        if (c >> 14 === 0) {
            out.drop = y;
            return 4;
        }
        const below = occ.flags(c - (1 << 14));
        if (below & SOLID) {
            out.drop = y - (c >> 14);
            return below & TERRAIN ? 5 : ROOF;
        }
    }
}
const memo = registerMemo(new RegionMemo());
class AlleyMemo {
    cur = new Map();
    prev = new Map();
    prev2 = new Map();
    begin() {
        if (!memosOn()) return;
        this.prev2 = this.prev;
        this.prev = this.cur;
        this.cur = new Map();
    }
    get(id) {
        if (!memosOn()) return undefined;
        const e = this.prev.get(id) ?? this.prev2.get(id);
        if (e) this.cur.set(id, e);
        return e;
    }
    put(id, e) {
        if (memosOn()) this.cur.set(id, e);
    }
    clear() {
        this.cur = new Map();
        this.prev = new Map();
        this.prev2 = new Map();
    }
}
const alleyMemo = registerMemo(new AlleyMemo());
export const facades = defineFact('facades', (f)=>{
    const list = [];
    const byStructure = new Map();
    const digests = new Map();
    const keys = contentKeys(f);
    const k = regionKey();
    const k2 = regionKey();
    memo.begin();
    alleyMemo.begin();
    let env = null;
    const look = lookOf(f);
    const ids = [
        ...f.structures.keys()
    ].sort((a, b)=>a - b);
    for (const id of ids){
        const s = f.structures.get(id);
        if (!FACADE_KINDS.has(s.kind) || !s.cells.length) continue;
        saltKey(keys.around(s.cells, FACTS.facadeReach, k), FACTS.facadeReach);
        let mine = memo.get(id, k);
        if (!mine) {
            mine = facadesOf(f, id, env ??= envOf(f, look));
            memo.put(id, k, mine);
        }
        let digest = 0x2f;
        const kept = alleyMemo.get(id);
        if (kept && kept.list === mine && keys.region(kept.x0, kept.z0, kept.x1, kept.z1, k2) && saltKey(k2, FACTS.alleyMin).a === kept.a && k2.b === kept.b) {
            digest = kept.digest;
        } else {
            const box = {
                x0: 99,
                z0: 99,
                x1: -1,
                z1: -1
            };
            const flags = mine.map((fc)=>inAlley(look, neighbor(fc.cell, fc.dir), box));
            if (flags.some((v, i)=>v !== mine[i].alley)) {
                mine = mine.map((x, i)=>({
                        ...x,
                        alley: flags[i]
                    }));
                memo.put(id, k, mine);
            }
            flags.forEach((v, i)=>{
                if (v) digest = Math.imul(digest, 31) + i + 1 | 0;
            });
            saltKey(keys.region(box.x0, box.z0, box.x1, box.z1, k2), FACTS.alleyMin);
            alleyMemo.put(id, {
                list: mine,
                ...box,
                a: k2.a,
                b: k2.b,
                digest
            });
        }
        digests.set(id, digest);
        if (!mine.length) continue;
        byStructure.set(id, mine);
        for (const fc of mine)list.push(fc);
    }
    let index = null;
    const at = (cell, dir)=>{
        if (!index) {
            index = new Map();
            for (const fc of list)index.set(fc.cell * 4 + fc.dir, fc);
        }
        return index.get(cell * 4 + dir);
    };
    return {
        list,
        byStructure,
        at,
        alleyDigest: (s)=>digests.get(s) ?? 0
    };
});
function lookOf(f) {
    return {
        flags (c) {
            if (c < 0) return 0;
            const k = f.kinds.get(c);
            if (k !== undefined) {
                const info = KINDS[k];
                return (info.solid ? SOLID : 0) | (info.solid || info.building ? BULKY : 0);
            }
            return c >> 14 < f.terrain.height[columnIndex(c & 127, c >> 7 & 127)] ? SOLID | TERRAIN : 0;
        },
        kind: (c)=>f.kinds.get(c),
        floor (c) {
            const k = f.world.floors.get(c);
            return k === undefined ? 0 : FLOOR_CODES.indexOf(k);
        },
        structure: (c)=>f.structureAt.get(c) ?? -1
    };
}
function inAlley(look, c, box) {
    const wall = (n)=>n !== NO_CELL && look.kind(n) !== undefined && (look.flags(n) & BULKY) !== 0;
    const standable = (n)=>n !== NO_CELL && !(look.flags(n) & SOLID) && n >> 14 > 0 && (look.flags(n - (1 << 14)) & SOLID) !== 0;
    const along = (n, axis)=>{
        if (n !== NO_CELL) {
            const x = n & 127, z = n >> 7 & 127;
            if (x - 1 < box.x0) box.x0 = x - 1;
            if (x + 1 > box.x1) box.x1 = x + 1;
            if (z - 1 < box.z0) box.z0 = z - 1;
            if (z + 1 > box.z1) box.z1 = z + 1;
        }
        if (!standable(n)) return false;
        const [a, b, c1, c2] = axis === 'x' ? [
            0,
            2,
            1,
            3
        ] : [
            1,
            3,
            0,
            2
        ];
        if (!wall(neighbor(n, a)) || !wall(neighbor(n, b))) return false;
        return !wall(neighbor(n, c1)) || !wall(neighbor(n, c2));
    };
    for (const axis of [
        'x',
        'z'
    ]){
        if (!along(c, axis)) continue;
        const fwd = axis === 'x' ? 1 : 2;
        const back = axis === 'x' ? 3 : 0;
        let start = c;
        for(let p = neighbor(start, back); along(p, axis); p = neighbor(p, back))start = p;
        if (wall(start)) continue;
        let n = 0;
        for(let p = start; p !== NO_CELL && along(p, axis) && n < FACTS.alleyMin; p = neighbor(p, fwd))n++;
        if (n >= FACTS.alleyMin) return true;
    }
    return false;
}
function envOf(f, look) {
    return {
        occ: look,
        sun: sunnySide(f)
    };
}
function facadesOf(f, id, env) {
    const { occ, sun } = env;
    const reach = FACTS.facadeReach;
    const under = {
        drop: 0
    };
    const s = f.structures.get(id);
    let minY = 99;
    for (const c of s.cells)minY = Math.min(minY, keyY(c));
    const mine = [];
    for (const cell of s.cells){
        for (const dir of DIRS){
            const out = neighbor(cell, dir);
            if (out === NO_CELL || occ.flags(out) & SOLID || occ.structure(out) === id) continue;
            const fc = {
                structure: id,
                kind: s.kind,
                cell,
                dir,
                storey: keyY(cell) - minY + 1,
                faces: 'open',
                dist: 0,
                street: undefined,
                plaza: undefined,
                garden: undefined,
                water: undefined,
                cliff: undefined,
                ground: undefined,
                other: undefined,
                gap: undefined,
                cliffRise: undefined,
                touching: undefined,
                edge: edgeBetween(f, cell, dir),
                drop: 0,
                alley: false,
                sunny: sun.isSunny(dir)
            };
            const outKind = occ.kind(out);
            if (outKind !== undefined && !(occ.flags(out) & BULKY)) fc.touching = outKind;
            let c = cell;
            for(let k = 1; k <= reach; k++){
                c = neighbor(c, dir);
                if (c === NO_CELL) break;
                const fl = occ.flags(c);
                if (fl & TERRAIN) {
                    if (fc.faces === 'open') {
                        fc.faces = 'cliff';
                        fc.dist = k;
                    }
                    fc.cliff = k;
                    fc.cliffRise = f.terrain.height[columnIndex(keyX(c), keyZ(c))] - keyY(cell);
                    break;
                }
                if (fl & BULKY) {
                    const other = occ.structure(c);
                    if (other !== id) {
                        if (fc.faces === 'open') {
                            fc.faces = 'structure';
                            fc.dist = k;
                        }
                        fc.other = other;
                        fc.gap = k - 1;
                    }
                    break;
                }
                const what = surfaceUnder(occ, c, under);
                if (k === 1) fc.drop = under.drop;
                if (what === ROOF) continue;
                const name = SURFACE[what];
                if (fc.faces === 'open') {
                    fc.faces = name;
                    fc.dist = k;
                }
                if (what === 1) fc.street ??= k;
                else if (what === 2) fc.plaza ??= k;
                else if (what === 3) fc.garden ??= k;
                else if (what === 4) fc.water ??= k;
                else fc.ground ??= k;
            }
            mine.push(fc);
        }
    }
    return mine;
}
