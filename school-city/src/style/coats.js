import { LOOK } from './look.js';
const hex = (h)=>[
        parseInt(h.slice(1, 3), 16) / 255,
        parseInt(h.slice(3, 5), 16) / 255,
        parseInt(h.slice(5, 7), 16) / 255
    ];
const PLAIN = {
    tint: [
        1,
        1,
        1
    ],
    sat: 1,
    contrast: 1,
    duo: 0,
    low: [
        0,
        0,
        0
    ],
    high: [
        1,
        1,
        1
    ],
    wash: 0,
    inkTone: 0,
    ink: null
};
export const COATS = [
    {
        ...PLAIN,
        id: 'original',
        name: 'Pencil and ink',
        zh: '铅笔墨线',
        look: {},
        css: ''
    },
    {
        ...PLAIN,
        id: 'pocket',
        name: 'Pocket City',
        zh: 'Pocket City',
        look: {
            hatch: 0,
            pencil: 0.3,
            paper: 0.55,
            wobble: 0.35,
            inkWidth: 0.95,
            inkWidthInner: 0.6,
            inkWidthFar: 0.7,
            inkCrease: 0.55
        },
        tint: hex('#fff9ea'),
        sat: 0.94,
        contrast: 0.95,
        wash: 0.25,
        inkTone: 0.5,
        ink: hex('#51465a'),
        css: 'saturate(.94) sepia(.08)'
    },
    {
        ...PLAIN,
        id: 'watercolour',
        name: 'Watercolour',
        zh: '水彩',
        look: {
            hatch: 0.08,
            pencil: 0.25,
            paper: 1.6,
            wobble: 1.4,
            inkWidth: 0.9,
            inkWidthInner: 0.5,
            inkWidthFar: 0.6,
            inkSeam: 0.5,
            inkCrease: 0.35
        },
        tint: hex('#fffdf6'),
        sat: 1.02,
        contrast: 0.9,
        wash: 1,
        inkTone: 0.72,
        ink: hex('#4d4a5c'),
        css: 'saturate(1.02) contrast(.92) brightness(1.04)'
    },
    {
        ...PLAIN,
        id: 'ink',
        name: 'Ink sketch',
        zh: '墨稿',
        look: {
            hatch: 1,
            hatchSpacing: 4.5,
            pencil: 1.2,
            paper: 1.2,
            wobble: 1.3,
            inkWidth: 1.7,
            inkWidthInner: 1
        },
        sat: 0,
        contrast: 1.12,
        duo: 0.85,
        low: hex('#4a4038'),
        high: hex('#fbf6e8'),
        css: 'grayscale(1) sepia(.25) contrast(1.1)'
    },
    {
        ...PLAIN,
        id: 'blueprint',
        name: 'Blueprint',
        zh: '蓝图',
        look: {
            hatch: 0.25,
            pencil: 0.8,
            paper: 1.1,
            wobble: 0.5,
            inkWidth: 1.1,
            inkWidthInner: 0.7
        },
        sat: 0,
        duo: 1,
        low: hex('#0f2f63'),
        high: hex('#3a6cb4'),
        ink: hex('#e8f2ff'),
        css: 'grayscale(1) sepia(1) hue-rotate(180deg) saturate(2.4) brightness(.8)'
    },
    {
        ...PLAIN,
        id: 'print',
        name: 'Evening print',
        zh: '晚霞版画',
        look: {
            hatch: 0.3,
            pencil: 0.6,
            paper: 1.3,
            wobble: 0.7,
            inkWidth: 1.4
        },
        tint: hex('#fff0dc'),
        sat: 1.05,
        contrast: 1.08,
        duo: 0.42,
        low: hex('#5b3a6e'),
        high: hex('#ffd9a0'),
        wash: 0.35,
        inkTone: 0.2,
        ink: hex('#43264f'),
        css: 'sepia(.35) saturate(1.3) hue-rotate(-12deg)'
    }
];
const first = {
    ...LOOK
};
let now = COATS[0];
export function setBaseLook(key, value) {
    first[key] = value;
    LOOK[key] = value;
}
export const coat = ()=>now;
export function setCoat(id) {
    now = COATS.find((c)=>c.id === id) ?? COATS[0];
    Object.assign(LOOK, first, now.look);
    return now;
}
