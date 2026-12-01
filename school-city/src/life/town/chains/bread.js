import { opposite } from '../../../core/grid.js';
import { CHAINS } from '../../../style/town-life.js';
import { heapSpots } from '../board.js';
import { canWork, keepHand, standAt } from '../hands.js';
import { buyerPlan, counterKey, deliverStep, morning, outletSpots, outletsOf, roomiest } from '../market.js';
export function breadChain() {
    let mill;
    let bakery;
    let outlets = [];
    let sacks = null;
    let millers = [
        null,
        null
    ];
    const millAtOf = new Map();
    let baker = null;
    let bakeAt = 0;
    const chain = {
        id: 'bread',
        sync (board) {
            mill = board.posts('bread').find((p)=>p.role === 'mill');
            bakery = board.posts('bread').find((p)=>p.role === 'bakery');
            outlets = outletsOf(board, 'bread', outlets);
            const own = bakery && !outlets.some((o)=>o.post.cell === bakery.cell) ? {
                ...bakery,
                ref: 'door',
                role: 'sell'
            } : null;
            if (own) outlets.push({
                post: own,
                store: board.store(counterKey(own), outletSpots(board, own)),
                coming: 0
            });
            sacks = bakery && mill ? board.store(`bread:sacks:${bakery.structure}`, heapSpots(bakery.cell, opposite(bakery.dir ?? 0), board.centre(bakery.cell).y).slice(0, CHAINS.sacks)) : null;
            if (!bakery) {
                for (const m of millers)if (m) board.unclaim(m);
                if (baker) board.unclaim(baker);
                millers = [
                    null,
                    null
                ];
                baker = null;
                return;
            }
            const b = bakery;
            baker = keepHand(board, chain, baker, b.cell, (p)=>p.work?.job === 'baker' && p.work.structure === b.structure || p.home === b.structure);
            if (mill) {
                const m = mill;
                millers = millers.map((had, i)=>i < Math.round(CHAINS.millers) ? keepHand(board, chain, had, m.cell, (p)=>p.work?.job === 'miller') : (had && board.unclaim(had), null));
            } else {
                for (const x of millers)if (x) board.unclaim(x);
                millers = [
                    null,
                    null
                ];
            }
        },
        step (_dt, _time, board) {
            millers = millers.map((x)=>x && x.mode === 'gone' ? null : x);
            if (baker && baker.mode === 'gone') baker = null;
            void board;
        },
        offer (p, time, board) {
            if (!bakery || !(time.isDay || time.isDawn)) return null;
            const b = bakery;
            if (millers.includes(p) && mill && sacks) return millerPlan(board, p, mill, b, sacks);
            if (p === baker) return bakerPlan(board, p, b);
            if (board.claimedBy(p) || !canWork(p)) return null;
            return buyerPlan(board, chain, p, outlets, 'loaf', morning(time) ? CHAINS.buyMorning : CHAINS.buy, CHAINS.buyReach, 'bread:buy');
        }
    };
    const millerPlan = (board, p, m, b, store)=>{
        if (board.now < (millAtOf.get(p) ?? 0) || board.count(store) >= store.spots.length) return null;
        const fill = board.stepIn(m.structure, {
            cell: m.cell,
            linger: 1.6,
            brisk: true,
            tag: 'bread:fill'
        });
        if (!fill) return null;
        millAtOf.set(p, board.now + CHAINS.millGap);
        const at = standAt(board, b, 0.05);
        const heap = board.stores.get(`mill-heap:${m.structure}`);
        const grain = [];
        if (heap && board.count(heap, 'sheaf') > 0) {
            fill.load = 'sheaf';
            fill.done = (q)=>void (q.load = null);
            grain.push(board.stepAt(m.cell, {
                ...standAt(board, m, 0.05, 0.25),
                pose: 'tend',
                linger: 0.9,
                tag: 'bread:grain',
                done: (q)=>board.take(heap, 'sheaf') ? void (q.load = 'sheaf') : false
            }));
        }
        return {
            chain,
            at: 0,
            steps: [
                ...grain,
                fill,
                board.stepAt(b.cell, {
                    ...at,
                    pose: 'tend',
                    linger: 1.2,
                    load: 'sack',
                    brisk: true,
                    tag: 'bread:sack',
                    done: (q)=>{
                        if (!board.put(store, 'sack')) return false;
                        q.load = null;
                    }
                })
            ]
        };
    };
    const bakerPlan = (board, p, b)=>{
        if (board.now < bakeAt) return null;
        const others = outlets.filter((o)=>o.post.cell !== b.cell);
        const to = roomiest(board, p, others, b.cell) ?? roomiest(board, p, outlets.filter((o)=>o.post.cell === b.cell), b.cell);
        if (!to) return null;
        const steps = [];
        if (sacks) {
            if (board.count(sacks, 'sack') === 0) return null;
            const store = sacks;
            steps.push(board.stepAt(b.cell, {
                ...standAt(board, b, 0.05),
                pose: 'tend',
                linger: 1,
                tag: 'bread:lift',
                done: (q)=>{
                    if (!board.take(store, 'sack')) return false;
                    q.load = 'sack';
                }
            }));
        }
        const bake = board.stepIn(b.structure, {
            cell: b.cell,
            linger: CHAINS.bake,
            load: sacks ? 'sack' : null,
            tag: 'bread:bake',
            done: (q)=>void (q.load = null)
        }) ?? board.stepAt(b.cell, {
            ...standAt(board, b, 0.15),
            pose: 'tend',
            linger: CHAINS.bake,
            load: sacks ? 'sack' : null,
            tag: 'bread:bake',
            done: (q)=>void (q.load = null)
        });
        const back = board.stepIn(b.structure, {
            cell: b.cell,
            linger: 3,
            tag: 'bread:back'
        }) ?? board.stepAt(b.cell, {
            ...standAt(board, b, 0.15),
            pose: 'chat',
            linger: 3,
            tag: 'bread:back'
        });
        if (!bake || !back) return null;
        bakeAt = board.now + CHAINS.bakeGap;
        steps.push(bake, deliverStep(board, to, 'tray', 'loaf', CHAINS.tray, 'bread:deliver'), back);
        return {
            chain,
            at: 0,
            steps
        };
    };
    return chain;
}
