import { rand } from '../../core/rand.js';
import { PORT } from '../../style/port.js';
import { removalPuff } from '../ships/puff.js';
export function slotPlace(ship, slot) {
    const body = ship.body;
    const plan = body?.rig.cargo;
    if (!body || !plan || ship.phase !== 'moored') return null;
    const [x, y, z] = plan.slots[slot];
    const m = ship.m;
    return {
        x: m[0] * x + m[4] * y + m[8] * z + m[12],
        y: m[1] * x + m[5] * y + m[9] * z + m[13],
        z: m[2] * x + m[6] * y + m[10] * z + m[14],
        yaw: ship.pose.yaw
    };
}
export function newVisit(ship, seed) {
    const n = PORT.movesMin + Math.floor(rand(seed, 'moves', ship.id, ship.visits) * (Math.max(PORT.movesMin, PORT.movesMax) - PORT.movesMin + 1));
    const unload = Math.ceil(n / 2);
    return {
        ship,
        unload,
        load: n - unload,
        busy: new Set(),
        unpacked: false
    };
}
function topSlot(ship, col) {
    const cargo = ship.body?.cargo ?? [];
    for(let k = col.length - 1; k >= 0; k--)if (cargo[col[k]]) return col[k];
    return -1;
}
function freeSlot(ship, col) {
    const cargo = ship.body?.cargo ?? [];
    for(let k = 0; k < col.length; k++)if (!cargo[col[k]]) return col[k];
    return -1;
}
export function nextJob(stage, seed, v, yard, crane) {
    const ship = v.ship;
    const plan = ship.body?.rig.cargo;
    if (!plan || ship.phase !== 'moored' || !ship.body) return null;
    const free = (k)=>!v.busy.has(k);
    const near = (p)=>{
        if (!p) return Infinity;
        const [lx, , lz] = crane.local(p.x, p.y, p.z);
        return Math.abs(lx) + Math.abs(lz) * 0.3;
    };
    const columns = plan.columns.map((col, c)=>({
            col,
            c,
            key: `col${c}`
        })).filter((x)=>free(x.key));
    const stacks = yard.stacks.filter((s)=>free(`stack${s.key}`));
    const unpack = yard.stacks.find((s)=>s.spot.unpack);
    const unloadJob = ()=>{
        const from = columns.map((x)=>({
                ...x,
                slot: topSlot(ship, x.col)
            })).filter((x)=>x.slot >= 0 && crane.reaches(slotPlace(ship, x.slot))).sort((a, b)=>near(slotPlace(ship, a.slot)) - near(slotPlace(ship, b.slot)))[0];
        if (!from) return null;
        const wantsUnpack = !v.unpacked && unpack && unpack.boxes.length === 0 && free(`stack${unpack.key}`) && crane.reaches(yard.placeOf(unpack, 0));
        const to = wantsUnpack ? unpack : stacks.filter((s)=>!s.spot.unpack && yard.nextOf(s) && crane.reaches(yard.nextOf(s))).sort((a, b)=>a.boxes.length - b.boxes.length || near(yard.nextOf(a)) - near(yard.nextOf(b)))[0];
        if (!to) return null;
        if (to === unpack) v.unpacked = true;
        return shipToStack(stage, seed, v, yard, from.c, from.slot, to);
    };
    const loadJob = ()=>{
        const fromStacks = stacks.filter((s)=>s.boxes.length > 0 && (!s.spot.unpack || !s.boxes[s.boxes.length - 1].full) && crane.reaches(yard.topOf(s))).sort((a, b)=>Number(!!b.spot.unpack) - Number(!!a.spot.unpack) || b.boxes.length - a.boxes.length || near(yard.topOf(a)) - near(yard.topOf(b)));
        const from = fromStacks[0];
        if (!from) return null;
        const to = columns.map((x)=>({
                ...x,
                slot: freeSlot(ship, x.col)
            })).filter((x)=>x.slot >= 0 && crane.reaches(slotPlace(ship, x.slot))).sort((a, b)=>near(slotPlace(ship, a.slot)) - near(slotPlace(ship, b.slot)))[0];
        if (!to) return null;
        return stackToShip(stage, seed, v, yard, from, to.c, to.slot);
    };
    const order = v.unload >= v.load ? [
        unloadJob,
        loadJob
    ] : [
        loadJob,
        unloadJob
    ];
    for (const make of order){
        if (make === unloadJob && v.unload <= 0) continue;
        if (make === loadJob && v.load <= 0) continue;
        const job = make();
        if (job) {
            if (make === unloadJob) v.unload--;
            else v.load--;
            return job;
        }
    }
    return null;
}
function puffAway(stage, seed, h, at, k) {
    if (at) removalPuff(stage, seed, at.x, at.y + PORT.boxH / 2, at.z, 1.1, k);
    h.release();
}
function shipToStack(stage, seed, v, yard, col, slot, to) {
    const ship = v.ship;
    const keys = [
        `col${col}`,
        `stack${to.key}`
    ];
    for (const k of keys)v.busy.add(k);
    let box = null;
    const done = ()=>{
        for (const k of keys)v.busy.delete(k);
    };
    const back = ()=>{
        const cargo = ship.body?.cargo;
        if (box && cargo && ship.phase === 'moored' && !cargo[slot]) {
            cargo[slot] = box;
            box = null;
            return true;
        }
        return false;
    };
    const stackOk = ()=>yard.stacks.includes(to) && yard.nextOf(to) !== null;
    const slotOk = ()=>!!ship.body?.cargo && ship.phase === 'moored' && !ship.body.cargo[slot];
    return {
        from: ()=>slotPlace(ship, slot),
        to: ()=>stackOk() ? yard.nextOf(to) : box && slotOk() ? slotPlace(ship, slot) : null,
        take () {
            const cargo = ship.body?.cargo;
            const b = cargo?.[slot];
            if (!cargo || !b || ship.phase !== 'moored') return null;
            cargo[slot] = null;
            box = b;
            return b.h;
        },
        put (h, at) {
            if (box && stackOk()) {
                yard.put(to, box);
                box = null;
            } else if (!back()) puffAway(stage, seed, h, at, slot);
            done();
        },
        abandon (h, at) {
            if (h && box && at && v.drop) v.drop(box, at, to);
            else if (h) puffAway(stage, seed, h, at, slot);
            else v.unload++;
            box = null;
            done();
        }
    };
}
function stackToShip(stage, seed, v, yard, from, col, slot) {
    const ship = v.ship;
    const keys = [
        `col${col}`,
        `stack${from.key}`
    ];
    for (const k of keys)v.busy.add(k);
    let box = null;
    const done = ()=>{
        for (const k of keys)v.busy.delete(k);
    };
    const back = ()=>{
        if (box && yard.stacks.includes(from) && yard.nextOf(from)) {
            yard.put(from, box);
            box = null;
            return true;
        }
        return false;
    };
    const slotOk = ()=>!!ship.body?.cargo && ship.phase === 'moored' && !ship.body.cargo[slot];
    const stackOk = ()=>yard.stacks.includes(from) && yard.nextOf(from) !== null;
    return {
        from: ()=>yard.stacks.includes(from) ? yard.topOf(from) : null,
        to: ()=>slotOk() ? slotPlace(ship, slot) : box && stackOk() ? yard.nextOf(from) : null,
        take () {
            if (!yard.stacks.includes(from)) return null;
            const b = yard.take(from);
            if (!b) return null;
            box = b;
            return b.h;
        },
        put (h, at) {
            const cargo = ship.body?.cargo;
            if (box && cargo && slotOk()) {
                cargo[slot] = box;
                box = null;
            } else if (!back()) puffAway(stage, seed, h, at, slot + 100);
            done();
        },
        abandon (h, at) {
            if (h && box && at && v.drop) v.drop(box, at, from);
            else if (h) puffAway(stage, seed, h, at, slot + 100);
            else v.load++;
            box = null;
            done();
        }
    };
}
