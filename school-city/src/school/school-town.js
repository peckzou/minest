import { SCHOOLS } from './schools.js';
export const AVENUE_X = 76;
export const MAIN_STREET_Z = 57;
export const TOWN_AREA = {
    x0: 14,
    x1: 142,
    z0: 36,
    z1: 124
};
export const OLD_COLUMNS_PER_SCHOOL = 57 * 63 / 73;
export const MIN_GAP = 4;
const UNI_BAY = 9;
export const UNI_CAMPUS_X = [
    31,
    83
];
const UNI_BAND_Z = [
    61,
    79
];
const UNI_ROW_GAP = 9;
export const UNI_WALKS = [
    66,
    84
];
export const UNI_STREETS = [
    75,
    93
];
export const UNI_SLOTS = UNI_BAND_Z.flatMap((bandZ, band)=>UNI_CAMPUS_X.flatMap((cx, side)=>[
            0,
            1
        ].flatMap((row)=>[
                0,
                1,
                2,
                3,
                4
            ].map((c)=>{
                const r = band * 2 + row;
                return {
                    x: cx + c * UNI_BAY,
                    z: bandZ + row * UNI_ROW_GAP,
                    w: 3,
                    d: 3,
                    floors: 3 + (r + c + side) % 2,
                    color: (r * 3 + c * 5 + side) % 8
                };
            }))));
export const K12_STREETS = [
    99,
    114
];
const ROWS = [
    {
        z0: 99,
        side: 'S',
        pieces: 'hhphhppp',
        split: [
            4,
            4
        ]
    },
    {
        z0: 99,
        side: 'N',
        pieces: 'hhphhppp',
        split: [
            4,
            4
        ]
    },
    {
        z0: 114,
        side: 'S',
        pieces: 'hhhhppp',
        split: [
            4,
            3
        ]
    },
    {
        z0: 114,
        side: 'N',
        pieces: 'hhhppp' + 'p',
        split: [
            3,
            4
        ]
    }
];
const PITCH = {
    h: 9,
    p: 8
};
function layRow(row) {
    const high = [];
    const primary = [];
    let i = 0;
    row.split.forEach((count, stretch)=>{
        const kinds = [
            ...row.pieces.slice(i, i + count)
        ];
        const widths = kinds.map((k)=>k === 'h' ? 3 : 2);
        const run = kinds.slice(0, -1).reduce((n, k)=>n + PITCH[k], 0);
        let x = stretch === 0 ? AVENUE_X - 5 - widths[widths.length - 1] - run : AVENUE_X + 6;
        kinds.forEach((kind, n)=>{
            const w = widths[n];
            const z = row.side === 'S' ? row.z0 + 4 : row.z0 - 2;
            const slot = {
                x,
                z,
                w,
                d: 2,
                floors: kind === 'h' ? 2 : 1,
                color: (x + z) % 8,
                yard: row.side
            };
            (kind === 'h' ? high : primary).push(slot);
            x += PITCH[kind];
        });
        i += count;
    });
    return {
        high,
        primary
    };
}
const LAID = ROWS.map(layRow);
export const HIGH_SLOTS = LAID.flatMap((r)=>r.high);
export const PRIMARY_SLOTS = LAID.flatMap((r)=>r.primary);
export const NORTH_STREET_Z = 42;
export const PLAZA_Z0 = 47;
export const KINDER_SLOT = {
    x: 92,
    z: 43,
    w: 1,
    d: 2,
    floors: 1,
    color: 3,
    yard: 'S'
};
export const KINDER_TREES = [
    [
        95,
        45
    ],
    [
        95,
        47
    ],
    [
        97,
        46
    ]
];
export const CHAPEL_SLOT = {
    x: 56,
    z: 43,
    w: 3,
    d: 2,
    floors: 2,
    color: 6
};
export const CHAPEL_TOWER = {
    x: 59,
    z: 43,
    floors: 4
};
export const LIGHTHOUSE_SLOT = {
    x: 139,
    z: 75,
    w: 1,
    d: 1,
    floors: 5,
    color: 0
};
const SLOTS = {
    university: UNI_SLOTS,
    'high-school': HIGH_SLOTS,
    'primary-school': PRIMARY_SLOTS,
    kindergarten: [
        KINDER_SLOT
    ],
    chapel: [
        CHAPEL_SLOT
    ],
    lighthouse: [
        LIGHTHOUSE_SLOT
    ]
};
export function slotOf(s) {
    const same = SCHOOLS.filter((x)=>x.kind === s.kind);
    return SLOTS[s.kind][same.indexOf(s)];
}
export function schoolAt(kind, index) {
    return SCHOOLS.filter((x)=>x.kind === kind)[index];
}
export function centerOf(slot) {
    return {
        x: slot.x + slot.w / 2,
        y: 1 + slot.floors / 2,
        z: slot.z + slot.d / 2
    };
}
