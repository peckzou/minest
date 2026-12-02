import '../../../../school/activity.js';
import { getKind } from '../registry.js';
function validate(p) {
    if (!Array.isArray(p.stages) || p.stages.length < 2 || p.stages.length > 4) return 'stages: 2 to 4 specs';
    for (const [i, s] of p.stages.entries()){
        const kind = s && s.kind !== 'seq' ? getKind(s.kind) : undefined;
        if (!kind) return `stage ${i + 1}: unknown kind`;
        const why = kind.validate(s);
        if (why) return `stage ${i + 1}: ${why}`;
    }
    return null;
}
function create(p) {
    const subs = p.stages.map((s)=>getKind(s.kind).create(s));
    const state = {
        stage: 0,
        total: p.stages.length
    };
    return {
        state,
        get done () {
            return state.stage >= state.total;
        },
        act (a) {
            if (a.i !== state.stage || !subs[a.i]) return 'ignored';
            const r = subs[a.i].act(a.a);
            if (subs[a.i].done) state.stage++;
            return r;
        }
    };
}
function solve(p) {
    return p.stages.flatMap((s, i)=>getKind(s.kind).solve(s).map((a)=>({
                i,
                a
            })));
}
function mount(host, p, ctx) {
    let dead = false;
    let cur = null;
    const play = (i)=>{
        cur?.destroy();
        cur = null;
        if (dead) return;
        const s = p.stages[i];
        cur = getKind(s.kind).mount(host, s, {
            ...ctx,
            onDone: ()=>{
                if (i + 1 < p.stages.length) queueMicrotask(()=>play(i + 1));
                else ctx.onDone();
            }
        });
    };
    play(0);
    return {
        destroy () {
            dead = true;
            cur?.destroy();
            cur = null;
        }
    };
}
export const seq = {
    id: 'seq',
    validate,
    create,
    solve,
    mount
};
