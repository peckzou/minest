import { AVENUE, MAIN_STREET_Z, NORTH_STREET_Z, PLAZA, TOWN_AREA } from './school-town.js';
const AX = AVENUE[0][0];
const PX = PLAZA.x;
const PZ = PLAZA.z;
const R = (x0, z0, x1, z1)=>({
        x0,
        z0,
        x1,
        z1
    });
const cells = (r, skip = ()=>false)=>{
    const out = [];
    for(let z = r.z0; z <= r.z1; z++)for(let x = r.x0; x <= r.x1; x++)if (!skip(x, z)) out.push([
        x,
        z
    ]);
    return out;
};
const row = (x0, x1, z)=>cells(R(x0, z, x1, z));
const col = (x, z0, z1)=>cells(R(x, z0, x, z1));
const LAKE_Z0 = TOWN_AREA.z0 - 8;
const LAKE_Z1 = TOWN_AREA.z0 - 1;
export const LAKESIDE_LOT = R(AX - 29, LAKE_Z0, AX + 9, LAKE_Z1);
export const LAKE_CX = AX - 17;
export const LAKE_CZ = LAKE_Z0 + 3;
export const COVE_X0 = AX - 5;
export const LAGOON_X0 = AX + 5;
export const PROM_Z = LAKE_Z1;
const lakeWater = cells(R(LAKE_CX - 8, LAKE_CZ - 3, LAKE_CX + 8, LAKE_CZ + 3), (x, z)=>((x - LAKE_CX) / 7.5) ** 2 + ((z - LAKE_CZ) / 2.7) ** 2 > 1);
const coveWater = cells(R(COVE_X0, LAKE_Z0, COVE_X0 + 2, PROM_Z - 1));
const lagoonWater = cells(R(LAGOON_X0, LAKE_Z0, LAGOON_X0 + 2, PROM_Z));
export const DISTRICT_WATER = [
    ...lakeWater,
    ...coveWater,
    ...lagoonWater
];
const isDistrictWater = (x, z)=>DISTRICT_WATER.some(([a, b])=>a === x && b === z);
export const SUMMIT = [
    35,
    NORTH_STREET_Z
];
export const SUMMIT_LOT = R(SUMMIT[0], SUMMIT[1], SUMMIT[0], SUMMIT[1]);
export const PARK = R(PX + 5, PZ + 7, PX + 22, PZ + 10);
export const ROSE = R(PX - 19, PZ + 5, PX - 5, PZ + 9);
export const BOTANIC = R(PX - 16, MAIN_STREET_Z + 4, PX - 4, MAIN_STREET_Z + 8);
export const SPORTS = R(PX + 4, TOWN_AREA.z1 - 26, PX + 16, TOWN_AREA.z1 - 17);
export const ORCHARD_S = R(PX - 38, TOWN_AREA.z1 - 26, PX - 28, TOWN_AREA.z1 - 23);
export const MEADOW = R(PX + 24, MAIN_STREET_Z + 4, PX + 55, MAIN_STREET_Z + 9);
export const LIBRARY = R(PX + 2, TOWN_AREA.z0 + 52, PX + 20, TOWN_AREA.z0 + 56);
export const HARBOUR = R(PX - 16, TOWN_AREA.z1 - 24, PX - 2, TOWN_AREA.z1 - 21);
export const POCKET_W = R(TOWN_AREA.x0 - 1, TOWN_AREA.z0 + 37, TOWN_AREA.x0 + 10, TOWN_AREA.z0 + 41);
export const POCKET_S = R(PX - 57, TOWN_AREA.z1 - 24, PX - 35, TOWN_AREA.z1 - 21);
export const DISTRICTS = [
    {
        id: 'lakeside',
        zh: '湖畔',
        en: 'Lakeside',
        rect: LAKESIDE_LOT,
        facilities: [
            'pond',
            'pier',
            'boardwalk',
            'bridge',
            'garden'
        ]
    },
    {
        id: 'observatory',
        zh: '天文台山',
        en: 'Observatory Hill',
        rect: SUMMIT_LOT,
        facilities: [
            'observatory',
            'viewpoint'
        ]
    },
    {
        id: 'market',
        zh: '集市广场',
        en: 'Market Square',
        rect: R(PX - 6, PZ - 6, PX + 8, PZ + 6),
        facilities: [
            'fountain',
            'clock-tower',
            'obelisk'
        ]
    },
    {
        id: 'central-park',
        zh: '中央公园',
        en: 'Central Park',
        rect: PARK,
        facilities: [
            'park',
            'bandstand'
        ]
    },
    {
        id: 'rose-garden',
        zh: '玫瑰园',
        en: 'Rose Garden',
        rect: ROSE,
        facilities: [
            'garden'
        ]
    },
    {
        id: 'botanical',
        zh: '植物园',
        en: 'Botanical Garden',
        rect: BOTANIC,
        facilities: [
            'park',
            'greenhouse'
        ]
    },
    {
        id: 'sports',
        zh: '运动场',
        en: 'Sports Fields',
        rect: SPORTS,
        facilities: [
            'field',
            'playground'
        ]
    },
    {
        id: 'orchard-hill',
        zh: '果园',
        en: 'Orchards',
        rect: ORCHARD_S,
        facilities: [
            'orchard'
        ]
    },
    {
        id: 'windmill',
        zh: '风车草地',
        en: 'Windmill Meadow',
        rect: MEADOW,
        facilities: [
            'windmill',
            'orchard',
            'garden'
        ]
    },
    {
        id: 'library',
        zh: '图书馆花园',
        en: 'Library Garden',
        rect: LIBRARY,
        facilities: [
            'park',
            'viewpoint'
        ]
    },
    {
        id: 'harbour',
        zh: '港湾露台',
        en: 'Harbour Terrace',
        rect: HARBOUR,
        facilities: [
            'park',
            'viewpoint'
        ]
    },
    {
        id: 'pocket',
        zh: '口袋公园',
        en: 'Pocket Parks',
        rect: POCKET_W,
        facilities: [
            'park'
        ]
    }
];
const things = [];
const gardens = [];
const fields = [];
const plaza = [];
const paths = [];
const trees = [];
const gates = [];
paths.push(...row(LAKESIDE_LOT.x0 + 1, LAKESIDE_LOT.x1 - 1, PROM_Z).filter(([x, z])=>!isDistrictWater(x, z)));
paths.push(...cells(R(AX, PROM_Z + 1, AX + 1, TOWN_AREA.z0 + 1)));
paths.push(...col(COVE_X0 - 1, LAKE_CZ + 1, PROM_Z - 1), ...col(COVE_X0 + 3, LAKE_CZ + 1, PROM_Z - 1));
for (const [x, z] of cells(R(LAKE_CX - 2, LAKE_CZ + 3, LAKE_CX + 2, LAKE_CZ + 3)))plaza.push([
    x,
    z
]);
for(let z = LAKE_CZ + 2; z >= LAKE_CZ - 1; z--)things.push({
    kind: 'dock',
    x: LAKE_CX,
    z
});
for(let x = COVE_X0; x <= COVE_X0 + 2; x++)things.push({
    kind: 'dock',
    x,
    z: LAKE_CZ
});
for(let x = LAGOON_X0; x <= LAGOON_X0 + 2; x++)things.push({
    kind: 'arch',
    x,
    z: PROM_Z
});
paths.push([
    LAGOON_X0 - 1,
    PROM_Z
], [
    LAGOON_X0 + 3,
    PROM_Z
]);
for (const x0 of [
    LAKE_CX - 11,
    COVE_X0 + 5
]){
    gardens.push(...cells(R(x0, LAKE_CZ - 1, x0 + 3, LAKE_CZ)), ...cells(R(x0, LAKE_CZ + 2, x0 + 3, LAKE_CZ + 3)));
    paths.push(...row(x0, x0 + 3, LAKE_CZ + 1));
    paths.push(...col(x0 + 1, LAKE_CZ + 2, PROM_Z - 1));
}
gates.push([
    AX,
    TOWN_AREA.z0 + 1
]);
for (const x of [
    LAKE_CX - 8,
    LAKE_CX + 8,
    COVE_X0 + 4,
    COVE_X0 - 3
])for (const z of [
    LAKE_CZ - 3,
    LAKE_CZ + 4
])trees.push([
    x,
    z
]);
things.push({
    kind: 'tower',
    x: SUMMIT[0],
    z: SUMMIT[1],
    floors: 5,
    color: 7
});
gates.push([
    SUMMIT[0],
    SUMMIT[1] + 2
]);
paths.push([
    SUMMIT[0],
    SUMMIT[1] + 2
]);
gardens.push(...cells(R(SUMMIT[0] - 2, SUMMIT[1] - 3, SUMMIT[0] + 2, SUMMIT[1] + 3), (x, z)=>x === SUMMIT[0] && z === SUMMIT[1] || x === SUMMIT[0] && z > SUMMIT[1]));
things.push({
    kind: 'tower',
    x: PX + 7,
    z: PZ + 1,
    floors: 5,
    color: 6
});
things.push({
    kind: 'obelisk',
    x: PX + 3,
    z: PZ + 3,
    floors: 4,
    color: 0
});
const parkBand = {
    x: Math.floor((PARK.x0 + PARK.x1) / 2),
    z: PARK.z0 + 1
};
paths.push(...row(PARK.x0 - 1, PARK.x1, PARK.z1));
gates.push([
    PARK.x0 - 1,
    PARK.z1
]);
things.push({
    kind: 'bandstand',
    x: parkBand.x,
    z: parkBand.z,
    floors: 2,
    color: 2
});
gardens.push(...cells(R(PARK.x0, PARK.z0, PARK.x1, PARK.z1 - 1)));
for(let x = PARK.x0 + 2; x <= PARK.x1 - 2; x += 5)trees.push([
    x,
    PARK.z0
], [
    x + 2,
    PARK.z1 - 1
]);
{
    const mid = Math.floor((ROSE.z0 + ROSE.z1) / 2);
    const xs = [
        ROSE.x0,
        ROSE.x0 + 5,
        ROSE.x0 + 10
    ];
    paths.push(...row(ROSE.x0, ROSE.x1 + 2, mid));
    gates.push([
        ROSE.x1 + 2,
        mid
    ]);
    gardens.push(...cells(R(ROSE.x0 - 3, mid, ROSE.x0 - 1, mid)));
    for (const x of xs)gardens.push(...cells(R(x, ROSE.z0, x + 3, mid - 1)), ...cells(R(x, mid + 1, x + 3, ROSE.z1)));
}{
    paths.push(...row(BOTANIC.x0 - 1, BOTANIC.x1 + 2, BOTANIC.z0));
    gates.push([
        BOTANIC.x1 + 2,
        BOTANIC.z0
    ]);
    gardens.push(...cells(R(BOTANIC.x0 - 4, BOTANIC.z0, BOTANIC.x0 - 2, BOTANIC.z0)));
    const gz = BOTANIC.z0 + 2;
    gardens.push(...cells(R(BOTANIC.x0, BOTANIC.z0 + 1, BOTANIC.x1, BOTANIC.z1)));
    for (const x of [
        BOTANIC.x0 + 2,
        BOTANIC.x0 + 6,
        BOTANIC.x0 + 10
    ])things.push({
        kind: 'house',
        x,
        z: gz,
        floors: 1,
        color: 4
    });
}{
    paths.push(...row(SPORTS.x0 - 1, SPORTS.x1, SPORTS.z0), ...col(SPORTS.x0 + 8, SPORTS.z0, SPORTS.z1));
    gates.push([
        SPORTS.x0 - 1,
        SPORTS.z0
    ]);
    fields.push(...cells(R(SPORTS.x0 + 1, SPORTS.z0 + 2, SPORTS.x0 + 7, SPORTS.z0 + 6)));
    fields.push(...cells(R(SPORTS.x0 + 10, SPORTS.z0 + 2, SPORTS.x0 + 12, SPORTS.z0 + 5)));
    gardens.push(...cells(R(SPORTS.x0 + 1, SPORTS.z0 + 8, SPORTS.x1, SPORTS.z1)));
    for(let x = SPORTS.x0 + 2; x <= SPORTS.x1; x += 4)trees.push([
        x,
        SPORTS.z0 + 1
    ], [
        x,
        SPORTS.z1 - 1
    ]);
}const orchard = (r)=>{
    for(let z = r.z0; z <= r.z1; z += 2)for(let x = r.x0; x <= r.x1; x += 2)trees.push([
        x,
        z
    ]);
    paths.push(...row(r.x0 - 1, r.x1 + 1, r.z1 + 1));
    gates.push([
        r.x0 - 1,
        r.z1 + 1
    ]);
};
orchard(ORCHARD_S);
{
    const mx = MEADOW.x0 + 18, mz = MEADOW.z0 + 2;
    orchard(R(MEADOW.x0 + 1, MEADOW.z0 + 1, MEADOW.x0 + 11, MEADOW.z0 + 3));
    things.push({
        kind: 'windmill',
        x: mx,
        z: mz
    });
    gardens.push(...cells(R(mx - 3, mz + 1, mx + 3, mz + 2)));
    for (const x0 of [
        mx + 6,
        mx + 11
    ]){
        gardens.push(...cells(R(x0, MEADOW.z0 + 1, x0 + 3, MEADOW.z0 + 2)), ...cells(R(x0, MEADOW.z0 + 4, x0 + 3, MEADOW.z0 + 5)));
        paths.push(...row(x0, x0 + 3, MEADOW.z0 + 3));
        gates.push([
            x0,
            MEADOW.z0 + 3
        ]);
    }
    paths.push(...row(MEADOW.x0, MEADOW.x1, MEADOW.z1));
    gates.push([
        MEADOW.x0,
        MEADOW.z1
    ], [
        MEADOW.x1,
        MEADOW.z1
    ]);
}for (const [r, color] of [
    [
        LIBRARY,
        2
    ],
    [
        HARBOUR,
        1
    ]
]){
    things.push({
        kind: 'terrace',
        x0: r.x0 + 1,
        z0: r.z0 + 1,
        x1: r.x0 + 5,
        z1: r.z0 + 3,
        floors: 2,
        color
    });
    gardens.push(...cells(R(r.x0 + 8, r.z0 + 1, r.x1, r.z1 - 1)));
    paths.push(...row(r.x0 - 1, r.x1, r.z0));
    gates.push([
        r.x0 - 1,
        r.z0
    ]);
    for(let x = r.x0 + 9; x <= r.x1; x += 4)trees.push([
        x,
        r.z0 + 1
    ]);
}
for (const r of [
    POCKET_W,
    POCKET_S
]){
    gardens.push(...cells(R(r.x0 + 1, r.z0 + 1, r.x1 - 1, r.z1)));
    paths.push(...row(r.x0, r.x1, r.z0));
    gates.push([
        r.x1,
        r.z0
    ]);
    for(let x = r.x0 + 2; x < r.x1; x += 3)trees.push([
        x,
        r.z0 + 2
    ]);
}
export const DISTRICT_THINGS = things;
export const DISTRICT_GARDENS = gardens;
export const DISTRICT_FIELDS = fields;
export const DISTRICT_PLAZA = plaza;
export const DISTRICT_PATHS = paths;
export const DISTRICT_TREES = trees;
export const DISTRICT_GATES = gates;
export const DISTRICT_LOTS = [
    LAKESIDE_LOT,
    LIBRARY,
    HARBOUR
];
export const DISTRICT_TOPS = [
    SUMMIT_LOT
];
export const DISTRICT_LOWS = [
    R(LAKESIDE_LOT.x0, LAKE_Z0 - 8, LAKESIDE_LOT.x1, LAKE_Z0 - 1)
];
export function thingCells(t) {
    switch(t.kind){
        case 'terrace':
            return cells(R(t.x0, t.z0, t.x1, t.z1));
        case 'bandstand':
            return cells(R(t.x, t.z, t.x + 1, t.z + 1));
        default:
            return [
                [
                    t.x,
                    t.z
                ]
            ];
    }
}
