import { defineStyle } from '../core/style.js';
export const MOTION = defineStyle('motion', {
    poseFps: 12,
    overshoot: 1.70158
}, {
    poseFps: [
        4,
        60,
        1
    ],
    overshoot: [
        0,
        4,
        0.05
    ]
});
export const FEEDBACK = defineStyle('feedback', {
    landTime: 0.28,
    landDrop: 0.4,
    landSquash: 0.85,
    landStretch: 1.08,
    landImpact: 0.3,
    landHeavy: 0.3,
    landMin: 0.14,
    dustPuffs: 6,
    dustTime: 0.45,
    dustReach: 1.0,
    dustSize: 0.3,
    wobbleTime: 0.3,
    wobbleDegrees: 2,
    wobbleCycles: 1.6,
    wobbleMax: 8,
    wobbleCells: 40,
    morphTime: 0.2,
    morphSquash: 0.72,
    sparkles: 6,
    sparkleTime: 0.5,
    sparkleReach: 0.7,
    removeTime: 0.2,
    removePuffs: 5,
    removeCells: 6,
    popOutMax: 10,
    popGap: 0.1,
    popTime: 0.24,
    popMany: 18,
    quietAbove: 24,
    unlockTime: 0.62,
    unlockStars: 14,
    unlockStarTime: 1.25,
    unlockReach: 1.15,
    unlockStarSize: 0.42
}, {
    landTime: [
        0.1,
        0.8,
        0.01
    ],
    landDrop: [
        0,
        1,
        0.05
    ],
    landSquash: [
        0.5,
        1,
        0.01
    ],
    landStretch: [
        1,
        1.4,
        0.01
    ],
    landImpact: [
        0.1,
        0.6,
        0.01
    ],
    landHeavy: [
        0,
        2,
        0.05
    ],
    dustPuffs: [
        0,
        12,
        1
    ],
    dustTime: [
        0.1,
        1,
        0.01
    ],
    dustReach: [
        0.2,
        1.5,
        0.02
    ],
    dustSize: [
        0.04,
        0.3,
        0.01
    ],
    wobbleTime: [
        0.1,
        1,
        0.01
    ],
    wobbleDegrees: [
        0,
        8,
        0.25
    ],
    wobbleCycles: [
        0.5,
        4,
        0.1
    ],
    morphTime: [
        0.05,
        0.6,
        0.01
    ],
    morphSquash: [
        0.4,
        1,
        0.01
    ],
    sparkles: [
        0,
        12,
        1
    ],
    sparkleTime: [
        0.1,
        1.2,
        0.02
    ],
    removeTime: [
        0.05,
        0.6,
        0.01
    ],
    popGap: [
        0,
        0.4,
        0.01
    ],
    popTime: [
        0.05,
        0.8,
        0.01
    ],
    unlockTime: [
        0.2,
        1.5,
        0.02
    ],
    unlockStars: [
        0,
        24,
        1
    ],
    unlockStarTime: [
        0.4,
        2.5,
        0.05
    ],
    unlockReach: [
        0.3,
        3,
        0.05
    ],
    unlockStarSize: [
        0.1,
        0.9,
        0.02
    ]
});
export const WINDY = defineStyle('windy', {
    smokePuffs: 3,
    smokePuffsBusy: 4,
    smokeLife: 4.6,
    smokeRise: 1.0,
    smokeLean: 0.3,
    smokeSize: 0.16,
    smokeGrow: 3.1,
    smokeOpacity: 0.62,
    smokeOpacityBusy: 0.82,
    smokeOpacityNight: 0.3,
    sailSpeed: 1.9,
    sailIdle: 0.12,
    sailInertia: 0.6,
    vaneTurn: 2.4,
    vaneHunt: 0.35,
    ringEvery: 2.6,
    ringLife: 2.2,
    ringGrow: 2.6
}, {
    smokePuffs: [
        0,
        6,
        1
    ],
    smokePuffsBusy: [
        0,
        8,
        1
    ],
    smokeLife: [
        1,
        8,
        0.1
    ],
    smokeRise: [
        0.2,
        2,
        0.05
    ],
    smokeLean: [
        0,
        2,
        0.02
    ],
    smokeSize: [
        0.03,
        0.4,
        0.005
    ],
    smokeGrow: [
        1,
        4,
        0.1
    ],
    smokeOpacity: [
        0,
        1,
        0.01
    ],
    smokeOpacityBusy: [
        0,
        1,
        0.01
    ],
    smokeOpacityNight: [
        0,
        1,
        0.01
    ],
    sailSpeed: [
        0,
        6,
        0.1
    ],
    sailIdle: [
        0,
        1,
        0.02
    ],
    sailInertia: [
        0.1,
        4,
        0.1
    ],
    vaneTurn: [
        0.2,
        8,
        0.1
    ],
    vaneHunt: [
        0,
        1,
        0.05
    ],
    ringEvery: [
        0.5,
        8,
        0.1
    ],
    ringLife: [
        0.5,
        5,
        0.1
    ],
    ringGrow: [
        1,
        5,
        0.1
    ]
});
export const DUSKY = defineStyle('dusky', {
    shopRamp: 4,
    nightOwls: 0.167,
    earlyRisers: 0.3,
    bedFrom: 0.04,
    bedTo: 0.42,
    upstairsLater: 0.06,
    owlOff: 0.22,
    wakeUp: 0.04,
    nightSpell: 24,
    houseFade: 0.5,
    lampGap: 1.4,
    lampSpread: 7,
    lampCatch: 0.45,
    beamTurn: 9,
    beamWidth: 0.11,
    beamReach: 9,
    beamReachPerStorey: 1.2,
    beamFade: 3
}, {
    shopRamp: [
        0,
        12,
        0.5
    ],
    nightOwls: [
        0,
        1,
        0.01
    ],
    earlyRisers: [
        0,
        1,
        0.01
    ],
    upstairsLater: [
        0,
        0.3,
        0.01
    ],
    owlOff: [
        0,
        1,
        0.01
    ],
    wakeUp: [
        0,
        0.5,
        0.01
    ],
    nightSpell: [
        4,
        120,
        1
    ],
    bedFrom: [
        0,
        1,
        0.01
    ],
    bedTo: [
        0,
        1,
        0.01
    ],
    houseFade: [
        0,
        3,
        0.05
    ],
    lampGap: [
        0.1,
        5,
        0.1
    ],
    lampSpread: [
        0,
        20,
        0.5
    ],
    lampCatch: [
        0,
        2,
        0.05
    ],
    beamTurn: [
        3,
        30,
        0.5
    ],
    beamWidth: [
        0.03,
        0.4,
        0.01
    ],
    beamReach: [
        3,
        24,
        0.5
    ],
    beamReachPerStorey: [
        0,
        4,
        0.1
    ],
    beamFade: [
        0,
        10,
        0.5
    ]
});
export const MECHANISMS = defineStyle('mechanisms', {
    capTurn: 0.35,
    capMaxSpeed: 0.3,
    pealTime: 14,
    bellSwing: 0.75,
    bellPeriod: 1.7,
    jetBeads: 3,
    jetFall: 0.7,
    signSwing: 0.45,
    signSpring: 9,
    signDamp: 1.4
}, {
    capTurn: [
        0.02,
        3,
        0.01
    ],
    capMaxSpeed: [
        0.02,
        3,
        0.01
    ],
    pealTime: [
        0,
        60,
        1
    ],
    bellSwing: [
        0,
        1.4,
        0.05
    ],
    bellPeriod: [
        0.6,
        4,
        0.1
    ],
    jetBeads: [
        0,
        8,
        1
    ],
    jetFall: [
        0.2,
        2,
        0.05
    ],
    signSwing: [
        0,
        1.2,
        0.05
    ],
    signSpring: [
        1,
        30,
        0.5
    ],
    signDamp: [
        0,
        8,
        0.1
    ]
});
export const DOORS = defineStyle('doors', {
    openTime: 0.45,
    shutTime: 0.65,
    linger: 0.8,
    reach: 1.0,
    lead: 0.6,
    clear: 0.5,
    wait: 0.36,
    shopSpread: 18
}, {
    openTime: [
        0.1,
        2,
        0.05
    ],
    shutTime: [
        0.1,
        2,
        0.05
    ],
    linger: [
        0,
        4,
        0.1
    ],
    reach: [
        0.4,
        2,
        0.05
    ],
    lead: [
        0,
        2,
        0.05
    ],
    clear: [
        0.2,
        1.5,
        0.05
    ],
    wait: [
        0.3,
        0.6,
        0.01
    ],
    shopSpread: [
        0,
        60,
        1
    ]
});
