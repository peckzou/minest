import { rand } from '../../../core/rand.js';
import { CHAINS } from '../../../style/town-life.js';
import { keepHand } from '../hands.js';
export function watchChain() {
    let beats = [];
    let watchman = null;
    let rounds = 0;
    const chain = {
        id: 'watch',
        sync (board) {
            beats = board.posts('watch').filter((p)=>p.role === 'beat').sort((a, b)=>Number(a.ref) - Number(b.ref));
            if (beats.length === 0) {
                if (watchman) board.unclaim(watchman);
                watchman = null;
                return;
            }
            watchman = keepHand(board, chain, watchman, beats[0].cell, (p)=>p.work === null);
        },
        offer (p, time, board) {
            if (p !== watchman || beats.length === 0 || !time.isNight) return null;
            rounds++;
            const steps = beats.map((b, i)=>{
                const c = board.centre(b.cell);
                const r = (what)=>rand(p.seed, 'beat', what, rounds, i);
                return board.stepAt(b.cell, {
                    spot: {
                        x: c.x + (r('x') - 0.5) * 0.3,
                        z: c.z + (r('z') - 0.5) * 0.3
                    },
                    face: r('face') * Math.PI * 2,
                    pose: 'look',
                    linger: CHAINS.watchStop,
                    load: 'lantern',
                    tag: `watch:beat${i}`,
                    done: (q)=>void (q.load = 'lantern')
                });
            });
            const home = board.homeStep(p, {
                tag: 'watch:home',
                load: 'lantern'
            });
            if (home) steps.push(home);
            return {
                chain,
                at: 0,
                steps
            };
        }
    };
    return chain;
}
