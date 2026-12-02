import { defineStyle } from '../core/style.js';
export const RAID = defineStyle('raid', {
    sail: 1.7,
    row: 0.9,
    boatRow: 1.1,
    spin: 0.45,
    bandMin: 8,
    bandMax: 16,
    perBuildings: 6,
    ashore: 95,
    burnShare: 0.22,
    burnMin: 4,
    burnMax: 16,
    trips: 2,
    inside: 2.4,
    kick: 0.7,
    flee: 7,
    strandedWait: 4,
    first: 480,
    every: 720,
    everySpread: 480,
    worth: 14,
    ceiling: 40,
    ceilingPhone: 24,
    tokenCrew: 3,
    sally: 1,
    garrisonRest: 120,
    sallyMarch: 1.05,
    sallyRun: 1.35,
    brawlMin: 2.2,
    brawlMax: 3.6,
    soldierWins: 0.8,
    dazed: 2.6,
    breaks: 0.4
}, {
    sail: [
        0.5,
        4,
        0.1
    ],
    row: [
        0.3,
        3,
        0.1
    ],
    boatRow: [
        0.3,
        3,
        0.1
    ],
    bandMin: [
        2,
        20,
        1
    ],
    bandMax: [
        2,
        30,
        1
    ],
    ashore: [
        10,
        300,
        5
    ],
    first: [
        0,
        3600,
        30
    ],
    every: [
        30,
        3600,
        30
    ],
    ceiling: [
        4,
        200,
        1
    ],
    ceilingPhone: [
        4,
        200,
        1
    ],
    tokenCrew: [
        1,
        8,
        1
    ],
    garrisonRest: [
        0,
        900,
        10
    ],
    soldierWins: [
        0,
        1,
        0.05
    ],
    breaks: [
        0.1,
        1,
        0.05
    ]
});
