import { defineStyle } from '../core/style.js';
export const LOOK = defineStyle('look', {
    inkWidth: 1.5,
    inkWidthInner: 0.85,
    inkWidthFar: 0.95,
    inkNearPx: 110,
    inkFarPx: 18,
    inkSilhouette: 1,
    inkSeam: 0.95,
    inkCrease: 0.8,
    inkDetailFar: 0.6,
    inkOverview: 1,
    inkOverviewStrength: 1,
    inkDepth: 0.07,
    wobble: 1,
    boil: 0,
    hatch: 0.55,
    hatchSpacing: 5.5,
    pencil: 1,
    paper: 1,
    ground: 0.85,
    seaKeep: 1.1,
    slabShadow: 0.16,
    halo: 0.5,
    sway: 0.11
}, {
    inkWidth: [
        0.6,
        3,
        0.05
    ],
    inkWidthInner: [
        0.4,
        3,
        0.05
    ],
    inkWidthFar: [
        0.4,
        2,
        0.05
    ],
    inkSilhouette: [
        0,
        1,
        0.05
    ],
    inkSeam: [
        0,
        1,
        0.05
    ],
    inkCrease: [
        0,
        1,
        0.05
    ],
    inkDetailFar: [
        0,
        1,
        0.05
    ],
    inkDepth: [
        0.01,
        0.3,
        0.01
    ],
    inkOverview: [
        0.2,
        1,
        0.05
    ],
    inkOverviewStrength: [
        0.2,
        1,
        0.05
    ],
    wobble: [
        0,
        2,
        0.05
    ],
    boil: [
        0,
        1,
        1
    ],
    hatch: [
        0,
        1,
        0.05
    ],
    hatchSpacing: [
        3,
        12,
        0.5
    ],
    pencil: [
        0,
        1.5,
        0.05
    ],
    paper: [
        0,
        2,
        0.05
    ],
    ground: [
        0,
        1.5,
        0.05
    ],
    seaKeep: [
        0,
        2,
        0.05
    ],
    slabShadow: [
        0,
        0.4,
        0.01
    ],
    halo: [
        0,
        1,
        0.05
    ],
    sway: [
        0,
        0.3,
        0.01
    ]
});
export const GRADE = defineStyle('grade', {
    dayTint: '#ffffff',
    dayShade: '#ffffff',
    dayLift: '#000000',
    dayInk: '#3a2f2a',
    dayChroma: 1,
    dayContrast: 1,
    daySat: 1,
    daySea: 1,
    daySlope: 1.25,
    dayCast: 0.55,
    duskTint: '#ffe6cc',
    duskShade: '#dcc6e2',
    duskLift: '#0c0409',
    duskInk: '#4a2c33',
    duskChroma: 1.3,
    duskContrast: 1.35,
    duskSat: 1,
    duskSea: 1,
    duskSlope: 0.6,
    duskCast: 0.7,
    nightTint: '#626cab',
    nightShade: '#4a5390',
    nightLift: '#080a1c',
    nightInk: '#11112c',
    nightChroma: 1,
    nightContrast: 2.6,
    nightSat: 0.72,
    nightSea: 0.74,
    nightSlope: 1.45,
    nightCast: 0.35,
    dawnTint: '#f0dcea',
    dawnShade: '#cfc4e6',
    dawnLift: '#07050c',
    dawnInk: '#3b2e40',
    dawnChroma: 1.15,
    dawnContrast: 1.25,
    dawnSat: 0.94,
    dawnSea: 0.95,
    dawnSlope: 0.65,
    dawnCast: 0.6,
    lamp: '#ffd96e',
    lampWarm: '#ffb45e',
    star: '#fff6d8'
}, Object.fromEntries([
    'day',
    'dusk',
    'night',
    'dawn'
].flatMap((part)=>[
        [
            `${part}Chroma`,
            [
                0,
                2,
                0.01
            ]
        ],
        [
            `${part}Contrast`,
            [
                0.5,
                4,
                0.05
            ]
        ],
        [
            `${part}Sat`,
            [
                0,
                1.5,
                0.01
            ]
        ],
        [
            `${part}Sea`,
            [
                0.3,
                1.2,
                0.01
            ]
        ],
        [
            `${part}Slope`,
            [
                0.3,
                3,
                0.05
            ]
        ],
        [
            `${part}Cast`,
            [
                0,
                1,
                0.05
            ]
        ]
    ])));
