import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'R-M04.grand-steps',
    seed: 85,
    about: 'Grand steps up to a platform with a cheek wall; a bare flight with a landing; two rows and a one-wide flight (terraces).',
    build (b) {
        for(let row = 0; row < 3; row++)for(let x = 10; x <= 12; x++)b.stack('marble', x, 16 - row, {
            floors: row + 1
        });
        b.fill('marble', 10, 11, 12, 13, {
            floors: 3
        });
        for(let z = 14; z <= 16; z++)b.stack('marble', 9, z, {
            floors: 4
        });
        for(let row = 0; row < 4; row++)for (const z of [
            13,
            14
        ])b.stack('marble', 16 + row, z, {
            floors: row + 1
        });
        for(let row = 0; row < 2; row++)for (const z of [
            13,
            14
        ])b.stack('marble', 23 + row, z, {
            floors: row + 1
        });
        for(let row = 0; row < 3; row++)b.stack('marble', 28 + row, 13, {
            floors: row + 1
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 30,
            pitch: 30,
            zoom: 2.9,
            target: [
                19,
                2,
                13.5
            ]
        },
        {
            name: 'back',
            yaw: 210,
            pitch: 32,
            zoom: 2.9,
            target: [
                19,
                2,
                13.5
            ]
        },
        {
            name: 'steps',
            yaw: 20,
            pitch: 26,
            zoom: 5.5,
            target: [
                11,
                2,
                14.5
            ]
        },
        {
            name: 'steps-side',
            yaw: 110,
            pitch: 28,
            zoom: 5.5,
            target: [
                11,
                2,
                14.5
            ]
        },
        {
            name: 'flight',
            yaw: 300,
            pitch: 28,
            zoom: 5,
            target: [
                17.5,
                2,
                13.5
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.role(11, 1, 16, 'keep');
        check.noFeature({
            type: 'battlement',
            at: [
                11,
                2,
                15
            ]
        });
        check.hasFeature({
            type: 'battlement',
            at: [
                10,
                3,
                11
            ]
        });
        for(let row = 0; row < 3; row++)for(let x = 10; x <= 12; x++)check.hasFeature({
            type: 'broad-steps',
            at: [
                x,
                row + 1,
                16 - row
            ],
            dir: 2
        });
        check.noFeature({
            type: 'broad-steps',
            at: [
                11,
                3,
                12
            ]
        });
        check.noFeature({
            type: 'broad-steps',
            at: [
                9,
                4,
                15
            ]
        });
        check.hasSocket({
            type: 'seat',
            at: [
                11,
                2,
                15
            ]
        });
        check.role(17, 1, 13, 'grand-steps');
        for(let row = 0; row < 3; row++)check.hasFeature({
            type: 'broad-steps',
            at: [
                16 + row,
                row + 1,
                13
            ],
            dir: 3
        });
        check.noFeature({
            type: 'broad-steps',
            at: [
                19,
                4,
                13
            ]
        });
        check.role(23, 1, 13, 'terrace');
        check.role(28, 1, 13, 'terrace');
    }
});
