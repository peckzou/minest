import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'U18.orchard',
    seed: 1818,
    about: 'Trees planted on a grid of spacing 2 (six or more, with a full 2 × 2) are an orchard: mown grass between the rows, ladders against the trees, baskets of apples, beehives.',
    build (b) {
        for(let x = 10; x <= 16; x += 2)for(let z = 10; z <= 14; z += 2)b.put('tree', x, z);
        for(let x = 22; x <= 32; x += 2)b.put('tree', x, 12);
        for (const [x, z] of [
            [
                12,
                22
            ],
            [
                13,
                22
            ],
            [
                12,
                23
            ],
            [
                14,
                22
            ],
            [
                13,
                24
            ],
            [
                14,
                23
            ]
        ])b.put('tree', x, z);
        b.house(20, 18, {
            color: 3
        });
    },
    cameras: [
        {
            name: 'orchard',
            yaw: 35,
            pitch: 36,
            zoom: 5,
            target: [
                13,
                1,
                12
            ]
        },
        {
            name: 'close',
            yaw: 30,
            pitch: 26,
            zoom: 9,
            target: [
                12,
                1.3,
                12
            ]
        },
        {
            name: 'all',
            yaw: 30,
            pitch: 45,
            zoom: 2.4,
            target: [
                20,
                1,
                16
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const rule = 'U18.orchard';
        const xz = (p)=>'cell' in p.at ? [
                p.at.cell & 255,
                p.at.cell >> 8 & 255
            ] : [
                -1,
                -1
            ];
        const mine = check.props({
            rule
        });
        check.ok(mine.every((p)=>xz(p)[0] >= 9 && xz(p)[0] <= 17 && xz(p)[1] >= 9 && xz(p)[1] <= 15), 'only in and round the grid');
        check.ok(check.props({
            rule,
            type: 'sward'
        }).length >= 15, 'the grass between the rows is mown');
        const ladders = check.hasProp({
            rule,
            type: 'ladder'
        });
        const baskets = check.hasProp({
            rule,
            type: 'basket',
            variant: 'apples'
        });
        for (const p of [
            ...ladders,
            ...baskets
        ])check.ok(dressing.sockets.some((s)=>s.owner === p.id && s.type === 'activity'), 'a place to pick or gather');
        check.hasProp({
            rule,
            type: 'beehive'
        });
    }
});
