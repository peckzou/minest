import { defineStyle } from '../core/style.js';
export const BOATS = defineStyle('boats', {
    rowLength: 0.62,
    rowBeam: 0.27,
    sailLength: 0.95,
    sailBeam: 0.35,
    mast: 1.02,
    fishLength: 1.1,
    fishBeam: 0.44,
    bob: 0.012,
    roll: 0.045,
    pitch: 0.025,
    bobPeriod: 2.3,
    wakeEvery: 2.8,
    wakeLife: 1.8,
    rowPerCells: 2,
    rowMinCells: 1,
    line: 0.34,
    drift: 0.55,
    lineSpring: 26,
    damping: 2.2,
    clear: 0.26,
    swing: 0.42,
    sailMax: 3,
    laneClear: 3,
    laneEdge: 0.7,
    laneMin: 12,
    speed: 1.15,
    beatSpeed: 0.45,
    speedMin: 0.22,
    turn: 1.6,
    heel: 0.2,
    boomIn: 0.2,
    boomOut: 1.25,
    tack: 0.55,
    tackDead: 0.12
}, {
    rowLength: [
        0.4,
        0.9,
        0.01
    ],
    rowBeam: [
        0.18,
        0.4,
        0.01
    ],
    sailLength: [
        0.7,
        1.3,
        0.01
    ],
    sailBeam: [
        0.25,
        0.5,
        0.01
    ],
    mast: [
        0.7,
        1.5,
        0.01
    ],
    fishLength: [
        0.8,
        1.5,
        0.01
    ],
    fishBeam: [
        0.3,
        0.6,
        0.01
    ],
    bob: [
        0,
        0.05,
        0.001
    ],
    roll: [
        0,
        0.2,
        0.005
    ],
    pitch: [
        0,
        0.1,
        0.005
    ],
    bobPeriod: [
        0.8,
        6,
        0.1
    ],
    wakeEvery: [
        0.5,
        8,
        0.1
    ],
    wakeLife: [
        0.5,
        5,
        0.1
    ],
    rowPerCells: [
        1,
        8,
        1
    ],
    rowMinCells: [
        1,
        6,
        1
    ],
    line: [
        0.15,
        0.8,
        0.01
    ],
    drift: [
        0,
        2,
        0.05
    ],
    lineSpring: [
        4,
        30,
        1
    ],
    damping: [
        0.5,
        6,
        0.1
    ],
    clear: [
        0.15,
        0.5,
        0.01
    ],
    swing: [
        0.1,
        0.8,
        0.01
    ],
    sailMax: [
        0,
        6,
        1
    ],
    laneClear: [
        2,
        5,
        0.25
    ],
    laneEdge: [
        0.4,
        2,
        0.05
    ],
    laneMin: [
        4,
        40,
        1
    ],
    speed: [
        0.2,
        4,
        0.05
    ],
    beatSpeed: [
        0.1,
        1,
        0.05
    ],
    speedMin: [
        0,
        1,
        0.02
    ],
    turn: [
        0.3,
        6,
        0.1
    ],
    heel: [
        0,
        0.5,
        0.01
    ],
    boomIn: [
        0,
        0.6,
        0.01
    ],
    boomOut: [
        0.6,
        1.5,
        0.01
    ],
    tack: [
        0.1,
        2,
        0.05
    ],
    tackDead: [
        0,
        0.5,
        0.01
    ]
});
