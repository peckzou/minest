import { phrase } from '../../../core/phrase.js';
import { CELL_H, DIR4, keyX, keyZ, SEA_Y } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { compose, rotationY, translation } from '../../../core/mat4.js';
import { ballMesh, castleMesh, CANVAS_COLOURS, deckchairMesh, hamperMesh, pailMesh, parasolMesh, swimmerMesh, towelMesh, DECKCHAIR } from '../../../parts/people/beach.js';
import { costumeColour, inCostume, isBeachWear, sunHat } from '../../../parts/people/beachwear.js';
import { lookOf } from '../../../parts/people/person.js';
import { BEACH_LOADS } from '../../../parts/people/loads.js';
import { PERSON } from '../../../style/people.js';
import { BEACH, BEACH_COLOURS } from '../../../style/scenes.js';
import { TIME } from '../../../style/time.js';
import { wakeRing } from '../../boats/afloat.js';
import { fxOf } from '../../fx/fx.js';
import { mischiefOf } from '../../mischief/director.js';
import { place } from '../../motion/pose.js';
import { partPhases } from '../../signals.js';
import { DIR_HEADING } from '../board.js';
import { canWork, homeCell, reaches, unbusy } from '../hands.js';
import { scenesOf } from '../scenes.js';
const AT = {
    parasol: [
        -0.16,
        0.02
    ],
    towel: [
        0.06,
        -0.22
    ],
    lieOn: [
        0.13,
        -0.22
    ],
    chair: [
        0.02,
        0.24
    ],
    sitIn: [
        0.05,
        0.24
    ],
    hamper: [
        -0.36,
        0.36
    ],
    sand: [
        -0.22,
        0.4
    ],
    pail: [
        0.38,
        -0.02
    ],
    castle: [
        0.3,
        0.17
    ],
    dig: [
        0.16,
        0.17
    ],
    ball: [
        0.4,
        -0.38
    ],
    ball2: [
        0.4,
        0.4
    ]
};
const SHALLOWS = 0.74;
function loopSeconds() {
    return TIME.day + TIME.dusk + TIME.night + TIME.dawn;
}
export function beachWeather(board) {
    const w = board.weather;
    return board.season.weights.summer >= BEACH.summer && w.rain < 0.05 && w.snow <= 0 && w.cloud <= BEACH.cloud;
}
export function beachChain() {
    let posts = [];
    const days = new Map();
    const next = new Map();
    const bathers = new Map();
    const castles = [];
    const dressed = new Set();
    const orphans = [];
    let begun = 0;
    let seen = -1;
    let lastPhase = -1;
    let moving = false;
    let checkAt = 0;
    let reassigning = false;
    const puff = (board, x, y, z, n = 2, white = false)=>{
        if (!board.stage) return;
        for(let i = 0; i < n; i++){
            const a = i * 2.4 + x * 3;
            fxOf(board.stage).play({
                actor: 'puff',
                variant: white ? 'smoke' : 'dust'
            }, 0.45, (k, m)=>place(x + Math.cos(a) * 0.08, y + 0.03 + k * 0.1, z + Math.sin(a) * 0.08, 0, 0.18 + k * 0.3, 0.18 + k * 0.3, 0.18 + k * 0.3, m), {
                delay: i * 0.05
            });
        }
    };
    const spot = (pi, a, b)=>({
            x: pi.cx + pi.fx * a + pi.rx * b,
            z: pi.cz + pi.fz * a + pi.rz * b
        });
    const seaward = (pi)=>Math.atan2(pi.fx, pi.fz);
    const meshOf = (kind, pi)=>{
        switch(kind){
            case 'parasol':
                return parasolMesh(pi.colour);
            case 'towel':
                return towelMesh(pi.colour + Math.floor(rand(pi.home, 'towel') * 6));
            case 'chair':
                return deckchairMesh(pi.colour);
            case 'hamper':
                return hamperMesh();
            case 'pail':
                return pailMesh(pi.colour % 4);
            case 'ball':
                return ballMesh();
        }
    };
    const carryOf = (kind, pi, rain)=>{
        const c = pi.colour;
        switch(kind){
            case 'parasol':
            case 'towel':
                return rain ? `parasol-open-${c}` : `parasol-${c}`;
            case 'chair':
                return `deckchair-${c}`;
            case 'hamper':
                return 'hamper';
            case 'pail':
                return `pail-${c % 4}`;
            case 'ball':
                return 'beachball';
        }
    };
    const putDown = (board, pi, kind, owner)=>{
        const [a, b] = AT[kind];
        const s = spot(pi, a, b);
        const y = pi.cy + (kind === 'ball' ? 0.06 : 0);
        const yaw = seaward(pi);
        const t = {
            kind,
            x: s.x,
            y,
            z: s.z,
            yaw,
            h: null,
            owner,
            fetcher: null,
            orphaned: 0
        };
        if (board.stage) t.h = board.stage.spawnMesh(meshOf(kind, pi), place(t.x, t.y, t.z, yaw));
        pi.things.push(t);
        puff(board, t.x, pi.cy, t.z, kind === 'parasol' ? 3 : 2);
        return t;
    };
    const pickUp = (board, pi, t)=>{
        t.h?.release();
        t.h = null;
        const i = pi.things.indexOf(t);
        if (i >= 0) pi.things.splice(i, 1);
        const o = orphans.findIndex((x)=>x.thing === t);
        if (o >= 0) orphans.splice(o, 1);
        puff(board, t.x, pi.cy, t.z, 2);
    };
    const dress = (p)=>{
        p.costume = 'bather';
        dressed.add(p);
    };
    const undress = (board, p)=>{
        if (isBeachWear(p.costume)) p.costume = null;
        if (p.load && BEACH_LOADS.includes(p.load)) p.load = null;
        dressed.delete(p);
        const b = bathers.get(p);
        if (b) {
            b.state = 'gone';
            bathers.delete(p);
        }
        p.party = false;
        p.seat = -1;
        if (board.claimedBy(p) === chain) board.unclaim(p);
    };
    const homePlan = (board, p, brisk = false)=>{
        const home = board.homeStep(p, {
            tag: 'beach:home',
            linger: 0.5,
            load: p.load,
            ...brisk ? {
                brisk: true
            } : {},
            done: (q)=>void undress(board, q)
        });
        return home ? {
            chain,
            at: 0,
            steps: [
                home
            ]
        } : null;
    };
    const sendHome = (board, p, brisk = false)=>{
        resetBody(p);
        const plan = homePlan(board, p, brisk);
        reassigning = true;
        if (plan) board.assign(p, plan);
        else board.drop(p);
        reassigning = false;
    };
    const resetBody = (p)=>{
        p.seat = -1;
        p.lift = 0;
        p.drawX = p.drawZ = 0;
        if (p.costume === 'bather-face') p.costume = 'bather';
    };
    const pitchesOf = (beach)=>posts.filter((p)=>p.role === 'pitch' && Number(p.ref) === beach);
    const beachesNow = ()=>[
            ...new Set(posts.filter((p)=>p.role === 'pitch').map((p)=>Number(p.ref)))
        ].sort((a, b)=>a - b);
    const makePitch = (board, post, beach, home, k)=>{
        const c = board.centre(post.cell);
        const [fx, fz] = DIR4[post.dir ?? 0];
        return {
            post,
            beach,
            colour: Math.floor(rand(board.seed, 'parasol', home, begun, k) * CANVAS_COLOURS),
            home,
            fx,
            fz,
            rx: -fz,
            rz: fx,
            cx: c.x,
            cy: c.y,
            cz: c.z,
            bathers: [],
            things: [],
            ball: null
        };
    };
    const begin = (board, beach = beachesNow()[0] ?? 0)=>{
        if (days.has(beach) || !board.nav) return false;
        const pitches = pitchesOf(beach);
        if (pitches.length === 0) return false;
        const target = pitches[0].cell;
        const people = board.crowd.people.filter((p)=>!p.shutIn && p.mode !== 'gone' && !p.leaving);
        const already = [
            ...bathers.values()
        ].filter((b)=>!b.lost).length;
        let room = Math.max(0, Math.floor(people.length * BEACH.share) - already);
        const free = (p)=>!p.shutIn && !p.leaving && p.mode !== 'gone' && unbusy(board, p) && !p.scuffle && !p.load && !p.party && !dressed.has(p) && reaches(board, p, target);
        const houses = new Map();
        for (const p of people){
            if (!free(p)) continue;
            const list = houses.get(p.home) ?? [];
            list.push(p);
            houses.set(p.home, list);
        }
        const far = (home, list)=>{
            const hc = homeCell(board, list[0]);
            return hc === null ? Infinity : board.dist(hc, target);
        };
        const families = [
            ...houses
        ].filter(([home, list])=>list.some(canWork) && far(home, list) <= BEACH.reach).map(([home, list])=>({
                home,
                list,
                score: far(home, list) + rand(board.seed, 'beach-house', home, begun) * 14
            })).sort((a, b)=>a.score - b.score || a.home - b.home);
        const order = [
            ...pitches
        ].sort((a, b)=>rand(board.seed, 'pitch-order', a.cell, begun) - rand(board.seed, 'pitch-order', b.cell, begun));
        const day = {
            beach,
            scene: null,
            pitches: [],
            began: board.now,
            until: Infinity,
            mode: 'on'
        };
        let k = 0;
        for (const post of order){
            const fam = families[k];
            if (!fam || room <= 0) break;
            k++;
            const adults = fam.list.filter(canWork).sort((a, b)=>a.id < b.id ? -1 : 1);
            const kids = fam.list.filter((p)=>p.child).sort((a, b)=>a.id < b.id ? -1 : 1);
            const crew = [
                adults[0],
                ...kids.slice(0, 2),
                ...adults.slice(1)
            ].slice(0, Math.min(3, room));
            const pi = makePitch(board, post, beach, fam.home, k);
            const ballFirst = rand(board.seed, 'ball-first', fam.home, begun) < 0.45;
            let kidsSeen = 0, adultsSeen = 0;
            crew.forEach((p)=>{
                let role;
                if (p.child) role = kidsSeen++ === 0 === ballFirst ? 'ball' : 'pail';
                else role = adultsSeen++ === 0 ? 'parasol' : adultsSeen === 2 ? 'chair' : 'hamper';
                const load = carryOf(role === 'parasol' ? 'parasol' : role, pi, false);
                const b = {
                    p,
                    pitch: pi,
                    role,
                    load,
                    state: 'called',
                    t: 0,
                    stage: 0,
                    calls: 0,
                    act: 'idle',
                    actUntil: 0,
                    to: null,
                    swim: 0,
                    swimmer: null,
                    ringAt: 0,
                    lost: false,
                    hurry: false
                };
                pi.bathers.push(b);
            });
            room -= crew.length;
            day.pitches.push(pi);
        }
        if (day.pitches.length < Math.min(2, pitches.length)) return false;
        const all = day.pitches.flatMap((pi)=>pi.bathers);
        const dist = (b)=>{
            const hc = homeCell(board, b.p);
            return hc === null ? 0 : board.dist(hc, target);
        };
        const byFar = [
            ...all
        ].sort((a, b)=>dist(b) - dist(a) || (a.p.id < b.p.id ? -1 : 1));
        for (const b of all){
            const i = byFar.findIndex((x)=>x.pitch === b.pitch);
            b.calls = board.now + i / Math.max(1, byFar.length) * BEACH.call + rand(b.p.seed, 'beach-call', begun) * 3;
            bathers.set(b.p, b);
            board.claim(b.p, chain);
            b.p.party = true;
        }
        begun++;
        days.set(beach, day);
        const focus = ()=>{
            const ps = day.pitches;
            if (ps.length === 0) return null;
            return {
                x: ps.reduce((n, p)=>n + p.cx, 0) / ps.length,
                y: ps[0].cy,
                z: ps.reduce((n, p)=>n + p.cz, 0) / ps.length
            };
        };
        day.scene = scenesOf(board).begin({
            kind: 'beach',
            title: phrase('A beach day on the shore'),
            big: true,
            focus,
            noteworthy: ()=>day.pitches.filter((pi)=>pi.things.some((t)=>t.kind === 'parasol')).length >= Math.min(2, day.pitches.length),
            gathering: ()=>false
        });
        return true;
    };
    const batherPlan = (board, b)=>{
        const p = b.p, pi = b.pitch;
        const steps = [];
        if (p.mode === 'home') dress(p);
        else {
            const change = board.homeStep(p, {
                tag: 'beach:dress',
                linger: 1.2 + rand(p.seed, 'beach-dress', begun) * 2,
                done: (q)=>void dress(q)
            });
            if (!change) return null;
            steps.push(change);
        }
        const [a, bb] = b.role === 'parasol' ? [
            -0.14,
            0.06
        ] : b.role === 'chair' ? [
            0.08,
            0.23
        ] : b.role === 'hamper' ? [
            -0.2,
            0.3
        ] : b.role === 'pail' ? AT.dig : [
            0.18,
            -0.3
        ];
        const s = spot(pi, a, bb);
        const thing = b.role === 'parasol' ? AT.parasol : AT[b.role];
        const t = spot(pi, thing[0], thing[1]);
        const face = Math.atan2(t.x - s.x, t.z - s.z);
        steps.push(board.stepAt(pi.post.cell, {
            spot: s,
            face,
            pose: 'tend',
            linger: 1e6,
            load: b.load,
            tag: 'beach:stay',
            done: (q)=>{
                const me = bathers.get(q);
                if (me && me.state === 'coming') {
                    me.state = 'setup';
                    me.t = 0;
                    me.stage = 0;
                }
            }
        }));
        const home = board.homeStep(p, {
            tag: 'beach:home',
            linger: 0.5,
            load: null,
            done: (q)=>void undress(board, q)
        });
        if (!home) return null;
        steps.push(home);
        return {
            chain,
            at: 0,
            steps,
            fail: (q)=>{
                if (reassigning) return;
                lose(board, q);
            }
        };
    };
    const lose = (board, p)=>{
        const b = bathers.get(p);
        if (!b) return;
        b.lost = true;
        b.state = 'gone';
        endSwim(board, b, true);
        resetBody(p);
        for (const t of b.pitch.things)if (t.owner === b) orphan(b.pitch, t, board);
        if (b.pitch.ball && (b.pitch.ball.from === b || b.pitch.ball.to === b)) dropBall(board, b.pitch);
        bathers.delete(p);
    };
    const orphan = (pi, t, board)=>{
        t.owner = null;
        t.orphaned = board.now;
        if (!orphans.some((o)=>o.thing === t)) orphans.push({
            pitch: pi,
            thing: t
        });
    };
    const carry = (board, p)=>{
        const plan = board.plans.get(p);
        if (plan?.chain !== chain) return;
        for(let i = plan.at; i < plan.steps.length; i++)plan.steps[i].load = p.load;
    };
    const release = (board, b)=>{
        const p = b.p;
        resetBody(p);
        if (b.hurry) p.costume = 'bather-towel';
        carry(board, p);
        const plan = board.plans.get(p);
        if (plan?.chain === chain && b.hurry) for(let i = plan.at; i < plan.steps.length; i++)plan.steps[i] = {
            ...plan.steps[i],
            brisk: true
        };
        b.state = 'gone';
        p.timer = Math.min(p.timer, 0.2 + (b.hurry ? 0 : rand(p.seed, 'beach-go', begun) * 1.5));
    };
    const atHold = (board, b)=>b.p.mode === 'linger' && b.p.goal?.errand?.tag === 'beach:stay' && board.plans.get(b.p)?.chain === chain;
    const goTo = (b, a, bb, face)=>{
        const s = spot(b.pitch, a, bb);
        b.to = {
            x: s.x,
            z: s.z,
            face
        };
    };
    const walkOn = (b, dt)=>{
        const p = b.p, to = b.to;
        if (!to) return true;
        const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
        const pace = (b.hurry ? 0.75 : 0.36) * (p.child ? 1.2 : 1);
        p.seat = -1;
        p.lift = 0;
        p.drawX = p.drawZ = 0;
        if (d < 1e-3) {
            p.heading = to.face;
            b.to = null;
            return true;
        }
        const k = Math.min(d, pace * dt);
        p.x += dx / d * k;
        p.z += dz / d * k;
        const cell = p.cell, cx = keyX(cell), cz = keyZ(cell);
        p.x = Math.max(cx + 0.02, Math.min(cx + 0.98, p.x));
        p.z = Math.max(cz + 0.02, Math.min(cz + 0.98, p.z));
        p.heading = Math.atan2(dx, dz);
        p.pose = p.child || b.hurry ? 'run' : 'walk';
        p.stride += k * PERSON.stepsPerCell * 0.5 / (p.child ? 0.8 : 1);
        return false;
    };
    const hold = (b, pose)=>{
        if (b.p.pose !== pose) {
            b.p.pose = pose;
            b.p.poseTime = 0;
        }
    };
    const thingOf = (pi, kind)=>pi.things.find((t)=>t.kind === kind);
    const busyWith = (pi, act, not)=>pi.bathers.some((o)=>o !== not && o.state === 'stay' && o.act === act);
    const castleAt = (pi)=>{
        const s = spot(pi, AT.castle[0], AT.castle[1]);
        return castles.find((c)=>Math.hypot(c.x - s.x, c.z - s.z) < 0.2);
    };
    const choose = (board, b)=>{
        const p = b.p, pi = b.pitch;
        const r = rand(p.seed, 'beach-act', begun, Math.floor(board.now * 3));
        const options = [];
        const swimmer = inCostume(lookOf(p.look, p.child), p.id);
        if (p.child) {
            if (thingOf(pi, 'pail') && !busyWith(pi, 'dig', b)) options.push([
                'dig',
                4
            ]);
            options.push([
                'paddle',
                2.5
            ]);
            if (thingOf(pi, 'ball') && pi.bathers.some((o)=>o !== b && o.state === 'stay' && o.act !== 'swim' && o.act !== 'ball')) options.push([
                'ball',
                3
            ]);
            options.push([
                'sit',
                0.6
            ]);
        } else {
            if (thingOf(pi, 'towel') && !busyWith(pi, 'lie', b) && !busyWith(pi, 'sleep', b)) options.push([
                'lie',
                3
            ], [
                'sleep',
                1.6
            ]);
            if (thingOf(pi, 'chair') && !busyWith(pi, 'lounge', b) && !busyWith(pi, 'read', b)) options.push([
                'lounge',
                2.5
            ], [
                'read',
                2
            ]);
            options.push([
                'paddle',
                1.2
            ], [
                'look',
                0.6
            ], [
                'sit',
                0.8
            ]);
            if (swimmer) options.push([
                'swim',
                1.4
            ]);
            if (thingOf(pi, 'ball') && pi.bathers.some((o)=>o !== b && o.p.child && o.state === 'stay' && o.act !== 'swim' && o.act !== 'ball')) options.push([
                'ball',
                1
            ]);
        }
        const list = options.filter(([a])=>a !== b.act || options.length === 1);
        const total = list.reduce((n, [, w])=>n + w, 0);
        let x = r * total;
        let act = list[0]?.[0] ?? 'look';
        for (const [a, w] of list){
            x -= w;
            if (x <= 0) {
                act = a;
                break;
            }
        }
        start(board, b, act);
    };
    const start = (board, b, act)=>{
        const p = b.p, pi = b.pitch;
        if (p.costume === 'bather-face') p.costume = 'bather';
        b.act = act;
        b.actUntil = board.now + BEACH.act * (1 + rand(p.seed, 'beach-long', begun, Math.floor(board.now)));
        const sea = seaward(pi);
        const land = sea + Math.PI;
        switch(act){
            case 'lie':
            case 'sleep':
                goTo(b, AT.lieOn[0], AT.lieOn[1], sea);
                break;
            case 'lounge':
            case 'read':
                goTo(b, AT.sitIn[0], AT.sitIn[1], sea);
                break;
            case 'sit':
                goTo(b, AT.sand[0] + (p.child ? 0.3 : 0), AT.sand[1] - (p.child ? 0.5 : 0), sea);
                break;
            case 'paddle':
                goTo(b, 0.45, (rand(p.seed, 'paddle', begun, Math.floor(board.now)) - 0.5) * 0.6, sea);
                b.swim = 0;
                break;
            case 'look':
                goTo(b, 0.38, (rand(p.seed, 'look-at', begun, Math.floor(board.now)) - 0.5) * 0.5, sea);
                break;
            case 'swim':
                goTo(b, 0.45, (rand(p.seed, 'swim-at', begun, Math.floor(board.now)) - 0.5) * 0.4, sea);
                b.swim = 0;
                b.actUntil = Infinity;
                break;
            case 'dig':
                {
                    goTo(b, AT.dig[0], AT.dig[1], sea);
                    break;
                }
            case 'ball':
                {
                    const partner = pi.bathers.find((o)=>o !== b && o.state === 'stay' && o.act !== 'swim' && o.act !== 'ball' && !o.to);
                    if (!partner || !thingOf(pi, 'ball')) {
                        start(board, b, 'paddle');
                        return;
                    }
                    partner.act = 'ball';
                    partner.actUntil = b.actUntil;
                    if (partner.p.costume === 'bather-face') partner.p.costume = 'bather';
                    const s1 = spot(pi, AT.ball[0], AT.ball[1]), s2 = spot(pi, AT.ball2[0], AT.ball2[1]);
                    b.to = {
                        x: s1.x,
                        z: s1.z,
                        face: Math.atan2(s2.x - s1.x, s2.z - s1.z)
                    };
                    partner.to = {
                        x: s2.x,
                        z: s2.z,
                        face: Math.atan2(s1.x - s2.x, s1.z - s2.z)
                    };
                    const ball = thingOf(pi, 'ball');
                    ball.h?.setVisible(false);
                    pi.ball = {
                        from: b,
                        to: partner,
                        t: -1.2,
                        h: ball.h
                    };
                    break;
                }
            default:
                goTo(b, AT.sand[0], AT.sand[1], land);
        }
    };
    const dropBall = (board, pi)=>{
        const g = pi.ball;
        if (!g) return;
        pi.ball = null;
        const ball = thingOf(pi, 'ball');
        if (!ball) return;
        const holder = g.t >= 0 && g.t < 1 ? g.to : g.from;
        ball.x = holder.p.x + Math.sin(holder.p.heading) * 0.08;
        ball.z = holder.p.z + Math.cos(holder.p.heading) * 0.08;
        const cx = keyX(pi.post.cell), cz = keyZ(pi.post.cell);
        ball.x = Math.max(cx + 0.08, Math.min(cx + 0.92, ball.x));
        ball.z = Math.max(cz + 0.08, Math.min(cz + 0.92, ball.z));
        ball.y = pi.cy + 0.06;
        ball.h?.setMatrix(place(ball.x, ball.y, ball.z, 0));
        ball.h?.setVisible(true);
        for (const b of [
            g.from,
            g.to
        ])if (b.act === 'ball') b.actUntil = Math.min(b.actUntil, board.now);
    };
    const stepBall = (board, pi, dt)=>{
        const g = pi.ball;
        if (!g) return;
        const { from, to } = g;
        if (from.state !== 'stay' || to.state !== 'stay' || from.act !== 'ball' || to.act !== 'ball' || board.now > from.actUntil) {
            dropBall(board, pi);
            return;
        }
        if (from.to || to.to) {
            g.h?.setVisible(true);
            g.h?.setMatrix(place(from.p.x + Math.sin(from.p.heading) * 0.06, from.p.y + 0.24, from.p.z + Math.cos(from.p.heading) * 0.06, 0));
            return;
        }
        g.t += dt / 0.95;
        if (g.t < 0) {
            hold(from, 'ready');
            hold(to, 'ready');
            g.h?.setMatrix(place(from.p.x + Math.sin(from.p.heading) * 0.06, from.p.y + 0.26, from.p.z + Math.cos(from.p.heading) * 0.06, 0));
            if (g.t + dt / 0.95 >= 0) {
                from.p.pose = 'shoot';
                from.p.poseTime = 0;
            }
            return;
        }
        const k = Math.min(1, g.t);
        const x0 = from.p.x + Math.sin(from.p.heading) * 0.06, z0 = from.p.z + Math.cos(from.p.heading) * 0.06;
        const x1 = to.p.x + Math.sin(to.p.heading) * 0.06, z1 = to.p.z + Math.cos(to.p.heading) * 0.06;
        const y = from.p.y + 0.3 + Math.sin(k * Math.PI) * 0.55;
        g.h?.setVisible(true);
        g.h?.setMatrix(place(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, k * 7));
        if (k >= 1) {
            to.p.pose = 'pass';
            to.p.poseTime = 0;
            pi.ball = {
                from: to,
                to: from,
                t: -0.7 - rand(board.seed, 'ball-hold', Math.floor(board.now * 2)) * 0.6,
                h: g.h
            };
            if (from.p.pose === 'shoot') hold(from, 'ready');
        }
    };
    const wade = (b, out, down)=>{
        const p = b.p, pi = b.pitch;
        const was = Math.hypot(p.drawX ?? 0, p.drawZ ?? 0);
        p.drawX = pi.fx * out;
        p.drawZ = pi.fz * out;
        p.lift = -down * Math.max(0, p.y - SEA_Y);
        const moved = Math.abs(out - was) > 1e-4;
        if (moved) {
            p.pose = p.child ? 'run' : 'walk';
            p.stride += Math.abs(out - was) * PERSON.stepsPerCell * 0.5 / (p.child ? 0.8 : 1);
            p.heading = out > was ? seaward(pi) : seaward(pi) + Math.PI;
        }
        return !moved;
    };
    const ashore = (b, dt)=>{
        const p = b.p;
        const was = Math.hypot(p.drawX ?? 0, p.drawZ ?? 0);
        if (was < 1e-4) {
            p.drawX = p.drawZ = 0;
            return true;
        }
        const out = Math.max(0, was - dt * 0.4);
        wade(b, out, out / Math.max(1e-3, SHALLOWS - 0.45) * 0.97);
        if (out <= 0) {
            p.drawX = p.drawZ = 0;
            p.lift = 0;
            return true;
        }
        return false;
    };
    const stepSwim = (board, b, dt)=>{
        const p = b.p, pi = b.pitch;
        const total = b.hurry ? 6 : BEACH.swim;
        const wadeT = 2.2 / total;
        b.swim += dt / total;
        const s = b.swim;
        const deep = SHALLOWS - 0.45 + 0.22;
        if (s < wadeT) {
            const k = s / wadeT;
            wade(b, k * deep, k * 1.6);
            return;
        }
        if (s < 1 - wadeT) {
            p.visible = false;
            if (!b.swimmer && board.stage) {
                const look = lookOf(p.look, p.child);
                const cap = sunHat(look, p.id) ? null : BEACH_COLOURS.hats[0];
                b.swimmer = [
                    0,
                    1
                ].map((k)=>board.stage.spawnMesh(swimmerMesh(look.skin, look.hair, costumeColour(p.id), cap, k), place(0, -50, 0, 0)));
            }
            const k = (s - wadeT) / (1 - 2 * wadeT);
            const out = BEACH.swimOut * Math.sin(Math.min(1, k) * Math.PI);
            const back = k > 0.5;
            const x = p.x + pi.fx * (0.45 + deep - 0.45 + out), z = p.z + pi.fz * (deep + out);
            const yaw = seaward(pi) + (back ? Math.PI : 0);
            const stroke = Math.floor(board.now * 2.4 + p.rank * 5) % 2;
            const sc = lookOf(p.look, p.child).scale / 1.1;
            b.swimmer?.forEach((h, i)=>{
                h.setVisible(i === stroke);
                if (i === stroke) h.setMatrix(compose(translation(x, SEA_Y - 0.01, z), rotationY(yaw), [
                    sc,
                    0,
                    0,
                    0,
                    0,
                    sc,
                    0,
                    0,
                    0,
                    0,
                    sc,
                    0,
                    0,
                    0,
                    0,
                    1
                ]));
            });
            if (board.now >= b.ringAt && board.stage) {
                b.ringAt = board.now + 0.85;
                wakeRing(board.stage, x, z, 0.1, 2.2, 1.1);
            }
            return;
        }
        endSwim(board, b, false);
        p.visible = true;
        if (s < 1) {
            const k = (1 - s) / wadeT;
            wade(b, k * deep, k * 1.6);
            return;
        }
        p.drawX = p.drawZ = 0;
        p.lift = 0;
        b.actUntil = board.now;
    };
    const endSwim = (_board, b, now)=>{
        if (b.swimmer) for (const h of b.swimmer)h.release();
        b.swimmer = null;
        if (now) {
            b.p.visible = true;
            b.p.drawX = b.p.drawZ = 0;
            b.p.lift = 0;
        }
    };
    const stepDig = (board, b, dt)=>{
        const pi = b.pitch;
        let c = castleAt(pi);
        if (!c) {
            const s = spot(pi, AT.castle[0], AT.castle[1]);
            c = {
                x: s.x,
                y: pi.cy,
                z: s.z,
                stage: 1,
                h: null,
                dug: 0,
                left: Infinity,
                slumped: Infinity,
                pitch: pi,
                lasts: BEACH.castle * (1 + rand(board.seed, 'castle', Math.round(s.x * 10), Math.round(s.z * 10), begun))
            };
            castles.push(c);
            drawCastle(board, c, true);
        }
        c.pitch = pi;
        c.left = Infinity;
        if (c.stage === -1) {
            c.stage = 1;
            c.slumped = Infinity;
            drawCastle(board, c, true);
        }
        c.dug += dt;
        if (c.dug > 9 && c.stage < 4) {
            c.dug = 0;
            c.stage = c.stage + 1;
            drawCastle(board, c, true);
        }
    };
    const drawCastle = (board, c, poof)=>{
        c.h?.release();
        c.h = board.stage ? board.stage.spawnMesh(castleMesh(c.stage), place(c.x, c.y, c.z, c.pitch ? seaward(c.pitch) : 0)) : null;
        if (poof) puff(board, c.x, c.y, c.z, 1);
    };
    const stepCastles = (board)=>{
        const wet = board.weather.rain > BEACH.castleRain;
        for(let i = castles.length - 1; i >= 0; i--){
            const c = castles[i];
            const building = c.pitch?.bathers.some((b)=>b.state === 'stay' && b.act === 'dig') ?? false;
            if (building) continue;
            if (c.left === Infinity) c.left = board.now;
            const age = board.now - c.left;
            if (c.stage !== -1 && (age > c.lasts || wet && age > 8)) {
                c.stage = -1;
                c.slumped = board.now;
                drawCastle(board, c, true);
            } else if (c.stage === -1 && board.now - c.slumped > (wet ? 30 : 60)) {
                puff(board, c.x, c.y, c.z, 3);
                c.h?.release();
                castles.splice(i, 1);
            }
        }
    };
    const doAct = (board, b, dt)=>{
        const p = b.p;
        switch(b.act){
            case 'lie':
                hold(b, 'lie');
                break;
            case 'sleep':
                hold(b, 'lie');
                p.costume = 'bather-face';
                break;
            case 'lounge':
            case 'read':
                hold(b, b.act);
                p.seat = DECKCHAIR.seat;
                break;
            case 'sit':
                hold(b, 'sit');
                p.seat = 0;
                break;
            case 'paddle':
                {
                    b.swim = Math.min(1, b.swim + dt / 1.2);
                    if (wade(b, b.swim * (SHALLOWS - 0.45), b.swim * 0.97)) hold(b, 'splash');
                    if (b.swim >= 1 && board.now >= b.ringAt && board.stage) {
                        b.ringAt = board.now + 0.9 + rand(p.seed, 'splash', Math.floor(board.now)) * 0.6;
                        const x = p.x + (p.drawX ?? 0) + Math.sin(p.heading) * 0.08, z = p.z + (p.drawZ ?? 0) + Math.cos(p.heading) * 0.08;
                        wakeRing(board.stage, x, z, 0.06, 2.4, 0.9);
                        puff(board, x, SEA_Y, z, 1, true);
                    }
                    break;
                }
            case 'look':
                hold(b, 'look');
                break;
            case 'dig':
                hold(b, 'dig');
                stepDig(board, b, dt);
                break;
            case 'swim':
                stepSwim(board, b, dt);
                break;
            case 'ball':
                if (p.pose !== 'shoot' && p.pose !== 'pass' && p.pose !== 'ready') hold(b, 'ready');
                else if (p.poseTime > 0.7) hold(b, 'ready');
                break;
            default:
                hold(b, 'stand');
        }
    };
    const stepSetup = (board, b, dt)=>{
        const p = b.p, pi = b.pitch;
        b.t += dt;
        if (b.stage === 0) {
            hold(b, 'tend');
            if (b.t < 1.5) return;
            const kind = b.role === 'parasol' ? 'parasol' : b.role;
            putDown(board, pi, kind, b);
            p.load = null;
            carry(board, p);
            if (b.role === 'parasol') {
                b.stage = 1;
                b.t = 0;
                goTo(b, 0.06, -0.02, seaward(pi) - Math.PI / 2);
                return;
            }
            b.state = 'stay';
            b.actUntil = board.now;
            return;
        }
        if (b.to && !walkOn(b, dt)) return;
        hold(b, 'tend');
        if (b.t < 1.6) return;
        putDown(board, pi, 'towel', b);
        b.state = 'stay';
        b.actUntil = board.now;
    };
    const stepPack = (board, b, dt)=>{
        const p = b.p, pi = b.pitch;
        if (b.act === 'swim' && b.swim < 1) {
            stepSwim(board, b, b.hurry ? dt * 3 : dt);
            return;
        }
        if (!b.hurry && b.stage === 0 && b.t < 0 && b.act !== 'idle') {
            b.t += dt;
            if (b.to) walkOn(b, dt);
            else doAct(board, b, dt);
            return;
        }
        if ((p.drawX || p.drawZ) && !ashore(b, dt * 2)) return;
        endSwim(board, b, true);
        if (b.act !== 'idle') {
            b.act = 'idle';
            b.to = null;
            p.seat = -1;
            if (p.costume === 'bather-face') p.costume = 'bather';
        }
        const mine = pi.things.filter((t)=>t.owner === b).sort((x, y)=>order(x.kind) - order(y.kind));
        const t = mine[0];
        if (!t && !b.hurry && p.load && pi.bathers.some((o)=>o !== b && o.state === 'pack' && pi.things.some((x)=>x.owner === o))) {
            hold(b, 'stand');
            p.heading = seaward(pi);
            return;
        }
        if (!t) {
            const spare = !p.load ? pi.things.find((x)=>x.owner === null && !x.fetcher) : undefined;
            if (spare) {
                spare.owner = b;
                const o = orphans.findIndex((x)=>x.thing === spare);
                if (o >= 0) orphans.splice(o, 1);
                return;
            }
            release(board, b);
            return;
        }
        if (!b.to && b.stage !== 9) {
            const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || 1;
            const s = {
                x: t.x + dx / d * 0.16,
                z: t.z + dz / d * 0.16
            };
            const cx = keyX(pi.post.cell), cz = keyZ(pi.post.cell);
            b.to = {
                x: Math.max(cx + 0.04, Math.min(cx + 0.96, s.x)),
                z: Math.max(cz + 0.04, Math.min(cz + 0.96, s.z)),
                face: Math.atan2(t.x - s.x, t.z - s.z)
            };
            b.stage = 9;
            b.t = 0;
        }
        if (b.to && !walkOn(b, dt)) return;
        b.t += dt;
        const takes = b.hurry ? 0.5 : t.kind === 'towel' ? 2.4 : t.kind === 'chair' ? 2.2 : t.kind === 'parasol' ? 2.8 : 1.3;
        hold(b, b.hurry ? 'tend' : t.kind === 'towel' ? 'dust' : t.kind === 'parasol' && b.t < 1.1 ? 'wave' : 'tend');
        if (b.t < takes) return;
        pickUp(board, pi, t);
        if (t.kind !== 'towel') p.load = carryOf(t.kind, pi, b.hurry);
        b.stage = 0;
        b.t = 0;
    };
    const order = (k)=>k === 'towel' ? 0 : k === 'parasol' ? 3 : k === 'chair' ? 1 : 2;
    const packUp = (board, day, hurry)=>{
        if (day.mode !== 'on' && !(hurry && day.mode === 'pack')) return;
        day.mode = hurry ? 'dash' : 'pack';
        for (const pi of day.pitches){
            dropBall(board, pi);
            for (const b of pi.bathers){
                if (b.lost || b.state === 'gone') continue;
                b.hurry = hurry;
                if (b.state === 'stay' || b.state === 'setup') {
                    b.state = 'pack';
                    b.stage = 0;
                    b.t = hurry ? 0 : -(2 + rand(b.p.seed, 'beach-pack', begun) * 12);
                    if (hurry) b.to = null;
                } else if (b.state === 'called' || b.state === 'coming') {
                    b.state = 'gone';
                    if (b.p.party && board.plans.get(b.p)?.chain === chain) {
                        if (hurry && dressed.has(b.p)) b.p.costume = 'bather-towel';
                        sendHome(board, b.p, hurry);
                    } else if (!dressed.has(b.p)) undress(board, b.p);
                }
            }
        }
    };
    const close = (board, day)=>{
        days.delete(day.beach);
        if (day.scene) scenesOf(board).end(day.scene);
        for (const pi of day.pitches){
            for (const t of [
                ...pi.things
            ])if (t.owner && t.owner.lost) orphan(pi, t, board);
            for (const t of pi.things)if (!orphans.some((o)=>o.thing === t)) orphan(pi, t, board);
        }
        next.set(day.beach, board.now + BEACH.every + rand(board.seed, 'beach-next', day.beach, begun) * BEACH.everySpread);
    };
    const trouble = (board, day)=>{
        if (!board.stage || day.pitches.length === 0) return false;
        const d = mischiefOf(board.stage);
        const x = day.pitches[0].cx, z = day.pitches[0].cz;
        for (const b of d.bombs)if (b.nuke || Math.hypot(b.point[0] - x, b.point[2] - z) < 12) return true;
        if (d.threats.some((t)=>Math.hypot(t.x - x, t.z - z) < 10)) return true;
        return false;
    };
    const fetchPlan = (board, p)=>{
        if (p.load || p.party || p.child || board.claimedBy(p)) return null;
        for (const o of orphans){
            const t = o.thing;
            if (t.fetcher || !o.pitch.things.includes(t)) continue;
            const mine = p.home === o.pitch.home;
            if (!mine && board.now - t.orphaned < 60) continue;
            if (!reaches(board, p, o.pitch.post.cell) || board.dist(p.cell, o.pitch.post.cell) > (mine ? 60 : 24)) continue;
            const pi = o.pitch;
            const dx = pi.cx - t.x, dz = pi.cz - t.z, d = Math.hypot(dx, dz) || 1;
            const s = {
                x: t.x + dx / d * 0.14,
                z: t.z + dz / d * 0.14
            };
            const home = board.homeStep(p, {
                tag: 'beach:fetched',
                linger: 0.5,
                load: null,
                done: (q)=>void (q.load = null)
            });
            if (!home) continue;
            t.fetcher = p;
            return {
                chain,
                at: 0,
                steps: [
                    board.stepAt(pi.post.cell, {
                        spot: s,
                        face: Math.atan2(t.x - s.x, t.z - s.z),
                        pose: 'tend',
                        linger: 1.4,
                        tag: 'beach:fetch',
                        done: (q)=>{
                            if (!pi.things.includes(t)) return false;
                            pickUp(board, pi, t);
                            q.load = carryOf(t.kind, pi, false);
                            home.load = q.load;
                            return true;
                        }
                    }),
                    home
                ],
                fail: ()=>void (t.fetcher = null)
            };
        }
        return null;
    };
    const chain = {
        id: 'beach',
        get days () {
            return begun;
        },
        get on () {
            return [
                ...days.values()
            ];
        },
        get bathers () {
            return [
                ...bathers.values()
            ];
        },
        get castles () {
            return castles;
        },
        get things () {
            return [
                ...days.values()
            ].reduce((n, d)=>n + d.pitches.reduce((m, pi)=>m + pi.things.length, 0), 0) + orphans.filter((o)=>![
                    ...days.values()
                ].some((d)=>d.pitches.includes(o.pitch))).length;
        },
        begin,
        packUp (board) {
            for (const day of days.values())packUp(board, day, false);
        },
        sync (board) {
            posts = board.posts('beach');
            const live = new Set(posts.filter((p)=>p.role === 'pitch').map((p)=>p.cell));
            const drop = (pi)=>{
                for (const t of [
                    ...pi.things
                ])pickUp(board, pi, t);
                pi.ball = null;
                for (const b of pi.bathers){
                    if (b.state === 'gone' || b.lost) continue;
                    endSwim(board, b, true);
                    b.state = 'gone';
                    if (board.plans.get(b.p)?.chain === chain) sendHome(board, b.p);
                    else undress(board, b.p);
                }
            };
            for (const day of [
                ...days.values()
            ]){
                const kept = day.pitches.filter((pi)=>live.has(pi.post.cell));
                for (const pi of day.pitches)if (!kept.includes(pi)) drop(pi);
                day.pitches = kept;
                if (kept.length === 0) close(board, day);
            }
            for (const o of [
                ...orphans
            ])if (!live.has(o.pitch.post.cell)) drop(o.pitch);
            for(let i = castles.length - 1; i >= 0; i--){
                const c = castles[i];
                const cell = c.pitch?.post.cell;
                if (cell !== undefined && live.has(cell)) continue;
                puff(board, c.x, c.y, c.z, 2);
                c.h?.release();
                castles.splice(i, 1);
            }
        },
        step (dt, time, board) {
            if (seen < 0) {
                seen = board.now;
                for (const b of beachesNow())next.set(b, seen + BEACH.first + rand(board.seed, 'beach-first', b) * BEACH.firstSpread + b * 25);
            }
            moving = lastPhase >= 0 && time.phase !== lastPhase;
            lastPhase = time.phase;
            for (const p of [
                ...dressed
            ]){
                const b = bathers.get(p);
                if (b && !b.lost && b.state !== 'gone') continue;
                if (p.mode === 'home') undress(board, p);
            }
            stepCastles(board);
            const dayLeft = moving ? (partPhases().day.end - time.phase) * loopSeconds() : Infinity;
            if (time.isDay && beachWeather(board) && dayLeft > BEACH.needs) {
                for (const b of beachesNow()){
                    if (days.has(b) || board.now < (next.get(b) ?? Infinity)) continue;
                    if (!scenesOf(board).may('beach')) break;
                    if (!begin(board, b)) next.set(b, board.now + 30);
                    break;
                }
            }
            const check = board.now >= checkAt;
            if (check) checkAt = board.now + 0.5;
            for (const day of [
                ...days.values()
            ]){
                const rain = board.weather.rain > BEACH.rain || board.weather.snow > 0.05;
                if (day.mode !== 'dash' && (rain || check && trouble(board, day))) packUp(board, day, true);
                else if (day.mode === 'on' && (!time.isDay || dayLeft < BEACH.packAt || board.now > day.until)) packUp(board, day, false);
                let waiting = 0, everybody = 0;
                for (const pi of day.pitches){
                    for (const b of pi.bathers){
                        if (b.lost) continue;
                        everybody++;
                        const p = b.p;
                        if (b.state === 'called') {
                            if (board.now >= b.calls) {
                                b.state = 'coming';
                                board.crowd.rethink(p);
                            }
                            waiting++;
                            continue;
                        }
                        if (b.state === 'coming') {
                            waiting++;
                            const plan = board.plans.get(p);
                            if (plan && plan.chain !== chain) lose(board, p);
                            continue;
                        }
                        if (b.state === 'gone') continue;
                        if (!atHold(board, b)) {
                            if (board.plans.get(p)?.chain !== chain) lose(board, p);
                            continue;
                        }
                        if (b.state === 'setup') {
                            waiting++;
                            stepSetup(board, b, dt);
                        } else if (b.state === 'pack') stepPack(board, b, dt);
                        else if (b.state === 'stay') {
                            const due = board.now >= b.actUntil && !b.to && (b.act !== 'ball' || !pi.ball) && (b.act !== 'swim' || b.swim >= 1);
                            if (due && (p.drawX || p.drawZ) && !ashore(b, dt)) continue;
                            if (due) choose(board, b);
                            if (b.to) walkOn(b, dt);
                            else doAct(board, b, dt);
                        }
                    }
                    stepBall(board, pi, dt);
                }
                if (day.mode === 'on' && day.until === Infinity && everybody > 0 && (waiting === 0 || board.now > day.began + BEACH.call + 90)) day.until = board.now + BEACH.stay + rand(board.seed, 'beach-stay', begun) * BEACH.staySpread;
                if (day.pitches.every((pi)=>pi.bathers.every((b)=>b.lost || b.state === 'gone'))) close(board, day);
            }
            for (const o of [
                ...orphans
            ]){
                if (o.thing.fetcher || board.now - o.thing.orphaned < 240) continue;
                if ([
                    ...days.values()
                ].some((d)=>d.pitches.includes(o.pitch) && d.mode === 'on')) continue;
                pickUp(board, o.pitch, o.thing);
            }
        },
        offer (p, _time, board) {
            const b = bathers.get(p);
            if (!b || b.lost) {
                if (dressed.has(p)) return p.mode === 'home' ? (undress(board, p), null) : homePlan(board, p);
                return board.claimedBy(p) ? null : fetchPlan(board, p);
            }
            if (b.state !== 'coming') return null;
            const plan = batherPlan(board, b);
            if (!plan) lose(board, p);
            return plan;
        },
        keeps: ()=>false,
        dispose (board) {
            for (const day of [
                ...days.values()
            ]){
                for (const pi of day.pitches){
                    for (const t of pi.things)t.h?.release();
                    pi.things = [];
                    for (const b of pi.bathers)endSwim(board, b, true);
                }
                if (day.scene) scenesOf(board).end(day.scene);
            }
            days.clear();
            for (const o of orphans)o.thing.h?.release();
            orphans.length = 0;
            for (const c of castles)c.h?.release();
            castles.length = 0;
        }
    };
    return chain;
}
export const BEACH_LAYOUT = AT;
export const floorOf = (cell)=>(cell >> 12) * CELL_H;
void DIR_HEADING;
