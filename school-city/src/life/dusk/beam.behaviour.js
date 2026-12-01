import { SEA_Y } from '../../core/grid.js';
import { positionOf } from '../../core/mat4.js';
import { hash, rand } from '../../core/rand.js';
import { DUSKY } from '../../style/animation.js';
import { TIME } from '../../style/time.js';
import { defineBehaviour } from '../api.js';
import { place } from '../motion/pose.js';
import { partPhases } from '../signals.js';
export function beamLevel(time) {
    const loop = TIME.day + TIME.dusk + TIME.night + TIME.dawn;
    const fade = Math.max(0.01, DUSKY.beamFade);
    const p = partPhases();
    if (time.isNight) return Math.min(1, (time.phase - p.night.start) * loop / fade);
    if (time.isDawn) return Math.max(0, 1 - (time.phase - p.dawn.start) * loop / fade);
    return 0;
}
export function beamYaw(seconds, seed) {
    return (seconds / DUSKY.beamTurn + rand(seed, 'beam')) % 1 * Math.PI * 2;
}
const scratch = new Array(16).fill(0);
function turn(state, signals, ctx, y) {
    const level = beamLevel(signals.time);
    if (level <= 0) {
        if (state.shown) {
            state.shown = false;
            ctx.instance.setVisible(false);
        }
        return;
    }
    const seed = hash(ctx.shape.world.seed, 'lighthouse', ctx.item.home ?? 0);
    const [x, by, z] = positionOf(ctx.instance.base);
    place(x, y ?? by, z, beamYaw(signals.time.seconds, seed), 1, 1, 1, scratch);
    ctx.instance.setMatrix(scratch);
    ctx.instance.setParams(level);
    if (!state.shown) {
        state.shown = true;
        ctx.instance.setVisible(true);
    }
}
export const beam = defineBehaviour({
    actor: 'lighthouse-beam',
    create (_item, ctx) {
        ctx.instance.setVisible(false);
        return {
            shown: false
        };
    },
    update (state, _dt, signals, ctx) {
        turn(state, signals, ctx, null);
    }
});
export const glow = defineBehaviour({
    actor: 'beam-glow',
    create (_item, ctx) {
        ctx.instance.setVisible(false);
        return {
            shown: false
        };
    },
    update (state, _dt, signals, ctx) {
        turn(state, signals, ctx, SEA_Y + 0.02);
    }
});
