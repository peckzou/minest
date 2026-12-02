import { SCHOOLS } from './schools.js';
export const AVENUE_X = 37;
export const MAIN_STREET_Z = 26;
const UNI_ROWS = [
    28,
    32,
    37,
    41
];
const UNI_COLUMNS = [
    17,
    21,
    25,
    29,
    33,
    39,
    43,
    47,
    51,
    55
];
export const UNI_WALKS = [
    31,
    40
];
export const UNI_SLOTS = UNI_ROWS.flatMap((z, r)=>UNI_COLUMNS.map((x, c)=>({
            x,
            z,
            w: 3,
            d: 3,
            floors: 3 + (r + c) % 2,
            color: (r * 3 + c * 5) % 8
        })));
export const K12_STREETS = [
    51,
    63
];
const ROWS = [
    {
        z0: 51,
        side: 'S',
        pieces: 'hhphhppp',
        starts: [
            22,
            40
        ],
        split: [
            3,
            5
        ],
        pitch: {
            h: 6,
            p: 5
        }
    },
    {
        z0: 51,
        side: 'N',
        pieces: 'hhphhppp',
        starts: [
            22,
            40
        ],
        split: [
            3,
            5
        ],
        pitch: {
            h: 6,
            p: 5
        }
    },
    {
        z0: 63,
        side: 'S',
        pieces: 'hhhhppp',
        starts: [
            28,
            40
        ],
        split: [
            1,
            6
        ],
        pitch: {
            h: 5,
            p: 4
        }
    },
    {
        z0: 63,
        side: 'N',
        pieces: 'hhhppp' + 'p',
        starts: [
            28,
            40
        ],
        split: [
            1,
            6
        ],
        pitch: {
            h: 5,
            p: 4
        }
    }
];
function layRow(row) {
    const high = [];
    const primary = [];
    let i = 0;
    row.split.forEach((count, stretch)=>{
        let x = row.starts[stretch];
        for(let n = 0; n < count; n++, i++){
            const kind = row.pieces[i];
            const w = kind === 'h' ? 3 : 2;
            const z = row.side === 'S' ? row.z0 + 1 : row.z0 - 2;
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
            x += kind === 'h' ? row.pitch.h : row.pitch.p;
        }
    });
    return {
        high,
        primary
    };
}
const LAID = ROWS.map(layRow);
export const HIGH_SLOTS = LAID.flatMap((r)=>r.high);
export const PRIMARY_SLOTS = LAID.flatMap((r)=>r.primary);
export const NORTH_STREET_Z = 19;
export const KINDER_SLOT = {
    x: 43,
    z: 20,
    w: 1,
    d: 2,
    floors: 1,
    color: 3,
    yard: 'S'
};
export const KINDER_TREES = [
    [
        46,
        22
    ],
    [
        46,
        24
    ]
];
export const CHAPEL_SLOT = {
    x: 26,
    z: 20,
    w: 3,
    d: 2,
    floors: 2,
    color: 6
};
export const CHAPEL_TOWER = {
    x: 29,
    z: 20,
    floors: 4
};
export const LIGHTHOUSE_SLOT = {
    x: 62,
    z: 38,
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
