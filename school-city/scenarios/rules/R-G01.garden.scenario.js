import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'R-G01.garden',
    seed: 8,
    about: 'The six garden variants where R-G01 gives each: wheat field, herb garden, reed bed, park lawn, kitchen garden, flower garden.',
    terrain (t) {
        t.flat(1);
        t.water(26, 22, 30, 26);
    },
    build (b) {
        b.stack('windmill', 13, 12, {
            floors: 2
        });
        b.garden(14, 12, 16, 14);
        b.garden(20, 12, 21, 13).fenceAround(20, 12, 21, 13, 'wall');
        b.garden(25, 21, 30, 21);
        b.garden(14, 18, 17, 21).put('tree', 15, 19);
        b.path(18, 19, 19, 19);
        b.house(21, 18, {
            color: 3
        });
        b.garden(22, 18, 23, 19);
        b.garden(26, 12, 27, 13);
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 38,
            zoom: 3.1,
            target: [
                21.5,
                1,
                17
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 38,
            zoom: 3.1,
            target: [
                21.5,
                1,
                17
            ]
        },
        {
            name: 'close',
            yaw: 135,
            pitch: 32,
            zoom: 5,
            target: [
                20,
                1,
                16
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const role = (x, z)=>plan.roles.get(check.floorStructure(x, 1, z).id)?.role;
        check.equal(role(15, 13), 'wheat-field', 'by the windmill');
        check.equal(role(20, 12), 'herb-garden', 'in the walled court');
        check.equal(role(27, 21), 'reed-bed', 'beside the pond');
        check.equal(role(15, 20), 'park-lawn', 'sixteen cells');
        check.equal(role(22, 18), 'kitchen-garden', 'beside the house');
        check.equal(role(26, 12), 'flower-garden', 'on its own');
        check.equal(check.applied('R-G01.garden'), 6, 'every garden region gets a role');
        check.hasFeature({
            type: 'garden-piece',
            variant: 'scarecrow',
            rule: 'R-G01.garden'
        });
        check.hasFeature({
            type: 'garden-piece',
            variant: 'sundial'
        });
        for (const f of check.features({
            type: 'garden-piece',
            variant: 'bed'
        }))check.ok(!plan.kinds.has(f.cell), 'a round bed has its cell to itself');
    }
});
