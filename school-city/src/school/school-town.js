import { SCHOOLS } from './schools.js';
import { CHAPEL_SHAPE, HIGH_SHAPES, KINDER_SHAPE, LIGHTHOUSE_SHAPE, PRIMARY_SHAPES, shapeCells, shapeIn, shapeStats, UNIVERSITY_SHAPES } from './school-shapes.js';
export const AVENUE_X = 76;
export const MAIN_STREET_Z = 66;
export const NORTH_STREET_Z = 42;
const MAIN_STREET_STRIP_END = 70;
export const TOWN_AREA = {
    x0: 14,
    x1: 142,
    z0: 36,
    z1: 140
};
export const OLD_COLUMNS_PER_SCHOOL = 57 * 63 / 73;
export const MIN_GAP = 4;
const GAP = 6;
const hash = (n)=>(Math.imul(n + 1, 2654435761) >>> 0) % 1000 / 1000;
const gapOf = (a, b)=>Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.z - (a.z + a.d), a.z - (b.z + b.d));
function make(shape, variant, x, z, colorIndex, yard) {
    const cells = shapeCells(shape, variant);
    return {
        x,
        z,
        w: cells.w,
        d: cells.d,
        floors: shapeStats(cells).storeys,
        color: shape.palette[colorIndex % shape.palette.length],
        yard,
        shape: shape.id,
        variant,
        cells
    };
}
export const AVENUE = [
    [
        79,
        38
    ],
    [
        79,
        46
    ],
    [
        76,
        56
    ],
    [
        76,
        66
    ],
    [
        74,
        78
    ],
    [
        75,
        92
    ],
    [
        77,
        104
    ],
    [
        77,
        116
    ],
    [
        75,
        128
    ],
    [
        75,
        140
    ]
];
export const MAIN_STREET = [
    [
        16,
        70
    ],
    [
        30,
        65
    ],
    [
        46,
        68
    ],
    [
        62,
        64
    ],
    [
        76,
        66
    ],
    [
        92,
        69
    ],
    [
        108,
        64
    ],
    [
        124,
        67
    ],
    [
        138,
        61
    ]
];
export const NORTH_STREET = [
    [
        38,
        44
    ],
    [
        48,
        43
    ],
    [
        60,
        41
    ],
    [
        70,
        43
    ],
    [
        82,
        42
    ],
    [
        92,
        42
    ],
    [
        104,
        42
    ],
    [
        114,
        44
    ],
    [
        124,
        45
    ]
];
export const PLAZA = {
    x: 76,
    z: 53,
    r: 5.6
};
const CAMPUS_PLANS = [
    [
        [
            'dome-clock',
            0,
            0
        ],
        [
            'ring',
            0,
            0
        ],
        [
            'twin-towers',
            0,
            1
        ],
        [
            'hall-chapel',
            0,
            1
        ],
        [
            'arcade-tower',
            0,
            0
        ],
        [
            'long-hall',
            2,
            1
        ],
        [
            'corner-tower',
            0,
            0
        ],
        [
            'court-U',
            1,
            1
        ],
        [
            'terraces',
            1,
            0
        ],
        [
            'corner-tower',
            2,
            1
        ]
    ],
    [
        [
            'wide-hall',
            0,
            0
        ],
        [
            's-step',
            1,
            1
        ],
        [
            'court-U',
            0,
            0
        ],
        [
            'gothic-L',
            0,
            1
        ],
        [
            'cross',
            0,
            0
        ],
        [
            'tee',
            1,
            1
        ],
        [
            'terraces',
            0,
            0
        ],
        [
            'corner-tower',
            1,
            1
        ],
        [
            'long-hall',
            0,
            1
        ],
        [
            'hall-chapel',
            1,
            0
        ]
    ],
    [
        [
            'tee',
            0,
            0
        ],
        [
            'wide-hall',
            1,
            1
        ],
        [
            'cross',
            1,
            0
        ],
        [
            's-step',
            0,
            1
        ],
        [
            'corner-tower',
            2,
            0
        ],
        [
            'ring',
            1,
            1
        ],
        [
            'court-U',
            0,
            0
        ],
        [
            'terraces',
            2,
            1
        ],
        [
            'hall-chapel',
            2,
            0
        ],
        [
            'gothic-L',
            1,
            1
        ]
    ],
    [
        [
            'twin-towers',
            1,
            0
        ],
        [
            'dome-clock',
            1,
            1
        ],
        [
            'terraces',
            0,
            0
        ],
        [
            'gothic-L',
            0,
            1
        ],
        [
            'cross',
            0,
            0
        ],
        [
            'hall-chapel',
            2,
            1
        ],
        [
            'corner-tower',
            0,
            0
        ],
        [
            'tee',
            0,
            1
        ],
        [
            'court-U',
            2,
            0
        ],
        [
            's-step',
            2,
            1
        ]
    ]
];
const CAMPUS_GEO = [
    {
        x: 15,
        zc: [
            77,
            88
        ],
        phase: 0
    },
    {
        x: 85,
        zc: [
            78,
            89
        ],
        phase: 1.7
    },
    {
        x: 15,
        zc: [
            96,
            106
        ],
        phase: 3.1
    },
    {
        x: 85,
        zc: [
            97,
            106
        ],
        phase: 4.4
    }
];
const uniSlots = new Array(40);
const uniCampus = new Array(40);
const uniRow = new Array(40);
{
    const placed = [];
    for (const [band, row] of [
        [
            0,
            0
        ],
        [
            0,
            1
        ],
        [
            1,
            0
        ],
        [
            1,
            1
        ]
    ]){
        for (const c of [
            band * 2,
            band * 2 + 1
        ]){
            const geo = CAMPUS_GEO[c];
            let cursor = geo.x + row;
            CAMPUS_PLANS[c].forEach(([shapeId, variant, r], j)=>{
                if (r !== row) return;
                const shape = shapeIn(UNIVERSITY_SHAPES, shapeId);
                const cells = shapeCells(shape, variant);
                const x = cursor;
                const wave = 3.2 * Math.sin((x + cells.w / 2) / 9 + geo.phase) + (hash(c * 10 + j) - 0.5) * 2;
                let z = Math.round(geo.zc[row] + wave) - Math.floor(cells.d / 2);
                z = Math.max(z, MAIN_STREET_STRIP_END + 3);
                for (const p of placed){
                    if (Math.max(p.x - (x + cells.w), x - (p.x + p.w)) < GAP) z = Math.max(z, p.z + p.d + GAP);
                }
                const slot = make(shape, variant, x, z, c + j + Math.floor(j / 3), undefined);
                slot.door = row === 0 ? 'S' : 'N';
                placed.push(slot);
                uniSlots[c * 10 + j] = slot;
                uniCampus[c * 10 + j] = c;
                uniRow[c * 10 + j] = row;
                cursor = x + cells.w + GAP;
            });
        }
    }
}const MALLS = [
    {
        z0: 50,
        westEnd: 65,
        eastStart: 88,
        west: 5,
        kinds: [
            ...'hpphpphpph'
        ],
        phase: 0.6
    },
    {
        z0: 127,
        westEnd: 70,
        eastStart: 86,
        west: 5,
        kinds: [
            'hh',
            'hp',
            'ph',
            'hp',
            'hh',
            'pp',
            'ph',
            'hp',
            'hh',
            'pp'
        ],
        phase: 2.4
    }
];
const highList = [];
const primaryList = [];
export const MALL_BAYS = [];
export const MALL_WALKS = [];
const bayLots = [];
let highN = 0, primaryN = 0;
MALLS.forEach((mall, mi)=>{
    const pickSlot = (kind, at)=>{
        const slot = kind === 'h' ? ((n)=>make(HIGH_SHAPES[(n * 5 + mi * 2) % HIGH_SHAPES.length], n % 3 === 1 ? 1 : 0, 0, 0, n + mi, at))(highN++) : ((n)=>make(PRIMARY_SHAPES[(n * 3 + mi) % PRIMARY_SHAPES.length], n % 3 === 2 ? 1 : 0, 0, 0, n + mi, at))(primaryN++);
        (kind === 'h' ? highList : primaryList).push(slot);
        return slot;
    };
    const bays = mall.kinds.map((k)=>{
        const two = k.length === 2;
        const n = two ? pickSlot(k[0], 'N') : null;
        const s = pickSlot(two ? k[1] : k, 'S');
        return {
            n,
            s,
            W: Math.max(n?.w ?? 0, s.w)
        };
    });
    const out = [];
    const north = [], south = [];
    let x = 0;
    bays.forEach(({ n, s, W }, b)=>{
        if (b === 0) x = mall.westEnd - (bays.slice(0, mall.west).reduce((t, q)=>t + q.W, 0) + GAP * (mall.west - 1));
        if (b === mall.west) x = mall.eastStart;
        const mz = mall.z0 + Math.round(2.2 * Math.sin(b * 0.95 + mall.phase));
        const back = n && b % 4 === 2 ? 1 : 0;
        if (n) {
            n.x = x + Math.floor((W - n.w) / 2);
            n.z = mz - n.d - back;
        }
        s.x = x + (b % 2 === 0 ? W - s.w : 0);
        s.z = mz + 4 + back;
        out.push({
            x0: x,
            x1: x + W - 1,
            mz
        });
        north.push([
            x - 1,
            mz
        ], [
            x + W,
            mz
        ]);
        south.push([
            x - 1,
            mz + 3
        ], [
            x + W,
            mz + 3
        ]);
        bayLots.push({
            x0: x - 2,
            x1: x + W + 1,
            z0: (n ? n.z - 3 : mz) - 1,
            z1: s.z + s.d + 3
        });
        x += W + GAP;
    });
    MALL_BAYS.push(out);
    MALL_WALKS.push([
        north,
        south
    ]);
});
export const HIGH_SLOTS = highList;
export const PRIMARY_SLOTS = primaryList;
export const KINDER_SLOT = {
    ...make(KINDER_SHAPE, 0, 92, 40, 0, 'N')
};
export const KINDER_TREES = [
    [
        89,
        39
    ],
    [
        95,
        38
    ],
    [
        95,
        41
    ]
];
export const CHAPEL_SLOT = make(CHAPEL_SHAPE, 0, 54, 38, 0);
export const CHAPEL_TOWER = {
    x: 57,
    z: 38,
    floors: 4
};
export const LIGHTHOUSE_SLOT = make(LIGHTHOUSE_SHAPE, 0, 139, 60, 0);
export const UNI_SLOTS = uniSlots;
export const UNI_CAMPUS = uniCampus;
export const UNI_ROW = uniRow;
function midline(upper, lower, x0, x1) {
    const zs = [];
    const xs = [];
    for(let x = x0; x <= x1; x += 6){
        const near = (b)=>b.x <= x + 8 && b.x + b.w >= x - 8;
        const up = upper.filter(near), lo = lower.filter(near);
        xs.push(x);
        zs.push(up.length > 0 && lo.length > 0 ? Math.round((Math.max(...up.map((b)=>b.z + b.d)) + Math.min(...lo.map((b)=>b.z)) - 1) / 2) : undefined);
    }
    const known = zs.map((z, i)=>z === undefined ? -1 : i).filter((i)=>i >= 0);
    if (known.length === 0) return [];
    const filled = zs.map((z, i)=>{
        if (z !== undefined) return z;
        const before = [
            ...known
        ].reverse().find((k)=>k < i), after = known.find((k)=>k > i);
        if (before === undefined) return zs[after];
        if (after === undefined) return zs[before];
        return Math.round(zs[before] + (zs[after] - zs[before]) * (i - before) / (after - before));
    });
    return xs.map((x, i)=>[
            x,
            Math.round((filled[Math.max(0, i - 1)] + 2 * filled[i] + filled[Math.min(filled.length - 1, i + 1)]) / 4)
        ]);
}
export const CAMPUS_WALKS = [
    0,
    1,
    2,
    3
].map((c)=>{
    const mine = uniSlots.filter((_, i)=>uniCampus[i] === c);
    const row = (r)=>uniSlots.filter((_, i)=>uniCampus[i] === c && uniRow[i] === r);
    return midline(row(0), row(1), Math.min(...mine.map((s)=>s.x)) - 1, Math.max(...mine.map((s)=>s.x + s.w)) + 1);
});
export const COLLECTOR = midline(uniSlots.filter((_, i)=>uniCampus[i] < 2 && uniRow[i] === 1), uniSlots.filter((_, i)=>uniCampus[i] >= 2 && uniRow[i] === 0), 16, 140);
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
export const PONDS = (()=>{
    const out = [];
    const at = (id, w, d)=>{
        const s = slotOf(SCHOOLS.find((x)=>x.id === id));
        if (s) out.push({
            school: id,
            x: s.x + s.w + 2,
            z: s.z + Math.floor((s.d - d) / 2),
            w,
            d
        });
    };
    at('pku', 3, 5);
    at('cambridge', 2, 5);
    return out;
})();
export const LOTS = [
    ...UNI_SLOTS.map((s)=>({
            x0: s.x - 1,
            z0: s.z - 1,
            x1: s.x + s.w,
            z1: s.z + s.d
        })),
    ...bayLots,
    {
        x0: CHAPEL_SLOT.x - 1,
        z0: CHAPEL_SLOT.z - 1,
        x1: CHAPEL_TOWER.x + 1,
        z1: CHAPEL_SLOT.z + CHAPEL_SLOT.d
    },
    {
        x0: KINDER_SLOT.x - 2,
        z0: KINDER_SLOT.z - 4,
        x1: KINDER_SLOT.x + 2,
        z1: KINDER_SLOT.z + KINDER_SLOT.d
    },
    {
        x0: LIGHTHOUSE_SLOT.x - 2,
        z0: LIGHTHOUSE_SLOT.z - 2,
        x1: LIGHTHOUSE_SLOT.x,
        z1: LIGHTHOUSE_SLOT.z + 2
    }
];
export { gapOf };
