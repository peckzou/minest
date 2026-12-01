import { boatPose } from '../mischief/boatwreck.js';
import { notePose } from '../ships/ferry.system.js';
import { standAside } from '../ships/news.js';
import { SEA_Y } from '../../core/grid.js';
import { alongRoute, routeLength, waterMask, waterRoute } from '../../rules/life/waterway.js';
import { BOATS } from '../../style/boats.js';
import { defineBehaviour } from '../api.js';
import { angleDelta, glide } from '../motion/ease.js';
import { fly } from '../motion/pose.js';
import { onTwos } from '../motion/twos.js';
import { swellAt, wakeRing } from './afloat.js';
export const ROW_SPEED = 0.5;
const STROKES = 0.55;
const WAIT = 30;
const WAIT_MORE = 60;
const endsOf = (p)=>[
        [
            p.ax ?? 0,
            p.az ?? 0
        ],
        [
            p.bx ?? 0,
            p.bz ?? 0
        ]
    ];
export default defineBehaviour({
    actor: 'rower',
    create (item, ctx) {
        const ends = endsOf(item.params ?? {});
        const [a, b] = ends;
        return {
            shape: null,
            water: null,
            ends,
            at: 0,
            rowing: false,
            waitLeft: 6 + ctx.rand('first') * 20,
            waits: 0,
            route: [
                a
            ],
            leg: 0,
            legLen: 1,
            stroke: 0,
            x: a[0],
            z: a[1],
            yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
            wake: 0,
            phase: ctx.rand('swell'),
            swell: {
                heave: 0,
                roll: 0,
                pitch: 0
            },
            drawn: NaN,
            m: new Array(16).fill(0),
            slow: 1
        };
    },
    changed (state, ctx) {
        state.ends = endsOf(ctx.item.params ?? {});
    },
    update (state, dt, signals, ctx) {
        if (ctx.shape !== state.shape) {
            state.shape = ctx.shape;
            state.water = waterMask(ctx.shape.facts);
            if (state.rowing) {
                const route = waterRoute(state.water, [
                    state.x,
                    state.z
                ], state.ends[state.at], 0.15);
                if (route) {
                    state.route = route;
                    state.leg = 0;
                    state.legLen = Math.max(0.01, routeLength(route));
                }
            }
        }
        const px = state.x, pz = state.z;
        let heading = state.yaw;
        let surge = 0;
        if (!state.rowing) {
            const [tx, tz] = state.ends[state.at];
            const k = glide(0.8, dt);
            state.x += (tx - state.x) * k;
            state.z += (tz - state.z) * k;
            state.waitLeft -= dt;
            if (state.waitLeft <= 0) {
                const to = state.at === 0 ? 1 : 0;
                const route = signals.time.isDay && state.water ? waterRoute(state.water, [
                    state.x,
                    state.z
                ], state.ends[to], 0.15) : null;
                if (route) {
                    state.route = route;
                    state.leg = 0;
                    state.legLen = Math.max(0.01, routeLength(route));
                    state.at = to;
                    state.rowing = true;
                } else state.waitLeft = 10;
            }
        } else {
            state.stroke += STROKES * dt;
            const pull = Math.max(0, Math.sin(state.stroke * Math.PI * 2));
            surge = pull;
            state.leg = Math.min(state.legLen, state.leg + ROW_SPEED * (0.45 + 1.1 * pull) * dt * state.slow);
            const p = alongRoute(state.route, state.leg);
            state.x = p.x;
            state.z = p.z;
            heading = Math.atan2(p.dx, p.dz);
            if (state.leg >= state.legLen) {
                state.rowing = false;
                state.waitLeft = WAIT + ctx.rand('wait', state.waits++) * WAIT_MORE;
            }
        }
        state.yaw += angleDelta(state.yaw, heading) * glide(BOATS.turn, dt);
        state.wake += Math.hypot(state.x - px, state.z - pz);
        if (state.wake > 0.9) {
            state.wake = 0;
            wakeRing(ctx.stage, state.x - Math.sin(state.yaw) * 0.3, state.z - Math.cos(state.yaw) * 0.3, BOATS.rowBeam * 0.6, 1.8, BOATS.wakeLife);
        }
        const now = onTwos(signals.time.seconds, state.phase);
        if (now !== state.drawn) {
            state.drawn = now;
            swellAt(now, state.phase, BOATS.rowLength, signals.wind(state.x, state.z).strength, state.swell);
        }
        const aside = standAside(ctx.stage, state, state.x, state.z, state.yaw, dt, ctx.item.id);
        state.slow = aside.slow;
        fly(aside.x, SEA_Y + state.swell.heave, aside.z, state.yaw, state.swell.pitch - surge * 0.035, state.swell.roll, 1, state.m);
        boatPose(ctx.stage, ctx.item.id, 'rower', state.m, signals.time.seconds);
        ctx.instance.setMatrix(state.m);
        notePose(ctx.stage, ctx.item.id, state.m, 'rower');
    }
});
