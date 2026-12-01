import { defineStyle } from '../core/style.js';
export const DOCK = defineStyle('dock', {
    deckThick: 0.07,
    over: 0.035,
    ragged: 0.055,
    tuck: 0.07,
    beam: 0.13,
    stiltRadius: 0.06,
    stiltInset: 0.035,
    stiltLean: 0.035,
    postRise: 0.2,
    postVary: 0.08,
    brace: 0.036,
    braceRun: 0.5,
    pierCells: 3,
    quayCells: 4,
    craneCells: 8,
    boardwalkCells: 2,
    fender: 0.4,
    piles: 0.7
}, {
    deckThick: [
        0.04,
        0.12,
        0.005
    ],
    over: [
        0,
        0.08,
        0.005
    ],
    ragged: [
        0,
        0.1,
        0.005
    ],
    tuck: [
        0,
        0.12,
        0.01
    ],
    beam: [
        0.05,
        0.25,
        0.01
    ],
    stiltRadius: [
        0.03,
        0.09,
        0.005
    ],
    stiltInset: [
        0,
        0.12,
        0.005
    ],
    stiltLean: [
        0,
        0.08,
        0.005
    ],
    postRise: [
        0,
        0.4,
        0.01
    ],
    postVary: [
        0,
        0.2,
        0.01
    ],
    brace: [
        0,
        0.06,
        0.002
    ],
    braceRun: [
        0.2,
        1,
        0.05
    ],
    pierCells: [
        2,
        8,
        1
    ],
    quayCells: [
        2,
        10,
        1
    ],
    craneCells: [
        4,
        20,
        1
    ],
    boardwalkCells: [
        1,
        6,
        1
    ],
    fender: [
        0,
        1,
        0.05
    ],
    piles: [
        0,
        1,
        0.05
    ]
});
