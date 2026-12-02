import { columnIndex, DIR4, key, keyX, keyY, keyZ, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { KINDS } from '../../core/kinds.js';
import { rand } from '../../core/rand.js';
import { BOAT, LONGSHIP } from '../../parts/raid/longship.js';
import { chaikin, edgePoints, graphFrom, mapEdge, obstacleColumns, pathClear, pathOf, routeTo, seaField } from '../../rules/life/ship-routes.js';
export function longshipHull(size) {
    return {
        stern: LONGSHIP.stern * size,
        bow: LONGSHIP.bow * size,
        halfBeam: LONGSHIP.halfBeam * size
    };
}
export const BOAT_HULL = {
    stern: BOAT.stern,
    bow: BOAT.bow,
    halfBeam: BOAT.halfBeam
};
export function raidField(shape, extra = []) {
    const blocked = obstacleColumns(shape.terrain, shape.kinds);
    for (const c of extra)blocked[c] = 1;
    return seaField(blocked);
}
export function townHeart(shape) {
    const cells = [];
    for (const [c, k] of shape.kinds)if (KINDS[k]?.building && keyY(c) <= 3) cells.push([
        keyX(c) + 0.5,
        keyZ(c) + 0.5
    ]);
    if (cells.length === 0) return null;
    let mx = 0, mz = 0;
    for (const [x, z] of cells){
        mx += x;
        mz += z;
    }
    mx /= cells.length;
    mz /= cells.length;
    let best = cells[0], score = -1;
    for (const [x, z] of cells){
        let n = 0;
        for (const [x2, z2] of cells)if (Math.abs(x2 - x) + Math.abs(z2 - z) <= 6) n++;
        const s = n - Math.hypot(x - mx, z - mz) * 0.5;
        if (s > score) {
            score = s;
            best = [
                x,
                z
            ];
        }
    }
    return {
        x: best[0],
        z: best[1]
    };
}
export function mainPart(nav) {
    const count = new Map();
    for (const d of nav.doors)if (d.node >= 0) count.set(nav.part[d.node], (count.get(nav.part[d.node]) ?? 0) + 1);
    let best = -1, n = -1;
    for (const [p, c] of count)if (c > n || c === n && p < best) {
        best = p;
        n = c;
    }
    return best;
}
export function landingsOf(shape, nav, field) {
    const part = mainPart(nav);
    const blocked = obstacleColumns(shape.terrain, shape.kinds);
    const out = [];
    nav.nodes.forEach((node, n)=>{
        if (part >= 0 && nav.part[n] !== part) return;
        const c = node.cell;
        const x = keyX(c), y = keyY(c), z = keyZ(c);
        if (y > 1 || node.rot !== undefined || node.passage !== undefined || node.surface === 'roof' || node.surface === 'stairs') return;
        for (const [dx, dz] of DIR4){
            const nx = x + dx, nz = z + dz;
            if (nx < 1 || nz < 1 || nx >= SIZE_X - 1 || nz >= SIZE_Z - 1) continue;
            if (blocked[columnIndex(nx, nz)] === 1) continue;
            if (field.at(x + 0.5 + dx * 1.5, z + 0.5 + dz * 1.5) < 0.45 || field.at(x + 0.5 + dx * 2.5, z + 0.5 + dz * 2.5) < 0.6) continue;
            if (nav.nodeAt.has(key(nx, y, nz))) continue;
            out.push({
                cell: c,
                node: n,
                x: x + 0.5,
                y: y * 0.8,
                z: z + 0.5,
                ox: dx,
                oz: dz,
                sand: node.surface === 'sand',
                open: openAround(nav, x, y, z),
                near: []
            });
            break;
        }
    });
    for (const l of out)l.near = [
        l,
        ...out.filter((o)=>o !== l && Math.hypot(o.x - l.x, o.z - l.z) < 2.6 && Math.abs(o.y - l.y) < 0.5)
    ];
    return out;
}
function openAround(nav, x, y, z) {
    let n = 0;
    for(let dz = -2; dz <= 2; dz++)for(let dx = -2; dx <= 2; dx++)for (const dy of [
        0,
        1,
        -1
    ])if (y + dy >= 0 && nav.nodeAt.has(key(x + dx, y + dy, z + dz))) {
        n++;
        break;
    }
    return n;
}
function roomToTurn(field, x, z, reach) {
    return mapEdge(x, z) < -Math.min(reach, 3) - 0.5 && field.at(x, z) >= reach + 0.25;
}
function smooth(field, pts, r) {
    for (const rounds of [
        3,
        2,
        1
    ]){
        const c = chaikin(pts, rounds);
        let ok = true;
        for(let i = 0; i + 1 < c.length && ok; i++){
            const a = c[i], b = c[i + 1];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            for(let t = 0; t <= len && ok; t += 0.2){
                const u = len > 0 ? t / len : 0;
                if (field.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u) < r * 0.9) ok = false;
            }
        }
        if (ok) return c;
    }
    return pts;
}
export function voyageTo(field, h, turn, pick, from) {
    const r = h.halfBeam + 0.22;
    const g = graphFrom(field, [
        turn.x,
        turn.z
    ], r);
    const ends = edgePoints(field, 1.5, r).filter((e)=>g.cost[columnIndex(Math.floor(e.x), Math.floor(e.z))] < Infinity);
    if (ends.length === 0) return null;
    ends.sort((a, b)=>g.cost[columnIndex(Math.floor(a.x), Math.floor(a.z))] - g.cost[columnIndex(Math.floor(b.x), Math.floor(b.z))] || a.side - b.side || a.x + a.z - b.x - b.z);
    const len = h.bow - h.stern;
    const out = len + 2.5;
    const way = (i, inbound)=>{
        const e = ends[i];
        const ahead = [
            e.x + Math.sin(e.yaw) * 2.5,
            e.z + Math.cos(e.yaw) * 2.5
        ];
        const route = routeTo(g, [
            turn.x,
            turn.z
        ], ahead);
        if (!route) return null;
        const outside = [
            e.x - Math.sin(e.yaw) * out,
            e.z - Math.cos(e.yaw) * out
        ];
        const pts = [
            ...route.slice(0, -1),
            [
                e.x,
                e.z
            ],
            outside
        ];
        const p = pathOf(smooth(field, pts, r));
        const rev = pathOf([
            ...p.points
        ].reverse());
        const path = inbound ? rev : p;
        if (!pathClear(field, h, path, 0.12, inbound ? out : 0, inbound ? path.length : Math.max(0, path.length - out))) {
            const raw = pathOf(inbound ? [
                ...pts
            ].reverse() : pts);
            return pathClear(field, h, raw, 0.06, inbound ? out : 0, inbound ? raw.length : Math.max(0, raw.length - out)) ? raw : null;
        }
        return path;
    };
    if (from) ends.sort((a, b)=>Math.hypot(a.x - from[0], a.z - from[1]) - Math.hypot(b.x - from[0], b.z - from[1]));
    const few = Math.min(ends.length, 4);
    const first = from ? 0 : Math.min(few - 1, Math.floor(pick * few));
    let arrive = null, leave = null;
    let inSide = -1;
    for(let k = 0; k < Math.min(ends.length, 6) && !arrive; k++){
        const i = (first + k) % Math.min(ends.length, 6);
        arrive = way(i, true);
        if (arrive) inSide = ends[i].side;
    }
    if (!arrive) return null;
    const order = ends.map((e, i)=>i).sort((a, b)=>(ends[a].side === inSide ? 1 : 0) - (ends[b].side === inSide ? 1 : 0) || a - b);
    for (const i of order.slice(0, 6)){
        leave = way(i, false);
        if (leave) break;
    }
    if (!leave) return null;
    return {
        arrive,
        turn,
        leave
    };
}
export function planRaid(shape, nav, seed, opts = {}) {
    const heart = townHeart(shape);
    if (!heart) return null;
    const field = raidField(shape, opts.extra ?? []);
    const avoid = opts.avoid ?? [];
    const all = landingsOf(shape, nav, field);
    const clear = (gap)=>all.filter((l)=>!avoid.some((a)=>Math.hypot(a.x - l.x, a.z - l.z) < gap));
    const shore = clear(2.6);
    if (opts.near) {
        const site = planAt(field, shore, opts.near, opts.kind, seed) ?? (avoid.length ? planAt(field, clear(1.2), opts.near, opts.kind, seed) : null);
        return site ? {
            ...site,
            heart
        } : null;
    }
    if (shore.length === 0) return null;
    const focus = heart;
    const towns = (l)=>Math.hypot(l.x - heart.x, l.z - heart.z);
    const near = (l)=>Math.hypot(l.x - focus.x, l.z - focus.z);
    const landing = opts.kind !== 'boats' ? planLanding(field, shore, towns, near, seed) : null;
    const boats = opts.kind !== 'landing' ? planBoats(field, shore, towns, near, heart, seed) : null;
    const beach = landing && towns(landing.landings[0]) < 12 ? 0.72 : 0.45;
    const kind = landing && boats ? rand(seed, 'raid-kind') < beach ? 'landing' : 'boats' : landing ? 'landing' : boats ? 'boats' : null;
    if (!kind) return null;
    const site = kind === 'landing' ? landing : boats;
    return {
        ...site,
        heart
    };
}
function planLanding(field, shore, towns, near, seed) {
    const ranked = shore.filter((l)=>towns(l) < 18).map((l)=>({
            l,
            score: near(l) + towns(l) * 0.5 + (l.sand ? 0 : 6) + Math.max(0, 16 - l.open) * 0.8 + (l.near.length < 2 ? 3 : 0) + rand(seed, 'landing', l.cell) * 2
        })).sort((a, b)=>a.score - b.score || a.l.cell - b.l.cell);
    for (const { l } of ranked.slice(0, 40)){
        const site = landingAt(field, l, rand(seed, 'voyage'));
        if (site) return site;
    }
    return null;
}
function landingAt(field, l, pick) {
    const size = 1;
    const h = longshipHull(size);
    const reach = Math.max(-h.stern, h.bow) + h.halfBeam * 0.5;
    {
        const ex = l.x + l.ox * 0.5, ez = l.z + l.oz * 0.5;
        const yaw = Math.atan2(-l.ox, -l.oz);
        const bx = ex - Math.sin(yaw) * (h.bow - 0.45), bz = ez - Math.cos(yaw) * (h.bow - 0.45);
        let ok = true;
        for(let a = h.stern; a <= h.bow - 1.3 && ok; a += 0.3){
            if (field.at(bx + Math.sin(yaw) * a, bz + Math.cos(yaw) * a) < h.halfBeam * 0.75) ok = false;
        }
        if (!ok) return null;
        let turn = null;
        for (const d of [
            2.5,
            3.5,
            4.5,
            6,
            7.5,
            9
        ]){
            const tx = bx + l.ox * d, tz = bz + l.oz * d;
            if (!roomToTurn(field, tx, tz, reach)) continue;
            let run = true;
            for(let s = 0; s <= d && run; s += 0.3)if (!hullClearish(field, h, bx + l.ox * s, bz + l.oz * s, yaw, s < 1.2)) run = false;
            if (run) {
                turn = {
                    x: tx,
                    z: tz,
                    yaw
                };
                break;
            }
        }
        if (!turn) return null;
        const voyage = voyageTo(field, h, turn, pick);
        if (!voyage) return null;
        return {
            kind: 'landing',
            size,
            hull: h,
            voyage,
            beached: {
                x: bx,
                z: bz,
                yaw
            },
            landings: [
                l
            ],
            boatPaths: [],
            boatWays: []
        };
    }
}
function planAt(field, shore, at, kind, seed) {
    const d = (l)=>Math.hypot(l.x - at.x, l.z - at.z);
    const ranked = [
        ...shore
    ].sort((a, b)=>d(a) - d(b) || a.cell - b.cell);
    for (const l of ranked.slice(0, 160)){
        const beach = l.sand || l.near.some((n)=>n.sand);
        if (kind !== 'boats' && (kind === 'landing' || beach)) {
            const site = landingAt(field, l, 0);
            if (site) return site;
            if (kind === 'landing') continue;
        }
        const pool = [
            l,
            ...ranked.filter((o)=>o !== l && Math.hypot(o.x - l.x, o.z - l.z) < 7 && o.open >= 6).sort((a, b)=>Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))
        ];
        const site = boatsTo(field, pool, Math.min(3, Math.max(2, Math.round(2 + rand(seed, 'boats') * 1.2))), 2.5, 0, true);
        if (site) return site;
    }
    return null;
}
function hullClearish(field, h, x, z, yaw, beaching) {
    const sx = Math.sin(yaw), cz = Math.cos(yaw);
    for(let a = h.stern; a <= h.bow - (beaching ? 1.3 : 0.4); a += 0.3)if (field.at(x + sx * a, z + cz * a) < h.halfBeam * 0.75) return false;
    return true;
}
function planBoats(field, shore, towns, near, _heart, seed) {
    const pool = shore.filter((l)=>towns(l) < 14 && l.open >= 9).sort((a, b)=>near(a) + Math.max(0, 16 - a.open) * 0.5 - near(b) - Math.max(0, 16 - b.open) * 0.5 || a.cell - b.cell);
    if (pool.length === 0) return null;
    const want = Math.min(4, Math.max(2, Math.round(2 + rand(seed, 'boats') * 2.2)));
    return boatsTo(field, pool, want, 4, rand(seed, 'voyage'), false);
}
function boatsTo(field, pool, want, apart, pick, first) {
    const kept = [];
    const ways = [];
    const tryOne = (l)=>{
        const lead = [
            l.x + l.ox * 2.2,
            l.z + l.oz * 2.2
        ];
        const shallows = [
            l.x + l.ox * 1.05,
            l.z + l.oz * 1.05
        ];
        if (field.at(lead[0], lead[1]) < BOAT_HULL.halfBeam + 0.25) return false;
        const first = ways[0]?.arrive.points[0];
        const v = voyageTo(field, BOAT_HULL, {
            x: lead[0],
            z: lead[1],
            yaw: Math.atan2(-l.ox, -l.oz)
        }, pick, first ? [
            first[0],
            first[1]
        ] : undefined);
        if (!v) return false;
        ways.push({
            arrive: pathOf([
                ...v.arrive.points,
                shallows
            ]),
            leave: pathOf([
                shallows,
                ...v.leave.points
            ])
        });
        kept.push(l);
        return true;
    };
    for (const l of pool){
        if (kept.length >= want) break;
        if (kept.some((c)=>Math.hypot(c.x - l.x, c.z - l.z) < apart)) continue;
        if (!tryOne(l) && first && kept.length === 0) return null;
    }
    if (kept.length === 0) return null;
    return {
        kind: 'boats',
        size: 1,
        hull: BOAT_HULL,
        voyage: {
            arrive: ways[0].arrive,
            turn: {
                x: kept[0].x,
                z: kept[0].z,
                yaw: 0
            },
            leave: ways[0].leave
        },
        beached: null,
        landings: kept,
        boatPaths: ways.map((w)=>w.arrive),
        boatWays: ways
    };
}
