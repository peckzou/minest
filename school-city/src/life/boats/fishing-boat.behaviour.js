import { boatPose } from '../mischief/boatwreck.js';
import { SEA_Y } from '../../core/grid.js';
import { seaLane } from '../../rules/life/sea-lanes.fact.js';
import { alongRoute, routeLength, waterMask, waterRoute } from '../../rules/life/waterway.js';
import { BOATS } from '../../style/boats.js';
import { defineBehaviour } from '../api.js';
import { angleDelta, easeInOut, glide } from '../motion/ease.js';
import { fly } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
import { rockBy, swellAt, wakeRing } from './afloat.js';
import { entryRoute, notePose, townLive } from '../ships/ferry.system.js';
import { standAside } from '../ships/news.js';
import { floatingAt, poseFloating, refloat } from './floating.js';
export const FISH_SPEED = 0.9;
export const wantsOut = (time)=>time.isDawn || time.isDay;
const news = new WeakMap();
export function fishingBoatOf(stage) {
    return news.get(stage) ?? null;
}
function startLeg(state, tx, tz) {
    const from = [
        state.x,
        state.z
    ], to = [
        tx,
        tz
    ];
    state.route = state.water && waterRoute(state.water, from, to, 0.18) || [
        from,
        to
    ];
    state.leg = 0;
    state.legLen = Math.max(0.01, routeLength(state.route));
}
export default defineBehaviour({
    actor: 'fishing-boat',
    create (item, ctx) {
        const p = item.params ?? {};
        const moored = item.at !== null ? floatingAt(ctx.instance.base, ctx.rand('swell'), BOATS.fishLength, BOATS.fishBeam) : null;
        const bx = p.berthX ?? 0, bz = p.berthZ ?? 0, byaw = p.berthYaw ?? 0;
        return {
            arrives: moored === null && townLive(ctx.stage),
            moored,
            mode: 'berth',
            started: false,
            shape: null,
            lane: null,
            bx,
            bz,
            byaw,
            x: bx,
            z: bz,
            yaw: byaw,
            route: [
                [
                    bx,
                    bz
                ]
            ],
            leg: 1,
            legLen: 1,
            water: null,
            s: 0,
            turnHome: 0,
            wake: 0,
            phase: ctx.rand('swell'),
            swell: {
                heave: 0,
                roll: 0,
                pitch: 0
            },
            bank: 0,
            drawn: NaN,
            m: new Array(16).fill(0)
        };
    },
    changed (state, ctx) {
        if (state.moored) refloat(state.moored, ctx.instance.base);
        const p = ctx.item.params ?? {};
        state.bx = p.berthX ?? state.bx;
        state.bz = p.berthZ ?? state.bz;
        state.byaw = p.berthYaw ?? state.byaw;
    },
    update (state, dt, signals, ctx) {
        if (state.moored) {
            poseFloating(state.moored, signals, ctx.instance, ctx.stage, ctx.dressing, 0, {
                id: ctx.item.id,
                type: 'fishing-boat'
            });
            return;
        }
        if (ctx.shape !== state.shape) {
            state.shape = ctx.shape;
            state.water = waterMask(ctx.shape.facts);
            const lane = seaLane(ctx.shape.facts);
            state.lane = lane.kind === 'none' ? null : lane;
            if (state.lane && state.mode === 'lane') state.s = state.lane.nearest(state.x, state.z);
        }
        const lane = state.lane;
        const out = wantsOut(signals.time) && lane !== null;
        if (!state.started) {
            state.started = true;
            const toward = !state.arrives ? null : out ? [
                lane.at(lane.nearest(state.bx, state.bz)).x,
                lane.at(lane.nearest(state.bx, state.bz)).z
            ] : [
                state.bx,
                state.bz
            ];
            const route = toward && state.water ? entryRoute(state.water, toward[0], toward[1]) : null;
            if (route) {
                state.route = route;
                state.leg = 0;
                state.legLen = Math.max(0.01, routeLength(route));
                state.x = route[0][0];
                state.z = route[0][1];
                state.yaw = Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]);
                state.s = lane ? lane.nearest(toward[0], toward[1]) : 0;
                state.mode = out ? 'out' : 'home';
            } else if (out) {
                state.s = (lane.nearest(state.bx, state.bz) + lane.length * 0.3 * ctx.rand('start')) % lane.length;
                const p = lane.at(state.s);
                state.x = p.x;
                state.z = p.z;
                state.yaw = Math.atan2(p.dx, p.dz);
                state.mode = 'lane';
            }
        }
        if (out && state.mode === 'berth') {
            const s = lane.nearest(state.bx, state.bz);
            const p = lane.at(s);
            state.s = s;
            startLeg(state, p.x, p.z);
            state.mode = 'out';
        } else if (!out && state.mode === 'lane' && lane) {
            state.turnHome = lane.nearest(state.bx, state.bz);
            state.mode = 'return';
        } else if (!out && (state.mode === 'out' || state.mode === 'return' && !lane)) {
            startLeg(state, state.bx, state.bz);
            state.mode = 'home';
        } else if (out && (state.mode === 'return' || state.mode === 'home')) {
            state.mode = 'lane';
            if (lane) state.s = lane.nearest(state.x, state.z);
        }
        const aside = standAside(ctx.stage, state, state.x, state.z, state.yaw, dt, ctx.item.id);
        dt *= aside.slow;
        const px = state.x, pz = state.z;
        let heading;
        if (state.mode === 'out' || state.mode === 'home') {
            const here = alongRoute(state.route, (state.legLen > 2 ? state.leg : easeInOut(state.leg)) * state.legLen);
            const align = Math.max(0.12, Math.cos(Math.min(Math.PI / 2, Math.abs(angleDelta(state.yaw, Math.atan2(here.dx, here.dz))))));
            state.leg = Math.min(1, state.leg + FISH_SPEED * dt * align / state.legLen);
            const t = state.legLen > 2 ? state.leg : easeInOut(state.leg);
            const p = alongRoute(state.route, t * state.legLen);
            state.x = p.x;
            state.z = p.z;
            heading = Math.atan2(p.dx, p.dz);
            if (state.leg >= 1) {
                if (state.mode === 'out') state.mode = 'lane';
                else state.mode = 'berth';
            }
        } else if ((state.mode === 'lane' || state.mode === 'return') && lane) {
            const v = FISH_SPEED * (state.mode === 'return' ? 1 : 0.6) * dt;
            let ahead = (state.turnHome - state.s) % lane.length;
            if (ahead < 0) ahead += lane.length;
            const back = state.mode === 'return' && ahead > lane.length / 2;
            state.s = ((state.s + (back ? -v : v)) % lane.length + lane.length) % lane.length;
            if (state.mode === 'return' && Math.min(ahead, lane.length - ahead) <= v) {
                startLeg(state, state.bx, state.bz);
                state.mode = 'home';
            }
            const p = lane.at(state.s);
            const k = glide(1.5, dt);
            state.x += (p.x - state.x) * k;
            state.z += (p.z - state.z) * k;
            heading = back ? Math.atan2(-p.dx, -p.dz) : Math.atan2(p.dx, p.dz);
        } else {
            heading = state.byaw;
            const k = glide(1.2, dt);
            state.x += (state.bx - state.x) * k;
            state.z += (state.bz - state.z) * k;
        }
        const turn = angleDelta(state.yaw, heading) * glide(BOATS.turn, dt);
        state.yaw += turn;
        const rate = dt > 0 ? turn / dt : 0;
        state.bank += (Math.max(-0.1, Math.min(0.1, -rate * 0.35)) - state.bank) * Math.min(1, dt * 3);
        const moved = Math.hypot(state.x - px, state.z - pz);
        state.wake += moved;
        if (state.wake > 1.1) {
            state.wake = 0;
            wakeRing(ctx.stage, state.x - Math.sin(state.yaw) * 0.45, state.z - Math.cos(state.yaw) * 0.45, BOATS.fishBeam * 0.6, 2.2, BOATS.wakeLife);
        }
        news.set(ctx.stage, {
            x: state.x,
            z: state.z,
            homeward: state.mode === 'home' || state.mode === 'return'
        });
        const now = onTwos(signals.time.seconds, state.phase);
        if (now !== state.drawn) {
            state.drawn = now;
            swellAt(now, state.phase, BOATS.fishLength, signals.wind(state.x, state.z).strength, state.swell);
            rockBy(ctx.stage, state.x, state.z, signals.time.seconds, state.swell);
        }
        fly(aside.x, SEA_Y + state.swell.heave, aside.z, state.yaw, state.swell.pitch, state.swell.roll + state.bank, 1, state.m);
        boatPose(ctx.stage, ctx.item.id, 'fishing-boat', state.m, signals.time.seconds);
        ctx.instance.setMatrix(state.m);
        notePose(ctx.stage, ctx.item.id, state.m, 'fishing-boat');
    },
    dispose (_state, ctx) {
        news.delete(ctx.stage);
    }
});
