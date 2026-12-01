import { defineStyle } from '../core/style.js';
import { hash, rand } from '../core/rand.js';
import { DEPTH } from './depth.js';
import { PALETTE, RAMPS } from './palette.js';
export const HOUSE = defineStyle('house', {
    inset: 0.07,
    proud: 0.03,
    plinthH: 0.08,
    trimH: 0.05,
    eave: 0.06,
    rake: 0.04,
    eaveDrop: 0.035,
    roofThick: 0.05,
    rise1: 0.5,
    rise2: 0.74,
    rise3: 0.95,
    leanRise: 0.42,
    sag: 0.022,
    sagMax: 0.06,
    lift: 0.05,
    parapetH: 0.14,
    foundationOut: 0.035,
    capWidth: 0.06,
    capProud: 0.03,
    tileTone: 0.06,
    gableWindow: 0.6
}, {
    inset: [
        0.03,
        0.12,
        0.005
    ],
    eave: [
        0,
        0.12,
        0.01
    ],
    rake: [
        0,
        0.12,
        0.01
    ],
    eaveDrop: [
        0,
        0.1,
        0.005
    ],
    roofThick: [
        0,
        0.1,
        0.005
    ],
    rise1: [
        0.3,
        0.7,
        0.01
    ],
    rise2: [
        0.4,
        1,
        0.01
    ],
    rise3: [
        0.5,
        1.3,
        0.01
    ],
    sag: [
        0,
        0.06,
        0.002
    ],
    lift: [
        0,
        0.1,
        0.005
    ]
});
export const WINDMILL = defineStyle('windmill', {
    footR: 0.4,
    neckR: 0.25,
    sail: 0.78,
    sailPerCell: 0.22,
    sailMax: 1.3
});
export const RANDOM_STYLE = 0;
export const HOUSE_STYLES = [
    {
        name: 'Harbour',
        wall: 5,
        hint: 'Blue roof, boarded walls, a glazed door',
        roof: 1,
        roofFor: {
            4: 4
        },
        cover: 'shingles',
        family: 'square',
        door: 'glazed',
        accent: [
            'redDark',
            'leafDark',
            'metal'
        ],
        accent2: 'white',
        trim: 'white',
        storeyBands: false,
        timberGable: false,
        plankUpper: true,
        walls: 'planks',
        chimney: {
            stack: 'plaster',
            pots: 1
        }
    },
    {
        name: 'Thatch',
        wall: 2,
        hint: 'A straw roof and green shutters',
        roof: 0,
        cover: 'thatch',
        family: 'shuttered',
        door: 'plank',
        accent: [
            'leafDark',
            'wood',
            'redDark'
        ],
        accent2: 'pink',
        trim: 'white',
        storeyBands: false,
        timberGable: false,
        plankUpper: false,
        walls: null,
        chimney: {
            stack: 'stone',
            pots: 1
        }
    },
    {
        name: 'Tudor',
        wall: 6,
        hint: 'Red tiles over half-timbered walls',
        roof: 0,
        cover: 'shingles',
        family: 'square',
        door: 'arched',
        accent: [
            'wood',
            'redDark',
            'metal'
        ],
        accent2: 'red',
        trim: 'white',
        storeyBands: false,
        timberGable: true,
        plankUpper: false,
        walls: 'timber',
        chimney: {
            stack: 'brick',
            pots: 2
        }
    },
    {
        name: 'Manor',
        wall: 0,
        hint: 'Slate roof, tall windows, bands between the storeys',
        roof: 4,
        roofFor: {
            1: 0
        },
        cover: 'shingles',
        family: 'tall',
        door: 'panel',
        accent: [
            'metal',
            'glass',
            'redDark'
        ],
        accent2: 'white',
        trim: 'white',
        storeyBands: true,
        timberGable: false,
        plankUpper: false,
        walls: null,
        chimney: {
            stack: 'stone',
            pots: 2
        }
    },
    {
        name: 'Farm',
        wall: 4,
        hint: 'Green roof, timbered gables, boarded upper storeys',
        roof: 3,
        roofFor: {
            3: 0,
            7: 0
        },
        cover: 'shingles',
        family: 'shuttered',
        door: 'plank',
        accent: [
            'wood',
            'redDark',
            'leafDark'
        ],
        accent2: 'yellow',
        trim: 'white',
        storeyBands: false,
        timberGable: true,
        plankUpper: true,
        walls: null,
        chimney: {
            stack: 'brick',
            pots: 1
        }
    },
    {
        name: 'Villa',
        wall: 3,
        hint: 'Orange tiles and round-topped windows',
        roof: 2,
        roofFor: {
            0: 0,
            6: 0
        },
        cover: 'shingles',
        family: 'arched',
        door: 'arched',
        accent: [
            'glass',
            'leafDark',
            'wood'
        ],
        accent2: 'pink',
        trim: 'white',
        storeyBands: true,
        timberGable: false,
        plankUpper: false,
        walls: null,
        chimney: {
            stack: 'plaster',
            pots: 2
        }
    }
];
export function isHouseStyle(n) {
    return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= HOUSE_STYLES.length;
}
export function houseStyle(n) {
    return n !== undefined && n >= 1 ? HOUSE_STYLES[n - 1] ?? null : null;
}
export function styleRoof(style, color) {
    const c = (color % 8 + 8) % 8;
    return style.roofFor?.[c] ?? style.roof;
}
export function styleAccent(style, color) {
    const c = (color % 8 + 8) % 8;
    const name = style.accent.find((a)=>!ACCENT_CLASH[c].includes(a)) ?? style.accent[0];
    return PALETTE[name];
}
const ROOF_CLASH = [
    [
        2
    ],
    [
        4
    ],
    [],
    [
        3
    ],
    [
        1
    ],
    [],
    [
        2
    ],
    [
        3
    ]
];
const ACCENTS = [
    'redDark',
    'glass',
    'leafDark',
    'wood',
    'metal'
];
const ACCENT_CLASH = [
    [],
    [
        'glass'
    ],
    [
        'redDark'
    ],
    [
        'leafDark'
    ],
    [
        'glass'
    ],
    [],
    [
        'wood'
    ],
    [
        'leafDark'
    ]
];
export function personalityOf(seed, color, role, size = 1, rustic = false, style = RANDOM_STYLE) {
    const chosen = houseStyle(style);
    if (chosen) return styledPersonality(chosen, style, seed, color, role);
    return rolledPersonality(seed, color, role, size, rustic);
}
function styledPersonality(st, style, seed, color, role) {
    const c = (color % 8 + 8) % 8;
    let roof = styleRoof(st, c);
    let cover = st.cover;
    let family = st.family;
    let door = st.door;
    let accent = styleAccent(st, c);
    let trim = PALETTE[st.trim];
    let storeyBands = st.storeyBands;
    let timberGable = st.timberGable;
    let plankUpper = st.plankUpper;
    if (role === 'chapel') {
        family = 'arched';
        door = 'arched';
        roof = c === 4 ? 4 : 1;
        cover = 'shingles';
        accent = PALETTE.wood;
        timberGable = false;
        plankUpper = false;
    } else if (role === 'stilt-house') {
        family = 'square';
        door = 'plank';
        timberGable = false;
    } else if (role === 'greenhouse') {
        cover = 'glass';
        door = 'glazed';
    } else if (role === 'boathouse') {
        family = 'square';
    } else if (role === 'keepers-cottage') {
        roof = 0;
        cover = 'shingles';
        accent = PALETTE.redDark;
        trim = PALETTE.red;
    } else if (role === 'town-hall') {
        family = 'tall';
        door = 'panel';
        storeyBands = true;
    }
    return {
        family,
        roof,
        roofColor: cover === 'thatch' ? PALETTE.sand : cover === 'glass' ? PALETTE.glass : RAMPS.roof[roof],
        cover,
        trim,
        accent,
        accent2: PALETTE[st.accent2],
        door,
        storeyBands,
        timberGable,
        plankUpper,
        lean: rand(seed, 'persona', 'lean') * 2 - 1,
        rustic: role === 'chapel' ? null : st.walls,
        style,
        chimney: st.chimney
    };
}
function rolledPersonality(seed, color, role, size = 1, rustic = false) {
    const r = (...p)=>rand(seed, 'persona', ...p);
    const c = (color % 8 + 8) % 8;
    const roofs = RAMPS.roof.map((_, i)=>i).filter((i)=>!ROOF_CLASH[c].includes(i));
    let roof = roofs[Math.floor(r('roof') * roofs.length)];
    const accents = ACCENTS.filter((a)=>!ACCENT_CLASH[c].includes(a));
    let accent = PALETTE[accents[Math.floor(r('accent') * accents.length)]];
    const families = [
        'square',
        'square',
        'tall',
        'arched',
        'shuttered',
        'shuttered'
    ];
    let family = families[Math.floor(r('family') * families.length)];
    const doors = [
        'plank',
        'panel',
        'panel',
        'arched',
        'glazed'
    ];
    let door = doors[Math.floor(r('door') * doors.length)];
    let cover = 'shingles';
    let trim = PALETTE.white;
    if (role === 'chapel') {
        family = 'arched';
        door = 'arched';
        roof = c === 4 ? 4 : 1;
        accent = PALETTE.wood;
    } else if (role === 'stilt-house') {
        family = 'square';
        door = 'plank';
    } else if (role === 'greenhouse') {
        cover = 'glass';
        door = 'glazed';
    } else if (role === 'manor') {
        family = r('family') < 0.5 ? 'tall' : 'arched';
        door = 'panel';
    } else if (role === 'boathouse') {
        family = 'square';
    } else if (role === 'keepers-cottage') {
        roof = 0;
        accent = PALETTE.redDark;
        trim = PALETTE.red;
    } else if (role === 'town-hall') {
        family = 'tall';
        door = 'panel';
    } else if (role === 'cottage' && size <= 4 && r('thatch') < 0.16) {
        cover = 'thatch';
    }
    let rusticWalls = null;
    if (rustic) {
        if (size <= 6 && r('rustic-thatch') < DEPTH.rusticThatch) cover = 'thatch';
        rusticWalls = [
            'timber',
            'timber',
            'stone',
            'planks'
        ][Math.floor(r('rustic-walls') * 4)];
    }
    const accent2 = [
        PALETTE.yellow,
        PALETTE.pink,
        PALETTE.red,
        PALETTE.white
    ][hash(seed, 'accent2') % 4];
    return {
        family,
        roof,
        roofColor: cover === 'thatch' ? PALETTE.sand : cover === 'glass' ? PALETTE.glass : RAMPS.roof[roof],
        cover,
        trim,
        accent,
        accent2,
        door,
        storeyBands: role === 'town-hall' || rusticWalls !== 'timber' && r('bands') < 0.7,
        timberGable: role !== 'chapel' && role !== 'stilt-house' && r('timber-gable') < 0.22,
        plankUpper: role !== 'chapel' && r('plank-upper') < 0.18,
        lean: r('lean') * 2 - 1,
        rustic: rusticWalls
    };
}
export function mixColor(a, b, t) {
    const p = (s, i)=>Number.parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
    return [
        0,
        1,
        2
    ].map((i)=>Math.round(p(a, i) + (p(b, i) - p(a, i)) * t));
}
