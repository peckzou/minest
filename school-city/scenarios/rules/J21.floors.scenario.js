import { keyX, keyY, keyZ, S } from '../../src/core/grid.js';
import { defineRule } from '../../src/resolve/engine/api.js';
import { scenario } from '../../src/scenario/index.js';
const doors = defineRule({
    id: 'J-X21.fixture-door',
    part: 'joinery',
    tier: 1,
    priority: 940,
    about: 'Fixture only: a door on the south side of every ground-floor house block, standing in for J06.',
    find: ({ facts })=>[
            ...facts.kinds
        ].filter(([cell, kind])=>kind === 'house' && !facts.kinds.has(cell - (1 << 14))).map(([cell])=>({
                anchor: cell,
                structure: facts.structureAt.get(cell)
            })),
    apply: (c, out)=>void out.feature({
            type: 'door',
            structure: c.structure,
            cell: c.anchor,
            dir: S,
            variant: 'plain',
            params: {
                main: 1
            }
        })
});
export default scenario({
    name: 'J21.floors',
    seed: 14,
    about: 'A path meeting a plaza (kerb), a door (doorstep), a garden, a stair foot and head, a dock (boards) and a bridge deck (cobbles).',
    rules: [
        doors
    ],
    terrain (t) {
        t.flat(1);
        t.water(4, 26, 43, 43);
    },
    build (b) {
        b.path(12, 18, 30, 18);
        b.house(14, 17, {
            color: 1
        }).house(17, 16, {
            color: 2
        }).house(20, 17, {
            color: 5
        });
        b.plaza(24, 14, 26, 16).path(25, 17);
        b.garden(12, 20, 14, 21).path(13, 19);
        b.path(18, 19, 18, 25);
        for(let z = 26; z <= 29; z++)b.block('dock', 18, 0, z);
        b.path(18, 26, 18, 28);
        b.path(27, 19, 27, 21);
        b.block('stairs', 27, 1, 22, {
            rot: 2
        });
        b.put('arch', 27, 23).put('arch', 27, 24);
        b.path(27, 23, 27, 24);
        b.block('stairs', 27, 1, 25, {
            rot: 0
        });
    },
    cameras: [
        {
            name: 'front',
            yaw: 45,
            pitch: 36,
            zoom: 3,
            target: [
                21,
                1,
                20.5
            ]
        },
        {
            name: 'back',
            yaw: 225,
            pitch: 36,
            zoom: 3,
            target: [
                21,
                1,
                20.5
            ]
        },
        {
            name: 'doors',
            yaw: 45,
            pitch: 38,
            zoom: 6,
            target: [
                17.5,
                1,
                18
            ]
        },
        {
            name: 'kerb',
            yaw: 135,
            pitch: 34,
            zoom: 6,
            target: [
                25,
                1,
                17
            ]
        }
    ],
    expect (_plan, _dressing, check) {
        check.hasFeature({
            type: 'floor-link',
            variant: 'door',
            at: [
                14,
                1,
                18
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'door',
            at: [
                20,
                1,
                18
            ],
            dir: 0
        });
        check.noFeature({
            type: 'floor-link',
            variant: 'door',
            at: [
                17,
                1,
                18
            ]
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'plaza',
            at: [
                25,
                1,
                17
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'path',
            at: [
                25,
                1,
                16
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'garden',
            at: [
                13,
                1,
                19
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'path',
            at: [
                13,
                1,
                20
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'stairs',
            at: [
                27,
                1,
                21
            ],
            dir: 2
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'stairs',
            at: [
                27,
                2,
                23
            ],
            dir: 0
        });
        check.hasFeature({
            type: 'floor-link',
            variant: 'stairs',
            at: [
                27,
                2,
                24
            ],
            dir: 2
        });
        check.equal(check.floorStructure(18, 1, 26).id, check.floorStructure(18, 1, 25).id, 'the path onto the jetty is the path down to it');
        check.hasFeature({
            type: 'ramp'
        });
        for (const f of check.features({
            type: 'floor-link'
        })){
            check.equal(f.structure, check.floorStructure(keyX(f.cell), keyY(f.cell), keyZ(f.cell)).id, 'a link is a feature of its own floor');
        }
    }
});
