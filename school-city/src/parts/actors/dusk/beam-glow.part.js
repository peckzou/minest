import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { DUSKY } from '../../../style/animation.js';
import { PALETTE } from '../../../style/palette.js';
export default definePart({
    actor: 'beam-glow',
    build (item, ctx) {
        const b = ctx.mesh();
        const reach = item.params?.reach ?? DUSKY.beamReach;
        b.setColor(PALETTE.yellow).setPattern(PATTERN.beam).setInk('glow');
        const cz = reach * 0.58, rz = reach * 0.4, rx = Math.max(0.9, reach * Math.tan(DUSKY.beamWidth) * 1.5);
        const n = 20;
        for(let i = 0; i < n; i++){
            const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2;
            b.tri([
                0,
                0,
                cz
            ], [
                Math.sin(a) * rx,
                0,
                cz + Math.cos(a) * rz
            ], [
                Math.sin(c) * rx,
                0,
                cz + Math.cos(c) * rz
            ], {
                edge: [
                    0.35,
                    1,
                    1
                ]
            });
        }
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
