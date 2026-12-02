import { defineStyle } from '../core/style.js';
export const FACTS = defineStyle('facts', {
    facadeReach: 3,
    courtyardMax: 16,
    alleyMin: 2,
    sun: [
        0.35,
        0.6
    ]
}, {
    facadeReach: [
        1,
        6,
        1
    ],
    courtyardMax: [
        4,
        40,
        1
    ],
    alleyMin: [
        1,
        6,
        1
    ]
});
