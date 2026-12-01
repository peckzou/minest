import { DIR4 } from '../../core/grid.js';
import { BIKE_AT, LEAN, riddenBike, wholeBike } from '../../parts/people/bike.js';
import { aimArm, figureToBody } from '../../parts/people/hands.js';
import { poseOf } from '../../parts/people/pose.js';
import { doorBikeSpot } from '../../parts/props/bike.part.js';
import { BIKE } from '../../style/people.js';
import { nodeCentre, nodeHeight } from './walk.js';
import { restingMesh } from '../../parts/people/loads.js';
import { inBasket } from './bikes.js';
const BLEND = 0.4;
const BESIDE = 0.15;
const AHEAD = 0.06;
const BASKET_SCALE = 0.55;
const HIDE = [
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
function farGrow() {
    const view = globalThis.__lc?.view;
    if (!view?.getCamera || view.getEyeCamera?.()) return 1;
    return 1 + (BIKE.far - 1) * Math.max(0, Math.min(1, (6 - view.getCamera().zoom) / (6 - 1.6)));
}
const riding = new WeakMap();
function matrixOf(p, out) {
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
    const g = p.grow ?? 1;
    out[0] = cy * cr * g;
    out[1] = sr * g;
    out[2] = -sy * cr * g;
    out[3] = 0;
    out[4] = -cy * sr;
    out[5] = cr;
    out[6] = sy * sr;
    out[7] = 0;
    out[8] = sy * g;
    out[9] = 0;
    out[10] = cy * g;
    out[11] = 0;
    out[12] = p.x;
    out[13] = p.y;
    out[14] = p.z;
    out[15] = 1;
    return out;
}
function axle(m, y, z, a, out) {
    const c = Math.cos(a), s = Math.sin(a);
    for(let r = 0; r < 3; r++){
        out[r] = m[r];
        out[4 + r] = m[4 + r] * c + m[8 + r] * s;
        out[8 + r] = -m[4 + r] * s + m[8 + r] * c;
        out[12 + r] = m[4 + r] * y + m[8 + r] * z + m[12 + r];
    }
    out[3] = out[7] = out[11] = 0;
    out[15] = 1;
    return out;
}
const lerpAngle = (a, b, k)=>{
    let d = b - a;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    return a + d * k;
};
export function createBikeArt(stage) {
    const drawn = new Map();
    const m = new Array(16).fill(0);
    const w = new Array(16).fill(0);
    let lastSeconds = -1;
    const release = (d)=>{
        if (d.parts) for (const h of d.parts)h.release();
        d.parts = null;
        d.whole?.release();
        d.whole = null;
        d.load?.handle.release();
        d.load = null;
    };
    const byDoor = (socket, side, steps)=>{
        const f = socket !== undefined ? stage.socket(socket) : null;
        if (!f || f[12] === 0 && f[13] === 0 && f[14] === 0) return null;
        const at = doorBikeSpot(steps);
        const x = at.x * side;
        const yaw = Math.atan2(f[8], f[10]);
        return {
            x: f[0] * x + f[8] * at.z + f[12],
            y: f[13],
            z: f[2] * x + f[10] * at.z + f[14],
            yaw: yaw + Math.PI / 2,
            roll: -LEAN
        };
    };
    const restPose = (b, nav)=>{
        const r = b.rest;
        if (!r || !nav || b.node < 0 || b.node >= nav.nodes.length) return r && (r.kind === 'stand' || r.kind === 'lying') ? {
            x: r.x,
            y: b.y,
            z: r.z,
            yaw: r.heading,
            roll: 0
        } : null;
        const y = nodeHeight(nav, b.node);
        if (r.kind === 'door') return byDoor(r.door.socket, r.side, r.steps) ?? {
            x: b.x,
            y,
            z: b.z,
            yaw: 0,
            roll: -LEAN
        };
        if (r.kind === 'stand') return {
            x: r.x,
            y,
            z: r.z,
            yaw: r.heading,
            roll: 0.05
        };
        if (r.kind === 'lying') return {
            x: r.x,
            y: y + 0.05,
            z: r.z,
            yaw: r.heading,
            roll: -Math.PI / 2 + 0.06
        };
        const c = nodeCentre(nav, b.node);
        const [dx, dz] = DIR4[r.dir];
        const out = Math.atan2(-dx, -dz);
        return {
            x: c.x + dx * 0.425 - dz * r.along,
            y,
            z: c.z + dz * 0.425 + dx * r.along,
            yaw: out + Math.PI / 2,
            roll: -LEAN
        };
    };
    const handPose = (b, p, d, grow)=>{
        const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
        if (b.mounted) {
            const ahead = -BIKE_AT.saddleZ * grow;
            return {
                x: p.x + fx * ahead,
                y: p.y,
                z: p.z + fz * ahead,
                yaw: p.heading,
                roll: d.roll,
                grow
            };
        }
        return {
            x: p.x - fz * BESIDE + fx * AHEAD * grow,
            y: p.y,
            z: p.z + fx * BESIDE + fz * AHEAD * grow,
            yaw: p.heading,
            roll: 0,
            grow
        };
    };
    return {
        draw (bikes, nav, seconds, low, fresh) {
            const dt = lastSeconds < 0 ? 0 : Math.max(0, Math.min(0.25, seconds - lastSeconds));
            lastSeconds = seconds;
            const live = new Set();
            const grow = farGrow();
            for (const b of bikes.all){
                live.add(b.id);
                let d = drawn.get(b.id);
                if (!d) {
                    d = {
                        parts: null,
                        whole: null,
                        wholeCheap: false,
                        last: null,
                        from: null,
                        blend: 0,
                        was: '',
                        wheel: 0,
                        crank: 0,
                        roll: 0,
                        heading: 0,
                        propHidden: false,
                        load: null
                    };
                    drawn.set(b.id, d);
                }
                const p = b.owner;
                let pose = null;
                let atHome = b.at === 'home';
                let inHand = false;
                if (b.at === 'ridden' && p) {
                    const piece = p.walk?.[p.at];
                    if (piece && piece.kind !== 'move' && b.prop !== null && piece.door?.feature === b.door?.feature) atHome = true;
                    else if (p.visible && !p.inCloud) {
                        inHand = true;
                        pose = handPose(b, p, d, grow);
                    }
                } else if (b.at === 'parked' || b.at === 'lying') pose = restPose(b, nav);
                const where = atHome ? 'home' : inHand ? 'hand' : pose ? `${b.at}:${b.node}:${b.rest?.kind}` : 'none';
                if (where !== d.was) {
                    const homePose = b.door ? byDoor(b.door.socket, 1, stepsOf(b)) : null;
                    d.from = d.was === 'home' ? homePose : d.was === 'none' ? null : d.last;
                    d.blend = d.from && d.was !== '' ? BLEND : 0;
                    if (atHome && d.was !== '' && d.was !== 'none' && d.last && homePose) {
                        d.from = d.last;
                        d.blend = BLEND;
                    }
                    d.was = where;
                }
                if (atHome && d.blend > 0 && b.door) {
                    pose = byDoor(b.door.socket, 1, stepsOf(b));
                }
                const showProp = atHome && d.blend <= 0;
                if (b.prop) {
                    const h = stage.instance(b.prop);
                    if (h && (fresh || showProp === d.propHidden)) {
                        h.setVisible(showProp);
                        d.propHidden = !showProp;
                    }
                }
                if (!pose || showProp) {
                    release(d);
                    d.last = null;
                    continue;
                }
                if (inHand && p && d.last && dt > 0) {
                    const moved = Math.hypot(pose.x - d.last.x, pose.z - d.last.z);
                    const fwd = (pose.x - d.last.x) * Math.sin(p.heading) + (pose.z - d.last.z) * Math.cos(p.heading) >= 0 ? 1 : -1;
                    d.wheel += fwd * moved / BIKE_AT.wheel;
                    if (b.mounted) d.crank += fwd * moved * BIKE.pedal * Math.PI * 2;
                    let turn = p.heading - d.heading;
                    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
                    const want = b.mounted ? Math.max(-BIKE.leanMax, Math.min(BIKE.leanMax, -BIKE.lean * turn / dt)) : 0;
                    d.roll += (want - d.roll) * Math.min(1, dt * 4);
                }
                if (p) d.heading = p.heading;
                if (inHand && p) {
                    pose.roll = b.mounted ? d.roll : 0;
                    riding.set(p, {
                        crank: d.crank,
                        roll: b.mounted ? d.roll : 0,
                        grow
                    });
                }
                if (d.blend > 0 && d.from) {
                    const k = 1 - d.blend / BLEND;
                    const e = k * k * (3 - 2 * k);
                    pose = {
                        x: d.from.x + (pose.x - d.from.x) * e,
                        y: d.from.y + (pose.y - d.from.y) * e,
                        z: d.from.z + (pose.z - d.from.z) * e,
                        yaw: lerpAngle(d.from.yaw, pose.yaw, e),
                        roll: d.from.roll + (pose.roll - d.from.roll) * e,
                        grow: (d.from.grow ?? 1) + ((pose.grow ?? 1) - (d.from.grow ?? 1)) * e
                    };
                    d.blend = Math.max(0, d.blend - dt);
                }
                d.last = pose;
                matrixOf(pose, m);
                if (inHand && !low) {
                    if (d.whole) {
                        d.whole.release();
                        d.whole = null;
                    }
                    if (!d.parts) {
                        const r = riddenBike(b.paint);
                        d.parts = [
                            stage.spawnMesh(r.frame, HIDE),
                            stage.spawnMesh(r.wheel, HIDE),
                            stage.spawnMesh(r.wheel, HIDE),
                            stage.spawnMesh(r.crank, HIDE)
                        ];
                    }
                    d.parts[0].setMatrix(m);
                    d.parts[1].setMatrix(axle(m, BIKE_AT.axle, BIKE_AT.rear, d.wheel, w));
                    d.parts[2].setMatrix(axle(m, BIKE_AT.axle, BIKE_AT.front, d.wheel, w));
                    d.parts[3].setMatrix(axle(m, BIKE_AT.crankY, BIKE_AT.crankZ, d.crank, w));
                } else {
                    if (d.parts) {
                        for (const h of d.parts)h.release();
                        d.parts = null;
                    }
                    if (d.whole && d.wholeCheap !== low) {
                        d.whole.release();
                        d.whole = null;
                    }
                    d.whole ??= stage.spawnMesh(wholeBike(b.paint, low), HIDE);
                    d.wholeCheap = low;
                    d.whole.setMatrix(m);
                }
                const load = inHand && p && p.load !== null && inBasket(p.load) ? p.load : null;
                if (d.load && d.load.kind !== load) {
                    d.load.handle.release();
                    d.load = null;
                }
                if (load) {
                    d.load ??= {
                        kind: load,
                        handle: stage.spawnMesh(restingMesh(load), HIDE)
                    };
                    const bx = 0, by = BIKE_AT.barY - 0.018, bz = BIKE_AT.barZ + 0.051, k = BASKET_SCALE;
                    for(let i = 0; i < 12; i++)w[i] = m[i] * (i % 4 === 3 ? 0 : k);
                    w[3] = w[7] = w[11] = 0;
                    for(let r = 0; r < 3; r++)w[12 + r] = m[r] * bx + m[4 + r] * by + m[8 + r] * bz + m[12 + r];
                    w[15] = 1;
                    d.load.handle.setMatrix(w);
                }
            }
            for (const [id, d] of drawn){
                if (live.has(id)) continue;
                release(d);
                drawn.delete(id);
            }
        },
        dispose () {
            for (const d of drawn.values())release(d);
            drawn.clear();
        }
    };
}
function stepsOf(b) {
    return b.rest?.kind === 'door' ? b.rest.steps : b.steps;
}
export function bikePose(p, bikes, rig, walking, scale) {
    const b = bikes.inHand(p);
    if (!b || !p.visible) return null;
    const k = 1 / scale;
    const r = riding.get(p) ?? {
        crank: 0,
        roll: 0,
        grow: 1
    };
    const g = r.grow;
    if (b.mounted) {
        const pose = {
            legL: 0,
            legR: 0,
            armL: 0,
            armR: 0,
            outL: 0.1,
            outR: 0.1,
            lean: 0.45,
            lift: BIKE_AT.saddleY * k - rig.hipY,
            twist: 0
        };
        const hipY = rig.hipY + pose.lift;
        for (const [side, a] of [
            [
                1,
                r.crank
            ],
            [
                -1,
                r.crank + Math.PI
            ]
        ]){
            const py = (BIKE_AT.crankY - BIKE_AT.crank * Math.cos(a)) * k;
            const pz = (BIKE_AT.crankZ - BIKE_AT.saddleZ + BIKE_AT.crank * Math.sin(a)) * g * k;
            const swing = Math.atan2(pz, hipY - py);
            if (side > 0) pose.legR = swing;
            else pose.legL = swing;
        }
        for (const side of [
            1,
            -1
        ]){
            const grip = figureToBody([
                side * BIKE_AT.grip * g * k,
                BIKE_AT.barY * k,
                ((BIKE_AT.barZ - BIKE_AT.saddleZ) * g - 0.02) * k
            ], pose, rig);
            aimArm(pose, rig, side, grip);
        }
        return {
            pose,
            roll: r.roll
        };
    }
    const pose = poseOf(walking ? 'walk' : 'stand', walking ? p.stride : p.poseTime, p.rank);
    const grip = figureToBody([
        (-BESIDE + BIKE_AT.grip * g) * k,
        BIKE_AT.barY * k,
        ((AHEAD + BIKE_AT.barZ) * g - 0.02) * k
    ], pose, rig);
    aimArm(pose, rig, -1, grip);
    return {
        pose,
        roll: 0
    };
}
export function rollFigure(local, roll, n) {
    if (roll === 0) return;
    const c = Math.cos(roll), s = Math.sin(roll);
    for(let i = 0; i < n; i++){
        const k = i * 16;
        for(let col = 0; col < 4; col++){
            const o = k + col * 4;
            const x = local[o], y = local[o + 1];
            local[o] = c * x - s * y;
            local[o + 1] = s * x + c * y;
        }
    }
}
