import { CELL_H, DIR4, key, keyX, keyZ, opposite } from '../../../core/grid.js';
import { usableDoors } from '../../../resolve/nav.js';
import { CHAINS } from '../../../style/town-life.js';
import { goodsKindOf } from '../../ships/crew.js';
import { harbourOf } from '../../ships/visit.js';
import { heapSpots } from '../board.js';
import { homeCell, keepHand, reaches, standAt } from '../hands.js';
const asLoad = (kind)=>kind === 'barrel' ? 'barrel' : kind === 'sack' ? 'sack' : 'crate';
const cartOf = (n)=>n <= 0 ? 'cart' : n === 1 ? 'cart-1' : n === 2 ? 'cart-2' : 'cart-3';
export function tradeChain(piles = (board)=>board.stage ? harbourOf(board.stage)?.piles ?? null : null) {
    let dests = [];
    let carters = [
        null,
        null
    ];
    const carts = new Map();
    const next = new Map();
    const reserved = new Set();
    const pickAt = (board, x, y, z)=>{
        const nav = board.nav;
        if (!nav) return null;
        const level = Math.round(y / CELL_H);
        const cx = Math.floor(x), cz = Math.floor(z);
        let best = null, bestD = Infinity;
        for (const [dx, dz] of [
            [
                0,
                0
            ],
            ...DIR4
        ]){
            const c = key(cx + dx, level, cz + dz);
            if (!nav.nodeAt.has(c)) continue;
            const d = Math.hypot(keyX(c) + 0.5 - x, keyZ(c) + 0.5 - z);
            if (d < bestD) {
                bestD = d;
                best = c;
            }
        }
        if (best === null) return null;
        const mx = keyX(best) + 0.5, mz = keyZ(best) + 0.5;
        const toX = x - mx, toZ = z - mz, d = Math.hypot(toX, toZ) || 1;
        const k = Math.max(0, Math.min(0.35, d - 0.3));
        return {
            cell: best,
            spot: {
                x: mx + toX / d * k,
                z: mz + toZ / d * k
            },
            face: Math.atan2(toX, toZ)
        };
    };
    const cartStore = (board, p)=>{
        const nav = board.nav;
        const door = nav ? usableDoors(nav, p.home).find((d)=>d.dir !== undefined) : undefined;
        if (!nav || !door) return null;
        const cell = nav.nodes[door.node].cell;
        return board.store(`trade:cart:${p.id}`, heapSpots(cell, door.dir, board.centre(cell).y, -1, 0.3).slice(1, 2));
    };
    const takeIn = (board, p)=>{
        if (p.child || board.claimedBy(p) || p.load) return null;
        const d = dests.find((x)=>x.post.structure !== undefined && (p.home === x.post.structure || p.work?.structure === x.post.structure) && board.count(x.store) >= 2);
        if (!d || !reaches(board, p, d.post.cell)) return null;
        const inside = board.stepIn(d.post.structure, {
            cell: d.post.cell,
            linger: 2,
            tag: 'trade:in',
            done: (q)=>void (q.load = null)
        });
        if (!inside) return null;
        const lift = board.stepAt(d.post.cell, {
            ...standAt(board, d.post, -0.05, -0.3),
            pose: 'tend',
            linger: 0.9,
            tag: 'trade:take',
            done: (q)=>{
                const it = board.take(d.store);
                if (!it) return false;
                q.load = it;
                inside.load = it;
            }
        });
        return {
            chain,
            at: 0,
            steps: [
                lift,
                inside
            ]
        };
    };
    const chain = {
        id: 'trade',
        get carters () {
            return carters;
        },
        sync (board) {
            dests = board.posts('trade').filter((p)=>p.role === 'to').map((post)=>({
                    post,
                    store: board.store(`trade:to:${post.structure ?? post.cell}`, heapSpots(post.cell, opposite(post.dir ?? 0), board.centre(post.cell).y, 1, 0.19))
                }));
            if (dests.length === 0) {
                for (const c of carters)if (c && board.claimedBy(c) === chain) board.unclaim(c);
                carters = [
                    null,
                    null
                ];
                return;
            }
            const near = dests[0].post.cell;
            carters = carters.map((had)=>keepHand(board, chain, had, near, (p)=>p.work === null));
            carts.clear();
            for (const c of carters){
                if (!c) continue;
                const store = cartStore(board, c);
                if (!store) continue;
                carts.set(c, store);
                if (board.count(store) === 0 && !(c.load ?? '').startsWith('cart')) board.put(store, 'cart');
            }
        },
        offer (p, time, board) {
            const i = carters.indexOf(p);
            if (i < 0) return takeIn(board, p);
            if (!(time.isDay || time.isDawn) || board.now < (next.get(p) ?? 0)) return null;
            const all = piles(board);
            if (!all) return null;
            const free = [];
            for (const [k, pile] of all)pile.items.forEach((it, index)=>it && !reserved.has(`${k}:${index}`) && free.push({
                    key: k,
                    pile,
                    index
                }));
            if (free.length === 0) return null;
            const home = homeCell(board, p);
            const cart = carts.get(p);
            if (home === null || !cart) return null;
            const first = free[0];
            const sp0 = first.pile.spots[first.index];
            const pickedUp = free.filter((f)=>f.key === first.key).sort((a, b)=>Math.hypot(a.pile.spots[a.index].x - sp0.x, a.pile.spots[a.index].z - sp0.z) - Math.hypot(b.pile.spots[b.index].x - sp0.x, b.pile.spots[b.index].z - sp0.z)).slice(0, 3);
            const picks = pickedUp.map((f)=>({
                    f,
                    at: pickAt(board, f.pile.spots[f.index].x, f.pile.spots[f.index].y, f.pile.spots[f.index].z)
                })).filter((x)=>x.at && reaches(board, p, x.at.cell));
            if (picks.length === 0) return null;
            const dest = dests.filter((d)=>d.store.items.filter((x)=>x === null).length >= picks.length && board.walk(picks[0].at.cell, d.post.cell) < Infinity).sort((a, b)=>board.count(a.store) - board.count(b.store) || board.walk(picks[0].at.cell, a.post.cell) - board.walk(picks[0].at.cell, b.post.cell))[0];
            if (!dest) return null;
            next.set(p, board.now + CHAINS.cartGap);
            const keys = picks.map((x)=>`${x.f.key}:${x.f.index}`);
            for (const k of keys)reserved.add(k);
            const release = ()=>{
                for (const k of keys)reserved.delete(k);
            };
            const loaded = [];
            const steps = [];
            const cartSpot = cart.spots[0];
            const hc = board.centre(home);
            const byCart = {
                x: (cartSpot.x + hc.x) / 2,
                z: (cartSpot.z + hc.z) / 2
            };
            steps.push(board.stepAt(home, {
                spot: byCart,
                face: Math.atan2(cartSpot.x - byCart.x, cartSpot.z - byCart.z),
                pose: 'tend',
                linger: 0.8,
                tag: 'trade:cart',
                done: (q)=>{
                    board.take(cart);
                    q.load = 'cart';
                }
            }));
            const pickSteps = picks.map(({ f, at }, j)=>board.stepAt(at.cell, {
                    spot: at.spot,
                    face: at.face,
                    pose: 'tend',
                    linger: 1,
                    load: 'cart',
                    brisk: j === 0,
                    tag: 'trade:load',
                    done: (q)=>{
                        const h = f.pile.items[f.index];
                        if (h) {
                            loaded.push(asLoad(goodsKindOf(h)));
                            f.pile.items[f.index] = null;
                            h.release();
                        }
                        reserved.delete(`${f.key}:${f.index}`);
                        q.load = cartOf(loaded.length);
                        for (const s of steps.slice(steps.indexOf(pickSteps[j]) + 1))if (s.tag !== 'trade:home') s.load = cartOf(loaded.length);
                    }
                }));
            steps.push(...pickSteps);
            steps.push(board.stepAt(dest.post.cell, {
                ...standAt(board, dest.post, dest.post.ref === 'stall' ? 0.15 : 0.05, 0.12),
                pose: 'tend',
                linger: 1.6,
                load: 'cart',
                tag: 'trade:unload',
                done: (q)=>{
                    while(loaded.length > 0 && board.put(dest.store, loaded[loaded.length - 1]))loaded.pop();
                    q.load = cartOf(loaded.length);
                    steps[steps.length - 1].load = q.load;
                }
            }), board.stepAt(home, {
                spot: byCart,
                face: Math.atan2(cartSpot.x - byCart.x, cartSpot.z - byCart.z),
                pose: 'tend',
                linger: 0.8,
                load: 'cart',
                tag: 'trade:home',
                done: (q)=>{
                    if (q.load === 'cart' && board.put(cart, 'cart')) q.load = null;
                }
            }));
            const plan = {
                chain,
                at: 0,
                steps,
                fail: release
            };
            return plan;
        }
    };
    return chain;
}
