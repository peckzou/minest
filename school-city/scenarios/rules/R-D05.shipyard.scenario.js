import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'R-D05.shipyard',
    seed: 105,
    about: 'Shipyards, and the wide docks that are not.',
    terrain (t) {
        t.flat(1);
        t.water(4, 30, 43, 43);
    },
    build (b) {
        const dock = (x0, x1, z1)=>{
            for(let x = x0; x <= x1; x++)for(let z = 30; z <= z1; z++)b.block('dock', x, 0, z);
        };
        dock(8, 10, 35);
        dock(16, 18, 37);
        dock(24, 26, 35);
        dock(31, 32, 35);
        dock(37, 39, 36);
        for (const x of [
            8,
            16,
            30,
            37
        ])b.house(x, 26, {
            w: 3,
            d: 2,
            floors: 2,
            color: 7
        });
        b.path(6, 28, 41, 28);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 34,
            zoom: 2.2,
            target: [
                20,
                1,
                32
            ]
        },
        {
            name: 'yard',
            yaw: 35,
            pitch: 32,
            zoom: 5,
            target: [
                9.5,
                1,
                32
            ]
        },
        {
            name: 'long',
            yaw: 60,
            pitch: 30,
            zoom: 4.5,
            target: [
                17.5,
                1,
                33
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.role(9, 0, 32, 'shipyard');
        check.role(17, 0, 33, 'shipyard');
        check.role(25, 0, 32, 'jetty');
        check.role(31, 0, 32, 'jetty');
        check.role(38, 0, 33, 'shipyard');
        check.equal(check.features({
            type: 'slipway',
            variant: 'way',
            on: [
                9,
                0,
                30
            ]
        }).length, 6, 'ways of the first slip');
        check.hasFeature({
            type: 'slipway',
            variant: 'way',
            at: [
                17,
                0,
                37
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'slipway',
            variant: 'side',
            at: [
                16,
                0,
                37
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'slipway',
            variant: 'side',
            at: [
                18,
                0,
                37
            ],
            dir: 2
        });
        check.noFeature({
            type: 'slipway',
            on: [
                25,
                0,
                30
            ]
        });
        check.noFeature({
            type: 'bollard',
            at: [
                9,
                0,
                35
            ]
        });
        check.noFeature({
            type: 'bollard',
            at: [
                8,
                0,
                35
            ],
            dir: 2
        });
        check.noFeature({
            type: 'bollard',
            at: [
                10,
                0,
                35
            ],
            dir: 2
        });
        for (const [x, z] of [
            [
                8,
                35
            ],
            [
                9,
                35
            ],
            [
                10,
                35
            ],
            [
                16,
                37
            ],
            [
                17,
                37
            ],
            [
                18,
                37
            ]
        ])check.noFeature({
            type: 'dock-pile',
            at: [
                x,
                0,
                z
            ],
            dir: 2
        });
        check.hasProp({
            type: 'slip-rail',
            at: [
                9,
                1,
                30
            ]
        }, 3);
        check.hasProp({
            type: 'slip-rail',
            at: [
                9,
                1,
                33
            ]
        }, 2);
        check.hasSocket({
            type: 'errand',
            rule: 'L75.shipyard'
        }, 3);
    }
});
