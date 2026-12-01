import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'dressing-town',
    seed: 31,
    about: 'A show town for dressing: streets, a square, an alley, a harbour with a bridge, a hill with retaining walls, a courtyard, leftover patches and two fenced fields.',
    terrain (t) {
        t.rect(5, 5, 42, 33, 1);
        t.rect(27, 5, 42, 15, 2);
        t.rect(31, 5, 40, 10, 3);
        t.water(31, 28, 32, 33);
        t.water(5, 30, 7, 33);
    },
    build (b) {
        b.path(7, 24, 40, 24);
        b.path(9, 32, 30, 32);
        b.block('arch', 31, 0, 32).block('arch', 32, 0, 32);
        b.path(31, 32, 32, 32).path(33, 32, 40, 32);
        b.path(15, 25, 15, 31).path(24, 25, 24, 31).path(36, 25, 36, 31);
        b.path(20, 22, 20, 23);
        b.path(16, 27, 23, 27);
        b.path(7, 17, 17, 17).path(7, 18, 7, 23);
        b.path(28, 17, 28, 23);
        b.path(24, 16, 41, 16);
        b.path(28, 12, 28, 15);
        b.path(29, 11, 41, 11).path(28, 11);
        b.path(35, 9, 35, 10);
        b.plaza(18, 17, 22, 21);
        b.house(18, 15, {
            w: 2,
            floors: 2,
            color: 2
        });
        b.house(20, 15, {
            floors: 3,
            color: 6
        });
        b.house(21, 15, {
            w: 2,
            floors: 2,
            color: 0
        });
        b.house(23, 18, {
            d: 2,
            floors: 2,
            color: 4
        });
        b.house(23, 20, {
            d: 2,
            floors: 3,
            color: 1
        });
        b.put('stall', 18, 21).put('stall', 22, 21);
        b.house(8, 16, {
            w: 3,
            floors: 3,
            color: 3
        });
        b.house(11, 16, {
            w: 2,
            floors: 3,
            color: 5
        });
        b.house(8, 18, {
            w: 2,
            floors: 3,
            color: 0
        });
        b.house(10, 18, {
            w: 3,
            floors: 3,
            color: 7
        });
        b.house(9, 22, {
            floors: 2,
            color: 1
        });
        b.house(10, 22, {
            color: 4
        });
        b.house(11, 22, {
            floors: 2,
            color: 6
        });
        b.house(12, 22, {
            color: 2
        });
        b.house(13, 22, {
            floors: 2,
            color: 0
        });
        b.house(15, 22, {
            color: 5
        });
        b.house(17, 25, {
            w: 2,
            floors: 2,
            color: 2
        });
        b.house(19, 25, {
            floors: 3,
            color: 7
        });
        b.house(20, 25, {
            w: 2,
            floors: 2,
            color: 4
        });
        b.house(26, 25, {
            floors: 2,
            color: 3
        });
        b.house(27, 25, {
            color: 1
        });
        b.house(30, 22, {
            color: 6
        });
        b.house(31, 22, {
            floors: 2,
            color: 2
        });
        b.house(33, 18, {
            w: 4,
            floors: 2,
            color: 5
        });
        b.house(33, 19, {
            d: 2,
            floors: 2,
            color: 1
        });
        b.house(36, 19, {
            d: 2,
            floors: 3,
            color: 3
        });
        b.house(33, 21, {
            w: 4,
            floors: 2,
            color: 0
        });
        for(let x = 17; x <= 22; x++)b.block('dock', x, 0, 34);
        for(let z = 34; z <= 37; z++)b.block('dock', 27, 0, z);
        b.path(27, 33).path(27, 34, 27, 36);
        b.put('stall', 19, 31);
        b.stack('lighthouse', 40, 30, {
            floors: 4
        });
        b.house(38, 29, {
            color: 5
        });
        b.house(11, 30, {
            floors: 2,
            color: 6
        });
        b.house(26, 29, {
            w: 2,
            color: 0
        });
        b.house(30, 13, {
            floors: 2,
            color: 4
        });
        b.house(33, 13, {
            color: 2
        });
        b.house(34, 13, {
            floors: 2,
            color: 7
        });
        b.house(38, 13, {
            w: 2,
            color: 1
        });
        b.plaza(33, 6, 37, 8);
        b.tower(39, 6, {
            floors: 4,
            color: 1
        });
        b.house(32, 9, {
            color: 3
        });
        b.put('tree', 29, 7).put('tree', 28, 9).put('tree', 41, 9).put('tree', 41, 13).put('tree', 29, 14);
        b.fill('marble', 25, 20, 26, 21, {
            floors: 1
        });
        b.block('stairs', 27, 1, 21, {
            rot: 3
        });
        b.fenceAround(8, 26, 12, 29);
        b.put('tree', 9, 27).put('tree', 11, 26).put('tree', 11, 28).put('tree', 8, 29);
        b.fenceAround(17, 28, 21, 30);
        for (const [x, z] of [
            [
                6,
                13
            ],
            [
                9,
                11
            ],
            [
                14,
                12
            ],
            [
                16,
                9
            ],
            [
                22,
                10
            ],
            [
                25,
                13
            ],
            [
                13,
                20
            ],
            [
                38,
                27
            ],
            [
                34,
                28
            ],
            [
                22,
                27
            ],
            [
                29,
                29
            ],
            [
                41,
                21
            ],
            [
                6,
                27
            ]
        ])b.put('tree', x, z);
    },
    cameras: [
        {
            name: 'se',
            yaw: 45,
            pitch: 36,
            zoom: 1.55,
            target: [
                23.5,
                1,
                20.5
            ]
        },
        {
            name: 'sw',
            yaw: 135,
            pitch: 36,
            zoom: 1.55,
            target: [
                23.5,
                1,
                20.5
            ]
        },
        {
            name: 'nw',
            yaw: 225,
            pitch: 36,
            zoom: 1.55,
            target: [
                23.5,
                1,
                20.5
            ]
        },
        {
            name: 'ne',
            yaw: 315,
            pitch: 36,
            zoom: 1.55,
            target: [
                23.5,
                1,
                20.5
            ]
        },
        {
            name: 'square',
            yaw: 45,
            pitch: 32,
            zoom: 4.4,
            target: [
                20.5,
                1.2,
                19.5
            ]
        },
        {
            name: 'square-nw',
            yaw: 225,
            pitch: 34,
            zoom: 4.4,
            target: [
                20.5,
                1.2,
                19.5
            ]
        },
        {
            name: 'alley',
            yaw: 100,
            pitch: 30,
            zoom: 5.5,
            target: [
                10.5,
                2,
                17.5
            ]
        },
        {
            name: 'gardens',
            yaw: 30,
            pitch: 30,
            zoom: 5.5,
            target: [
                12,
                1.2,
                23.3
            ]
        },
        {
            name: 'harbour',
            yaw: 45,
            pitch: 32,
            zoom: 3.4,
            target: [
                24,
                1,
                32
            ]
        },
        {
            name: 'harbour-sw',
            yaw: 135,
            pitch: 32,
            zoom: 3.4,
            target: [
                24,
                1,
                32
            ]
        },
        {
            name: 'bridge',
            yaw: 60,
            pitch: 30,
            zoom: 6,
            target: [
                31.5,
                1.2,
                31.5
            ]
        },
        {
            name: 'hill',
            yaw: 45,
            pitch: 34,
            zoom: 3.2,
            target: [
                34,
                2.4,
                13
            ]
        },
        {
            name: 'hill-ne',
            yaw: 315,
            pitch: 34,
            zoom: 3.2,
            target: [
                34,
                2.4,
                12
            ]
        },
        {
            name: 'steps',
            yaw: 30,
            pitch: 30,
            zoom: 6.5,
            target: [
                28.5,
                1.8,
                15.5
            ]
        },
        {
            name: 'courtyard',
            yaw: 45,
            pitch: 44,
            zoom: 5.5,
            target: [
                35,
                1.6,
                20
            ]
        },
        {
            name: 'fields',
            yaw: 45,
            pitch: 34,
            zoom: 4.2,
            target: [
                14.5,
                1,
                28
            ]
        },
        {
            name: 'street',
            yaw: 60,
            pitch: 28,
            zoom: 6,
            target: [
                19,
                1.4,
                24.5
            ]
        },
        {
            name: 'park',
            yaw: 30,
            pitch: 34,
            zoom: 6.5,
            target: [
                19.5,
                1.2,
                26.5
            ]
        },
        {
            name: 'nook',
            yaw: 45,
            pitch: 30,
            zoom: 7.5,
            target: [
                26.5,
                1.3,
                21
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const tier1 = [
            'D01.street-lamps',
            'D02.square-lamps',
            'D05.laundry-line',
            'D07.shop-dressing',
            'D09.flower-boxes',
            'D13.flags',
            'D20.bridge-lamps',
            'D24.wild-ground',
            'U03.front-garden',
            'U07.retaining-wall'
        ];
        const more = [
            'U01.pocket-park',
            'U02.fenced-field',
            'U05.street-trees',
            'U06.town-edge',
            'U08.nooks',
            'D03.benches',
            'D04.bunting',
            'D10.creepers',
            'D11.doorstep',
            'D15.dock-goods'
        ];
        for (const rule of [
            ...tier1,
            ...more
        ]){
            check.ok(check.applied(rule) > 0, `${rule} applies in the show town`);
        }
        check.ok(dressing.props.length > 150, 'the town is dressed');
    }
});
