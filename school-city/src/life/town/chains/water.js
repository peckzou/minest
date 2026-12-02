import { rand } from '../../../core/rand.js';
import { WATER_REACH } from '../../../rules/life/L52.water.rule.js';
import { CHAINS } from '../../../style/town-life.js';
import { canWork, homeCell, reaches, standAt } from '../hands.js';
export function waterChain() {
    let wells = [];
    const at = new Map();
    const chain = {
        id: 'water',
        sync (board) {
            wells = [
                ...board.posts('water'),
                ...board.posts('activity').filter((p)=>p.role === 'fetch-water')
            ];
            for (const [id, p] of at)if (!wells.some((w)=>w.id === id) || !board.plans.has(p)) at.delete(id);
        },
        offer (p, time, board) {
            if (wells.length === 0 || !canWork(p) || board.claimedBy(p) || !(time.isDay || time.isDawn)) return null;
            if (rand(p.seed, 'water', p.trips) >= CHAINS.water) return null;
            const home = homeCell(board, p);
            if (home === null) return null;
            let best = null;
            for (const w of wells){
                const holder = at.get(w.id);
                if (holder && board.plans.get(holder)?.chain === chain) continue;
                if (board.dist(w.cell, home) > WATER_REACH || !reaches(board, p, w.cell)) continue;
                if (!best || board.dist(w.cell, home) < board.dist(best.cell, home) || board.dist(w.cell, home) === board.dist(best.cell, home) && w.id < best.id) best = w;
            }
            if (!best) return null;
            const well = best;
            at.set(well.id, p);
            const stand = standAt(board, well, 0.24);
            const home_ = board.homeStep(p, {
                tag: 'water:home',
                load: 'bucket'
            });
            if (!home_) return null;
            const plan = {
                chain,
                at: 0,
                steps: [
                    board.stepAt(well.cell, {
                        ...stand,
                        pose: 'tend',
                        linger: CHAINS.fill,
                        tag: 'water:fill',
                        done: (q)=>{
                            q.load = 'bucket';
                            at.delete(well.id);
                        }
                    }),
                    home_
                ],
                fail: ()=>at.delete(well.id)
            };
            return plan;
        }
    };
    return chain;
}
