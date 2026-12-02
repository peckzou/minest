import { columnIndex } from '../../src/core/grid.js';
import { AVENUE_X, CHAPEL_SLOT, CHAPEL_TOWER, HIGH_SLOTS, K12_STREETS, KINDER_SLOT, KINDER_TREES, LIGHTHOUSE_SLOT, MAIN_STREET_Z, NORTH_STREET_Z, PLAZA_Z0, PRIMARY_SLOTS, TOWN_AREA, UNI_CAMPUS_X, UNI_SLOTS, UNI_STREETS, UNI_WALKS } from '../../src/school/school-town.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'school-city',
    seed: 100,
    terrain: 'generated',
    terrainGen: 2,
    about: 'The School City: 40 universities, 15 high schools, 15 primary schools, a kindergarten, a chapel and a lighthouse on one island.',
    build (b) {
        const slots = [
            ...UNI_SLOTS,
            ...HIGH_SLOTS,
            ...PRIMARY_SLOTS,
            KINDER_SLOT,
            CHAPEL_SLOT,
            LIGHTHOUSE_SLOT
        ];
        const west = UNI_CAMPUS_X[0] - 2, east = UNI_CAMPUS_X[1] + 4 * 9 + 5;
        const zones = [
            ...slots.map((s)=>[
                    s.x - 3,
                    s.z - 5,
                    s.x + s.w + 2,
                    s.z + s.d + 5
                ]),
            [
                AVENUE_X - 1,
                38,
                AVENUE_X + 1,
                K12_STREETS[1] + 8
            ],
            [
                west - 1,
                MAIN_STREET_Z - 1,
                east + 1,
                UNI_STREETS[1] + 1
            ],
            [
                AVENUE_X - 28,
                NORTH_STREET_Z - 1,
                AVENUE_X + 28,
                NORTH_STREET_Z + 1
            ],
            [
                west - 1,
                UNI_STREETS[0] - 1,
                LIGHTHOUSE_SLOT.x,
                UNI_STREETS[0] + 1
            ],
            [
                AVENUE_X - 50,
                K12_STREETS[0] - 1,
                AVENUE_X + 50,
                K12_STREETS[0] + 4
            ],
            [
                AVENUE_X - 50,
                K12_STREETS[1] - 1,
                AVENUE_X + 50,
                K12_STREETS[1] + 4
            ]
        ];
        const inZone = (x, z)=>zones.some(([x0, z0, x1, z1])=>x >= x0 && x <= x1 && z >= z0 && z <= z1);
        const water = [];
        for(let z = TOWN_AREA.z0; z <= TOWN_AREA.z1; z++){
            for(let x = TOWN_AREA.x0; x <= TOWN_AREA.x1; x++)if (b.ground(x, z) < 1 && inZone(x, z)) water.push(columnIndex(x, z));
        }
        if (water.length > 0) b.edit({
            type: 'land',
            up: water,
            down: []
        }, 'shore');
        for(let pass = 0; pass < 4; pass++){
            const high = [];
            for(let z = TOWN_AREA.z0; z <= TOWN_AREA.z1; z++){
                for(let x = TOWN_AREA.x0; x <= TOWN_AREA.x1; x++)if (b.ground(x, z) > 1) high.push(columnIndex(x, z));
            }
            if (high.length === 0) break;
            b.edit({
                type: 'land',
                up: [],
                down: high
            }, 'level');
        }
        const cove = [];
        for(let z = LIGHTHOUSE_SLOT.z - 1; z <= LIGHTHOUSE_SLOT.z + 1; z++)for(let x = LIGHTHOUSE_SLOT.x + 1; x <= LIGHTHOUSE_SLOT.x + 3; x++)cove.push(columnIndex(x, z));
        b.edit({
            type: 'land',
            up: [],
            down: cove
        }, 'cove');
        const laid = new Set();
        const lay = (kind, x, z)=>{
            const i = columnIndex(x, z);
            if (laid.has(i) || b.ground(x, z) < 1) return;
            laid.add(i);
            b.floor(kind, x, z);
        };
        const street = (x0, z0, x1, z1)=>{
            for(let z = z0; z <= z1; z++)for(let x = x0; x <= x1; x++)lay('path', x, z);
        };
        for(let z = PLAZA_Z0; z < MAIN_STREET_Z; z++)for(let x = AVENUE_X - 4; x <= AVENUE_X + 4; x++)lay('plaza', x, z);
        street(AVENUE_X, 38, AVENUE_X, K12_STREETS[1] + 4);
        street(AVENUE_X - 26, NORTH_STREET_Z, AVENUE_X + 26, NORTH_STREET_Z);
        street(west, MAIN_STREET_Z, east, MAIN_STREET_Z);
        for (const z of UNI_WALKS)street(west, z, east, z);
        street(west, UNI_STREETS[0], LIGHTHOUSE_SLOT.x, UNI_STREETS[0]);
        street(west, UNI_STREETS[1], east, UNI_STREETS[1]);
        for (const z of K12_STREETS){
            street(AVENUE_X - 46, z, AVENUE_X + 46, z);
            street(AVENUE_X - 46, z + 3, AVENUE_X + 46, z + 3);
            for(let x = AVENUE_X - 46; x <= AVENUE_X + 46; x++)for (const dz of [
                1,
                2
            ])lay('garden', x, z + dz);
            for(let x = AVENUE_X - 44; x <= AVENUE_X + 44; x += 6)if (Math.abs(x - AVENUE_X) > 3) b.put('tree', x, z + 1);
        }
        b.put('fountain', AVENUE_X, PLAZA_Z0 + MAIN_STREET_Z >> 1);
        for (const [bi, walkZ] of UNI_WALKS.entries()){
            for (const cx of UNI_CAMPUS_X){
                const qz0 = UNI_SLOTS[bi * 20].z + 3, qz1 = qz0 + 5;
                for(let c = 0; c < 5; c++)street(cx + 1 + c * 9, qz0, cx + 1 + c * 9, qz1);
                for(let z = qz0; z <= qz1; z++)for(let x = cx; x <= cx + 38; x++)if (z !== walkZ) lay('garden', x, z);
                for(let x = cx + 5; x <= cx + 33; x += 9)b.put('tree', x, qz0 + 1).put('tree', x, qz1 - 1);
            }
        }
        const house = (s)=>void b.house(s.x, s.z, {
                w: s.w,
                d: s.d,
                floors: s.floors,
                color: s.color
            });
        const fenceSide = (x, z, side)=>{
            if (!b.world.edges.has(b.edgeAt(x, z, side))) b.fenceEdge(x, z, side);
        };
        const yard = (s)=>{
            const z0 = s.yard === 'N' ? s.z - 3 : s.z;
            const z1 = s.yard === 'N' ? s.z + s.d - 1 : s.z + s.d + 2;
            const x0 = s.x - 1, x1 = s.x + s.w;
            for(let x = x0; x <= x1; x++)fenceSide(x, z0, 'N'), fenceSide(x, z1, 'S');
            for(let z = z0; z <= z1; z++)fenceSide(x0, z, 'W'), fenceSide(x1, z, 'E');
        };
        for (const s of UNI_SLOTS)house(s);
        for(let x = west + 2; x <= east - 2; x += 5){
            if (Math.abs(x - AVENUE_X) > 5) b.put('tree', x, MAIN_STREET_Z + 2).put('tree', x, UNI_STREETS[1] - 2);
        }
        b.put('arch', AVENUE_X, 39);
        for (const s of [
            ...HIGH_SLOTS,
            ...PRIMARY_SLOTS
        ]){
            house(s);
            yard(s);
        }
        house(KINDER_SLOT);
        yard(KINDER_SLOT);
        for (const [x, z] of KINDER_TREES)b.put('tree', x, z);
        house(CHAPEL_SLOT);
        b.tower(CHAPEL_TOWER.x, CHAPEL_TOWER.z, {
            floors: CHAPEL_TOWER.floors
        });
        b.fill('lighthouse', LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, LIGHTHOUSE_SLOT.x, LIGHTHOUSE_SLOT.z, {
            floors: LIGHTHOUSE_SLOT.floors
        });
        for (const [x, z, c] of [
            [
                50,
                39,
                1
            ],
            [
                57,
                39,
                3
            ],
            [
                64,
                39,
                5
            ],
            [
                88,
                39,
                7
            ],
            [
                95,
                39,
                4
            ],
            [
                102,
                39,
                0
            ],
            [
                60,
                36,
                2
            ],
            [
                92,
                36,
                6
            ]
        ]){
            b.house(x, z, {
                w: 2,
                d: 2,
                floors: 2,
                color: c
            });
        }
        for (const [x, z] of [
            [
                54,
                40
            ],
            [
                61,
                40
            ],
            [
                68,
                38
            ],
            [
                84,
                38
            ],
            [
                92,
                40
            ],
            [
                99,
                40
            ],
            [
                66,
                36
            ],
            [
                86,
                36
            ],
            [
                98,
                36
            ]
        ])b.put('tree', x, z);
    },
    cameras: [
        {
            name: 'town',
            yaw: 45,
            pitch: 40,
            zoom: 0.9,
            target: [
                76,
                1,
                80
            ]
        },
        {
            name: 'campus',
            yaw: 35,
            pitch: 32,
            zoom: 2.6,
            target: [
                51,
                2,
                70
            ]
        },
        {
            name: 'schools',
            yaw: 40,
            pitch: 34,
            zoom: 2.4,
            target: [
                76,
                1,
                106
            ]
        },
        {
            name: 'plaza',
            yaw: 40,
            pitch: 34,
            zoom: 3.2,
            target: [
                76,
                1,
                51
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const roles = (r)=>[
                ...plan.roles.values()
            ].filter((v)=>v.role === r).length;
        check.equal(roles('university') >= 40, true, 'forty university buildings');
        check.equal(roles('high-school') >= 15, true, 'fifteen high schools');
        check.equal(roles('primary-school') >= 15, true, 'fifteen primary schools');
        check.equal(roles('kindergarten') >= 1, true, 'a kindergarten');
        check.equal(roles('chapel') >= 1, true, 'a chapel');
        check.equal(roles('lighthouse') >= 1, true, 'a lighthouse');
    }
});
