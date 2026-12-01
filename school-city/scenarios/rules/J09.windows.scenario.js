import { scenario } from '../../src/scenario/index.js';
import { houseDressing } from '../houses/standins.js';
export default scenario({
    name: 'J09.windows',
    seed: 5309,
    rules: houseDressing,
    build (b) {
        b.house(8, 10, {
            floors: 2,
            color: 0
        });
        b.house(11, 10, {
            color: 2
        });
        b.put('tree', 12, 10);
        b.house(15, 9, {
            d: 3,
            floors: 3,
            color: 4
        });
        b.house(17, 9, {
            d: 3,
            floors: 3,
            color: 6
        });
        b.house(20, 9, {
            w: 2,
            d: 2,
            floors: 2,
            color: 3
        });
        b.house(22, 9, {
            d: 2,
            color: 3
        });
        for(let i = 0; i < 8; i++)b.house(9 + i * 2, 15, {
            floors: 2,
            color: i
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 32,
            zoom: 5,
            target: [
                16,
                2,
                12
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 32,
            zoom: 5,
            target: [
                16,
                2,
                12
            ]
        },
        {
            name: 'families',
            yaw: 45,
            pitch: 28,
            zoom: 8,
            target: [
                16,
                1.8,
                15.5
            ]
        },
        {
            name: 'close',
            yaw: 40,
            pitch: 24,
            zoom: 14,
            target: [
                11.6,
                1.6,
                15.6
            ]
        }
    ],
    expect (plan, _dressing, check) {
        check.equal(check.features({
            type: 'door',
            on: [
                8,
                1,
                10
            ]
        }).length, 1, 'doors');
        const lone = check.features({
            type: 'window',
            on: [
                8,
                1,
                10
            ]
        }).filter((f)=>f.variant !== 'round');
        check.equal(lone.length, 7, 'windows on the lone two-storey house');
        check.equal(new Set(lone.map((f)=>f.variant)).size, 1, 'all from one family');
        check.equal(check.sockets({
            type: 'window'
        }).length, check.features({
            type: 'window'
        }).length, 'window sockets');
        check.noFeature({
            type: 'window',
            at: [
                11,
                1,
                10
            ],
            dir: 1
        });
        const alley = check.features({
            type: 'window',
            on: [
                15,
                1,
                9
            ],
            dir: 1
        }).length + check.features({
            type: 'window',
            on: [
                17,
                1,
                9
            ],
            dir: 3
        }).length;
        check.ok(alley >= 4 && alley <= 14, `${alley} of 18 alley cells have a window`);
        check.noFeature({
            type: 'window',
            at: [
                21,
                2,
                9
            ],
            dir: 1
        });
        check.noFeature({
            type: 'window',
            at: [
                21,
                2,
                10
            ],
            dir: 1
        });
        const families = new Set();
        for(let i = 0; i < 8; i++)families.add(check.hasFeature({
            type: 'window',
            on: [
                9 + i * 2,
                1,
                15
            ]
        })[0].variant ?? '');
        check.ok(families.size >= 3, `the row shows ${families.size} window families`);
        check.ok(plan.features.every((f)=>f.type !== 'window' || f.cell !== undefined), 'windows are placed by cell and side');
    }
});
