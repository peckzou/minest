import { DIR4, edgeOf, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { BIKE } from '../../style/people.js';
import { doorDirs, nodeCentre, nodeHeight } from './walk.js';
const RIDE_ON = new Set([
    'path',
    'plaza',
    'deck',
    'trail',
    'grass'
]);
const LEAN_ON = new Set([
    'house',
    'tower',
    'lighthouse',
    'windmill',
    'wall',
    'fence',
    'marble'
]);
const BASKET = new Set([
    'loaf',
    'fishes',
    'basket',
    'petals',
    'bouquet',
    'cone'
]);
export function inBasket(load) {
    return load === null || BASKET.has(load) || load.includes('apple');
}
const TROUBLE = [
    'flee:',
    'bomb:',
    'fire:',
    'chase:',
    'raid:',
    'mischief:',
    'rebuild:'
];
const trouble = (g)=>{
    const tag = g?.errand?.tag ?? '';
    return TROUBLE.some((t)=>tag.startsWith(t));
};
export function createBikes(host, opts = {}) {
    let bikes = [];
    const byId = new Map();
    const ownerOf = new Map();
    let nav = null;
    let shape = null;
    const cap = ()=>opts.cap?.() ?? BIKE.cap;
    const riders = ()=>{
        let n = 0;
        for (const b of bikes)if (b.at === 'ridden') n++;
        return n;
    };
    const weatherOK = ()=>{
        const w = opts.weather?.();
        return !w || w.rain <= BIKE.rain && w.snow <= BIKE.snow && w.cover <= BIKE.cover;
    };
    const handOf = (p)=>{
        const b = ownerOf.get(p);
        return b && b.at === 'ridden' ? b : null;
    };
    const setOwner = (b, p)=>{
        if (b.owner && ownerOf.get(b.owner) === b) ownerOf.delete(b.owner);
        b.owner = p;
        if (p) ownerOf.set(p, b);
    };
    const take = (b)=>{
        b.at = 'ridden';
        b.rest = null;
        b.node = -1;
        b.ride = false;
        b.mounted = false;
        b.v = 1;
        b.pause = 0;
        b.judged.clear();
        b.fromEnd = b.toEnd = 0;
    };
    const rest = (b, at, r, node)=>{
        b.at = at;
        b.rest = r;
        b.node = node;
        b.cell = node >= 0 && nav ? nav.nodes[node].cell : -1;
        b.ride = b.mounted = false;
        b.pause = 0;
        b.tries = 0;
        const w = restPoint(b);
        b.x = w.x;
        b.z = w.z;
        b.y = node >= 0 && nav ? nodeHeight(nav, node) : b.y;
    };
    const restPoint = (b)=>{
        const r = b.rest;
        if (!r || !nav || b.node < 0) return {
            x: b.x,
            z: b.z
        };
        if (r.kind === 'stand' || r.kind === 'lying') return {
            x: r.x,
            z: r.z
        };
        const c = nodeCentre(nav, b.node);
        if (r.kind === 'wall') {
            const [dx, dz] = DIR4[r.dir];
            return {
                x: c.x + dx * 0.38 - dz * r.along,
                z: c.z + dz * 0.38 + dx * r.along
            };
        }
        const d = r.door.dir ?? 0;
        const [dx, dz] = DIR4[d];
        const fx = keyX(r.door.cell) + 0.5 + dx * 0.55, fz = keyZ(r.door.cell) + 0.5 + dz * 0.55;
        return {
            x: fx + dz * 0.32 * r.side,
            z: fz - dx * 0.32 * r.side
        };
    };
    const stepsOf = (door)=>{
        const f = shape?.features.find((x)=>x.id === door.feature);
        return f?.params?.steps ?? 0;
    };
    const lay = (b, p, node)=>{
        const n = node >= 0 ? node : p.node;
        const c = nav && n >= 0 ? nodeCentre(nav, n) : {
            x: p.x,
            z: p.z
        };
        const rx = -Math.cos(p.heading), rz = Math.sin(p.heading);
        const x = Math.max(c.x - 0.38, Math.min(c.x + 0.38, (node >= 0 ? c.x : p.x) + rx * 0.16));
        const z = Math.max(c.z - 0.38, Math.min(c.z + 0.38, (node >= 0 ? c.z : p.z) + rz * 0.16));
        rest(b, 'lying', {
            kind: 'lying',
            x,
            z,
            heading: p.heading
        }, n);
    };
    const park = (b, p, goal)=>{
        if (!nav) return;
        const node = p.node;
        const door = goal.door;
        if (door && door.dir !== undefined && door.node === node && door.socket !== undefined) {
            const taken = (side)=>bikes.some((o)=>o !== b && (o.at === 'home' && o.door?.feature === door.feature && side === 1 || o.rest?.kind === 'door' && o.rest.door.feature === door.feature && o.rest.side === side));
            const side = !taken(1) ? 1 : !taken(-1) ? -1 : 0;
            if (side !== 0) {
                rest(b, 'parked', {
                    kind: 'door',
                    door,
                    side,
                    steps: stepsOf(door)
                }, node);
                return;
            }
        }
        const cell = nav.nodes[node].cell;
        const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
        const c = nodeCentre(nav, node);
        const doors = doorDirs(nav, node);
        let best = null;
        for(let dir = 0; dir < 4; dir = dir + 1){
            if (doors.includes(dir)) continue;
            const [dx, dz] = DIR4[dir];
            const kind = shape?.kinds.get(key(x + dx, y, z + dz));
            const edge = shape?.edgeAt.has(edgeOf(cell, dir)) ?? false;
            if (!edge && !(kind !== undefined && LEAN_ON.has(kind))) continue;
            if (bikes.some((o)=>o !== b && o.node === node && o.rest?.kind === 'wall' && o.rest.dir === dir)) continue;
            const d = Math.hypot(p.x - (c.x + dx * 0.4), p.z - (c.z + dz * 0.4));
            if (!best || d < best.d) best = {
                dir,
                d
            };
        }
        if (best) {
            const [dx, dz] = DIR4[best.dir];
            const lat = (p.x - c.x) * -dz + (p.z - c.z) * dx;
            rest(b, 'parked', {
                kind: 'wall',
                dir: best.dir,
                along: lat > 0 ? -0.16 : 0.16
            }, node);
            return;
        }
        const rx = -Math.cos(p.heading), rz = Math.sin(p.heading);
        const sx = Math.max(c.x - 0.36, Math.min(c.x + 0.36, p.x + rx * 0.2));
        const sz = Math.max(c.z - 0.36, Math.min(c.z + 0.36, p.z + rz * 0.2));
        rest(b, 'parked', {
            kind: 'stand',
            x: sx,
            z: sz,
            heading: p.heading
        }, node);
    };
    const outdoors = (route)=>route.links.every((l)=>nav.links[l].via !== 'interior');
    const mayRide = (p, route, goal, time, b)=>{
        if (!nav || p.child || p.raider || p.leaving || p.costume !== null) return false;
        if (!(time.isDay || time.isDusk) || !weatherOK() || trouble(goal)) return false;
        if (route.nodes.length - 1 < (b.at === 'ridden' ? 3 : BIKE.minWalk) || !outdoors(route)) return false;
        if (!inBasket(goal.errand ? goal.errand.load : p.load)) return false;
        return riders() - (b.at === 'ridden' ? 1 : 0) < cap();
    };
    const rideable = (p, b, walk, i)=>{
        const piece = walk[i];
        if (piece.kind !== 'move' || piece.ramp !== null || piece.sink0 !== 0 || piece.sink1 !== 0) return false;
        const n = nav.nodes[piece.node];
        if (!RIDE_ON.has(n.surface) || n.rot !== undefined || n.lift !== undefined || n.pavilion !== undefined) return false;
        const prev = walk[i - 1];
        if (prev && prev.link >= 0) {
            const via = nav.links[prev.link].via;
            if (via === 'stairs' || via === 'steps') return false;
        }
        if (piece.link >= 0) {
            const via = nav.links[piece.link].via;
            if (via === 'stairs' || via === 'steps') return false;
        }
        const k = walk.length - i;
        let clear = b.judged.get(k);
        if (clear === undefined) {
            let others = 0;
            for (const q of host.people)if (q !== p && q.visible && q.node === piece.node && q.mode !== 'home' && q.mode !== 'visit' && q.mode !== 'gone') others++;
            clear = others < BIKE.crowd && !host.crowded(n.cell);
            b.judged.set(k, clear);
        }
        return clear;
    };
    const bendKeep = (piece)=>{
        const ax = piece.cx - piece.x0, az = piece.cz - piece.z0, bx = piece.x1 - piece.cx, bz = piece.z1 - piece.cz;
        const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
        if (la < 1e-6 || lb < 1e-6) return 1;
        const cos = Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)));
        const bend = Math.acos(cos);
        return Math.max(0.3, 1 - (1 - BIKE.turn) * (bend / (Math.PI / 2)));
    };
    const index = (p, fromEnd)=>p.walk ? p.walk.length - fromEnd : -1;
    const judge = (p, b, walk)=>{
        const i = p.at;
        const on = b.ride && i >= index(p, b.fromEnd) && i <= index(p, b.toEnd) && rideable(p, b, walk, i);
        if (on === b.mounted) return;
        const first = on && i === index(p, b.fromEnd);
        const last = !on && i > index(p, b.toEnd);
        b.mounted = on;
        if ((first || last) && p.held < 0) b.pause = BIKE.mount;
        b.v = on ? first ? 0.4 : 1 : 1;
    };
    return {
        get all () {
            return bikes;
        },
        inHand: handOf,
        riders,
        sync (sh, dressing, graph) {
            nav = graph;
            shape = sh;
            const seen = new Set();
            const next = [];
            for (const prop of dressing.props){
                if (prop.type !== 'door-bike' || !('socket' in prop.at)) continue;
                const socket = prop.at.socket;
                const door = graph.doors.find((d)=>d.socket === socket) ?? null;
                if (!door || door.node < 0) continue;
                seen.add(prop.id);
                const params = prop.params ?? {};
                let b = byId.get(prop.id);
                if (!b) {
                    b = {
                        id: prop.id,
                        home: door.structure,
                        door,
                        prop: prop.id,
                        paint: params.paint ?? 0,
                        steps: params.steps ?? 0,
                        owner: null,
                        at: 'home',
                        rest: null,
                        node: -1,
                        cell: -1,
                        x: 0,
                        y: 0,
                        z: 0,
                        ride: false,
                        mounted: false,
                        v: 1,
                        pause: 0,
                        fromEnd: 0,
                        toEnd: 0,
                        judged: new Map(),
                        tries: 0
                    };
                    byId.set(prop.id, b);
                }
                b.home = door.structure;
                b.door = door;
                b.prop = prop.id;
                b.paint = params.paint ?? b.paint;
                b.steps = params.steps ?? b.steps;
                next.push(b);
            }
            for (const b of bikes){
                if (seen.has(b.id)) continue;
                b.prop = null;
                b.door = null;
                if (b.at === 'home') {
                    setOwner(b, null);
                    byId.delete(b.id);
                    continue;
                }
                next.push(b);
            }
            bikes = next;
            for (const b of bikes){
                if (b.at !== 'parked' && b.at !== 'lying') continue;
                const node = b.cell >= 0 ? graph.nodeAt.get(b.cell) : undefined;
                let ok = node !== undefined;
                if (ok && b.rest?.kind === 'door') {
                    const was = b.rest.door;
                    const door = graph.doors.find((d)=>d.feature === was.feature && d.structure === was.structure && d.node === node);
                    if (door) b.rest = {
                        ...b.rest,
                        door
                    };
                    else ok = false;
                }
                if (ok) {
                    b.node = node;
                    continue;
                }
                const near = nearestNode(graph, b.x, b.y, b.z);
                if (near < 0) {
                    setOwner(b, null);
                    b.at = 'lying';
                    b.node = -1;
                    continue;
                }
                const c = nodeCentre(graph, near);
                b.node = near;
                b.cell = graph.nodes[near].cell;
                b.at = 'lying';
                b.rest = {
                    kind: 'lying',
                    x: c.x,
                    z: c.z,
                    heading: b.rest && 'heading' in b.rest ? b.rest.heading : 0
                };
                b.x = c.x;
                b.z = c.z;
                b.y = nodeHeight(graph, near);
            }
            for (const b of bikes){
                const o = b.owner;
                const keeps = o !== null && o.mode !== 'gone' && host.people.includes(o) && (b.prop === null || o.home === b.home && !o.leaving);
                if (!keeps) {
                    if (o && b.at === 'ridden' && o.mode !== 'gone' && host.people.includes(o)) continue;
                    setOwner(b, null);
                }
            }
            for (const b of bikes){
                if (b.owner || b.prop === null) continue;
                let best = null;
                for (const p of host.people){
                    if (p.home !== b.home || p.child || p.shutIn || p.leaving || p.raider || p.mode === 'gone' || ownerOf.has(p)) continue;
                    if (!best || p.index < best.index || p.index === best.index && p.id < best.id) best = p;
                }
                if (best) setOwner(b, best);
            }
            for (const [p, b] of ownerOf)if (b.owner !== p || !bikes.includes(b)) ownerOf.delete(p);
        },
        next (p, stayIn) {
            const b = ownerOf.get(p);
            if (!b || b.at === 'home') return null;
            if (b.at === 'ridden') {
                if (p.mode !== 'walk' && ++b.tries > 3 && nav && p.node >= 0) {
                    rest(b, 'parked', {
                        kind: 'stand',
                        x: p.x - Math.cos(p.heading) * 0.2,
                        z: p.z + Math.sin(p.heading) * 0.2,
                        heading: p.heading
                    }, p.node);
                    return null;
                }
                return 'home';
            }
            if (!nav || b.node < 0 || p.node < 0 || nav.part[b.node] !== nav.part[p.node]) return null;
            if (p.mode !== 'home' && (p.node === b.node || Math.hypot(p.x - b.x, p.z - b.z) < 0.9 && Math.abs(p.y - b.y) < 0.3)) {
                take(b);
                return 'home';
            }
            if (stayIn) return null;
            const c = nodeCentre(nav, b.node);
            const sx = c.x + (b.x - c.x) * 0.3, sz = c.z + (b.z - c.z) * 0.3;
            return {
                node: b.node,
                spot: {
                    x: sx,
                    z: sz
                },
                face: Math.atan2(b.x - sx, b.z - sz)
            };
        },
        plan (p, route, goal, time) {
            if (!nav) return;
            const b = handOf(p);
            if (!b) {
                const own = ownerOf.get(p);
                if (!own || own.at !== 'home' || own.prop === null || p.mode !== 'home' || !own.door || own.door.node !== route.nodes[0]) return;
                if (!mayRide(p, route, goal, time, own)) return;
                take(own);
                own.ride = true;
                return;
            }
            if (trouble(goal) || p.raider) {
                lay(b, p, p.node);
                return;
            }
            b.ride = mayRide(p, route, goal, time, b);
            b.mounted = false;
            b.pause = 0;
        },
        started (p, walk) {
            const b = handOf(p);
            if (!b) return;
            b.mounted = false;
            b.judged.clear();
            const first = walk[0].node, last = walk[walk.length - 1].node;
            let from = walk.length, to = -1;
            for(let i = 0; i < walk.length; i++){
                if (walk[i].kind === 'move' && walk[i].node !== first) {
                    from = i;
                    break;
                }
            }
            for(let i = walk.length - 1; i >= 0; i--){
                if (walk[i].kind === 'move' && walk[i].node !== last) {
                    to = i;
                    break;
                }
            }
            b.fromEnd = walk.length - from;
            b.toEnd = walk.length - to;
        },
        pace (p, dt) {
            const b = handOf(p);
            if (!b) return 1;
            const walk = p.walk;
            if (!walk || p.mode !== 'walk') {
                b.mounted = false;
                b.v = 1;
                return 1;
            }
            const i = p.at;
            judge(p, b, walk);
            if (b.pause > 0) {
                b.pause = Math.max(0, b.pause - dt);
                return 0;
            }
            if (!b.mounted) {
                b.v = 1;
                return 1;
            }
            const piece = walk[i];
            const left = (1 - p.t) * piece.length;
            let want = BIKE.speed * bendKeep(piece);
            const nextPiece = walk[i + 1];
            if (left < BIKE.slowAt) {
                if (!nextPiece || !(i + 1 <= index(p, b.toEnd) && rideable(p, b, walk, i + 1))) want = Math.min(want, 1);
                else want = Math.min(want, BIKE.speed * bendKeep(nextPiece));
            }
            b.v += (want - b.v) * Math.min(1, dt * BIKE.ease);
            b.v = Math.max(0.4, b.v);
            return b.v;
        },
        mounted (p) {
            return handOf(p)?.mounted === true;
        },
        entered (p, goal) {
            const b = handOf(p);
            const walk = p.walk;
            if (!b || !walk || !nav || p.mode !== 'walk') return;
            judge(p, b, walk);
            if (!goal || goal.door || p.at !== index(p, b.toEnd) + 1) return;
            const piece = walk[p.at], before = walk[p.at - 1];
            if (!before || piece.kind !== 'move' || goal.seat < 0 && nav.nodes[piece.node].clutter !== true) return;
            const dx = piece.cx - piece.x0, dz = piece.cz - piece.z0, len = Math.hypot(dx, dz) || 1;
            const fx = dx / len, fz = dz / len;
            const c = nodeCentre(nav, before.node);
            const x = Math.max(c.x - 0.38, Math.min(c.x + 0.38, piece.x0 - fx * 0.2 - fz * 0.3));
            const z = Math.max(c.z - 0.38, Math.min(c.z + 0.38, piece.z0 - fz * 0.2 + fx * 0.3));
            rest(b, 'parked', {
                kind: 'stand',
                x,
                z,
                heading: Math.atan2(fx, fz)
            }, before.node);
        },
        arrive (p, goal) {
            const b = handOf(p);
            if (!b) return;
            b.mounted = false;
            if (goal.kind === 'home' && b.prop !== null && b.door && goal.door?.feature === b.door.feature) {
                b.at = 'home';
                b.rest = null;
                b.node = -1;
                b.ride = false;
                b.tries = 0;
                return;
            }
            park(b, p, goal);
            if (goal.kind === 'leave') setOwner(b, null);
        },
        drop (p, node) {
            const b = handOf(p);
            if (!b) return;
            lay(b, p, node ?? p.node);
        },
        gone (p) {
            const b = ownerOf.get(p);
            if (!b) return;
            if (b.at === 'ridden') {
                if (p.node >= 0) rest(b, 'parked', {
                    kind: 'stand',
                    x: p.x,
                    z: p.z,
                    heading: p.heading
                }, p.node);
                else lay(b, p, -1);
            }
            setOwner(b, null);
        }
    };
}
function nearestNode(nav, x, y, z) {
    let best = -1, bestD = Infinity;
    for(let i = 0; i < nav.nodes.length; i++){
        const n = nav.nodes[i];
        if (n.rot !== undefined || n.passage !== undefined) continue;
        const dx = keyX(n.cell) + 0.5 - x, dz = keyZ(n.cell) + 0.5 - z, dy = (keyY(n.cell) * 0.8 - y) * 1.5;
        const d = dx * dx + dz * dz + dy * dy;
        if (d < bestD) {
            bestD = d;
            best = i;
        }
    }
    return best;
}
