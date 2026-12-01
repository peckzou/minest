import { defineStyle } from '../core/style.js';
export const WIND = defineStyle('wind', {
    base: 0.28,
    breath: 0.12,
    wander: 0.7,
    gustEvery: 14,
    gustSpeed: 6,
    gustPeak: 0.7,
    gustLead: 2,
    gustTail: 8
}, {
    base: [
        0,
        1,
        0.01
    ],
    breath: [
        0,
        0.5,
        0.01
    ],
    wander: [
        0,
        3.14,
        0.05
    ],
    gustEvery: [
        3,
        40,
        0.5
    ],
    gustSpeed: [
        2,
        30,
        0.5
    ],
    gustPeak: [
        0,
        1,
        0.05
    ],
    gustLead: [
        0.5,
        8,
        0.5
    ],
    gustTail: [
        2,
        30,
        0.5
    ]
});
