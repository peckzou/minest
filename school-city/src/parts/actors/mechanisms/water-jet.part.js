import { airborne } from '../../../gen/airborne.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { lump, mixColor, tube } from '../../ground/kit.js';
import { PALETTE } from '../../../style/palette.js';
export const JET_WHITE = mixColor(PALETTE.foam, PALETTE.shallow, 0.45);
export function arcPoint(t, reach, drop) {
    return [
        0,
        reach * Math.sqrt(t),
        -drop * t * t
    ];
}
export function upPoint(t, height, side) {
    return [
        side * 0.05 * t,
        height * 4 * t * (1 - t),
        0
    ];
}
export default definePart({
    actor: 'water-jet',
    build (item, ctx) {
        const b = ctx.mesh();
        b.setColor(JET_WHITE).setPattern(PATTERN.foam).setInk('water');
        if (item.variant === 'bead') {
            b.setPattern(airborne(PATTERN.foam));
            lump(b, 0, 0, 0, 0.03, 0.036, 0.03, {
                seg: 6,
                rings: 3
            });
            return {
                mesh: b.build(),
                animated: true
            };
        }
        if (item.variant === 'up') {
            const h = item.params?.drop ?? 0.16;
            tube(b, [
                [
                    0,
                    0,
                    0
                ],
                [
                    0,
                    h * 0.6,
                    0
                ],
                [
                    0,
                    h,
                    0
                ]
            ], [
                0.016,
                0.013,
                0.008
            ], {
                seg: 5
            });
            for (const side of [
                -1,
                1
            ]){
                const pts = [
                    0.5,
                    0.65,
                    0.8,
                    0.95
                ].map((t)=>upPoint(t, h, side));
                tube(b, pts, [
                    0.01,
                    0.012,
                    0.013,
                    0.012
                ], {
                    seg: 4
                });
            }
            return {
                mesh: b.build(),
                animated: true
            };
        }
        const reach = item.params?.reach ?? 0.09;
        const drop = item.params?.drop ?? 0.3;
        const pts = [
            0,
            0.15,
            0.4,
            0.7,
            1
        ].map((t)=>arcPoint(t, reach, drop));
        tube(b, pts, [
            0.02,
            0.023,
            0.026,
            0.03,
            0.034
        ], {
            seg: 5
        });
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
