import { scaling } from '../../../core/mat4.js';
import { airborne } from '../../../gen/airborne.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { birdColors, wingPanels, wingScale } from './kit.js';
const WINGS = {
    gull: [
        [
            0,
            0.05,
            -0.048,
            0
        ],
        [
            0.1,
            0.064,
            -0.034,
            0.03
        ],
        [
            0.19,
            0.04,
            -0.04,
            0.02
        ],
        [
            0.27,
            -0.012,
            -0.04,
            0.002
        ]
    ],
    pigeon: [
        [
            0,
            0.042,
            -0.044,
            0
        ],
        [
            0.07,
            0.052,
            -0.04,
            0.014
        ],
        [
            0.13,
            0.03,
            -0.042,
            0.01
        ],
        [
            0.17,
            -0.008,
            -0.034,
            0.002
        ]
    ],
    swift: [
        [
            0,
            0.03,
            -0.022,
            0
        ],
        [
            0.06,
            0.036,
            -0.006,
            0.006
        ],
        [
            0.13,
            0.004,
            -0.03,
            0.006
        ],
        [
            0.2,
            -0.07,
            -0.086,
            0.002
        ]
    ]
};
export default definePart({
    actor: 'bird-wing',
    build (item, ctx) {
        const b = ctx.mesh().setPattern(airborne(PATTERN.none));
        const species = item.variant ?? 'gull';
        const side = (item.params?.side ?? 1) < 0 ? -1 : 1;
        const c = birdColors();
        const colors = species === 'gull' ? [
            c.gullGrey,
            c.gullGrey,
            c.gullTip
        ] : species === 'pigeon' ? [
            c.pigeonLight,
            c.pigeonLight,
            c.pigeonDark
        ] : [
            c.swift
        ];
        b.setInk('wing');
        b.at(scaling(wingScale(species)), ()=>wingPanels(b, side, WINGS[species], colors));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
