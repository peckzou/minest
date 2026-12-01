import { defineStyle } from '../core/style.js';
import { PALETTE } from './palette.js';
export const TERRAIN = defineStyle('terrain', {
    radius: 0.5,
    radiusVary: 0.1,
    radiusBuilt: 0.1,
    wobble: 0.045,
    levelTint: 0.34,
    turf: 0.12,
    ledge: 0.17,
    turfOut: 0.025,
    beachRun: 0.3,
    earthRun: 0.06,
    rockRun: 0.0,
    shoreRun: 0.1,
    bankRun: 0.34,
    rockTop: '#d9d0c0',
    rockMoss: '#c3c99e',
    grassDry: '#c6d29a',
    rockWander: 0.6,
    rockTufts: 0.22,
    screeDrop: 3,
    slabRadius: 3,
    seaDepth: 0.52,
    earthDepth: 0.95
}, {
    radius: [
        0.1,
        0.5,
        0.01
    ],
    radiusVary: [
        0,
        0.3,
        0.01
    ],
    radiusBuilt: [
        0.02,
        0.5,
        0.01
    ],
    wobble: [
        0,
        0.12,
        0.005
    ],
    levelTint: [
        0,
        1,
        0.02
    ],
    turf: [
        0,
        0.3,
        0.01
    ],
    ledge: [
        0,
        0.3,
        0.01
    ],
    turfOut: [
        0,
        0.08,
        0.005
    ],
    beachRun: [
        0,
        0.45,
        0.01
    ],
    earthRun: [
        0,
        0.2,
        0.01
    ],
    rockRun: [
        0,
        0.2,
        0.01
    ],
    shoreRun: [
        0,
        0.3,
        0.01
    ],
    bankRun: [
        0,
        0.45,
        0.01
    ],
    rockWander: [
        0,
        1.2,
        0.02
    ],
    rockTufts: [
        0,
        0.6,
        0.01
    ],
    screeDrop: [
        2,
        8,
        1
    ],
    slabRadius: [
        0.5,
        4,
        0.1
    ],
    seaDepth: [
        0.1,
        1.5,
        0.02
    ],
    earthDepth: [
        0.2,
        2,
        0.05
    ]
});
export function terraceGrass(level) {
    const rgb = (hex)=>{
        const n = Number.parseInt(hex.slice(1), 16);
        return [
            n >> 16 & 255,
            n >> 8 & 255,
            n & 255
        ];
    };
    const a = rgb(PALETTE.grass), b = rgb(PALETTE.grassHigh);
    const t = Math.min(1, Math.max(0, level - 1) * TERRAIN.levelTint);
    return [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
    ];
}
