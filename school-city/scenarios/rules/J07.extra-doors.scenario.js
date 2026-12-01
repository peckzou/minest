import { scenario } from '../../src/scenario/index.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'J07.extra-doors',
    seed: 5307,
    rules: houseDressing,
    terrain (t) {
        t.rect(4, 4, 43, 20, 1);
        t.rect(23, 4, 27, 9, 2);
    },
    build (b) {
        b.put('marble', 10, 10);
        b.house(11, 10, {
            floors: 2,
            color: 2
        });
        b.house(15, 10, {
            w: 2,
            d: 2,
            color: 4
        });
        b.house(17, 10, {
            d: 2,
            floors: 2,
            color: 4
        });
        b.put('stairs', 15, 12, {
            rot: 0
        });
        b.floor('plaza', 15, 10, 16, 11);
        b.house(24, 10, {
            w: 2,
            floors: 2,
            color: 6
        });
        b.house(31, 10, {
            floors: 2,
            color: 0
        });
        b.put('stairs', 30, 10, {
            rot: 1
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 34,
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
            pitch: 34,
            zoom: 5,
            target: [
                20,
                1.5,
                10.5
            ]
        },
        {
            name: 'nw',
            yaw: 315,
            pitch: 40,
            zoom: 6.5,
            target: [
                16,
                2,
                10.5
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.hasFeature({
            type: 'door',
            variant: 'deck',
            at: [
                11,
                2,
                10
            ],
            dir: 3
        });
        const terrace = check.hasFeature({
            type: 'door',
            variant: 'deck',
            on: [
                17,
                2,
                10
            ],
            dir: 3
        });
        check.equal(terrace.length, 1, 'one door onto the terrace, not one per cell');
        check.hasFeature({
            type: 'roof',
            variant: 'flat',
            on: [
                15,
                1,
                10
            ]
        });
        check.equal(check.hasFeature({
            type: 'door',
            variant: 'deck',
            on: [
                24,
                2,
                10
            ],
            dir: 0
        }).length, 1, 'doors onto the higher ground');
        check.hasFeature({
            type: 'door',
            variant: 'deck',
            at: [
                31,
                2,
                10
            ],
            dir: 3
        });
        check.noFeature({
            type: 'window',
            at: [
                11,
                2,
                10
            ],
            dir: 3
        });
        check.equal(check.applied('J07.extra-doors'), 4, 'extra doors');
        check.hasSocket({
            type: 'door',
            rule: 'J07.extra-doors'
        }, 4);
    }
});
