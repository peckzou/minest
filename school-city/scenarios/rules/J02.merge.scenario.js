import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J02.merge',
    seed: 5302,
    build (b) {
        b.house(10, 10, {
            w: 5,
            color: 4
        });
        b.house(17, 9, {
            w: 3,
            color: 2
        });
        b.house(17, 10, {
            d: 2,
            color: 2
        });
        b.house(22, 9, {
            w: 3,
            d: 3,
            color: 0
        });
        for(let x = 30; x >= 27; x--)b.house(x, 10, {
            floors: 2,
            color: 3
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 32,
            zoom: 5,
            target: [
                20,
                1.5,
                10.5
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 32,
            zoom: 5,
            target: [
                20,
                1.5,
                10.5
            ]
        },
        {
            name: 'close',
            yaw: 45,
            pitch: 30,
            zoom: 10,
            target: [
                12.5,
                1.5,
                10.5
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.sameStructure([
            10,
            1,
            10
        ], [
            14,
            1,
            10
        ]);
        check.sameStructure([
            17,
            1,
            9
        ], [
            17,
            1,
            11
        ]);
        check.sameStructure([
            22,
            1,
            9
        ], [
            24,
            1,
            11
        ]);
        check.sameStructure([
            27,
            1,
            10
        ], [
            30,
            2,
            10
        ]);
        check.equal([
            ...plan.structures.values()
        ].filter((s)=>s.kind === 'house').length, 4, 'houses');
        check.equal(check.features({
            type: 'door',
            on: [
                10,
                1,
                10
            ]
        }).length, 1, 'doors on the long house');
        check.equal(check.features({
            type: 'roof',
            on: [
                10,
                1,
                10
            ]
        }).length, 1, 'roofs on the long house');
        check.equal(check.features({
            type: 'roof',
            on: [
                22,
                1,
                9
            ]
        }).length, 1, 'roofs on the 3 × 3 block');
        check.hasFeature({
            type: 'roof',
            variant: 'hip',
            on: [
                22,
                1,
                9
            ]
        });
        check.noFeature({
            type: 'window',
            at: [
                23,
                1,
                10
            ]
        });
    }
});
