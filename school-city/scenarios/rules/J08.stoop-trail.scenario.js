import { scenario } from '../../src/scenario/index.js';
import { STEPS_PER_LEVEL } from '../../src/rules/joinery/houses.lib.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'J08.stoop-trail',
    seed: 5308,
    rules: houseDressing,
    terrain (t) {
        t.rect(4, 4, 43, 24, 1);
        t.rect(30, 9, 30, 9, 2);
    },
    build (b) {
        b.path(8, 14, 34, 14);
        b.house(10, 13, {
            color: 0
        });
        b.house(14, 12, {
            color: 2
        });
        b.house(18, 11, {
            color: 4
        });
        b.house(22, 10, {
            color: 6
        });
        b.house(26, 11, {
            color: 3
        });
        b.put('tree', 26, 12);
        b.house(30, 9, {
            color: 5
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 36,
            zoom: 5,
            target: [
                20,
                1.5,
                12
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 36,
            zoom: 5,
            target: [
                20,
                1.5,
                12
            ]
        },
        {
            name: 'close',
            yaw: 45,
            pitch: 40,
            zoom: 9,
            target: [
                18.5,
                1.2,
                12.5
            ]
        },
        {
            name: 'end',
            yaw: 45,
            pitch: 40,
            zoom: 30,
            target: [
                18.5,
                1.1,
                14
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.noFeature({
            type: 'trail',
            on: [
                10,
                1,
                13
            ]
        });
        check.equal(check.features({
            type: 'trail',
            on: [
                14,
                1,
                12
            ]
        }).length, 1, 'trail cells from the house two cells back');
        check.hasFeature({
            type: 'trail',
            at: [
                14,
                1,
                13
            ]
        });
        check.equal(check.features({
            type: 'trail',
            on: [
                18,
                1,
                11
            ]
        }).length, 2, 'trail cells from the house three cells back');
        check.noFeature({
            type: 'trail',
            on: [
                22,
                1,
                10
            ]
        });
        check.noFeature({
            type: 'trail',
            on: [
                26,
                1,
                11
            ]
        });
        check.equal(check.applied('J08.stoop-trail'), 2, 'trails');
        const door = check.hasFeature({
            type: 'door',
            on: [
                30,
                2,
                9
            ]
        })[0];
        check.equal(door.params.steps, STEPS_PER_LEVEL, 'steps down from the knoll');
        check.equal(check.hasFeature({
            type: 'door',
            on: [
                10,
                1,
                13
            ]
        })[0].params.steps, undefined, 'steps at a ground-level door');
    }
});
