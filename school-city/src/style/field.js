import { defineStyle } from '../core/style.js';
export const COURT = defineStyle('court', {
    hard: '#93c3c3',
    hardKey: '#efb27f',
    hardRunoff: '#7fb0b4',
    clay: '#e49a70',
    clayRunoff: '#d88a62',
    grass: '#b2d98a',
    grassStripe: '#a3cf7c',
    worn: '#d9c597',
    green: '#9fd174',
    ditch: '#cdb58b',
    gravel: '#e8d7b2',
    timber: '#b98656',
    track: '#da8765',
    chalk: '#fdfaf3',
    ice: '#dff1fb',
    line: 0.032,
    wobble: 0.007,
    layer: 0.004,
    round: 0.1
});
export const GAME = defineStyle('game', {
    length: 150,
    lengthVary: 60,
    rest: 15,
    first: 2,
    reach: 18,
    join: 0.7,
    share: 0.3,
    minPlayers: 6,
    gather: 12,
    settle: 2,
    run: 1.3,
    jog: 0.7,
    basketball: 0.06,
    tennisBall: 0.038,
    football: 0.058,
    bowl: 0.04,
    gravity: 3.2,
    watch: 0.5,
    watchers: 5,
    rain: 0.5
}, {
    length: [
        30,
        400,
        5
    ],
    rest: [
        0,
        200,
        5
    ],
    join: [
        0,
        1,
        0.05
    ],
    run: [
        0.6,
        2.5,
        0.05
    ],
    gravity: [
        1,
        10,
        0.1
    ],
    basketball: [
        0.02,
        0.1,
        0.005
    ]
});
