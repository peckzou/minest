import { hash, rand } from '../core/rand.js';
import { allBehaviours, allSystems } from './discover.js';
class Posed {
    real;
    m = null;
    visible = null;
    params = null;
    constructor(real){
        this.real = real;
    }
    get base() {
        return this.real.base;
    }
    setMatrix(m) {
        const mine = this.m ??= new Array(16);
        for(let i = 0; i < 16; i++)mine[i] = m[i];
        this.real.setMatrix(m);
    }
    setVisible(v) {
        this.visible = v;
        this.real.setVisible(v);
    }
    setParams(a, b = 0, c = 0, d = 0) {
        this.params = [
            a,
            b,
            c,
            d
        ];
        this.real.setParams(a, b, c, d);
    }
    release() {}
    rebind(real) {
        this.real = real;
        if (this.m) real.setMatrix(this.m);
        if (this.visible !== null) real.setVisible(this.visible);
        if (this.params) real.setParams(...this.params);
    }
}
const NO_INSTANCE = {
    base: [
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1
    ],
    setMatrix () {},
    setVisible () {},
    setParams () {},
    release () {}
};
const randOf = (seed)=>(...p)=>rand(seed, ...p);
export function stateKey(category, item) {
    const at = item.at;
    if (at && 'socket' in at) return `${category}:${item.type}@${at.socket}`;
    return `${category}:${item.id}`;
}
export function createLife(stage, signals, opts = {}) {
    const behaviours = new Map();
    for (const b of opts.behaviours ?? allBehaviours())behaviours.set(`${b.category}:${b.type}`, b);
    let systems = [
        ...opts.systems ?? allSystems()
    ];
    const systemState = new Map();
    const running = new Map();
    let active = [];
    let town = null;
    let systemCtx = null;
    const reported = new Set();
    const report = (what, error)=>{
        if (reported.has(what)) return;
        reported.add(what);
        if (opts.onError) opts.onError(what, error);
        else console.error(`life: ${what} failed and was switched off`, error);
    };
    const dispose = (r)=>{
        try {
            r.behaviour.hooks.dispose?.(r.state, r.ctx);
        } catch (error) {
            report(`${r.behaviour.category} '${r.behaviour.type}' (dispose)`, error);
        }
    };
    const syncItems = (next)=>{
        const dressing = next.dressing;
        if (!dressing) return;
        const seen = new Set();
        const visit = (category, item)=>{
            const behaviour = behaviours.get(`${category}:${item.type}`);
            if (!behaviour) return;
            let k = stateKey(category, item);
            if (seen.has(k)) k = `${category}:${item.id}`;
            seen.add(k);
            const real = stage.instance(item.id) ?? NO_INSTANCE;
            const old = running.get(k);
            if (old && old.behaviour === behaviour) {
                old.ctx.item = item;
                old.ctx.shape = next.shape;
                old.ctx.dressing = dressing;
                old.ctx.instance.rebind(real);
                old.itemId = item.id;
                if (old.hash !== item.hash) {
                    old.hash = item.hash;
                    try {
                        behaviour.hooks.changed?.(old.state, old.ctx);
                    } catch (error) {
                        report(`${category} '${item.type}' (changed)`, error);
                        running.delete(k);
                    }
                }
                return;
            }
            if (old) dispose(old);
            const seed = hash(next.shape.world.seed, item.id);
            const ctx = {
                item,
                seed,
                rand: randOf(seed),
                shape: next.shape,
                dressing,
                instance: new Posed(real),
                stage
            };
            try {
                running.set(k, {
                    behaviour,
                    state: behaviour.hooks.create(item, ctx),
                    ctx,
                    hash: item.hash,
                    itemId: item.id
                });
            } catch (error) {
                running.delete(k);
                report(`${category} '${item.type}' (create)`, error);
            }
        };
        for (const p of dressing.props)visit('prop', p);
        for (const a of dressing.actors)visit('actor', a);
        for (const [k, r] of running){
            if (seen.has(k)) continue;
            dispose(r);
            running.delete(k);
        }
        active = [
            ...running.values()
        ];
    };
    return {
        get counts () {
            return {
                behaviours: active.length,
                systems: systems.length
            };
        },
        sync (next) {
            if (!systemCtx) {
                systemCtx = {
                    stage,
                    signals,
                    seed: next.shape.world.seed
                };
                const ok = [];
                for (const s of systems){
                    try {
                        systemState.set(s, s.create(systemCtx));
                        ok.push(s);
                    } catch (error) {
                        report(`system '${s.id}' (create)`, error);
                    }
                }
                systems = ok;
            }
            for (const s of systems){
                try {
                    s.sync?.(systemState.get(s), next, town, systemCtx);
                } catch (error) {
                    report(`system '${s.id}' (sync)`, error);
                }
            }
            syncItems(next);
            town = next;
        },
        update (dt) {
            if (systemCtx) {
                for(let i = 0; i < systems.length; i++){
                    const s = systems[i];
                    try {
                        s.update(systemState.get(s), dt, signals, systemCtx);
                    } catch (error) {
                        report(`system '${s.id}' (update)`, error);
                        systems = systems.filter((x)=>x !== s);
                        i--;
                    }
                }
            }
            let broken = false;
            for(let i = 0; i < active.length; i++){
                const r = active[i];
                try {
                    r.behaviour.hooks.update(r.state, dt, signals, r.ctx);
                } catch (error) {
                    report(`${r.behaviour.category} '${r.behaviour.type}' (update)`, error);
                    for (const [k, v] of running)if (v === r) running.delete(k);
                    broken = true;
                }
            }
            if (broken) active = [
                ...running.values()
            ];
        },
        dispose () {
            for (const r of running.values())dispose(r);
            running.clear();
            active = [];
            if (systemCtx) {
                for (const s of systems){
                    try {
                        s.dispose?.(systemState.get(s), systemCtx);
                    } catch (error) {
                        report(`system '${s.id}' (dispose)`, error);
                    }
                }
            }
            systemState.clear();
            systemCtx = null;
            town = null;
        }
    };
}
