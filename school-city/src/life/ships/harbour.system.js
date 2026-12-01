import { positionOf } from '../../core/mat4.js';
import { SEA_Y } from '../../core/grid.js';
import { mapEdge } from '../../rules/life/ship-routes.js';
import { SHIPS } from '../../style/ships.js';
import { defineSystem } from '../api.js';
import { swellAt } from '../boats/afloat.js';
import { fly, yawOf } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
import { ShipBody } from './body.js';
import { createHarbour } from './visit.js';
const kindOf = (call)=>call.variant === 'cog' ? 'cog' : call.variant === 'galley' ? 'galley' : call.variant === 'barge' ? 'barge' : call.variant === 'freighter' ? 'freighter' : 'galleon';
function poseStill(s, signals) {
    const now = onTwos(signals.time.seconds, s.phase);
    if (now === s.drawn) return;
    const step = Number.isNaN(s.drawn) ? 1 : Math.max(0, now - s.drawn);
    s.drawn = now;
    const w = signals.wind(s.x, s.z);
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
    const wind = {
        lee: w.dirX * cos - w.dirZ * sin,
        along: w.dirX * sin + w.dirZ * cos,
        strength: w.strength
    };
    s.body.trim(step, wind, SHIPS.sailTime);
    if (s.body.rig.oars) {
        s.body.rowing = s.body.canvas < 0.5 ? 1 : 0;
        s.body.stroke = (now / 2.2 + s.phase) % 1;
    }
    swellAt(now, s.phase, (s.body.rig.bow - s.body.rig.stern) * 0.35, w.strength, s.swell);
    const heel = -SHIPS.heel * Math.min(1, w.strength) * s.body.canvas * wind.lee;
    fly(s.x, SEA_Y + s.swell.heave * 0.6, s.z, s.yaw, s.swell.pitch * 0.4, s.swell.roll * 0.4 + heel, 1, s.m);
    const rig = s.body.rig;
    const out = Math.max(mapEdge(s.x + Math.sin(s.yaw) * (rig.bow + 1.5), s.z + Math.cos(s.yaw) * (rig.bow + 1.5)), mapEdge(s.x + Math.sin(s.yaw) * rig.stern, s.z + Math.cos(s.yaw) * rig.stern));
    s.body.setCut(out > -2.5);
    s.body.pose(s.m, Math.atan2(w.dirX, w.dirZ));
}
export default defineSystem({
    id: 'harbour',
    order: 40,
    create (ctx) {
        return {
            still: new Map(),
            harbour: createHarbour(ctx.stage, ctx.seed)
        };
    },
    sync (state, next, _prev, ctx) {
        const calls = (next.dressing?.actors ?? []).filter((a)=>a.type === 'ship-call');
        const seen = new Set();
        for (const call of calls){
            if (call.at === null) continue;
            seen.add(call.id);
            if (state.still.has(call.id)) continue;
            const base = ctx.stage.instance(call.id)?.base;
            if (!base) continue;
            const [x, , z] = positionOf(base);
            const look = Math.abs(Math.round(call.params?.look ?? 0));
            const set = call.params?.set ?? 1;
            const body = new ShipBody(ctx.stage, kindOf(call), look, base, set);
            state.still.set(call.id, {
                id: call.id,
                body,
                x,
                z,
                yaw: yawOf(base),
                phase: look * 0.137 % 1,
                drawn: NaN,
                swell: {
                    heave: 0,
                    roll: 0,
                    pitch: 0
                },
                m: new Array(16).fill(0)
            });
        }
        for (const [id, s] of state.still){
            if (!seen.has(id) && next.dressing) {
                s.body.release();
                state.still.delete(id);
            }
        }
        if (next.dressing) state.harbour.sync(next.shape, next.dressing, calls.filter((c)=>c.at === null).map((c)=>({
                id: c.id,
                kind: kindOf(c),
                call: c
            })));
    },
    update (state, dt, signals) {
        for (const s of state.still.values())poseStill(s, signals);
        state.harbour.update(dt, signals);
    },
    dispose (state) {
        for (const s of state.still.values())s.body.release();
        state.still.clear();
        state.harbour.dispose();
    }
});
