import { CELL_H, DIR4, keyY, opposite } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { STALL } from '../../style/props.js';
import { heapSpots } from './board.js';
import { reaches, standAt } from './hands.js';
import { converse, middleOf, pictureOf, wantsIn } from './talk.js';
const FAR = 30;
export function outletSpots(board, post) {
    const out = opposite(post.dir ?? 0);
    const [fx, fz] = DIR4[out];
    if (post.ref === 'stall' && post.structure !== undefined) {
        const cell = board.shape?.structures.get(post.structure)?.cells[0];
        if (cell !== undefined) {
            const c = board.centre(cell);
            const y = keyY(cell) * CELL_H + STALL.counter;
            return [
                -0.24,
                0,
                0.24
            ].map((side, i)=>({
                    x: c.x + fx * 0.3 - fz * side,
                    y,
                    z: c.z + fz * 0.3 + fx * side,
                    yaw: Math.atan2(fx, fz) + Math.PI / 2 + i * 0.3
                }));
        }
    }
    return heapSpots(post.cell, out, board.centre(post.cell).y, -1, 0.17).slice(0, 3);
}
export function outletsOf(board, chain, before) {
    const was = new Map(before.map((o)=>[
            o.post.id,
            o
        ]));
    return board.posts(chain).filter((p)=>p.role === 'sell').map((post)=>({
            post,
            store: board.store(counterKey(post), outletSpots(board, post)),
            coming: was.get(post.id)?.coming ?? 0
        }));
}
export function counterKey(post) {
    return `counter:${post.structure ?? post.cell}:${post.ref}`;
}
export function counterOf(board, o) {
    const at = middleOf(o.store) ?? {
        ...board.centre(o.post.cell),
        y: board.centre(o.post.cell).y + 0.4
    };
    return {
        store: o.store,
        at
    };
}
export function roomiest(board, p, outlets, from, room = 2) {
    return outlets.filter((o)=>o.store.items.filter((x)=>x === null).length >= Math.min(room, o.store.spots.length) && reaches(board, p, o.post.cell) && board.walk(from, o.post.cell) <= FAR).sort((x, y)=>board.count(x.store) - board.count(y.store) || board.walk(from, x.post.cell) - board.walk(from, y.post.cell))[0] ?? null;
}
export function deliverStep(board, to, load, item, n, tag) {
    return board.stepAt(to.post.cell, {
        ...standAt(board, to.post, to.post.ref === 'stall' ? 0.18 : 0.05),
        pose: 'tend',
        linger: 1.4,
        load,
        tag,
        done: (q)=>{
            let k = 0;
            for(let i = 0; i < n; i++)if (board.put(to.store, item, true)) k++;
            if (k === 0) return false;
            q.load = null;
        }
    });
}
export function buyerPlan(board, chain, p, outlets, item, chance, reach, tag, opts = {}) {
    if (rand(p.seed, tag, p.trips) >= chance) return null;
    const here = p.cell;
    const own = {
        item,
        pic: pictureOf(item) ?? 'apple'
    };
    const wantAt = (o)=>opts.want ? opts.want(o) : own;
    const to = outlets.filter((o)=>{
        const w = wantAt(o);
        return w !== null && (opts.empty || board.count(o.store, w.item) > o.coming) && board.dist(o.post.cell, here) <= reach && reaches(board, p, o.post.cell) && board.walk(here, o.post.cell) <= reach * 1.5;
    }).sort((x, y)=>board.walk(here, x.post.cell) - board.walk(here, y.post.cell) || x.post.cell - y.post.cell)[0];
    if (!to) return null;
    const want = wantAt(to);
    const home = board.homeStep(p, {
        tag: `${tag}:home`,
        load: want.give ?? want.item
    });
    if (!home) return null;
    to.coming++;
    let counted = true;
    const arrived = ()=>{
        if (counted) to.coming = Math.max(0, to.coming - 1);
        counted = false;
    };
    const side = (rand(p.seed, `${tag}-side`, p.trips) - 0.5) * 0.4;
    const plan = {
        chain,
        at: 0,
        steps: [],
        fail: arrived
    };
    plan.steps.push(board.stepAt(to.post.cell, {
        ...standAt(board, to.post, to.post.ref === 'stall' ? 0.18 : 0.05, side),
        pose: 'chat',
        linger: 2.2,
        tag,
        done: (q)=>{
            arrived();
            return converse(board, q, plan, counterOf(board, to), want, ()=>opts.others ? opts.others(to) : wantsIn(board, to.store), home, tag);
        }
    }), home);
    return plan;
}
export function morning(time) {
    return time.isDawn || time.isDay && time.phase < 0.2;
}
