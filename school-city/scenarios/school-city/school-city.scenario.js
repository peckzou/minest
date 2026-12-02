import { columnIndex, SIZE_X } from '../../src/core/grid.js';
import { planTown, HOMES, HOME_LOTS } from '../../src/school/school-plan.js';
import { DISTRICTS, DISTRICT_LOTS, DISTRICT_LOWS, DISTRICT_THINGS, DISTRICT_TOPS, thingCells } from '../../src/school/school-districts.js';
import { designRelief } from '../../src/school/school-relief.js';
import { CHAPEL_SLOT, CHAPEL_TOWER, HIGH_SLOTS, KINDER_SLOT, KINDER_TREES, LIGHTHOUSE_SLOT, LOTS, PRIMARY_SLOTS, TOWN_AREA, UNI_SLOTS } from '../../src/school/school-town.js';
import { scenario } from '../../src/scenario/index.js';
const hash = (n)=>(Math.imul(n + 1, 2654435761) >>> 0) % 1000 / 1000;
export default scenario({
    name: 'school-city',
    seed: 100,
    terrain: 'generated',
    terrainGen: 2,
    about: 'The School City: 40 universities, 15 high schools, 15 primary schools, a kindergarten, a chapel and a lighthouse on one island of hills and bending streets.',
    build (b) {
        const plan = planTown();
        const N = SIZE_X * SIZE_X;
        const lots = [
            ...LOTS,
            ...HOME_LOTS,
            ...DISTRICT_LOTS
        ];
        const zone = new Uint8Array(N);
        const mark = (x0, z0, x1, z1)=>{
            for(let z = Math.max(5, z0); z <= Math.min(SIZE_X - 6, z1); z++)for(let x = Math.max(5, x0); x <= Math.min(SIZE_X - 6, x1); x++)zone[x + z * SIZE_X] = 1;
        };
        for (const r of lots)mark(r.x0 - 3, r.z0 - 3, r.x1 + 3, r.z1 + 3);
        for (const [x, z] of [
            ...plan.paths,
            ...plan.plaza
        ])mark(x - 3, z - 3, x + 3, z + 3);
        const water = new Uint8Array(N);
        for (const [x, z] of plan.water){
            water[x + z * SIZE_X] = 1;
            zone[x + z * SIZE_X] = 0;
        }
        const natural = new Uint8Array(N);
        for(let z = 0; z < SIZE_X; z++)for(let x = 0; x < SIZE_X; x++)natural[x + z * SIZE_X] = b.ground(x, z);
        const target = designRelief({
            size: SIZE_X,
            area: TOWN_AREA,
            natural,
            zone,
            water,
            lots,
            tops: DISTRICT_TOPS,
            lows: DISTRICT_LOWS
        });
        for(let pass = 0; pass < 16; pass++){
            const up = [], down = [];
            for(let z = 5; z < SIZE_X - 5; z++){
                for(let x = 5; x < SIZE_X - 5; x++){
                    const t = target[x + z * SIZE_X];
                    if (t < 0) continue;
                    const g = b.ground(x, z);
                    if (t > g) up.push(columnIndex(x, z));
                    else if (t < g) down.push(columnIndex(x, z));
                }
            }
            if (up.length === 0 && down.length === 0) break;
            b.edit({
                type: 'land',
                up,
                down
            }, 'relief');
        }
        for (const [x, z] of plan.plaza)if (b.ground(x, z) >= 1) b.floor('plaza', x, z);
        for (const [x, z] of plan.paths)if (b.ground(x, z) >= 1) b.floor('path', x, z);
        for (const [x, z] of plan.gardens)if (b.ground(x, z) >= 1) b.floor('garden', x, z);
        for (const [x, z] of plan.fields)if (b.ground(x, z) >= 1) b.floor('field', x, z);
        b.put('fountain', plan.fountain[0], plan.fountain[1]);
        const house = (s)=>{
            const { w, d, floors } = s.cells;
            for(let z = 0; z < d; z++){
                let x = 0;
                while(x < w){
                    const f = floors[z * w + x];
                    if (f === 0) {
                        x++;
                        continue;
                    }
                    let run = 1;
                    while(x + run < w && floors[z * w + x + run] === f)run++;
                    b.house(s.x + x, s.z + z, {
                        w: run,
                        d: 1,
                        floors: f,
                        color: s.color
                    });
                    x += run;
                }
            }
        };
        const fenceSide = (x, z, side)=>{
            if (!b.world.edges.has(b.edgeAt(x, z, side))) b.fenceEdge(x, z, side);
        };
        const yard = (s)=>{
            const x0 = s.x - 1, x1 = s.x + s.w;
            if (s.yard === 'N') for(let x = x0; x <= x1; x++)fenceSide(x, s.z + s.d - 1, 'S');
            else for(let x = x0; x <= x1; x++)fenceSide(x, s.z, 'N');
        };
        for (const s of UNI_SLOTS)house(s);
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
        for (const h of HOMES)b.house(h.x, h.z, {
            w: 2,
            d: 2,
            floors: 2,
            color: h.color
        });
        for (const [x, z] of plan.arches)b.put('arch', x, z);
        for (const t of DISTRICT_THINGS){
            try {
                if (t.kind === 'tower') b.tower(t.x, t.z, {
                    floors: t.floors,
                    color: t.color
                });
                else if (t.kind === 'dock') b.block('dock', t.x, 0, t.z);
                else if (t.kind === 'arch') b.block('arch', t.x, 0, t.z);
                else if (t.kind === 'terrace') b.fill('marble', t.x0, t.z0, t.x1, t.z1, {
                    floors: t.floors,
                    color: t.color
                });
                else if (t.kind === 'bandstand') {
                    for (const [x, z] of thingCells(t))b.stack('pillar', x, z, {
                        floors: t.floors
                    }).block('marble', x, b.ground(x, z) + t.floors, z, {
                        color: t.color
                    });
                } else if (t.kind === 'obelisk') b.stack('marble', t.x, t.z, {
                    floors: t.floors,
                    color: t.color
                });
                else if (t.kind === 'house') b.house(t.x, t.z, {
                    floors: t.floors,
                    color: t.color
                });
                else if (t.kind === 'windmill') b.put('windmill', t.x, t.z);
            } catch (e) {
                console.error('school-city: facility skipped', JSON.stringify(t), String(e));
            }
        }
        const tree = (x, z)=>{
            if (b.ground(x, z) < 1) return;
            try {
                b.put('tree', x, z);
            } catch  {}
        };
        for (const [x, z] of plan.trees)tree(x, z);
        const busy = new Uint8Array(N);
        const reserve = (x0, z0, x1, z1)=>{
            for(let z = Math.max(0, z0); z <= Math.min(SIZE_X - 1, z1); z++)for(let x = Math.max(0, x0); x <= Math.min(SIZE_X - 1, x1); x++)busy[x + z * SIZE_X] = 1;
        };
        for (const r of lots)reserve(r.x0 - 1, r.z0 - 1, r.x1 + 1, r.z1 + 1);
        for (const [x, z] of [
            ...plan.paths,
            ...plan.plaza,
            ...plan.water
        ])reserve(x - 2, z - 2, x + 2, z + 2);
        for (const d of DISTRICTS)reserve(d.rect.x0, d.rect.z0, d.rect.x1, d.rect.z1);
        const REGIONS_X = 6, REGIONS_Z = 4, QUOTA = 16;
        const rw = (TOWN_AREA.x1 - TOWN_AREA.x0 + 1) / REGIONS_X, rh = (TOWN_AREA.z1 - TOWN_AREA.z0 + 1) / REGIONS_Z;
        const planted = new Array(REGIONS_X * REGIONS_Z).fill(0);
        for(let z = TOWN_AREA.z0; z <= TOWN_AREA.z1; z++){
            for(let x = TOWN_AREA.x0; x <= TOWN_AREA.x1; x++){
                const region = Math.min(REGIONS_Z - 1, Math.floor((z - TOWN_AREA.z0) / rh)) * REGIONS_X + Math.min(REGIONS_X - 1, Math.floor((x - TOWN_AREA.x0) / rw));
                if (planted[region] >= QUOTA || busy[x + z * SIZE_X] || b.ground(x, z) < 2 || hash(x * 211 + z) > 0.09) continue;
                tree(x, z);
                planted[region]++;
            }
        }
    },
    cameras: [
        {
            name: 'centre',
            yaw: 45,
            pitch: 38,
            zoom: 1.7,
            target: [
                76,
                3,
                60
            ]
        },
        {
            name: 'town',
            yaw: 45,
            pitch: 40,
            zoom: 0.9,
            target: [
                76,
                2,
                90
            ]
        },
        {
            name: 'campus',
            yaw: 35,
            pitch: 32,
            zoom: 2.6,
            target: [
                50,
                3,
                82
            ]
        },
        {
            name: 'schools',
            yaw: 40,
            pitch: 34,
            zoom: 2.4,
            target: [
                76,
                2,
                126
            ]
        },
        {
            name: 'plaza',
            yaw: 40,
            pitch: 34,
            zoom: 3.2,
            target: [
                76,
                2,
                53
            ]
        },
        {
            name: 'lakeside',
            yaw: 30,
            pitch: 32,
            zoom: 2.8,
            target: [
                66,
                1,
                32
            ]
        },
        {
            name: 'observatory',
            yaw: 60,
            pitch: 30,
            zoom: 3.2,
            target: [
                35,
                7,
                43
            ]
        },
        {
            name: 'gardens',
            yaw: 45,
            pitch: 36,
            zoom: 2.4,
            target: [
                68,
                3,
                70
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
