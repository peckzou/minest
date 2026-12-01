import { wrecked } from '../../birds/town.js';
import { DIR4 } from '../../../core/grid.js';
import { critterPose } from '../../mischief/critters.js';
import { rand } from '../../../core/rand.js';
import { DOG_POSES, dogMesh } from '../../../parts/people/dog.js';
import { place } from '../../motion/pose.js';
const registry = new WeakMap();
export function dogsOf(stage) {
    return registry.get(stage) ?? [];
}
const SIZE = 1.35;
const BOLT = 2.6;
const BOLT_REACH = 10;
function refuge(board, d) {
    const shape = board.shape;
    if (shape) {
        const broken = wrecked(shape);
        let best = null;
        let bestD = BOLT_REACH;
        for (const sk of shape.sockets){
            if (sk.type !== 'door' || sk.structure === undefined || sk.structure === d.post.structure || broken.has(sk.structure)) continue;
            if (shape.structures.get(sk.structure)?.kind !== 'house') continue;
            const c = board.centre(sk.cell);
            const dd = Math.hypot(c.x - d.x, c.z - d.z);
            if (dd < bestD) {
                bestD = dd;
                best = {
                    x: c.x,
                    y: c.y,
                    z: c.z,
                    door: true
                };
            }
        }
        if (best) return best;
    }
    const [dx, dz] = DIR4[d.post.dir ?? 0];
    return {
        x: d.x + dx * 6,
        y: d.y,
        z: d.z + dz * 6,
        door: false
    };
}
export function dogsChain() {
    let dogs = [];
    let leaving = [];
    let seed = 0;
    const release = (d)=>{
        if (d.handles) for (const h of d.handles.values())h.release();
        d.handles = null;
        d.shown = null;
    };
    const personOf = (board, d)=>{
        let best = null, bestD = Infinity;
        for (const p of board.crowd.people){
            if (p.home !== d.post.structure || !p.visible || p.mode === 'gone' || p.mode === 'home' || p.mode === 'visit' || p.inCloud) continue;
            const dd = Math.hypot(p.x - d.x, p.z - d.z);
            if (dd < bestD) {
                bestD = dd;
                best = p;
            }
        }
        return best;
    };
    const chain = {
        id: 'dogs',
        get dogs () {
            return dogs;
        },
        sync (board) {
            seed = board.seed;
            const before = new Map(dogs.map((d)=>[
                    d.post.structure,
                    d
                ]));
            dogs = board.posts('dog').filter((p)=>p.role === 'home').map((post)=>{
                const had = before.get(post.structure);
                before.delete(post.structure);
                if (had) return {
                    ...had,
                    post
                };
                const back = leaving.findIndex((l)=>l.d.post.structure === post.structure);
                if (back >= 0) {
                    const d = leaving.splice(back, 1)[0].d;
                    return {
                        ...d,
                        post,
                        doing: 'door',
                        aim: null
                    };
                }
                const c = board.centre(post.cell);
                return {
                    post,
                    coat: Number(post.ref) || 0,
                    x: c.x,
                    y: c.y,
                    z: c.z,
                    heading: 0,
                    pose: 'sit',
                    doing: 'door',
                    t: 0,
                    rest: 5,
                    aim: null,
                    stride: 0,
                    handles: null,
                    shown: null
                };
            });
            for (const gone of before.values()){
                if (!gone.handles) continue;
                gone.doing = 'chase';
                gone.aim = null;
                leaving.push({
                    d: gone,
                    to: refuge(board, gone)
                });
            }
            if (board.stage) registry.set(board.stage, leaving.length > 0 ? [
                ...dogs,
                ...leaving.map((l)=>l.d)
            ] : dogs);
        },
        offer () {
            return null;
        },
        step (dt, time, board) {
            for(let i = leaving.length - 1; i >= 0; i--){
                const { d, to } = leaving[i];
                const dx = to.x - d.x, dz = to.z - d.z, dist = Math.hypot(dx, dz);
                const step = Math.min(dist, BOLT * dt);
                if (dist < 0.05) {
                    release(d);
                    leaving.splice(i, 1);
                    if (board.stage) registry.set(board.stage, leaving.length > 0 ? [
                        ...dogs,
                        ...leaving.map((l)=>l.d)
                    ] : dogs);
                    continue;
                }
                d.x += dx / dist * step;
                d.z += dz / dist * step;
                d.y += (to.y - d.y) * Math.min(1, dt * 8);
                d.heading = Math.atan2(dx, dz);
                d.stride += step / 0.11;
                d.pose = Math.floor(d.stride) % 2 === 0 ? 'trot-a' : 'trot-b';
                draw(board, d);
            }
            for (const d of dogs){
                const held = board.stage ? critterPose(board.stage, `dog:${d.post.structure ?? d.post.cell}`, 'dog', d.x, d.y, d.z, d.heading, 0.2, SIZE) : null;
                if (held) {
                    d.pose = 'stand';
                    draw(board, d);
                    d.handles?.get('stand')?.setMatrix(held);
                    continue;
                }
                d.t -= dt;
                d.rest = Math.max(0, d.rest - dt);
                const owner = personOf(board, d);
                const r = (what)=>rand(seed, 'dog', d.post.structure ?? d.post.cell, what, Math.floor(board.now / 3));
                const s = board.crowd.scuffles.now;
                if (s && s.phase === 'fight' && Math.hypot(s.x - d.x, s.z - d.z) < 5) {
                    d.doing = 'bark';
                    const dx = d.x - s.x, dz = d.z - s.z, dd = Math.hypot(dx, dz) || 1;
                    d.aim = {
                        x: s.x + dx / dd * 0.75,
                        z: s.z + dz / dd * 0.75
                    };
                } else if (d.doing === 'bark') d.doing = owner ? 'heel' : 'door';
                if ((d.doing === 'greet' || d.doing === 'chase') && d.t <= 0) {
                    d.doing = owner ? 'heel' : 'door';
                    d.rest = 6 + r('rest') * 8;
                }
                if (d.doing === 'heel' || d.doing === 'door') {
                    d.doing = owner ? 'heel' : 'door';
                    if (owner && d.rest <= 0 && !time.isNight) {
                        const cat = board.stage ? catNear(board, d) : null;
                        if (cat && r('chase') < 0.5) {
                            d.doing = 'chase';
                            d.t = 1.8;
                            d.aim = cat;
                        } else {
                            const other = board.crowd.people.find((p)=>p !== owner && p.home !== d.post.structure && p.visible && p.mode === 'walk' && Math.hypot(p.x - d.x, p.z - d.z) < 0.9);
                            if (other && r('greet') < 0.35) {
                                d.doing = 'greet';
                                d.t = 1.6;
                                d.aim = {
                                    x: other.x,
                                    z: other.z
                                };
                            } else d.rest = 1.5;
                        }
                    }
                }
                let tx = d.x, tz = d.z, ty = d.y, speed = 1.3, face = d.heading;
                if (d.doing === 'heel' && owner) {
                    const fx = Math.sin(owner.heading), fz = Math.cos(owner.heading);
                    const side = r('side') < 0.5 ? 1 : -1;
                    tx = owner.x - fx * 0.3 - fz * 0.14 * side;
                    tz = owner.z - fz * 0.3 + fx * 0.14 * side;
                    ty = owner.y;
                    speed = Math.max(1.1, owner.speed * 1.6);
                    face = owner.heading;
                } else if (d.doing === 'door') {
                    const c = board.centre(d.post.cell);
                    const [dx, dz] = DIR4[d.post.dir ?? 0];
                    tx = c.x + dx * 0.28 + dz * 0.22;
                    tz = c.z + dz * 0.28 - dx * 0.22;
                    ty = c.y;
                    face = Math.atan2(-dx, -dz);
                } else if (d.aim) {
                    tx = d.aim.x;
                    tz = d.aim.z;
                    speed = d.doing === 'chase' ? 2.6 : 1.6;
                }
                const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
                const step = Math.min(dist, speed * dt);
                if (dist > 0.04) {
                    d.x += dx / dist * step;
                    d.z += dz / dist * step;
                    d.heading = Math.atan2(dx, dz);
                    d.stride += step / 0.11;
                } else d.heading += Math.max(-dt * 4, Math.min(dt * 4, (face - d.heading + Math.PI * 3) % (Math.PI * 2) - Math.PI));
                d.y += (ty - d.y) * Math.min(1, dt * 8);
                const moving = dist > 0.04 && step > 1e-4;
                const barking = (d.doing === 'bark' || d.doing === 'greet') && dist < 0.3;
                d.pose = barking ? Math.floor(board.now * 4) % 2 === 0 ? 'bark' : 'stand' : moving ? Math.floor(d.stride) % 2 === 0 ? 'trot-a' : 'trot-b' : d.doing === 'door' || owner && owner.mode === 'linger' ? 'sit' : 'stand';
                draw(board, d);
            }
        },
        dispose () {
            for (const d of dogs)release(d);
            for (const l of leaving)release(l.d);
            leaving = [];
        }
    };
    const draw = (board, d)=>{
        const stage = board.stage;
        if (!stage) return;
        if (!d.handles) {
            d.handles = new Map();
            for (const p of DOG_POSES){
                const h = stage.spawnMesh(dogMesh(p, d.coat), place(d.x, d.y, d.z, d.heading, SIZE));
                h.setVisible(false);
                d.handles.set(p, h);
            }
        }
        if (d.shown !== d.pose) {
            if (d.shown) d.handles.get(d.shown)?.setVisible(false);
            d.handles.get(d.pose)?.setVisible(true);
            d.shown = d.pose;
        }
        d.handles.get(d.pose)?.setMatrix(place(d.x, d.y, d.z, d.heading, SIZE));
    };
    return chain;
}
function catNear(board, d) {
    for (const a of board.dressing?.actors ?? []){
        if (a.type !== 'cat') continue;
        const m = board.stage?.instance(a.id)?.base;
        if (!m) continue;
        const x = m[12], z = m[14];
        if (Math.hypot(x - d.x, z - d.z) < 2.5 && Math.abs(m[13] - d.y) < 0.6) return {
            x,
            z
        };
    }
    return null;
}
