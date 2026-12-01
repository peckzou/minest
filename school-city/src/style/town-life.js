import { defineStyle } from '../core/style.js';
export const SCUFFLE = defineStyle('scuffle', {
    chance: 0.3,
    squeeze: 0.5,
    bumpLat: 0.16,
    restMin: 75,
    restMax: 130,
    fightMin: 4.2,
    fightMax: 5.8,
    dazed: 2.4,
    up: 1.1,
    shake: 1.8,
    makeUp: 0.35,
    watchReach: 3.2,
    watchers: 7,
    cheer: 0.45,
    cloudR: 0.36,
    cloudH: 0.58,
    roll: 0.22,
    drawRate: 12,
    swear: 0.42,
    waitBreak: 16,
    responderReach: 12
}, {
    chance: [
        0,
        1,
        0.01
    ],
    squeeze: [
        0,
        1,
        0.01
    ],
    bumpLat: [
        0.02,
        0.4,
        0.01
    ],
    restMin: [
        0,
        600,
        5
    ],
    restMax: [
        0,
        900,
        5
    ],
    fightMin: [
        1,
        12,
        0.1
    ],
    fightMax: [
        1,
        15,
        0.1
    ],
    dazed: [
        0.5,
        6,
        0.1
    ],
    up: [
        0.2,
        3,
        0.1
    ],
    shake: [
        0.5,
        4,
        0.1
    ],
    makeUp: [
        0,
        1,
        0.01
    ],
    watchReach: [
        1,
        6,
        0.1
    ],
    watchers: [
        0,
        16,
        1
    ],
    cheer: [
        0,
        1,
        0.01
    ],
    cloudR: [
        0.1,
        0.6,
        0.01
    ],
    cloudH: [
        0.2,
        1,
        0.01
    ],
    roll: [
        0,
        0.5,
        0.01
    ],
    drawRate: [
        4,
        30,
        1
    ],
    swear: [
        0.1,
        1.5,
        0.02
    ],
    waitBreak: [
        0,
        60,
        1
    ],
    responderReach: [
        0,
        48,
        1
    ]
});
export const CHAINS = defineStyle('chains', {
    millGap: 4,
    millers: 2,
    sacks: 6,
    bake: 3.5,
    bakeGap: 4,
    tray: 3,
    buyMorning: 0.3,
    buy: 0.14,
    buyReach: 18,
    water: 0.12,
    fill: 2.6,
    fishing: 10,
    fishGap: 14,
    fishBuyMorning: 0.16,
    fishBuy: 0.08,
    mow: 4.5,
    cartGap: 3,
    watchStop: 2.5
}, {
    millGap: [
        0,
        120,
        1
    ],
    millers: [
        1,
        2,
        1
    ],
    sacks: [
        1,
        8,
        1
    ],
    bake: [
        1,
        20,
        0.5
    ],
    bakeGap: [
        0,
        120,
        1
    ],
    tray: [
        1,
        3,
        1
    ],
    buyMorning: [
        0,
        1,
        0.01
    ],
    buy: [
        0,
        1,
        0.01
    ],
    buyReach: [
        4,
        40,
        1
    ],
    water: [
        0,
        1,
        0.01
    ],
    fill: [
        0.5,
        8,
        0.1
    ],
    fishing: [
        1,
        120,
        1
    ],
    fishGap: [
        0,
        300,
        1
    ],
    fishBuyMorning: [
        0,
        1,
        0.01
    ],
    fishBuy: [
        0,
        1,
        0.01
    ],
    watchStop: [
        0,
        10,
        0.1
    ],
    cartGap: [
        0,
        60,
        1
    ],
    mow: [
        1,
        20,
        0.5
    ]
});
export const BUILD = defineStyle('build', {
    gap: 6,
    most: 2,
    flood: 10,
    floodGap: 40,
    lapse: 25,
    reach: 12,
    hammer: 4.5,
    watchers: 4,
    look: 7
}, {
    gap: [
        0,
        60,
        1
    ],
    most: [
        0,
        6,
        1
    ],
    flood: [
        2,
        60,
        1
    ],
    floodGap: [
        0,
        300,
        5
    ],
    lapse: [
        5,
        120,
        1
    ],
    reach: [
        2,
        40,
        1
    ],
    hammer: [
        1,
        15,
        0.5
    ],
    watchers: [
        0,
        10,
        1
    ],
    look: [
        1,
        20,
        0.5
    ]
});
export const MARKET = defineStyle('market', {
    chance: 0.6,
    close: 0.4,
    buy: 0.25,
    watch: 0.12,
    reach: 26,
    abandon: 20
}, {
    chance: [
        0,
        1,
        0.01
    ],
    close: [
        0,
        0.56,
        0.01
    ],
    buy: [
        0,
        1,
        0.01
    ],
    watch: [
        0,
        1,
        0.01
    ],
    reach: [
        4,
        48,
        1
    ],
    abandon: [
        0,
        120,
        1
    ]
});
export const WEDDING = defineStyle('wedding', {
    first: 25,
    firstSpread: 20,
    every: 300,
    everySpread: 120,
    needs: 240,
    party: 20,
    share: 0.4,
    reach: 32,
    gather: 40,
    gatherMost: 90,
    vows: 6,
    step: 5,
    pace: 0.42,
    spacing: 0.4,
    file: 0.13,
    route: 34,
    square: 32,
    lie: 50,
    most: 420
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
        30,
        1800,
        10
    ],
    everySpread: [
        0,
        600,
        10
    ],
    needs: [
        0,
        330,
        5
    ],
    party: [
        2,
        30,
        1
    ],
    share: [
        0.05,
        1,
        0.05
    ],
    reach: [
        4,
        60,
        1
    ],
    gather: [
        5,
        120,
        1
    ],
    gatherMost: [
        10,
        240,
        1
    ],
    vows: [
        0,
        30,
        0.5
    ],
    step: [
        0,
        15,
        0.5
    ],
    pace: [
        0.2,
        1,
        0.02
    ],
    spacing: [
        0.25,
        0.7,
        0.01
    ],
    file: [
        0.06,
        0.2,
        0.01
    ],
    route: [
        8,
        80,
        1
    ],
    square: [
        0,
        90,
        1
    ],
    lie: [
        0,
        300,
        5
    ],
    most: [
        60,
        900,
        10
    ]
});
export const FINERY = {
    white: '#fbf8f2',
    veil: '#fffdf8',
    black: '#26252e',
    grey: '#6c6a74',
    pale: [
        '#fbf8f2',
        '#f9e3ea',
        '#fdf3dc',
        '#e9eef8',
        '#fbf8f2'
    ],
    dark: [
        '#26252e',
        '#2f3448',
        '#3a3540'
    ],
    ties: [
        '#c9496b',
        '#8f9cc8',
        '#26252e',
        '#e6c35a'
    ],
    hats: [
        '#fbf8f2',
        '#f4c9d6',
        '#f2e0b0',
        '#cfe0f2'
    ],
    rose: '#e2557c',
    pink: '#f4a3bf',
    yellow: '#ffd96e',
    petals: [
        '#f17ea2',
        '#f4a3bf',
        '#e2557c',
        '#fbf8f2',
        '#f9c3d4',
        '#d9435f'
    ],
    petalsAir: [
        '#f7a8c4',
        '#fbd3e0',
        '#f4a3bf',
        '#fffdf8',
        '#f9c3d4',
        '#f490b2'
    ],
    ribbons: [
        '#fbf8f2',
        '#f4a3bf',
        '#fbf8f2',
        '#e2557c'
    ]
};
export const LOADS = defineStyle('loads', {
    far: 1.9
}, {
    far: [
        1,
        3,
        0.05
    ]
});
export const PLACES = defineStyle('places', {
    schoolCycle: 150,
    lesson: 70,
    play: 14,
    schoolReach: 30,
    hammer: 9,
    showCycle: 210,
    show: 60,
    audience: 0.35,
    showReach: 24,
    browse: 0.1,
    pick: 5,
    danceCycle: 180,
    dance: 50,
    dancers: 6
}, {
    schoolCycle: [
        30,
        600,
        5
    ],
    lesson: [
        10,
        300,
        5
    ],
    play: [
        2,
        60,
        1
    ],
    schoolReach: [
        4,
        48,
        1
    ],
    hammer: [
        1,
        30,
        0.5
    ],
    showCycle: [
        30,
        900,
        5
    ],
    show: [
        10,
        300,
        5
    ],
    audience: [
        0,
        1,
        0.01
    ],
    showReach: [
        4,
        48,
        1
    ],
    browse: [
        0,
        1,
        0.01
    ],
    pick: [
        1,
        20,
        0.5
    ],
    danceCycle: [
        30,
        900,
        5
    ],
    dance: [
        10,
        300,
        5
    ],
    dancers: [
        2,
        12,
        1
    ]
});
export const TALK = defineStyle('talk', {
    bubble: 1.2,
    haggle: 3,
    soldOut: 6,
    haggleEvery: 5,
    heartEvery: 4,
    gap: 2,
    cap: 6,
    capPhone: 3,
    near: 1,
    far: 5,
    coinFlight: 0.4,
    handFlight: 0.35,
    cargoBuy: 0.05
}, {
    bubble: [
        0.4,
        4,
        0.1
    ],
    haggle: [
        1,
        8,
        0.1
    ],
    soldOut: [
        1,
        30,
        1
    ],
    haggleEvery: [
        1,
        30,
        1
    ],
    heartEvery: [
        1,
        30,
        1
    ],
    gap: [
        0,
        6,
        1
    ],
    cap: [
        0,
        16,
        1
    ],
    capPhone: [
        0,
        16,
        1
    ],
    near: [
        0.5,
        3,
        0.05
    ],
    far: [
        0.5,
        8,
        0.05
    ],
    coinFlight: [
        0.1,
        1.5,
        0.05
    ],
    handFlight: [
        0.1,
        1.5,
        0.05
    ],
    cargoBuy: [
        0,
        1,
        0.01
    ]
});
export const APPLES = defineStyle('apples', {
    perPick: 2,
    bigBasket: 6,
    carry: 3,
    carryGap: 8,
    buyMorning: 0.16,
    buy: 0.08,
    buyEmpty: 0.02,
    reach: 20
}, {
    perPick: [
        1,
        6,
        1
    ],
    bigBasket: [
        1,
        9,
        1
    ],
    carry: [
        1,
        6,
        1
    ],
    carryGap: [
        0,
        120,
        1
    ],
    buyMorning: [
        0,
        1,
        0.01
    ],
    buy: [
        0,
        1,
        0.01
    ],
    buyEmpty: [
        0,
        1,
        0.01
    ],
    reach: [
        4,
        40,
        1
    ]
});
