import { CELL_H, columnIndex, inBounds, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, SIZE_Y } from '../core/grid.js';
import { compose, rotationX, rotationY, rotationZ, scaling, translation } from '../core/mat4.js';
import { modelCells, modelScale } from './models.js';
import { stepTraveller } from './travel.js';
import { fxPose, motionOf, movePose, PIECES } from './motions.js';
export const ROOM_BASE = 10_000_000;
export const SCALES = [
    0.5,
    0.75,
    1,
    1.5,
    2,
    3
];
export const MOST = 160;
export let occupied = new Set();
export let sights = [];
const solidTop = new Set([
    'marble',
    'dock',
    'arch'
]);
export function mayStand(world, terrain, m, p, others) {
    const [w, d] = modelCells(m, p.s, Math.round(p.r / 2));
    for(let x = p.x; x < p.x + w; x++){
        for(let z = p.z; z < p.z + d; z++){
            if (!inColumnBounds(x, z) || p.y >= SIZE_Y) return 'outside';
            const h = terrain.height[columnIndex(x, z)], c = key(x, p.y, z);
            if (world.blocks.has(c) || others.has(c)) return 'taken';
            const under = p.y > 0 ? world.blocks.get(key(x, p.y - 1, z)) : undefined;
            if (h === p.y && (p.y > 0 || h === 0)) continue;
            if (h > p.y || !under || !solidTop.has(under.kind === 'auto' ? 'marble' : under.kind)) return 'level';
        }
    }
    return 'ok';
}
export function cellsOf(m, p) {
    const [w, d] = modelCells(m, p.s, Math.round(p.r / 2)), out = [];
    const up = Math.max(1, Math.ceil(m.d[1] * modelScale(m) * p.s / CELL_H - 0.3));
    for(let x = p.x; x < p.x + w; x++)for(let z = p.z; z < p.z + d; z++)for(let y = p.y; y < p.y + up; y++)if (inBounds(x, y, z)) out.push(key(x, y, z));
    return out;
}
export function decorRefuses(e) {
    if (occupied.size === 0) return false;
    if (e.type === 'placeBlock') return occupied.has(e.cell);
    if (e.type === 'land') {
        const cols = new Set([
            ...e.up,
            ...e.down
        ]);
        for (const c of occupied)if (cols.has(columnIndex(keyX(c), keyZ(c)))) return true;
    }
    if (e.type === 'eraseBlock') {
        const x = keyX(e.cell), y = keyY(e.cell) + 1, z = keyZ(e.cell);
        return y < SIZE_Y && occupied.has(key(x, y, z)) && !occupied.has(e.cell);
    }
    return false;
}
const round = (v)=>Math.round(v * 1000) / 1000;
export function createDecor(host) {
    let list = [], next = 1, selected = null, hidden = false;
    const seenIds = new Set();
    const drawn = new Map();
    let twos = 0;
    const fresh = new Set();
    const past = [], future = [];
    let ring = {
        handle: null,
        n: null
    };
    const frameOf = (p, m)=>{
        const [w, d] = modelCells(m, p.s, Math.round(p.r / 2)), k = modelScale(m) * p.s;
        const y = p.y === 0 ? SEA_Y : p.y * CELL_H;
        return compose(translation(p.x + w / 2, y, p.z + d / 2), rotationY(-p.r * Math.PI / 4), scaling(k));
    };
    const taken = (but = null)=>{
        const out = new Set();
        for (const p of list){
            const m = host.info(p.id);
            const move = m && p.n !== but ? motionOf(m).move : null;
            if (m && p.n !== but && move !== 'drive' && move !== 'fly') for (const c of cellsOf(m, p))out.add(c);
        }
        return out;
    };
    const draw = ()=>{
        const seen = new Set();
        for (const p of hidden ? [] : list){
            const m = host.info(p.id);
            if (!m) continue;
            seen.add(p.n);
            const k = JSON.stringify(p), was = drawn.get(p.n), base = frameOf(p, m);
            if (was?.key === k) continue;
            if (was) {
                was.key = k;
                was.base = was.now = base;
                was.trip = null;
                was.handle?.setMatrix(base);
                continue;
            }
            const entry = {
                key: k,
                handle: null,
                wheel: null,
                trip: null,
                now: base,
                born: 0,
                base,
                motion: motionOf(m),
                r: p.n * 0.618 % 1,
                fx: []
            };
            drawn.set(p.n, entry);
            void host.mesh(p.id).then((mesh)=>{
                if (drawn.get(p.n) !== entry) return;
                entry.handle = host.spawn(mesh.body, entry.base);
                entry.handle.setParams(1, entry.r * 6, 0, 0);
                if (mesh.wheel) {
                    entry.wheel = host.spawn(mesh.wheel, entry.base);
                    entry.wheel.setParams(1, 0, 0, 0);
                }
                entry.born = performance.now();
                if (fresh.delete(p.n)) {
                    const k = modelScale(m) * p.s;
                    host.landed([
                        entry.base[12],
                        entry.base[13] + 0.03,
                        entry.base[14]
                    ], Math.max(m.d[0], m.d[2]) * k, !seenIds.has(p.id));
                }
                seenIds.add(p.id);
                for (const f of entry.motion.fx)for(let i = 0; i < PIECES[f]; i++)entry.fx.push({
                    f,
                    i,
                    h: host.piece(f, i)
                });
            }, ()=>void drawn.delete(p.n));
        }
        for (const [n, d] of drawn){
            if (seen.has(n)) continue;
            d.handle?.release();
            d.wheel?.release();
            for (const x of d.fx)x.h.release();
            drawn.delete(n);
        }
    };
    const seeing = ()=>{
        const out = [];
        for (const p of list){
            const m = host.info(p.id), mv = m ? motionOf(m).move : null;
            if (!m || mv === 'drive' || mv === 'fly' || m.k === 'object' && p.s < 1.5 || m.k === 'fixture' && p.s < 1.5) continue;
            const [w, d] = modelCells(m, p.s, Math.round(p.r / 2)), cx = p.x + Math.floor(w / 2), cz = p.z + Math.floor(d / 2);
            for (const [x, z, dir] of [
                [
                    cx,
                    p.z + d,
                    0
                ],
                [
                    p.x - 1,
                    cz,
                    1
                ],
                [
                    cx,
                    p.z - 1,
                    2
                ],
                [
                    p.x + w,
                    cz,
                    3
                ]
            ])if (inBounds(x, p.y, z) && inColumnBounds(x, z)) out.push({
                cell: key(x, p.y, z),
                dir
            });
        }
        return out;
    };
    const newRoom = ()=>{
        for(;;){
            const u = 1 + Math.floor(Math.random() * 8_000_000);
            if (!list.some((q)=>q.u === u)) return u;
        }
    };
    const settle = (told = true)=>{
        occupied = hidden ? new Set() : taken();
        sights = hidden ? [] : seeing();
        draw();
        host.moved();
        if (told) host.changed();
    };
    const step = (to)=>{
        past.push(list);
        if (past.length > 60) past.shift();
        future.length = 0;
        list = to;
        settle();
    };
    const find = (n)=>list.find((p)=>p.n === n);
    const api = {
        get list () {
            return list;
        },
        get selected () {
            return selected !== null && find(selected) ? selected : null;
        },
        get canUndo () {
            return past.length > 0;
        },
        get canRedo () {
            return future.length > 0;
        },
        load (rows) {
            list = [];
            for (const r of Array.isArray(rows) ? rows.slice(0, MOST) : []){
                if (!Array.isArray(r) || typeof r[0] !== 'string' || !host.info(r[0])) continue;
                const [x, y, z, t, s, u] = r.slice(1).map(Number);
                if (![
                    x,
                    y,
                    z,
                    t,
                    s
                ].every(Number.isFinite) || !inColumnBounds(x, z) || y < 0 || y >= SIZE_Y) continue;
                list.push({
                    n: next++,
                    id: r[0],
                    x: x | 0,
                    y: y | 0,
                    z: z | 0,
                    r: ((t | 0) % 8 + 8) % 8,
                    s: SCALES.includes(s) ? s : 1,
                    u: Number.isInteger(u) && u > 0 && !list.some((q)=>q.u === u) ? u : newRoom()
                });
            }
            settle(false);
        },
        rows: ()=>list.map((p)=>[
                    p.id,
                    p.x,
                    p.y,
                    p.z,
                    p.r,
                    p.s,
                    ...p.u ? [
                        p.u
                    ] : []
                ]),
        where: (n)=>{
            const at = drawn.get(n)?.now;
            return at ? [
                at[12],
                at[13],
                at[14]
            ] : null;
        },
        byRoom: (cell)=>list.find((p)=>p.u > 0 && ROOM_BASE + p.u === cell),
        async add (id, x, y, z) {
            const m = host.info(id);
            if (!m) return 'missing';
            if (list.length >= MOST) return 'full';
            const [w, d] = modelCells(m, 1, 0);
            const p = {
                x: x - Math.floor((w - 1) / 2),
                y,
                z: z - Math.floor((d - 1) / 2),
                r: 0,
                s: 1,
                u: newRoom()
            };
            const why = mayStand(host.world(), host.terrain(), m, p, taken());
            if (why !== 'ok') return why;
            try {
                await host.mesh(id);
            } catch  {
                return 'missing';
            }
            const placed = {
                n: next++,
                id,
                ...p
            };
            fresh.add(placed.n);
            step([
                ...list,
                placed
            ]);
            selected = placed.n;
            return 'ok';
        },
        change (n, what) {
            const p = find(n), m = p && host.info(p.id);
            if (!p || !m) return 'outside';
            const to = {
                ...p,
                ...what
            };
            to.r = (to.r % 8 + 8) % 8;
            if ((what.s !== undefined || what.r !== undefined) && what.x === undefined) {
                const [w0, d0] = modelCells(m, p.s, Math.round(p.r / 2)), [w1, d1] = modelCells(m, to.s, Math.round(to.r / 2));
                to.x = p.x + Math.floor((w0 - w1) / 2);
                to.z = p.z + Math.floor((d0 - d1) / 2);
            }
            const why = mayStand(host.world(), host.terrain(), m, to, taken(n));
            if (why !== 'ok') return why;
            step(list.map((q)=>q.n === n ? to : q));
            return 'ok';
        },
        remove (n) {
            if (!find(n)) return;
            if (selected === n) selected = null;
            step(list.filter((p)=>p.n !== n));
        },
        select (n) {
            selected = n !== null && find(n) ? n : null;
        },
        at ({ origin, dir }) {
            let best = null, near = Infinity;
            for (const p of hidden ? [] : list){
                const m = host.info(p.id);
                if (!m) continue;
                const [w, d] = modelCells(m, p.s, Math.round(p.r / 2)), k = modelScale(m) * p.s, y0 = p.y === 0 ? SEA_Y : p.y * CELL_H;
                const now = drawn.get(p.n)?.now, cx = now ? now[12] : p.x + w / 2, cz = now ? now[14] : p.z + d / 2, yb = now ? now[13] : y0, hw = Math.max(0.25, m.d[p.r % 4 === 2 ? 2 : 0] * k / 2), hd = Math.max(0.25, m.d[p.r % 4 === 2 ? 0 : 2] * k / 2);
                const lo = [
                    cx - hw,
                    yb,
                    cz - hd
                ], hi = [
                    cx + hw,
                    yb + Math.max(0.3, m.d[1] * k),
                    cz + hd
                ];
                let t0 = 0, t1 = Infinity;
                for(let a = 0; a < 3; a++){
                    if (Math.abs(dir[a]) < 1e-9) {
                        if (origin[a] < lo[a] || origin[a] > hi[a]) t1 = -1;
                        continue;
                    }
                    const u = (lo[a] - origin[a]) / dir[a], v = (hi[a] - origin[a]) / dir[a];
                    t0 = Math.max(t0, Math.min(u, v));
                    t1 = Math.min(t1, Math.max(u, v));
                }
                if (t1 >= t0 && t0 < near) {
                    near = t0;
                    best = p.n;
                }
            }
            return best;
        },
        undo () {
            const was = past.pop();
            if (!was) return false;
            future.push(list);
            list = was;
            settle();
            return true;
        },
        redo () {
            const then = future.pop();
            if (!then) return false;
            past.push(list);
            list = then;
            settle();
            return true;
        },
        clear () {
            past.length = future.length = 0;
            list = [];
            selected = null;
            settle();
        },
        hide (on) {
            if (hidden === on) return;
            hidden = on;
            settle(false);
        },
        frame (now) {
            const tick = Math.floor(now / 83), drawNow = tick !== twos, s = now / 1000;
            twos = tick;
            for (const [n, d] of drawn){
                if (!d.handle) continue;
                if (d.born === 0) {
                    const p = find(n), m = p && host.info(p.id);
                    if (!drawNow || !p || !m) continue;
                    const k = modelScale(m) * p.s, mv = d.motion.move;
                    if ((mv === 'drive' || mv === 'sail' || mv === 'fly') && selected !== n) {
                        d.trip ??= {
                            x: d.base[12],
                            y: d.base[13],
                            z: d.base[14],
                            yaw: 0,
                            t: 0,
                            r: d.r,
                            to: null,
                            from: null,
                            home: [
                                d.base[12],
                                d.base[13],
                                d.base[14]
                            ],
                            level: p.y
                        };
                        stepTraveller(d.trip, mv, 0.083, host.world(), host.terrain(), occupied);
                        d.now = compose(translation(d.trip.x, d.trip.y, d.trip.z), rotationY(d.trip.yaw + (m.d[0] > m.d[2] ? Math.PI / 2 : 0)), scaling(k));
                    } else {
                        d.trip = null;
                        d.now = d.base;
                    }
                    const x = d.now[12], y = d.now[13], z = d.now[14], wind = host.wind(x, z);
                    if (mv || p.y === 0) d.handle.setMatrix(compose(d.now, movePose(mv, s, d.r, wind, p.y === 0)));
                    if (d.wheel && m.w) {
                        const turn = s * (0.5 + wind.strength * 0.9);
                        d.wheel.setMatrix(compose(d.now, translation(m.w[2], m.w[3], m.w[4]), m.w[1] === 2 ? rotationZ(turn) : rotationX(turn)));
                    }
                    if (d.motion.fx.includes('spark')) d.handle.setParams(0.72 + 0.28 * Math.sin(s * 11 + d.r * 5) * Math.sin(s * 5.3), d.r * 6, 0, 0);
                    for (const e of d.fx){
                        const q = fxPose(e.f, e.i, s, d.r, Math.max(m.d[0], m.d[2]) * k, m.d[1] * k, wind, host.night());
                        e.h.setVisible(q !== null);
                        if (q) e.h.setMatrix(compose(translation(x + q.x, y + q.y, z + q.z), rotationY(q.turn), scaling(q.k)));
                    }
                    continue;
                }
                const hub = find(n) && host.info(find(n).id)?.w;
                if (d.wheel && hub) d.wheel.setMatrix(compose(d.base, translation(hub[2], hub[3], hub[4])));
                const t = (now - d.born) / 420;
                if (t >= 1) {
                    d.handle.setMatrix(d.base);
                    d.born = 0;
                } else d.handle.setMatrix(compose(d.base, scaling(1 + 0.16 * Math.exp(-4 * t) * Math.sin(t * 11), 1 - 0.3 * Math.exp(-4 * t) * Math.cos(t * 11), 1 + 0.16 * Math.exp(-4 * t) * Math.sin(t * 11))));
            }
            const p = api.selected !== null && !hidden ? find(api.selected) : undefined, m = p && host.info(p.id);
            if (!p || !m) {
                ring.handle?.release();
                ring = {
                    handle: null,
                    n: null
                };
                return;
            }
            if (!ring.handle) ring.handle = host.spawn(ringMesh(), translation(0, -50, 0));
            ring.n = p.n;
            const [w, d] = modelCells(m, p.s, Math.round(p.r / 2)), b = 1 + 0.03 * Math.sin(now / 160);
            ring.handle.setMatrix(compose(translation(p.x + w / 2, (p.y === 0 ? SEA_Y : p.y * CELL_H) + 0.03, p.z + d / 2), scaling(round(w * 0.5 * b), 1, round(d * 0.5 * b))));
        }
    };
    return api;
}
function ringMesh() {
    const bars = [
        [
            -1,
            -1,
            1,
            -0.93
        ],
        [
            -1,
            0.93,
            1,
            1
        ],
        [
            -1,
            -0.93,
            -0.93,
            0.93
        ],
        [
            0.93,
            -0.93,
            1,
            0.93
        ]
    ];
    const pos = [];
    for (const [x0, z0, x1, z1] of bars)pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0);
    const n = pos.length / 3;
    return {
        position: new Float32Array(pos),
        normal: new Float32Array(n * 3).map((_, i)=>i % 3 === 1 ? 1 : 0),
        color: new Uint8Array(n * 3).map((_, i)=>[
                242,
                163,
                61
            ][i % 3]),
        pattern: new Uint8Array(n).fill(25),
        inkId: new Uint16Array(n).fill(4242),
        edge: new Float32Array(n).fill(1e3),
        sway: new Float32Array(n)
    };
}
