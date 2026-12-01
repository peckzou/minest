import { columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { defineFact } from '../../resolve/facts/api.js';
import { socketsOfType } from '../../resolve/facts/plan-index.fact.js';
import { SHIPS } from '../../style/ships.js';
import { portColumn, portPlanOfStructure } from '../roles/port-shape.js';
import { hullClear as hullClearAt, mooringAt, obstacleColumns, planArrival, planDeparture, seaField } from './ship-routes.js';
export function hullSize(ship) {
    switch(ship){
        case 'galleon':
            return {
                stern: -2.85,
                bow: 3.55,
                halfBeam: SHIPS.galleonBeam / 2
            };
        case 'cog':
            return {
                stern: -1.8,
                bow: 2.1,
                halfBeam: SHIPS.cogBeam / 2
            };
        case 'galley':
            return {
                stern: -3.15,
                bow: 3.3,
                halfBeam: SHIPS.galleyBeam / 2 + 0.17
            };
        case 'freighter':
            return {
                stern: -4.61,
                bow: 4.73,
                halfBeam: 0.92
            };
        default:
            return {
                stern: -1.65,
                bow: 1.62,
                halfBeam: SHIPS.bargeBeam / 2
            };
    }
}
const SLOT = 7;
const SLOT_MIN = 4;
const PORT_SLOT = 12;
const PORT_SLOT_MIN = 10;
function portFaces(f) {
    const out = new Map();
    if (!f.shapeReady) return out;
    for (const [id, r] of f.shape.roles){
        if (r.role !== 'port') continue;
        const pp = portPlanOfStructure(f.shape, id);
        if (!pp) continue;
        for(let i = 0; i < pp.port.length; i++){
            const [x, z] = portColumn(pp.port, i, pp.port.depth - 1);
            out.set(columnIndex(x, z), {
                port: id,
                side: pp.port.seaward
            });
        }
    }
    return out;
}
function quayColumns(f) {
    const q = new Uint8Array(SIZE_X * SIZE_Z);
    for (const [c, k] of f.kinds){
        if (k === 'dock' && keyY(c) === 0) q[columnIndex(keyX(c), keyZ(c))] = 2;
    }
    if (f.shapeReady) {
        for (const [id, r] of f.shape.roles){
            if (r.role !== 'quay-wall') continue;
            const s = f.structures.get(id);
            if (!s) continue;
            for (const c of s.cells){
                if (keyY(c) > 1 || f.kinds.has(key(keyX(c), keyY(c) + 1, keyZ(c)))) continue;
                const i = columnIndex(keyX(c), keyZ(c));
                q[i] = Math.max(q[i], keyY(c) + 2);
            }
        }
        for (const [id, r] of f.shape.roles){
            if (r.role !== 'shipyard') continue;
            for (const c of f.structures.get(id)?.cells ?? [])q[columnIndex(keyX(c), keyZ(c))] = 0;
        }
    }
    return q;
}
export function findBerths(f) {
    const quay = quayColumns(f);
    const ports = portFaces(f);
    const blocked = obstacleColumns(f.terrain, f.kinds);
    const W = Math.max(1, Math.round(SHIPS.berthWater));
    const clear = (x, z)=>inColumnBounds(x, z) && blocked[columnIndex(x, z)] === 0;
    const out = [];
    for (const side of [
        0,
        1,
        2,
        3
    ]){
        const [ox, oz] = DIR4[side];
        const along = side === 0 || side === 2 ? 1 : 2;
        const [ax, az] = DIR4[along];
        const wet = (x, z)=>{
            for(let k = 1; k <= W; k++)if (!clear(x + ox * k, z + oz * k)) return false;
            return true;
        };
        const lines = along === 1 ? SIZE_Z : SIZE_X;
        const span = along === 1 ? SIZE_X : SIZE_Z;
        for(let l = 0; l < lines; l++){
            const at = (p)=>along === 1 ? [
                    p,
                    l
                ] : [
                    l,
                    p
                ];
            let p = 0;
            while(p < span){
                const [x, z] = at(p);
                if (!(quay[columnIndex(x, z)] > 0 && wet(x, z))) {
                    p++;
                    continue;
                }
                let e = p;
                while(e + 1 < span){
                    const [nx, nz] = at(e + 1);
                    if (quay[columnIndex(nx, nz)] > 0 && wet(nx, nz)) e++;
                    else break;
                }
                const next = e + 1;
                let i0 = p, i1 = e;
                const [bx, bz] = at(i0 - 1), [fx, fz] = at(i1 + 1);
                if (!(inColumnBounds(bx, bz) && wet(bx, bz))) i0++;
                if (!(inColumnBounds(fx, fz) && wet(fx, fz))) i1--;
                const port = (()=>{
                    let id;
                    for(let q = i0; q <= i1; q++){
                        const [qx, qz] = at(q);
                        const pf = ports.get(columnIndex(qx, qz));
                        if (!pf || pf.side !== side || id !== undefined && pf.port !== id) return undefined;
                        id = pf.port;
                    }
                    return id;
                })();
                const [slot, slotMin] = port !== undefined ? [
                    PORT_SLOT,
                    PORT_SLOT_MIN
                ] : [
                    SLOT,
                    SLOT_MIN
                ];
                const slots = [];
                for(let a = i0, left = i1 - i0 + 1; left > 0;){
                    if (left >= slot + 1 + slotMin) {
                        slots.push([
                            a,
                            a + slot - 1
                        ]);
                        a += slot + 1;
                        left -= slot + 1;
                    } else {
                        slots.push([
                            a,
                            i1
                        ]);
                        left = 0;
                    }
                }
                for (const [s0, s1] of slots){
                    if (s1 - s0 + 1 < 3) continue;
                    const [x0, z0] = at(s0);
                    const water = [];
                    for(let q = s0 - 1; q <= s1 + 1; q++){
                        const [qx, qz] = at(q);
                        for(let k = 1; k <= W; k++)if (inColumnBounds(qx + ox * k, qz + oz * k)) water.push(columnIndex(qx + ox * k, qz + oz * k));
                    }
                    const len = s1 - s0 + 1;
                    const fx0 = along === 1 ? x0 : side === 1 ? x0 + 1 : x0;
                    const fz0 = along === 2 ? z0 : side === 2 ? z0 + 1 : z0;
                    let level = 0;
                    for(let q = s0; q <= s1; q++){
                        const [qx, qz] = at(q);
                        level = Math.max(level, quay[columnIndex(qx, qz)] - 1);
                    }
                    out.push({
                        key: `${x0},${z0},${along},${side}`,
                        x: x0,
                        z: z0,
                        along,
                        out: side,
                        cells: len,
                        face: {
                            ax: fx0,
                            az: fz0,
                            dx: ax,
                            dz: az,
                            len,
                            ox,
                            oz
                        },
                        level,
                        water: [
                            ...new Set(water)
                        ].sort((a, b)=>a - b),
                        ...port !== undefined ? {
                            port
                        } : {}
                    });
                }
                p = next;
            }
        }
    }
    out.sort((a, b)=>b.cells - a.cells || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    return out;
}
export function planningField(f, berth, extra = []) {
    const blocked = obstacleColumns(f.terrain, f.kinds);
    const own = new Set(berth?.water ?? []);
    if (f.shapeReady) {
        for (const s of socketsOfType(f, 'mooring')){
            if (s.dir === undefined) continue;
            const [dx, dz] = DIR4[s.dir];
            const x = keyX(s.cell) + dx, z = keyZ(s.cell) + dz;
            if (!inColumnBounds(x, z)) continue;
            const i = columnIndex(x, z);
            if (!own.has(i)) blocked[i] = 1;
        }
    }
    for (const i of extra)blocked[i] = 1;
    return seaField(blocked);
}
export const SEA_MARGIN = 0.22;
export function planBerth(f, ship, berth, field = planningField(f, berth)) {
    const h = hullSize(ship);
    if (h.bow - h.stern > berth.cells + 0.6) return null;
    const first = hash(f.seed, 'berth-dir', ship, berth.key) % 2 === 0 ? 1 : -1;
    for (const dir of [
        first,
        -first
    ]){
        const m = mooringAt(h, berth.face, dir, SHIPS.alongside, SHIPS.warpGap);
        if (!mooredClear(field, h, m)) continue;
        const arrive = planArrival(field, h, m, SHIPS.edgeIn, SEA_MARGIN);
        if (!arrive) continue;
        const leave = planDeparture(field, h, m, SHIPS.edgeIn, SEA_MARGIN);
        if (!leave) continue;
        return {
            ship,
            berth,
            dir,
            mooring: m,
            lanes: [
                arrive.path.points,
                leave.path.points
            ]
        };
    }
    return null;
}
export function mooredClear(field, h, m) {
    return hullClearAt(field, h, m.x, m.z, m.yaw, SHIPS.alongside * 0.5) && hullClearAt(field, h, m.wx, m.wz, m.yaw, 0.1);
}
export const BIG_SHIPS = [
    'galleon',
    'galley',
    'cog'
];
export const PORT_SHIPS = [
    'freighter',
    ...BIG_SHIPS
];
const PLANNED = new Map();
export const harbour = defineFact('harbour', (f)=>{
    const berths = findBerths(f);
    if (!berths.length) return {
        berths,
        plans: []
    };
    const own = {
        ...berths[0],
        water: [
            ...new Set(berths.flatMap((b)=>b.water))
        ]
    };
    const field = planningField(f, own);
    let h = 2166136261;
    for(let i = 0; i < field.blocked.length; i++)h = Math.imul(h ^ field.blocked[i], 16777619);
    const key = `${f.seed}|${h >>> 0}|${berths.map((b)=>`${b.key}/${b.cells}/${b.level}/${b.port ?? ''}`).join(';')}|${SHIPS.shipsMax}`;
    const cached = PLANNED.get(key);
    if (cached) return {
        berths,
        plans: cached.map((p)=>({
                ...p,
                berth: berths.find((b)=>b.key === p.berth.key)
            }))
    };
    const plans = [];
    let used = 0;
    for (const b of berths){
        if (used >= Math.round(SHIPS.shipsMax)) break;
        let lead = null;
        for (const ship of b.port !== undefined ? PORT_SHIPS : BIG_SHIPS){
            if (!lead) {
                lead = planBerth(f, ship, b, field);
                if (lead) plans.push(lead);
            } else {
                const h2 = hullSize(ship);
                if (h2.bow - h2.stern > b.cells + 0.6) continue;
                const m = mooringAt(h2, b.face, lead.dir, SHIPS.alongside, SHIPS.warpGap);
                if (mooredClear(field, h2, m)) plans.push({
                    ship,
                    berth: b,
                    dir: lead.dir,
                    mooring: m,
                    lanes: lead.lanes
                });
            }
        }
        if (lead) used++;
    }
    PLANNED.set(key, plans);
    if (PLANNED.size > 6) PLANNED.delete(PLANNED.keys().next().value);
    return {
        berths,
        plans
    };
});
export function zoneGap(s, x, z) {
    const dx = x - s.x, dz = z - s.z;
    const along = dx * s.hx + dz * s.hz;
    const across = Math.abs(-dx * s.hz + dz * s.hx);
    const a = Math.max(s.stern, Math.min(s.bow, along));
    return Math.hypot(along - a, across) - s.half;
}
export function berthZones(f) {
    const out = [];
    for (const p of harbour(f).plans){
        const h = hullSize(p.ship);
        const m = p.mooring;
        for (const [x, z] of [
            [
                m.x,
                m.z
            ],
            [
                m.wx,
                m.wz
            ]
        ]){
            out.push({
                x,
                z,
                hx: Math.sin(m.yaw),
                hz: Math.cos(m.yaw),
                stern: h.stern - 0.6,
                bow: h.bow + 0.6,
                half: h.halfBeam + SHIPS.warpGap + 0.5
            });
        }
    }
    return out;
}
export function shipLanes(f) {
    const lanes = harbour(f).plans.flatMap((p)=>p.lanes.map((points)=>({
                points,
                half: hullSize(p.ship).halfBeam + 0.9
            })));
    return (x, z)=>lanes.some(({ points, half })=>{
            for(let i = 1; i < points.length; i++){
                const a = points[i - 1], b = points[i];
                const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez || 1;
                const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2));
                if (Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z) < half) return true;
            }
            return false;
        });
}
export const edgeWater = defineFact('edgeWater', (f)=>{
    const m = new Uint8Array(SIZE_X * SIZE_Z);
    const free = (x, z)=>inColumnBounds(x, z) && f.terrain.height[columnIndex(x, z)] === 0 && !f.kinds.has(key(x, 0, z));
    const stack = [];
    for(let i = 0; i < SIZE_X; i++){
        for (const [x, z] of [
            [
                i,
                0
            ],
            [
                i,
                SIZE_Z - 1
            ],
            [
                0,
                i
            ],
            [
                SIZE_X - 1,
                i
            ]
        ]){
            if (free(x, z) && !m[columnIndex(x, z)]) {
                m[columnIndex(x, z)] = 1;
                stack.push(columnIndex(x, z));
            }
        }
    }
    while(stack.length){
        const c = stack.pop();
        const x = c % SIZE_X, z = (c - x) / SIZE_X;
        for (const [dx, dz] of DIR4){
            const ax = x + dx, az = z + dz;
            if (free(ax, az) && !m[columnIndex(ax, az)]) {
                m[columnIndex(ax, az)] = 1;
                stack.push(columnIndex(ax, az));
            }
        }
    }
    return m;
});
