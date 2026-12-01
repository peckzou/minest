import { phrase } from '../../core/phrase.js';
import { scenesOf } from '../town/scenes.js';
const byStage = new WeakMap();
export function raidsOf(stage) {
    let r = byStage.get(stage);
    if (!r) {
        let listeners = [];
        const over = ()=>{
            raids.claimed.clear();
            raids.looted.clear();
            if (raids.scene && raids.board) scenesOf(raids.board).end(raids.scene);
            raids.scene = null;
        };
        const raids = {
            list: [],
            get current () {
                return raids.list[raids.list.length - 1] ?? null;
            },
            auto: true,
            why: '',
            count: 0,
            lastAt: -Infinity,
            shape: null,
            dressing: null,
            board: null,
            start: null,
            claimed: new Map(),
            looted: new Set(),
            scene: null,
            handles: ()=>0,
            summon (s) {
                if (!raids.start) return phrase('the town is not ready yet');
                return raids.start(s);
            },
            end () {
                const all = raids.list;
                raids.list = [];
                for (const raid of all)raid.end(raids.board);
                over();
            },
            remove (raid) {
                raid.end(raids.board);
                raids.list = raids.list.filter((x)=>x !== raid);
                for (const [sid, n] of raids.claimed)if (n === raid.n) raids.claimed.delete(sid);
                if (raids.list.length === 0) over();
            },
            on (fn) {
                listeners.push(fn);
                return ()=>{
                    listeners = listeners.filter((f)=>f !== fn);
                };
            },
            emit (s) {
                for (const fn of listeners)fn(s);
            }
        };
        byStage.set(stage, r = raids);
    }
    return r;
}
