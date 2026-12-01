import { defineStyle } from '../core/style.js';
export const ISLAND2 = defineStyle('island2', {
    characters: [
        45,
        30,
        15,
        10
    ],
    rivers: [
        20,
        60,
        20
    ],
    throughShare: 0.4,
    wideShare: 0.45,
    poolChance: 0.55,
    riverIslandChance: 0.3,
    meander: 0.95,
    meanderLength: [
        6,
        10
    ],
    gorgeAbove: 3.5,
    border: 5,
    flatMin: 60,
    beachMin: 8,
    steepPeak: [
        8,
        10
    ],
    rockBelowPeak: 2,
    rockRimDrop: 4,
    trees: [
        6,
        14
    ],
    attempts: 30
}, {
    throughShare: [
        0,
        1,
        0.05
    ],
    wideShare: [
        0,
        1,
        0.05
    ],
    poolChance: [
        0,
        1,
        0.05
    ],
    riverIslandChance: [
        0,
        1,
        0.05
    ],
    meander: [
        0,
        1.3,
        0.05
    ],
    gorgeAbove: [
        1.5,
        8,
        0.5
    ],
    rockBelowPeak: [
        1,
        6,
        1
    ],
    rockRimDrop: [
        2,
        6,
        1
    ]
});
