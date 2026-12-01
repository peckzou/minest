import { defineStyle } from '../core/style.js';
export const FENCE = defineStyle('fence', {
    height: 0.36,
    uneven: 0.025,
    picket: 0.09,
    perCell: 5,
    post: 0.1,
    postHeight: 0.44,
    gatePost: 0.08,
    leanChance: 0.3,
    lean: 0.05,
    gateHalf: 0.36,
    endInset: 0.08,
    butt: 0.1,
    railInset: 0.07,
    drop: 2,
    sag: 0.07,
    ironBars: 6,
    ironBar: 0.015,
    ironPost: 0.03,
    ironLight: 0.3,
    roofInset: 0.07
}, {
    height: [
        0.2,
        0.6,
        0.01
    ],
    uneven: [
        0,
        0.08,
        0.005
    ],
    picket: [
        0.04,
        0.12,
        0.005
    ],
    perCell: [
        3,
        8,
        1
    ],
    post: [
        0.06,
        0.16,
        0.01
    ],
    postHeight: [
        0.3,
        0.7,
        0.01
    ],
    gatePost: [
        0,
        0.3,
        0.01
    ],
    leanChance: [
        0,
        1,
        0.05
    ],
    lean: [
        0,
        0.15,
        0.005
    ],
    gateHalf: [
        0.25,
        0.45,
        0.01
    ],
    endInset: [
        0,
        0.2,
        0.01
    ],
    butt: [
        0,
        0.2,
        0.01
    ],
    railInset: [
        0,
        0.15,
        0.01
    ],
    drop: [
        1,
        4,
        1
    ],
    sag: [
        0,
        0.15,
        0.005
    ]
});
export const WALL = defineStyle('wall', {
    thick: 0.26,
    height: 0.3,
    coping: 0.05,
    pier: 0.36,
    pierHeight: 0.5,
    gardenHeight: 0.36,
    curtainThick: 0.3,
    curtainWalk: 0.44,
    parapet: 0.17,
    corbel: 0.045,
    band: 0.12,
    oversail: 0.03,
    merlon: 0.24,
    crenel: 0.14,
    merlonHeight: 0.12,
    batter: 0.15,
    batterOut: 0.05,
    slitEvery: 3,
    turret: 0.52,
    turretRise: 0.2,
    archHalf: 0.3,
    archSpring: 0.36,
    curtainSpring: 0.23,
    creepers: 0.4
}, {
    thick: [
        0.15,
        0.4,
        0.01
    ],
    height: [
        0.2,
        0.6,
        0.01
    ],
    coping: [
        0.02,
        0.1,
        0.005
    ],
    pier: [
        0.25,
        0.5,
        0.01
    ],
    pierHeight: [
        0.3,
        0.9,
        0.01
    ],
    gardenHeight: [
        0.2,
        0.6,
        0.01
    ],
    curtainThick: [
        0.2,
        0.45,
        0.01
    ],
    curtainWalk: [
        0.3,
        0.6,
        0.01
    ],
    parapet: [
        0.08,
        0.3,
        0.01
    ],
    corbel: [
        0.02,
        0.1,
        0.005
    ],
    band: [
        0.06,
        0.2,
        0.01
    ],
    oversail: [
        0,
        0.08,
        0.005
    ],
    merlon: [
        0.14,
        0.4,
        0.01
    ],
    crenel: [
        0.08,
        0.3,
        0.01
    ],
    merlonHeight: [
        0.06,
        0.24,
        0.01
    ],
    batter: [
        0,
        0.3,
        0.01
    ],
    batterOut: [
        0,
        0.12,
        0.005
    ],
    slitEvery: [
        1,
        6,
        1
    ],
    turret: [
        0.4,
        0.7,
        0.01
    ],
    turretRise: [
        0,
        0.5,
        0.01
    ],
    archHalf: [
        0.2,
        0.36,
        0.01
    ],
    archSpring: [
        0.2,
        0.5,
        0.01
    ],
    curtainSpring: [
        0.15,
        0.4,
        0.01
    ],
    creepers: [
        0,
        1,
        0.05
    ]
});
export const STAIRS = defineStyle('stairs', {
    steps: 4,
    inset: 0.05,
    cheek: 0.09,
    cheekRise: 0.06,
    nosing: 0.03,
    proud: 0.02,
    into: 0.075,
    uneven: 0.01,
    worn: 0.17,
    landingEvery: 3,
    landing: 0.4,
    newel: 0.14,
    newelRise: 0.14,
    rail: 0.8
}, {
    steps: [
        3,
        6,
        1
    ],
    inset: [
        0,
        0.15,
        0.01
    ],
    cheek: [
        0.05,
        0.16,
        0.01
    ],
    cheekRise: [
        0,
        0.2,
        0.01
    ],
    nosing: [
        0.01,
        0.06,
        0.005
    ],
    proud: [
        0,
        0.03,
        0.002
    ],
    into: [
        0,
        0.12,
        0.005
    ],
    uneven: [
        0,
        0.03,
        0.002
    ],
    worn: [
        0,
        0.5,
        0.01
    ],
    landingEvery: [
        2,
        6,
        1
    ],
    landing: [
        0.25,
        0.55,
        0.01
    ],
    newel: [
        0.08,
        0.2,
        0.01
    ],
    newelRise: [
        0,
        0.3,
        0.01
    ],
    rail: [
        0.5,
        1.2,
        0.05
    ]
});
