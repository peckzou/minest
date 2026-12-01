import { rand } from '../../core/rand.js';
import { MeshBuilder, PATTERN } from '../../gen/mesh.js';
import { phrase } from '../../core/phrase.js';
import { cloudMesh, dazeStarMesh, popMesh, POPS } from '../../parts/people/scuffle-art.js';
import { RAID } from '../../style/raid.js';
import { GARRISON, PERSON } from '../../style/people.js';
import { SCUFFLE } from '../../style/town-life.js';
import { crittersOf } from '../mischief/critters.js';
import { garrisonsOf } from '../people/garrison.system.js';
import { createRouter } from '../people/route.js';
import { nearestOnTrack, outdoorRoute, trackAt, trackOf } from '../people/track.js';
import { CELL_H, key } from '../../core/grid.js';
import { scenesOf } from '../town/scenes.js';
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
    -60,
    0,
    1
];
const banners = new Map();
function bannerMesh(colour) {
    let m = banners.get(colour);
    if (m) return m;
    const b = new MeshBuilder({
        ink: 'sally-banner'
    });
    b.setInk('pole').setColor('#6b4a2b').setPattern(PATTERN.planks);
    b.box([
        -0.012,
        0,
        -0.012
    ], [
        0.012,
        1.05,
        0.012
    ]);
    b.setInk('finial').setColor('#e0a92e').setPattern(PATTERN.metal);
    b.box([
        -0.025,
        1.05,
        -0.025
    ], [
        0.025,
        1.1,
        0.025
    ]);
    b.setInk('flag').setColor(colour).setPattern(PATTERN.cloth);
    const quad = (z, p)=>{
        const v = p.map(([x, y])=>[
                x,
                y,
                z
            ]);
        if (z > 0) b.quad(v[0], v[1], v[2], v[3]);
        else b.quad(v[3], v[2], v[1], v[0]);
    };
    const tri = (z, p)=>{
        const v = p.map(([x, y])=>[
                x,
                y,
                z
            ]);
        if (z > 0) b.tri(v[0], v[1], v[2]);
        else b.tri(v[2], v[1], v[0]);
    };
    for (const z of [
        -0.004,
        0.004
    ]){
        quad(z, [
            [
                0.012,
                1.02
            ],
            [
                0.012,
                0.72
            ],
            [
                0.32,
                0.74
            ],
            [
                0.32,
                1.0
            ]
        ]);
        tri(z, [
            [
                0.32,
                1.0
            ],
            [
                0.32,
                0.88
            ],
            [
                0.42,
                0.98
            ]
        ]);
        tri(z, [
            [
                0.32,
                0.86
            ],
            [
                0.32,
                0.74
            ],
            [
                0.42,
                0.74
            ]
        ]);
    }
    b.setInk('flag-band').setColor('#f2ead8').setPattern(PATTERN.cloth);
    for (const z of [
        -0.007,
        0.007
    ])quad(z, [
        [
            0.1,
            0.94
        ],
        [
            0.1,
            0.8
        ],
        [
            0.16,
            0.8
        ],
        [
            0.16,
            0.94
        ]
    ]);
    banners.set(colour, m = b.build());
    return m;
}
const byStage = new WeakMap();
export function salliesOf(stage) {
    return byStage.get(stage) ?? {
        list: [],
        resting: new Map(),
        count: 0
    };
}
const pt = {
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dz: 1,
    node: -1
};
export function createSallies(stage, own, raids, sound) {
    const list = [];
    const resting = new Map();
    let count = 0;
    let now = 0;
    let router = null;
    let routerNav = null;
    const view = {
        get list () {
            return list;
        },
        resting,
        get count () {
            return count;
        }
    };
    byStage.set(stage, view);
    let meshes = null;
    const clouds = [];
    const pops = [];
    const stars = [];
    const later = [];
    const take = (pool, n, mesh)=>{
        while(pool.length <= n)pool.push(own.stage.spawnMesh(mesh(pool.length), HIDDEN));
        return pool[n];
    };
    const routerFor = (board)=>{
        const nav = board.nav;
        if (!nav) return null;
        if (routerNav !== nav) {
            router = createRouter(nav);
            routerNav = nav;
        }
        return router;
    };
    const legTo = (board, m, to, end)=>{
        const r = routerFor(board);
        const nav = board.nav;
        const f = m.fig;
        const from = nav.nodeAt.get(key(Math.floor(f.x), Math.max(0, Math.round(f.y / CELL_H)), Math.floor(f.z))) ?? m.node;
        m.node = from;
        const route = r && from >= 0 && to >= 0 ? outdoorRoute(nav, r, from, to) ?? r.find(from, to) : null;
        const track = route && route.nodes.length > 1 ? trackOf(nav, [
            route
        ], false) : null;
        if (!track) return {
            lead: null,
            track: null,
            s: 0,
            end
        };
        const at = nearestOnTrack(track, f.x, f.z);
        trackAt(track, at, pt);
        return {
            lead: {
                x: pt.x,
                y: pt.y,
                z: pt.z
            },
            track,
            s: at,
            end
        };
    };
    const walk = (m, dt, speed)=>{
        const leg = m.leg;
        if (!leg) return true;
        let go = speed * dt;
        const f = m.fig;
        if (leg.lead) {
            const dx = leg.lead.x - f.x, dz = leg.lead.z - f.z, d = Math.hypot(dx, dz);
            const step = Math.min(go, d);
            if (d > 1e-4) {
                f.x += dx / d * step;
                f.z += dz / d * step;
                f.y += (leg.lead.y - f.y) * Math.min(1, step / d);
                f.heading = Math.atan2(dx, dz);
            }
            m.walked += step;
            go -= step;
            if (step >= d) leg.lead = null;
            if (go <= 0) return false;
        }
        if (leg.track && leg.s < leg.track.length) {
            const step = Math.min(go, leg.track.length - leg.s);
            leg.s += step;
            go -= step;
            trackAt(leg.track, leg.s, pt);
            f.x = pt.x;
            f.y = pt.y;
            f.z = pt.z;
            f.heading = Math.atan2(pt.dx, pt.dz);
            m.node = pt.node;
            m.walked += step;
            if (go <= 0) return false;
        }
        const dx = leg.end.x - f.x, dz = leg.end.z - f.z, d = Math.hypot(dx, dz);
        if (d <= go || d < 1e-4) {
            f.x = leg.end.x;
            f.z = leg.end.z;
            f.y = leg.end.y;
            m.walked += d;
            return true;
        }
        f.x += dx / d * go;
        f.z += dz / d * go;
        f.y += (leg.end.y - f.y) * Math.min(1, go / d);
        f.heading = Math.atan2(dx, dz);
        m.walked += go;
        return false;
    };
    const missing = (s, m)=>m !== s.rider && !!crittersOf(stage).get(`${s.g.key}-soldier${m.i}`)?.body;
    const free = (raid, r)=>{
        const p = r.person;
        if (!p || r.where !== 'ashore' || r.routed || r.beaten || raid.pinned.has(r) || !p.visible || p.inCloud || p.scuffle) return false;
        if (p.mode !== 'walk' && p.mode !== 'linger') return false;
        return p.goal?.errand?.tag !== 'raid:dazed';
    };
    const slot = (path, head, i)=>{
        const row = i >> 1, file = i & 1 ? 1 : -1;
        trackAt(path, Math.max(0, head - row * GARRISON.spacing), pt);
        const w = GARRISON.file * 1.3 * file;
        return {
            x: pt.x - pt.dz * w,
            y: pt.y,
            z: pt.z + pt.dx * w,
            heading: Math.atan2(pt.dx, pt.dz),
            node: pt.node
        };
    };
    const begin = (board, g, raid)=>{
        const nav = board.nav, gate = g.castle.gate, troop = g.troop;
        if (!nav || !gate || !troop) return false;
        const r = routerFor(board);
        const landing = raid.site.landings[0];
        const route = r ? outdoorRoute(nav, r, gate.node, landing.node) ?? r.find(gate.node, landing.node) : null;
        const path = route && route.nodes.length > 1 ? trackOf(nav, [
            route
        ], false) : null;
        if (!path) return false;
        const span = (troop.soldiers.length - 1 >> 1) * GARRISON.spacing;
        const head = Math.min(path.length, span + 0.3);
        const men = troop.soldiers.map((sd, i)=>{
            const to = slot(path, head, i);
            const fig = {
                x: sd.x,
                y: sd.y,
                z: sd.z,
                heading: sd.heading,
                pose: 'run',
                stride: 0,
                hidden: false
            };
            const m = {
                i,
                fig,
                node: sd.node,
                leg: null,
                state: 'go',
                foe: null,
                t: 0,
                look: 0,
                walked: 0
            };
            m.leg = legTo(board, m, to.node, to);
            return m;
        });
        let rider = null;
        if (g.ride) {
            const rd = g.ride;
            trackAt(path, Math.min(path.length, head + 1.1), pt);
            const fig = {
                x: rd.x,
                y: rd.y,
                z: rd.z,
                heading: rd.heading,
                pose: 'run',
                stride: 0,
                hidden: false
            };
            const to = {
                x: pt.x,
                y: pt.y,
                z: pt.z
            }, toNode = pt.node;
            rider = {
                i: -1,
                fig,
                node: rd.node,
                leg: null,
                state: 'go',
                foe: null,
                t: 0,
                look: 0,
                walked: 0
            };
            rider.leg = legTo(board, rider, toNode, to);
        }
        g.out = {
            soldiers: men.map((m)=>m.fig),
            rider: rider?.fig ?? null
        };
        const sally = {
            g,
            raid,
            phase: 'form',
            t: 0,
            path,
            head,
            men,
            rider,
            brawls: [],
            won: 0,
            lost: 0,
            banner: own.stage.spawnMesh(bannerMesh(g.colour), HIDDEN),
            scene: null
        };
        list.push(sally);
        count++;
        sally.scene = scenesOf(board).begin({
            kind: 'raid',
            title: phrase("The castle's garrison marches out to meet the raiders!"),
            big: true,
            focus: ()=>{
                const f = (sally.men.find((m)=>!m.fig.hidden) ?? sally.men[0]).fig;
                return {
                    x: f.x,
                    y: f.y,
                    z: f.z
                };
            },
            noteworthy: ()=>true,
            gathering: ()=>list.includes(sally),
            urgent: true
        });
        const gc = board.centre(nav.nodes[gate.node].cell);
        sound({
            type: 'bell',
            x: gc.x,
            z: gc.z
        });
        return true;
    };
    const goHome = (board, s)=>{
        if (s.phase === 'home') return;
        s.phase = 'home';
        s.t = 0;
        for (const b of s.brawls)endBrawl(board, s, b, true);
        s.brawls.length = 0;
        const troop = s.g.troop;
        for (const m of s.men){
            const sd = troop.soldiers[m.i];
            m.state = 'go';
            m.fig.hidden = false;
            m.leg = legTo(board, m, sd.node, {
                x: sd.x,
                y: sd.y,
                z: sd.z
            });
        }
        if (s.rider && s.g.ride) {
            const rd = s.g.ride;
            s.rider.state = 'go';
            s.rider.leg = legTo(board, s.rider, rd.node, {
                x: rd.x,
                y: rd.y,
                z: rd.z
            });
        }
    };
    const finish = (s, rest)=>{
        for (const b of s.brawls)if (b.r.person) b.r.person.inCloud = false;
        s.brawls.length = 0;
        if (s.banner) {
            s.banner.setVisible(false);
            later.push(s.banner);
        }
        s.banner = null;
        if (s.scene && raids.board) scenesOf(raids.board).end(s.scene);
        s.scene = null;
        s.g.out = null;
        list.splice(list.indexOf(s), 1);
        if (rest) resting.set(s.g.key, now + RAID.garrisonRest);
        hideArt();
        if (list.length === 0) {
            later.push(...clouds, ...pops, ...stars);
            clouds.length = pops.length = stars.length = 0;
        }
    };
    const endBrawl = (board, s, b, quiet = false)=>{
        const soldiersWin = quiet ? false : b.win;
        s.raid.unpin(b.r, soldiersWin, board);
        for (const m of b.men){
            m.fig.hidden = false;
            m.t = 0;
            m.foe = null;
            if (quiet) m.state = 'stand';
            else if (soldiersWin) {
                m.state = 'engage';
                m.look = 0.6;
                m.fig.pose = 'cheer';
            } else {
                m.state = 'dazed';
                m.fig.pose = 'sit';
            }
        }
        if (!quiet) {
            if (soldiersWin) s.won++;
            else s.lost++;
        }
    };
    const fight = (board, s, m, dt)=>{
        const raid = s.raid;
        const f = m.fig;
        if (m.state === 'dazed') {
            f.pose = 'sit';
            f.stride = now;
            if (m.t > RAID.dazed) {
                m.state = 'back';
                m.t = 0;
                const gate = s.g.castle.gate;
                const gc = board.centre(board.nav.nodes[gate.node].cell);
                m.leg = legTo(board, m, gate.node, {
                    x: gc.x + gate.dx * 0.4,
                    y: f.y,
                    z: gc.z + gate.dz * 0.4
                });
            }
            return;
        }
        if (m.state === 'back') {
            f.pose = walk(m, dt, RAID.sallyRun) ? 'stand' : 'run';
            f.stride = m.walked * PERSON.stepsPerCell * 0.5;
            return;
        }
        if (m.state === 'brawl') return;
        if (m.state !== 'engage') {
            m.state = 'engage';
            m.look = 0;
        }
        m.look -= dt;
        const foe = m.foe;
        if (foe && !free(raid, foe) && !raid.pinned.has(foe)) m.foe = null;
        if (!m.foe && m.look <= 0) {
            m.look = 1;
            let best = null, bd = 14;
            for (const r of raid.raiders){
                if (!free(raid, r) && !(raid.pinned.has(r) && s.brawls.some((b)=>b.r === r && b.men.length === 1))) continue;
                const takers = s.men.filter((o)=>o !== m && o.foe === r).length;
                if (takers >= 2) continue;
                const p = r.person;
                const d = Math.hypot(p.x - f.x, p.z - f.z) + takers * 2;
                if (d < bd) {
                    bd = d;
                    best = r;
                }
            }
            m.foe = best;
            if (best) m.leg = legTo(board, m, best.person.node, {
                x: best.person.x,
                y: best.person.y,
                z: best.person.z
            });
        } else if (m.foe && m.look <= 0) {
            m.look = 1;
            const p = m.foe.person;
            m.leg = legTo(board, m, p.node, {
                x: p.x,
                y: p.y,
                z: p.z
            });
        }
        if (!m.foe) {
            f.pose = m.t < 0.6 ? f.pose : 'stand';
            return;
        }
        const p = m.foe.person;
        if (m.leg) m.leg.end = {
            x: p.x,
            y: p.y,
            z: p.z
        };
        walk(m, dt, RAID.sallyRun);
        f.pose = 'run';
        f.stride = m.walked * PERSON.stepsPerCell * 0.5;
        if (Math.hypot(p.x - f.x, p.z - f.z) < 0.6 && Math.abs(p.y - f.y) < 0.5) {
            const on = s.brawls.find((b)=>b.r === m.foe);
            if (on) {
                if (on.men.length < 2) {
                    on.men.push(m);
                    on.win = on.win || rand(on.seed, 'two') < 0.85;
                    m.state = 'brawl';
                    f.hidden = true;
                }
                return;
            }
            if (!raid.pin(m.foe, board)) {
                m.foe = null;
                return;
            }
            const seed = count * 977 + s.won * 31 + s.lost * 7 + m.i | 0;
            s.brawls.push({
                men: [
                    m
                ],
                r: m.foe,
                t: 0,
                dur: RAID.brawlMin + rand(seed, 'dur') * (RAID.brawlMax - RAID.brawlMin),
                win: rand(seed, 'win') < RAID.soldierWins,
                x: (p.x + f.x) / 2,
                y: p.y,
                z: (p.z + f.z) / 2,
                seed
            });
            m.state = 'brawl';
            f.hidden = true;
            sound({
                type: 'cry',
                x: p.x,
                z: p.z
            });
        }
    };
    const breaksAt = (raid)=>Math.max(3, Math.ceil(raid.raiders.length * RAID.breaks));
    const stepSally = (board, s, dt)=>{
        s.t += dt;
        const raid = s.raid;
        const live = raids.list.includes(raid) && !raid.ended;
        if (s.phase !== 'home' && (!live || raid.beat === 'done')) goHome(board, s);
        const troop = s.g.troop;
        switch(s.phase){
            case 'form':
                {
                    let all = true;
                    for (const m of s.men){
                        if (missing(s, m)) continue;
                        if (m.state === 'go') {
                            if (walk(m, dt, RAID.sallyRun)) {
                                m.state = 'ready';
                                m.fig.heading = slot(s.path, s.head, m.i).heading;
                            } else all = false;
                        }
                        m.fig.pose = m.state === 'go' ? 'run' : 'stand';
                        m.fig.stride = m.walked * PERSON.stepsPerCell * 0.5;
                    }
                    if (s.rider) {
                        if (s.rider.state === 'go' && walk(s.rider, dt, RAID.sallyRun)) s.rider.state = 'ready';
                        s.rider.fig.pose = s.rider.state === 'go' ? 'run' : 'stand';
                        s.rider.fig.stride += dt * 3;
                        if (s.rider.state === 'go') all = false;
                    }
                    const formed = s.men.filter((m)=>m.state === 'ready').length;
                    if (all || formed * 2 >= s.men.length || s.t > 10) {
                        s.phase = 'march';
                        s.t = 0;
                        for (const m of s.men)if (m.state === 'ready') m.state = 'stand';
                        if (s.rider?.state === 'ready') s.rider.state = 'stand';
                    }
                    break;
                }
            case 'march':
                {
                    s.head = Math.min(s.path.length, s.head + RAID.sallyMarch * dt);
                    for (const m of s.men){
                        if (missing(s, m)) continue;
                        const to = slot(s.path, s.head, m.i);
                        if (m.state === 'go') {
                            if (m.leg) m.leg.end = to;
                            if (walk(m, dt, RAID.sallyRun) || Math.hypot(to.x - m.fig.x, to.z - m.fig.z) < 0.15) m.state = 'stand';
                            m.fig.pose = 'run';
                            m.fig.stride = m.walked * PERSON.stepsPerCell * 0.5;
                            continue;
                        }
                        m.fig.x = to.x;
                        m.fig.y = to.y;
                        m.fig.z = to.z;
                        m.fig.heading = to.heading;
                        m.node = to.node;
                        m.fig.pose = 'run';
                        m.fig.stride = s.head * PERSON.stepsPerCell * 0.5;
                    }
                    if (s.rider && s.rider.state === 'go') {
                        trackAt(s.path, Math.min(s.path.length, s.head + 1.1), pt);
                        if (s.rider.leg) s.rider.leg.end = {
                            x: pt.x,
                            y: pt.y,
                            z: pt.z
                        };
                        if (walk(s.rider, dt, RAID.sallyRun * 1.3) || Math.hypot(pt.x - s.rider.fig.x, pt.z - s.rider.fig.z) < 0.15) s.rider.state = 'stand';
                        s.rider.fig.pose = 'run';
                        s.rider.fig.stride += dt * 3;
                    } else if (s.rider) {
                        trackAt(s.path, Math.min(s.path.length, s.head + 1.1), pt);
                        const f = s.rider.fig;
                        f.x = pt.x;
                        f.y = pt.y;
                        f.z = pt.z;
                        f.heading = Math.atan2(pt.dx, pt.dz);
                        s.rider.node = pt.node;
                        f.pose = s.head < s.path.length ? 'run' : 'stand';
                        f.stride += dt * 3;
                    }
                    trackAt(s.path, s.head, pt);
                    const near = raid.raiders.some((r)=>free(raid, r) && Math.hypot(r.person.x - pt.x, r.person.z - pt.z) < 4);
                    if (near || s.head >= s.path.length) {
                        s.phase = 'fight';
                        s.t = 0;
                        for (const m of s.men){
                            m.state = 'engage';
                            m.look = 0;
                            m.leg = null;
                        }
                        if (s.rider) s.rider.fig.pose = 'stand';
                    }
                    break;
                }
            case 'fight':
                {
                    for (const m of s.men){
                        m.t += dt;
                        if (missing(s, m)) continue;
                        fight(board, s, m, dt);
                    }
                    for(let k = s.brawls.length - 1; k >= 0; k--){
                        const b = s.brawls[k];
                        b.t += dt;
                        if (!b.r.person || b.r.where !== 'ashore' || b.men.every((m)=>missing(s, m))) {
                            endBrawl(board, s, b, true);
                            s.brawls.splice(k, 1);
                        } else if (b.t >= b.dur) {
                            endBrawl(board, s, b);
                            s.brawls.splice(k, 1);
                        }
                    }
                    if (!raid.repelled && raid.beatenCount >= breaksAt(raid)) raid.repel(board);
                    const anyone = raid.raiders.some((r)=>free(raid, r) && !raid.repelled);
                    if ((raid.repelled || raid.stranded || !anyone && s.t > 4) && s.brawls.length === 0) seeOff(board, s);
                    break;
                }
            case 'seeoff':
                {
                    for (const m of s.men){
                        m.t += dt;
                        if (missing(s, m)) continue;
                        if (m.state === 'dazed' || m.state === 'back') {
                            fight(board, s, m, dt);
                            continue;
                        }
                        if (m.state === 'go') {
                            m.fig.pose = walk(m, dt, RAID.sallyRun) ? 'stand' : 'run';
                            m.fig.stride = m.walked * PERSON.stepsPerCell * 0.5;
                            if (m.fig.pose === 'stand') {
                                m.state = 'stand';
                                m.t = 0;
                            }
                        } else {
                            const l = raid.site.landings[0];
                            m.fig.heading = Math.atan2(l.ox, l.oz);
                            m.fig.pose = (m.t + m.i * 0.7) % 4 < 2.2 ? 'cheer' : 'stand';
                            m.fig.stride = now;
                        }
                    }
                    if (s.rider) s.rider.fig.pose = 'stand';
                    if (raid.beat === 'away' && s.t > 8 || raid.beat === 'done' || s.t > 45) goHome(board, s);
                    break;
                }
            case 'home':
                {
                    let all = true;
                    for (const m of s.men){
                        if (missing(s, m)) continue;
                        if (m.state !== 'ready') {
                            if (walk(m, dt, RAID.sallyMarch)) {
                                m.state = 'ready';
                                m.fig.heading = troop.soldiers[m.i].heading;
                            } else all = false;
                        }
                        m.fig.pose = m.state === 'ready' ? 'stand' : 'walk';
                        m.fig.stride = m.walked * PERSON.stepsPerCell * 0.5;
                    }
                    if (s.rider) {
                        if (s.rider.state !== 'ready' && walk(s.rider, dt, RAID.sallyMarch)) s.rider.state = 'ready';
                        if (s.rider.state !== 'ready') all = false;
                        s.rider.fig.pose = s.rider.state === 'ready' ? 'stand' : 'run';
                        s.rider.fig.stride += dt * 2;
                    }
                    if (all || s.t > 90) finish(s, true);
                    break;
                }
        }
    };
    const seeOff = (board, s)=>{
        s.phase = 'seeoff';
        s.t = 0;
        const l = s.raid.site.landings[0];
        const spots = l.near.length > 0 ? l.near : [
            l
        ];
        s.men.forEach((m, k)=>{
            m.foe = null;
            if (m.state === 'dazed' || m.state === 'back') return;
            const at = spots[k % spots.length];
            const c = board.centre(at.cell);
            const side = ((k >> 1) - 1) * 0.25;
            m.state = 'go';
            m.leg = legTo(board, m, at.node, {
                x: c.x - at.ox * 0.3 - at.oz * side,
                y: at.y,
                z: c.z - at.oz * 0.3 + at.ox * side
            });
        });
    };
    const hideArt = ()=>{
        for (const h of [
            ...clouds,
            ...pops,
            ...stars
        ])h.setVisible(false);
    };
    const m4 = (x, y, z, yaw, sc)=>{
        const c = Math.cos(yaw), sn = Math.sin(yaw);
        return [
            c * sc,
            0,
            -sn * sc,
            0,
            0,
            sc,
            0,
            0,
            sn * sc,
            0,
            c * sc,
            0,
            x,
            y,
            z,
            1
        ];
    };
    const draw = (seconds)=>{
        meshes ??= {
            clouds: [
                0,
                1,
                2
            ].map((v)=>cloudMesh(v, SCUFFLE.cloudR, SCUFFLE.cloudH)),
            pops: POPS.map((k)=>popMesh(k)),
            star: dazeStarMesh()
        };
        const tick = Math.floor(seconds * SCUFFLE.drawRate);
        let nc = 0, np = 0, ns = 0;
        const star = (x, y, z, k)=>{
            for(let j = 0; j < 3; j++){
                const h = take(stars, ns++, ()=>meshes.star);
                const a = tick * 0.55 + j * (Math.PI * 2 / 3) + k;
                h.setVisible(true);
                h.setMatrix(m4(x + Math.cos(a) * 0.1, y + Math.sin(a * 2) * 0.012, z + Math.sin(a) * 0.1, -a, 1));
            }
        };
        for (const s of list){
            const bearer = s.men.find((m)=>!m.fig.hidden && m.state !== 'dazed' && !missing(s, m));
            if (s.banner) {
                s.banner.setVisible(!!bearer);
                if (bearer) {
                    const f = bearer.fig;
                    const side = 0.13, c = Math.cos(f.heading), sn = Math.sin(f.heading);
                    const lift = f.pose === 'cheer' ? 0.12 + tick % 2 * 0.04 : 0;
                    s.banner.setMatrix(m4(f.x - c * side, f.y + 0.05 + lift, f.z + sn * side, f.heading + Math.PI / 2, 1.5));
                }
            }
            for (const b of s.brawls){
                const h = take(clouds, nc, (k)=>meshes.clouds[k % 3]);
                nc++;
                const grow = Math.min(1, b.t / 0.18);
                const sc = (grow < 1 ? 0.4 + grow * 0.75 : 1 + 0.06 * Math.sin(tick * 2.1)) * (b.men.length > 1 ? 1.2 : 1);
                const roll = Math.sin(b.t * 1.6 + b.seed % 7) * SCUFFLE.roll;
                h.setVisible(true);
                h.setMatrix(m4(b.x + roll, b.y + Math.abs(Math.sin(tick * 1.7) * 0.04), b.z, tick * 0.9 + b.seed % 10, sc));
                for(let j = 0; j < 2; j++){
                    if (rand(b.seed, 'pop', j, tick) > 0.6 || b.t < 0.25) continue;
                    const kind = Math.floor(rand(b.seed, 'kind', j, tick) * POPS.length);
                    const ph = take(pops, np, ()=>meshes.pops[kind]);
                    np++;
                    const ang = rand(b.seed, 'a', j, tick) * Math.PI * 2;
                    ph.setVisible(true);
                    ph.setMatrix(m4(b.x + Math.cos(ang) * SCUFFLE.cloudR, b.y + 0.08 + rand(b.seed, 'y', j, tick) * SCUFFLE.cloudH * 0.8, b.z + Math.sin(ang) * SCUFFLE.cloudR, tick * 0.7, 1.7));
                }
            }
            for (const m of s.men)if (m.state === 'dazed') star(m.fig.x, m.fig.y + 0.34, m.fig.z, m.i);
            for (const r of s.raid.raiders){
                const p = r.person;
                if (p && p.visible && p.goal?.errand?.tag === 'raid:dazed') star(p.x, p.y + 0.34, p.z, r.i);
            }
        }
        for(let k = nc; k < clouds.length; k++)clouds[k].setVisible(false);
        for(let k = np; k < pops.length; k++)pops[k].setVisible(false);
        for(let k = ns; k < stars.length; k++)stars[k].setVisible(false);
    };
    return {
        view,
        step (dt, seconds) {
            now += dt;
            for (const h of later.splice(0))h.release();
            const board = raids.board;
            for (const [k, until] of resting)if (now >= until) resting.delete(k);
            const garrisons = garrisonsOf(stage);
            for (const s of [
                ...list
            ])if (!garrisons.includes(s.g)) list.splice(list.indexOf(s), 1);
            if (!board?.nav) return;
            if (RAID.sally > 0) for (const g of garrisons){
                if (!g.troop || !g.castle.gate || g.out || resting.has(g.key) || list.some((s)=>s.g === g)) continue;
                for (const raid of raids.list){
                    if (raid.ended || raid.repelled || raid.stranded || list.some((s)=>s.raid === raid)) continue;
                    if (raid.beat !== 'sighted' && raid.beat !== 'landing' && raid.beat !== 'ashore') continue;
                    if (raid.beat === 'sighted' && raid.age < 2) continue;
                    if (begin(board, g, raid)) break;
                }
            }
            for (const s of [
                ...list
            ])stepSally(board, s, dt);
            if (list.length > 0) draw(seconds);
        },
        reset () {
            for (const s of [
                ...list
            ])finish(s, false);
            resting.clear();
        },
        dispose () {
            for (const s of [
                ...list
            ])finish(s, false);
            for (const h of later.splice(0))h.release();
            for (const h of [
                ...clouds,
                ...pops,
                ...stars
            ])h.release();
            clouds.length = pops.length = stars.length = 0;
        }
    };
}
