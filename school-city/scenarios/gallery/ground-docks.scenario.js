import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'ground-docks',
    seed: 41,
    about: 'Every dock: jetties, a platform, a pier, L and T shapes, a quay under a bank with its crane, and a boardwalk across a cove.',
    terrain (t) {
        t.flat(1);
        t.water(4, 30, 43, 43);
        t.rect(28, 24, 37, 29, 2);
        t.water(40, 26, 42, 29);
    },
    build (b) {
        const dock = (...at)=>at.forEach(([x, z])=>b.block('dock', x, 0, z));
        dock([
            7,
            30
        ]);
        dock([
            10,
            30
        ], [
            10,
            31
        ]);
        for(let x = 6; x <= 7; x++)for(let z = 34; z <= 36; z++)dock([
            x,
            z
        ]);
        for(let z = 30; z <= 34; z++)dock([
            14,
            z
        ]);
        for(let z = 30; z <= 32; z++)dock([
            18,
            z
        ]);
        dock([
            19,
            32
        ], [
            20,
            32
        ]);
        for(let z = 30; z <= 33; z++)dock([
            24,
            z
        ]);
        dock([
            23,
            33
        ], [
            25,
            33
        ]);
        for(let x = 28; x <= 36; x++)dock([
            x,
            30
        ]);
        for(let x = 40; x <= 42; x++)dock([
            x,
            28
        ]);
        b.path(14, 26, 14, 29);
        b.put('tree', 12, 27).put('tree', 21, 27).put('tree', 31, 26).put('tree', 34, 27);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 35,
            zoom: 2.3,
            target: [
                24,
                1,
                31
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 35,
            zoom: 2.3,
            target: [
                24,
                1,
                31
            ]
        },
        {
            name: 'west',
            yaw: 135,
            pitch: 35,
            zoom: 2.3,
            target: [
                24,
                1,
                31
            ]
        },
        {
            name: 'east',
            yaw: 315,
            pitch: 35,
            zoom: 2.3,
            target: [
                24,
                1,
                31
            ]
        },
        {
            name: 'pier',
            yaw: 45,
            pitch: 32,
            zoom: 6.5,
            target: [
                14,
                1,
                32.5
            ]
        },
        {
            name: 'pier-back',
            yaw: 215,
            pitch: 30,
            zoom: 6.5,
            target: [
                14,
                1,
                32.5
            ]
        },
        {
            name: 'jetties',
            yaw: 60,
            pitch: 34,
            zoom: 6,
            target: [
                8.5,
                1,
                32.5
            ]
        },
        {
            name: 'shapes',
            yaw: 30,
            pitch: 36,
            zoom: 5,
            target: [
                21.5,
                1,
                31.5
            ]
        },
        {
            name: 'quay',
            yaw: 45,
            pitch: 33,
            zoom: 4.6,
            target: [
                32,
                1,
                30.5
            ]
        },
        {
            name: 'quay-west',
            yaw: 150,
            pitch: 30,
            zoom: 5.5,
            target: [
                32,
                1,
                30.5
            ]
        },
        {
            name: 'boardwalk',
            yaw: 30,
            pitch: 36,
            zoom: 7,
            target: [
                41.5,
                1,
                28
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.role(7, 0, 30, 'jetty');
        check.role(10, 0, 31, 'jetty');
        check.role(6, 0, 35, 'jetty');
        check.role(14, 0, 32, 'pier');
        check.role(19, 0, 32, 'jetty');
        check.role(24, 0, 31, 'jetty');
        check.role(32, 0, 30, 'quay');
        check.role(41, 0, 28, 'boardwalk');
        check.hasFeature({
            type: 'pier-head',
            at: [
                14,
                0,
                34
            ]
        });
        check.hasFeature({
            type: 'ramp',
            at: [
                14,
                0,
                30
            ]
        });
        check.hasFeature({
            type: 'dock-crane',
            on: [
                32,
                0,
                30
            ]
        });
        check.equal(check.structure(24, 0, 31).cells.length, 6, 'the T is one dock');
    }
});
