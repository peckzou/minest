import { airborne } from '../../gen/airborne.js';
import { definePart } from '../../gen/api.js';
import { PATTERN } from '../../gen/mesh.js';
import { rand } from '../../core/rand.js';
import { SPRING } from '../props/spring-festival.js';
import { PALETTE } from '../../style/palette.js';
import { ball, mistPuff, twoSided } from './kit.js';
function paperPuff(b, look) {
    b.setPattern(airborne(PATTERN.glow)).setInk('paper');
    for(let i = 0; i < 18; i++){
        const r = (k)=>rand(look, 'paper', i, k);
        const a = r('a') * Math.PI * 2, u = r('u') * 2 - 1, d = 0.15 + 0.35 * Math.sqrt(r('d'));
        const x = Math.cos(a) * Math.sqrt(1 - u * u) * d, y = u * d * 0.7, z = Math.sin(a) * Math.sqrt(1 - u * u) * d;
        const t = r('t') * Math.PI, w = 0.06, h = 0.04;
        const cx = Math.cos(t), sx = Math.sin(t);
        b.setColor(i % 6 === 5 ? SPRING.gold : i % 2 ? SPRING.red : SPRING.redDark);
        twoSided(b, [
            [
                x - w * cx,
                y - h,
                z - w * sx
            ],
            [
                x + w * cx,
                y - h * 0.6,
                z + w * sx
            ],
            [
                x + w * cx,
                y + h,
                z + w * sx
            ],
            [
                x - w * cx,
                y + h * 0.6,
                z - w * sx
            ]
        ]);
    }
}
const LOBES = [
    [
        [
            0.26,
            -0.06,
            0.05,
            0.27
        ],
        [
            -0.22,
            0.1,
            -0.08,
            0.24
        ]
    ],
    [
        [
            -0.27,
            -0.08,
            0.02,
            0.26
        ],
        [
            0.2,
            0.14,
            0.1,
            0.22
        ]
    ],
    [
        [
            0.05,
            0.2,
            0.2,
            0.25
        ],
        [
            -0.1,
            -0.12,
            -0.24,
            0.26
        ]
    ],
    [
        [
            0.24,
            0.12,
            -0.1,
            0.24
        ]
    ]
];
export default definePart({
    actor: 'puff',
    build (item, ctx) {
        const b = ctx.mesh();
        const variant = item.variant ?? 'smoke';
        const look = Math.abs(Math.round(item.params?.look ?? 0)) % LOBES.length;
        if (variant === 'paper') {
            paperPuff(b, look);
            return {
                mesh: b.build(),
                animated: true
            };
        }
        if (variant === 'mist') {
            mistPuff(b, look);
            return {
                mesh: b.build(),
                animated: true
            };
        }
        b.setColor(variant === 'dust' ? PALETTE.path : PALETTE.white).setInk('puff');
        ball(b, 0, 0, 0, 0.4, 0.37, 0.4, 8, 4);
        for (const [x, y, z, r] of LOBES[look])ball(b, x, y, z, r, r * 0.92, r, 6, 3);
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
