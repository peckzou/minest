import { key } from '../../src/core/grid.js';
import { defineRule } from '../../src/resolve/engine/api.js';
import { scenario } from '../../src/scenario/index.js';
const X0 = 22, Z0 = 22;
const SPECIES = [
    'gull',
    'pigeon',
    'swift'
];
const HOLDS = [
    'sit',
    'spread',
    'up',
    'down'
];
const specimens = defineRule({
    id: 'X-PARTS.birds',
    part: 'life',
    tier: 1,
    priority: -500,
    about: 'Gallery: one bird of each species in each held drawing, on a strip of plaza.',
    find: ()=>SPECIES.flatMap((species, row)=>HOLDS.map((hold, col)=>({
                    anchor: key(X0 + col, 1, Z0 + row),
                    data: {
                        species,
                        hold
                    }
                }))),
    apply (c, out) {
        out.actor({
            type: c.data.species,
            at: {
                cell: c.anchor,
                pos: 'c',
                face: 1
            },
            params: {
                hold: c.data.hold
            }
        });
    }
});
export default scenario({
    name: 'part.birds',
    seed: 1116,
    about: 'Gull, pigeon and swift: sitting, gliding, and the two ends of a wing beat.',
    rules: [
        specimens
    ],
    build (b) {
        b.path(X0, Z0 + 1, X0 + 3, Z0 + 1);
    },
    cameras: [
        {
            name: 'front',
            yaw: 30,
            pitch: 30,
            zoom: 11,
            target: [
                X0 + 2,
                1.2,
                Z0 + 1.5
            ]
        },
        {
            name: 'back',
            yaw: 215,
            pitch: 38,
            zoom: 11,
            target: [
                X0 + 2,
                1.2,
                Z0 + 1.5
            ]
        },
        {
            name: 'playing-zoom',
            yaw: 45,
            pitch: 33,
            zoom: 3.3,
            target: [
                X0 + 2,
                1,
                Z0 + 1.5
            ]
        },
        {
            name: 'dusk',
            yaw: 30,
            pitch: 30,
            zoom: 11,
            target: [
                X0 + 2,
                1.2,
                Z0 + 1.5
            ],
            time: 'dusk'
        }
    ],
    expect (_plan, _dressing, check) {
        for (const species of SPECIES)check.equal(check.actors({
            type: species,
            rule: 'X-PARTS.birds'
        }).length, HOLDS.length, `${species} specimens`);
    }
});
