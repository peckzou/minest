import { MOTION } from '../../style/animation.js';
const KEEP_IDLE = 48;
export class Fx {
    stage;
    playing = [];
    idle = new Map();
    scratch = new Array(16).fill(0);
    keys = new WeakMap();
    constructor(stage){
        this.stage = stage;
    }
    get live() {
        return this.playing.length;
    }
    play(spec, seconds, pose, opts = {}) {
        let key = this.keys.get(spec);
        if (key === undefined) this.keys.set(spec, key = JSON.stringify(spec));
        let handle = this.idle.get(key)?.pop();
        if (!handle) {
            handle = this.stage.spawn(spec, this.scratch.fill(0));
            handle.setVisible(false);
        }
        this.playing.push({
            key,
            handle,
            age: -(opts.delay ?? 0),
            life: Math.max(1e-3, seconds),
            pose,
            smooth: opts.smooth ?? false,
            since: Infinity,
            shown: false,
            glow: opts.glow,
            done: opts.done
        });
    }
    update(dt) {
        const list = this.playing;
        const frame = 1 / MOTION.poseFps - 1e-4;
        let kept = 0;
        for(let i = 0; i < list.length; i++){
            const p = list[i];
            p.age += dt;
            if (p.age >= p.life) {
                this.retire(p);
                continue;
            }
            list[kept++] = p;
            if (p.age < 0) continue;
            p.since += dt;
            if (!p.smooth && p.since < frame) continue;
            p.since = 0;
            const t = p.age / p.life;
            p.pose(t, this.scratch);
            p.handle.setMatrix(this.scratch);
            if (p.glow) p.handle.setParams(p.glow(t));
            if (!p.shown) {
                p.shown = true;
                p.handle.setVisible(true);
            }
        }
        list.length = kept;
    }
    retire(p) {
        p.handle.setVisible(false);
        if (p.glow) p.handle.setParams(1);
        let pool = this.idle.get(p.key);
        if (!pool) this.idle.set(p.key, pool = []);
        if (pool.length < KEEP_IDLE) pool.push(p.handle);
        else p.handle.release();
        p.done?.();
    }
    dispose() {
        for (const p of this.playing){
            p.handle.release();
            p.done?.();
        }
        this.playing = [];
        for (const pool of this.idle.values())for (const h of pool)h.release();
        this.idle.clear();
    }
}
const byStage = new WeakMap();
export function fxOf(stage) {
    let fx = byStage.get(stage);
    if (!fx) byStage.set(stage, fx = new Fx(stage));
    return fx;
}
