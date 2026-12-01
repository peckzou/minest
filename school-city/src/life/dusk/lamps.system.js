import { CELL_H, key } from '../../core/grid.js';
import { positionOf } from '../../core/mat4.js';
import { rand } from '../../core/rand.js';
import { DUSKY, MOTION } from '../../style/animation.js';
import { defineSystem } from '../api.js';
import { dawnProgress, eveningSeconds } from './evening.js';
import { canGlow, glowOf, litParam } from './glow.js';
export const LAMP_TYPES = new Set([
    'lamp',
    'hanging-lantern',
    'bunting'
]);
const SOFT = {
    bunting: 0.55
};
const tables = new WeakMap();
export function lightLamp(stage, propId) {
    const lamp = tables.get(stage)?.byId.get(propId);
    if (!lamp) return false;
    lamp.early = true;
    return true;
}
export function deferLamp(stage, propId, seconds) {
    const lamp = tables.get(stage)?.byId.get(propId);
    if (!lamp) return false;
    if (!lamp.early) lamp.at = Math.max(lamp.at, seconds);
    return true;
}
export function lampOrder(shape, lamps, seed) {
    const streets = new Map();
    for (const l of lamps){
        const cell = key(Math.floor(l.pos[0]), Math.max(0, Math.round(l.pos[1] / CELL_H)), Math.floor(l.pos[2]));
        const floor = shape.floorAt.get(cell);
        const group = floor !== undefined ? `f${floor}` : `g${Math.floor(l.pos[0] / 6)}:${Math.floor(l.pos[2] / 6)}`;
        const list = streets.get(group);
        if (list) list.push(l);
        else streets.set(group, [
            l
        ]);
    }
    const out = new Map();
    for (const [group, list] of streets){
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const l of list){
            x0 = Math.min(x0, l.pos[0]);
            x1 = Math.max(x1, l.pos[0]);
            z0 = Math.min(z0, l.pos[2]);
            z1 = Math.max(z1, l.pos[2]);
        }
        const alongX = x1 - x0 >= z1 - z0;
        const flip = rand(seed, 'lamps', group, 'end') < 0.5 ? 1 : -1;
        list.sort((a, b)=>flip * (alongX ? a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2] : a.pos[2] - b.pos[2] || a.pos[0] - b.pos[0]) || (a.id < b.id ? -1 : 1));
        const start = rand(seed, 'lamps', group, 'start') * DUSKY.lampSpread;
        const gap = Math.min(DUSKY.lampGap, 15 / Math.max(1, list.length - 1));
        list.forEach((l, i)=>out.set(l.id, start + i * gap));
    }
    return out;
}
export function catching(since) {
    if (since < 0) return 0;
    const t = DUSKY.lampCatch <= 0 ? 1 : since / DUSKY.lampCatch;
    if (t >= 1) return 1;
    const frame = Math.floor(t * DUSKY.lampCatch * MOTION.poseFps);
    return [
        0.75,
        0.3,
        0.9,
        0.55,
        1
    ][Math.min(4, frame)];
}
export default defineSystem({
    id: 'dusk.lamps',
    order: 20,
    create (ctx) {
        const state = {
            lamps: [],
            byId: new Map(),
            dressing: null,
            wasDay: true
        };
        tables.set(ctx.stage, state);
        return state;
    },
    sync (state, next, _prev, ctx) {
        const dressing = next.dressing;
        if (!dressing || dressing === state.dressing) return;
        state.dressing = dressing;
        const found = [];
        for (const p of dressing.props){
            if (!LAMP_TYPES.has(p.type)) continue;
            const handle = ctx.stage.instance(p.id);
            found.push({
                id: p.id,
                handle,
                pos: handle ? positionOf(handle.base) : [
                    0,
                    0,
                    0
                ],
                bright: SOFT[p.type] ?? 1
            });
        }
        const order = lampOrder(next.shape, found, ctx.seed);
        const byId = new Map();
        state.lamps = found.map((f)=>{
            const lamp = {
                id: f.id,
                bright: f.bright,
                handle: f.handle,
                at: order.get(f.id) ?? 0,
                early: state.byId.get(f.id)?.early ?? false,
                shown: NaN
            };
            byId.set(f.id, lamp);
            return lamp;
        });
        state.byId = byId;
    },
    update (state, _dt, signals) {
        if (state.lamps.length === 0) return;
        const time = signals.time;
        const glow = glowOf(time);
        if (!canGlow(glow)) {
            if (state.wasDay) return;
            state.wasDay = true;
            for (const l of state.lamps){
                l.early = false;
                l.shown = 1;
                l.handle?.setParams(1);
            }
            return;
        }
        state.wasDay = false;
        const evening = eveningSeconds(time);
        const dawn = dawnProgress(time);
        for(let i = 0; i < state.lamps.length; i++){
            const l = state.lamps[i];
            let level;
            if (time.isDawn) {
                level = dawn * 3 > l.at % 15 / 15 ? 0 : 1;
            } else {
                if (l.early && evening < l.at) l.at = evening;
                level = catching(evening - l.at);
            }
            const a = litParam(level * l.bright, glow);
            if (a !== l.shown) {
                l.shown = a;
                l.handle?.setParams(a);
            }
        }
    },
    dispose (_state, ctx) {
        tables.delete(ctx.stage);
    }
});
