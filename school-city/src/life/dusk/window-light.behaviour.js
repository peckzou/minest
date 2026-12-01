import { CELL_H } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { DUSKY } from '../../style/animation.js';
import { defineBehaviour } from '../api.js';
import { approach } from '../motion/ease.js';
import { dawnProgress, eveningSeconds, nightProgress } from './evening.js';
import { canGlow, glowOf } from './glow.js';
import { isOccupied, setHouseGlow } from './occupancy.js';
export const RAMP = 20;
export const BAKER_AT = 0.8;
const OFF = {
    on: 0,
    dark: 0
};
const ON = {
    on: 1,
    dark: 0
};
const spell = (h, seconds)=>Math.floor(seconds / DUSKY.nightSpell + rand(h.seed, 'spell-phase'));
export function windowLight(h, time, occupied) {
    if (time.isDay) return OFF;
    if (h.inn) return ON;
    if (!occupied) return OFF;
    if (time.isDawn) {
        const dp = dawnProgress(time);
        if (h.baker) return dp < 0.7 ? ON : OFF;
        if (h.owl) return dp < 0.5 ? ON : OFF;
        return dp >= h.early ? ON : OFF;
    }
    const np = nightProgress(time);
    if (h.baker && np >= BAKER_AT) return ON;
    if (h.shop) return np > 0 ? OFF : ON;
    if (eveningSeconds(time) < h.order * RAMP) return OFF;
    if (np === 0) return ON;
    const s = spell(h, time.seconds);
    if (h.owl) return np > 0.15 && rand(h.seed, 'owl-off', s) < DUSKY.owlOff ? OFF : ON;
    if (np <= h.bedtime) return ON;
    if (np <= h.bedtime + DUSKY.upstairsLater && h.storeys > 1) return {
        on: 1,
        dark: h.storeys - 1
    };
    if (np > 0.5 && rand(h.seed, 'wake', s) < DUSKY.wakeUp) return {
        on: 1,
        dark: Math.max(0, h.storeys - 1)
    };
    return OFF;
}
export function wantsLight(h, time, occupied) {
    return windowLight(h, time, occupied).on;
}
export const SHOP_LEAD = 0.75;
export function shopLead(h, time) {
    if (!(h.shop || h.inn) || time.isDay) return 0;
    return DUSKY.shopRamp > 0 ? SHOP_LEAD * Math.min(1, eveningSeconds(time) / DUSKY.shopRamp) : SHOP_LEAD;
}
export function houseOf(p, seed) {
    const n = (k, d)=>typeof p[k] === 'number' ? p[k] : d;
    return {
        order: n('order', 0),
        shop: n('shop', 0) === 1,
        inn: n('inn', 0) === 1,
        baker: n('baker', 0) === 1,
        owl: n('owl', 0) === 1,
        bedtime: n('bedtime', 2),
        early: n('early', 2),
        storeys: Math.max(1, n('storeys', 1)),
        seed
    };
}
export default defineBehaviour({
    actor: 'window-light',
    create (item, ctx) {
        const floor = ctx.instance.base[13] ?? 0;
        return {
            house: houseOf(item.params ?? {}, ctx.seed),
            level: -1,
            dark: 0,
            floor,
            lift: null,
            held: -1
        };
    },
    changed (state, ctx) {
        state.house = houseOf(ctx.item.params ?? {}, ctx.seed);
        state.floor = ctx.instance.base[13] ?? 0;
    },
    update (state, dt, signals, ctx) {
        const time = signals.time;
        const home = ctx.item.home;
        if (home === undefined) return;
        if (!canGlow(glowOf(time))) {
            if (state.lift) {
                state.lift.setParams(1);
                state.lift.release();
                state.lift = null;
            }
            state.level = -1;
            state.dark = 0;
            setHouseGlow(ctx.stage, home, 1, 0);
            return;
        }
        const want = windowLight(state.house, time, isOccupied(ctx.stage, home));
        state.level = state.level < 0 ? want.on : approach(state.level, want.on, DUSKY.houseFade > 0 ? dt / DUSKY.houseFade : 1);
        if (want.on === 1) state.dark = want.dark;
        setHouseGlow(ctx.stage, home, state.level, state.dark);
        const lead = shopLead(state.house, time);
        if (state.level >= 1 && lead === 0 && state.dark === 0 && !state.lift) return;
        if (!state.lift || state.held !== home) {
            state.lift?.release();
            state.lift = ctx.stage.liftStructure(home);
            state.held = home;
        }
        const below = state.dark > 0 ? state.floor + state.dark * CELL_H - 0.02 : 0;
        state.lift?.setParams(state.level, 0, lead, below);
    },
    dispose (state) {
        if (state.lift) {
            state.lift.setParams(1);
            state.lift.release();
        }
    }
});
