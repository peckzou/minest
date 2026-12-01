import { scenario } from '../../src/scenario/index.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'J25.raised-windmill',
    seed: 5325,
    rules: houseDressing,
    build (b) {
        b.tower(10, 10, {
            floors: 3
        });
        b.put('windmill', 10, 10);
        b.house(14, 10, {
            w: 2,
            d: 2,
            floors: 2,
            color: 6
        });
        b.stack('windmill', 14, 10, {
            floors: 2
        });
        b.stack('windmill', 19, 10, {
            floors: 2
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 28,
            zoom: 5.5,
            target: [
                15,
                3,
                10.5
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 28,
            zoom: 5.5,
            target: [
                15,
                3,
                10.5
            ]
        },
        {
            name: 'close',
            yaw: 40,
            pitch: 22,
            zoom: 9,
            target: [
                14.5,
                4,
                10.5
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.hasTag(10, 4, 10, 'raised');
        check.hasFeature({
            type: 'gallery',
            at: [
                10,
                4,
                10
            ]
        });
        check.hasFeature({
            type: 'gallery',
            at: [
                14,
                4,
                10
            ]
        });
        check.noFeature({
            type: 'gallery',
            on: [
                19,
                1,
                10
            ]
        });
        check.equal(check.applied('J25.raised-windmill'), 2, 'galleries');
        check.hasFeature({
            type: 'roof',
            variant: 'flat',
            on: [
                14,
                1,
                10
            ]
        });
    }
});
