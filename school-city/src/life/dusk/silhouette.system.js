import { keyY } from '../../core/grid.js';
import { multiply } from '../../core/mat4.js';
import { hash, rand } from '../../core/rand.js';
import { curtainMesh, silhouetteMesh } from '../../parts/people/extras.js';
import { defineSystem } from '../api.js';
import { easeInOut } from '../motion/ease.js';
import { glowOf } from './glow.js';
import { houseDarkOf, houseGlowOf, isOccupied } from './occupancy.js';
import { houseOf, windowLight } from './window-light.behaviour.js';
const VARIANTS = new Set([
    'square',
    'tall',
    'arched',
    'shuttered',
    undefined
]);
export const PANE = {
    x: 0.085,
    y0: 0.05,
    z: -0.0293
};
const FIGURE = 0.14;
export const SILHOUETTES = {
    slots: 4,
    period: 8
};
export function actAt(act, t, side) {
    const edge = PANE.x;
    const width = (x)=>Math.max(0, Math.min(FIGURE, 2 * (edge - Math.abs(x))));
    if (act === 'cross') {
        const len = 2.6;
        if (t >= len) return {
            fx: 0,
            fw: 0,
            cw: 0,
            done: true
        };
        const x = -side * edge + side * 2 * edge * (t / len);
        return {
            fx: x,
            fw: width(x),
            cw: 0,
            done: false
        };
    }
    if (act === 'pause') {
        const len = 4.2;
        if (t >= len) return {
            fx: 0,
            fw: 0,
            cw: 0,
            done: true
        };
        const k = t < 1.1 ? easeInOut(t / 1.1) : t < 3.1 ? 1 : 1 - easeInOut((t - 3.1) / 1.1);
        const x = -side * edge * (1 - k);
        return {
            fx: x,
            fw: width(x),
            cw: 0,
            done: false
        };
    }
    const len = 6;
    if (t >= len) return {
        fx: 0,
        fw: 0,
        cw: 0,
        done: true
    };
    const k = t < 1.4 ? easeInOut(t / 1.4) : t < 4.6 ? 1 : 1 - easeInOut((t - 4.6) / 1.4);
    return {
        fx: 0,
        fw: 0,
        cw: edge * k,
        done: false
    };
}
export function windowLit(level, dark, storey, glow) {
    return level >= 0.98 && storey >= dark && glow >= 0.95;
}
const scratch = new Array(16).fill(0);
export default defineSystem({
    id: 'dusk.silhouettes',
    order: 30,
    create: ()=>{
        const state = {
            windows: [],
            houses: new Map(),
            slots: [],
            meshes: null
        };
        globalThis.__lcSilhouettes = state;
        return state;
    },
    sync (state, next) {
        const base = new Map();
        for (const s of next.shape.structures.values()){
            if (s.kind !== 'house') continue;
            let lo = Infinity;
            for (const c of s.cells)lo = Math.min(lo, keyY(c));
            base.set(s.id, lo);
        }
        const windows = [];
        for (const f of next.shape.features){
            if (f.type !== 'window' || f.cell === undefined || !VARIANTS.has(f.variant)) continue;
            const lo = base.get(f.structure);
            if (lo === undefined) continue;
            windows.push({
                socket: `${f.id}/window`,
                house: f.structure,
                storey: keyY(f.cell) - lo
            });
        }
        windows.sort((a, b)=>a.socket < b.socket ? -1 : a.socket > b.socket ? 1 : 0);
        state.houses = new Map();
        for (const a of next.dressing?.actors ?? []){
            if (a.type !== 'window-light' || a.home === undefined) continue;
            state.houses.set(a.home, houseOf(a.params ?? {}, hash(next.shape.world.seed, a.id)));
        }
        state.windows = windows.filter((w)=>state.houses.has(w.house));
        const live = new Set(windows.map((w)=>w.socket));
        for (const s of state.slots)if (s.window && !live.has(s.window.socket)) s.window = null;
    },
    update (state, _dt, signals, ctx) {
        const glow = glowOf(signals.time);
        const now = signals.time.seconds;
        while(state.slots.length < SILHOUETTES.slots)state.slots.push({
            figure: null,
            curtain: null,
            act: -1,
            window: null,
            kind: 'cross',
            side: 1,
            shown: false
        });
        const lit = (w)=>{
            const h = state.houses.get(w.house);
            if (!h) return false;
            const want = windowLight(h, signals.time, isOccupied(ctx.stage, w.house));
            return want.on === 1 && w.storey >= want.dark && windowLit(houseGlowOf(ctx.stage, w.house), houseDarkOf(ctx.stage, w.house), w.storey, glow);
        };
        state.slots.forEach((slot, k)=>{
            const t0 = now / SILHOUETTES.period + k / SILHOUETTES.slots;
            const n = Math.floor(t0);
            const t = (t0 - n) * SILHOUETTES.period;
            if (n !== slot.act) {
                slot.act = n;
                slot.window = null;
                const ws = state.windows;
                if (ws.length > 0 && glow >= 0.95 && rand(ctx.seed, 'sil', k, n) < 0.8) {
                    const start = Math.floor(rand(ctx.seed, 'sil-at', k, n) * ws.length);
                    const taken = new Set(state.slots.map((s)=>s.window?.socket));
                    for(let i = 0; i < ws.length; i++){
                        const w = ws[(start + i) % ws.length];
                        if (taken.has(w.socket) || !lit(w)) continue;
                        slot.window = w;
                        break;
                    }
                    const r = rand(ctx.seed, 'sil-kind', k, n);
                    slot.kind = r < 0.45 ? 'cross' : r < 0.8 ? 'pause' : 'curtain';
                    slot.side = rand(ctx.seed, 'sil-side', k, n) < 0.5 ? 1 : -1;
                }
            }
            const w = slot.window;
            const frame = w ? ctx.stage.socket(w.socket) : null;
            const a = w && frame && lit(w) ? actAt(slot.kind, t - 0.6, slot.side) : null;
            if (!a || a.done || t < 0.6) {
                if (w && frame && !lit(w)) slot.window = null;
                slot.figure?.setVisible(false);
                slot.curtain?.setVisible(false);
                slot.shown = false;
                return;
            }
            slot.shown = a.fw > 0.002 || a.cw > 0.002;
            state.meshes ??= {
                figure: silhouetteMesh(),
                curtain: curtainMesh()
            };
            const place = (h, x, w)=>{
                scratch.fill(0);
                scratch[0] = Math.max(1e-4, w);
                scratch[5] = 1;
                scratch[10] = 1;
                scratch[12] = x;
                scratch[13] = PANE.y0;
                scratch[14] = PANE.z;
                scratch[15] = 1;
                h.setMatrix(multiply(frame, scratch));
                h.setVisible(true);
            };
            if (a.fw > 0.002) {
                slot.figure ??= ctx.stage.spawnMesh(state.meshes.figure, frame);
                place(slot.figure, a.fx, a.fw);
            } else slot.figure?.setVisible(false);
            if (a.cw > 0.002) {
                slot.curtain ??= ctx.stage.spawnMesh(state.meshes.curtain, frame);
                place(slot.curtain, slot.side === 1 ? -PANE.x : PANE.x - a.cw, a.cw);
            } else slot.curtain?.setVisible(false);
        });
    },
    dispose (state) {
        for (const s of state.slots){
            s.figure?.release();
            s.curtain?.release();
        }
        state.slots = [];
    }
});
