import { translation } from '../../../core/mat4.js';
import { definePart } from '../../../gen/api.js';
import { PATTERN } from '../../../gen/mesh.js';
import { clockHands } from '../../monuments/openings.js';
import { PALETTE } from '../../../style/palette.js';
export default definePart({
    actor: 'clock-hands',
    build (item, ctx) {
        const b = ctx.mesh();
        const radius = item.params?.radius ?? 0.25;
        b.setColor(PALETTE.metal).setPattern(PATTERN.none).setInk('hands');
        b.at(translation(0, 0, -0.045), ()=>clockHands(b, radius, 0, item.variant === 'minute' ? 'minute' : 'hour'));
        return {
            mesh: b.build(),
            animated: true
        };
    }
});
