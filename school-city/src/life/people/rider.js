import { CELL_H, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { RIDER } from '../../style/people.js';
import { outdoorRoute, trackAt, trackOf } from './track.js';
const TURN = 2.6;
export function rideOf(nav, router, castle, squares) {
    const gate = castle.gate?.node;
    if (gate === undefined) return null;
    const gc = nav.nodes[gate].cell;
    const onStreet = (n)=>nav.nodes[n].surface === 'path' || nav.nodes[n].surface === 'plaza';
    let street = onStreet(gate);
    for(let k = nav.linkStart[gate]; k < nav.linkStart[gate + 1] && !street; k++){
        const l = nav.links[nav.linkOf[k]];
        street = onStreet(l.a === gate ? l.b : l.a);
    }
    if (!street) return null;
    const dist = (n)=>Math.abs(keyX(nav.nodes[n].cell) - keyX(gc)) + Math.abs(keyZ(nav.nodes[n].cell) - keyZ(gc));
    const order = [
        ...squares
    ].filter((n)=>nav.part[n] === nav.part[gate]).sort((a, b)=>dist(a) - dist(b) || a - b);
    for (const a of order.slice(0, 6)){
        const way = outdoorRoute(nav, router, gate, a);
        if (!way || way.nodes.length < 4) continue;
        const tether = way.nodes[1];
        const there = outdoorRoute(nav, router, tether, a);
        if (!there) continue;
        const ca = nav.nodes[a].cell;
        const across = order.filter((b)=>b !== a && Math.abs(keyX(nav.nodes[b].cell) - keyX(ca)) + Math.abs(keyZ(nav.nodes[b].cell) - keyZ(ca)) <= 6).sort((p, q)=>dist(q) - dist(p) || p - q)[0];
        const cross = across !== undefined ? outdoorRoute(nav, router, a, across) : null;
        const end = cross ? across : a;
        const back = outdoorRoute(nav, router, end, tether);
        if (!back) continue;
        const t = trackOf(nav, cross ? [
            there,
            cross,
            back
        ] : [
            there,
            back
        ], false);
        if (t) return t;
    }
    return streetRide(nav, router, gate);
}
function streetRide(nav, router, gate) {
    const street = (n)=>nav.nodes[n].surface === 'path' || nav.nodes[n].surface === 'plaza';
    const next = (n)=>{
        const out = [];
        for(let k = nav.linkStart[n]; k < nav.linkStart[n + 1]; k++){
            const l = nav.links[nav.linkOf[k]];
            if (l.via === 'interior') continue;
            const m = l.a === n ? l.b : l.a;
            if (street(m)) out.push(m);
        }
        return out.sort((a, b)=>a - b);
    };
    const start = street(gate) ? gate : next(gate)[0];
    if (start === undefined) return null;
    const depth = new Map([
        [
            start,
            0
        ]
    ]);
    const queue = [
        start
    ];
    let far = start;
    for(let h = 0; h < queue.length; h++){
        const u = queue[h];
        const d = depth.get(u);
        if (d > depth.get(far)) far = u;
        if (d >= 4 && next(u).length >= 3) {
            far = u;
            break;
        }
        if (d >= 14) continue;
        for (const v of next(u)){
            if (depth.has(v)) continue;
            depth.set(v, d + 1);
            queue.push(v);
        }
    }
    if (depth.get(far) < 3) return null;
    const way = outdoorRoute(nav, router, gate, far);
    if (!way || way.nodes.length < 4) return null;
    const tether = way.nodes[1];
    const there = outdoorRoute(nav, router, tether, far);
    const back = outdoorRoute(nav, router, far, tether);
    return there && back ? trackOf(nav, [
        there,
        back
    ], false) : null;
}
export function tetherOf(nav, castle) {
    const gate = castle.gate;
    if (!gate) return null;
    const c = nav.nodes[gate.node].cell;
    const x = keyX(c) + gate.dx, z = keyZ(c) + gate.dz;
    const out = x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z ? nav.nodeAt.get(key(x, keyY(c), z)) : undefined;
    const node = out ?? gate.node;
    const cell = nav.nodes[node].cell;
    return {
        x: keyX(cell) + 0.5,
        y: keyY(cell) * CELL_H,
        z: keyZ(cell) + 0.5,
        node
    };
}
export function createRide(castle, track, seed, time, tether = null) {
    const gate = castle.gate;
    const pt = {
        x: 0,
        y: 0,
        z: 0,
        dx: 0,
        dz: 1,
        node: -1
    };
    const rest = ()=>{
        if (!track) {
            if (tether) [ride.x, ride.y, ride.z, ride.node] = [
                tether.x,
                tether.y,
                tether.z,
                tether.node
            ];
            return;
        }
        trackAt(track, 0, pt);
        ride.x = pt.x;
        ride.z = pt.z;
        ride.y = pt.y;
        ride.node = pt.node;
    };
    let s = 0;
    let riding = false;
    let speed = 0;
    let rides = 0;
    let wait = 8 + rand(seed, 'first-ride') * 30;
    const ride = {
        get track () {
            return track;
        },
        get riding () {
            return riding;
        },
        get s () {
            return s;
        },
        get rides () {
            return rides;
        },
        x: 0,
        y: 0,
        z: 0,
        heading: Math.atan2(-gate.dx, -gate.dz),
        gait: 'stand',
        phase: 0,
        node: -1,
        step (dt, now, crowded) {
            if (!track) {
                ride.gait = 'stand';
                ride.phase += dt;
                return;
            }
            if (!riding) {
                ride.gait = 'stand';
                ride.phase += dt;
                if (now.isDay) wait -= dt;
                if (wait <= 0 && now.isDay) {
                    riding = true;
                    s = 0;
                    speed = 0;
                    ride.phase = 0;
                }
                rest();
                return;
            }
            trackAt(track, s, pt);
            const want = Math.atan2(pt.dx, pt.dz);
            let d = want - ride.heading;
            d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
            ride.heading += Math.max(-TURN * dt, Math.min(TURN * dt, d));
            const busy = crowded(pt.x, pt.z, Math.sin(ride.heading), Math.cos(ride.heading));
            const top = busy || s < 0.6 || track.length - s < 0.8 ? RIDER.walk : RIDER.trot;
            const target = top * Math.max(0.12, Math.cos(Math.min(Math.PI / 2, Math.abs(d))));
            speed += (target - speed) * Math.min(1, dt * 3);
            const go = speed * dt;
            s += go;
            ride.gait = speed > (RIDER.walk + RIDER.trot) / 2 ? 'trot' : 'walk';
            ride.phase += go / (ride.gait === 'trot' ? 1 / RIDER.trotSteps : 1 / RIDER.walkSteps);
            if (s >= track.length) {
                riding = false;
                rides++;
                wait = 270 / Math.max(1, RIDER.rides) * (0.6 + 0.4 * rand(seed, 'ride', rides)) - track.length / RIDER.trot;
                wait = Math.max(20, wait);
                ride.phase = 0;
                rest();
                return;
            }
            trackAt(track, s, pt);
            ride.x = pt.x;
            ride.y = pt.y;
            ride.z = pt.z;
            ride.node = pt.node;
        }
    };
    if (track && time.isDay && rand(seed, 'out-at-start') < 0.3) {
        riding = true;
        s = rand(seed, 'out-at') * track.length * 0.8;
        speed = RIDER.walk;
        trackAt(track, s, pt);
        ride.x = pt.x;
        ride.y = pt.y;
        ride.z = pt.z;
        ride.node = pt.node;
        ride.heading = Math.atan2(pt.dx, pt.dz);
    } else rest();
    return ride;
}
