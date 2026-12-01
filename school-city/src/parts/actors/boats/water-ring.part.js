import { definePart } from '../../../gen/api.js';
import { PALETTE } from '../../../style/palette.js';
import { seaInk } from '../kit.js';
export const RING_BAND = 0.09;
export default definePart({
    actor: 'water-ring',
    build (item, ctx) {
        const b = ctx.mesh();
        b.setColor(PALETTE.foam).setInkId(seaInk());
        const up = [
            0,
            1,
            0
        ];
        const hull = item.variant === 'hull';
        const strokes = hull ? 4 : 3;
        const turn = ctx.rand('turn') * Math.PI * 2;
        const each = Math.PI * 2 / strokes;
        const steps = hull ? 5 : 6;
        for(let k = 0; k < strokes; k++){
            const gap = each * (0.14 + 0.2 * ctx.rand('gap', k));
            const a0 = turn + k * each + gap / 2, a1 = turn + (k + 1) * each - gap / 2;
            for(let i = 0; i < steps; i++){
                const p = a0 + (a1 - a0) * i / steps, q = a0 + (a1 - a0) * (i + 1) / steps;
                const wp = RING_BAND * Math.sin(Math.PI * (i + 0.15) / (steps + 0.3)) ** 0.6, wq = RING_BAND * Math.sin(Math.PI * (i + 1.15) / (steps + 0.3)) ** 0.6;
                const at = (ang, r, y)=>[
                        Math.cos(ang) * r,
                        y,
                        -Math.sin(ang) * r
                    ];
                b.quad(at(p, 1 - wp, 0), at(p, 1, 1), at(q, 1, 1), at(q, 1 - wq, 0), {
                    normals: [
                        up,
                        up,
                        up,
                        up
                    ]
                });
                b.quad(at(p, 1, 1), at(p, 1 + wp, 0), at(q, 1 + wq, 0), at(q, 1, 1), {
                    normals: [
                        up,
                        up,
                        up,
                        up
                    ]
                });
            }
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
