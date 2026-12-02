import { key } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J17.terrain-steps',
    seed: 12,
    about: 'A path up three terraces by carved steps, from all four directions; no steps at a two-level cliff or along the foot of a bank.',
    terrain (t) {
        t.flat(1);
        t.rect(14, 10, 26, 20, 2);
        t.rect(17, 12, 23, 18, 3);
        t.rect(19, 14, 21, 16, 4);
        t.rect(30, 12, 34, 16, 3);
    },
    build (b) {
        b.path([
            20,
            24
        ], [
            20,
            15
        ]);
        b.path([
            21,
            15
        ], [
            28,
            15
        ]);
        b.path([
            19,
            15
        ], [
            11,
            15
        ]);
        b.path([
            20,
            14
        ], [
            20,
            7
        ]);
        b.path([
            29,
            15
        ], [
            29,
            19
        ]);
        b.path(31, 14, 33, 14);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 35,
            zoom: 2.8,
            target: [
                21,
                2,
                15
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 35,
            zoom: 2.8,
            target: [
                21,
                2,
                15
            ]
        },
        {
            name: 'close',
            yaw: 135,
            pitch: 30,
            zoom: 5.5,
            target: [
                20,
                2,
                19
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.equal(check.applied('J17.terrain-steps'), 12, 'three flights on each of the four ways up');
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                20,
                1,
                21
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                20,
                2,
                19
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                20,
                3,
                17
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                27,
                1,
                15
            ],
            dir: 3
        });
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                13,
                1,
                15
            ],
            dir: 1
        });
        check.hasFeature({
            type: 'terrain-steps',
            at: [
                20,
                1,
                9
            ],
            dir: 2
        });
        check.noFeature({
            type: 'terrain-steps',
            at: [
                29,
                1,
                15
            ]
        });
        check.noFeature({
            type: 'terrain-steps',
            at: [
                29,
                1,
                16
            ]
        });
        const path = check.floorStructure(20, 1, 24).id;
        check.equal(check.floorStructure(20, 4, 15).id, path, 'the top of the climb is the same path as its foot');
        check.ok(check.features({
            type: 'terrain-steps'
        }).every((f)=>f.structure === path), 'steps are features of the path they join');
        check.equal(plan.claims.get(`floor:${key(20, 1, 21)}:n`), 'J17.terrain-steps', 'the slot under the steps');
    }
});
