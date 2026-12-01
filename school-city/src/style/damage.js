import { defineStyle } from '../core/style.js';
export const DAMAGE_COLORS = defineStyle('damage-colors', {
    char: '#5e504a',
    charDeep: '#4a3f3b',
    soot: '#5f534d',
    ash: '#b7aea3',
    hole: '#3f3532',
    dust: '#e8dcc6',
    rubble: '#d8ccb6',
    broken: '#cfc2ae',
    inside: '#8d7f74',
    scorchedLeaf: '#b39a5a',
    scorch: '#8a7a6a',
    fresh: '#efd6a8',
    freshPlaster: '#fbf3e2',
    scaffold: '#c29361',
    canvas: '#f1e8d2',
    rope: '#a88a62',
    flameDeep: '#d9472f',
    flameRoot: '#ff7a3c',
    flameMid: '#ffb347',
    flameTip: '#ffe58a',
    ember: '#ff8a4a',
    hose: '#9c4a3c',
    smokeDark: '#7b706a',
    smokeMid: '#9e958e',
    smokeLight: '#c3bcb5',
    smokePale: '#d9d2ca'
});
export const RUIN = defineStyle('ruin', {
    tile: 0.25,
    shellMin: 0.55,
    shellMax: 1.35,
    stubMin: 0.06,
    stubMax: 0.45,
    wallThickness: 0.05,
    chunk: 0.34,
    spill: 0.42,
    heap: 0.42
}, {
    tile: [
        0.125,
        0.5,
        0.025
    ],
    shellMin: [
        0.2,
        1.5,
        0.05
    ],
    shellMax: [
        0.5,
        2.5,
        0.05
    ],
    stubMin: [
        0,
        0.5,
        0.02
    ],
    stubMax: [
        0.1,
        1,
        0.02
    ],
    wallThickness: [
        0.02,
        0.12,
        0.01
    ],
    chunk: [
        0.15,
        0.8,
        0.02
    ],
    spill: [
        0,
        0.8,
        0.02
    ],
    heap: [
        0.1,
        1,
        0.02
    ]
});
export const FIRE = defineStyle('fire', {
    growth: 0.32,
    burn: 0.045,
    climb: 0.42,
    within: 0.3,
    across: 0.2,
    reach: 1.55,
    windReach: 1.0,
    cool: 0.06,
    scorchedAt: 0.12,
    halfAt: 0.48,
    outAt: 0.88,
    rain: 0.35
}, {
    growth: [
        0.05,
        1,
        0.01
    ],
    burn: [
        0.01,
        0.2,
        0.005
    ],
    climb: [
        0,
        1,
        0.01
    ],
    within: [
        0,
        1,
        0.01
    ],
    across: [
        0,
        1,
        0.01
    ],
    reach: [
        1,
        3,
        0.05
    ],
    windReach: [
        0,
        2,
        0.05
    ],
    cool: [
        0,
        0.5,
        0.01
    ],
    scorchedAt: [
        0,
        1,
        0.01
    ],
    halfAt: [
        0,
        1,
        0.01
    ],
    outAt: [
        0,
        1,
        0.01
    ],
    rain: [
        0,
        2,
        0.01
    ]
});
export const BLAST = defineStyle('blast', {
    rubble: 0.95,
    wreck: 1.6,
    shake: 2.7,
    stone: 0.7,
    ignite: 1.4,
    igniteChance: 0.35,
    settle: 1.5,
    fuse: 1.8
}, {
    rubble: [
        0,
        3,
        0.05
    ],
    wreck: [
        0,
        4,
        0.05
    ],
    shake: [
        0,
        6,
        0.05
    ],
    stone: [
        0.1,
        1,
        0.05
    ],
    ignite: [
        0,
        3,
        0.05
    ],
    igniteChance: [
        0,
        1,
        0.05
    ],
    settle: [
        0.5,
        4,
        0.1
    ],
    fuse: [
        0.3,
        5,
        0.1
    ]
});
export function rgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [
        v >> 16 & 255,
        v >> 8 & 255,
        v & 255
    ];
}
