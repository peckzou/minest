import { defineStyle } from '../core/style.js';
export const NAV = defineStyle('nav', {
    path: 1,
    plaza: 1,
    garden: 2,
    trail: 1.5,
    deck: 1.5,
    roof: 1.5,
    stairs: 1.5,
    grass: 3,
    sand: 3,
    steps: 0.5,
    gate: 0.25,
    interiorSeconds: 1,
    interiorCost: 1,
    through: 12,
    clutter: 20
}, {
    garden: [
        1,
        4,
        0.5
    ],
    grass: [
        1,
        6,
        0.5
    ],
    through: [
        0,
        40,
        1
    ]
});
export const PEOPLE = defineStyle('people', {
    cap: 60,
    capPhone: 30,
    phoneSide: 500,
    cellsPerResident: 2,
    speed: 0.62,
    speedVary: 0.14,
    childSpeed: 1.6,
    children: 0.15,
    lane: 0.11,
    laneWide: 0.31,
    gap: 0.2,
    slowAt: 0.42,
    lingerMin: 5,
    lingerMax: 20,
    homeMin: 4,
    homeMax: 30,
    duskSpread: 10,
    nightOut: 0.1,
    plansPerFrame: 3,
    strandedReach: 2,
    hop: 0.45,
    hopHeight: 0.28,
    doorTime: 0.55,
    fade: 0.8,
    lookReach: 4,
    lookTime: 2.2,
    lookHop: 0.3,
    chat: 0.2,
    chatTime: 4,
    chatRest: 40,
    gust: 0.72,
    lampRound: 10,
    lampWait: 7,
    lampStep: 5.5,
    lampPace: 1.45,
    laden: 0.8,
    seatedExtra: 20,
    kiteWind: 0.24,
    kiteOut: 0.95,
    kiteUp: 1.15,
    fishReach: 0.42,
    fishStep: 0.45
}, {
    cap: [
        0,
        120,
        1
    ],
    capPhone: [
        0,
        60,
        1
    ],
    speed: [
        0.2,
        1.5,
        0.02
    ],
    lane: [
        0,
        0.25,
        0.01
    ],
    gap: [
        0.1,
        0.5,
        0.01
    ]
});
export const PERSON = defineStyle('person', {
    height: 0.46,
    child: 0.7,
    head: 0.078,
    stepsPerCell: 5,
    stride: 0.62,
    armSwing: 0.5,
    bob: 0.014,
    walkPoses: 4,
    idleRate: 3,
    drawRate: 15,
    skin: [
        '#f6d2b4',
        '#eebd97',
        '#d9a078',
        '#b97f58',
        '#8f5f44',
        '#f9dcc6'
    ],
    hair: [
        '#4a3a34',
        '#6b4a34',
        '#2f2b33',
        '#b98a52',
        '#d8b46a',
        '#9c5a3c',
        '#e4dfd6',
        '#c96a4a'
    ],
    tops: [
        '#e56b58',
        '#6d8ccf',
        '#ffd96e',
        '#7cbf9b',
        '#f4a3bf',
        '#fdfaf3',
        '#c6b2ff',
        '#eaa65c',
        '#9a92b8',
        '#88c26b'
    ],
    bottoms: [
        '#4b4a55',
        '#6a5a4c',
        '#5d6f96',
        '#8a6f5a',
        '#3f4f5f',
        '#7b5d6e'
    ],
    hats: [
        '#ffd96e',
        '#e56b58',
        '#fdfaf3',
        '#7b96cf',
        '#c99764'
    ]
}, {
    height: [
        0.3,
        0.6,
        0.01
    ],
    head: [
        0.05,
        0.1,
        0.002
    ],
    stepsPerCell: [
        2,
        9,
        0.5
    ],
    stride: [
        0.2,
        1,
        0.02
    ],
    bob: [
        0,
        0.04,
        0.002
    ],
    walkPoses: [
        2,
        8,
        1
    ],
    drawRate: [
        6,
        60,
        1
    ]
});
export const GARRISON = defineStyle('garrison', {
    speed: 0.5,
    spacing: 0.44,
    file: 0.12,
    stagger: 0.16,
    halt: 4,
    changeHalt: 10,
    endHalt: 2
}, {
    speed: [
        0.2,
        1.2,
        0.02
    ],
    spacing: [
        0.25,
        0.6,
        0.01
    ],
    file: [
        0.06,
        0.2,
        0.01
    ],
    stagger: [
        0,
        0.3,
        0.01
    ],
    halt: [
        0,
        20,
        0.5
    ],
    changeHalt: [
        0,
        30,
        0.5
    ],
    endHalt: [
        0,
        10,
        0.5
    ]
});
export const RIDER = defineStyle('rider', {
    trot: 1.2,
    walk: 0.5,
    crowd: 1.1,
    rides: 3,
    walkSteps: 2.6,
    trotSteps: 1.5
}, {
    trot: [
        0.5,
        3,
        0.05
    ],
    walk: [
        0.2,
        1.2,
        0.02
    ],
    crowd: [
        0.4,
        3,
        0.05
    ],
    rides: [
        0,
        8,
        1
    ],
    walkSteps: [
        1,
        6,
        0.1
    ],
    trotSteps: [
        0.6,
        4,
        0.1
    ]
});
export const BIKE = defineStyle('bike', {
    minWalk: 14,
    speed: 2.2,
    cap: 8,
    capPhone: 4,
    capLow: 2,
    rain: 0.25,
    snow: 0.05,
    cover: 0.3,
    turn: 0.5,
    ease: 2.4,
    slowAt: 0.45,
    mount: 0.35,
    crowd: 3,
    lean: 0.08,
    leanMax: 0.16,
    pedal: 1.1,
    far: 1.15
}, {
    minWalk: [
        4,
        40,
        1
    ],
    speed: [
        1,
        4,
        0.05
    ],
    cap: [
        0,
        30,
        1
    ],
    capPhone: [
        0,
        20,
        1
    ],
    capLow: [
        0,
        10,
        1
    ],
    rain: [
        0,
        1,
        0.05
    ],
    snow: [
        0,
        1,
        0.05
    ],
    cover: [
        0,
        1,
        0.05
    ],
    turn: [
        0.1,
        1,
        0.05
    ],
    ease: [
        0.5,
        8,
        0.1
    ],
    slowAt: [
        0,
        1.5,
        0.05
    ],
    mount: [
        0,
        1.5,
        0.05
    ],
    crowd: [
        1,
        8,
        1
    ],
    lean: [
        0,
        0.3,
        0.01
    ],
    leanMax: [
        0,
        0.4,
        0.01
    ],
    pedal: [
        0.3,
        3,
        0.05
    ],
    far: [
        1,
        2.5,
        0.05
    ]
});
export const AVOID = defineStyle('avoid', {
    look: 1.2,
    clear: 0.21,
    room: 0.22,
    roomCluttered: 0.08,
    settle: 0.5,
    rate: 0.3,
    margin: 0.1,
    wait: 0.32
}, {
    look: [
        0.3,
        3,
        0.05
    ],
    clear: [
        0.1,
        0.4,
        0.01
    ],
    room: [
        0,
        0.4,
        0.01
    ],
    roomCluttered: [
        0,
        0.2,
        0.01
    ],
    settle: [
        0.1,
        1,
        0.05
    ],
    rate: [
        0.05,
        1,
        0.01
    ],
    margin: [
        0.02,
        0.3,
        0.01
    ],
    wait: [
        0.15,
        0.8,
        0.01
    ]
});
