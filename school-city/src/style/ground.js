import { defineStyle } from '../core/style.js';
export const TREE = defineStyle('tree', {
    scale: 1.3,
    jitter: 0.12,
    lean: 0.07,
    lumps: 5,
    shadeMix: 0.22,
    sway: 0.9,
    companion: 0.55,
    mixRound: 0.5,
    mixCypress: 0.28,
    grove: 5,
    pineLevel: 4
}, {
    scale: [
        0.6,
        1.8,
        0.02
    ],
    jitter: [
        0,
        0.25,
        0.01
    ],
    lean: [
        0,
        0.2,
        0.01
    ],
    lumps: [
        3,
        8,
        1
    ],
    shadeMix: [
        0,
        0.6,
        0.02
    ],
    sway: [
        0,
        1,
        0.05
    ],
    companion: [
        0,
        1,
        0.05
    ],
    mixRound: [
        0,
        1,
        0.02
    ],
    mixCypress: [
        0,
        1,
        0.02
    ],
    grove: [
        2,
        12,
        1
    ],
    pineLevel: [
        1,
        6,
        1
    ]
});
export const FLOOR = defineStyle('floor', {
    pathMargin: 0.15,
    pathRound: 0.3,
    pathFillet: 0.12,
    pathWobble: 0.03,
    pathLift: 0.012,
    plazaLift: 0.03,
    gardenLift: 0.02,
    verge: 0.3,
    doorMargin: 0.04,
    kerb: 0.07,
    plazaBorder: 0.14,
    plazaRound: 0.06,
    gardenRound: 0.16,
    hedgeHeight: 0.2,
    hedgeWidth: 0.16,
    parkCells: 9,
    wheatCells: 4,
    wheatReach: 2,
    motifSquare: 5
}, {
    pathMargin: [
        0.05,
        0.3,
        0.01
    ],
    pathRound: [
        0,
        0.35,
        0.01
    ],
    pathFillet: [
        0,
        0.3,
        0.01
    ],
    pathWobble: [
        0,
        0.08,
        0.005
    ],
    pathLift: [
        0.004,
        0.04,
        0.002
    ],
    plazaLift: [
        0.004,
        0.06,
        0.002
    ],
    gardenLift: [
        0.004,
        0.06,
        0.002
    ],
    verge: [
        0,
        1,
        0.05
    ],
    doorMargin: [
        0,
        0.15,
        0.01
    ],
    kerb: [
        0.03,
        0.15,
        0.01
    ],
    plazaBorder: [
        0.05,
        0.3,
        0.01
    ],
    plazaRound: [
        0,
        0.3,
        0.01
    ],
    gardenRound: [
        0,
        0.4,
        0.01
    ],
    hedgeHeight: [
        0.1,
        0.4,
        0.01
    ],
    hedgeWidth: [
        0.08,
        0.3,
        0.01
    ],
    parkCells: [
        4,
        25,
        1
    ],
    wheatCells: [
        1,
        12,
        1
    ],
    wheatReach: [
        1,
        5,
        1
    ],
    motifSquare: [
        3,
        9,
        1
    ]
});
