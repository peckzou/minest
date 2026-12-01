import { CELL_H, DIR4, keyX, keyY, keyZ, opposite } from '../../core/grid.js';
import { PEOPLE } from '../../style/people.js';
const STEPS_RUN = 0.6;
const STOOP_RUN = 0.34;
const DOOR_DEPTH = 0.24;
const HATCH_DEPTH = 0.5;
const DOOR_SQUARE = 0.36;
const FLOOR_LIFT = 0.015;
export function nodeCentre(nav, node) {
    const c = nav.nodes[node].cell;
    return {
        x: keyX(c) + 0.5,
        z: keyZ(c) + 0.5
    };
}
export function nodeHeight(nav, node) {
    const n = nav.nodes[node];
    return keyY(n.cell) * CELL_H + (n.rot !== undefined ? CELL_H / 2 : 0) + (n.lift ?? 0);
}
function flatHeight(nav, node) {
    const n = nav.nodes[node];
    const floor = n.surface === 'path' || n.surface === 'plaza' || n.surface === 'garden';
    return keyY(n.cell) * CELL_H + (floor ? FLOOR_LIFT : 0) + (n.lift ?? 0);
}
const PLINTH_RUN = 0.3;
function stairsRamp(nav, node) {
    const n = nav.nodes[node];
    if (n.rot === undefined) return null;
    const [dx, dz] = DIR4[n.rot];
    const y = keyY(n.cell) * CELL_H;
    const lo = dx !== 0 ? keyX(n.cell) : keyZ(n.cell);
    const up = dx + dz > 0;
    return {
        axis: dx !== 0 ? 0 : 1,
        from: up ? lo : lo + 1,
        to: up ? lo + 1 : lo,
        h0: y,
        h1: y + CELL_H
    };
}
function edgeRamp(nav, node, dir, run, h0, h1) {
    const c = nav.nodes[node].cell;
    const [dx, dz] = DIR4[dir];
    const axis = dx !== 0 ? 0 : 1;
    const lo = axis === 0 ? keyX(c) : keyZ(c);
    const edge = dx + dz > 0 ? lo + 1 : lo;
    return {
        axis,
        from: edge - (dx + dz) * run,
        to: edge,
        h0,
        h1
    };
}
export function doorThreshold(nav, door) {
    if (door.dir === undefined) return nodeCentre(nav, door.node);
    const [dx, dz] = DIR4[door.dir];
    return {
        x: keyX(door.cell) + 0.5 + dx * 0.5,
        z: keyZ(door.cell) + 0.5 + dz * 0.5
    };
}
function dirBetween(nav, a, b) {
    const ca = nav.nodes[a].cell, cb = nav.nodes[b].cell;
    const dx = keyX(cb) - keyX(ca), dz = keyZ(cb) - keyZ(ca);
    return dx > 0 ? 1 : dx < 0 ? 3 : dz > 0 ? 2 : 0;
}
function curveLength(x0, z0, cx, cz, x1, z1) {
    let len = 0;
    let px = x0, pz = z0;
    for(let i = 1; i <= 6; i++){
        const t = i / 6, u = 1 - t;
        const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
        const z = u * u * z0 + 2 * u * t * cz + t * t * z1;
        len += Math.hypot(x - px, z - pz);
        px = x;
        pz = z;
    }
    return len;
}
const doorSides = new WeakMap();
export function hasDoor(nav, node) {
    return doorDirs(nav, node).length > 0;
}
export function doorDirs(nav, node) {
    towardDoor(nav, node, 0, 0);
    return doorSides.get(nav)?.get(node) ?? [];
}
function towardDoor(nav, node, ox, oz) {
    let sides = doorSides.get(nav);
    if (!sides) {
        sides = new Map();
        for (const d of nav.doors){
            if (d.dir === undefined || d.node < 0) continue;
            const list = sides.get(d.node);
            if (list) list.push(d.dir);
            else sides.set(d.node, [
                d.dir
            ]);
        }
        doorSides.set(nav, sides);
    }
    for (const dir of sides.get(node) ?? [])if (-(DIR4[dir][0] * ox + DIR4[dir][1] * oz) > 0.05) return true;
    return false;
}
export function buildWalk(nav, route, opts = {}) {
    const lane = opts.lane ?? PEOPLE.lane;
    const pieces = [];
    const place = (door)=>{
        const p = opts.doorAt?.(door) ?? doorThreshold(nav, door);
        if (door.dir === undefined) return p;
        const [dx, dz] = DIR4[door.dir];
        const mid = doorThreshold(nav, door);
        const along = Math.max(-0.3, Math.min(0.3, dx !== 0 ? p.z - mid.z : p.x - mid.x));
        return {
            x: mid.x + dx * 0.02 + (dx !== 0 ? 0 : along),
            z: mid.z + dz * 0.02 + (dz !== 0 ? 0 : along)
        };
    };
    const move = (node, a, b, turn, link, ramp)=>{
        const c = nodeCentre(nav, node);
        const cx = turn ? c.x + laneShift(a, c) + laneShift(b, c) : (a.x + b.x) / 2;
        const cz = turn ? c.z + laneShiftZ(a, c) + laneShiftZ(b, c) : (a.z + b.z) / 2;
        const n = nav.nodes[node];
        pieces.push({
            kind: 'move',
            node,
            x0: a.x,
            z0: a.z,
            cx,
            cz,
            x1: b.x,
            z1: b.z,
            length: Math.max(1e-4, curveLength(a.x, a.z, cx, cz, b.x, b.z)),
            base: flatHeight(nav, node),
            ramp: ramp ?? stairsRamp(nav, node),
            sink0: 0,
            sink1: 0,
            link,
            seconds: 0,
            pace: n.rot !== undefined ? 0.7 : 1,
            door: null,
            enter: false
        });
    };
    const laneShift = (p, c)=>Math.abs(p.z - c.z) > 0.45 ? p.x - c.x : 0;
    const laneShiftZ = (p, c)=>Math.abs(p.x - c.x) > 0.45 ? p.z - c.z : 0;
    const doorPiece = (door, entering)=>{
        const t = place(door);
        const level = keyY(door.cell) * CELL_H;
        let inX = t.x, inZ = t.z;
        let sink = 0;
        if (door.dir === undefined) sink = -HATCH_DEPTH;
        else {
            inX -= DIR4[door.dir][0] * DOOR_DEPTH;
            inZ -= DIR4[door.dir][1] * DOOR_DEPTH;
        }
        const a = entering ? t : {
            x: inX,
            z: inZ
        };
        const b = entering ? {
            x: inX,
            z: inZ
        } : t;
        pieces.push({
            kind: 'door',
            node: door.node,
            x0: a.x,
            z0: a.z,
            cx: (a.x + b.x) / 2,
            cz: (a.z + b.z) / 2,
            x1: b.x,
            z1: b.z,
            length: Math.max(0.12, Math.hypot(b.x - a.x, b.z - a.z), -sink),
            base: door.dir === undefined ? flatHeight(nav, door.node) : level,
            ramp: null,
            sink0: entering ? 0 : sink,
            sink1: entering ? sink : 0,
            link: -1,
            seconds: 0,
            pace: 0.8,
            door,
            enter: entering
        });
    };
    const doorRamp = (door)=>{
        if (door.dir === undefined || door.drop === 0) return null;
        const level = keyY(door.cell) * CELL_H;
        return edgeRamp(nav, door.node, opposite(door.dir), STOOP_RUN, level - door.drop * CELL_H, level);
    };
    const { nodes, links } = route;
    let entry = opts.from ?? nodeCentre(nav, nodes[0]);
    let entryOnEdge = false;
    let entryDoor;
    if (opts.startDoor) {
        doorPiece(opts.startDoor, false);
        entry = place(opts.startDoor);
        entryOnEdge = opts.startDoor.dir !== undefined;
        entryDoor = opts.startDoor.dir;
    } else if (opts.from) {
        for (const d of nav.doors){
            if (d.node !== nodes[0] || d.dir === undefined) continue;
            const t = place(d);
            if (Math.hypot(t.x - opts.from.x, t.z - opts.from.z) < 0.3) entryDoor = d.dir;
        }
    }
    let startRamp = opts.startDoor ? doorRamp(opts.startDoor) : null;
    for(let i = 0; i < nodes.length; i++){
        const node = nodes[i];
        const last = i === nodes.length - 1;
        const link = last ? null : nav.links[links[i]];
        let exit;
        let exitOnEdge = false;
        let ramp = startRamp;
        startRamp = null;
        let after = null;
        let exitDoor;
        if (last) {
            if (opts.endDoor) {
                exit = place(opts.endDoor);
                exitDoor = opts.endDoor.dir;
                exitOnEdge = opts.endDoor.dir !== undefined;
                ramp = doorRamp(opts.endDoor) ?? ramp;
                const door = opts.endDoor;
                after = ()=>doorPiece(door, true);
            } else exit = opts.to ?? nodeCentre(nav, node);
        } else if (link.via === 'interior') {
            const here = nav.doors[link.a === node ? link.doorA : link.doorB];
            const there = nav.doors[link.a === node ? link.doorB : link.doorA];
            exit = place(here);
            exitOnEdge = here.dir !== undefined;
            exitDoor = here.dir;
            ramp = doorRamp(here) ?? ramp;
            const seconds = link.seconds ?? 1;
            after = ()=>{
                doorPiece(here, true);
                pieces.push({
                    ...pieces[pieces.length - 1],
                    kind: 'hide',
                    length: 0,
                    seconds,
                    link: links[i],
                    door: there,
                    sink0: 0,
                    sink1: 0,
                    enter: false
                });
                doorPiece(there, false);
            };
        } else {
            const next = nodes[i + 1];
            const d = dirBetween(nav, node, next);
            const [dx, dz] = DIR4[d];
            const c = nodeCentre(nav, node);
            const wide = link.post === true || nav.nodes[node].clutter === true || nav.nodes[next].clutter === true;
            let off = wide ? PEOPLE.laneWide : lane * (nav.runOf[links[i]] >= 0 ? 0.55 : 1);
            if (nav.nodes[node].pavilion !== undefined || nav.nodes[next].pavilion !== undefined) off = 0;
            if (wide && (towardDoor(nav, node, -dz * off, dx * off) || towardDoor(nav, next, -dz * off, dx * off))) off = -off;
            exit = {
                x: c.x + dx * 0.5 - dz * off,
                z: c.z + dz * 0.5 + dx * off
            };
            exitOnEdge = true;
            if (link.via === 'steps') {
                const up = link.a === node;
                const low = up ? node : next;
                const h = keyY(nav.nodes[low].cell) * CELL_H;
                if (up) ramp = edgeRamp(nav, node, d, STEPS_RUN, h, h + CELL_H);
                else startRamp = edgeRamp(nav, next, opposite(d), STEPS_RUN, h, h + CELL_H);
            }
        }
        if (nav.nodes[node].pavilion !== undefined) {
            for (const o of [
                i > 0 ? nodes[i - 1] : -1,
                last ? -1 : nodes[i + 1]
            ]){
                if (o < 0 || nav.nodes[o].pavilion !== undefined || link?.via === 'interior') continue;
                ramp = edgeRamp(nav, node, dirBetween(nav, node, o), PLINTH_RUN, flatHeight(nav, node), flatHeight(nav, o));
            }
            if (i > 0 && nav.nodes[nodes[i - 1]].pavilion === undefined && entryDoor === undefined) entryDoor = dirBetween(nav, nodes[i - 1], node);
            if (!last && link.via !== 'interior' && nav.nodes[nodes[i + 1]].pavilion === undefined && exitDoor === undefined) exitDoor = opposite(dirBetween(nav, node, nodes[i + 1]));
        }
        const c = nodeCentre(nav, node);
        const side = (p)=>Math.abs(p.x - c.x) > 0.45 ? 0 : Math.abs(p.z - c.z) > 0.45 ? 1 : -1;
        const turn = entryOnEdge && exitOnEdge && side(entry) !== -1 && side(exit) !== -1 && side(entry) !== side(exit);
        const endLink = last || link.via === 'interior' ? -1 : links[i];
        if (entryDoor === undefined && exitDoor === undefined) move(node, entry, exit, turn, endLink, ramp);
        else {
            let a = entry;
            if (entryDoor !== undefined) {
                const [dx, dz] = DIR4[entryDoor];
                const a2 = {
                    x: a.x + dx * DOOR_SQUARE,
                    z: a.z + dz * DOOR_SQUARE
                };
                move(node, a, a2, false, -1, ramp);
                a = a2;
            }
            if (exitDoor !== undefined) {
                const [dx, dz] = DIR4[exitDoor];
                const b2 = {
                    x: exit.x + dx * DOOR_SQUARE,
                    z: exit.z + dz * DOOR_SQUARE
                };
                if (Math.hypot(b2.x - a.x, b2.z - a.z) > 0.02) move(node, a, b2, false, -1, ramp);
                move(node, Math.hypot(b2.x - a.x, b2.z - a.z) > 0.02 ? b2 : a, exit, false, endLink, ramp);
            } else move(node, a, exit, false, endLink, ramp);
        }
        entryDoor = undefined;
        after?.();
        if (!last) {
            if (link.via === 'interior') {
                const there = nav.doors[link.a === node ? link.doorB : link.doorA];
                entry = place(there);
                entryOnEdge = there.dir !== undefined;
                entryDoor = there.dir;
                startRamp = doorRamp(there);
            } else {
                entry = exit;
                entryOnEdge = true;
            }
        }
    }
    return pieces;
}
export function pieceAt(p, t, out) {
    const u = 1 - t;
    const x = u * u * p.x0 + 2 * u * t * p.cx + t * t * p.x1;
    const z = u * u * p.z0 + 2 * u * t * p.cz + t * t * p.z1;
    out.x = x;
    out.z = z;
    out.dx = 2 * u * (p.cx - p.x0) + 2 * t * (p.x1 - p.cx);
    out.dz = 2 * u * (p.cz - p.z0) + 2 * t * (p.z1 - p.cz);
    let y = p.base;
    const r = p.ramp;
    if (r) {
        const k = ((r.axis === 0 ? x : z) - r.from) / (r.to - r.from);
        y = r.h0 + (r.h1 - r.h0) * (k < 0 ? 0 : k > 1 ? 1 : k);
    }
    out.y = y + p.sink0 + (p.sink1 - p.sink0) * t;
}
