import { CELL_H, DIR4, keyY } from '../../../core/grid.js';
import { APPLES } from '../../../style/town-life.js';
import { canWork, keepHand, standAt } from '../hands.js';
import { buyerPlan, morning, outletsOf, roomiest } from '../market.js';
import { harvestTime } from './harvest.js';
const bigKey = (ref)=>`apples:basket:${ref}`;
function heapBeside(board, post) {
    const base = board.stage?.instance(post.ref)?.base;
    const c = board.centre(post.cell);
    const bx = base ? base[12] : c.x, by = base ? base[13] : keyY(post.cell) * CELL_H, bz = base ? base[14] : c.z;
    const [fx, fz] = post.dir !== undefined ? DIR4[post.dir] : [
        0,
        1
    ];
    const ax = -fz, az = fx;
    const out = [];
    const rows = [
        [
            3,
            0
        ],
        [
            2,
            1
        ],
        [
            1,
            2
        ]
    ];
    for (const [n, row] of rows){
        for(let i = 0; i < n; i++){
            const along = 0.2 + (i + row * 0.5) * 0.095;
            out.push({
                x: bx + ax * along + fx * 0.03,
                y: by + row * 0.05,
                z: bz + az * along + fz * 0.03,
                yaw: (i + row) * 1.3
            });
        }
    }
    return out.slice(0, Math.max(1, Math.round(APPLES.bigBasket)));
}
export function fillBasket(board, ref, n) {
    const store = board.stores.get(bigKey(ref));
    const chain = board.chains.find((c)=>c.id === 'apples');
    if (!store || !store.live || !chain) return 0;
    let k = 0;
    for(let i = 0; i < n; i++)if (board.put(store, 'apple')) k++;
    chain.ledger.picked += k;
    return k;
}
export function packApples(board, n) {
    const chain = board.chains.find((c)=>c.id === 'apples');
    if (chain && n > 0) chain.ledger.takenHome += n;
}
export function applesChain() {
    let bigs = [];
    let outlets = [];
    let carrier = null;
    let carrying = 0;
    let nextCarry = 0;
    const ledger = {
        picked: 0,
        lifted: 0,
        delivered: 0,
        takenHome: 0,
        gone: 0
    };
    const home = ()=>{
        ledger.takenHome += carrying;
        carrying = 0;
    };
    const chain = {
        id: 'apples',
        get ledger () {
            return ledger;
        },
        get carrier () {
            return carrier;
        },
        get carrying () {
            return carrying;
        },
        get outlets () {
            return outlets;
        },
        sync (board) {
            const posts = board.posts('apples');
            const before = bigs;
            bigs = posts.filter((p)=>p.role === 'basket').map((post)=>({
                    post,
                    store: board.store(bigKey(post.ref), heapBeside(board, post))
                }));
            for (const b of before)if (!bigs.some((x)=>x.store === b.store)) ledger.gone += board.count(b.store, 'apple');
            outlets = outletsOf(board, 'apples', outlets);
            if (bigs.length === 0 || outlets.length === 0) {
                if (carrier && board.plans.get(carrier)?.chain === chain) {
                    board.drop(carrier);
                    board.crowd.rethink(carrier);
                }
                if (carrier && board.claimedBy(carrier) === chain) board.unclaim(carrier);
                carrier = null;
                return;
            }
            carrier = keepHand(board, chain, carrier, bigs[0].post.cell, (p)=>p.work?.job === 'gardener');
        },
        step (_dt, _time, board) {
            if (carrier && carrier.mode === 'gone') carrier = null;
            void board;
        },
        offer (p, time, board) {
            if (!(time.isDay || time.isDawn)) return null;
            if (p === carrier) return carryPlan(board, p, time.isDay);
            if (board.claimedBy(p) || !canWork(p) || outlets.length === 0) return null;
            const any = outlets.some((o)=>board.count(o.store, 'apple') > o.coming);
            if (any) return buyerPlan(board, chain, p, outlets, 'apple', morning(time) ? APPLES.buyMorning : APPLES.buy, APPLES.reach, 'apples:buy');
            return buyerPlan(board, chain, p, outlets, 'apple', APPLES.buyEmpty, APPLES.reach, 'apples:buy', {
                empty: true
            });
        }
    };
    const carryPlan = (board, p, day)=>{
        if (!day || board.now < nextCarry || p.load) return null;
        const want = Math.max(1, Math.round(APPLES.carry));
        const from = bigs.filter((b)=>board.count(b.store, 'apple') >= (harvestTime(board) ? want : 1)).sort((a, b)=>board.count(b.store) - board.count(a.store))[0];
        if (!from) return null;
        const market = board.chains.find((c)=>c.id === 'market');
        const pitch = market?.pitchFor('fruit') ?? null;
        const to = (pitch && roomiest(board, p, [
            pitch
        ], from.post.cell, 1)) ?? roomiest(board, p, outlets, from.post.cell, 1);
        if (!to) return null;
        nextCarry = board.now + APPLES.carryGap;
        const plan = {
            chain,
            at: 0,
            steps: [
                board.stepAt(from.post.cell, {
                    ...from.post.dir !== undefined ? standAt(board, from.post, 0.15) : {
                        spot: null,
                        face: NaN
                    },
                    pose: 'tend',
                    linger: 1.3,
                    tag: 'apples:lift',
                    done: (q)=>{
                        let n = 0;
                        while(n < want && board.take(from.store, 'apple'))n++;
                        if (n === 0) return false;
                        carrying = n;
                        ledger.lifted += n;
                        q.load = 'apples';
                    }
                }),
                board.stepAt(to.post.cell, {
                    ...standAt(board, to.post, to.post.ref === 'stall' ? 0.18 : 0.05, -0.15),
                    pose: 'tend',
                    linger: 1.6,
                    load: 'apples',
                    tag: 'apples:deliver',
                    done: (q)=>{
                        while(carrying > 0 && board.put(to.store, 'apple', true)){
                            carrying--;
                            ledger.delivered++;
                        }
                        if (carrying > 0) home();
                        else q.load = null;
                    }
                })
            ],
            fail: ()=>home()
        };
        return plan;
    };
    return chain;
}
