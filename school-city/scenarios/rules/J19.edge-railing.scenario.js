import { keyX, keyY, keyZ } from '../../src/core/grid.js';
import { scenario } from '../../src/scenario/index.js';
export default scenario({
    name: 'J19.edge-railing',
    seed: 14,
    about: 'Edge railings in the four styles, at outer and inner corners, skipped at low drops and where the player built an edge piece.',
    terrain (t) {
        t.flat(1);
        t.rect(8, 14, 11, 17, 3);
        t.rect(10, 16, 11, 17, 1);
    },
    build (b) {
        b.fill('marble', 15, 14, 16, 15, {
            floors: 2
        });
        b.plaza(15, 14, 16, 15);
        b.path(8, 14, 11, 15);
        b.path(8, 16, 9, 17);
        b.house(20, 14, {
            w: 2,
            d: 2,
            floors: 2,
            color: 3
        });
        b.garden(20, 14, 21, 15);
        b.fill('marble', 25, 14, 25, 14, {
            floors: 2
        });
        b.fill('marble', 29, 14, 29, 14, {
            floors: 2
        });
        for(let x = 26; x <= 28; x++)b.stack('arch', x, 14, {
            floors: 2
        });
        b.path(25, 14, 29, 14);
        b.fill('marble', 15, 20, 16, 21, {
            floors: 1
        });
        b.plaza(15, 20, 16, 21);
        b.fill('marble', 20, 20, 21, 21, {
            floors: 2
        });
        b.plaza(20, 20, 21, 21);
        b.wallEdge(20, 21, 'S').wallEdge(21, 21, 'S');
        for(let i = 1; i <= 2; i++)b.stack('marble', 26, 23 - i, {
            floors: i
        });
        for(let i = 0; i < 2; i++)b.block('stairs', 26, 1 + i, 23 - i, {
            rot: 0
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 36,
            zoom: 3.1,
            target: [
                19,
                2,
                18
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 36,
            zoom: 3.1,
            target: [
                19,
                2,
                18
            ]
        },
        {
            name: 'terrace',
            yaw: 45,
            pitch: 36,
            zoom: 6,
            target: [
                10,
                3,
                16
            ]
        }
    ],
    expect (plan, _dressing, check) {
        const rail = (x, y, z, dir)=>check.features({
                type: 'railing',
                at: [
                    x,
                    y,
                    z
                ],
                dir
            })[0];
        const ends = (x, y, z, dir)=>{
            const p = rail(x, y, z, dir)?.params;
            return `${p?.from}/${p?.to}`;
        };
        check.equal(check.features({
            type: 'railing',
            variant: 'balustrade'
        }).filter((f)=>[
                15,
                16
            ].includes(keyX(f.cell)) && [
                14,
                15
            ].includes(keyZ(f.cell)) && keyY(f.cell) === 3).length, 8, 'railings round the marble plaza');
        check.equal(ends(15, 3, 14, 0), '0/2', 'north side, west cell: runs on from its neighbour into the corner post');
        check.equal(ends(15, 3, 14, 3), '3/6', 'west side, north cell: the corner post belongs to the north side');
        check.equal(ends(16, 3, 14, 0), '3/6', 'north side, east cell: its east end is the east side’s corner');
        check.hasFeature({
            type: 'railing',
            variant: 'picket',
            at: [
                8,
                3,
                14
            ],
            dir: 0
        });
        check.equal(ends(9, 3, 16, 1), '0/4', 'east side of the L’s leg: an inner corner with the post');
        check.equal(ends(10, 3, 15, 2), '5/6', 'south side of the L’s arm: the inner corner, no post');
        check.noFeature({
            type: 'railing',
            at: [
                20,
                3,
                14
            ]
        });
        check.hasFeature({
            type: 'railing',
            variant: 'rope',
            at: [
                27,
                3,
                14
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'railing',
            variant: 'rope',
            at: [
                27,
                3,
                14
            ],
            dir: 2
        });
        check.noFeature({
            type: 'railing',
            at: [
                27,
                3,
                14
            ],
            dir: 1
        });
        check.noFeature({
            type: 'railing',
            at: [
                15,
                2,
                20
            ]
        });
        check.noFeature({
            type: 'railing',
            at: [
                20,
                3,
                21
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'railing',
            at: [
                20,
                3,
                21
            ],
            dir: 3
        });
        check.hasFeature({
            type: 'railing',
            at: [
                20,
                3,
                20
            ],
            dir: 0
        });
        check.equal(check.features({
            type: 'railing',
            at: [
                26,
                3,
                21
            ]
        }).length, 3, 'railings round the stair head');
        check.noFeature({
            type: 'railing',
            at: [
                26,
                3,
                21
            ],
            dir: 2
        });
        check.equal(rail(26, 3, 21, 0)?.structure, check.structure(26, 1, 23).id, 'the stair head’s railings belong to the stairs');
    }
});
