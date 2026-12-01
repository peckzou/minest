import { CHAINS } from '../../../style/town-life.js';
import { canWork, keepHand, standAt } from '../hands.js';
import { buyerPlan, deliverStep, morning, outletsOf, roomiest } from '../market.js';
export function fishChain() {
    let catches = [];
    let outlets = [];
    const fishers = new Map();
    let next = 0;
    const chain = {
        id: 'fish',
        sync (board) {
            catches = board.posts('fish').filter((p)=>p.role === 'catch');
            outlets = outletsOf(board, 'fish', outlets);
            for (const [id, p] of fishers){
                if (catches.some((c)=>c.id === id)) continue;
                if (board.claimedBy(p) === chain) board.unclaim(p);
                fishers.delete(id);
            }
            for (const c of catches){
                const had = fishers.get(c.id) ?? null;
                const hand = keepHand(board, chain, had, c.cell, (p)=>p.work?.job === 'fisher' && p.work.structure === c.structure);
                if (hand) fishers.set(c.id, hand);
                else fishers.delete(c.id);
            }
        },
        offer (p, time, board) {
            if (!(time.isDay || time.isDawn)) return null;
            const post = catches.find((c)=>fishers.get(c.id) === p);
            if (post) {
                if (board.now < next) return null;
                const pitch = board.chains.find((c)=>c.id === 'market')?.pitchFor('fish') ?? null;
                const to = (pitch && roomiest(board, p, [
                    pitch
                ], post.cell)) ?? roomiest(board, p, outlets, post.cell);
                if (!to) return null;
                next = board.now + CHAINS.fishGap;
                return {
                    chain,
                    at: 0,
                    steps: [
                        board.stepAt(post.cell, {
                            ...standAt(board, post, 0.3),
                            pose: 'fish',
                            linger: CHAINS.fishing,
                            tag: 'fish:fishing',
                            done: (q)=>void (q.load = 'fish')
                        }),
                        deliverStep(board, to, 'fish', 'fishes', 3, 'fish:deliver')
                    ]
                };
            }
            if (board.claimedBy(p) || !canWork(p)) return null;
            return buyerPlan(board, chain, p, outlets, 'fishes', morning(time) ? CHAINS.fishBuyMorning : CHAINS.fishBuy, CHAINS.buyReach, 'fish:buy');
        }
    };
    return chain;
}
