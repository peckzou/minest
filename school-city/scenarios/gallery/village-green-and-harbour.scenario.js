import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'village-green-and-harbour',
    seed: 77,
    about: 'A village green and a harbour on four levels of terrain, built from every ground piece: docks, paths, plazas, gardens, trees, fences, walls, stairs, the fountain and the stall.',
    terrain (t) {
        t.rect(6, 6, 41, 32, 1);
        t.rect(6, 6, 41, 15, 2);
        t.rect(6, 6, 20, 10, 3);
        t.rect(6, 6, 13, 8, 4);
        t.water(15, 28, 29, 32);
        t.water(8, 27, 10, 32);
        t.water(37, 19, 39, 21);
    },
    build (b) {
        for(let z = 28; z <= 32; z++)b.block('dock', 18, 0, z);
        for(let x = 21; x <= 28; x++)b.block('dock', x, 0, 28);
        for(let x = 8; x <= 10; x++)b.block('dock', x, 0, 29);
        b.path(12, 27, 30, 27);
        b.path(18, 28, 18, 31);
        b.path(6, 29, 7, 29).path(8, 29, 10, 29).path(11, 29, 13, 29).path(13, 28);
        for (const x of [
            15,
            16,
            17,
            19,
            20
        ])b.wallEdge(x, 27, 'S');
        b.fenceEdge(18, 29, 'W').fenceEdge(18, 30, 'W');
        b.put('stall', 22, 26);
        b.put('tree', 11, 31).put('tree', 13, 32).put('tree', 31, 30).put('tree', 33, 32).put('tree', 36, 31);
        b.plaza(22, 19, 26, 23);
        b.put('fountain', 24, 21);
        b.put('stall', 22, 23).put('stall', 26, 23).put('stall', 26, 19);
        b.put('tree', 21, 19).put('tree', 21, 23).put('tree', 27, 21);
        b.path(24, 24, 24, 26);
        b.garden(11, 19, 15, 23);
        b.put('tree', 12, 20).put('tree', 14, 22);
        b.put('fountain', 13, 21);
        b.path(16, 21, 21, 21);
        b.path(18, 22, 18, 26);
        b.garden(19, 23, 20, 24);
        b.house(22, 17, {
            w: 2,
            floors: 2,
            color: 0
        });
        b.house(25, 17, {
            w: 2,
            floors: 1,
            color: 4
        });
        b.plaza(25, 17, 26, 17);
        b.fenceEdge(25, 17, 'S').fenceEdge(26, 17, 'S').fenceEdge(26, 17, 'E');
        b.fenceAround(29, 18, 31, 19);
        b.house(31, 18, {
            floors: 1,
            color: 3
        });
        b.put('tree', 29, 18);
        b.path(30, 19, 30, 26);
        b.fill('marble', 33, 24, 35, 25, {
            floors: 2
        });
        b.put('marble', 32, 24);
        b.block('stairs', 31, 1, 24, {
            rot: 1
        }).block('stairs', 32, 2, 24, {
            rot: 1
        });
        b.plaza(33, 24, 35, 25);
        b.put('fountain', 35, 25);
        b.path([
            24,
            18
        ], [
            24,
            13
        ], [
            17,
            13
        ], [
            17,
            9
        ], [
            10,
            9
        ], [
            10,
            8
        ]);
        b.house(27, 12, {
            w: 2,
            floors: 2,
            color: 2
        });
        b.garden(29, 12, 30, 13);
        b.fenceAround(29, 12, 30, 13);
        b.house(21, 11, {
            floors: 1,
            color: 6
        });
        b.put('tree', 8, 7).put('tree', 12, 7).put('tree', 7, 8).put('tree', 12, 8);
        b.put('tree', 26, 6).put('tree', 30, 6);
        for (const [x, z] of [
            [
                38,
                10
            ],
            [
                39,
                10
            ],
            [
                40,
                10
            ],
            [
                38,
                11
            ],
            [
                39,
                11
            ],
            [
                40,
                11
            ]
        ])b.put('tree', x, z);
        for (const [x, z] of [
            [
                9,
                12
            ],
            [
                12,
                13
            ],
            [
                14,
                16
            ],
            [
                20,
                15
            ],
            [
                28,
                15
            ],
            [
                34,
                16
            ],
            [
                8,
                17
            ],
            [
                34,
                28
            ],
            [
                39,
                26
            ]
        ])b.put('tree', x, z);
        b.stack('windmill', 35, 9, {
            floors: 2
        });
        b.garden(32, 8, 34, 11);
        b.tower(39, 13, {
            floors: 4,
            color: 1
        });
        b.path(37, 12, 37, 14);
        b.put('wall', 38, 13).put('wall', 37, 13).put('wall', 36, 13);
        b.garden(36, 19, 36, 21);
        b.put('tree', 38, 22).put('tree', 40, 20);
        b.garden(8, 24, 9, 25);
        b.fenceAround(8, 24, 9, 25, 'wall');
    },
    cameras: [
        {
            name: 'overview',
            yaw: 45,
            pitch: 36,
            zoom: 1.5,
            target: [
                23.5,
                1,
                19.5
            ]
        },
        {
            name: 'overview-nw',
            yaw: 225,
            pitch: 36,
            zoom: 1.5,
            target: [
                23.5,
                1,
                19.5
            ]
        },
        {
            name: 'harbour',
            yaw: 45,
            pitch: 34,
            zoom: 3,
            target: [
                21,
                1,
                27.5
            ]
        },
        {
            name: 'harbour-sw',
            yaw: 135,
            pitch: 32,
            zoom: 3,
            target: [
                20,
                1,
                27
            ]
        },
        {
            name: 'green',
            yaw: 45,
            pitch: 36,
            zoom: 3,
            target: [
                21,
                1,
                21.5
            ]
        },
        {
            name: 'green-ne',
            yaw: 315,
            pitch: 34,
            zoom: 3,
            target: [
                20,
                1,
                21.5
            ]
        },
        {
            name: 'hill',
            yaw: 45,
            pitch: 34,
            zoom: 3,
            target: [
                15,
                3,
                11
            ]
        },
        {
            name: 'east',
            yaw: 45,
            pitch: 36,
            zoom: 3,
            target: [
                34.5,
                1.5,
                17
            ]
        },
        {
            name: 'lookout',
            yaw: 225,
            pitch: 34,
            zoom: 3.6,
            target: [
                33.5,
                2,
                23
            ]
        },
        {
            name: 'inlet',
            yaw: 315,
            pitch: 36,
            zoom: 3.6,
            target: [
                10,
                1,
                27
            ]
        },
        {
            name: 'close-square',
            yaw: 45,
            pitch: 30,
            zoom: 7.5,
            target: [
                23.5,
                1.3,
                22
            ]
        },
        {
            name: 'close-park',
            yaw: 135,
            pitch: 30,
            zoom: 7.5,
            target: [
                14.5,
                1.3,
                21.5
            ]
        },
        {
            name: 'close-pier',
            yaw: 315,
            pitch: 28,
            zoom: 7.5,
            target: [
                18.5,
                1,
                29.5
            ]
        },
        {
            name: 'close-steps',
            yaw: 225,
            pitch: 30,
            zoom: 7.5,
            target: [
                24,
                1.6,
                15.5
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const floorRole = (x, y, z)=>plan.roles.get(check.floorStructure(x, y, z).id)?.role;
        check.role(18, 0, 30, 'pier');
        check.role(24, 0, 28, 'quay');
        check.role(9, 0, 29, 'boardwalk');
        check.role(24, 1, 21, 'tiered-fountain');
        check.role(13, 1, 21, 'birdbath');
        check.role(35, 3, 25, 'basin');
        check.role(22, 1, 26, 'fish-stall');
        check.role(26, 1, 23, 'market-stall');
        check.role(11, 1, 31, 'palm');
        check.role(21, 1, 19, 'planter-tree');
        check.role(12, 1, 20, 'fruit-tree');
        check.role(8, 4, 7, 'pine');
        check.role(26, 2, 6, 'willow');
        check.role(39, 2, 10, 'grove-tree');
        check.equal(floorRole(13, 1, 20), 'park-lawn', 'the park');
        check.equal(floorRole(19, 1, 23), 'flower-garden', 'the beds by the lane');
        check.equal(floorRole(29, 2, 12), 'kitchen-garden', 'the garden beside the house');
        check.equal(floorRole(33, 2, 9), 'wheat-field', 'the field by the windmill');
        check.equal(floorRole(36, 1, 20), 'reed-bed', 'the garden by the pond');
        check.role(38, 2, 13, 'curtain-wall');
        check.hasFeature({
            type: 'terrain-steps'
        }, 3);
        check.hasFeature({
            type: 'gate'
        }, 2);
        check.hasFeature({
            type: 'railing',
            variant: 'balustrade'
        }, 4);
        check.hasFeature({
            type: 'plaza-motif'
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'plaza'
        }, 2);
        check.hasFeature({
            type: 'ramp'
        });
    }
});
