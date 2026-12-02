import { boatPose } from '../mischief/boatwreck.js';
import { SEA_Y, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { seaLane } from '../../rules/life/sea-lanes.fact.js';
import { BOATS } from '../../style/boats.js';
import { defineBehaviour } from '../api.js';
import { angleDelta, clamp01, glide } from '../motion/ease.js';
import { fly } from '../motion/pose.js';
import { Twos } from '../motion/twos.js';
import { swellAt, wakeRing } from './afloat.js';
import { floatingAt, poseFloating, refloat } from './floating.js';
import { alongRoute, routeLength, waterMask } from '../../rules/life/waterway.js';
import { entryRoute, notePose, townLive } from '../ships/ferry.system.js';
import { giveWay } from '../ships/news.js';
import { Sails } from './sails.js';
const GAP = 6;
const smooth = (t)=>{
    const x = clamp01(t);
    return x * x * (3 - 2 * x);
};
const fleets = new WeakMap();
function fleetOf(stage) {
    let f = fleets.get(stage);
    if (!f) fleets.set(stage, f = new Map());
    return f;
}
function sailIn(state, ctx, signals, dt) {
    const c = state.coming;
    c.s = Math.min(c.len, c.s + BOATS.speed * 0.8 * dt);
    const p = alongRoute(c.route, c.s);
    state.x = p.x;
    state.z = p.z;
    state.yaw += angleDelta(state.yaw, Math.atan2(p.dx, p.dz)) * glide(BOATS.turn * 2, dt);
    const wind = signals.wind(state.x, state.z);
    const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
    const step = state.twos.tick(dt);
    if (step > 0) {
        swellAt(signals.time.seconds, state.phase, BOATS.sailLength, wind.strength, state.swell);
        state.sails.trim(step, wind.dirX * cos - wind.dirZ * sin, wind.dirX * sin + wind.dirZ * cos, wind.strength);
    }
    fly(state.x, SEA_Y + state.swell.heave, state.z, state.yaw, state.swell.pitch, state.swell.roll * 0.5, 1, state.m);
    boatPose(ctx.stage, ctx.item.id, 'sailboat', state.m, signals.time.seconds);
    ctx.instance.setMatrix(state.m);
    notePose(ctx.stage, ctx.item.id, state.m, 'sailboat');
    state.sails.pose(state.m);
    if (c.s >= c.len - 1e-6) state.coming = null;
}
export function pointOfSail(off) {
    const reach = smooth((off - 0.35) / 1.1);
    const run = 1 - 0.18 * smooth((off - 2.3) / 0.8);
    return (BOATS.beatSpeed + (1 - BOATS.beatSpeed) * reach) * run;
}
function follow(state, ctx, signals, dt) {
    if (ctx.shape !== state.shape) {
        state.shape = ctx.shape;
        const lane = seaLane(ctx.shape.facts);
        if (lane.kind === 'none') state.lane = null;
        else {
            if (!state.started) {
                const params = ctx.item.params;
                const count = Math.max(1, params?.count ?? 1);
                state.place.s = ((params?.index ?? 0) + 0.35 * ctx.rand('berth')) / count * lane.length;
                const p = lane.at(state.place.s);
                state.x = p.x;
                state.z = p.z;
                state.yaw = Math.atan2(p.dx, p.dz);
                state.started = true;
                if (state.arrives) {
                    const route = entryRoute(waterMask(ctx.shape.facts), p.x, p.z);
                    if (route) {
                        state.coming = {
                            route,
                            len: routeLength(route),
                            s: 0
                        };
                        state.x = route[0][0];
                        state.z = route[0][1];
                    }
                }
            } else {
                state.place.s = lane.nearest(state.x, state.z);
                const p = lane.at(state.place.s);
                state.offX = state.x - p.x;
                state.offZ = state.z - p.z;
            }
            state.lane = lane;
        }
    }
    const lane = state.lane;
    if (!lane) return;
    if (state.coming) {
        sailIn(state, ctx, signals, dt);
        return;
    }
    const wind = signals.wind(state.x, state.z);
    const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
    const lee = wind.dirX * cos - wind.dirZ * sin;
    const along = wind.dirX * sin + wind.dirZ * cos;
    const off = Math.acos(Math.min(1, Math.max(-1, -along)));
    let want = Math.max(BOATS.speedMin, BOATS.speed * pointOfSail(off) * (0.4 + 0.6 * Math.min(1, wind.strength / 0.55)));
    let gap = Infinity;
    for (const other of fleetOf(ctx.stage).values()){
        if (other === state.place) continue;
        let d = (other.s - state.place.s) % lane.length;
        if (d < 0) d += lane.length;
        gap = Math.min(gap, d);
    }
    if (gap < GAP) want *= smooth((gap - GAP / 2) / (GAP / 2));
    const yieldTo = giveWay(ctx.stage, state.x, state.z, state.yaw, 2.8, ctx.item.id);
    want *= yieldTo.slow;
    state.offX += yieldTo.px * dt;
    state.offZ += yieldTo.pz * dt;
    state.offX = Math.min(SIZE_X - 0.8 - state.x, Math.max(0.8 - state.x, state.offX));
    state.offZ = Math.min(SIZE_Z - 0.8 - state.z, Math.max(0.8 - state.z, state.offZ));
    state.speed += (want - state.speed) * glide(0.9, dt);
    if (yieldTo.slow < 1) state.speed = Math.min(state.speed, want);
    state.place.s = (state.place.s + state.speed * dt) % lane.length;
    const p = lane.at(state.place.s);
    const fade = yieldTo.px !== 0 || yieldTo.pz !== 0 ? 1 : 1 - glide(0.8, dt);
    state.offX *= fade;
    state.offZ *= fade;
    const px = state.x, pz = state.z;
    state.x = p.x + state.offX;
    state.z = p.z + state.offZ;
    state.yaw += angleDelta(state.yaw, Math.atan2(p.dx, p.dz)) * glide(BOATS.turn, dt);
    state.wake += Math.hypot(state.x - px, state.z - pz);
    const step = state.twos.tick(dt);
    if (step > 0) {
        swellAt(signals.time.seconds, state.phase, BOATS.sailLength, wind.strength, state.swell);
        state.sails.trim(step, lee, along, wind.strength);
        const heel = -BOATS.heel * Math.min(1, wind.strength) * state.sails.fill * Math.sin(off);
        state.heel += (heel - state.heel) * Math.min(1, step * 3);
        if (state.wake > 0.55) {
            state.wake = 0;
            wakeRing(ctx.stage, state.x - sin * BOATS.sailLength * 0.4, state.z - cos * BOATS.sailLength * 0.4, 0.1, 3.4, 1.9);
        }
    }
    const sw = state.swell;
    fly(state.x, SEA_Y + sw.heave, state.z, state.yaw, sw.pitch + 0.03 * Math.min(1, state.speed / BOATS.speed), sw.roll * 0.5 + state.heel, 1, state.m);
    boatPose(ctx.stage, ctx.item.id, 'sailboat', state.m, signals.time.seconds);
    ctx.instance.setMatrix(state.m);
    notePose(ctx.stage, ctx.item.id, state.m, 'sailboat');
    state.sails.pose(state.m);
}
export default defineBehaviour({
    actor: 'sailboat',
    create (item, ctx) {
        const phase = ctx.rand('swell');
        const state = {
            moored: item.at ? floatingAt(ctx.instance.base, phase, BOATS.sailLength, BOATS.sailBeam) : null,
            shape: null,
            dressing: null,
            lane: null,
            place: {
                s: 0
            },
            x: 0,
            z: 0,
            offX: 0,
            offZ: 0,
            yaw: 0,
            speed: BOATS.speed * 0.6,
            heel: 0,
            swell: {
                heave: 0,
                roll: 0,
                pitch: 0
            },
            twos: new Twos(ctx.rand('twos')),
            phase,
            wake: 0,
            sails: new Sails(ctx.stage, Math.abs(Math.round(item.params?.look ?? 0)), ctx.instance.base),
            started: false,
            coming: null,
            arrives: !item.at && townLive(ctx.stage),
            m: new Array(16).fill(0)
        };
        if (!item.at) fleetOf(ctx.stage).set(item.id, state.place);
        return state;
    },
    changed (state, ctx) {
        if (state.moored) refloat(state.moored, ctx.instance.base);
    },
    update (state, dt, signals, ctx) {
        const f = state.moored;
        if (!f) {
            follow(state, ctx, signals, dt);
            return;
        }
        const wind = signals.wind(f.x, f.z);
        const sin = Math.sin(f.yaw), cos = Math.cos(f.yaw);
        const lee = wind.dirX * cos - wind.dirZ * sin, along = wind.dirX * sin + wind.dirZ * cos;
        const step = state.twos.tick(dt);
        if (step > 0) state.sails.trim(step, lee, along, wind.strength);
        const heel = -BOATS.heel * 0.5 * Math.min(1, wind.strength) * state.sails.fill * Math.sqrt(Math.max(0, 1 - along * along));
        if (poseFloating(f, signals, ctx.instance, ctx.stage, ctx.dressing, heel, {
            id: ctx.item.id,
            type: 'sailboat'
        })) state.sails.pose(f.m);
    },
    dispose (state, ctx) {
        state.sails.release();
        fleetOf(ctx.stage).delete(ctx.item.id);
    }
});
