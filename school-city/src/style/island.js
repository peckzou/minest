import { defineStyle } from '../core/style.js';
export const ISLAND = defineStyle('island', {
    border: 5,
    coastNoise: 0.4,
    hillInland: 7,
    hillRadius: [
        6,
        9
    ],
    cliffSteepness: 2.4,
    terraceAbove: 0.6,
    trees: [
        6,
        14
    ],
    attempts: 40
}, {
    coastNoise: [
        0,
        1,
        0.01
    ],
    cliffSteepness: [
        0,
        4,
        0.1
    ],
    terraceAbove: [
        0.3,
        0.9,
        0.01
    ],
    hillInland: [
        3,
        10,
        1
    ]
});
