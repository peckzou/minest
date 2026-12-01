import { defineStyle } from '../core/style.js';
export const FOUNTAIN = defineStyle('fountain', {
    basinRadius: 0.44,
    bowlRadius: 0.26,
    basinHeight: 0.24,
    bowlHeight: 0.56,
    height: 0.77,
    falls: 5,
    smallRadius: 0.36,
    pierHeight: 0.44,
    wellRadius: 0.27,
    wellHeight: 0.34,
    wellRoof: 0.88,
    dishRadius: 0.27,
    dishHeight: 0.5,
    squareSides: 3
}, {
    basinRadius: [
        0.3,
        0.48,
        0.01
    ],
    bowlRadius: [
        0.15,
        0.35,
        0.01
    ],
    basinHeight: [
        0.12,
        0.4,
        0.01
    ],
    bowlHeight: [
        0.4,
        0.75,
        0.01
    ],
    height: [
        0.6,
        1,
        0.01
    ],
    falls: [
        0,
        8,
        1
    ],
    smallRadius: [
        0.2,
        0.46,
        0.01
    ],
    pierHeight: [
        0.3,
        0.7,
        0.01
    ],
    wellRadius: [
        0.18,
        0.36,
        0.01
    ],
    wellHeight: [
        0.2,
        0.5,
        0.01
    ],
    wellRoof: [
        0.7,
        1.1,
        0.01
    ],
    dishRadius: [
        0.12,
        0.3,
        0.01
    ],
    dishHeight: [
        0.3,
        0.7,
        0.01
    ],
    squareSides: [
        1,
        4,
        1
    ]
});
export const STALL = defineStyle('stall', {
    halfWidth: 0.4375,
    ridgeZ: -0.09,
    ridgeY: 0.9,
    frontZ: 0.3,
    frontY: 0.67,
    backZ: -0.43,
    backY: 0.71,
    sag: 0.025,
    valance: 0.085,
    sway: 0.6,
    eaveSway: 0.16,
    counter: 0.375,
    askew: 0.035,
    dockReach: 3
}, {
    halfWidth: [
        0.3,
        0.46,
        0.0125
    ],
    ridgeZ: [
        -0.3,
        0.2,
        0.01
    ],
    ridgeY: [
        0.7,
        1.1,
        0.01
    ],
    frontZ: [
        0.1,
        0.45,
        0.01
    ],
    frontY: [
        0.5,
        0.9,
        0.01
    ],
    backZ: [
        -0.46,
        -0.2,
        0.01
    ],
    backY: [
        0.5,
        0.9,
        0.01
    ],
    sag: [
        0,
        0.08,
        0.005
    ],
    valance: [
        0,
        0.16,
        0.005
    ],
    sway: [
        0,
        1,
        0.05
    ],
    eaveSway: [
        0,
        0.5,
        0.02
    ],
    counter: [
        0.25,
        0.5,
        0.005
    ],
    askew: [
        0,
        0.15,
        0.005
    ],
    dockReach: [
        1,
        8,
        1
    ]
});
