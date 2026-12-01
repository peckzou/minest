import { DIR4 } from '../../../core/grid.js';
import { rand } from '../../../core/rand.js';
import { TALK } from '../../../style/town-life.js';
import { canWork, reaches, standAt } from '../hands.js';
import { converse } from '../talk.js';
const CHEESE = {
    item: 'cheese',
    pic: 'cheese'
};
const JUG = {
    item: 'jug',
    pic: 'jug'
};
export function cargoChain() {
    let shops = [];
    const got = new Set();
    const chain = {
        id: 'cargo',
        sync (board) {
            shops = board.posts('trade').filter((p)=>p.role === 'to' && p.ref === 'door' && p.structure !== undefined);
        },
        step (_dt, _time, board) {
            for (const s of shops)if (!got.has(s.structure) && (board.stores.get(`trade:to:${s.structure}`)?.items.some((x)=>x !== null) ?? false)) got.add(s.structure);
        },
        offer (p, time, board) {
            if (!time.isDay || got.size === 0 || board.claimedBy(p) || !canWork(p)) return null;
            if (rand(p.seed, 'cargo:buy', p.trips) >= TALK.cargoBuy) return null;
            const to = shops.filter((s)=>got.has(s.structure) && board.dist(s.cell, p.cell) <= 18 && reaches(board, p, s.cell)).sort((a, b)=>board.dist(a.cell, p.cell) - board.dist(b.cell, p.cell) || a.cell - b.cell)[0];
            if (!to) return null;
            const want = rand(p.seed, 'cargo:what', p.trips) < 0.5 ? CHEESE : JUG;
            const home = board.homeStep(p, {
                tag: 'cargo:home',
                load: want.item
            });
            if (!home) return null;
            const c = board.centre(to.cell);
            const [fx, fz] = to.dir !== undefined ? DIR4[to.dir] : [
                0,
                0
            ];
            const counter = {
                store: null,
                at: {
                    x: c.x + fx * 0.45,
                    y: c.y + 0.4,
                    z: c.z + fz * 0.45
                }
            };
            const side = (rand(p.seed, 'cargo:side', p.trips) - 0.5) * 0.4;
            const plan = {
                chain,
                at: 0,
                steps: []
            };
            plan.steps.push(board.stepAt(to.cell, {
                ...standAt(board, to, 0.05, side),
                pose: 'chat',
                linger: 3,
                tag: 'cargo:buy',
                done: (q)=>converse(board, q, plan, counter, want, ()=>[
                            want === CHEESE ? JUG : CHEESE
                        ], home, 'cargo:buy')
            }), home);
            return plan;
        }
    };
    return chain;
}
