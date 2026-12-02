import { defineStyle } from '../core/style.js';
export const SHIPS = defineStyle('ships', {
    berthWater: 2,
    rowboatsMax: 24,
    rowboatsPhone: 12,
    shipsMax: 8,
    shipsPhone: 4,
    sailBase: 2,
    sailPerDocks: 14,
    sailMax: 5,
    passLighthouse: 1.6,
    galleonBeam: 1.5,
    cogBeam: 1.5,
    galleyBeam: 0.95,
    bargeBeam: 1.05,
    alongside: 0.14,
    sailSpeed: 1.05,
    rowSpeed: 0.85,
    poleSpeed: 0.4,
    slowing: 7,
    edgeIn: 1.4,
    heel: 0.07,
    turn: 0.9,
    firstCall: 12,
    callEvery: 11,
    galleonGapMin: 15,
    galleonGapMax: 50,
    cogGapMin: 10,
    cogGapMax: 40,
    galleyGapMin: 12,
    galleyGapMax: 45,
    galleonStay: 75,
    cogStay: 45,
    galleyStay: 50,
    sailEvery: 1.4,
    sailTime: 2.2,
    warp: 5,
    warpGap: 0.38,
    goodsMax: 6,
    passGapMin: 90,
    passGapMax: 200,
    passSpeed: 0.75
}, {
    rowboatsMax: [
        0,
        40,
        1
    ],
    rowboatsPhone: [
        0,
        40,
        1
    ],
    shipsMax: [
        0,
        16,
        1
    ],
    shipsPhone: [
        0,
        16,
        1
    ],
    sailBase: [
        0,
        4,
        1
    ],
    sailPerDocks: [
        4,
        40,
        1
    ],
    sailMax: [
        0,
        8,
        1
    ],
    passLighthouse: [
        1,
        4,
        0.1
    ],
    berthWater: [
        2,
        5,
        1
    ],
    galleonBeam: [
        1,
        2,
        0.05
    ],
    cogBeam: [
        1,
        2,
        0.05
    ],
    galleyBeam: [
        0.6,
        1.4,
        0.05
    ],
    bargeBeam: [
        0.6,
        1.4,
        0.05
    ],
    alongside: [
        0.02,
        0.4,
        0.01
    ],
    sailSpeed: [
        0.3,
        3,
        0.05
    ],
    rowSpeed: [
        0.3,
        3,
        0.05
    ],
    poleSpeed: [
        0.1,
        1.5,
        0.05
    ],
    slowing: [
        2,
        15,
        0.5
    ],
    edgeIn: [
        0.5,
        4,
        0.1
    ],
    heel: [
        0,
        0.2,
        0.005
    ],
    turn: [
        0.2,
        3,
        0.05
    ],
    firstCall: [
        2,
        120,
        1
    ],
    callEvery: [
        2,
        60,
        1
    ],
    galleonGapMin: [
        10,
        600,
        5
    ],
    galleonGapMax: [
        10,
        900,
        5
    ],
    cogGapMin: [
        10,
        600,
        5
    ],
    cogGapMax: [
        10,
        900,
        5
    ],
    galleyGapMin: [
        10,
        600,
        5
    ],
    galleyGapMax: [
        10,
        900,
        5
    ],
    galleonStay: [
        10,
        300,
        5
    ],
    cogStay: [
        10,
        300,
        5
    ],
    galleyStay: [
        10,
        300,
        5
    ],
    sailEvery: [
        0.2,
        5,
        0.1
    ],
    sailTime: [
        0.3,
        6,
        0.1
    ],
    warp: [
        1,
        15,
        0.5
    ],
    warpGap: [
        0,
        1,
        0.02
    ],
    goodsMax: [
        0,
        12,
        1
    ],
    passGapMin: [
        10,
        600,
        5
    ],
    passGapMax: [
        10,
        900,
        5
    ],
    passSpeed: [
        0.2,
        3,
        0.05
    ]
});
