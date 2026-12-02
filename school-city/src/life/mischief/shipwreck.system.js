import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { compose, rotationY, translation } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { allParts } from '../../gen/discover.js';
import { MeshBuilder } from '../../gen/mesh.js';
import { rigOf } from '../../parts/actors/ships/rig.js';
import { BLAST } from '../../style/damage.js';
import { centroid, clonePoly, polysOf, Soup, transformPoly } from '../../gen/damage/poly.js';
import { defineSystem } from '../api.js';
import { harbourOf } from '../ships/visit.js';
import { mischiefOf, NUKE } from './director.js';
import { wakeRing } from '../boats/afloat.js';
import { crowdOf } from '../doors/table.js';
import { flameMesh, shockRingMesh, smokeMesh, spoutMesh, swimmerMesh, wreckPieceMesh } from './meshes.js';
import { boatAt, forgetBoatWrecks, strikeBoats, takeCapsized } from './boatwreck.js';
import { ownStage } from './owned.js';
const HIDDEN = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    -50,
    0,
    1
];
const FLOAT = 40, SINK = 6;
function hullWithout(ship, mast, shape) {
    const item = {
        id: `wreck:${ship.id}`,
        at: null,
        rule: 'spawn',
        hash: 0,
        type: ship.kind,
        params: {
            look: ship.look
        }
    };
    const mesh = allParts().actor(item, {
        plan: shape
    }).mesh;
    const rig = rigOf(ship.kind, ship.look);
    const m = rig.masts[mast];
    const rest = [], gone = [];
    for (const p of polysOf(mesh)){
        const [cx, cy, cz] = centroid(p);
        const up = cy > m.foot + 0.2;
        const pole = up && Math.abs(cx) < 0.32 && Math.abs(cz - m.z) < 0.42;
        const shroud = cy > m.foot + 0.08 && cz > m.z - 0.75 && cz < m.z + 0.45 && Math.abs(cx) < 0.95 && Math.abs(cx) > 0.15 && cy > m.foot + 0.15 + (Math.abs(cx) - 0.15) * 0.45;
        (pole || shroud ? gone : rest).push(p);
    }
    return {
        rest,
        mast: gone
    };
}
function meshOfPolys(polys) {
    const soup = new Soup();
    for (const p of polys)soup.add(p);
    return soup.empty ? new MeshBuilder().build() : soup.build();
}
function hit(st, stage, h, from) {
    const seed = Math.floor(h.x * 131 + h.z * 71) + h.stage;
    if (h.stage === 3) goesDown(st, h, seed);
    else if (h.stage === 2 && !h.ship) {
        for(let i = 0; i < 4; i++){
            const a = rand(seed, 'plank', i) * Math.PI * 2;
            st.pieces.push(piece(st, i % 2 ? 0 : 4, h.x, SEA_Y + 0.6, h.z, Math.cos(a) * 1.2, 2 + rand(seed, 'up', i), Math.sin(a) * 1.2, seed + i));
        }
    }
    const ship = h.ship;
    const body = ship?.body;
    if (!ship || !body || !st.shape) return;
    st.burning.push({
        ship,
        age: 0,
        life: 12 + h.stage * 8,
        flames: [],
        puffAcc: 0
    });
    const sails = body.rig.sails.map((_, i)=>i).filter((i)=>rand(seed, 'tear', i) < (h.stage === 1 ? 0.45 : 0.7));
    body.damage({
        sails
    });
    if (h.stage >= 2) {
        const rig = body.rig;
        const sin = Math.sin(ship.pose.yaw), cos = Math.cos(ship.pose.yaw);
        const along = (from[0] - ship.pose.x) * sin + (from[1] - ship.pose.z) * cos;
        let mi = 0;
        rig.masts.forEach((m, i)=>{
            if (Math.abs(m.z - along) < Math.abs(rig.masts[mi].z - along)) mi = i;
        });
        const parts = hullWithout(ship, mi, st.shape);
        body.damage({
            mast: mi,
            hull: st.own.stage.spawnMesh(meshOfPolys(parts.rest), ship.m)
        });
        const world = parts.mast.map((p)=>{
            const q = clonePoly(p);
            transformPoly(q, ship.m);
            return q;
        });
        const m = rig.masts[mi];
        const fx = ship.pose.x + sin * m.z, fz = ship.pose.z + cos * m.z;
        const across = (from[0] - ship.pose.x) * cos - (from[1] - ship.pose.z) * sin > 0 ? -1 : 1;
        const fall = [
            cos * across,
            -sin * across
        ];
        const pivot = [
            fx,
            SEA_Y + m.foot,
            fz
        ];
        const local = world.map((q)=>{
            transformPoly(q, [
                1,
                0,
                0,
                0,
                0,
                1,
                0,
                0,
                0,
                0,
                1,
                0,
                -pivot[0],
                -pivot[1],
                -pivot[2],
                1
            ]);
            return q;
        });
        st.pieces.push({
            h: st.own.stage.spawnMesh(meshOfPolys(local), HIDDEN),
            x: pivot[0],
            y: pivot[1],
            z: pivot[2],
            yaw: 0,
            vx: fall[0] * 0.2,
            vy: 0,
            vz: fall[1] * 0.2,
            air: false,
            age: 0,
            spin: 0,
            seed: seed + 7,
            mast: {
                tip: 1.45,
                axisX: -fall[1],
                axisZ: fall[0],
                pivot,
                t: 0
            }
        });
        for(let i = 0; i < 5; i++){
            const a = rand(seed, 'plank', i) * Math.PI * 2;
            st.pieces.push(piece(st, i % 2 ? 0 : 4, ship.pose.x + sin * (m.z * 0.5), SEA_Y + 0.8, ship.pose.z + cos * (m.z * 0.5), Math.cos(a) * 1.4, 2.2 + rand(seed, 'up', i), Math.sin(a) * 1.4, seed + i));
        }
    }
}
function goesDown(st, h, seed) {
    const len = h.bow - h.stern;
    const sin = Math.sin(h.yaw), cos = Math.cos(h.yaw);
    const n = h.kind === 'barge' ? 6 : 9;
    for(let i = 0; i < n; i++){
        const u = rand(seed, 'wreck-u', i), v = rand(seed, 'wreck-v', i) - 0.5;
        const along = h.stern + u * len;
        const x = h.x + sin * along + cos * v * h.halfBeam * 2;
        const z = h.z + cos * along - sin * v * h.halfBeam * 2;
        const kind = h.kind === 'barge' ? i % 2 ? 2 : 4 : i;
        st.pieces.push(piece(st, kind, x, SEA_Y + 0.6, z, (rand(seed, 'wx', i) - 0.5) * 1.6, 1.5 + rand(seed, 'wy', i), (rand(seed, 'wz', i) - 0.5) * 1.6, seed + 100 + i));
    }
    st.spouts.push({
        h: st.own.stage.spawnMesh(spoutMesh(), [
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            1,
            0,
            h.x,
            SEA_Y,
            h.z,
            1
        ]),
        age: 0
    });
    abandon(st, h, seed);
}
function wayOut(shape, x, z) {
    const dirs = [
        [
            -1,
            0,
            x
        ],
        [
            1,
            0,
            SIZE_X - x
        ],
        [
            0,
            -1,
            z
        ],
        [
            0,
            1,
            SIZE_Z - z
        ]
    ];
    dirs.sort((a, b)=>a[2] - b[2]);
    for (const [dx, dz, far] of dirs){
        let open = true;
        for(let t = 0.5; t < far && open; t += 0.5){
            const cx = Math.floor(x + dx * t), cz = Math.floor(z + dz * t);
            if (!inColumnBounds(cx, cz)) break;
            if (shape.terrain.height[columnIndex(cx, cz)] > 0) open = false;
        }
        if (open) return [
            dx,
            dz
        ];
    }
    return null;
}
function shoreNear(shape, x, z) {
    let best = null;
    const R = 7;
    for(let cz = Math.floor(z) - R; cz <= Math.floor(z) + R; cz++){
        for(let cx = Math.floor(x) - R; cx <= Math.floor(x) + R; cx++){
            if (!inColumnBounds(cx, cz)) continue;
            const h = shape.terrain.height[columnIndex(cx, cz)];
            const dock = shape.kinds.get(key(cx, 0, cz)) === 'dock';
            if (h === 0 && !dock) continue;
            const tx = cx + 0.5, tz = cz + 0.5;
            const d = Math.hypot(tx - x, tz - z);
            if (d > R || best && d >= best.d) continue;
            const ux = (tx - x) / d, uz = (tz - z) / d;
            let open = true;
            for(let t = 0.4; t < d - 1 && open; t += 0.4){
                const sx = Math.floor(x + ux * t), sz = Math.floor(z + uz * t);
                if (!inColumnBounds(sx, sz) || shape.terrain.height[columnIndex(sx, sz)] > 0 || shape.kinds.has(key(sx, 0, sz))) open = false;
            }
            if (!open) continue;
            best = {
                x: tx,
                y: dock ? CELL_H : h * CELL_H,
                z: tz,
                dx: ux,
                dz: uz,
                d
            };
        }
    }
    return best;
}
function abandon(st, h, seed) {
    if (!st.shape) return;
    const n = h.crew;
    const sin = Math.sin(h.yaw), cos = Math.cos(h.yaw);
    for(let i = 0; i < n; i++){
        const along = h.stern + (h.bow - h.stern) * (0.25 + 0.5 * (i / Math.max(1, n - 1)));
        const side = i % 2 ? 1 : -1;
        const x0 = h.x + sin * along + cos * side * h.halfBeam * 0.6, y0 = SEA_Y + 0.75, z0 = h.z + cos * along - sin * side * h.halfBeam * 0.6;
        const ox = cos * side, oz = -sin * side;
        const shore = shoreNear(st.shape, x0 + ox * 1.1, z0 + oz * 1.1);
        const out = shore ? [
            shore.dx,
            shore.dz
        ] : wayOut(st.shape, x0 + ox * 1.2, z0 + oz * 1.2) ?? [
            ox,
            oz
        ];
        const look = Math.floor(rand(seed, 'swimmer', i) * 60);
        st.swimmers.push({
            halo: st.own.stage.spawnMesh(shockRingMesh(), HIDDEN),
            shore: shore ? {
                x: shore.x,
                y: shore.y,
                z: shore.z
            } : null,
            look,
            h: [
                st.own.stage.spawnMesh(swimmerMesh(look, 0), HIDDEN),
                st.own.stage.spawnMesh(swimmerMesh(look, 1), HIDDEN)
            ],
            x: x0 + ox * 1.1,
            y: SEA_Y,
            z: z0 + oz * 1.1,
            x0,
            y0,
            z0,
            dx: out[0],
            dz: out[1],
            age: -i * 0.35,
            jump: 0.7,
            ring: 0,
            seed: seed + i
        });
    }
}
function piece(st, kind, x, y, z, vx, vy, vz, seed) {
    return {
        h: st.own.stage.spawnMesh(wreckPieceMesh(kind), HIDDEN),
        x,
        y,
        z,
        yaw: rand(seed, 'yaw') * 6,
        vx,
        vy,
        vz,
        air: true,
        age: 0,
        spin: (rand(seed, 'spin') - 0.5) * 8,
        seed
    };
}
function strike(st, stage, x, z, power) {
    const r3 = BLAST.rubble * power * 0.9, r2 = BLAST.wreck * power, r1 = BLAST.shake * power;
    const harbour = harbourOf(stage);
    if (harbour) for (const h of harbour.strike(x, z, r3, r2, r1))hit(st, stage, h, [
        x,
        z
    ]);
    for (const b of strikeBoats(stage, x, z, st.now, r3, r2, r1)){
        if (b.stage < 3) burnBoat(st, b.id);
        const seed = Math.floor(b.x * 97 + b.z * 53) + b.stage;
        if (b.stage === 3) {
            abandon(st, {
                ship: null,
                stage: 3,
                d: 0,
                kind: 'barge',
                x: b.x,
                z: b.z,
                yaw: b.yaw,
                stern: -0.4,
                bow: 0.4,
                halfBeam: 0.2,
                crew: b.type === 'fishing-boat' ? 2 : 1
            }, seed);
            for(let i = 0; i < 2; i++)st.pieces.push(piece(st, i ? 0 : 2, b.x, SEA_Y + 0.4, b.z, (rand(seed, 'bx', i) - 0.5) * 1.4, 1.4, (rand(seed, 'bz', i) - 0.5) * 1.4, seed + i));
        }
    }
}
function burnBoat(st, id) {
    if (st.boatFires.some((f)=>f.id === id)) return;
    st.boatFires.push({
        id,
        age: 0,
        flame: st.own.stage.spawnMesh(flameMesh(id.length % 3), HIDDEN),
        puff: 0
    });
}
function clearAll(st) {
    for (const f of st.boatFires)f.flame.release();
    st.boatFires = [];
    for (const p of st.pieces)p.h.release();
    for (const w of st.swimmers)for (const h of [
        ...w.h,
        w.halo
    ])h.release();
    st.swimmers = [];
    for (const b of st.burning)for (const f of b.flames)f.release();
    for (const p of st.puffs){
        p.h.release();
        p.mist?.release();
    }
    for (const s of st.spouts)s.h.release();
    st.pieces = [];
    st.burning = [];
    st.puffs = [];
    st.spouts = [];
    st.pending = [];
}
function onEvent(st, stage, e) {
    if (e.type === 'reset' || e.type === 'undo') {
        clearAll(st);
        forgetBoatWrecks(stage);
        harbourOf(stage)?.clearWrecks();
        return;
    }
    if (e.type === 'strike' && e.strike.cell === -1) {
        const [x, , z] = e.strike.point;
        const harbour = harbourOf(stage);
        if (harbour) for (const h of harbour.strike(x, z, -1, -1, 0.7))hit(st, stage, h, [
            x,
            z
        ]);
        for (const b of strikeBoats(stage, x, z, st.now, -1, -1, 0.7))burnBoat(st, b.id);
        return;
    }
    if (e.type !== 'blast') return;
    const [x, , z] = e.blast.point;
    if (e.nuke) st.pending.push({
        at: st.time + 0.3,
        x,
        z,
        power: NUKE.power
    });
    else strike(st, stage, x, z, e.blast.power);
}
export default defineSystem({
    id: 'mischief.shipwreck',
    order: 41,
    create (ctx) {
        const st = {
            d: mischiefOf(ctx.stage),
            own: ownStage(ctx.stage),
            shape: null,
            pieces: [],
            swimmers: [],
            burning: [],
            puffs: [],
            spouts: [],
            pending: [],
            time: 0,
            now: 0,
            boatFires: [],
            off: ()=>{}
        };
        st.off = st.d.on((e)=>onEvent(st, ctx.stage, e));
        Object.defineProperty(globalThis, '__lcHarbour', {
            get: ()=>harbourOf(ctx.stage),
            configurable: true
        });
        Object.defineProperty(globalThis, '__lcSwimmers', {
            get: ()=>st.swimmers.map((w)=>({
                        x: w.x,
                        z: w.z,
                        age: w.age
                    })),
            configurable: true
        });
        return st;
    },
    sync (st, next) {
        st.shape = next.shape;
    },
    update (st, dt, signals, ctx) {
        st.time += dt;
        st.now = signals.time.seconds;
        st.d.clock = st.now;
        const stage = ctx.stage;
        for (const b of takeCapsized(stage)){
            const seed = Math.floor(b.x * 97 + b.z * 53) + 3;
            abandon(st, {
                ship: null,
                stage: 3,
                d: 0,
                kind: 'barge',
                x: b.x,
                z: b.z,
                yaw: b.yaw,
                stern: -0.4,
                bow: 0.4,
                halfBeam: 0.2,
                crew: b.type === 'fishing-boat' ? 2 : 1
            }, seed);
        }
        for(let i = st.pending.length - 1; i >= 0; i--){
            const p = st.pending[i];
            if (st.time < p.at) continue;
            st.pending.splice(i, 1);
            strike(st, ctx.stage, p.x, p.z, p.power);
        }
        for(let i = st.pieces.length - 1; i >= 0; i--){
            const p = st.pieces[i];
            p.age += dt;
            let m;
            if (p.mast) {
                const k = Math.min(1, p.mast.t / 1.1);
                p.mast.t += dt;
                const a = p.mast.tip * k * k;
                const c = Math.cos(a), s = Math.sin(a), ax = p.mast.axisX, az = p.mast.axisZ, t = 1 - c;
                const drop = k * Math.max(0, p.mast.pivot[1] - SEA_Y + 0.05);
                if (k >= 1) {
                    const w = signals.wind(p.x, p.z);
                    p.x += w.dirX * w.strength * dt * 0.12;
                    p.z += w.dirZ * w.strength * dt * 0.12;
                }
                const sink = p.age > FLOAT ? Math.min(1, (p.age - FLOAT) / SINK) * 1.5 : 0;
                m = [
                    t * ax * ax + c,
                    s * az,
                    t * ax * az,
                    0,
                    -s * az,
                    c,
                    s * ax,
                    0,
                    t * ax * az,
                    -s * ax,
                    t * az * az + c,
                    0,
                    p.x,
                    p.y - drop - sink,
                    p.z,
                    1
                ];
            } else if (p.air) {
                p.vy -= 9 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.z += p.vz * dt;
                p.yaw += p.spin * dt;
                if (p.y <= SEA_Y + 0.02 && p.vy < 0) {
                    p.air = false;
                    p.y = SEA_Y + 0.02;
                }
                m = compose(translation(p.x, p.y, p.z), rotationY(p.yaw));
            } else {
                const w = signals.wind(p.x, p.z);
                p.x += w.dirX * w.strength * dt * 0.15;
                p.z += w.dirZ * w.strength * dt * 0.15;
                p.yaw += Math.sin(p.age * 0.7 + p.seed) * dt * 0.2;
                const sink = p.age > FLOAT ? Math.min(1, (p.age - FLOAT) / SINK) * 0.6 : 0;
                const bob = Math.sin(st.time * 1.6 + p.seed) * 0.015;
                m = compose(translation(p.x, SEA_Y + 0.02 + bob - sink, p.z), rotationY(p.yaw));
            }
            p.h.setMatrix(m);
            p.h.setVisible(true);
            if (p.age > FLOAT + SINK) {
                p.h.release();
                st.pieces.splice(i, 1);
            }
        }
        for(let i = st.swimmers.length - 1; i >= 0; i--){
            const w = st.swimmers[i];
            w.age += dt;
            if (w.age < 0) continue;
            const [a, b] = w.h;
            let m;
            const yaw = Math.atan2(w.dx, w.dz);
            if (w.age < w.jump) {
                const k = w.age / w.jump;
                const x = w.x0 + (w.x - w.x0) * k, z = w.z0 + (w.z - w.z0) * k;
                const y = w.y0 + (SEA_Y - w.y0) * k + Math.sin(k * Math.PI) * 0.35;
                m = compose(translation(x, y, z), rotationY(yaw));
                a.setMatrix(m);
                a.setVisible(true);
                b.setVisible(false);
                continue;
            }
            if (w.ring === 0) wakeRing(stage, w.x, w.z, 0.12, 2.4, 1.2);
            if (w.shore) {
                const ex = w.shore.x - w.x, ez = w.shore.z - w.z, el = Math.hypot(ex, ez) || 1;
                w.dx = ex / el;
                w.dz = ez / el;
                if (el < 0.75) {
                    const p = crowdOf(stage)?.ashore(w.x + w.dx * 0.6, w.shore.y, w.z + w.dz * 0.6, Math.atan2(w.dx, w.dz), w.look);
                    if (p) {
                        for (const h of [
                            ...w.h,
                            w.halo
                        ])h.release();
                        st.swimmers.splice(i, 1);
                        continue;
                    }
                    w.shore = null;
                    const out = st.shape ? wayOut(st.shape, w.x, w.z) : null;
                    if (out) [w.dx, w.dz] = out;
                    else [w.dx, w.dz] = [
                        -w.dx,
                        -w.dz
                    ];
                }
            }
            w.x += w.dx * dt * 0.42;
            w.z += w.dz * dt * 0.42;
            w.ring += dt;
            const stroke = Math.floor(st.time * 2.4 + w.seed) % 2;
            if (w.ring > 0.85) {
                w.ring = 0.001;
                wakeRing(stage, w.x, w.z, 0.1, 2.2, 1.1);
            }
            const bob = Math.sin(st.time * 4.8 + w.seed) * 0.012;
            m = compose(translation(w.x, SEA_Y - 0.03 + bob, w.z), rotationY(yaw), [
                1.5,
                0,
                0,
                0,
                0,
                1.5,
                0,
                0,
                0,
                0,
                1.5,
                0,
                0,
                0,
                0,
                1
            ]);
            const show = stroke ? b : a, hide = stroke ? a : b;
            show.setMatrix(m);
            show.setVisible(true);
            hide.setVisible(false);
            const k = 0.26 + 0.03 * Math.sin(st.time * 3 + w.seed);
            w.halo.setMatrix([
                k,
                0,
                0,
                0,
                0,
                1,
                0,
                0,
                0,
                0,
                k,
                0,
                w.x,
                SEA_Y + 0.01,
                w.z,
                1
            ]);
            w.halo.setParams(0.8);
            w.halo.setVisible(true);
            const out = Math.min(w.x, SIZE_X - w.x, w.z, SIZE_Z - w.z);
            for (const h of w.h)h.setParams(1, 0, 0, out < 1.5 ? -2 : 0);
            w.halo.setParams(0.8, 0, 0, out < 1.5 ? -2 : 0);
            if (out < -0.6) {
                for (const h of [
                    ...w.h,
                    w.halo
                ])h.release();
                st.swimmers.splice(i, 1);
            }
        }
        for(let i = st.boatFires.length - 1; i >= 0; i--){
            const f = st.boatFires[i];
            f.age += dt;
            const at = boatAt(stage, f.id);
            const life = 14;
            if (!at || f.age > life) {
                f.flame.release();
                st.boatFires.splice(i, 1);
                continue;
            }
            const k = Math.min(1, (life - f.age) / 3) * Math.min(1, f.age * 3);
            const s = 0.2 + 0.4 * k;
            f.flame.setMatrix(compose(translation(at.x, at.y + 0.18, at.z), rotationY(st.d.camera.yaw * Math.PI / 180), [
                s,
                0,
                0,
                0,
                0,
                s * (1.4 + 0.15 * Math.sin(st.time * 9)),
                0,
                0,
                0,
                0,
                s,
                0,
                0,
                0,
                0,
                1
            ]));
            f.flame.setParams(1);
            f.flame.setVisible(k > 0.05);
            f.puff += dt * 1.5;
            if (f.puff >= 1 && st.puffs.length < 60) {
                f.puff = 0;
                st.puffs.push({
                    h: st.own.stage.spawnMesh(smokeMesh(false, st.puffs.length % 3, 0), HIDDEN),
                    mist: null,
                    x: at.x,
                    y: at.y + 0.6,
                    z: at.z,
                    age: 0
                });
            }
        }
        for(let i = st.burning.length - 1; i >= 0; i--){
            const b = st.burning[i];
            b.age += dt;
            const ship = b.ship;
            const gone = !ship.body || ship.phase === 'idle' || b.age > b.life;
            const under = ship.phase === 'sinking' && ship.t > 3;
            if (gone || under) {
                for (const f of b.flames)f.release();
                st.burning.splice(i, 1);
                continue;
            }
            const deck = (along, side)=>{
                const sin = Math.sin(ship.pose.yaw), cos = Math.cos(ship.pose.yaw);
                const mm = ship.m;
                void sin;
                void cos;
                const lx = side * 0.2, ly = 0.75, lz = along;
                return [
                    mm[0] * lx + mm[4] * ly + mm[8] * lz + mm[12],
                    mm[1] * lx + mm[5] * ly + mm[9] * lz + mm[13],
                    mm[2] * lx + mm[6] * ly + mm[10] * lz + mm[14]
                ];
            };
            const spots = [
                ship.hull.stern * 0.5,
                ship.hull.bow * 0.4
            ];
            while(b.flames.length < spots.length)b.flames.push(st.own.stage.spawnMesh(flameMesh(b.flames.length % 3), HIDDEN));
            const fade = Math.min(1, (b.life - b.age) / 3);
            b.flames.forEach((f, k)=>{
                const [x, y, z] = deck(spots[k], k ? 1 : -1);
                const s = 0.55 * fade + 0.15;
                f.setMatrix(compose(translation(x, y, z), rotationY(st.d.camera.yaw * Math.PI / 180), [
                    s,
                    0,
                    0,
                    0,
                    0,
                    s * (1 + 0.1 * Math.sin(st.time * 9 + k)),
                    0,
                    0,
                    0,
                    0,
                    s,
                    0,
                    0,
                    0,
                    0,
                    1
                ]));
                f.setParams(1);
                f.setVisible(fade > 0.05);
            });
            b.puffAcc += dt * 2.5;
            while(b.puffAcc >= 1 && st.puffs.length < 60){
                b.puffAcc -= 1;
                const [x, y, z] = deck(spots[st.puffs.length % 2], 0);
                st.puffs.push({
                    h: st.own.stage.spawnMesh(smokeMesh(false, st.puffs.length % 3, 0), HIDDEN),
                    mist: null,
                    x,
                    y: y + 0.3,
                    z,
                    age: 0
                });
            }
        }
        for(let i = st.puffs.length - 1; i >= 0; i--){
            const p = st.puffs[i];
            p.age += dt;
            const w = signals.wind(p.x, p.z);
            p.x += w.dirX * dt * (0.2 + w.strength * 0.6);
            p.z += w.dirZ * dt * (0.2 + w.strength * 0.6);
            p.y += dt * 0.9;
            const s = 0.28 + p.age * 0.12;
            const m = [
                s,
                0,
                0,
                0,
                0,
                s * 0.9,
                0,
                0,
                0,
                0,
                s,
                0,
                p.x,
                p.y,
                p.z,
                1
            ];
            if (p.age < 1.6) {
                p.h.setMatrix(m);
                p.h.setVisible(true);
            } else {
                if (!p.mist) {
                    p.h.setVisible(false);
                    p.mist = st.own.stage.spawnMesh(smokeMesh(true, i % 3), HIDDEN);
                }
                p.mist.setMatrix(m);
                p.mist.setParams(0.75 * Math.max(0, 1 - (p.age - 1.6) / 2.4));
                p.mist.setVisible(true);
            }
            if (p.age > 4) {
                p.h.release();
                p.mist?.release();
                st.puffs.splice(i, 1);
            }
        }
        for(let i = st.spouts.length - 1; i >= 0; i--){
            const s = st.spouts[i];
            s.age += dt;
            const k = Math.min(1, s.age / 1.2);
            const m = Array.from(s.h.base);
            m[5] = Math.sin(k * Math.PI) * 1.4 + 0.001;
            s.h.setMatrix(m);
            s.h.setVisible(k < 1);
            if (k >= 1) {
                s.h.release();
                st.spouts.splice(i, 1);
            }
        }
    },
    dispose (st, ctx) {
        st.off();
        forgetBoatWrecks(ctx.stage);
        st.own.releaseAll();
    }
});
