import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J15.arch-direction',
    seed: 54,
    about: 'Arch axes and S1: a corner pier, half arches, hanging runs with piers, free runs on end piers, parallel runs.',
    build (b) {
        b.stack('marble', 10, 10, {
            floors: 3
        }).stack('marble', 13, 14, {
            floors: 3
        });
        for(let x = 11; x <= 13; x++)b.block('arch', x, 3, 10);
        for(let z = 11; z <= 13; z++)b.block('arch', 13, 3, z);
        b.stack('marble', 17, 10, {
            floors: 3
        }).block('arch', 18, 3, 10).block('arch', 19, 3, 10);
        b.stack('marble', 17, 14, {
            floors: 2
        });
        for(let x = 18; x <= 21; x++)b.block('arch', x, 2, 14);
        for(let x = 24; x <= 26; x++)b.block('arch', x, 2, 10);
        b.block('arch', 29, 2, 10);
        b.put('arch', 25, 14).put('arch', 26, 14).put('arch', 25, 15).put('arch', 26, 15);
    },
    cameras: [
        {
            name: 'front',
            yaw: 30,
            pitch: 26,
            zoom: 3.1,
            target: [
                19.5,
                2,
                12.5
            ]
        },
        {
            name: 'back',
            yaw: 215,
            pitch: 32,
            zoom: 3.1,
            target: [
                19.5,
                2,
                12.5
            ]
        },
        {
            name: 'side',
            yaw: 120,
            pitch: 30,
            zoom: 3.1,
            target: [
                19.5,
                2,
                12.5
            ]
        },
        {
            name: 'corner',
            yaw: 60,
            pitch: 24,
            zoom: 5.5,
            target: [
                12,
                2.5,
                11.5
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.hasFeature({
            type: 'arch-opening',
            at: [
                13,
                3,
                10
            ],
            dir: 1
        });
        check.hasFeature({
            type: 'arch-opening',
            at: [
                11,
                3,
                10
            ],
            dir: 2
        });
        const corner = check.hasFeature({
            type: 'pier',
            at: [
                13,
                3,
                10
            ]
        })[0];
        check.equal(corner.params.depth, 2, 'the corner pier goes down to the ground');
        check.hasFeature({
            type: 'arch-opening',
            variant: 'half',
            at: [
                19,
                3,
                10
            ]
        });
        check.equal(check.features({
            type: 'arch-opening',
            at: [
                18,
                3,
                10
            ]
        })[0].params.toward, 3, 'it hangs from the block on its west');
        check.noFeature({
            type: 'pier',
            on: [
                18,
                3,
                10
            ]
        });
        check.noFeature({
            type: 'pier',
            at: [
                18,
                2,
                14
            ]
        });
        check.noFeature({
            type: 'pier',
            at: [
                19,
                2,
                14
            ]
        });
        check.hasFeature({
            type: 'pier',
            at: [
                20,
                2,
                14
            ]
        });
        check.hasFeature({
            type: 'pier',
            at: [
                21,
                2,
                14
            ]
        });
        check.hasFeature({
            type: 'pier',
            at: [
                24,
                2,
                10
            ]
        });
        check.noFeature({
            type: 'pier',
            at: [
                25,
                2,
                10
            ]
        });
        check.hasFeature({
            type: 'pier',
            at: [
                26,
                2,
                10
            ]
        });
        check.hasFeature({
            type: 'pier',
            at: [
                29,
                2,
                10
            ]
        });
        for (const [x, z] of [
            [
                25,
                14
            ],
            [
                26,
                14
            ],
            [
                25,
                15
            ],
            [
                26,
                15
            ]
        ])check.hasFeature({
            type: 'arch-opening',
            at: [
                x,
                1,
                z
            ],
            dir: 2
        });
    }
});
