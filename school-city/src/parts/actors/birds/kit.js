import { parseColor } from '../../../gen/mesh.js';
import { BIRDS } from '../../../style/birds.js';
import { PALETTE } from '../../../style/palette.js';
export function mix(a, b, t) {
    const [ar, ag, ab] = parseColor(a);
    const [br, bg, bb] = parseColor(b);
    return [
        Math.round(ar + (br - ar) * t),
        Math.round(ag + (bg - ag) * t),
        Math.round(ab + (bb - ab) * t)
    ];
}
export function birdColors() {
    return {
        gullGrey: mix(PALETTE.metal, PALETTE.white, 0.78),
        gullTip: mix(PALETTE.metal, PALETTE.ink, 0.3),
        pigeon: mix(PALETTE.metal, PALETTE.shallow, 0.78),
        pigeonLight: mix(PALETTE.metal, PALETTE.white, 0.74),
        pigeonDark: mix(PALETTE.metal, PALETTE.glass, 0.35),
        pigeonNeck: mix(PALETTE.magic, PALETTE.leafDark, 0.35),
        swift: mix(PALETTE.metal, PALETTE.trunk, 0.22),
        swiftPale: mix(PALETTE.metal, PALETTE.white, 0.7)
    };
}
export const SHAPES = {
    gull: {
        length: 0.3,
        wing: 0.27,
        shoulder: [
            0.026,
            0.086,
            0.004
        ]
    },
    pigeon: {
        length: 0.2,
        wing: 0.17,
        shoulder: [
            0.03,
            0.094,
            0.004
        ]
    },
    swift: {
        length: 0.16,
        wing: 0.2,
        shoulder: [
            0.013,
            0.03,
            0.022
        ]
    }
};
export function bodyScale(species) {
    const size = species === 'gull' ? BIRDS.gullSize : species === 'pigeon' ? BIRDS.pigeonSize : BIRDS.swiftSize;
    return size / SHAPES[species].length;
}
export function wingScale(species) {
    const size = species === 'gull' ? BIRDS.gullWing : species === 'pigeon' ? BIRDS.pigeonWing : BIRDS.swiftWing;
    return size / SHAPES[species].wing;
}
export function shoulderOf(species) {
    const s = bodyScale(species), p = SHAPES[species].shoulder;
    return [
        p[0] * s,
        p[1] * s,
        p[2] * s
    ];
}
export function sheet(b, p0, p1, p2, p3) {
    b.polygon([
        p0,
        p1,
        p2,
        p3
    ]);
    b.polygon([
        p3,
        p2,
        p1,
        p0
    ]);
}
export function wingPanels(b, side, stations, colors) {
    for(let i = 0; i + 1 < stations.length; i++){
        const [x0, l0, t0, y0] = stations[i];
        const [x1, l1, t1, y1] = stations[i + 1];
        b.setColor(colors[Math.min(i, colors.length - 1)]);
        sheet(b, [
            side * x0,
            y0,
            t0
        ], [
            side * x0,
            y0,
            l0
        ], [
            side * x1,
            y1,
            l1
        ], [
            side * x1,
            y1,
            t1
        ]);
    }
}
