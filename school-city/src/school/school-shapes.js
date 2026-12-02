export function shapeCells(shape, variant = 0) {
    let w = 0, d = 0;
    for (const [dx, dz, pw, pd] of shape.parts){
        w = Math.max(w, dx + pw);
        d = Math.max(d, dz + pd);
    }
    const f = new Array(w * d).fill(0);
    for (const [dx, dz, pw, pd, fl] of shape.parts){
        for(let z = dz; z < dz + pd; z++)for(let x = dx; x < dx + pw; x++)f[z * w + x] = fl;
    }
    if (variant === 0) return {
        w,
        d,
        floors: f
    };
    const out = new Array(w * d).fill(0);
    if (variant === 3) {
        for(let z = 0; z < d; z++)for(let x = 0; x < w; x++)out[x * d + z] = f[z * w + x];
        return {
            w: d,
            d: w,
            floors: out
        };
    }
    for(let z = 0; z < d; z++){
        for(let x = 0; x < w; x++)out[z * w + x] = f[(variant === 2 ? d - 1 - z : z) * w + (variant === 1 ? w - 1 - x : x)];
    }
    return {
        w,
        d,
        floors: out
    };
}
export function shapeStats(c) {
    let footprint = 0, storeys = 0;
    for (const v of c.floors){
        if (v > 0) footprint++;
        storeys = Math.max(storeys, v);
    }
    return {
        footprint,
        storeys
    };
}
export const UNIVERSITY_SHAPES = [
    {
        id: 'ring',
        palette: [
            0,
            4,
            1
        ],
        parts: [
            [
                0,
                0,
                5,
                5,
                3
            ],
            [
                1,
                1,
                3,
                3,
                0
            ],
            [
                0,
                0,
                1,
                1,
                4
            ],
            [
                4,
                0,
                1,
                1,
                4
            ],
            [
                0,
                4,
                1,
                1,
                4
            ],
            [
                4,
                4,
                1,
                1,
                4
            ]
        ]
    },
    {
        id: 'gothic-L',
        palette: [
            5,
            2,
            7
        ],
        parts: [
            [
                0,
                0,
                5,
                2,
                3
            ],
            [
                0,
                2,
                2,
                3,
                3
            ],
            [
                0,
                0,
                1,
                1,
                6
            ]
        ]
    },
    {
        id: 'court-U',
        palette: [
            3,
            6,
            0
        ],
        parts: [
            [
                0,
                0,
                5,
                2,
                3
            ],
            [
                0,
                2,
                1,
                2,
                3
            ],
            [
                4,
                2,
                1,
                2,
                3
            ],
            [
                0,
                0,
                1,
                1,
                5
            ],
            [
                4,
                0,
                1,
                1,
                5
            ]
        ]
    },
    {
        id: 'long-hall',
        palette: [
            1,
            7,
            4
        ],
        parts: [
            [
                0,
                0,
                7,
                3,
                3
            ],
            [
                2,
                0,
                3,
                3,
                4
            ],
            [
                3,
                1,
                1,
                1,
                6
            ]
        ]
    },
    {
        id: 'terraces',
        palette: [
            2,
            5,
            3
        ],
        parts: [
            [
                0,
                0,
                6,
                4,
                2
            ],
            [
                2,
                0,
                4,
                4,
                3
            ],
            [
                4,
                0,
                2,
                4,
                4
            ]
        ]
    },
    {
        id: 'corner-tower',
        palette: [
            6,
            0,
            5
        ],
        parts: [
            [
                0,
                0,
                3,
                3,
                3
            ],
            [
                0,
                0,
                1,
                1,
                6
            ]
        ]
    },
    {
        id: 'twin-towers',
        palette: [
            4,
            3,
            1
        ],
        parts: [
            [
                0,
                0,
                2,
                3,
                5
            ],
            [
                5,
                0,
                2,
                3,
                5
            ],
            [
                2,
                1,
                3,
                2,
                3
            ]
        ]
    },
    {
        id: 'wide-hall',
        palette: [
            7,
            2,
            6
        ],
        parts: [
            [
                0,
                0,
                8,
                2,
                3
            ],
            [
                3,
                0,
                2,
                2,
                5
            ]
        ]
    },
    {
        id: 'cross',
        palette: [
            0,
            6,
            2
        ],
        parts: [
            [
                1,
                0,
                3,
                5,
                3
            ],
            [
                0,
                1,
                5,
                3,
                3
            ],
            [
                1,
                1,
                3,
                3,
                4
            ],
            [
                2,
                2,
                1,
                1,
                6
            ]
        ]
    },
    {
        id: 'tee',
        palette: [
            5,
            1,
            4
        ],
        parts: [
            [
                0,
                0,
                7,
                2,
                3
            ],
            [
                2,
                2,
                3,
                3,
                4
            ]
        ]
    },
    {
        id: 'dome-clock',
        palette: [
            0,
            7,
            3
        ],
        parts: [
            [
                0,
                0,
                4,
                4,
                3
            ],
            [
                1,
                1,
                2,
                2,
                5
            ],
            [
                4,
                0,
                1,
                1,
                5
            ]
        ]
    },
    {
        id: 's-step',
        palette: [
            3,
            4,
            6
        ],
        parts: [
            [
                0,
                0,
                4,
                2,
                3
            ],
            [
                2,
                2,
                4,
                2,
                4
            ]
        ]
    },
    {
        id: 'arcade-tower',
        palette: [
            2,
            7,
            5
        ],
        parts: [
            [
                0,
                0,
                3,
                3,
                3
            ],
            [
                3,
                1,
                5,
                1,
                1
            ],
            [
                2,
                2,
                1,
                1,
                7
            ]
        ]
    },
    {
        id: 'hall-chapel',
        palette: [
            6,
            1,
            4
        ],
        parts: [
            [
                0,
                0,
                4,
                4,
                3
            ],
            [
                4,
                1,
                3,
                2,
                4
            ],
            [
                6,
                1,
                1,
                2,
                5
            ]
        ]
    }
];
export const HIGH_SHAPES = [
    {
        id: 'bar',
        palette: [
            1,
            5,
            3
        ],
        parts: [
            [
                0,
                0,
                4,
                2,
                2
            ]
        ]
    },
    {
        id: 'L',
        palette: [
            2,
            6,
            4
        ],
        parts: [
            [
                0,
                0,
                4,
                1,
                2
            ],
            [
                0,
                1,
                2,
                2,
                2
            ],
            [
                0,
                0,
                1,
                1,
                3
            ]
        ]
    },
    {
        id: 'T',
        palette: [
            4,
            0,
            7
        ],
        parts: [
            [
                0,
                0,
                5,
                1,
                2
            ],
            [
                2,
                1,
                1,
                2,
                2
            ],
            [
                2,
                2,
                1,
                1,
                3
            ]
        ]
    },
    {
        id: 'end-wing',
        palette: [
            5,
            3,
            1
        ],
        parts: [
            [
                0,
                0,
                2,
                2,
                3
            ],
            [
                2,
                0,
                2,
                2,
                2
            ]
        ]
    },
    {
        id: 'two-level',
        palette: [
            7,
            2,
            6
        ],
        parts: [
            [
                0,
                0,
                6,
                2,
                1
            ],
            [
                2,
                0,
                3,
                2,
                2
            ]
        ]
    },
    {
        id: 'court-U',
        palette: [
            3,
            4,
            0
        ],
        parts: [
            [
                0,
                0,
                5,
                2,
                2
            ],
            [
                0,
                2,
                1,
                1,
                2
            ],
            [
                4,
                2,
                1,
                1,
                2
            ]
        ]
    }
];
export const PRIMARY_SHAPES = [
    {
        id: 'bar',
        palette: [
            3,
            6,
            1
        ],
        parts: [
            [
                0,
                0,
                3,
                1,
                1
            ]
        ]
    },
    {
        id: 'long-bar',
        palette: [
            6,
            2,
            5
        ],
        parts: [
            [
                0,
                0,
                4,
                2,
                1
            ]
        ]
    },
    {
        id: 'L',
        palette: [
            1,
            4,
            7
        ],
        parts: [
            [
                0,
                0,
                3,
                1,
                1
            ],
            [
                0,
                1,
                1,
                2,
                1
            ]
        ]
    },
    {
        id: 'T',
        palette: [
            5,
            0,
            3
        ],
        parts: [
            [
                0,
                0,
                3,
                1,
                1
            ],
            [
                1,
                1,
                1,
                2,
                1
            ]
        ]
    },
    {
        id: 'square',
        palette: [
            4,
            7,
            2
        ],
        parts: [
            [
                0,
                0,
                2,
                2,
                1
            ]
        ]
    },
    {
        id: 'notch',
        palette: [
            0,
            3,
            6
        ],
        parts: [
            [
                0,
                0,
                3,
                2,
                1
            ],
            [
                1,
                1,
                1,
                1,
                0
            ]
        ]
    },
    {
        id: 'zigzag',
        palette: [
            7,
            1,
            5
        ],
        parts: [
            [
                0,
                0,
                3,
                1,
                1
            ],
            [
                2,
                1,
                2,
                1,
                1
            ]
        ]
    }
];
export const KINDER_SHAPE = {
    id: 'kinder',
    palette: [
        3
    ],
    parts: [
        [
            0,
            0,
            1,
            2,
            1
        ]
    ]
};
export const CHAPEL_SHAPE = {
    id: 'chapel',
    palette: [
        6
    ],
    parts: [
        [
            0,
            0,
            3,
            2,
            2
        ]
    ]
};
export const LIGHTHOUSE_SHAPE = {
    id: 'lighthouse',
    palette: [
        0
    ],
    parts: [
        [
            0,
            0,
            1,
            1,
            5
        ]
    ]
};
export const SHAPES = [
    ...UNIVERSITY_SHAPES,
    ...HIGH_SHAPES,
    ...PRIMARY_SHAPES,
    KINDER_SHAPE,
    CHAPEL_SHAPE,
    LIGHTHOUSE_SHAPE
];
const BY_ID = new Map();
for (const s of [
    ...UNIVERSITY_SHAPES,
    ...HIGH_SHAPES,
    ...PRIMARY_SHAPES
])BY_ID.set(s.id, s);
export function shapeIn(list, id) {
    const s = list.find((x)=>x.id === id);
    if (!s) throw new Error(`no shape '${id}'`);
    return s;
}
