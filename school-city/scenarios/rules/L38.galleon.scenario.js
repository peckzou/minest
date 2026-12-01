import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'L38.galleon',
    seed: 3801,
    about: 'A long quay and a pier: a galleon, a galley and a cog take turns at the quay (L38–L40); rowboats moor along both.',
    terrain (t) {
        t.flat(0);
        t.rect(14, 12, 34, 26, 1);
    },
    build (b) {
        for(let x = 18; x <= 27; x++)b.block('dock', x, 0, 27);
        for(let z = 27; z <= 30; z++)b.block('dock', 31, 0, z);
        b.path(17, 26, 31, 26);
        for(let i = 0; i < 4; i++)b.house(18 + i * 3, 23, {
            floors: 1 + i % 3,
            w: 2,
            color: i * 2 + 1
        });
        b.put('lighthouse', 33, 25);
    },
    cameras: [
        {
            name: 'harbour',
            yaw: 40,
            pitch: 30,
            zoom: 3,
            target: [
                23,
                1,
                28.5
            ]
        },
        {
            name: 'island',
            yaw: 45,
            pitch: 40,
            zoom: 1.3,
            target: [
                24,
                0,
                24
            ]
        },
        {
            name: 'close',
            yaw: 70,
            pitch: 24,
            zoom: 6,
            target: [
                22,
                1.6,
                28.5
            ]
        },
        {
            name: 'night',
            yaw: 40,
            pitch: 30,
            zoom: 3,
            target: [
                23,
                1,
                28.5
            ],
            time: 'night'
        }
    ],
    expect (_plan, _dressing, check) {
        const calls = check.actors({
            type: 'ship-call',
            rule: 'L38.galleon'
        });
        check.equal(calls.length, 1, 'one galleon calls');
        const p = calls[0].params;
        check.equal(p.z, 27, 'its berth is the quay');
        check.ok(p.cells >= 8, `a berth of 8+ cells, got ${p.cells}`);
        check.equal(p.out, 2, 'with the water to the south');
        check.ok(p.dir === 1 || p.dir === -1, 'it lies along the quay, one way or the other');
        check.hasSocket({
            type: 'haunt-ship'
        }, 2);
        check.equal(check.actors({
            type: 'ship-call',
            rule: 'L40.galley'
        }).length, 1, 'a galley at the quay');
        check.equal(check.actors({
            type: 'ship-call',
            rule: 'L39.cog'
        }).length, 1, 'a cog at the quay');
        check.hasActor({
            type: 'rowboat',
            rule: 'L17.rowboats'
        }, 2);
    }
});
