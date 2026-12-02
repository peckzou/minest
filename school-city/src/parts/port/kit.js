import { PATTERN } from '../../gen/mesh.js';
import { PALETTE, RAMPS } from '../../style/palette.js';
import { ball } from '../actors/kit.js';
import { stick } from '../actors/boats/hull.js';
export function member(b, a, c, w, h = w) {
    stick(b, a, c, w, h);
}
export function block(b, at, size, skip = []) {
    b.boxAt(at, size, skip.length ? {
        skip
    } : undefined);
}
export function lamp(b, at, r, color, ink) {
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `${ink}-cap`
    }, ()=>b.boxAt([
            at[0],
            at[1] + r * 0.6,
            at[2]
        ], [
            r * 2.3,
            r * 0.7,
            r * 2.3
        ]));
    b.with({
        color,
        pattern: PATTERN.glow,
        ink
    }, ()=>ball(b, at[0], at[1], at[2], r, r, r, 7, 4));
}
export function floodlight(b, at, w, ink) {
    b.with({
        color: PALETTE.metal,
        pattern: PATTERN.none,
        ink: `${ink}-box`
    }, ()=>b.boxAt([
            at[0],
            at[1],
            at[2] - 0.03
        ], [
            w,
            w * 0.55,
            0.06
        ]));
    b.with({
        color: PALETTE.yellow,
        pattern: PATTERN.glow,
        ink
    }, ()=>b.boxAt([
            at[0],
            at[1] + w * 0.06,
            at[2] + 0.01
        ], [
            w * 0.82,
            w * 0.4,
            0.025
        ]));
}
export function cranePaint(kind, look) {
    const l = Math.abs(Math.round(look));
    if (kind === 'medium') {
        const steel = l % 2 === 0 ? PALETTE.red : RAMPS.roof[2];
        return {
            steel,
            trim: PALETTE.white,
            house: steel,
            roof: PALETTE.white
        };
    }
    const steel = l % 2 === 0 ? RAMPS.roof[1] : RAMPS.roof[3];
    return {
        steel,
        trim: PALETTE.white,
        house: PALETTE.white,
        roof: steel
    };
}
export function containerColors() {
    return [
        PALETTE.red,
        RAMPS.roof[1],
        PALETTE.leafDark,
        RAMPS.roof[2],
        PALETTE.white,
        RAMPS.roof[3]
    ];
}
export function containerColor(look) {
    const all = containerColors();
    return all[(Math.round(look) % all.length + all.length) % all.length];
}
