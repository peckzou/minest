import { rand } from '../../../core/rand.js';
import { fxOf } from '../../fx/fx.js';
import { place } from '../../motion/pose.js';
import { canWork, homeCell, reaches, standAt } from '../hands.js';
export function washOut(time, rain) {
    return (time.isDay || time.isDawn) && rain < 0.25;
}
export function laundryChain() {
    let lines = [];
    let first = true;
    const show = (board, l)=>{
        const h = board.stage?.instance(l.post.ref);
        h?.setVisible(l.out);
    };
    const puff = (board, l)=>{
        if (!board.stage) return;
        const c = board.centre(l.post.cell);
        fxOf(board.stage).play({
            actor: 'puff',
            variant: 'dust'
        }, 0.5, (t, m)=>place(c.x, c.y + 0.9 + t * 0.2, c.z, 0, 0.5 + t * 0.6, 0.5 + t * 0.6, 0.5 + t * 0.6, m));
    };
    const chain = {
        id: 'laundry',
        get lines () {
            return lines;
        },
        sync (board) {
            const before = new Map(lines.map((l)=>[
                    l.post.ref,
                    l
                ]));
            lines = [
                ...board.posts('laundry').filter((p)=>p.role === 'line'),
                ...board.posts('activity').filter((p)=>p.role === 'hang-washing' && p.ref)
            ].map((post)=>{
                const had = before.get(post.ref);
                return {
                    post,
                    out: had?.out ?? true,
                    busy: had?.busy ?? null
                };
            });
        },
        step (_dt, time, board) {
            if (first && lines.length > 0) {
                first = false;
                for (const l of lines)l.out = washOut(time, board.weather.rain);
            }
            for (const l of lines){
                if (l.busy && !board.plans.has(l.busy)) l.busy = null;
                show(board, l);
            }
        },
        offer (p, time, board) {
            if (!canWork(p) || board.claimedBy(p)) return null;
            const want = washOut(time, board.weather.rain);
            const homeAt = homeCell(board, p);
            const l = lines.find((x)=>x.out !== want && !x.busy && (x.post.structure !== undefined ? x.post.structure === p.home : homeAt !== null && board.dist(homeAt, x.post.cell) <= 12) && reaches(board, p, x.post.cell));
            if (!l) return null;
            if (rand(p.seed, 'wash', p.trips) < 0.3) return null;
            const home = board.homeStep(p, {
                tag: 'laundry:home',
                load: 'washing'
            });
            if (!home) return null;
            l.busy = p;
            const up = board.stepAt(l.post.cell, {
                ...standAt(board, l.post, 0.28, 0.25),
                pose: 'wave',
                linger: 3,
                load: want ? 'washing' : null,
                tag: want ? 'laundry:hang' : 'laundry:take-in',
                done: (q)=>{
                    l.out = want;
                    l.busy = null;
                    puff(board, l);
                    q.load = 'washing';
                }
            });
            return {
                chain,
                at: 0,
                steps: [
                    up,
                    home
                ],
                fail: ()=>l.busy = null
            };
        }
    };
    return chain;
}
