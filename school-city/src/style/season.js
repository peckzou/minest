import { defineStyle } from '../core/style.js';
export const SEASON = defineStyle('season', {
    days: 3,
    blend: 0.6,
    start: 1 / 3,
    holdSpring: 0.45,
    holdSummer: 0.5,
    holdAutumn: 0.58,
    holdWinter: 0.35,
    holdFestival: 0.84,
    festivalStart: 0.667,
    festivalUp: 0.08,
    festivalEnd: 0.975,
    festivalDown: 0.05
}, {
    days: [
        1,
        12,
        1
    ],
    blend: [
        0.1,
        2,
        0.05
    ],
    start: [
        0,
        1,
        0.01
    ],
    holdSpring: [
        0,
        1,
        0.01
    ],
    holdSummer: [
        0,
        1,
        0.01
    ],
    holdAutumn: [
        0,
        1,
        0.01
    ],
    holdWinter: [
        0,
        1,
        0.01
    ],
    holdFestival: [
        0,
        1,
        0.01
    ],
    festivalStart: [
        0,
        1,
        0.01
    ],
    festivalUp: [
        0.01,
        0.3,
        0.01
    ],
    festivalEnd: [
        0,
        1,
        0.01
    ],
    festivalDown: [
        0.01,
        0.3,
        0.01
    ]
});
export const WEATHER = defineStyle('weather', {
    spell: 160,
    jitter: 0.45,
    ease: 18,
    rushFor: 6,
    rushEase: 1.2,
    rushGround: 20,
    settle: 70,
    melt: 110,
    soak: 25,
    dry: 140,
    rainInk: 0.55,
    flakeInk: 0.45,
    capDesktop: 14000,
    capPhone: 4000
}, {
    spell: [
        20,
        600,
        5
    ],
    jitter: [
        0,
        0.9,
        0.05
    ],
    ease: [
        2,
        60,
        1
    ],
    rushFor: [
        1,
        20,
        0.5
    ],
    rushEase: [
        0.2,
        6,
        0.1
    ],
    rushGround: [
        1,
        60,
        1
    ],
    settle: [
        5,
        300,
        5
    ],
    melt: [
        5,
        400,
        5
    ],
    soak: [
        2,
        120,
        1
    ],
    dry: [
        5,
        600,
        5
    ],
    rainInk: [
        0,
        1,
        0.01
    ],
    flakeInk: [
        0,
        1,
        0.01
    ],
    capDesktop: [
        0,
        30000,
        500
    ],
    capPhone: [
        0,
        10000,
        250
    ]
});
export const SEASON_LOOK = defineStyle('season-look', {
    springGreen: '#c4e88e',
    springMix: 0.35,
    autumnGrass: '#d9c579',
    autumnGrassMix: 0.8,
    leafYellow: '#f1c94f',
    leafOrange: '#ec9a43',
    leafRusset: '#cf6a3f',
    leafBrown: '#b88a55',
    frost: '#dfe4d6',
    frostMix: 0.6,
    snow: '#fbf9f4',
    snowShade: '#c9d2ec',
    snowEdge: 0.34,
    wet: '#c7c8cf',
    paperWinter: '#eef0f2',
    paperAutumn: '#f3eadb',
    paperGrey: '#e2e2de',
    ice: '#e3eef5',
    twig: '#c9a35c'
});
