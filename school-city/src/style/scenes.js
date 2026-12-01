import { defineStyle } from '../core/style.js';
export const SCENES = defineStyle('scenes', {
    most: 2,
    gap: 40,
    noteGap: 100
}, {
    most: [
        1,
        6,
        1
    ],
    gap: [
        0,
        300,
        5
    ],
    noteGap: [
        0,
        600,
        10
    ]
});
export const BEACH = defineStyle('beach', {
    first: 15,
    firstSpread: 20,
    every: 60,
    everySpread: 60,
    stay: 150,
    staySpread: 60,
    needs: 140,
    packAt: 30,
    pitches: 7,
    share: 0.3,
    reach: 40,
    call: 30,
    rain: 0.15,
    cloud: 0.8,
    summer: 0.5,
    castle: 240,
    castleRain: 0.3,
    swim: 22,
    swimOut: 2.2,
    act: 22
}, {
    first: [
        0,
        300,
        1
    ],
    firstSpread: [
        0,
        120,
        1
    ],
    every: [
        0,
        900,
        5
    ],
    everySpread: [
        0,
        600,
        5
    ],
    stay: [
        20,
        900,
        5
    ],
    staySpread: [
        0,
        600,
        5
    ],
    needs: [
        0,
        270,
        5
    ],
    packAt: [
        0,
        120,
        1
    ],
    pitches: [
        1,
        12,
        1
    ],
    share: [
        0.05,
        1,
        0.05
    ],
    reach: [
        6,
        80,
        1
    ],
    call: [
        0,
        120,
        1
    ],
    rain: [
        0,
        1,
        0.01
    ],
    cloud: [
        0,
        1,
        0.05
    ],
    summer: [
        0,
        1,
        0.05
    ],
    castle: [
        10,
        900,
        10
    ],
    castleRain: [
        0,
        1,
        0.05
    ],
    swim: [
        6,
        60,
        1
    ],
    swimOut: [
        0.5,
        5,
        0.1
    ],
    act: [
        4,
        120,
        1
    ]
});
export const BEACH_COLOURS = {
    canvas: [
        '#e56b58',
        '#5b86d6',
        '#f2b53a',
        '#3fa58a',
        '#e47ab0',
        '#8a6fd1'
    ],
    towels: [
        '#f08a5d',
        '#68b5e8',
        '#f4d35e',
        '#b8e07a',
        '#f497c0',
        '#fdfaf3'
    ],
    costumes: [
        '#d9473c',
        '#2f5ea8',
        '#1f7a6a',
        '#c43f7f',
        '#2b2f4a',
        '#e08a2e'
    ],
    hats: [
        '#f4e2a8',
        '#fdfaf3',
        '#f6c9a0',
        '#e9d48c'
    ],
    hatBands: [
        '#e56b58',
        '#5b86d6',
        '#3fa58a',
        '#2b2f4a'
    ],
    castle: '#dcc283',
    castleDark: '#cfb06e',
    flag: '#e56b58',
    ball: [
        '#e5503f',
        '#fdfaf3',
        '#3d7fd6',
        '#f6c63e'
    ],
    pail: [
        '#e5503f',
        '#3d7fd6',
        '#f6c63e',
        '#3fa58a'
    ],
    book: [
        '#b0413e',
        '#2f5ea8',
        '#3c7a4e'
    ],
    icecream: [
        '#f497c0',
        '#fff3d6',
        '#f7b6cf'
    ]
};
export const SNOW_DAY = defineStyle('snow-day', {
    cover: 0.5,
    melt: 0.3,
    first: 15,
    firstSpread: 20,
    every: 150,
    everySpread: 90,
    players: 8,
    reach: 30,
    gather: 40,
    build: 34,
    fight: 40,
    throwEvery: 0.8,
    flight: 0.85,
    melting: 40
}, {
    cover: [
        0,
        1,
        0.05
    ],
    melt: [
        0,
        1,
        0.05
    ],
    first: [
        0,
        300,
        1
    ],
    firstSpread: [
        0,
        120,
        1
    ],
    every: [
        0,
        900,
        5
    ],
    everySpread: [
        0,
        600,
        5
    ],
    players: [
        3,
        16,
        1
    ],
    reach: [
        6,
        60,
        1
    ],
    gather: [
        5,
        120,
        1
    ],
    build: [
        5,
        120,
        1
    ],
    fight: [
        5,
        120,
        1
    ],
    throwEvery: [
        0.2,
        5,
        0.1
    ],
    flight: [
        0.3,
        3,
        0.05
    ],
    melting: [
        5,
        300,
        5
    ]
});
export const SNOW_COLOURS = {
    snow: '#fbfdff',
    carrot: '#f08a3a',
    scarves: [
        '#d9473c',
        '#2f5ea8',
        '#3fa58a',
        '#e3b04b'
    ]
};
export const SUPPER = defineStyle('supper', {
    autumn: 0.5,
    startLeft: 110,
    first: 40,
    every: 300,
    everySpread: 120,
    tables: 4,
    share: 0.4,
    reach: 32,
    setup: 60,
    supper: 75,
    toast: 40
}, {
    autumn: [
        0,
        1,
        0.05
    ],
    startLeft: [
        20,
        270,
        5
    ],
    first: [
        0,
        300,
        1
    ],
    every: [
        30,
        1800,
        10
    ],
    everySpread: [
        0,
        600,
        10
    ],
    tables: [
        2,
        6,
        1
    ],
    share: [
        0.05,
        1,
        0.05
    ],
    reach: [
        6,
        60,
        1
    ],
    setup: [
        10,
        200,
        5
    ],
    supper: [
        10,
        300,
        5
    ],
    toast: [
        5,
        200,
        5
    ]
});
export const SUPPER_COLOURS = {
    cloth: '#fbf8f2',
    runner: '#d9873a',
    lanterns: [
        '#ffcf6b',
        '#f08a5d',
        '#ffe39a',
        '#e56b58'
    ]
};
export const PICNIC = defineStyle('picnic', {
    spring: 0.5,
    first: 30,
    every: 120,
    everySpread: 100,
    blankets: 4,
    reach: 30,
    stay: 110,
    staySpread: 50
}, {
    spring: [
        0,
        1,
        0.05
    ],
    first: [
        0,
        300,
        1
    ],
    every: [
        0,
        900,
        5
    ],
    everySpread: [
        0,
        600,
        5
    ],
    blankets: [
        1,
        8,
        1
    ],
    reach: [
        6,
        60,
        1
    ],
    stay: [
        10,
        600,
        5
    ],
    staySpread: [
        0,
        300,
        5
    ]
});
export const PICNIC_COLOURS = {
    checks: [
        '#d62f22',
        '#2456b8',
        '#1f9a74',
        '#e8901a'
    ],
    mid: [
        '#ee7d70',
        '#7f9fe0',
        '#6fcaa6',
        '#f4b85c'
    ],
    pie: '#d9a25a'
};
export const CAROLS = defineStyle('carols', {
    doors: 6,
    singers: 6,
    sing: 9,
    every: 200,
    everySpread: 120,
    winter: 0.5
}, {
    doors: [
        3,
        10,
        1
    ],
    singers: [
        2,
        10,
        1
    ],
    sing: [
        2,
        30,
        0.5
    ],
    every: [
        0,
        900,
        5
    ],
    everySpread: [
        0,
        600,
        5
    ],
    winter: [
        0,
        1,
        0.05
    ]
});
