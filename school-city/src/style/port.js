import { defineStyle } from '../core/style.js';
export const PORT = defineStyle('port', {
    minLength: 6,
    minDepth: 3,
    boxL: 1.72,
    boxW: 0.74,
    boxH: 0.4,
    yardFill: 0.55,
    mediumPortal: 1.55,
    mediumJib: 3.3,
    mediumReachMin: 1.1,
    mediumReachMax: 3.15,
    largeBoomY: 3.25,
    largeOut: 4.2,
    largeBack: 3.7,
    mediumCycle: 12,
    largeCycle: 16,
    movesMin: 6,
    movesMax: 10,
    cranesMoving: 4,
    cranesPhone: 2,
    cranesLow: 1,
    boomTime: 7,
    freightersMax: 2,
    freightersPhone: 1,
    freighterStay: 95,
    freighterHold: 80,
    freighterWeight: 12,
    smokeEvery: 0.55,
    workers: 2,
    workersPhone: 1,
    unpackGoods: 4
}, {
    minLength: [
        4,
        12,
        1
    ],
    minDepth: [
        2,
        6,
        1
    ],
    boxL: [
        1,
        1.95,
        0.01
    ],
    boxW: [
        0.4,
        0.95,
        0.01
    ],
    boxH: [
        0.2,
        0.8,
        0.01
    ],
    yardFill: [
        0,
        1,
        0.05
    ],
    mediumPortal: [
        0.8,
        2.5,
        0.05
    ],
    mediumJib: [
        2,
        4.5,
        0.05
    ],
    mediumReachMin: [
        0.5,
        2,
        0.05
    ],
    mediumReachMax: [
        2,
        4.4,
        0.05
    ],
    largeBoomY: [
        2,
        5,
        0.05
    ],
    largeOut: [
        2.5,
        6,
        0.1
    ],
    largeBack: [
        1.5,
        5,
        0.1
    ],
    mediumCycle: [
        4,
        30,
        0.5
    ],
    largeCycle: [
        4,
        30,
        0.5
    ],
    movesMin: [
        0,
        20,
        1
    ],
    movesMax: [
        0,
        30,
        1
    ],
    cranesMoving: [
        0,
        4,
        1
    ],
    cranesPhone: [
        0,
        4,
        1
    ],
    cranesLow: [
        0,
        4,
        1
    ],
    boomTime: [
        1,
        20,
        0.5
    ],
    freightersMax: [
        0,
        4,
        1
    ],
    freightersPhone: [
        0,
        4,
        1
    ],
    freighterStay: [
        20,
        300,
        5
    ],
    freighterHold: [
        0,
        300,
        5
    ],
    freighterWeight: [
        0,
        30,
        1
    ],
    smokeEvery: [
        0.2,
        3,
        0.05
    ],
    workers: [
        0,
        4,
        1
    ],
    workersPhone: [
        0,
        4,
        1
    ],
    unpackGoods: [
        0,
        8,
        1
    ]
});
