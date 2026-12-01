import { CELL_H, key, keyY, SIZE_X, SIZE_Z } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { ballMesh } from '../../../parts/field/balls.js';
import { courtLocal, courtPoint, fieldCourtOf } from '../../../rules/roles/field.lib.js';
import { GAME } from '../../../style/field.js';
import { fxOf } from '../../fx/fx.js';
import { place } from '../../motion/pose.js';
import { makeBall, stepBall } from '../../field/kit.js';
import { SPORTS } from '../../field/sports.js';
import { homeCell, reaches } from '../hands.js';
const RADIUS = {
    basketball: GAME.basketball,
    tennis: GAME.tennisBall,
    football: GAME.football,
    bowl: GAME.bowl,
    'bowl-b': GAME.bowl,
    jack: GAME.bowl * 0.55,
    boule: GAME.bowl * 0.9,
    'croquet-a': GAME.bowl,
    'croquet-b': GAME.bowl,
    'croquet-c': GAME.bowl,
    'croquet-d': GAME.bowl
};
const BALL_OF = {
    'basketball-court': 'basketball',
    'tennis-court': 'tennis',
    'football-pitch': 'football',
    'kickabout-green': 'football',
    'bowling-green': 'jack',
    'boules-court': 'jack',
    'croquet-lawn': 'croquet-a'
};
const NAV_PLAY = 25;
export function fieldChain() {
    let venues = [];
    const meshes = new Map();
    let calling = false;
    let aloft = new Set();
    let swept = 0;
    const meshOf = (k)=>{
        let m = meshes.get(k);
        if (!m) meshes.set(k, m = ballMesh(k, RADIUS[k]));
        return m;
    };
    const playing = (v, p)=>v.roster.some((s)=>s.p === p);
    const anywhere = (p)=>venues.find((v)=>playing(v, p) || v.watchers.has(p));
    const isMine = (p, board)=>board.plans.get(p)?.chain === chain || p.mode === 'linger' && (p.goal?.errand?.tag ?? '').startsWith('field:') && p.goal?.errand?.tag !== 'field:home' && p.goal?.errand?.tag !== 'field:inn';
    const release = (v, board, withPlans)=>{
        const seats = v.roster;
        v.roster = [];
        v.game = null;
        v.state = 'idle';
        v.asked = false;
        v.next = board.now + GAME.rest * (0.6 + rand(board.seed, 'field-rest', v.id, v.games) * 0.8);
        setCrowded(v, board, false);
        for (const s of seats){
            const p = s.p;
            if (!withPlans || p.mode === 'gone' || !isMine(p, board)) continue;
            p.pose = 'stand';
            const steps = [];
            const inn = innOf(board);
            if (inn !== undefined && rand(p.seed, 'field-inn', p.trips) < 0.3) {
                const s2 = board.stepIn(inn, {
                    linger: 15 + rand(p.seed, 'field-inn-stay', p.trips) * 20,
                    tag: 'field:inn'
                });
                if (s2) steps.push(s2);
            }
            const home = board.homeStep(p, {
                tag: 'field:home'
            });
            if (home) steps.push(home);
            if (steps.length) board.assign(p, {
                chain,
                at: 0,
                steps
            });
            else board.drop(p);
        }
    };
    const innOf = (board)=>{
        for (const [id, r] of board.shape?.roles ?? [])if (r.role === 'inn') return id;
        return undefined;
    };
    const setCrowded = (v, board, on)=>{
        if (v.crowded === on) return;
        v.crowded = on;
        for (const c of v.cells)board.crowd.setCrowded(c, on ? NAV_PLAY : 0);
    };
    const drawBalls = (v, board)=>{
        const stage = board.stage;
        if (!stage) return;
        const balls = v.game ? v.game.balls : BALL_OF[v.court.role] ? [
            v.idle,
            ...v.lying
        ] : [];
        for(let i = 0; i < balls.length; i++){
            const b = balls[i];
            let h = v.drawn[i] ?? null;
            if (!h) {
                h = stage.spawnMesh(meshOf(b.kind), matrixOf(b));
                v.drawn[i] = h;
            }
            h.setMatrix(matrixOf(b));
        }
        for(let i = balls.length; i < v.drawn.length; i++){
            v.drawn[i]?.release();
            v.drawn[i] = null;
        }
        v.drawn.length = balls.length;
    };
    const free = (p, board)=>!p.shutIn && !p.leaving && p.mode !== 'gone' && !p.load && !p.scuffle && !p.party && board.claimedBy(p) === null && !anywhere(p);
    const total = ()=>venues.reduce((n, v)=>n + v.roster.length, 0);
    const capOf = (board)=>Math.max(GAME.minPlayers, Math.floor(board.crowd.people.length * GAME.share));
    const fair = (board)=>board.weather.rain < GAME.rain && board.weather.snow < GAME.rain;
    const openAt = (v, time, board)=>fair(board) && (time.isDay || time.isDusk || v.asked);
    const fits = (v, p, board)=>{
        const school = board.shape?.tags.get(v.id)?.has('school-playground') ?? false;
        const who = v.sport.who;
        return school ? !!p.child : !(who === 'adults' && p.child || who === 'children' && !p.child);
    };
    const gather = (v, board)=>{
        v.state = 'gather';
        v.since = board.now;
        v.pulled = board.now;
        v.roster = [];
    };
    const seat = (v, p, board)=>{
        let i = 0;
        while(v.roster.some((s)=>s.i === i))i++;
        if (i >= v.sport.max) return null;
        const [u, vv] = v.sport.spot(v.court, i, v.sport.max);
        const [x, z] = courtPoint(v.court, u, vv);
        const cell = key(Math.floor(x), v.level, Math.floor(z));
        if (board.nav?.nodeAt.get(cell) === undefined || !reaches(board, p, cell)) return null;
        const s = {
            p,
            i,
            x,
            z,
            arrived: false
        };
        v.roster.push(s);
        const step = board.stepAt(cell, {
            spot: {
                x,
                z
            },
            face: NaN,
            pose: 'stand',
            linger: 1e6,
            brisk: true,
            tag: v.sport.tag,
            done: ()=>void (s.arrived = true)
        });
        return {
            chain,
            at: 0,
            steps: [
                step
            ],
            fail: ()=>void (v.roster = v.roster.filter((q)=>q !== s))
        };
    };
    const callable = (p, board)=>free(p, board) && !board.busy(p) && !p.raider && p.mode !== 'thrown';
    const pull = (v, board)=>{
        const need = v.sport.max - v.roster.length;
        if (need <= 0) return;
        const at = key(v.court.rect.x0, v.level, v.court.rect.z0);
        const near = [];
        for (const p of board.crowd.people){
            if (p.mode === 'walk' || p.mode === 'linger') {
                if (p.goal?.kind === 'errand' || p.goal?.kind === 'leave') continue;
            } else if (p.mode !== 'home' && p.mode !== 'wait') continue;
            if (!fits(v, p, board) || !callable(p, board)) continue;
            const home = homeCell(board, p);
            if (home === null || board.dist(home, at) > GAME.reach) continue;
            near.push({
                p,
                d: Math.abs(p.x - v.court.cx) + Math.abs(p.z - v.court.cz) + (p.mode === 'home' ? 4 : 0)
            });
        }
        near.sort((a, b)=>a.d - b.d);
        let left = need;
        for (const { p } of near){
            if (left <= 0 || total() >= capOf(board)) break;
            const plan = seat(v, p, board);
            if (!plan) continue;
            board.assign(p, plan);
            left--;
        }
    };
    const landed = (p, board)=>{
        if (p.mode === 'gone' || !fair(board) || !callable(p, board)) return;
        for (const v of venues){
            if (v.state === 'play' || Math.abs(p.y - v.court.y) > 1) continue;
            const r = v.court.rect;
            if (p.x < r.x0 - 0.5 || p.x > r.x0 + r.w + 0.5 || p.z < r.z0 - 0.5 || p.z > r.z0 + r.d + 0.5) continue;
            if (v.state === 'idle') gather(v, board);
            v.asked = true;
            const plan = seat(v, p, board);
            if (plan) board.assign(p, plan);
            return;
        }
    };
    const startGame = (v, board)=>{
        const here = v.roster.filter((s)=>s.arrived).sort((a, b)=>a.i - b.i);
        for (const s of v.roster){
            if (s.arrived || !isMine(s.p, board)) continue;
            board.drop(s.p);
            board.crowd.rethink(s.p);
        }
        v.roster = here;
        v.games++;
        v.game = v.sport.make(v.court, here.map((s)=>s.p), {
            seed: (board.seed ^ v.id * 7919 ^ v.games * 104729) >>> 0,
            length: GAME.length + (rand(board.seed, 'field-len', v.id, v.games) - 0.5) * GAME.lengthVary,
            ball: {
                x: v.idle.x,
                z: v.idle.z
            },
            lying: v.lying.map((b)=>({
                    x: b.x,
                    z: b.z
                }))
        });
        v.state = 'play';
        v.seen = 0;
        setCrowded(v, board, true);
        for (const h of v.drawn)h?.release();
        v.drawn = [];
    };
    const endGame = (v, board)=>{
        const g = v.game;
        if (g && g.balls.length > 0) {
            const [first, ...rest] = g.balls.map(settled);
            v.idle = first;
            v.lying = rest;
        }
        for (const h of v.drawn)h?.release();
        v.drawn = [];
        release(v, board, true);
    };
    const watch = (v, board, dt)=>{
        const g = v.game;
        const ball = g?.balls[0];
        const fresh = g ? g.events.slice(v.seen) : [];
        if (g) v.seen = g.events.length;
        const cheer = fresh.some((e)=>e.kind === 'basket' || e.kind === 'goal' || e.kind === 'point');
        const groan = fresh.some((e)=>e.kind === 'rim' || e.kind === 'save' || e.kind === 'net');
        for (const [p, w] of v.watchers){
            const mine = p.mode === 'linger' && p.goal?.errand?.tag === 'field:watch';
            if (p.mode === 'gone' || !mine && p.mode !== 'walk' && p.mode !== 'wait') {
                v.watchers.delete(p);
                continue;
            }
            if (!mine) continue;
            if (!g || board.now > w.until) {
                v.watchers.delete(p);
                p.pose = 'stand';
                board.crowd.rethink(p);
                continue;
            }
            if (ball) {
                const want = Math.atan2(ball.x - p.x, ball.z - p.z);
                let off = want - p.heading;
                off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2;
                p.heading += Math.max(-6 * dt, Math.min(6 * dt, off));
            }
            if (cheer || groan) {
                w.react = 1.4;
                w.pose = cheer ? rand(p.seed, 'field-cheer', g.events.length) < 0.5 ? 'clap' : 'cheer' : 'hat';
                p.poseTime = 0;
            }
            if (w.react > 0) {
                w.react -= dt;
                p.pose = w.pose;
                if (w.react <= 0) p.pose = 'stand';
            }
        }
    };
    const chain = {
        id: 'field',
        get venues () {
            return venues.map((v)=>({
                    id: v.id,
                    court: v.court,
                    state: v.state,
                    game: v.game,
                    roster: v.roster.map((s)=>s.p),
                    watchers: [
                        ...v.watchers.keys()
                    ],
                    balls: v.game ? v.game.balls : BALL_OF[v.court.role] ? [
                        v.idle,
                        ...v.lying
                    ] : []
                }));
        },
        call () {
            calling = true;
        },
        sync (board) {
            const shape = board.shape;
            if (!shape) return;
            const before = venues;
            const next = [];
            for (const s of shape.structures.values()){
                if (s.kind !== 'field') continue;
                const court = fieldCourtOf(shape, s, CELL_H);
                if (!court) continue;
                const sport = SPORTS[court.role];
                if (!sport) continue;
                const level = keyY(s.cells[0]);
                const k = `${court.role}|${court.rect.x0},${court.rect.z0},${court.rect.w},${court.rect.d}|${level}|${court.along}`;
                const had = before.find((v)=>v.id === s.id && v.key === k);
                if (had) {
                    had.cells = new Set(s.cells);
                    had.edge = edgeOf(board, had.cells, court);
                    next.push(had);
                    continue;
                }
                const old = before.find((v)=>v.id === s.id);
                const kept = old && old.court.role === court.role ? ballsOf(old).filter((b)=>onCourt(court, b)).map(settled) : [];
                const kind = BALL_OF[court.role] ?? 'basketball';
                let idle = kept.shift() ?? null;
                if (!idle) {
                    const [x, z] = courtPoint(court, -court.hl * 0.45, -court.hw * 0.62);
                    idle = makeBall(kind, RADIUS[kind], x, court.y + RADIUS[kind], z);
                }
                next.push({
                    id: s.id,
                    key: k,
                    court,
                    sport,
                    cells: new Set(s.cells),
                    level,
                    state: 'idle',
                    roster: [],
                    asked: false,
                    pulled: 0,
                    game: null,
                    games: 0,
                    next: board.now + GAME.first * (0.5 + rand(board.seed, 'field-first', s.id)),
                    since: 0,
                    idle,
                    lying: kept,
                    drawn: [],
                    seen: 0,
                    watchers: new Map(),
                    edge: edgeOf(board, new Set(s.cells), court),
                    crowded: false
                });
            }
            for (const v of before){
                if (next.includes(v)) continue;
                const now = next.find((n)=>n.id === v.id);
                const stay = now ? [
                    now.idle,
                    ...now.lying
                ] : [];
                if (board.stage) {
                    for (const b of ballsOf(v)){
                        if (stay.some((k)=>Math.abs(k.x - b.x) < 1e-6 && Math.abs(k.z - b.z) < 1e-6)) continue;
                        fxOf(board.stage).play({
                            actor: 'puff',
                            variant: 'dust'
                        }, 0.45, (t, m)=>place(b.x, b.y + t * 0.1, b.z, 0, 0.3 + t * 0.4, 0.3 + t * 0.4, 0.3 + t * 0.4, m));
                    }
                }
                for (const h of v.drawn)h?.release();
                v.drawn = [];
                for (const p of v.watchers.keys())if (isMine(p, board)) board.crowd.rethink(p);
                release(v, board, true);
            }
            venues = next;
        },
        step (dt, time, board) {
            const cap = capOf(board);
            if (venues.length > 0) {
                const up = [];
                const now = new Set();
                for (const p of board.crowd.people){
                    if (p.mode === 'thrown') now.add(p);
                    else if (aloft.has(p)) up.push(p);
                }
                aloft = now;
                for (const p of up)landed(p, board);
            }
            if (board.now >= swept) {
                swept = board.now + 1;
                for (const p of board.crowd.people){
                    const tag = p.goal?.errand?.tag;
                    if (tag !== 'field:play' && tag !== 'field:racket' && tag !== 'field:mallet' || p.mode === 'gone') continue;
                    if (board.plans.get(p)?.chain === chain || venues.some((v)=>playing(v, p))) continue;
                    p.pose = 'stand';
                    board.crowd.rethink(p);
                }
            }
            for (const v of venues){
                const open = openAt(v, time, board);
                switch(v.state){
                    case 'idle':
                        for (const b of [
                            v.idle,
                            ...v.lying
                        ])stepBall(b, v.court, dt);
                        if (open && (board.now >= v.next || calling) && total() + v.sport.min <= cap) gather(v, board);
                        break;
                    case 'gather':
                        {
                            for (const b of [
                                v.idle,
                                ...v.lying
                            ])stepBall(b, v.court, dt);
                            v.roster = v.roster.filter((s)=>s.arrived ? isMine(s.p, board) : isMine(s.p, board) || s.p.mode === 'walk');
                            const here = v.roster.filter((s)=>s.arrived);
                            for (const s of here){
                                const want = Math.atan2(v.court.cx - s.p.x, v.court.cz - s.p.z);
                                s.p.heading = want;
                                s.p.pose = 'stand';
                            }
                            const waited = board.now - v.since;
                            if (here.length >= v.sport.max || here.length >= v.sport.min && (waited > GAME.gather || here.length === v.roster.length && waited > GAME.settle)) startGame(v, board);
                            else if (!open || waited > GAME.gather * 2) release(v, board, true);
                            else if (board.now >= v.pulled) {
                                v.pulled = board.now + 1;
                                pull(v, board);
                            }
                            break;
                        }
                    case 'play':
                        {
                            const g = v.game;
                            if (v.roster.some((s)=>s.p.mode === 'gone' || !isMine(s.p, board) || s.p.mode !== 'linger')) {
                                endGame(v, board);
                                break;
                            }
                            if (!open) g.finish();
                            g.step(dt);
                            for (const s of v.roster){
                                const p = s.p;
                                const c = key(Math.floor(p.x), v.level, Math.floor(p.z));
                                const node = board.nav?.nodeAt.get(c);
                                if (node !== undefined) {
                                    p.node = node;
                                    p.cell = c;
                                }
                                p.seat = -1;
                            }
                            watch(v, board, dt);
                            if (g.phase === 'over') endGame(v, board);
                            break;
                        }
                }
                if (v.state !== 'play') watch(v, board, dt);
                drawBalls(v, board);
            }
            calling = false;
        },
        offer (p, time, board) {
            if (!free(p, board)) return null;
            const home = homeCell(board, p);
            if (home === null) return null;
            for (const v of venues){
                if (v.state !== 'gather' || v.roster.length >= v.sport.max || !fits(v, p, board)) continue;
                const cell0 = key(v.court.rect.x0, v.level, v.court.rect.z0);
                if (board.dist(home, cell0) > GAME.reach || !reaches(board, p, cell0)) continue;
                if (rand(p.seed, 'field-join', p.trips, v.id) >= GAME.join) continue;
                const plan = seat(v, p, board);
                if (plan) return plan;
            }
            if (!time.isDay && !time.isDusk) return null;
            for (const v of venues){
                if (v.state !== 'play' || v.watchers.size >= GAME.watchers || v.edge.length === 0) continue;
                if (board.dist(home, key(v.court.rect.x0, v.level, v.court.rect.z0)) > GAME.reach) continue;
                if (rand(p.seed, 'field-watch', p.trips, v.id) >= GAME.watch) continue;
                const taken = new Set([
                    ...v.watchers.values()
                ].map((w)=>w.cell));
                const cells = v.edge.filter((c)=>!taken.has(c) && reaches(board, p, c));
                if (!cells.length) continue;
                const cell = cells[Math.floor(rand(p.seed, 'field-edge', p.trips) * cells.length)];
                const c = board.centre(cell);
                const toward = Math.atan2(v.court.cx - c.x, v.court.cz - c.z);
                const sx = c.x + Math.sin(toward) * 0.25, sz = c.z + Math.cos(toward) * 0.25;
                const w = {
                    cell,
                    until: board.now + 25 + rand(p.seed, 'field-stay', p.trips) * 25,
                    react: 0,
                    pose: 'stand'
                };
                v.watchers.set(p, w);
                return {
                    chain,
                    at: 0,
                    steps: [
                        board.stepAt(cell, {
                            spot: {
                                x: sx,
                                z: sz
                            },
                            face: NaN,
                            pose: 'stand',
                            linger: 1e6,
                            tag: 'field:watch'
                        })
                    ],
                    fail: ()=>void v.watchers.delete(p)
                };
            }
            return null;
        },
        dispose (board) {
            aloft = new Set();
            swept = 0;
            for (const v of venues){
                for (const h of v.drawn)h?.release();
                v.drawn = [];
                setCrowded(v, board, false);
            }
            venues = [];
        }
    };
    return chain;
}
function edgeOf(board, cells, court) {
    const nav = board.nav;
    if (!nav) return [];
    const out = new Set();
    const level = keyY([
        ...cells
    ][0]);
    const r = court.rect;
    for(let x = r.x0 - 1; x <= r.x0 + r.w; x++){
        for(let z = r.z0 - 1; z <= r.z0 + r.d; z++){
            if (x >= r.x0 && x < r.x0 + r.w && z >= r.z0 && z < r.z0 + r.d) continue;
            if (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z) continue;
            const c = key(x, level, z);
            if (cells.has(c) || !nav.nodeAt.has(c)) continue;
            const corner = (x === r.x0 - 1 || x === r.x0 + r.w) && (z === r.z0 - 1 || z === r.z0 + r.d);
            if (!corner) out.add(c);
        }
    }
    return [
        ...out
    ];
}
function ballsOf(v) {
    if (v.game) return v.game.balls.slice();
    return BALL_OF[v.court.role] ? [
        v.idle,
        ...v.lying
    ] : [];
}
function settled(b) {
    const held = b.state === 'held';
    return {
        ...b,
        rot: b.rot.slice(),
        holder: null,
        state: held ? 'flight' : b.state,
        ...held ? {
            vx: 0,
            vy: 0,
            vz: 0
        } : {}
    };
}
function onCourt(c, b) {
    const [u, v] = courtLocal(c, b.x, b.z);
    return Math.abs(u) < c.rl && Math.abs(v) < c.rw && Math.abs(b.y - c.y) < 1;
}
function matrixOf(b) {
    const r = b.rot;
    return [
        r[0],
        r[1],
        r[2],
        0,
        r[3],
        r[4],
        r[5],
        0,
        r[6],
        r[7],
        r[8],
        0,
        b.x,
        b.y,
        b.z,
        1
    ];
}
