import { columnIndex } from '../../src/core/grid.js';
import { AVENUE_X, CHAPEL_SLOT, CHAPEL_TOWER, HIGH_SLOTS, K12_STREETS, KINDER_SLOT, KINDER_TREES, LIGHTHOUSE_SLOT, MAIN_STREET_Z, NORTH_STREET_Z, PRIMARY_SLOTS, UNI_SLOTS, UNI_WALKS } from '../../src/school/school-town.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'school-city',
    seed: 100,
    terrain: 'generated',
    terrainGen: 2,
    about: 'The School City: 40 universities, 15 high schools, 15 primary schools, a kindergarten, a chapel and a lighthouse on one island.',
    build (b) {
        const water = [];
        for(let z = 8; z <= 70; z++)for(let x = 14; x <= 70; x++)if (b.ground(x, z) < 1) water.push(columnIndex(x, z));
        if (water.length > 0) b.edit({
            type: 'land',
            up: water,
            down: []
        }, 'shore');
        for(let pass = 0; pass < 4; pass++){
            const high = [];
            for(let z = 8; z <= 70; z++)for(let x = 14; x <= 70; x++)if (b.ground(x, z) > 1) high.push(columnIndex(x, z));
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
        for(let z = 21; z <= 25; z++)for(let x = AVENUE_X - 3; x <= AVENUE_X + 3; x++)lay('plaza', x, z);
        street(AVENUE_X, 9, AVENUE_X, 63);
        street(22, NORTH_STREET_Z, 52, NORTH_STREET_Z);
        street(20, MAIN_STREET_Z, 56, MAIN_STREET_Z);
        for (const z of UNI_WALKS)street(17, z, 57, z);
        for (const z of K12_STREETS)street(z === 51 ? 20 : 26, z, z === 51 ? 68 : 67, z);
        b.put('fountain', AVENUE_X, 23);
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
        for(let x = 18; x <= 56; x += 4){
            if (Math.abs(x - AVENUE_X) > 4) b.put('tree', x, 27).put('tree', x, 44);
        }
        b.put('arch', AVENUE_X, 12);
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
                28,
                16,
                1
            ],
            [
                31,
                16,
                3
            ],
            [
                42,
                16,
                7
            ],
            [
                45,
                16,
                4
            ],
            [
                48,
                16,
                0
            ],
            [
                31,
                11,
                2
            ],
            [
                44,
                11,
                5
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
                34,
                15
            ],
            [
                40,
                15
            ],
            [
                35,
                12
            ],
            [
                40,
                12
            ],
            [
                50,
                14
            ],
            [
                29,
                14
            ]
        ])b.put('tree', x, z);
    },
    cameras: [
        {
            name: 'town',
            yaw: 45,
            pitch: 40,
            zoom: 1.25,
            target: [
                40,
                1,
                42
            ]
        },
        {
            name: 'campus',
            yaw: 35,
            pitch: 32,
            zoom: 3.4,
            target: [
                37,
                2,
                36
            ]
        },
        {
            name: 'schools',
            yaw: 40,
            pitch: 34,
            zoom: 3.2,
            target: [
                42,
                1,
                52
            ]
        },
        {
            name: 'plaza',
            yaw: 40,
            pitch: 34,
            zoom: 3.6,
            target: [
                37,
                1,
                21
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
