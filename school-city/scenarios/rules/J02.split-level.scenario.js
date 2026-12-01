import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J02.split-level',
    seed: 5303,
    terrain (t) {
        t.rect(4, 4, 44, 20, 1);
        t.rect(10, 4, 12, 20, 2);
        t.rect(18, 4, 19, 20, 2);
        t.rect(20, 4, 22, 20, 3);
        t.rect(27, 4, 27, 20, 2);
        t.rect(28, 4, 28, 20, 3);
        t.rect(29, 4, 31, 20, 4);
        t.rect(36, 4, 38, 20, 3);
    },
    build (b) {
        b.path(6, 12, 43, 12);
        const footprint = (x0, w, color)=>{
            for(let x = x0; x < x0 + w; x++)for(let z = 10; z <= 11; z++)b.put('house', x, z, {
                color
            });
        };
        footprint(8, 3, 2);
        footprint(16, 5, 0);
        footprint(26, 4, 6);
        footprint(34, 3, 4);
        b.put('house', 40, 10, {
            color: 3
        }).put('house', 41, 10, {
            color: 5
        }).block('house', 41, 2, 10, {
            color: 3
        });
    },
    cameras: [
        {
            name: 'ne',
            yaw: 45,
            pitch: 32,
            zoom: 3.2,
            target: [
                24,
                2,
                10.5
            ]
        },
        {
            name: 'se',
            yaw: 135,
            pitch: 32,
            zoom: 3.2,
            target: [
                24,
                2,
                10.5
            ]
        },
        {
            name: 'sw',
            yaw: 225,
            pitch: 32,
            zoom: 3.2,
            target: [
                24,
                2,
                10.5
            ]
        },
        {
            name: 'nw',
            yaw: 315,
            pitch: 32,
            zoom: 3.2,
            target: [
                24,
                2,
                10.5
            ]
        },
        {
            name: 'close-a',
            yaw: 30,
            pitch: 28,
            zoom: 9,
            target: [
                9.5,
                1.8,
                10.8
            ]
        },
        {
            name: 'close-b',
            yaw: 30,
            pitch: 28,
            zoom: 7,
            target: [
                18.5,
                2,
                10.8
            ]
        },
        {
            name: 'close-c',
            yaw: 30,
            pitch: 28,
            zoom: 7,
            target: [
                28,
                2.6,
                10.8
            ]
        },
        {
            name: 'close-c-back',
            yaw: 210,
            pitch: 28,
            zoom: 7,
            target: [
                28,
                2.6,
                10.8
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.sameStructure([
            8,
            1,
            10
        ], [
            10,
            2,
            11
        ]);
        check.sameStructure([
            16,
            1,
            10
        ], [
            20,
            3,
            11
        ]);
        check.role(16, 1, 10, 'cottage');
        check.sameStructure([
            26,
            1,
            10
        ], [
            29,
            4,
            11
        ]);
        check.ok(check.structure(35, 1, 10).id !== check.structure(36, 3, 10).id, 'a two-level step makes two buildings');
        check.ok(check.structure(40, 1, 10).id !== check.structure(41, 2, 10).id, 'a block resting on another building does not join across');
        const houses = [
            ...plan.structures.values()
        ].filter((s)=>s.kind === 'house');
        check.equal(houses.length, 3 + 2 + 3, 'houses');
        const fronts = [
            [
                8,
                1,
                10
            ],
            [
                16,
                1,
                10
            ],
            [
                26,
                1,
                10
            ]
        ];
        for (const [x, y, z] of fronts){
            const at = `(${x}, ${y}, ${z})`;
            const id = check.structure(x, y, z).id;
            check.equal(plan.features.filter((f)=>f.structure === id && f.type === 'door' && f.params?.main === 1).length, 1, `one main door on ${at}`);
        }
    }
});
