import { rotationX } from '../../../core/mat4.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { DUSKY } from '../../../style/animation.js';
import { PALETTE } from '../../../style/palette.js';
function shaft(b, length, r0, r1, from, to) {
    const sides = 10;
    for(let i = 0; i < sides; i++){
        const a = i / sides * Math.PI * 2, c = (i + 1) / sides * Math.PI * 2;
        const ax = Math.cos(a), ay = Math.sin(a) * 0.7, cx = Math.cos(c), cy = Math.sin(c) * 0.7;
        b.quad([
            ax * r0,
            ay * r0,
            0
        ], [
            cx * r0,
            cy * r0,
            0
        ], [
            cx * r1,
            cy * r1,
            length
        ], [
            ax * r1,
            ay * r1,
            length
        ], {
            edge: [
                from,
                from,
                to,
                to
            ]
        });
    }
}
export default definePart({
    actor: 'lighthouse-beam',
    build (item, ctx) {
        const b = ctx.mesh();
        const reach = item.params?.reach ?? DUSKY.beamReach;
        b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('beam');
        b.at(rotationX(0.045), ()=>shaft(b, reach, 0.07, reach * Math.tan(DUSKY.beamWidth), 0, 1));
        b.at([
            -1,
            0,
            0,
            0,
            0,
            1,
            0,
            0,
            0,
            0,
            -1,
            0,
            0,
            0,
            0,
            1
        ], ()=>shaft(b, reach * 0.3, 0.07, reach * 0.3 * Math.tan(DUSKY.beamWidth), 0.45, 1));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
