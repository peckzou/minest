import { scenario } from '../../src/scenario/index.js';
export const HARBOUR_DOCKS = [
    [
        13,
        11,
        30,
        11
    ],
    [
        37,
        14,
        37,
        22
    ],
    [
        12,
        37,
        19,
        37
    ],
    [
        27,
        37,
        34,
        37
    ],
    [
        37,
        27,
        41,
        27
    ],
    [
        22,
        26,
        22,
        30
    ],
    [
        24,
        18,
        24,
        21
    ]
];
export default scenario({
    name: 'ships-harbour',
    seed: 4400,
    about: 'A big harbour with room for six or more big ships at once, a pier and a river: ships come and go together.',
    terrain (t) {
        t.flat(0);
        t.rect(12, 12, 36, 36, 1);
        t.water(22, 16, 24, 36);
    },
    build (b) {
        for (const [x0, z0, x1, z1] of HARBOUR_DOCKS)for(let x = x0; x <= x1; x++)for(let z = z0; z <= z1; z++)b.block('dock', x, 0, z);
        b.path(14, 13, 30, 13).path(33, 14, 33, 22).path(13, 35, 20, 35).path(26, 35, 34, 35);
        for(let i = 0; i < 4; i++)b.house(15 + i * 4, 15, {
            w: 2,
            floors: 1 + i % 3,
            color: i * 2
        });
        for(let i = 0; i < 3; i++)b.house(30, 16 + i * 3, {
            w: 2,
            floors: 2,
            color: i + 3
        });
        b.put('lighthouse', 35, 35);
    },
    cameras: [
        {
            name: 'harbour',
            yaw: 45,
            pitch: 36,
            zoom: 1.2,
            target: [
                24,
                0,
                24
            ]
        },
        {
            name: 'north',
            yaw: 20,
            pitch: 28,
            zoom: 2.6,
            target: [
                22,
                1,
                9
            ]
        },
        {
            name: 'low',
            yaw: 20,
            pitch: 12,
            zoom: 1.6,
            target: [
                24,
                0.5,
                24
            ]
        }
    ],
    expect (_plan, dressing, check) {
        const calls = check.actors({
            type: 'ship-call'
        }).filter((a)=>a.variant !== 'passing' && a.variant !== 'barge');
        const berths = new Set(calls.map((a)=>`${a.params.x},${a.params.z}`));
        check.ok(berths.size >= 6, `room for six or more big ships, got ${berths.size} berths`);
        const north = [
            ...berths
        ].filter((k)=>k.endsWith(',11'));
        check.ok(north.length >= 2, 'the long north quay holds more than one ship');
        check.ok(dressing.actors.some((a)=>a.type === 'ship-call' && a.variant === 'barge'), 'the barge on the river');
    }
});
