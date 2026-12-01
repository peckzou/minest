import { CELL_H, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineSystem } from '../api.js';
import { crowdOf } from '../doors/table.js';
import { nodeCentre, nodeHeight } from '../people/walk.js';
import { mischiefOf } from './director.js';
import { ownStage } from './owned.js';
import { throwerOf } from './thrown.system.js';
import { harbourOf } from '../ships/visit.js';
import { rigOf } from '../../parts/actors/ships/rig.js';
import { mapEdge } from '../../rules/life/ship-routes.js';
import { alienMesh, coneMesh, domeMesh, helpMesh, lightsMesh, poolMesh, SAUCER, saucerMesh, ufoShadowMesh } from './ufo-art.js';
export const UFO = {
    apart: 2.4,
    stack: 0.95,
    minHover: 2.2,
    glide: 3.5,
    climb: 2.4,
    arrive: 3,
    beamOn: 0.5,
    lift: 4,
    leave: 1.6,
    awayMin: 20,
    awayMax: 40,
    lower: 2.4,
    seek: 3.2,
    clear: 0.6,
    margin: 1.2,
    prep: 0.55,
    elsewhere: 6
};
const isSailor = (c)=>'hand' in c;
const MESHES = [
    saucerMesh,
    domeMesh,
    alienMesh,
    ()=>lightsMesh(0),
    ()=>lightsMesh(1),
    coneMesh,
    poolMesh,
    ufoShadowMesh,
    helpMesh
];
const registry = new WeakMap();
export function ufosOf(stage) {
    return registry.get(stage) ?? null;
}
const BEAM_POOL = SAUCER.r * 1.0;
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
const easeOut = (u)=>1 - (1 - u) ** 3;
const easeInOut = (u)=>u * u * (3 - 2 * u);
function takeable(p, list) {
    if (!p.visible || p.mode === 'home' || p.mode === 'visit' || p.mode === 'gone' || p.mode === 'thrown' || p.shutIn || p.inCloud || p.fade < 1) return false;
    return !list.some((s)=>s.person === p);
}
function sailorNow(c, list) {
    if (list.some((s)=>s.sailor && s.sailor.hand.crew === c.hand.crew && s.sailor.hand.i === c.hand.i)) return null;
    if (c.ship.crew !== c.hand.crew || c.ship.phase === 'sinking') return null;
    return c.hand.crew.deckHands().find((d)=>d.i === c.hand.i) ?? null;
}
function catchAt(c, list) {
    if (isSailor(c)) return sailorNow(c, list);
    return takeable(c, list) ? c : null;
}
export function pickPerson(pool, list, x, z) {
    let best = null, bestD = Infinity;
    for (const c of pool){
        const at = catchAt(c, list);
        if (!at) continue;
        const d = Math.hypot(at.x - x, at.z - z);
        if (d < bestD) {
            bestD = d;
            best = c;
        }
    }
    return best;
}
function aim(s, c) {
    s.person = c && !isSailor(c) ? c : null;
    s.sailor = c && isSailor(c) ? c : null;
}
function shipTop(ship) {
    const rig = rigOf(ship.kind, ship.look);
    let head = 1;
    for (const m of rig.masts)head = Math.max(head, m.head);
    return ship.m[5] * (head + 0.45) + ship.m[13];
}
const TREE = 2 * CELL_H + 0.3;
export function skyTop(t, shape, x, z, r) {
    const g = t?.ground;
    if (!g) return {
        top: 1,
        ground: 0.8
    };
    let top = 0;
    for(let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++){
        for(let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++){
            const nx = Math.max(cx, Math.min(cx + 1, x)), nz = Math.max(cz, Math.min(cz + 1, z));
            if (Math.hypot(nx - x, nz - z) > r) continue;
            top = Math.max(top, g.surface(cx + 0.5, cz + 0.5, 99).h, g.surface(nx, nz, 99).h);
        }
    }
    for (const [cx, cz, tt] of treesOf(shape)){
        if (Math.abs(cx - x) > r + 1 || Math.abs(cz - z) > r + 1 || Math.hypot(cx - x, cz - z) > r + 0.7) continue;
        top = Math.max(top, tt);
    }
    const s = g.surface(x, z, 99);
    return {
        top,
        ground: s.water ? SEA_Y : s.h
    };
}
const treeCache = new WeakMap();
function treesOf(shape) {
    if (!shape) return [];
    let l = treeCache.get(shape);
    if (!l) {
        l = [];
        for (const [c, k] of shape.kinds)if (k === 'tree') l.push([
            keyX(c) + 0.5,
            keyZ(c) + 0.5,
            keyY(c) * CELL_H + TREE
        ]);
        treeCache.set(shape, l);
    }
    return l;
}
function hoverAt(t, shape, x, z) {
    const { top, ground } = skyTop(t, shape, x, z, SAUCER.r + 0.4);
    return {
        y: Math.max(top + UFO.clear, ground + UFO.minHover),
        ground
    };
}
function cruiseOf(st, t) {
    if (st.cruise > 0) return st.cruise;
    const { top } = skyTop(t, st.shape, SIZE_X / 2, SIZE_Z / 2, SIZE_X * 0.75);
    st.cruise = top + UFO.margin;
    return st.cruise;
}
function edgePoint(y, n, what) {
    const side = Math.floor(rand(n, what) * 4);
    const along = 6 + rand(n, what, 'along') * (SIZE_X - 12);
    const out = -9;
    const p = side === 0 ? {
        x: along,
        z: out
    } : side === 1 ? {
        x: SIZE_X - out,
        z: along
    } : side === 2 ? {
        x: along,
        z: SIZE_Z - out
    } : {
        x: out,
        z: along
    };
    return {
        x: p.x,
        y,
        z: p.z
    };
}
function phase(s, p) {
    s.phase = p;
    s.t = 0;
    s.wait = 0;
}
function fly(s, dur, arriving, wait = 0) {
    const u = Math.max(0, Math.min(1, (s.t - wait) / dur));
    if (arriving) {
        const h = easeOut(Math.min(1, u / 0.7)), v = easeInOut(Math.max(0, (u - 0.7) / 0.3));
        s.x = s.from.x + (s.to.x - s.from.x) * h;
        s.z = s.from.z + (s.to.z - s.from.z) * h;
        s.y = s.from.y + (s.to.y - s.from.y) * v;
    } else {
        const v = easeInOut(Math.min(1, u / 0.35)), h = Math.max(0, (u - 0.35) / 0.65) ** 2;
        s.y = s.from.y + (s.to.y - s.from.y) * v;
        s.x = s.from.x + (s.to.x - s.from.x) * h;
        s.z = s.from.z + (s.to.z - s.from.z) * h;
    }
    return u;
}
function holdOver(st, s, dt) {
    const u = s.t / UFO.arrive;
    if (u > 0.71) {
        for (const o of st.list){
            if (o === s || o.phase === 'gone' || o.phase === 'done' || o.y > s.y - 0.05 || Math.hypot(o.x - s.to.x, o.z - s.to.z) >= SAUCER.r * 2 + 0.3) continue;
            if (o.y + UFO.stack > s.to.y) s.to.y = o.y + UFO.stack;
        }
        s.hover = {
            ...s.to
        };
        return;
    }
    if (u < 0.69 || s.wait >= 30) return;
    s.to.y = stacked(st, s.to.x, s.to.z, s.to.y, s);
    s.hover = {
        ...s.to
    };
    const busy = st.list.some((o)=>o !== s && o.phase !== 'gone' && o.phase !== 'done' && o.y < s.y + 0.4 && o.y > s.to.y - (SAUCER.under + SAUCER.over + 0.2) && Math.hypot(o.x - s.x, o.z - s.z) < SAUCER.r * 2 + 0.3);
    if (!busy) return;
    s.t -= dt;
    s.wait += dt;
}
function freeLane(st, self) {
    for(let k = 0;; k++)if (!st.list.some((o)=>o !== self && o.phase !== 'done' && o.lane === k)) return k;
}
function stacked(st, x, z, y, self) {
    let h = y;
    for (const o of st.list){
        if (o === self || o.phase === 'gone' || o.phase === 'done' || Math.hypot(o.hover.x - x, o.hover.z - z) >= UFO.apart) continue;
        h = Math.max(h, o.hover.y + UFO.stack);
    }
    return h;
}
function create(st, stage, x, y, z, pool) {
    const t = throwerOf(stage);
    const n = ++st.n;
    const { y: hy, ground } = hoverAt(t, st.shape, x, z);
    const lane = freeLane(st);
    const cruise = cruiseOf(st, t) + lane * UFO.stack;
    const from = edgePoint(cruise, n, 'in');
    const own = st.own.stage;
    const s = {
        n,
        phase: 'in',
        t: 0,
        x: from.x,
        y: from.y,
        z: from.z,
        from,
        to: {
            x,
            y: stacked(st, x, z, hy),
            z
        },
        ground,
        foot: ground,
        click: {
            x,
            z
        },
        pool,
        sailor: null,
        toShip: false,
        gx: x,
        gz: z,
        person: null,
        aboard: false,
        away: UFO.awayMin + rand(n, 'away') * (UFO.awayMax - UFO.awayMin),
        spin: 0,
        beam: 0,
        lean: 0,
        leanYaw: 0,
        gy: 0,
        wait: 0,
        yielded: 0,
        lane,
        hover: {
            x: 0,
            y: 0,
            z: 0
        },
        vx: 0,
        vz: 0,
        ax: 1,
        az: 0,
        h: MESHES.map((mesh)=>{
            const h = own.spawnMesh(mesh(), HIDE);
            h.setVisible(false);
            return h;
        })
    };
    void y;
    s.hover = {
        ...s.to
    };
    aim(s, pickPerson(pool, st.list, x, z));
    st.list.push(s);
    return true;
}
function step(st, stage, s, dt) {
    s.t += dt;
    const x0 = s.x, y0 = s.y, z0 = s.z;
    const going = s.phase === 'away' || s.phase === 'leave';
    s.spin += dt * (going ? 1.2 + Math.min(1, s.t / UFO.prep) * 9 : 1.2);
    const t = throwerOf(stage);
    const crowd = crowdOf(stage);
    const p = s.person;
    switch(s.phase){
        case 'in':
            {
                holdOver(st, s, dt);
                if (fly(s, UFO.arrive, true) < 1) break;
                {
                    const others = st.list.filter((o)=>o !== s);
                    const c = s.sailor ?? p;
                    if (!c || !catchAt(c, others)) aim(s, pickPerson(s.pool, others, s.click.x, s.click.z));
                }
                phase(s, s.person || s.sailor ? 'glide' : 'seek');
                break;
            }
        case 'glide':
            {
                const others = st.list.filter((o)=>o !== s);
                const c = s.sailor ?? p;
                const at = c ? catchAt(c, others) : null;
                if (!c || !at) {
                    aim(s, pickPerson(s.pool, others, s.x, s.z));
                    if (!s.person && !s.sailor) phase(s, 'seek');
                    break;
                }
                const dx = at.x - s.x, dz = at.z - s.z, d = Math.hypot(dx, dz);
                const step = Math.min(d, UFO.glide * dt);
                const nx = s.x + (d > 0 ? dx / d * step : 0), nz = s.z + (d > 0 ? dz / d * step : 0);
                let need = hoverAt(t, st.shape, nx, nz).y;
                if (s.sailor) need = Math.max(need, shipTop(s.sailor.ship) + UFO.clear);
                for (const o of st.list){
                    if (o === s || o.phase !== 'beam' && o.phase !== 'lift' && o.phase !== 'seek' && o.phase !== 'drop' && !(o.phase === 'glide' && o.n < s.n)) continue;
                    if (Math.hypot(o.x - nx, o.z - nz) < SAUCER.r * 2 + 0.3) need = Math.max(need, o.y + UFO.stack);
                }
                if (need > s.y + 0.01) {
                    s.y = Math.min(need, s.y + UFO.climb * dt);
                    break;
                }
                if (st.list.some((o)=>o !== s && (o.phase === 'in' || o.phase === 'back') && o.t / UFO.arrive > 0.715 && Math.hypot(o.to.x - nx, o.to.z - nz) < SAUCER.r * 2 + 0.3 && Math.abs(o.to.y - s.y) < SAUCER.under + SAUCER.over + 0.3)) break;
                s.x = nx;
                s.z = nz;
                s.to = {
                    x: nx,
                    y: s.y,
                    z: nz
                };
                s.hover = {
                    x: nx,
                    y: s.y,
                    z: nz
                };
                s.ground = hoverAt(t, st.shape, nx, nz).ground;
                if (d > 0.04) break;
                let q = p;
                if (s.sailor) {
                    const hand = s.sailor.hand;
                    q = crowd && t && hand.crew.take(hand.i) ? crowd.stray(at.x, at.y, at.z, at.heading, hand.look) : null;
                    if (!q) {
                        aim(s, null);
                        phase(s, 'seek');
                        break;
                    }
                    s.person = q;
                }
                if (!q || !t || !t.grab(q)) {
                    if (q && s.sailor) giveBack(s, t);
                    aim(s, null);
                    phase(s, 'seek');
                    break;
                }
                t.beamed.add(q);
                s.gx = q.x;
                s.gz = q.z;
                s.gy = q.y + 0.3;
                t.carry(q, s.gx, s.gy, s.gz);
                s.x = s.gx;
                s.z = s.gz;
                phase(s, 'beam');
                break;
            }
        case 'beam':
            {
                s.beam = Math.min(1, s.t / UFO.beamOn);
                s.lean = 0;
                if (!p || !t || !t.thrown.has(p)) {
                    s.person = null;
                    phase(s, 'seek');
                    break;
                }
                t.carry(p, s.gx, s.gy, s.gz);
                if (s.t < UFO.beamOn) break;
                t.knockLoose(p);
                phase(s, 'lift');
                break;
            }
        case 'lift':
            {
                if (!p || !t || !t.thrown.has(p)) {
                    s.person = null;
                    phase(s, 'leave');
                    break;
                }
                s.gy += (0.25 + s.t * 0.8) * dt;
                const hatch = s.y - 0.02;
                const b = t.thrown.get(p).body;
                b.heading += dt * 1.2;
                t.carry(p, s.gx, Math.min(s.gy, hatch + 0.3), s.gz);
                if (s.gy >= hatch + 0.3 || s.t > UFO.lift + 4) {
                    s.lean = 0;
                    s.aboard = true;
                    p.visible = false;
                    phase(s, 'away');
                    s.from = {
                        x: s.x,
                        y: s.y,
                        z: s.z
                    };
                    s.to = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'out');
                }
                break;
            }
        case 'seek':
            {
                s.beam = Math.min(1, s.t / UFO.beamOn) * (s.t > UFO.seek - 0.4 ? Math.max(0, (UFO.seek - s.t) / 0.4) : 1);
                s.lean = 0.32 * Math.min(1, s.t / 0.8);
                s.leanYaw = s.t * 2.2;
                {
                    const reach = Math.tan(s.lean) * Math.max(0.2, s.y - s.ground);
                    s.foot = skyTop(t, st.shape, s.x + Math.sin(s.leanYaw) * reach, s.z + Math.cos(s.leanYaw) * reach, 0).ground;
                }
                if (s.t < UFO.seek) break;
                s.lean = 0;
                s.beam = 0;
                s.from = {
                    x: s.x,
                    y: s.y,
                    z: s.z
                };
                s.to = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'out');
                phase(s, 'leave');
                break;
            }
        case 'away':
        case 'leave':
            {
                s.beam = Math.max(0, s.beam - dt * 3);
                if (s.t > UFO.prep && s.wait < 20) {
                    let bx = 0, bz = 0, blocked = false;
                    for (const o of st.list){
                        if (o === s || o.phase === 'gone' || o.phase === 'done' || (o.phase === 'in' || o.phase === 'back') && o.t / UFO.arrive <= 0.715) continue;
                        if (o.y < s.y - 0.05 || o.y > s.to.y + SAUCER.under + SAUCER.over + 0.15) continue;
                        const ox = s.x - o.x, oz = s.z - o.z, od = Math.hypot(ox, oz);
                        if (od >= SAUCER.r * 2 + 0.3) continue;
                        blocked = true;
                        bx += od > 0.01 ? ox / od : 0;
                        bz += od > 0.01 ? oz / od : 0;
                    }
                    if (blocked) {
                        const tx = s.to.x - s.x, tz = s.to.z - s.z, td = Math.hypot(tx, tz) || 1;
                        bx += 0.5 * tx / td;
                        bz += 0.5 * tz / td;
                        const bd = Math.hypot(bx, bz) || 1;
                        const nx = s.x + bx / bd * UFO.glide * dt, nz = s.z + bz / bd * UFO.glide * dt;
                        if (!st.list.some((o)=>o !== s && o.phase !== 'gone' && o.phase !== 'done' && Math.hypot(o.x - nx, o.z - nz) < SAUCER.r * 2 + 0.25 && Math.abs(o.y - s.y) < SAUCER.under + SAUCER.over + 0.15)) s.from = {
                            x: nx,
                            y: s.y,
                            z: nz
                        };
                        s.t = UFO.prep;
                        s.wait += dt;
                    }
                }
                const u = fly(s, UFO.leave, false, UFO.prep);
                if (p && s.aboard && t) t.carry(p, s.x, s.y + 0.1, s.z);
                if (u < 1) break;
                if (s.phase === 'leave' || !p) {
                    phase(s, 'done');
                    break;
                }
                phase(s, 'gone');
                break;
            }
        case 'gone':
            {
                if (p && t) t.carry(p, s.x, s.y + 0.1, s.z);
                if (s.t < s.away) break;
                const deck = s.sailor ? deckOf(s.sailor) : null;
                if (deck && p) {
                    s.toShip = true;
                    s.lane = freeLane(st, s);
                    s.wait = 0;
                    s.from = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'back');
                    s.x = s.from.x;
                    s.y = s.from.y;
                    s.z = s.from.z;
                    s.to = {
                        x: deck[0],
                        y: stacked(st, deck[0], deck[2], Math.max(hoverAt(t, st.shape, deck[0], deck[2]).y, shipTop(s.sailor.ship) + UFO.clear)),
                        z: deck[2]
                    };
                    s.hover = {
                        ...s.to
                    };
                    s.ground = deck[1];
                    phase(s, 'back');
                    break;
                }
                const spot = crowd ? dropSpot(crowd, s) : null;
                if (!spot || !p) {
                    if (p && t) {
                        p.visible = true;
                        t.beamed.delete(p);
                        t.fling(p, 0, 0, 0, {
                            dizzy: 2
                        });
                    }
                    s.person = null;
                    phase(s, 'done');
                    break;
                }
                const { y: hy } = hoverAt(t, st.shape, spot.x, spot.z);
                s.lane = freeLane(st, s);
                s.wait = 0;
                s.from = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'back');
                s.x = s.from.x;
                s.y = s.from.y;
                s.z = s.from.z;
                s.to = {
                    x: spot.x,
                    y: stacked(st, spot.x, spot.z, hy),
                    z: spot.z
                };
                s.hover = {
                    ...s.to
                };
                s.ground = spot.y;
                s.toShip = false;
                phase(s, 'back');
                break;
            }
        case 'back':
            {
                if (s.toShip) followDeck(st, s, t, crowd);
                holdOver(st, s, dt);
                const u = fly(s, UFO.arrive, true);
                if (p && t) t.carry(p, s.x, s.y + 0.1, s.z);
                if (u < 1) break;
                phase(s, 'drop');
                break;
            }
        case 'drop':
            {
                s.beam = Math.min(1, s.t / UFO.beamOn);
                if (!p || !t || !t.thrown.has(p)) {
                    s.person = null;
                    phase(s, 'leave');
                    break;
                }
                const b = t.thrown.get(p).body;
                if (s.toShip) {
                    followDeck(st, s, t, crowd);
                    if (s.toShip) {
                        s.x = s.to.x;
                        s.z = s.to.z;
                    }
                }
                if (s.t < UFO.beamOn) {
                    t.carry(p, s.x, s.y + 0.1, s.z);
                    break;
                }
                if (s.aboard) {
                    s.aboard = false;
                    p.visible = true;
                }
                s.lean = 0;
                const u = Math.min(1, (s.t - UFO.beamOn) / UFO.lower);
                b.heading += dt * 1.2;
                const floor = s.toShip ? s.ground + 0.3 : s.ground + 0.75;
                t.carry(p, s.x, s.y - 0.02 + (floor - s.y) * easeInOut(u), s.z);
                if (u < 1) break;
                if (s.toShip) {
                    giveBack(s, t);
                    s.from = {
                        x: s.x,
                        y: s.y,
                        z: s.z
                    };
                    s.to = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'gone');
                    phase(s, 'leave');
                    break;
                }
                t.fling(p, 0, -0.4, 0, {
                    dizzy: 3.5,
                    spin: 1.5
                });
                t.beamed.delete(p);
                s.person = null;
                s.from = {
                    x: s.x,
                    y: s.y,
                    z: s.z
                };
                s.to = edgePoint(cruiseOf(st, t) + s.lane * UFO.stack, s.n, 'gone');
                phase(s, 'leave');
                break;
            }
        case 'done':
            break;
    }
    if ((s.phase === 'in' || s.phase === 'glide' || s.phase === 'back' || s.phase === 'away' || s.phase === 'leave') && s.yielded < 90) {
        const moved = s.x !== x0 || s.y !== y0 || s.z !== z0;
        const clash = moved && st.list.some((o)=>o !== s && o.phase !== 'gone' && o.phase !== 'done' && Math.hypot(o.x - s.x, o.z - s.z) < SAUCER.r * 2 + 0.25 && Math.abs(o.y - s.y) < SAUCER.under + SAUCER.over + 0.15);
        if (clash) {
            s.x = x0;
            s.y = y0;
            s.z = z0;
            s.t = Math.max(0, s.t - dt);
            s.yielded += dt;
        }
    }
    if (dt > 0) {
        s.vx = (s.x - x0) / dt;
        s.vz = (s.z - z0) / dt;
        if (s.phase === 'in' || s.phase === 'back') {
            const l = Math.hypot(s.vx, s.vz);
            if (l > 0.5) {
                s.ax = s.vx / l;
                s.az = s.vz / l;
            }
        }
    }
}
function deckOf(c) {
    const ship = c.ship;
    if (ship.crew !== c.hand.crew || ship.phase === 'sinking' || ship.phase === 'idle') return null;
    const at = c.hand.crew.placeOf(c.hand.i);
    if (!at || mapEdge(at[0], at[2]) > -2) return null;
    return [
        at[0],
        at[1],
        at[2]
    ];
}
function followDeck(st, s, t, crowd) {
    const deck = s.sailor ? deckOf(s.sailor) : null;
    if (deck) {
        const dx = deck[0] - s.to.x, dz = deck[2] - s.to.z;
        s.to.x = deck[0];
        s.to.z = deck[2];
        s.hover.x = deck[0];
        s.hover.z = deck[2];
        s.ground = deck[1];
        if (s.phase === 'back' && s.t / UFO.arrive > 0.7) {
            s.from.x += dx;
            s.from.z += dz;
        }
        return;
    }
    s.toShip = false;
    const spot = crowd ? dropSpot(crowd, s) : null;
    if (!spot) return;
    s.from = {
        x: s.x,
        y: Math.max(s.y, cruiseOf(st, t) + s.lane * UFO.stack),
        z: s.z
    };
    s.to = {
        x: spot.x,
        y: stacked(st, spot.x, spot.z, hoverAt(t, st.shape, spot.x, spot.z).y, s),
        z: spot.z
    };
    s.hover = {
        ...s.to
    };
    s.ground = spot.y;
    s.t = 0;
    phase(s, 'back');
}
function giveBack(s, t) {
    const p = s.person, c = s.sailor;
    if (p && t) t.letGo(p);
    else if (p) {
        p.mode = 'gone';
        p.visible = false;
    }
    if (c) c.hand.crew.giveBack(c.hand.i);
    s.person = null;
    s.sailor = null;
    s.toShip = false;
}
function dropSpot(crowd, s) {
    const nav = crowd.nav;
    if (!nav || nav.nodes.length === 0) return null;
    const took = s.from;
    for(let k = 0; k < 40; k++){
        const i = Math.floor(rand(s.n, 'drop', k) * nav.nodes.length);
        const node = nav.nodes[i];
        if (node.rot !== undefined || node.passage !== undefined) continue;
        const c = nodeCentre(nav, i);
        if (k < 30 && Math.hypot(c.x - took.x, c.z - took.z) < UFO.elsewhere) continue;
        return {
            x: c.x,
            y: nodeHeight(nav, i),
            z: c.z
        };
    }
    return null;
}
const tilted = new Array(16).fill(0);
const sub = new Array(16).fill(0);
function mul(a, b, out) {
    for(let c = 0; c < 4; c++){
        for(let r = 0; r < 4; r++){
            let v = 0;
            for(let k = 0; k < 4; k++)v += a[k * 4 + r] * b[c * 4 + k];
            out[c * 4 + r] = v;
        }
    }
    return out;
}
function placeTilted(m, x, y, z, ax, az, ang, yaw) {
    const c = Math.cos(ang), sn = Math.sin(ang), cs = Math.cos(yaw), ss = Math.sin(yaw);
    const r00 = c + ax * ax * (1 - c), r01 = az * sn, r02 = ax * az * (1 - c);
    const r10 = -az * sn, r11 = c, r12 = ax * sn;
    const r20 = ax * az * (1 - c), r21 = -ax * sn, r22 = c + az * az * (1 - c);
    m[0] = r00 * cs - r20 * ss;
    m[1] = r01 * cs - r21 * ss;
    m[2] = r02 * cs - r22 * ss;
    m[3] = 0;
    m[4] = r10;
    m[5] = r11;
    m[6] = r12;
    m[7] = 0;
    m[8] = r00 * ss + r20 * cs;
    m[9] = r01 * ss + r21 * cs;
    m[10] = r02 * ss + r22 * cs;
    m[11] = 0;
    m[12] = x;
    m[13] = y;
    m[14] = z;
    m[15] = 1;
}
function draw(st, s) {
    const [hull, dome, alien, la, lb, cone, pool, shadow, help] = s.h;
    const m = st.m;
    const shown = s.phase !== 'gone' && s.phase !== 'done';
    hull.setVisible(shown);
    dome.setVisible(shown);
    alien.setVisible(shown);
    const sp = Math.hypot(s.vx, s.vz);
    let ax = 1, az = 0, ang = 0;
    if (sp > 0.3) {
        ax = s.vz / sp;
        az = -s.vx / sp;
        ang = Math.min(0.42, sp * 0.035);
    }
    if ((s.phase === 'beam' || s.phase === 'seek' || s.phase === 'drop') && s.t < 1.4) {
        ax = s.az;
        az = -s.ax;
        ang = 0.2 * Math.exp(-3 * s.t) * Math.sin(s.t * 13);
    }
    const going = s.phase === 'away' || s.phase === 'leave';
    if (going && s.t < UFO.prep) {
        const ox = s.to.x - s.from.x, oz = s.to.z - s.from.z, ol = Math.hypot(ox, oz) || 1;
        ax = oz / ol;
        az = -ox / ol;
        ang = -0.3 * (s.t / UFO.prep);
    }
    const bob = sp < 0.3 ? Math.sin(st.time * 2.4 + s.n) * 0.05 : 0;
    const y = s.y + bob;
    placeTilted(m, s.x, y, s.z, ax, az, ang, s.spin);
    if (shown) {
        hull.setMatrix(m);
        dome.setMatrix(m);
        dome.setParams(0.3);
        const peer = s.phase === 'seek' ? Math.min(1, s.t / 0.6) * (s.t > UFO.seek - 0.5 ? Math.max(0, (UFO.seek - s.t) / 0.5) : 1) : 0;
        const look = s.phase === 'seek' ? s.leanYaw - s.spin : Math.sin(st.time * 0.9 + s.n) * 0.9;
        const cl = Math.cos(look), sl = Math.sin(look), lean = 0.55 * peer, cle = Math.cos(lean), sle = Math.sin(lean);
        const out = 0.12 * peer, h0 = SAUCER.under + SAUCER.over + 0.01;
        sub[0] = cl;
        sub[1] = 0;
        sub[2] = -sl;
        sub[3] = 0;
        sub[4] = sl * sle;
        sub[5] = cle;
        sub[6] = cl * sle;
        sub[7] = 0;
        sub[8] = sl * cle;
        sub[9] = -sle;
        sub[10] = cl * cle;
        sub[11] = 0;
        sub[12] = sl * out;
        sub[13] = h0 + 0.02 * peer;
        sub[14] = cl * out;
        sub[15] = 1;
        alien.setMatrix(mul(m, sub, tilted));
    }
    const half = Math.floor(st.time * 8) % 2;
    la.setVisible(shown && half === 0);
    lb.setVisible(shown && half === 1);
    if (shown) (half === 0 ? la : lb).setMatrix(m);
    const on = shown && s.beam > 0.01;
    cone.setVisible(on);
    pool.setVisible(on);
    if (on) {
        const floor = s.lean > 0.001 ? s.foot : s.ground;
        const len = Math.max(0.2, y - floor);
        const lean = s.lean, ly = s.leanYaw;
        const ox = Math.sin(ly) * Math.tan(lean) * len, oz = Math.cos(ly) * Math.tan(lean) * len;
        const yaw = camera().yaw;
        const rx = Math.cos(yaw), rz = -Math.sin(yaw);
        cone.setMatrix([
            rx,
            0,
            rz,
            0,
            -ox,
            len,
            -oz,
            0,
            -rz,
            0,
            rx,
            0,
            s.x,
            y,
            s.z,
            1
        ]);
        const dir = s.phase === 'drop' ? -1 : 1;
        const phaseB = (st.time * 2 * dir % 1 + 1) % 1;
        cone.setParams(s.beam, phaseB, weakDevice() ? 0.25 : 0, -1);
        const r = BEAM_POOL;
        pool.setMatrix([
            r,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            r,
            0,
            s.x + ox,
            floor + 0.03,
            s.z + oz,
            1
        ]);
        pool.setParams(s.beam, 0, 1, -1);
    }
    shadow.setVisible(shown && !on);
    if (shown) {
        const above = Math.max(0.5, s.y - s.ground);
        const r = SAUCER.r * (0.45 + 0.5 * Math.min(1, 2.2 / above));
        shadow.setMatrix([
            r,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            r,
            0,
            s.x,
            s.ground + 0.012,
            s.z,
            1
        ]);
    }
    const p = s.person;
    const shouting = !!p && p.visible && (s.phase === 'lift' || s.phase === 'drop' && s.t > UFO.beamOn);
    help.setVisible(shouting);
    if (shouting) help.setMatrix(facing(p.x, p.y + 0.32, p.z, 1.5, Math.floor(st.time * 8) % 2 ? 0.012 : 0));
}
function weakDevice() {
    const view = globalThis.__lc?.view;
    const q = view?.quality?.();
    const l = q?.levels[q.level];
    if (l && (l.halfInk || l.rough === true)) return true;
    const g = globalThis;
    return typeof g.innerWidth === 'number' && typeof g.innerHeight === 'number' && Math.min(g.innerWidth, g.innerHeight) < 600;
}
function camera() {
    const view = globalThis.__lc?.view;
    const deg = Math.PI / 180;
    const e = view?.getEyeCamera?.();
    return e ? {
        yaw: e.yaw * deg,
        pitch: -e.pitch * deg
    } : view?.getCamera ? {
        yaw: view.getCamera().yaw * deg,
        pitch: view.getCamera().pitch * deg
    } : {
        yaw: 45 * deg,
        pitch: 35 * deg
    };
}
const card = new Array(16).fill(0);
function facing(x, y, z, sc, jig) {
    const cam = camera();
    const c = Math.cos(cam.yaw), sn = Math.sin(cam.yaw), ct = Math.cos(cam.pitch), st = Math.sin(cam.pitch);
    const v = [
        c * sc,
        0,
        -sn * sc,
        0,
        -sn * st * sc,
        ct * sc,
        -c * st * sc,
        0,
        sn * ct * sc,
        st * sc,
        c * ct * sc,
        0,
        x,
        y + jig,
        z,
        1
    ];
    for(let i = 0; i < 16; i++)card[i] = v[i];
    return card;
}
function clear(st, stage) {
    const t = throwerOf(stage);
    for (const s of st.list){
        for (const h of s.h)h.release();
        if (s.person && s.sailor && s.person.mode !== 'gone' && deckOf(s.sailor)) {
            giveBack(s, t);
        } else if (s.person) {
            s.person.visible = true;
            t?.beamed.delete(s.person);
        }
    }
    st.list = [];
    st.calls = [];
}
export default defineSystem({
    id: 'mischief.ufo',
    order: 16,
    create (ctx) {
        const st = {
            d: mischiefOf(ctx.stage),
            own: ownStage(ctx.stage),
            list: [],
            n: 0,
            time: 0,
            night: false,
            calls: [],
            off: ()=>{},
            ufos: null,
            m: new Array(16).fill(0),
            shape: null,
            cruise: 0,
            warm: 0
        };
        st.ufos = {
            get saucers () {
                return st.list;
            },
            get live () {
                return st.own.live;
            },
            call (x, y, z, inView) {
                const crowd = crowdOf(ctx.stage);
                const pool = (crowd?.people ?? []).filter((p)=>takeable(p, []) && (!inView || inView(p.x, p.y + 0.2, p.z)));
                for (const ship of harbourOf(ctx.stage)?.ships ?? []){
                    if (!ship.crew || ship.phase === 'sinking') continue;
                    for (const hand of ship.crew.deckHands())if (!inView || inView(hand.x, hand.y + 0.2, hand.z)) pool.push({
                        hand,
                        ship
                    });
                }
                st.calls.push({
                    x,
                    y,
                    z,
                    pool
                });
                return true;
            }
        };
        registry.set(ctx.stage, st.ufos);
        globalThis.__lcUfo = st.ufos;
        st.off = st.d.on((e)=>{
            if (e.type === 'reset' || e.type === 'undo') clear(st, ctx.stage);
            else if (e.type === 'blast' && e.nuke) {
                const [bx, , bz] = e.blast.point;
                for (const s of st.list){
                    if (Math.hypot(s.x - bx, s.z - bz) > 12 || s.phase !== 'beam' && s.phase !== 'lift' && s.phase !== 'seek' && s.phase !== 'drop') continue;
                    const p = s.person, t = throwerOf(ctx.stage);
                    if (p && t?.thrown.has(p)) {
                        p.visible = true;
                        t.beamed.delete(p);
                        const dx = p.x - bx, dz = p.z - bz, d = Math.hypot(dx, dz) || 1;
                        t.fling(p, dx / d * 3, 1.5, dz / d * 3);
                    }
                    s.person = null;
                    s.aboard = false;
                    s.beam = 0;
                    s.lean = 0;
                    s.from = {
                        x: s.x,
                        y: s.y,
                        z: s.z
                    };
                    s.to = edgePoint(cruiseOf(st, throwerOf(ctx.stage)) + s.lane * UFO.stack, s.n, 'blown');
                    phase(s, 'leave');
                }
            }
        });
        return st;
    },
    sync (st, next) {
        st.shape = next.shape;
        st.cruise = 0;
    },
    update (st, dt, signals, ctx) {
        st.time += dt;
        if (st.warm < MESHES.length && st.shape) MESHES[st.warm++]();
        st.night = !signals.time.isDay;
        for (const c of st.calls)create(st, ctx.stage, c.x, c.y, c.z, c.pool);
        st.calls = [];
        for(let i = st.list.length - 1; i >= 0; i--){
            const s = st.list[i];
            step(st, ctx.stage, s, dt);
            if (s.phase === 'done') {
                for (const h of s.h)h.release();
                st.list.splice(i, 1);
                continue;
            }
            draw(st, s);
        }
    },
    dispose (st, ctx) {
        st.off();
        clear(st, ctx.stage);
        registry.delete(ctx.stage);
        st.own.releaseAll();
    }
});
