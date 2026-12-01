import { DIR4, key } from '../../core/grid.js';
import { hash } from '../../core/rand.js';
import { harbour } from './berths.fact.js';
export const SHIP_LOOKS = 48;
export function shipCandidates(facts, ship) {
    return harbour(facts).plans.filter((p)=>p.ship === ship).map((plan)=>({
            anchor: key(plan.berth.x, 0, plan.berth.z),
            key: `${ship}:${plan.berth.key}`,
            data: plan
        }));
}
export function emitCall(ship, rule, c, out, ctx) {
    const b = c.data.berth;
    const id = out.actor({
        type: 'ship-call',
        variant: ship,
        at: null,
        params: {
            look: hash(ctx.seed, rule, 'look') % SHIP_LOOKS,
            x: b.x,
            z: b.z,
            along: b.along,
            cells: b.cells,
            out: b.out,
            dir: c.data.dir
        }
    });
    const [ax, az] = DIR4[b.along];
    const mid = Math.floor(b.cells / 2);
    for(let i = 0; i < b.cells; i++){
        if (i % 2 === 1 || Math.abs(i - mid) <= 1) continue;
        out.socket({
            type: 'haunt-ship',
            owner: id,
            name: `watch${i}`,
            cell: key(b.x + ax * i, b.level, b.z + az * i),
            dir: b.out
        });
    }
}
