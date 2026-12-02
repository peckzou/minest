import { CELL_H, columnIndex, DIR4, inColumnBounds, key, keyX, keyY, keyZ } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { ruinMending } from '../../world/damage.js';
import { canWork, reaches } from '../town/hands.js';
import { mischiefOf } from './director.js';
export const RESPONSE = {
    waterReach: 14,
    near: 1.9,
    far: 3.4,
    hose: 0.32,
    bucket: 0.22,
    suction: 6,
    brigades: 2,
    chain: 6,
    onlookers: 8,
    clear: 2.4,
    nukeClear: 12,
    watch: 4.5,
    sites: 4,
    crew: 2
};
const directorOf = (given)=>(board)=>given ?? (board.stage ? mischiefOf(board.stage) : null);
function middle(board, cell) {
    return board.centre(cell);
}
function standable(board) {
    const nav = board.nav;
    if (!nav) return [];
    return nav.nodes.map((n)=>n.cell);
}
function waterCells(board) {
    const out = [];
    for (const post of [
        ...board.posts('water'),
        ...board.posts('activity').filter((p)=>p.role === 'fetch-water')
    ])out.push(post.cell);
    const shape = board.shape;
    if (!shape) return out;
    for (const c of standable(board)){
        const x = keyX(c), z = keyZ(c);
        for (const [dx, dz] of DIR4){
            const nx = x + dx, nz = z + dz;
            if (!inColumnBounds(nx, nz)) continue;
            if (shape.terrain.height[columnIndex(nx, nz)] === 0 && !shape.kinds.has(key(nx, 0, nz))) {
                out.push(c);
                break;
            }
        }
    }
    return [
        ...new Set(out)
    ].sort((a, b)=>a - b);
}
function nearestTo(cell, blocks) {
    let best = Infinity, block = blocks[0];
    const x = keyX(cell) + 0.5, z = keyZ(cell) + 0.5;
    for (const b of blocks){
        const d = Math.hypot(keyX(b) + 0.5 - x, keyZ(b) + 0.5 - z) + Math.abs(keyY(b) - keyY(cell)) * 0.3;
        if (d < best) {
            best = d;
            block = b;
        }
    }
    return {
        d: best,
        block
    };
}
export const tagOf = (p)=>p.goal?.errand?.tag ?? '';
const facing = (from, to)=>Math.atan2(to.x - from.x, to.z - from.z);
export function fireChain(given) {
    const dir = directorOf(given);
    const incidents = new Map();
    const brigades = new Map();
    let water = [];
    let since = 0;
    let off = null;
    let offOn = null;
    const bombs = new Map();
    const engaged = (p)=>{
        for (const i of incidents.values())if (i.people.has(p)) return true;
        for (const b of bombs.values())if (b.people.includes(p)) return true;
        return false;
    };
    const burningCells = (d)=>{
        const by = new Map();
        for (const b of d.engine.burning()){
            if (b.structure === undefined) continue;
            let l = by.get(b.structure);
            if (!l) by.set(b.structure, l = []);
            l.push(b.cell);
        }
        return by;
    };
    const tooHot = (cell, hot)=>nearestTo(cell, hot).d < 1.45;
    const ringAround = (board, hot, near, far)=>{
        const out = [];
        for (const c of standable(board)){
            const { d } = nearestTo(c, hot);
            if (d >= near && d <= far && !tooHot(c, hot)) out.push({
                c,
                d
            });
        }
        return out.sort((a, b)=>a.d - b.d || a.c - b.c).map((o)=>o.c);
    };
    const plan = (board, steps, fail)=>({
            chain,
            at: 0,
            steps,
            ...fail ? {
                fail
            } : {}
        });
    const sendHome = (board, p)=>{
        const home = board.homeStep(p, {
            tag: 'mischief:home'
        });
        if (home) board.assign(p, plan(board, [
            home
        ]));
        else board.drop(p);
    };
    const hands = (board, near, n, avoid)=>{
        const out = [];
        for (const p of board.crowd.people){
            if (!canWork(p) || p.scuffle || engaged(p) || avoid(p) || !p.visible && p.mode !== 'home') continue;
            if (!reaches(board, p, near)) continue;
            const d = board.dist(p.cell, near);
            if (d > RESPONSE.waterReach * 2) continue;
            out.push({
                p,
                d
            });
        }
        return out.sort((a, b)=>a.d - b.d || (a.p.seed >>> 0) - (b.p.seed >>> 0)).slice(0, n).map((o)=>o.p);
    };
    const formBrigade = (board, inc)=>{
        const sid = inc.structure;
        if (pump && (pump.state === 'home' || pump.structure === sid)) return;
        const hot = inc.cells;
        const fire = hot[0];
        const fireAt = middle(board, fire);
        const src = water.filter((w)=>!tooHot(w, hot)).map((w)=>({
                w,
                d: board.dist(w, fire)
            })).filter((o)=>o.d <= RESPONSE.waterReach).sort((a, b)=>a.d - b.d || a.w - b.w)[0];
        if (src) {
            const ring = ringAround(board, hot, RESPONSE.near, RESPONSE.far).filter((c)=>!tooHot(c, hot));
            const w = middle(board, src.w);
            const byWater = [
                ...ring
            ].sort((a, b)=>board.dist(a, src.w) - board.dist(b, src.w) || a - b);
            const end = byWater[0];
            if (end === undefined) return;
            const brigade = {
                structure: sid,
                water: w,
                buckets: [],
                aim: new Map()
            };
            const e = middle(board, end);
            const len = Math.hypot(e.x - w.x, e.z - w.z);
            const n = Math.min(RESPONSE.chain, Math.max(2, Math.round(len / 0.75)));
            const line = hands(board, src.w, n, (p)=>p.home === sid);
            line.forEach((p, i)=>{
                const t = n === 1 ? 1 : i / (n - 1);
                const x = w.x + (e.x - w.x) * (0.12 + 0.82 * t) + (i % 2 ? 0.15 : -0.15) * ((e.z - w.z) / (len || 1));
                const z = w.z + (e.z - w.z) * (0.12 + 0.82 * t) - (i % 2 ? 0.15 : -0.15) * ((e.x - w.x) / (len || 1));
                const cell = key(Math.floor(x), keyY(end), Math.floor(z));
                const nav = board.nav;
                const stand = nav?.nodeAt.has(cell) && !tooHot(cell, hot) ? cell : i < n / 2 ? src.w : end;
                if (!reaches(board, p, stand)) return;
                const next = i + 1 < n ? {
                    x: w.x + (e.x - w.x) * (0.12 + 0.82 * ((i + 1) / (n - 1))),
                    z: w.z + (e.z - w.z) * (0.12 + 0.82 * ((i + 1) / (n - 1)))
                } : fireAt;
                board.assign(p, plan(board, [
                    board.stepAt(stand, {
                        spot: {
                            x,
                            z
                        },
                        face: facing({
                            x,
                            z
                        }, next),
                        pose: 'carry',
                        linger: 1e6,
                        brisk: true,
                        load: i === 0 ? 'bucket' : null,
                        tag: 'fire:bucket'
                    })
                ]));
                brigade.buckets.push(p);
                inc.people.set(p, 'bucket');
            });
            if (brigade.buckets.length > 0) {
                inc.brigade = brigade;
                brigades.set(sid, brigade);
            }
        }
    };
    let pump = null;
    const cartHome = (board)=>{
        const shape = board.shape;
        if (!shape || !board.nav) return null;
        const posts = [
            ...board.posts('water'),
            ...board.posts('activity').filter((p)=>p.role === 'fetch-water')
        ].filter((p)=>board.nav.nodeAt.has(p.cell));
        if (posts.length === 0) return null;
        const houses = [];
        for (const [cell, k] of shape.kinds)if (k === 'house' && keyY(cell) <= 3) houses.push(cell);
        const score = (c)=>houses.filter((h)=>Math.abs(keyX(h) - keyX(c)) + Math.abs(keyZ(h) - keyZ(c)) <= 8).length;
        const best = [
            ...posts
        ].sort((a, b)=>score(b.cell) - score(a.cell) || a.cell - b.cell)[0];
        const c = middle(board, best.cell);
        const [dx, dz] = best.dir !== undefined ? DIR4[best.dir] : [
            0,
            1
        ];
        const x = c.x - dz * 0.32 - dx * 0.12, z = c.z + dx * 0.32 - dz * 0.12;
        return {
            x,
            y: c.y,
            z,
            face: Math.atan2(-dx, -dz),
            cell: best.cell
        };
    };
    const cartHands = (board, near)=>hands(board, near, 2, ()=>false);
    const toCart = (board, p, cart, tag, side = 0, linger = 1e6)=>{
        const cell = key(Math.floor(cart.at.x), keyY(cart.home.cell), Math.floor(cart.at.z));
        const at = board.nav?.nodeAt.has(cell) ? cell : cart.dest ?? cart.home.cell;
        const f = cart.at.face;
        const spot = side === 0 ? {
            x: cart.at.x - Math.sin(f) * 0.32,
            z: cart.at.z - Math.cos(f) * 0.32
        } : {
            x: cart.at.x + Math.cos(f) * 0.3,
            z: cart.at.z - Math.sin(f) * 0.3
        };
        board.assign(p, plan(board, [
            board.stepAt(at, {
                spot,
                face: f,
                pose: 'tend',
                linger,
                brisk: true,
                tag
            })
        ]));
    };
    const lingering = (p, tag)=>!!p && p.mode === 'linger' && tagOf(p) === tag;
    const lost = (board, p)=>!p || p.mode === 'gone' || !board.plans.has(p) && !tagOf(p).startsWith('fire:');
    const stepPump = (board, d, dt)=>{
        const cart = pump;
        if (!cart) return;
        const burning = (sid)=>sid === null ? [] : incidents.get(sid)?.cells ?? [];
        const follow = (p)=>{
            cart.at = {
                x: p.x + Math.sin(p.heading) * 0.34,
                y: p.y,
                z: p.z + Math.cos(p.heading) * 0.34,
                face: p.heading + Math.PI
            };
        };
        switch(cart.state){
            case 'home':
                {
                    const inc = [
                        ...incidents.values()
                    ].sort((a, b)=>a.started - b.started || a.structure - b.structure)[0];
                    if (!inc) return;
                    const crew = cartHands(board, cart.home.cell);
                    if (crew.length < 2) return;
                    cart.structure = inc.structure;
                    cart.pumper = crew[0];
                    cart.nozzle = crew[1];
                    toCart(board, cart.pumper, cart, 'fire:muster', 0);
                    toCart(board, cart.nozzle, cart, 'fire:muster', 1);
                    cart.state = 'muster';
                    return;
                }
            case 'muster':
                {
                    const hot = burning(cart.structure);
                    if (hot.length === 0 || lost(board, cart.pumper) || lost(board, cart.nozzle)) return backHome(board);
                    if (!lingering(cart.pumper, 'fire:muster') || !lingering(cart.nozzle, 'fire:muster')) return;
                    const src = water.filter((w)=>!tooHot(w, hot)).sort((a, b)=>board.dist(a, hot[0]) - board.dist(b, hot[0]) || a - b)[0];
                    const ring = ringAround(board, hot, RESPONSE.near + 0.6, RESPONSE.far + 1).filter((c)=>reaches(board, cart.pumper, c));
                    const dest = src === undefined ? undefined : [
                        ...ring
                    ].filter((c)=>board.dist(c, src) <= RESPONSE.suction).sort((a, b)=>nearestTo(a, hot).d - nearestTo(b, hot).d || board.dist(a, src) - board.dist(b, src) || a - b)[0];
                    if (dest === undefined || src === undefined) return backHome(board);
                    cart.dest = dest;
                    cart.water = middle(board, src);
                    const at = middle(board, dest);
                    const fireAt = middle(board, hot[0]);
                    board.assign(cart.pumper, plan(board, [
                        board.stepAt(dest, {
                            spot: {
                                x: at.x,
                                z: at.z
                            },
                            face: facing(at, fireAt),
                            pose: 'shake',
                            linger: 1e6,
                            tag: 'fire:pump'
                        })
                    ]));
                    board.assign(cart.nozzle, plan(board, [
                        board.stepAt(dest, {
                            spot: {
                                x: at.x + 0.25,
                                z: at.z - 0.2
                            },
                            face: facing(at, fireAt),
                            pose: 'stand',
                            linger: 1e6,
                            tag: 'fire:beside'
                        })
                    ]));
                    cart.state = 'wheel';
                    return;
                }
            case 'wheel':
                {
                    if (lost(board, cart.pumper)) return backHome(board);
                    follow(cart.pumper);
                    if (!lingering(cart.pumper, 'fire:pump')) return;
                    cart.hose = [
                        {
                            x: cart.at.x,
                            y: cart.at.y + 0.02,
                            z: cart.at.z
                        }
                    ];
                    const hot = burning(cart.structure);
                    if (hot.length === 0 || lost(board, cart.nozzle)) return reel(board);
                    const ring = ringAround(board, hot, RESPONSE.near, RESPONSE.far).filter((c)=>c !== cart.dest && reaches(board, cart.nozzle, c));
                    const to = [
                        ...ring
                    ].filter((c)=>board.dist(c, cart.dest) >= 2).sort((a, b)=>nearestTo(a, hot).d - nearestTo(b, hot).d || board.dist(a, cart.dest) - board.dist(b, cart.dest) || a - b)[0] ?? ring[0];
                    if (to === undefined) return reel(board);
                    const at = middle(board, to);
                    const fireAt = middle(board, hot[0]);
                    const c = middle(board, cart.dest);
                    board.assign(cart.nozzle, plan(board, [
                        board.stepAt(cart.dest, {
                            spot: {
                                x: cart.at.x + Math.cos(cart.at.face) * 0.28,
                                z: cart.at.z - Math.sin(cart.at.face) * 0.28
                            },
                            face: facing(c, fireAt),
                            pose: 'tend',
                            linger: 0.7,
                            brisk: true,
                            tag: 'fire:take-hose'
                        }),
                        board.stepAt(to, {
                            spot: {
                                x: at.x,
                                z: at.z
                            },
                            face: facing(at, fireAt),
                            pose: 'fish',
                            linger: 1e6,
                            tag: 'fire:hose'
                        })
                    ]));
                    cart.state = 'lay';
                    return;
                }
            case 'lay':
            case 'work':
                {
                    cart.suction = Math.min(1, cart.suction + dt / 1.5);
                    const n = cart.nozzle;
                    if (lost(board, n) || lost(board, cart.pumper)) return reel(board);
                    const last = cart.hose[cart.hose.length - 1];
                    if (tagOf(n) === 'fire:hose' && Math.hypot(n.x - last.x, n.z - last.z) > 0.18) cart.hose.push({
                        x: n.x,
                        y: n.y + 0.02,
                        z: n.z
                    });
                    const hot = burning(cart.structure);
                    if (hot.length === 0) return reel(board);
                    if (cart.state === 'lay' && lingering(n, 'fire:hose')) cart.state = 'work';
                    cart.aim = nearestTo(n.cell, hot).block;
                    cart.flowing = cart.state === 'work' && cart.suction >= 1 && lingering(cart.pumper, 'fire:pump');
                    if (cart.flowing) d.engine.douse(cart.aim, RESPONSE.hose * 1.6 * dt);
                    return;
                }
            case 'reel':
                {
                    cart.flowing = false;
                    cart.aim = null;
                    const n = cart.nozzle;
                    if (n && !lost(board, n) && cart.hose.length > 1) {
                        while(cart.hose.length > 1){
                            const end = cart.hose[cart.hose.length - 1];
                            const before = cart.hose[cart.hose.length - 2];
                            if (Math.hypot(n.x - before.x, n.z - before.z) < Math.hypot(end.x - before.x, end.z - before.z) - 0.02 || Math.hypot(n.x - end.x, n.z - end.z) < 0.12) cart.hose.pop();
                            else break;
                        }
                    }
                    if (n && !lost(board, n) && !lingering(n, 'fire:reeled')) return;
                    cart.hose = [];
                    cart.suction = Math.max(0, cart.suction - dt / 1.5);
                    if (cart.suction > 0) return;
                    const p = lost(board, cart.pumper) ? cartHands(board, cart.dest ?? cart.home.cell)[0] : cart.pumper;
                    if (!p) return;
                    cart.pumper = p;
                    const h = cart.home;
                    if (tagOf(p) !== 'fire:park') {
                        const cell = key(Math.floor(cart.at.x), keyY(h.cell), Math.floor(cart.at.z));
                        const pick = board.nav?.nodeAt.has(cell) ? cell : cart.dest ?? h.cell;
                        board.assign(p, plan(board, [
                            board.stepAt(pick, {
                                spot: {
                                    x: cart.at.x - Math.sin(cart.at.face) * 0.3,
                                    z: cart.at.z - Math.cos(cart.at.face) * 0.3
                                },
                                face: cart.at.face,
                                pose: 'tend',
                                linger: 0.5,
                                brisk: true,
                                tag: 'fire:take'
                            }),
                            board.stepAt(h.cell, {
                                spot: {
                                    x: h.x - Math.sin(h.face) * 0.34,
                                    z: h.z - Math.cos(h.face) * 0.34
                                },
                                face: h.face,
                                pose: 'tend',
                                linger: 1.2,
                                tag: 'fire:park'
                            })
                        ]));
                    }
                    if (n && !lost(board, n) && board.plans.get(n)?.chain === chain) sendHome(board, n);
                    cart.nozzle = null;
                    cart.state = 'return';
                    return;
                }
            case 'return':
                {
                    const p = cart.pumper;
                    if (!p || lost(board, p)) {
                        cart.pumper = null;
                        cart.state = 'reel';
                        return;
                    }
                    if (tagOf(p) === 'fire:park') {
                        if (p.mode === 'linger') {
                            cart.at = {
                                x: cart.home.x,
                                y: cart.home.y,
                                z: cart.home.z,
                                face: cart.home.face
                            };
                            sendHome(board, p);
                            cart.pumper = null;
                            cart.structure = null;
                            cart.dest = null;
                            cart.water = null;
                            cart.state = 'home';
                        } else follow(p);
                    }
                    return;
                }
        }
    };
    const reel = (board)=>{
        const cart = pump;
        cart.flowing = false;
        cart.state = 'reel';
        const n = cart.nozzle;
        if (n && !lost(board, n) && cart.dest !== null) {
            const c = middle(board, cart.dest);
            board.assign(n, plan(board, [
                board.stepAt(cart.dest, {
                    spot: {
                        x: c.x + 0.25,
                        z: c.z - 0.2
                    },
                    face: cart.at.face,
                    pose: 'tend',
                    linger: 1e6,
                    tag: 'fire:reeled'
                })
            ]));
        }
    };
    const backHome = (board)=>{
        const cart = pump;
        for (const p of [
            cart.pumper,
            cart.nozzle
        ])if (p && !lost(board, p)) sendHome(board, p);
        cart.pumper = cart.nozzle = null;
        cart.structure = null;
        if (Math.hypot(cart.at.x - cart.home.x, cart.at.z - cart.home.z) < 0.05) cart.state = 'home';
        else {
            cart.nozzle = null;
            cart.hose = [];
            cart.state = 'reel';
        }
    };
    const start = (board, d, sid, hot)=>{
        const inc = {
            structure: sid,
            cells: hot,
            started: board.now,
            brigade: null,
            people: new Map(),
            throwAt: 0,
            formedAt: -Infinity
        };
        const fire = hot[0];
        const fireAt = middle(board, fire);
        const safe = ringAround(board, hot, RESPONSE.watch - 1, RESPONSE.watch + 2);
        let k = 0;
        for (const p of board.crowd.people){
            if (p.mode === 'gone' || p.leaving) continue;
            const mine = p.home === sid;
            const inside = board.shape?.structureAt.get(p.cell) === sid || p.inside?.structure === sid;
            const near = Math.hypot(p.x - fireAt.x, p.z - fireAt.z) < RESPONSE.clear + 1;
            if (!mine && !inside && !near) continue;
            const to = safe[(k++ * 3 + (p.seed & 1023)) % Math.max(1, safe.length)];
            if (to === undefined) continue;
            const at = middle(board, to);
            const jitter = {
                x: at.x + (rand(p.seed, 'clear', sid) - 0.5) * 0.5,
                z: at.z + (rand(p.seed, 'clear-z', sid) - 0.5) * 0.5
            };
            board.assign(p, plan(board, [
                board.stepAt(to, {
                    spot: jitter,
                    face: facing(jitter, fireAt),
                    pose: mine ? 'tend' : 'look',
                    linger: 1e6,
                    brisk: true,
                    tag: mine ? 'fire:glum' : 'fire:clear'
                })
            ]));
            inc.people.set(p, mine ? 'glum' : 'clear');
        }
        const watchFrom = ringAround(board, hot, RESPONSE.watch, RESPONSE.watch + 2.5);
        const lookers = hands(board, fire, RESPONSE.onlookers, (p)=>Math.hypot(p.x - fireAt.x, p.z - fireAt.z) > 10).filter((p)=>!inc.people.has(p));
        lookers.forEach((p, i)=>{
            const to = watchFrom[(i * 5 + (p.seed & 1023)) % Math.max(1, watchFrom.length)];
            if (to === undefined || !reaches(board, p, to)) return;
            const at = middle(board, to);
            const spot = {
                x: at.x + (rand(p.seed, 'look', sid) - 0.5) * 0.5,
                z: at.z + (rand(p.seed, 'look-z', sid) - 0.5) * 0.5
            };
            board.assign(p, plan(board, [
                board.stepAt(to, {
                    spot,
                    face: facing(spot, fireAt),
                    pose: i % 3 === 0 ? 'wave' : 'look',
                    linger: 1e6,
                    tag: 'fire:watch'
                })
            ]));
            inc.people.set(p, 'watch');
        });
        void d;
        return inc;
    };
    const finish = (board, inc)=>{
        for (const [p] of inc.people)if (board.plans.get(p)?.chain === chain || tagOf(p).startsWith('fire:')) sendHome(board, p);
        brigades.delete(inc.structure);
        incidents.delete(inc.structure);
    };
    const atWork = (_board, p)=>p.mode === 'linger' && tagOf(p).startsWith('fire:') && tagOf(p) !== 'fire:fetch-pump';
    const onEvent = (board, e)=>{
        if (e.type === 'drop') {
            const [bx, , bz] = e.bomb.point;
            const cell = key(Math.floor(bx), Math.max(0, Math.floor(e.bomb.point[1] / CELL_H)), Math.floor(bz));
            const big = e.bomb.nuke === true;
            const safe = big ? ringAround(board, [
                cell
            ], RESPONSE.nukeClear + 1, RESPONSE.nukeClear + 5) : ringAround(board, [
                cell
            ], RESPONSE.watch, RESPONSE.watch + 2.5);
            const people = [];
            for (const p of board.crowd.people){
                if (p.mode === 'gone' || !p.visible || engaged(p)) continue;
                if (Math.hypot(p.x - bx, p.z - bz) > (big ? RESPONSE.nukeClear : RESPONSE.clear + 1.5)) continue;
                const to = safe[(people.length * 3 + (p.seed & 1023)) % Math.max(1, safe.length)];
                if (to === undefined || !reaches(board, p, to)) continue;
                const at = middle(board, to);
                board.assign(p, plan(board, [
                    board.stepAt(p.cell, {
                        spot: {
                            x: p.x,
                            z: p.z
                        },
                        face: facing(p, {
                            x: bx,
                            z: bz
                        }),
                        pose: 'cover',
                        linger: 0.25,
                        tag: 'bomb:duck'
                    }),
                    board.stepAt(to, {
                        spot: {
                            x: at.x,
                            z: at.z
                        },
                        face: facing(at, {
                            x: bx,
                            z: bz
                        }),
                        pose: 'cover',
                        linger: 1e6,
                        brisk: true,
                        tag: 'bomb:clear'
                    })
                ]));
                people.push(p);
            }
            bombs.set(e.bomb.id, {
                x: bx,
                z: bz,
                people,
                backAt: null,
                big
            });
        } else if (e.type === 'blast') {
            const b = bombs.get(e.bomb);
            if (b) b.backAt = board.now + 2.5;
        }
    };
    const chain = {
        id: 'mischief.fire',
        brigades,
        get pump () {
            return pump;
        },
        sync (board) {
            water = waterCells(board);
            const home = cartHome(board);
            if (!home) pump = null;
            else if (!pump) pump = {
                home,
                at: {
                    x: home.x,
                    y: home.y,
                    z: home.z,
                    face: home.face
                },
                state: 'home',
                structure: null,
                pumper: null,
                nozzle: null,
                dest: null,
                water: null,
                suction: 0,
                hose: [],
                flowing: false,
                aim: null
            };
            else if (pump.state === 'home') {
                pump.home = home;
                pump.at = {
                    x: home.x,
                    y: home.y,
                    z: home.z,
                    face: home.face
                };
            }
            const d = dir(board);
            if (d) {
                d.brigades = brigades;
                d.pump = pump;
            }
            if (d && d !== offOn) {
                off?.();
                offOn = d;
                off = d.on((e)=>onEvent(board, e));
            }
        },
        offer () {
            return null;
        },
        step (dt, _time, board) {
            const d = dir(board);
            if (!d || !board.nav) return;
            for (const [id, b] of bombs){
                if (b.backAt === null || board.now < b.backAt) continue;
                const cell = key(Math.floor(b.x), 1, Math.floor(b.z));
                const ring = b.big ? ringAround(board, [
                    cell
                ], 3.5, 6) : ringAround(board, [
                    cell
                ], 1.4, 2.6);
                b.people.forEach((p, i)=>{
                    const to = ring[(i * 2 + (p.seed & 1023)) % Math.max(1, ring.length)];
                    if (to === undefined || !reaches(board, p, to)) return sendHome(board, p);
                    const at = middle(board, to);
                    board.assign(p, plan(board, [
                        board.stepAt(to, {
                            spot: {
                                x: at.x,
                                z: at.z
                            },
                            face: facing(at, b),
                            pose: 'look',
                            linger: 6 + rand(p.seed, 'stare', id) * 5,
                            tag: 'bomb:stare'
                        }),
                        ...board.homeStep(p, {
                            tag: 'bomb:home'
                        }) ? [
                            board.homeStep(p, {
                                tag: 'bomb:home'
                            })
                        ] : []
                    ]));
                });
                bombs.delete(id);
            }
            since += dt;
            if (since < 0.25) {} else {
                since = 0;
                const now = burningCells(d);
                for (const [sid, hot] of now){
                    const inc = incidents.get(sid);
                    if (inc) inc.cells = hot;
                    else incidents.set(sid, start(board, d, sid, hot));
                }
                for (const inc of [
                    ...incidents.values()
                ].sort((a, b)=>a.started - b.started || a.structure - b.structure)){
                    if (brigades.size >= RESPONSE.brigades) break;
                    if (!inc.brigade && board.now - inc.formedAt > 2) {
                        inc.formedAt = board.now;
                        formBrigade(board, inc);
                    }
                }
                for (const inc of [
                    ...incidents.values()
                ])if (!now.has(inc.structure)) finish(board, inc);
            }
            d.pump = pump;
            stepPump(board, d, dt);
            for (const inc of incidents.values()){
                const b = inc.brigade;
                if (!b || inc.cells.length === 0) continue;
                const last = b.buckets[b.buckets.length - 1];
                const ready = b.buckets.length > 0 && b.buckets.every((p)=>atWork(board, p));
                if (last && ready) {
                    const target = nearestTo(last.cell, inc.cells).block;
                    b.aim.set(last, target);
                    inc.throwAt += dt;
                    if (inc.throwAt >= 1.4) {
                        inc.throwAt = 0;
                        d.engine.douse(target, RESPONSE.bucket * 1.4 * Math.min(1, b.buckets.length / 3));
                    }
                } else if (last) b.aim.delete(last);
            }
        },
        dispose () {
            off?.();
            off = null;
        }
    };
    return chain;
}
const SHORE_REACH = 4;
export function standsOf(board, sid) {
    const st = board.shape?.structures.get(sid);
    const nav = board.nav;
    if (!st || !nav) return [];
    const low = Math.min(...st.cells.map((c)=>keyY(c)));
    const out = [];
    const heading = [
        Math.PI,
        Math.PI / 2,
        0,
        -Math.PI / 2
    ];
    const cells = new Set(st.cells);
    for (const y of [
        low,
        low + 1
    ]){
        for (const c of st.cells){
            if (keyY(c) !== low) continue;
            for(let d = 0; d < 5; d++){
                if (d === 4 && y === low) continue;
                const [dx, dz] = d < 4 ? DIR4[d] : [
                    0,
                    0
                ];
                const at = key(keyX(c) + dx, y, keyZ(c) + dz);
                if (!nav.nodeAt.has(at) || cells.has(at) || out.some((o)=>o.cell === at)) continue;
                out.push({
                    cell: at,
                    face: d < 4 ? heading[(d + 2) % 4] : heading[(c + st.id) % 4]
                });
            }
        }
        if (out.length > 0) return out.sort((a, b)=>a.cell - b.cell);
    }
    const cx = st.cells.reduce((s, c)=>s + keyX(c), 0) / st.cells.length + 0.5;
    const cz = st.cells.reduce((s, c)=>s + keyZ(c), 0) / st.cells.length + 0.5;
    const near = [];
    for (const n of nav.nodeAt.keys()){
        const dx = cx - (keyX(n) + 0.5), dz = cz - (keyZ(n) + 0.5);
        const d = Math.min(...st.cells.map((c)=>Math.max(Math.abs(keyX(c) - keyX(n)), Math.abs(keyZ(c) - keyZ(n)))));
        if (d > SHORE_REACH || Math.abs(keyY(n) - low) > 2) continue;
        near.push({
            cell: n,
            d: d * 100 + Math.hypot(dx, dz),
            face: Math.atan2(dx, dz)
        });
    }
    near.sort((a, b)=>a.d - b.d || a.cell - b.cell);
    return near.slice(0, 4).map(({ cell, face })=>({
            cell,
            face
        }));
}
export function rebuildChain(given) {
    const dir = directorOf(given);
    const sites = new Map();
    let look = 0;
    const LOADS = [
        'ladder',
        'hod',
        'cart'
    ];
    const goHome = (board, p)=>{
        if (board.plans.get(p)?.chain !== chain && tagOf(p) !== 'rebuild:work') return;
        const home = board.homeStep(p, {
            tag: 'rebuild:home',
            load: p.load
        });
        if (home) board.assign(p, {
            chain,
            at: 0,
            steps: [
                home
            ]
        });
        else board.drop(p);
    };
    const chain = {
        id: 'mischief.rebuild',
        sites,
        sync (board) {
            for (const [sid, crew] of sites){
                if (board.shape?.structures.has(sid)) continue;
                for (const p of crew)goHome(board, p);
                sites.delete(sid);
            }
        },
        offer () {
            return null;
        },
        step (dt, time, board) {
            const d = dir(board);
            if (!d || !board.nav || !board.shape) return;
            const shape = board.shape;
            const mending = new Set();
            if (d.rebuild) {
                for (const [cell, b] of shape.world.blocks){
                    if (!b.ruin || !ruinMending(b.ruin)) continue;
                    const sid = shape.structureAt.get(cell);
                    if (sid !== undefined) mending.add(sid);
                }
            }
            for (const [sid, crew] of sites){
                if (mending.has(sid)) continue;
                for (const p of crew)goHome(board, p);
                sites.delete(sid);
            }
            const crewed = new Set();
            for (const [sid, crew] of sites)if (crew.some((p)=>p.mode === 'linger' && tagOf(p) === 'rebuild:work')) crewed.add(sid);
            d.crewed = crewed;
            look += dt;
            if (look < 1) return;
            look = 0;
            const remote = new Set();
            for (const sid of mending)if (standsOf(board, sid).length === 0) remote.add(sid);
            d.remote = remote;
            if (time.isNight) return;
            for (const sid of [
                ...mending
            ].sort((a, b)=>a - b)){
                if (sites.size >= RESPONSE.sites) break;
                if (sites.has(sid)) continue;
                const stands = standsOf(board, sid);
                if (stands.length === 0) continue;
                const crew = [];
                const pool = board.crowd.people.filter((p)=>canWork(p) && !p.scuffle && !board.plans.has(p) && board.claimedBy(p) === null && p.home !== sid && !tagOf(p).startsWith('fire:') && !tagOf(p).startsWith('rebuild:')).map((p)=>({
                        p,
                        d: board.dist(p.cell, stands[0].cell)
                    })).sort((a, b)=>a.d - b.d || (a.p.seed >>> 0) - (b.p.seed >>> 0));
                for (const { p } of pool){
                    if (crew.length >= RESPONSE.crew) break;
                    const at = stands[(crew.length * 2 + sid) % stands.length];
                    if (!reaches(board, p, at.cell)) continue;
                    crew.push(p);
                    const c = board.centre(at.cell);
                    const fetch = board.homeStep(p, {
                        tag: 'rebuild:fetch',
                        linger: 1.2
                    });
                    board.assign(p, {
                        chain,
                        at: 0,
                        steps: [
                            ...fetch ? [
                                fetch
                            ] : [],
                            board.stepAt(at.cell, {
                                spot: {
                                    x: c.x + (rand(p.seed, 'mend-x', sid) - 0.5) * 0.3,
                                    z: c.z + (rand(p.seed, 'mend-z', sid) - 0.5) * 0.3
                                },
                                face: at.face,
                                pose: 'hammer',
                                linger: 1e6,
                                load: LOADS[(crew.length - 1 + sid) % LOADS.length],
                                tag: 'rebuild:work'
                            })
                        ]
                    });
                }
                if (crew.length > 0) sites.set(sid, crew);
            }
        }
    };
    return chain;
}
export function mischiefChains(director) {
    return [
        fireChain(director),
        rebuildChain(director)
    ];
}
