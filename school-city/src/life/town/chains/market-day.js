import { CELL_H, DIR4, key, keyX, keyY, keyZ } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { MeshBuilder } from '../../../gen/mesh.js';
import { drawStall } from '../../../gen/stall/draw.js';
import { STALL } from '../../../style/props.js';
import { MARKET } from '../../../style/town-life.js';
import { fxOf } from '../../fx/fx.js';
import { easeIn, pop } from '../../motion/ease.js';
import { place } from '../../motion/pose.js';
import { DIR_HEADING } from '../board.js';
import { canWork, keepHand, reaches } from '../hands.js';
import { buyerPlan } from '../market.js';
import { wantsIn } from '../talk.js';
import { packApples } from './apples.js';
const GOODS_PICTURE = {
    fruit: 'apple',
    bread: 'loaf',
    cheese: 'cheese',
    pots: 'jug',
    cloth: 'cloth'
};
const NAV_STALL = 30;
export function marketChain() {
    let pitches = [];
    let busk;
    let busker = null;
    let day = 0;
    let lastPart = '';
    let open = false;
    let seed = 0;
    const marketDay = (n)=>n === 0 || rand(seed, 'market-day', n) < MARKET.chance;
    const counterSpots = (board, post)=>{
        const [fx, fz] = DIR4[post.dir ?? 2];
        const c = board.centre(post.cell);
        const y = keyY(post.cell) * CELL_H + STALL.counter;
        return [
            -0.24,
            0,
            0.24
        ].map((side, i)=>({
                x: c.x + fx * 0.3 - fz * side,
                y,
                z: c.z + fz * 0.3 + fx * side,
                yaw: DIR_HEADING[post.dir ?? 2] + Math.PI / 2 + i * 0.4
            }));
    };
    const behind = (board, post)=>{
        const [fx, fz] = DIR4[post.dir ?? 2];
        const c = board.centre(post.cell);
        return {
            spot: {
                x: c.x - fx * 0.12,
                z: c.z - fz * 0.12
            },
            face: DIR_HEADING[post.dir ?? 2]
        };
    };
    const stallMatrix = (board, p, k, out)=>{
        const c = board.centre(p.post.cell);
        return place(c.x, c.y, c.z, 0, Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k), out);
    };
    const raise = (board, p)=>{
        if (p.up) return;
        p.up = true;
        p.folding = false;
        p.t = 0;
        board.crowd.setCrowded(p.post.cell, NAV_STALL);
        if (!board.stage) return;
        const b = new MeshBuilder({
            ink: `market-${p.post.id}`
        });
        drawStall(b, {
            role: p.sells === 'fish' ? 'fish-stall' : 'market-stall',
            goods: p.post.ref || 'fruit',
            front: p.post.dir ?? 2,
            seed: rand(seed, 'market-stall', p.post.cell) * 1e9 >>> 0
        });
        p.handle = board.stage.spawnMesh(b.build(), stallMatrix(board, p, 0.001));
    };
    const fold = (board, p, now)=>{
        if (!p.up) return;
        board.crowd.setCrowded(p.post.cell, 0);
        let apples = 0;
        for(let it = board.take(p.outlet.store); it; it = board.take(p.outlet.store))if (it === 'apple') apples++;
        packApples(board, apples);
        if (now || !board.stage) {
            p.handle?.release();
            p.handle = null;
            p.up = false;
            p.folding = false;
            if (board.stage) puff(board, p);
            return;
        }
        p.folding = true;
        p.t = 0;
    };
    const puff = (board, p)=>{
        if (!board.stage) return;
        const c = board.centre(p.post.cell);
        for(let i = 0; i < 3; i++){
            const a = i / 3 * Math.PI * 2;
            fxOf(board.stage).play({
                actor: 'puff',
                variant: 'dust'
            }, 0.5, (t, m)=>place(c.x + Math.cos(a) * 0.25 * t, c.y + 0.1 + t * 0.2, c.z + Math.sin(a) * 0.25 * t, 0, 0.6 + t * 0.6, 0.6 + t * 0.6, 0.6 + t * 0.6, m), {
                delay: i * 0.05
            });
        }
    };
    const chain = {
        id: 'market',
        get open () {
            return open;
        },
        get day () {
            return day;
        },
        get pitches () {
            return pitches;
        },
        pitchFor (kind) {
            const p = pitches.find((x)=>x.sells === kind);
            return open && p && p.up && !p.folding ? p.outlet : null;
        },
        sync (board) {
            seed = board.seed;
            const posts = board.posts('market');
            busk = posts.find((p)=>p.role === 'busk');
            const before = new Map(pitches.map((p)=>[
                    p.post.cell,
                    p
                ]));
            const next = [];
            for (const post of posts.filter((p)=>p.role === 'pitch')){
                const had = before.get(post.cell);
                before.delete(post.cell);
                const store = board.store(`market:${post.cell}`, counterSpots(board, post));
                const outlet = {
                    post: {
                        ...post,
                        ref: 'stall'
                    },
                    store,
                    coming: had?.outlet.coming ?? 0
                };
                const p = had ? {
                    ...had,
                    post,
                    outlet
                } : {
                    post,
                    outlet,
                    trader: null,
                    up: false,
                    handle: null,
                    t: 0,
                    folding: false,
                    idle: 0,
                    sells: null
                };
                p.trader = keepHand(board, chain, p.trader, post.cell, (q)=>q.work === null);
                next.push(p);
            }
            for (const gone of before.values()){
                fold(board, gone, true);
                if (gone.trader && board.claimedBy(gone.trader) === chain) board.unclaim(gone.trader);
            }
            pitches = next;
            const fruit = next.find((x)=>x.post.ref === 'fruit') ?? null;
            const catchAt = board.posts('fish').find((x)=>x.role === 'catch')?.cell;
            const fish = catchAt === undefined ? null : next.filter((x)=>x !== fruit).sort((a, b)=>board.dist(a.post.cell, catchAt) - board.dist(b.post.cell, catchAt) || a.post.cell - b.post.cell)[0] ?? null;
            for (const x of next)x.sells = x === fish ? 'fish' : x === fruit ? 'fruit' : null;
            if (busk) busker = keepHand(board, chain, busker, busk.cell, (q)=>q.work === null);
            else {
                if (busker && board.claimedBy(busker) === chain) board.unclaim(busker);
                busker = null;
            }
        },
        step (dt, time, board) {
            if (time.isDawn && lastPart !== '' && lastPart !== 'dawn') day++;
            lastPart = time.part;
            open = pitches.length > 0 && marketDay(day) && (time.isDawn || time.isDay && time.phase < MARKET.close);
            for (const p of pitches){
                if (p.up && p.handle && board.stage) {
                    p.t = Math.min(1, p.t + dt / (p.folding ? 0.45 : 0.4));
                    const k = p.folding ? 1 - easeIn(p.t) : pop(p.t);
                    p.handle.setMatrix(stallMatrix(board, p, k));
                    if (p.folding && p.t >= 1) {
                        p.handle.release();
                        p.handle = null;
                        p.up = false;
                        p.folding = false;
                        puff(board, p);
                    }
                } else if (p.up && p.folding) {
                    p.up = false;
                    p.folding = false;
                }
                p.idle = !open && p.up && !p.folding && (!p.trader || !board.plans.has(p.trader)) ? p.idle + dt : 0;
                if (p.idle > MARKET.abandon) fold(board, p, false);
            }
        },
        offer (p, _time, board) {
            for (const pitch of pitches)if (pitch.trader === p) return traderPlan(board, p, pitch);
            if (p === busker) return open && busk ? {
                chain,
                at: 0,
                steps: [
                    board.stepAt(busk.cell, {
                        ...centreOf(board, busk.cell),
                        pose: 'juggle',
                        linger: 20,
                        tag: 'market:busk'
                    })
                ]
            } : null;
            if (!open || board.claimedBy(p) || !canWork(p)) return null;
            const pitchOf = (o)=>pitches.find((x)=>x.outlet === o);
            const basketOf = (pt)=>({
                    item: 'basket',
                    pic: GOODS_PICTURE[pt.post.ref || 'fruit'] ?? 'apple',
                    give: 'basket'
                });
            const buy = buyerPlan(board, chain, p, pitches.filter((x)=>x.up && !x.folding).map((x)=>x.outlet), 'basket', MARKET.buy, MARKET.reach, 'market:buy', {
                want: (o)=>{
                    const pt = pitchOf(o);
                    if (!pt) return null;
                    if (pt.sells === 'fish') return {
                        item: 'fishes',
                        pic: 'fish'
                    };
                    if (board.count(o.store, 'apple') > o.coming) return {
                        item: 'apple',
                        pic: 'apple'
                    };
                    return basketOf(pt);
                },
                others: (o)=>{
                    const pt = pitchOf(o);
                    return wantsIn(board, o.store).map((w)=>w.item === 'basket' && pt ? basketOf(pt) : w);
                }
            });
            if (buy) return buy;
            if (busk && rand(p.seed, 'market-watch', p.trips) < MARKET.watch && reaches(board, p, busk.cell)) return watchPlan(board, p, busk);
            return null;
        },
        dispose (board) {
            for (const p of pitches)fold(board, p, true);
        }
    };
    const centreOf = (board, cell)=>{
        const c = board.centre(cell);
        return {
            spot: {
                x: c.x,
                z: c.z
            },
            face: NaN
        };
    };
    const watchPlan = (board, p, at)=>{
        const nav = board.nav;
        if (!nav) return null;
        const around = [
            0,
            1,
            2,
            3
        ].map((d)=>({
                d,
                cell: key(keyX(at.cell) + DIR4[d][0], keyY(at.cell), keyZ(at.cell) + DIR4[d][1])
            })).filter((x)=>nav.nodeAt.has(x.cell));
        if (around.length === 0) return null;
        const pick = around[Math.floor(rand(p.seed, 'busk-ring', p.trips) * around.length)];
        const c = board.centre(pick.cell);
        const [dx, dz] = DIR4[pick.d];
        const side = (rand(p.seed, 'busk-side', p.trips) - 0.5) * 0.5;
        return {
            chain,
            at: 0,
            steps: [
                board.stepAt(pick.cell, {
                    spot: {
                        x: c.x + dx * 0.1 - dz * side,
                        z: c.z + dz * 0.1 + dx * side
                    },
                    face: DIR_HEADING[(pick.d + 2) % 4],
                    pose: rand(p.seed, 'busk-cheer', p.trips) < 0.4 ? 'cheer' : 'look',
                    linger: 5 + rand(p.seed, 'busk-time', p.trips) * 5,
                    tag: 'market:watch'
                })
            ]
        };
    };
    const traderPlan = (board, p, pitch)=>{
        const at = behind(board, pitch.post);
        const store = pitch.outlet.store;
        if (open && !pitch.up) {
            return {
                chain,
                at: 0,
                steps: [
                    board.stepAt(pitch.post.cell, {
                        ...at,
                        pose: 'tend',
                        linger: 1.6,
                        load: 'crate',
                        tag: 'market:set-up',
                        done: (q)=>{
                            if (!open) return false;
                            raise(board, pitch);
                            if (pitch.sells !== 'fish') for(let i = 0; i < 3; i++)board.put(store, 'basket');
                            q.load = null;
                        }
                    })
                ]
            };
        }
        if (open && pitch.up && !pitch.folding) {
            return {
                chain,
                at: 0,
                steps: [
                    board.stepAt(pitch.post.cell, {
                        ...at,
                        pose: rand(p.seed, 'call', p.trips) < 0.45 ? 'wave' : 'chat',
                        linger: 10 + rand(p.seed, 'stand', p.trips) * 8,
                        tag: 'market:trade',
                        done: ()=>{
                            if (board.count(store) < 2 && pitch.sells !== 'fish') for(let i = 0; i < 2; i++)board.put(store, 'basket');
                        }
                    })
                ]
            };
        }
        if (!open && pitch.up && !pitch.folding) {
            const home = board.homeStep(p, {
                tag: 'market:home',
                load: 'crate'
            });
            return {
                chain,
                at: 0,
                steps: [
                    board.stepAt(pitch.post.cell, {
                        ...at,
                        pose: 'tend',
                        linger: 1.6,
                        tag: 'market:pack',
                        done: (q)=>{
                            fold(board, pitch, false);
                            q.load = 'crate';
                        }
                    }),
                    ...home ? [
                        home
                    ] : []
                ]
            };
        }
        return null;
    };
    return chain;
}
