import { phrase } from '../../../core/phrase.js';
import { DIR4 } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { restingMesh } from '../../../parts/people/loads.js';
import { lanternsMesh, tableMesh, TABLE } from '../../../parts/people/supper.js';
import { SUPPER } from '../../../style/scenes.js';
import { TIME } from '../../../style/time.js';
import { fxOf } from '../../fx/fx.js';
import { mischiefOf } from '../../mischief/director.js';
import { place } from '../../motion/pose.js';
import { partPhases } from '../../signals.js';
import '../board.js';
import { canWork, homeCell, reaches, unbusy } from '../hands.js';
import { scenesOf } from '../scenes.js';
const DISHES = [
    'loaf',
    'basket',
    'tray',
    'fishes',
    'loaf',
    'basket'
];
const loopSeconds = ()=>TIME.day + TIME.dusk + TIME.night + TIME.dawn;
export function supperChain() {
    let posts = [];
    let phase = 'none';
    let t = 0;
    let held = 0;
    let next = Infinity;
    let seen = -1;
    let lastPhase = -1;
    let today = false;
    let diners = [];
    let tables = [];
    let lights = null;
    let poles = 0;
    let seatedAt = Infinity;
    let toasted = false;
    let toasts = 0;
    let scene = null;
    let reassigning = false;
    const puff = (board, x, y, z, n = 3)=>{
        if (!board.stage) return;
        for(let i = 0; i < n; i++){
            const a = i * 2.1 + x;
            fxOf(board.stage).play({
                actor: 'puff',
                variant: 'dust'
            }, 0.5, (k, m)=>place(x + Math.cos(a) * 0.18, y + 0.05 + k * 0.12, z + Math.sin(a) * 0.18, 0, 0.3 + k * 0.4, 0.3 + k * 0.4, 0.3 + k * 0.4, m), {
                delay: i * 0.06
            });
        }
    };
    const axes = ()=>{
        const [ax, az] = DIR4[posts[0]?.dir ?? 1];
        return {
            ax,
            az,
            cx: -az,
            cz: ax
        };
    };
    const yaw = ()=>{
        const { ax, az } = axes();
        return Math.atan2(-az, ax);
    };
    const seatSpot = (board, d)=>{
        const c = board.centre(posts[d.table].cell);
        const { ax, az, cx, cz } = axes();
        const x = c.x + ax * d.along * 0.25 + cx * d.side * TABLE.sitAt, z = c.z + az * d.along * 0.25 + cz * d.side * TABLE.sitAt;
        return {
            x,
            z,
            face: Math.atan2(-cx * d.side, -cz * d.side)
        };
    };
    const putTable = (board, i, on)=>{
        const tb = tables[i];
        if (!tb) return;
        const c = board.centre(tb.post.cell);
        if (on && !tb.h) {
            const end = tables.length === 1 ? 'both' : i === 0 ? 'start' : i === tables.length - 1 ? 'end' : 'none';
            tb.h = board.stage ? board.stage.spawnMesh(tableMesh(end), place(c.x, c.y, c.z, yaw())) : null;
            if (!board.stage) tb.h = {
                setMatrix () {},
                setVisible () {},
                setParams () {},
                release () {}
            };
            board.crowd.setCrowded(tb.post.cell, 30);
            puff(board, c.x, c.y, c.z);
        } else if (!on && tb.h) {
            tb.h.release();
            tb.h = null;
            board.crowd.setCrowded(tb.post.cell, 0);
            puff(board, c.x, c.y, c.z);
        }
    };
    const putLights = (board, on)=>{
        const first = posts[0];
        if (!first) return;
        const c = board.centre(first.cell);
        if (on && !lights) {
            lights = board.stage ? board.stage.spawnMesh(lanternsMesh(posts.length), place(c.x, c.y, c.z, yaw())) : {
                setMatrix () {},
                setVisible () {},
                setParams () {},
                release () {}
            };
            puff(board, c.x, c.y + 0.6, c.z, 2);
        } else if (!on && lights) {
            lights.release();
            lights = null;
            puff(board, c.x, c.y + 0.6, c.z, 2);
        }
    };
    const putPlate = (board, d, on)=>{
        if (on && !d.plate && d.dish) {
            const c = board.centre(posts[d.table].cell);
            const { ax, az, cx, cz } = axes();
            const x = c.x + ax * d.along * 0.25 + cx * d.side * 0.08, z = c.z + az * d.along * 0.25 + cz * d.side * 0.08;
            d.plate = board.stage ? board.stage.spawnMesh(restingMesh(d.dish), place(x, c.y + TABLE.top + 0.004, z, yaw() + d.side, 0.62, 0.62, 0.62)) : {
                setMatrix () {},
                setVisible () {},
                setParams () {},
                release () {}
            };
        } else if (!on && d.plate) {
            d.plate.release();
            d.plate = null;
        }
    };
    const tablesUp = ()=>tables.filter((tb)=>tb.h).length;
    const homeStep = (board, p, load)=>board.homeStep(p, {
            tag: 'supper:home',
            linger: 0.5,
            load,
            done: (q)=>void (q.load = null, board.claimedBy(q) === chain && board.unclaim(q), q.party = false)
        });
    const begin = (board)=>{
        if (phase !== 'none' || posts.length === 0 || !board.nav) return false;
        const target = posts[0].cell;
        const people = board.crowd.people.filter((p)=>!p.shutIn && p.mode !== 'gone' && !p.leaving);
        const far = (p)=>{
            const h = homeCell(board, p);
            return h === null ? Infinity : board.dist(h, target);
        };
        const free = people.filter((p)=>unbusy(board, p) && !p.scuffle && !p.load && !p.party && reaches(board, p, target) && far(p) <= SUPPER.reach).sort((a, b)=>far(a) - far(b) || (a.id < b.id ? -1 : 1));
        const seats = posts.length * 4;
        const size = Math.min(seats, Math.max(4, Math.round(people.length * SUPPER.share)));
        const grown = free.filter(canWork);
        if (grown.length < posts.length + 1 || free.length < Math.min(size, posts.length + 2)) return false;
        const crew = [
            ...grown.slice(0, posts.length + 1)
        ];
        for (const p of free)if (crew.length < size && !crew.includes(p)) crew.push(p);
        tables = posts.map((post)=>({
                post,
                h: null
            }));
        const order = posts.map((_, i)=>i).sort((a, b)=>Math.abs(a - (posts.length - 1) / 2) - Math.abs(b - (posts.length - 1) / 2) || a - b);
        const places = [];
        for (const i of order)for (const [along, side] of [
            [
                -1,
                -1
            ],
            [
                1,
                1
            ],
            [
                1,
                -1
            ],
            [
                -1,
                1
            ]
        ])places.push({
            table: i,
            along,
            side
        });
        diners = crew.map((p, k)=>{
            const role = k < posts.length ? 'table' : k === posts.length ? 'lamps' : 'guest';
            const pl = places[k];
            return {
                p,
                role,
                table: pl.table,
                along: pl.along,
                side: pl.side,
                dish: role === 'guest' ? DISHES[Math.floor(rand(p.seed, 'dish', held) * DISHES.length)] : null,
                plate: null,
                state: 'coming',
                t: 0,
                lost: false
            };
        });
        for(let i = 0; i < posts.length; i++){
            const d = diners[i];
            const other = diners.find((o)=>o !== d && o.table === i && o.along === -1 && o.side === -1);
            if (d.table === i && d.along === -1 && d.side === -1) continue;
            const mine = {
                table: d.table,
                along: d.along,
                side: d.side
            };
            d.table = i;
            d.along = -1;
            d.side = -1;
            if (other) Object.assign(other, mine);
        }
        for (const d of diners){
            const plan = dinerPlan(board, d);
            if (!plan) {
                d.lost = true;
                continue;
            }
            board.claim(d.p, chain);
            d.p.party = true;
            reassigning = true;
            board.assign(d.p, plan);
            reassigning = false;
            d.p.timer = Math.min(d.p.timer, d.role === 'guest' ? 6 + rand(d.p.seed, 'supper-call', held) * 24 : rand(d.p.seed, 'supper-call', held) * 3);
        }
        phase = 'setup';
        t = 0;
        held++;
        poles = 0;
        seatedAt = Infinity;
        toasted = false;
        scene = scenesOf(board).begin({
            kind: 'supper',
            title: phrase('A harvest supper on the square'),
            big: true,
            focus: ()=>{
                const c = posts[Math.floor(posts.length / 2)];
                return c ? board.centre(c.cell) : null;
            },
            noteworthy: ()=>tablesUp() >= 2,
            gathering: ()=>false
        });
        return true;
    };
    const dinerPlan = (board, d)=>{
        const p = d.p;
        const seat = seatSpot(board, d);
        const cell = posts[d.table].cell;
        const load = d.role === 'table' ? 'trestle' : d.role === 'lamps' ? 'lantern-pole' : d.dish;
        const steps = [];
        if (d.role === 'lamps') {
            const { ax, az } = axes();
            for (const [i, s] of [
                [
                    0,
                    -1
                ],
                [
                    posts.length - 1,
                    1
                ]
            ]){
                const c = board.centre(posts[i].cell);
                steps.push(board.stepAt(posts[i].cell, {
                    spot: {
                        x: c.x + ax * s * 0.42,
                        z: c.z + az * s * 0.42
                    },
                    face: NaN,
                    pose: 'tend',
                    linger: 1.6,
                    load,
                    tag: 'supper:pole',
                    done: ()=>void (++poles >= 2 && putLights(board, true))
                }));
            }
        }
        steps.push(board.stepAt(cell, {
            spot: {
                x: seat.x,
                z: seat.z
            },
            face: seat.face,
            pose: 'tend',
            linger: 1e6,
            load: d.role === 'lamps' ? null : load,
            tag: 'supper:seat',
            done: (q)=>{
                const me = diners.find((x)=>x.p === q);
                if (me && me.state === 'coming') {
                    me.state = 'setting';
                    me.t = 0;
                }
            }
        }));
        const home = homeStep(board, p, null);
        if (!home) return null;
        steps.push(home);
        return {
            chain,
            at: 0,
            steps,
            fail: (q)=>{
                if (reassigning) return;
                const me = diners.find((x)=>x.p === q);
                if (me) {
                    me.lost = true;
                    me.state = 'gone';
                }
                q.party = false;
                q.seat = -1;
            }
        };
    };
    const atSeat = (board, d)=>!d.lost && d.p.mode === 'linger' && board.plans.get(d.p)?.chain === chain && d.p.goal?.errand?.tag === 'supper:seat';
    const carry = (board, p)=>{
        const plan = board.plans.get(p);
        if (plan?.chain !== chain) return;
        for(let i = plan.at; i < plan.steps.length; i++)plan.steps[i].load = p.load;
    };
    const finish = (board, off)=>{
        for (const d of diners){
            putPlate(board, d, false);
            const p = d.p;
            p.seat = -1;
            if (d.lost || d.state === 'gone') continue;
            d.state = 'gone';
            if (board.plans.get(p)?.chain === chain) {
                if (off) {
                    const home = homeStep(board, p, p.load);
                    reassigning = true;
                    if (home) board.assign(p, {
                        chain,
                        at: 0,
                        steps: [
                            home
                        ]
                    });
                    else board.drop(p);
                    reassigning = false;
                } else p.timer = Math.min(p.timer, 0.3 + rand(p.seed, 'supper-home', held) * 2);
            } else {
                p.party = false;
                if (board.claimedBy(p) === chain) board.unclaim(p);
            }
        }
        for(let i = 0; i < tables.length; i++)putTable(board, i, false);
        putLights(board, false);
        diners = diners.filter((d)=>!d.lost && board.plans.get(d.p)?.chain === chain);
        phase = 'none';
        if (scene) scenesOf(board).end(scene);
        scene = null;
        next = board.now + SUPPER.every + rand(board.seed, 'supper-next', held) * SUPPER.everySpread;
    };
    const hold = (p, pose, seat = -1)=>{
        if (p.pose !== pose) {
            p.pose = pose;
            p.poseTime = 0;
        }
        p.seat = seat;
    };
    const stepDiners = (board, dt)=>{
        for (const d of diners){
            if (d.state === 'gone' || d.lost) continue;
            const p = d.p;
            if (d.state === 'coming') {
                const plan = board.plans.get(p);
                if (plan && plan.chain !== chain) {
                    d.lost = true;
                    d.state = 'gone';
                    p.party = false;
                }
                continue;
            }
            if (!atSeat(board, d)) {
                if (board.plans.get(p)?.chain !== chain) {
                    d.lost = true;
                    d.state = 'gone';
                    p.party = false;
                    p.seat = -1;
                }
                continue;
            }
            const seat = seatSpot(board, d);
            if (d.state === 'setting') {
                d.t += dt;
                p.heading = seat.face;
                if (d.role === 'guest' && !tables[d.table]?.h) {
                    hold(p, 'stand');
                    d.t = 0;
                    continue;
                }
                hold(p, 'tend');
                if (d.t < 1.5) continue;
                if (d.role === 'table') putTable(board, d.table, true);
                else if (d.role === 'guest') putPlate(board, d, true);
                p.load = null;
                carry(board, p);
                d.state = 'seated';
                continue;
            }
            p.heading = seat.face;
            if (phase === 'supper' && board.now - seatedAt > SUPPER.toast && board.now - seatedAt < SUPPER.toast + 3.5) {
                hold(p, 'cheer');
                continue;
            }
            hold(p, 'sit', TABLE.bench);
            const turn = Math.floor((board.now + d.table * 1.7 + (d.side + 1) * 0.9 + (d.along + 1) * 2.3) / 2.2);
            p.bubble = phase === 'supper' && rand(p.seed, 'talk', turn) < 0.18;
        }
    };
    const trouble = (board)=>{
        if (!board.stage || posts.length === 0) return false;
        const c = board.centre(posts[0].cell);
        const d = mischiefOf(board.stage);
        return d.bombs.some((b)=>b.nuke || Math.hypot(b.point[0] - c.x, b.point[2] - c.z) < 12) || d.threats.some((t)=>Math.hypot(t.x - c.x, t.z - c.z) < 10);
    };
    const chain = {
        id: 'supper',
        get phase () {
            return phase;
        },
        get held () {
            return held;
        },
        get diners () {
            return diners;
        },
        get tablesUp () {
            return tablesUp();
        },
        get lanterns () {
            return lights !== null;
        },
        get toasts () {
            return toasts;
        },
        begin,
        sync (board) {
            const was = posts.map((p)=>p.cell).join(',');
            posts = [
                ...board.posts('supper')
            ].filter((p)=>p.role === 'table').sort((a, b)=>Number(a.ref) - Number(b.ref));
            if (phase !== 'none' && posts.map((p)=>p.cell).join(',') !== was) finish(board, true);
        },
        step (dt, time, board) {
            if (seen < 0) {
                seen = board.now;
                next = board.now + SUPPER.first;
            }
            const moving = lastPhase >= 0 && time.phase !== lastPhase;
            lastPhase = time.phase;
            if (time.isNight || time.isDawn) today = false;
            if (phase === 'none') {
                const autumn = board.season.weights.autumn >= SUPPER.autumn && board.weather.rain < 0.05 && board.weather.snow <= 0;
                if (!autumn || posts.length === 0) return;
                let due;
                if (moving) {
                    const left = (partPhases().day.end - time.phase) * loopSeconds();
                    due = time.isDay && !today && left <= SUPPER.startLeft && left > SUPPER.startLeft - 40;
                } else due = (time.isDay || time.isDusk) && board.now >= next;
                if (due && scenesOf(board).may('supper')) {
                    if (begin(board)) today = true;
                    else next = board.now + 30;
                }
                return;
            }
            t += dt;
            if (board.weather.rain > 0.2 || trouble(board)) {
                finish(board, true);
                return;
            }
            stepDiners(board, dt);
            const live = diners.filter((d)=>!d.lost && d.state !== 'gone');
            if (live.length < 2) {
                finish(board, true);
                return;
            }
            if (phase === 'setup') {
                const seated = live.filter((d)=>d.state === 'seated').length;
                if (tablesUp() === tables.length && seated >= live.length * 0.75 && t > 10 || t > SUPPER.setup) {
                    if (tablesUp() === 0) {
                        finish(board, true);
                        return;
                    }
                    if (!lights) putLights(board, true);
                    phase = 'supper';
                    t = 0;
                    seatedAt = board.now;
                }
            } else if (phase === 'supper') {
                if (!toasted && board.now - seatedAt > SUPPER.toast) {
                    toasted = true;
                    toasts++;
                }
                if (t > SUPPER.supper) {
                    phase = 'pack';
                    t = 0;
                    for (const d of live){
                        putPlate(board, d, false);
                        d.p.bubble = false;
                        if (d.role === 'table') putTable(board, d.table, false);
                        if (d.role === 'lamps') putLights(board, false);
                        d.p.load = d.role === 'table' ? 'trestle' : d.role === 'lamps' ? 'lantern-pole' : d.dish;
                        d.p.seat = -1;
                        hold(d.p, 'tend');
                        carry(board, d.p);
                    }
                }
            } else if (phase === 'pack') {
                if (t > 1.6) finish(board, false);
            }
        },
        offer (p, _time, board) {
            if (board.claimedBy(p) === chain && !diners.some((d)=>d.p === p && !d.lost && d.state !== 'gone')) {
                board.unclaim(p);
                p.party = false;
                const home = homeStep(board, p, p.load);
                return home ? {
                    chain,
                    at: 0,
                    steps: [
                        home
                    ]
                } : null;
            }
            return null;
        },
        dispose (board) {
            if (phase !== 'none') finish(board, true);
        }
    };
    return chain;
}
