import { scenario } from '../../src/scenario/index.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'J24.foundation',
    seed: 5324,
    rules: houseDressing,
    terrain (t) {
        t.rect(4, 6, 40, 22, 1);
        t.rect(4, 6, 40, 14, 2);
        t.rect(4, 6, 40, 10, 3);
        t.rect(22, 16, 23, 16, 3);
        t.rect(30, 22, 31, 24, 1);
    },
    build (b) {
        b.house(10, 14, {
            w: 2,
            color: 0
        });
        b.house(15, 10, {
            color: 2
        });
        b.house(18, 15, {
            color: 4
        });
        b.house(22, 16, {
            w: 2,
            color: 6
        });
        b.house(30, 24, {
            w: 2,
            color: 3
        });
        b.house(34, 18, {
            color: 5
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 32,
            zoom: 4.6,
            target: [
                21,
                2,
                16
            ]
        },
        {
            name: 'se',
            yaw: 135,
            pitch: 32,
            zoom: 4.6,
            target: [
                21,
                2,
                16
            ]
        },
        {
            name: 'close',
            yaw: 45,
            pitch: 28,
            zoom: 9,
            target: [
                22.5,
                2.5,
                16.8
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        const depth = (f)=>f.params.depth ?? 0;
        const mid = check.hasFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                10,
                2,
                14
            ],
            dir: 2
        }, 2);
        for (const f of mid)check.equal(depth(f), 1, 'plinth depth on the middle terrace');
        check.noFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                10,
                2,
                14
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                15,
                3,
                10
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'foundation',
            variant: 'cliff',
            on: [
                18,
                1,
                15
            ],
            dir: 0
        });
        check.noFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                18,
                1,
                15
            ]
        });
        const bluff = check.hasFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                22,
                3,
                16
            ]
        }, 6);
        check.ok(bluff.every((f)=>depth(f) === 2), 'the bluff house has a two-storey plinth on every side');
        check.hasFeature({
            type: 'foundation',
            variant: 'plinth',
            on: [
                30,
                1,
                24
            ]
        }, 3);
        check.noFeature({
            type: 'foundation',
            on: [
                34,
                1,
                18
            ]
        });
    }
});
