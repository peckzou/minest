import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, opposite, turn } from '../../core/grid.js';
import { PORT } from '../../style/port.js';
import { SHIPS } from '../../style/ships.js';
import { deckTaken, DIRS, dockSide, freeWater, isShore } from './dock-shape.js';
export function portColumn(p, i, r) {
    const [ax, az] = DIR4[p.along], [sx, sz] = DIR4[p.seaward];
    return [
        p.x0 + ax * i + sx * r,
        p.z0 + az * i + sz * r
    ];
}
export function portCell(p, i, r) {
    const [x, z] = portColumn(p, i, r);
    return key(x, 0, z);
}
export function portPoint(p, a, b) {
    const [ax, az] = DIR4[p.along], [sx, sz] = DIR4[p.seaward];
    const [cx, cz] = portColumn(p, 0, p.depth - 1);
    const fx = cx + 0.5 + sx * 0.5 - ax * 0.5, fz = cz + 0.5 + sz * 0.5 - az * 0.5;
    return [
        fx + ax * a - sx * b,
        fz + az * a - sz * b
    ];
}
export function portCoords(p, x, z) {
    const [ax, az] = DIR4[p.along], [sx, sz] = DIR4[p.seaward];
    const [fx, fz] = portPoint(p, 0, 0);
    const dx = x - fx, dz = z - fz;
    return [
        dx * ax + dz * az,
        -(dx * sx + dz * sz)
    ];
}
export const yawOfDir = (d)=>Math.atan2(DIR4[d][0], DIR4[d][1]);
export function portOf(f, cells, rules, quayWall = ()=>false) {
    if (cells.length < rules.minLength * (rules.minDepth - 1)) return null;
    const mine = new Set();
    for (const c of cells)if (keyY(c) === 0) mine.add(c);
    if (mine.size < rules.minLength * (rules.minDepth - 1)) return null;
    let best = null;
    let bestArea = 0;
    for (const landward of DIRS){
        const found = bestFacing(f, mine, landward, rules, quayWall);
        if (found && found.length * found.depth > bestArea) {
            best = found;
            bestArea = found.length * found.depth;
        }
    }
    return best;
}
function columnUV(landward, u, v) {
    switch(landward){
        case 0:
            return [
                u,
                v
            ];
        case 2:
            return [
                u,
                -v
            ];
        case 3:
            return [
                v,
                u
            ];
        default:
            return [
                -v,
                u
            ];
    }
}
function bestFacing(f, mine, landward, rules, quayWall) {
    const seaward = opposite(landward);
    const along = landward === 0 || landward === 2 ? 1 : 2;
    const uvOf = (c)=>{
        const x = keyX(c), z = keyZ(c);
        return landward === 0 ? [
            x,
            z
        ] : landward === 2 ? [
            x,
            -z
        ] : landward === 3 ? [
            z,
            x
        ] : [
            z,
            -x
        ];
    };
    let u0 = 99, u1 = -99, v0 = 99, v1 = -99;
    for (const c of mine){
        const [u, v] = uvOf(c);
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
    }
    const has = (u, v)=>{
        const [x, z] = columnUV(landward, u, v);
        return inColumnBounds(x, z) && mine.has(key(x, 0, z));
    };
    const land = (u, v)=>{
        const [x, z] = columnUV(landward, u, v);
        return inColumnBounds(x, z) && f.terrain.height[columnIndex(x, z)] >= 1;
    };
    const runs = new Map();
    const runAt = (u, v)=>{
        const k = (u + 64) * 256 + (v + 64);
        let n = runs.get(k);
        if (n === undefined) {
            n = 0;
            while(has(u, v + n))n++;
            runs.set(k, n);
        }
        return n;
    };
    const [sx, sz] = DIR4[seaward];
    let best = null;
    let bestArea = 0;
    for(let r0 = v0 - 1; r0 <= v1; r0++){
        for(let depth = rules.minDepth; r0 + depth - 1 <= v1; depth++){
            const ok = [];
            const shore = [];
            const inner = [];
            let any = false;
            for(let u = u0; u <= u1; u++){
                const i = u - u0;
                const row0 = has(u, r0);
                const deep = runAt(u, r0 + 1) >= depth - 1;
                any ||= deep;
                let good = deep && (row0 || land(u, r0));
                if (good) {
                    const [ox, oz] = columnUV(landward, u, r0 + depth - 1);
                    for(let k = 1; k <= rules.water && good; k++)if (!freeWater(f, ox + sx * k, oz + sz * k)) good = false;
                }
                ok[i] = good;
                inner[i] = row0;
                if (row0) {
                    const [x, z] = columnUV(landward, u, r0);
                    const c = key(x, 0, z);
                    const side = dockSide(f, c, landward);
                    shore[i] = isShore(side) || side === 'solid' && quayWall(neighborCell(c, landward));
                } else shore[i] = true;
            }
            if (!any) break;
            for(let a = 0; a < ok.length;){
                if (!ok[a]) {
                    a++;
                    continue;
                }
                let b = a;
                while(b + 1 < ok.length && ok[b + 1])b++;
                for(let len = b - a + 1; len >= rules.minLength && len * depth > bestArea; len--){
                    let hit = false;
                    for(let s = a; s + len - 1 <= b; s++){
                        let sh = 0, dk = 0;
                        for(let i = s; i < s + len; i++){
                            if (shore[i]) sh++;
                            if (inner[i]) dk++;
                        }
                        if (sh * 2 < len || dk * 3 < len) continue;
                        const [x0, z0] = columnUV(landward, u0 + s, r0);
                        best = {
                            landward,
                            seaward,
                            along,
                            x0,
                            z0,
                            length: len,
                            depth
                        };
                        bestArea = len * depth;
                        hit = true;
                        break;
                    }
                    if (hit) break;
                }
                a = b + 1;
            }
        }
    }
    return best;
}
function neighborCell(c, d) {
    return key(keyX(c) + DIR4[d][0], keyY(c), keyZ(c) + DIR4[d][1]);
}
const MEDIUM_CLEAR = 3.3;
export function craneKinds(length) {
    if (length < 6) return [];
    if (length <= 9) return [
        'medium'
    ];
    if (length <= 13) return [
        'large',
        'medium'
    ];
    const n = Math.min(4, 2 * Math.floor(length / 6) - 1);
    return Array.from({
        length: n
    }, (_, k)=>k % 2 === 0 ? 'large' : 'medium');
}
export function cranesOf(length) {
    const kinds = craneKinds(length);
    const n = kinds.length;
    const step = n <= 3 ? 5 : Math.max(4, Math.floor((length - 5) / 3));
    const at = kinds.map((_, k)=>Math.min(3.5 + k * step, length - (k === 0 ? 2.5 : 1.5)));
    return kinds.map((kind, k)=>{
        if (kind === 'medium') return {
            kind,
            at: at[k],
            lo: at[k],
            hi: at[k]
        };
        const lo = k === 0 ? 1.1 : at[k - 1] + MEDIUM_CLEAR;
        const hi = k === n - 1 ? length - 1.1 : at[k + 1] - MEDIUM_CLEAR;
        return {
            kind,
            at: at[k],
            lo: Math.min(lo, at[k]),
            hi: Math.max(hi, at[k])
        };
    });
}
export function yardOf(p, taken = ()=>false) {
    const rows = [];
    for(let r = p.depth - 3; r >= 0; r--)rows.push(r);
    const front = Math.max(0, p.depth - 4);
    const stacks = [];
    const free = (i, r, n)=>{
        for(let k = 0; k < n; k++)if (i + k >= p.length || taken(i + k, r)) return false;
        return true;
    };
    let office = null;
    let pile = null;
    if (p.length >= 4 && free(0, front, 1) && free(1, front, 2) && free(3, front, 1)) {
        office = {
            i: 0,
            r: front
        };
        stacks.push({
            i: 1,
            r: front,
            max: 1,
            unpack: true
        });
        pile = {
            i: 3,
            r: front
        };
    }
    for (const r of rows){
        for(let i = 1; i + 1 < p.length;){
            if (aisleAt(i) || aisleAt(i + 1) || office && r === front && i === 1) {
                i += aisleAt(i) ? 1 : aisleAt(i + 1) ? 2 : 2;
                continue;
            }
            if (free(i, r, 2)) {
                stacks.push({
                    i,
                    r,
                    max: 3
                });
                i += 2;
            } else i++;
        }
    }
    const masts = [];
    const back = rows[rows.length - 1] ?? 0;
    for (const [i, end] of [
        [
            0,
            -1
        ],
        [
            p.length - 1,
            1
        ]
    ])if (p.length >= 6 && !taken(i, back)) masts.push({
        i,
        r: back,
        end
    });
    return {
        stacks: stacks.sort((a, b)=>a.r - b.r || a.i - b.i),
        office,
        pile,
        masts,
        rows
    };
}
export const aisleAt = (i)=>i === 3 || i > 3 && (i - 3) % 5 === 0;
export function portDirs(p) {
    return {
        along: p.along,
        back: turn(p.along, 2),
        landward: p.landward,
        seaward: p.seaward
    };
}
export function portPlanOf(f, cells, rules, quayWall) {
    const port = portOf(f, cells, rules, quayWall);
    if (!port) return null;
    const taken = (i, r)=>deckTaken(f, portCell(port, i, r));
    const yard = yardOf(port, taken);
    const cranes = cranesOf(port.length).filter((c)=>{
        const i = Math.floor(c.at);
        return [
            i - 1,
            i,
            i + 1
        ].every((k)=>k < 0 || k >= port.length || !taken(k, port.depth - 1) && !taken(k, port.depth - 2));
    });
    return {
        port,
        yard,
        cranes
    };
}
export function portRules() {
    return {
        minLength: PORT.minLength,
        minDepth: PORT.minDepth,
        water: Math.max(1, Math.round(SHIPS.berthWater))
    };
}
export function quayWallsOf(plan) {
    return (cell)=>{
        const id = plan.structureAt.get(cell);
        return id !== undefined && plan.roles.get(id)?.role === 'quay-wall';
    };
}
export function portPlanOfStructure(plan, id) {
    if (plan.roles.get(id)?.role !== 'port') return null;
    const s = plan.structures.get(id);
    return s ? portPlanOf(plan, s.cells, portRules(), quayWallsOf(plan)) : null;
}
